/**
 * WeChat credentials -- hand-written.
 *
 * Every API but the token APIs takes the account's access token in its query
 * (`?access_token=...`). The `Credentials` service resolves the API base URL
 * and that token, which comes from one of two places:
 *
 *   - the AppID and AppSecret ({@link credentials}): the layer asks
 *     `POST /cgi-bin/stable_token` for the stable access token and keeps it
 *     until 5 minutes before it expires, when WeChat starts handing out the
 *     next one (normal mode: a token stays the same for its 7,200 s, and the
 *     platform renews it 5 minutes ahead).
 *     https://developers.weixin.qq.com/doc/service/api/base/api_getstableaccesstoken.html
 *   - a token minted elsewhere ({@link fromAccessToken}): a central service
 *     that holds the account's token, or the `authorizer_access_token` a
 *     third-party platform calls with on an account's behalf.
 *
 * A layer reads and checks its configuration when it is built ({@link check}):
 * a missing value, or a base URL that is not an http(s) URL, is a
 * `ConfigError` at setup, and no call fails for it (`AGENTS.md` rule 18). The
 * token request fails the call that needed it with {@link TokenRequestFailed}.
 *
 * `apiBaseUrl` picks another of WeChat's API hosts (`api2.weixin.qq.com`, or
 * a regional one such as `sh.api.weixin.qq.com`).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { reveal } from "@distilled.cloud/core/redacted";
import { lenient } from "@distilled.cloud/core/response-validation";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { TokenRequestFailed } from "./errors.ts";

export const DEFAULT_API_BASE_URL = "https://api.weixin.qq.com";

/** What a layer is configured with: an AppID and AppSecret, or an access token. */
export type Config =
  | {
      readonly appId: string;
      readonly appSecret: Redacted.Redacted<string>;
      readonly apiBaseUrl: string;
    }
  | {
      readonly accessToken: Redacted.Redacted<string>;
      readonly apiBaseUrl: string;
    };

/** What the `Credentials` service resolves on every call. */
export interface ResolvedCredentials {
  readonly apiBaseUrl: string;
  /**
   * The account's access token: the one the layer was given, or the cached
   * stable token, requested again when it is due. Only a call that sends a
   * token runs it.
   */
  readonly accessToken: Effect.Effect<Redacted.Redacted<string>, TokenRequestFailed>;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, ResolvedCredentials>()("WeChatCredentials") {}

/** Refresh the stable token this long before it expires: WeChat renews it then. */
const REFRESH_BEFORE_EXPIRY_S = 300;
/** Never keep a token for less than this, whatever `expires_in` says. */
const MIN_KEEP_S = 30;

/**
 * Check `config`: fails with `ConfigError` for an empty AppID, AppSecret or
 * token, and for a base URL that is not an http(s) URL with no query (it is
 * the start of every request URL). For a `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  if (!/^https?:\/\/[^/?#]+(\/[^?#]*)?$/.test(config.apiBaseUrl)) {
    return Effect.fail(
      new ConfigError({
        message: `The WeChat API base URL must be an http(s) URL with no query, got "${config.apiBaseUrl}"`,
      }),
    );
  }
  const apiBaseUrl = config.apiBaseUrl.replace(/\/+$/, "");
  if ("accessToken" in config) {
    if (Redacted.value(config.accessToken).trim() === "") {
      return Effect.fail(new ConfigError({ message: "The WeChat access token is empty" }));
    }
    // The one place that says a Config is checked.
    return Effect.succeed({ accessToken: config.accessToken, apiBaseUrl } as Checked<Config>);
  }
  if (config.appId.trim() === "" || Redacted.value(config.appSecret).trim() === "") {
    return Effect.fail(
      new ConfigError({ message: "The WeChat AppID and AppSecret must both be set" }),
    );
  }
  return Effect.succeed({
    appId: config.appId.trim(),
    appSecret: config.appSecret,
    apiBaseUrl,
  } as Checked<Config>);
};

interface CachedToken {
  readonly token: Redacted.Redacted<string>;
  readonly refreshAt: number;
}

/**
 * The stable access token of `appId`, from the `getStableAccessToken`
 * operation, cached until it is due (core `refreshing`: concurrent calls on
 * a cold or stale cache share one request).
 */
const stableToken = (
  client: HttpClient.HttpClient,
  config: {
    readonly appId: string;
    readonly appSecret: Redacted.Redacted<string>;
    readonly apiBaseUrl: string;
  },
): Effect.Effect<Redacted.Redacted<string>, TokenRequestFailed> => {
  const failed = (message: string, status?: number, code?: number) =>
    new TokenRequestFailed({
      message: `WeChat access token request failed: ${message}`,
      ...(status !== undefined ? { status } : {}),
      ...(code !== undefined ? { code } : {}),
    });
  let status: number | undefined;
  const tapped = HttpClient.tap(client, (response) =>
    Effect.sync(() => {
      status = response.status;
    }),
  );
  const mint = loadModule(() => import("./token-operation.ts")).pipe(
    Effect.flatMap(({ getStableAccessToken }) =>
      getStableAccessToken({
        grant_type: "client_credential",
        appid: config.appId,
        secret: config.appSecret,
      }).pipe(
        Effect.provide(lenient),
        Effect.provideService(Credentials, {
          apiBaseUrl: config.apiBaseUrl,
          accessToken: Effect.succeed(Redacted.make("")),
        }),
        Effect.provideService(HttpClient.HttpClient, tapped),
      ),
    ),
    Effect.mapError((cause) => {
      const errcode =
        "body" in cause ? (cause.body as { errcode?: unknown } | null)?.errcode : undefined;
      return failed(
        cause.message || cause._tag,
        status,
        typeof errcode === "number" ? errcode : undefined,
      );
    }),
    Effect.flatMap((issued): Effect.Effect<CachedToken, TokenRequestFailed> => {
      const token = reveal(issued?.access_token);
      if (typeof token !== "string" || token === "" || typeof issued.expires_in !== "number") {
        return Effect.fail(failed(`HTTP ${status}, no access_token`, status));
      }
      const keep = Math.max(issued.expires_in - REFRESH_BEFORE_EXPIRY_S, MIN_KEEP_S);
      return Effect.succeed({ token: Redacted.make(token), refreshAt: Date.now() + keep * 1000 });
    }),
  );
  return refreshing(mint, (cached) => cached.refreshAt, {
    onTimeout: (timeoutMs) =>
      new TokenRequestFailed({
        message: `WeChat access token request timed out after ${timeoutMs / 1000} s`,
      }),
  }).pipe(Effect.map((cached) => cached.token));
};

/** The service value for a checked `config`; the token cache belongs to it. */
const resolve = (
  config: Checked<Config>,
): Effect.Effect<ResolvedCredentials, never, HttpClient.HttpClient> => {
  if ("accessToken" in config) {
    return Effect.succeed({
      apiBaseUrl: config.apiBaseUrl,
      accessToken: Effect.succeed(config.accessToken),
    });
  }
  return Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    return { apiBaseUrl: config.apiBaseUrl, accessToken: stableToken(client, config) };
  });
};

/**
 * Credentials from the account's AppID and AppSecret: the layer requests the
 * stable access token and caches it. The machine that calls needs to be on
 * the account's IP allowlist.
 */
export const credentials = (config: {
  readonly appId: string;
  readonly appSecret: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(
    Credentials,
    Effect.flatMap(
      check({
        appId: config.appId,
        appSecret: config.appSecret,
        apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      }),
      resolve,
    ),
  );

/**
 * Credentials from an access token minted elsewhere: the token a central
 * service holds for the account, or a third-party platform's
 * `authorizer_access_token`. The layer does not renew it.
 */
export const fromAccessToken = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      check({
        accessToken: config.accessToken,
        apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      }),
      (checked) => ({
        apiBaseUrl: checked.apiBaseUrl,
        accessToken: Effect.succeed(config.accessToken),
      }),
    ),
  );

/** An empty variable counts as unset. */
const nonEmpty = (value: Option.Option<Redacted.Redacted<string>>) =>
  Option.filter(value, (v) => Redacted.value(v).trim().length > 0);

const EnvConfig = /*@__PURE__*/ EffectConfig.all({
  accessToken: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("WECHAT_ACCESS_TOKEN"),
  ).pipe(/*@__PURE__*/ EffectConfig.map(nonEmpty)),
  appId: /*@__PURE__*/ EffectConfig.option(/*@__PURE__*/ EffectConfig.String("WECHAT_APP_ID")),
  appSecret: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("WECHAT_APP_SECRET"),
  ).pipe(/*@__PURE__*/ EffectConfig.map(nonEmpty)),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("WECHAT_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Credentials from the environment: `WECHAT_APP_ID` and `WECHAT_APP_SECRET`
 * (the layer requests the stable access token), or `WECHAT_ACCESS_TOKEN` (a
 * token minted elsewhere), and the optional `WECHAT_API_BASE_URL`. They are
 * read, and checked, once: when the layer is built. Both methods at once,
 * half of the AppID pair, or neither fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =
  /*@__PURE__*/ Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const env = yield* EnvConfig.pipe(
        Effect.mapError(
          (cause) =>
            new ConfigError({
              message: `Failed to read the WeChat configuration: ${cause.message}`,
            }),
        ),
      );
      const accessToken = Option.getOrUndefined(env.accessToken);
      const appId = Option.getOrUndefined(Option.filter(env.appId, (id) => id.trim() !== ""));
      const appSecret = Option.getOrUndefined(env.appSecret);
      if (accessToken !== undefined && (appId !== undefined || appSecret !== undefined)) {
        return yield* new ConfigError({
          message: "WECHAT_ACCESS_TOKEN and WECHAT_APP_ID/WECHAT_APP_SECRET cannot both be set",
        });
      }
      if (accessToken !== undefined) {
        return yield* Effect.flatMap(check({ accessToken, apiBaseUrl: env.apiBaseUrl }), resolve);
      }
      if (appId !== undefined && appSecret !== undefined) {
        return yield* Effect.flatMap(
          check({ appId, appSecret, apiBaseUrl: env.apiBaseUrl }),
          resolve,
        );
      }
      if (appId !== undefined || appSecret !== undefined) {
        return yield* new ConfigError({
          message: "WECHAT_APP_ID and WECHAT_APP_SECRET are both required",
        });
      }
      return yield* new ConfigError({
        message: "WECHAT_APP_ID and WECHAT_APP_SECRET, or WECHAT_ACCESS_TOKEN, is required",
      });
    }),
  );
