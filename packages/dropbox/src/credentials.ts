/**
 * Dropbox credentials -- hand-written.
 *
 * Every call sends a short-lived access token as `Authorization: Bearer`.
 * The `Credentials` service resolves that token and the three base URLs,
 * from one of two places:
 *
 *   - a refresh token ({@link fromRefreshToken}): an app's long-lived access
 *     is its app key, app secret and a refresh token (from an
 *     `authorization_code` grant with `token_access_type=offline`). The layer
 *     asks `POST /oauth2/token` for an access token and keeps it until 5
 *     minutes before it expires (Dropbox issues them for 4 hours); the
 *     refresh token itself does not change.
 *     https://developers.dropbox.com/oauth-guide
 *   - an access token minted elsewhere ({@link fromAccessToken}): the
 *     layer does not renew it.
 *
 * A layer reads and checks its configuration when it is built ({@link check}):
 * a missing value, or a base URL that is not an http(s) URL, is a
 * `ConfigError` at setup, and no call fails for it (`AGENTS.md` rule 18). The
 * token request fails the call that needed it with {@link TokenRequestFailed}.
 *
 * RPC operations run on `apiBaseUrl`, the content operations (upload,
 * download, thumbnails) on `contentBaseUrl`, and the long-poll on
 * `notifyBaseUrl`.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { baseUrlFromConfig } from "@distilled.cloud/core/protocol-http";
import { reveal } from "@distilled.cloud/core/redacted";
import { responseStatusOf } from "@distilled.cloud/core/response-status";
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

export const DEFAULT_API_BASE_URL = "https://api.dropboxapi.com";
export const DEFAULT_CONTENT_BASE_URL = "https://content.dropboxapi.com";
export const DEFAULT_NOTIFY_BASE_URL = "https://notify.dropboxapi.com";

/** The hosts a call can go to. Each defaults to Dropbox's own. */
export interface BaseUrls {
  readonly apiBaseUrl?: string;
  readonly contentBaseUrl?: string;
  readonly notifyBaseUrl?: string;
}

type Hosts = Required<BaseUrls>;

/** What a layer is configured with: a refresh token and its app, or an access token. */
export type Config =
  | (Hosts & {
      /** The app key (OAuth `client_id`). */
      readonly clientId: string;
      /** The app secret. Absent for a PKCE app, which has no secret. */
      readonly clientSecret?: Redacted.Redacted<string>;
      readonly refreshToken: Redacted.Redacted<string>;
    })
  | (Hosts & { readonly accessToken: Redacted.Redacted<string> });

/** What the `Credentials` service resolves on every call. */
export interface ResolvedCredentials extends Hosts {
  readonly accessToken: Redacted.Redacted<string>;
}

/**
 * Resolves the current credentials on every call. A refresh-token layer
 * returns the cached access token and requests a new one when it is due, so
 * the effect fails only when that request fails, with
 * {@link TokenRequestFailed}. `DropboxOAuth.credentials` fails with
 * `TokenError` when it can't get or refresh the user's token.
 */
export class Credentials
  extends /*@__PURE__*/ Context.Service<
    Credentials,
    Effect.Effect<ResolvedCredentials, TokenRequestFailed | TokenError>
  >()("DropboxCredentials") {}

/**
 * The hosts of the operations that send no token (the long-poll and
 * `oauth2Token`). Default Dropbox's own; `fromRefreshToken`,
 * `fromAccessToken` and `CredentialsFromEnv` set them to their base URLs.
 */
export const PublicBaseUrls = /*@__PURE__*/ Context.Reference<Effect.Effect<Required<BaseUrls>>>(
  "DropboxPublicBaseUrls",
  { defaultValue: () => Effect.succeed(hostsOf({})) },
);

const hostsFrom = (config: Hosts): Hosts => ({
  apiBaseUrl: config.apiBaseUrl,
  contentBaseUrl: config.contentBaseUrl,
  notifyBaseUrl: config.notifyBaseUrl,
});

const publicBaseUrlsLayer = (config: Hosts) =>
  Layer.succeed(PublicBaseUrls, Effect.succeed(hostsFrom(config)));

/** Refresh the access token this long before it expires. */
const REFRESH_BEFORE_EXPIRY_S = 300;
/** Never keep a token for less than this, whatever `expires_in` says. */
const MIN_KEEP_S = 30;

const blank = (secret: Redacted.Redacted<string>): boolean => Redacted.value(secret).trim() === "";

/**
 * Check `config`: fails with `ConfigError` for an empty token, app key or
 * app secret, and for a base URL that is not an http(s) URL with no query
 * (it is the start of every request URL). For a `Credentials` layer of your
 * own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const hosts: Record<string, string> = {};
  for (const key of ["apiBaseUrl", "contentBaseUrl", "notifyBaseUrl"] as const) {
    const url = baseUrlFromConfig(`Dropbox ${key}`, config[key]);
    if (typeof url !== "string") return Effect.fail(url);
    hosts[key] = url;
  }
  if ("accessToken" in config) {
    if (blank(config.accessToken)) {
      return Effect.fail(new ConfigError({ message: "The Dropbox access token is empty" }));
    }
    // The one place that says a Config is checked.
    return Effect.succeed({ ...hosts, accessToken: config.accessToken } as Checked<Config>);
  }
  if (config.clientId.trim() === "" || blank(config.refreshToken)) {
    return Effect.fail(
      new ConfigError({ message: "The Dropbox app key and refresh token must both be set" }),
    );
  }
  if (config.clientSecret !== undefined && blank(config.clientSecret)) {
    return Effect.fail(new ConfigError({ message: "The Dropbox app secret is empty" }));
  }
  return Effect.succeed({
    ...hosts,
    clientId: config.clientId.trim(),
    ...(config.clientSecret !== undefined ? { clientSecret: config.clientSecret } : {}),
    refreshToken: config.refreshToken,
  } as Checked<Config>);
};

interface CachedToken {
  readonly credentials: ResolvedCredentials;
  readonly refreshAt: number;
}

/**
 * The access token for a refresh token, from the `oauth2Token` operation,
 * cached until it is due (core `refreshing`: concurrent calls on a cold or
 * stale cache share one request).
 */
const refreshed = (
  client: HttpClient.HttpClient,
  config: Hosts & {
    readonly clientId: string;
    readonly clientSecret?: Redacted.Redacted<string>;
    readonly refreshToken: Redacted.Redacted<string>;
  },
): Effect.Effect<ResolvedCredentials, TokenRequestFailed> => {
  const hosts = hostsFrom(config);
  const failed = (reason: string, status: number | undefined) =>
    new TokenRequestFailed({
      message: `Dropbox access token request failed: ${reason}`,
      ...(status !== undefined ? { status } : {}),
    });
  const mint = Effect.suspend(() =>
    loadModule(() => import("./token-operation.ts")).pipe(
      Effect.flatMap(({ oauth2Token }) =>
        oauth2Token({
          grant_type: "refresh_token",
          refresh_token: config.refreshToken,
          client_id: config.clientId,
          ...(config.clientSecret !== undefined ? { client_secret: config.clientSecret } : {}),
        }).pipe(
          Effect.provide(lenient),
          Effect.provideService(PublicBaseUrls, Effect.succeed(hosts)),
          Effect.provideService(HttpClient.HttpClient, client),
        ),
      ),
      Effect.mapError((cause) => failed(cause.message || cause._tag, responseStatusOf(cause))),
      Effect.flatMap((issued): Effect.Effect<CachedToken, TokenRequestFailed> => {
        const token = reveal(issued?.access_token);
        if (typeof token !== "string" || token === "") {
          return Effect.fail(failed("the response has no access_token", undefined));
        }
        if (typeof issued.expires_in !== "number") {
          return Effect.fail(failed("the response has no expires_in", undefined));
        }
        const keep = Math.max(issued.expires_in - REFRESH_BEFORE_EXPIRY_S, MIN_KEEP_S);
        return Effect.succeed({
          credentials: { ...hosts, accessToken: Redacted.make(token) },
          refreshAt: Date.now() + keep * 1000,
        });
      }),
    ),
  );
  return refreshing(mint, (cached) => cached.refreshAt, {
    onTimeout: (timeoutMs) =>
      new TokenRequestFailed({
        message: `Dropbox access token request timed out after ${timeoutMs / 1000} s`,
      }),
  }).pipe(Effect.map((cached) => cached.credentials));
};

/** The service value for a checked `config`; the token cache belongs to it. */
const resolve = (
  config: Checked<Config>,
): Effect.Effect<
  Effect.Effect<ResolvedCredentials, TokenRequestFailed>,
  never,
  HttpClient.HttpClient
> => {
  if ("accessToken" in config) {
    return Effect.succeed(
      Effect.succeed({ ...hostsFrom(config), accessToken: config.accessToken }),
    );
  }
  return Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    return refreshed(client, config);
  });
};

const layerFor = (
  config: Checked<Config>,
): Layer.Layer<Credentials, never, HttpClient.HttpClient> =>
  Layer.mergeAll(Layer.effect(Credentials, resolve(config)), publicBaseUrlsLayer(config));

const hostsOf = (urls: BaseUrls): Hosts => ({
  apiBaseUrl: urls.apiBaseUrl ?? DEFAULT_API_BASE_URL,
  contentBaseUrl: urls.contentBaseUrl ?? DEFAULT_CONTENT_BASE_URL,
  notifyBaseUrl: urls.notifyBaseUrl ?? DEFAULT_NOTIFY_BASE_URL,
});

/**
 * Credentials from an app's refresh token: the layer requests an access
 * token with it and caches it.
 */
export const fromRefreshToken = (
  config: BaseUrls & {
    /** The app key (OAuth `client_id`). */
    readonly clientId: string;
    /** The app secret. Left out for a PKCE app, which has no secret. */
    readonly clientSecret?: Redacted.Redacted<string>;
    readonly refreshToken: Redacted.Redacted<string>;
  },
): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(
    Effect.map(
      check({
        ...hostsOf(config),
        clientId: config.clientId,
        ...(config.clientSecret !== undefined ? { clientSecret: config.clientSecret } : {}),
        refreshToken: config.refreshToken,
      }),
      layerFor,
    ),
  );

/** Credentials from an access token minted elsewhere. The layer does not renew it. */
export const fromAccessToken = (
  config: BaseUrls & { readonly accessToken: Redacted.Redacted<string> },
): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(check({ ...hostsOf(config), accessToken: config.accessToken }), (checked) =>
      Layer.mergeAll(
        Layer.succeed(
          Credentials,
          Effect.succeed({ ...hostsFrom(checked), accessToken: config.accessToken }),
        ),
        publicBaseUrlsLayer(checked),
      ),
    ),
  );

/** An empty variable counts as unset. */
const nonEmpty = (value: Option.Option<Redacted.Redacted<string>>) =>
  Option.filter(value, (v) => !blank(v));

const EnvConfig = /*@__PURE__*/ EffectConfig.all({
  accessToken: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("DROPBOX_ACCESS_TOKEN"),
  ).pipe(/*@__PURE__*/ EffectConfig.map(nonEmpty)),
  clientId: /*@__PURE__*/ EffectConfig.option(/*@__PURE__*/ EffectConfig.String("DROPBOX_APP_KEY")),
  clientSecret: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("DROPBOX_APP_SECRET"),
  ).pipe(/*@__PURE__*/ EffectConfig.map(nonEmpty)),
  refreshToken: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("DROPBOX_REFRESH_TOKEN"),
  ).pipe(/*@__PURE__*/ EffectConfig.map(nonEmpty)),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("DROPBOX_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
  contentBaseUrl: /*@__PURE__*/ EffectConfig.String("DROPBOX_CONTENT_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_CONTENT_BASE_URL),
  ),
  notifyBaseUrl: /*@__PURE__*/ EffectConfig.String("DROPBOX_NOTIFY_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_NOTIFY_BASE_URL),
  ),
});

/**
 * Credentials from the environment: `DROPBOX_APP_KEY`, `DROPBOX_REFRESH_TOKEN`
 * and (unless the app uses PKCE) `DROPBOX_APP_SECRET`, for which the layer
 * requests access tokens; or `DROPBOX_ACCESS_TOKEN`, a token minted
 * elsewhere. `DROPBOX_API_BASE_URL`, `DROPBOX_CONTENT_BASE_URL` and
 * `DROPBOX_NOTIFY_BASE_URL` are optional. They are read, and checked, once:
 * when the layer is built. Both methods at once, an app key without a
 * refresh token (or the reverse), or neither fails the layer with
 * `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =
  /*@__PURE__*/ Layer.unwrap(
    Effect.gen(function* () {
      const env = yield* EnvConfig.pipe(
        Effect.mapError(
          (cause) =>
            new ConfigError({
              message: `Failed to read the Dropbox configuration: ${cause.message}`,
            }),
        ),
      );
      const hosts = {
        apiBaseUrl: env.apiBaseUrl,
        contentBaseUrl: env.contentBaseUrl,
        notifyBaseUrl: env.notifyBaseUrl,
      };
      const accessToken = Option.getOrUndefined(env.accessToken);
      const clientId = Option.getOrUndefined(
        Option.filter(env.clientId, (key) => key.trim() !== ""),
      );
      const clientSecret = Option.getOrUndefined(env.clientSecret);
      const refreshToken = Option.getOrUndefined(env.refreshToken);
      const app =
        clientId !== undefined || clientSecret !== undefined || refreshToken !== undefined;
      if (accessToken !== undefined && app) {
        return yield* new ConfigError({
          message:
            "DROPBOX_ACCESS_TOKEN and DROPBOX_APP_KEY/DROPBOX_APP_SECRET/DROPBOX_REFRESH_TOKEN cannot both be set",
        });
      }
      if (accessToken !== undefined) {
        return layerFor(yield* check({ ...hosts, accessToken }));
      }
      if (clientId !== undefined && refreshToken !== undefined) {
        return layerFor(
          yield* check({
            ...hosts,
            clientId,
            ...(clientSecret !== undefined ? { clientSecret } : {}),
            refreshToken,
          }),
        );
      }
      if (app) {
        return yield* new ConfigError({
          message: "DROPBOX_APP_KEY and DROPBOX_REFRESH_TOKEN are both required",
        });
      }
      return yield* new ConfigError({
        message:
          "DROPBOX_APP_KEY, DROPBOX_APP_SECRET and DROPBOX_REFRESH_TOKEN, or DROPBOX_ACCESS_TOKEN, is required",
      });
    }),
  );
