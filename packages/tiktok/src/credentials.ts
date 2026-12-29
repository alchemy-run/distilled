/**
 * TikTok Open API v2 credentials -- hand-written.
 *
 * Open API v2 calls carry an OAuth 2.0 bearer token (`Authorization: Bearer
 * <access_token>`). The `Credentials` service resolves the API base URL and a
 * redacted access token from one of three configurations:
 *
 *   - a static access token ({@link fromAccessToken}): a user or client access
 *     token obtained outside this SDK; the layer does not renew it.
 *   - a refresh token ({@link fromRefreshToken}): the app's `clientKey`,
 *     `clientSecret`, and a user `refreshToken`. The layer calls the generated
 *     `createOAuthToken` operation (`grant_type=refresh_token`), caches the
 *     access token with core `refreshing` until 5 minutes before expiry, and
 *     tracks rotated refresh tokens returned by TikTok.
 *   - client credentials ({@link fromClientCredentials}): the app's
 *     `clientKey` and `clientSecret` (`grant_type=client_credentials`), used
 *     by Research API, Commercial Content API, and Commercial Music Library
 *     endpoints.
 *
 * A layer reads and checks its configuration once, when it is built
 * ({@link check}): a missing or malformed value fails layer construction with
 * `ConfigError`, and no API call fails with `ConfigError` (AGENTS.md rule 18).
 * A runtime OAuth token exchange failure fails the call with
 * {@link TokenRequestFailed}.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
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

/** Default TikTok Open API v2 host. */
export const DEFAULT_API_BASE_URL = "https://open.tiktokapis.com";

/** Refresh an OAuth access token this many seconds before `expires_in`. */
const REFRESH_BEFORE_EXPIRY_S = 300;
/** Minimum cache lifetime in seconds regardless of `expires_in`. */
const MIN_KEEP_S = 30;

/** What a TikTok credentials layer can be configured with. */
export type Config =
  | {
      readonly accessToken: Redacted.Redacted<string>;
      readonly apiBaseUrl: string;
    }
  | {
      readonly clientKey: string;
      readonly clientSecret: Redacted.Redacted<string>;
      readonly refreshToken: Redacted.Redacted<string>;
      readonly apiBaseUrl: string;
    }
  | {
      readonly clientKey: string;
      readonly clientSecret: Redacted.Redacted<string>;
      readonly apiBaseUrl: string;
    };

/** What the `Credentials` service resolves on every authenticated call. */
export interface ResolvedCredentials {
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

/**
 * Resolves the current TikTok credentials on the calling fiber for every
 * authenticated call. Refresh-token and client-credentials layers return a
 * cached access token and refresh it through the generated `createOAuthToken`
 * operation when due, failing only with {@link TokenRequestFailed}.
 */
export class Credentials
  extends /*@__PURE__*/ Context.Service<
    Credentials,
    Effect.Effect<ResolvedCredentials, TokenRequestFailed>
  >()("TiktokCredentials") {}

/**
 * Base URL used by unauthenticated OAuth operations (`createOAuthToken`,
 * `revokeOAuthToken`). Defaults to {@link DEFAULT_API_BASE_URL}; credential
 * layers provide their configured `apiBaseUrl` so token calls follow it.
 */
export const PublicBaseUrl = /*@__PURE__*/ Context.Reference<string>("TiktokPublicBaseUrl", {
  defaultValue: () => DEFAULT_API_BASE_URL,
});

const blank = (secret: Redacted.Redacted<string>): boolean => Redacted.value(secret).trim() === "";

/** An absolute http(s) URL without credentials, query, or fragment. */
const isBaseUrl = (value: string): boolean => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return (
    (url.protocol === "https:" || url.protocol === "http:") &&
    url.username === "" &&
    url.password === "" &&
    url.search === "" &&
    url.hash === ""
  );
};

const trimSlash = (url: string): string => url.replace(/\/+$/, "");

/**
 * Validate `config` at layer construction time. Fails with `ConfigError` if
 * any required secret/key is empty or `apiBaseUrl` is not a clean http(s) URL.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  if (!isBaseUrl(config.apiBaseUrl)) {
    return Effect.fail(
      new ConfigError({
        message: `The configured TikTok API base URL ${JSON.stringify(String(config.apiBaseUrl))} is not an absolute http(s) URL without credentials, query, or fragment`,
      }),
    );
  }
  const apiBaseUrl = trimSlash(config.apiBaseUrl);
  if ("accessToken" in config) {
    if (blank(config.accessToken)) {
      return Effect.fail(new ConfigError({ message: "The TikTok access token is empty" }));
    }
    // The one place that marks a Config as checked.
    return Effect.succeed({ accessToken: config.accessToken, apiBaseUrl } as Checked<Config>);
  }
  if (config.clientKey.trim() === "" || blank(config.clientSecret)) {
    return Effect.fail(
      new ConfigError({ message: "The TikTok client key and client secret must both be set" }),
    );
  }
  if ("refreshToken" in config) {
    if (blank(config.refreshToken)) {
      return Effect.fail(new ConfigError({ message: "The TikTok refresh token is empty" }));
    }
    return Effect.succeed({
      clientKey: config.clientKey.trim(),
      clientSecret: config.clientSecret,
      refreshToken: config.refreshToken,
      apiBaseUrl,
    } as Checked<Config>);
  }
  return Effect.succeed({
    clientKey: config.clientKey.trim(),
    clientSecret: config.clientSecret,
    apiBaseUrl,
  } as Checked<Config>);
};

interface CachedToken {
  readonly credentials: ResolvedCredentials;
  readonly refreshAt: number;
}

const makeOAuthRefresher = (
  client: HttpClient.HttpClient,
  config:
    | {
        readonly clientKey: string;
        readonly clientSecret: Redacted.Redacted<string>;
        readonly refreshToken: Redacted.Redacted<string>;
        readonly apiBaseUrl: string;
      }
    | {
        readonly clientKey: string;
        readonly clientSecret: Redacted.Redacted<string>;
        readonly apiBaseUrl: string;
      },
): Effect.Effect<ResolvedCredentials, TokenRequestFailed> => {
  // TikTok rotates refresh tokens on every refresh; track the latest one in
  // memory so subsequent refreshes send the rotated token.
  let activeRefreshToken = "refreshToken" in config ? config.refreshToken : undefined;

  const failed = (reason: string, status?: number, error?: string, logId?: string) =>
    new TokenRequestFailed({
      message: `TikTok OAuth token request failed: ${reason}`,
      ...(status !== undefined ? { status } : {}),
      ...(error !== undefined ? { error } : {}),
      ...(logId !== undefined ? { logId } : {}),
    });

  const mint = Effect.suspend(() =>
    loadModule(() => import("./token-operation.ts")).pipe(
      Effect.flatMap(({ createOAuthToken }) =>
        createOAuthToken(
          activeRefreshToken !== undefined
            ? {
                client_key: config.clientKey,
                client_secret: config.clientSecret,
                grant_type: "refresh_token",
                refresh_token: activeRefreshToken,
              }
            : {
                client_key: config.clientKey,
                client_secret: config.clientSecret,
                grant_type: "client_credentials",
              },
        ).pipe(
          Effect.provide(lenient),
          Effect.provideService(PublicBaseUrl, config.apiBaseUrl),
          Effect.provideService(HttpClient.HttpClient, client),
        ),
      ),
      Effect.mapError((cause) => {
        const oauthError =
          "error" in cause && typeof cause.error === "string" ? cause.error : undefined;
        const logId = "logId" in cause && typeof cause.logId === "string" ? cause.logId : undefined;
        return failed(cause.message || cause._tag, responseStatusOf(cause), oauthError, logId);
      }),
      Effect.flatMap((issued): Effect.Effect<CachedToken, TokenRequestFailed> => {
        const token = reveal(issued?.access_token);
        if (typeof token !== "string" || token === "") {
          return Effect.fail(failed("the response has no access_token"));
        }
        const rotated = reveal(issued?.refresh_token);
        if (typeof rotated === "string" && rotated !== "") {
          activeRefreshToken = Redacted.make(rotated);
        }
        const expiresIn = typeof issued?.expires_in === "number" ? issued.expires_in : 7200;
        const keep = Math.max(expiresIn - REFRESH_BEFORE_EXPIRY_S, MIN_KEEP_S);
        return Effect.succeed({
          credentials: {
            accessToken: Redacted.make(token),
            apiBaseUrl: config.apiBaseUrl,
          },
          refreshAt: Date.now() + keep * 1000,
        });
      }),
    ),
  );

  return refreshing(mint, (cached) => cached.refreshAt, {
    onTimeout: (timeoutMs) =>
      new TokenRequestFailed({
        message: `TikTok OAuth token request timed out after ${timeoutMs / 1000} s`,
      }),
  }).pipe(Effect.map((cached) => cached.credentials));
};

const resolve = (
  config: Checked<Config>,
): Effect.Effect<
  Effect.Effect<ResolvedCredentials, TokenRequestFailed>,
  never,
  HttpClient.HttpClient
> => {
  if ("accessToken" in config) {
    return Effect.succeed(
      Effect.succeed({
        accessToken: config.accessToken,
        apiBaseUrl: config.apiBaseUrl,
      }),
    );
  }
  return Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    return makeOAuthRefresher(client, config);
  });
};

const layerFor = (
  config: Checked<Config>,
): Layer.Layer<Credentials, never, HttpClient.HttpClient> =>
  Layer.mergeAll(
    Layer.effect(Credentials, resolve(config)),
    Layer.succeed(PublicBaseUrl, config.apiBaseUrl),
  );

/** Credentials from a static redacted access token. The layer does not renew it. */
export const fromAccessToken = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(
      check({
        accessToken: config.accessToken,
        apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      }),
      (checked) =>
        Layer.mergeAll(
          Layer.succeed(
            Credentials,
            Effect.succeed({
              accessToken: config.accessToken,
              apiBaseUrl: checked.apiBaseUrl,
            }),
          ),
          Layer.succeed(PublicBaseUrl, checked.apiBaseUrl),
        ),
    ),
  );

/**
 * Credentials from an OAuth 2.0 refresh token (`grant_type=refresh_token`).
 * Refreshes and caches the access token with core `refreshing` and tracks
 * rotated refresh tokens returned by TikTok.
 */
export const fromRefreshToken = (config: {
  readonly clientKey: string;
  readonly clientSecret: Redacted.Redacted<string>;
  readonly refreshToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(
    Effect.map(
      check({
        clientKey: config.clientKey,
        clientSecret: config.clientSecret,
        refreshToken: config.refreshToken,
        apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      }),
      layerFor,
    ),
  );

/**
 * Credentials from app client credentials (`grant_type=client_credentials`).
 * Mints and caches a client access token for Research API, Commercial Content
 * API, and Commercial Music Library endpoints.
 */
export const fromClientCredentials = (config: {
  readonly clientKey: string;
  readonly clientSecret: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(
    Effect.map(
      check({
        clientKey: config.clientKey,
        clientSecret: config.clientSecret,
        apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      }),
      layerFor,
    ),
  );

const nonEmpty = (value: Option.Option<Redacted.Redacted<string>>) =>
  Option.filter(value, (v) => !blank(v));

const EnvConfig = /*@__PURE__*/ EffectConfig.all({
  accessToken: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("TIKTOK_ACCESS_TOKEN"),
  ).pipe(/*@__PURE__*/ EffectConfig.map(nonEmpty)),
  clientKey: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.String("TIKTOK_CLIENT_KEY"),
  ),
  clientSecret: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("TIKTOK_CLIENT_SECRET"),
  ).pipe(/*@__PURE__*/ EffectConfig.map(nonEmpty)),
  refreshToken: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("TIKTOK_REFRESH_TOKEN"),
  ).pipe(/*@__PURE__*/ EffectConfig.map(nonEmpty)),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("TIKTOK_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads TikTok credentials from the environment via `@distilled.cloud/core/config`:
 *
 *   - `TIKTOK_ACCESS_TOKEN` for static bearer authentication, or
 *   - `TIKTOK_CLIENT_KEY` + `TIKTOK_CLIENT_SECRET` (+ optional
 *     `TIKTOK_REFRESH_TOKEN`) for OAuth refresh-token or client-credentials
 *     authentication,
 *   - optional `TIKTOK_API_BASE_URL` (default `https://open.tiktokapis.com`).
 *
 * Values are read and checked once when the layer is built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =
  /*@__PURE__*/ Layer.unwrap(
    Effect.gen(function* () {
      const env = yield* EnvConfig.pipe(
        Effect.mapError(
          (cause) =>
            new ConfigError({
              message: `Failed to read TikTok configuration: ${cause.message}`,
            }),
        ),
      );
      const accessToken = Option.getOrUndefined(env.accessToken);
      const clientKey = Option.getOrUndefined(
        Option.filter(env.clientKey, (key) => key.trim() !== ""),
      );
      const clientSecret = Option.getOrUndefined(env.clientSecret);
      const refreshToken = Option.getOrUndefined(env.refreshToken);
      const hasOAuth =
        clientKey !== undefined || clientSecret !== undefined || refreshToken !== undefined;

      if (accessToken !== undefined && hasOAuth) {
        return yield* new ConfigError({
          message:
            "TIKTOK_ACCESS_TOKEN and TIKTOK_CLIENT_KEY/TIKTOK_CLIENT_SECRET cannot both be set",
        });
      }
      if (accessToken !== undefined) {
        return layerFor(yield* check({ accessToken, apiBaseUrl: env.apiBaseUrl }));
      }
      if (clientKey !== undefined && clientSecret !== undefined) {
        return layerFor(
          yield* check(
            refreshToken !== undefined
              ? { clientKey, clientSecret, refreshToken, apiBaseUrl: env.apiBaseUrl }
              : { clientKey, clientSecret, apiBaseUrl: env.apiBaseUrl },
          ),
        );
      }
      if (hasOAuth) {
        return yield* new ConfigError({
          message: "TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET are both required",
        });
      }
      return yield* new ConfigError({
        message: "TIKTOK_ACCESS_TOKEN, or TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET, is required",
      });
    }),
  );
