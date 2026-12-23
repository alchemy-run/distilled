/**
 * X Ads API v12 credentials -- hand-written.
 *
 * The X Ads API authenticates requests with RFC 5849 OAuth 1.0a HMAC-SHA1
 * (`consumerKey`, `consumerSecret`, `accessToken`, `accessTokenSecret`) or an
 * OAuth 2.0 Bearer token (`ads.read` / `ads.write`).
 *
 * Every secret is held as `Redacted.Redacted<string>` and unwrapped only when
 * signing or constructing the `Authorization` header. Layers validate their
 * configuration once when built ({@link check}) and fail at setup with
 * `ConfigError`, so individual API calls never fail for configuration errors.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import type { OAuth1Credentials } from "./oauth1a.ts";

/** Production X Ads API v12 base URL. */
export const DEFAULT_API_BASE_URL = "https://ads-api.x.com/12";

/** Sandbox X Ads API v12 base URL (required for sandbox-only create/delete account endpoints). */
export const SANDBOX_API_BASE_URL = "https://ads-api-sandbox.x.com/12";

export type Auth =
  | ({ readonly _tag: "OAuth1" } & OAuth1Credentials)
  | { readonly _tag: "Bearer"; readonly bearerToken: Redacted.Redacted<string> };

export interface Config {
  readonly auth: Auth;
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "XAdsCredentials",
  ) {}

const trimSlash = (url: string): string => url.replace(/\/+$/, "");

const isBlank = (secret: Redacted.Redacted<string>): boolean =>
  Redacted.value(secret).trim().length === 0;

/**
 * Validate `config`: checks that `apiBaseUrl` is a valid `http://` or
 * `https://` URL without query or fragment, and that every required secret is
 * non-empty. For custom `Credentials` layers (for example, token rotation).
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const apiBaseUrl = trimSlash(config.apiBaseUrl);
  if (!URL.canParse(apiBaseUrl)) {
    return Effect.fail(
      new ConfigError({
        message: `The configured X Ads API base URL ${JSON.stringify(String(config.apiBaseUrl))} is not a valid URL`,
      }),
    );
  }
  const parsed = new URL(apiBaseUrl);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return Effect.fail(
      new ConfigError({
        message: `The configured X Ads API base URL ${JSON.stringify(String(config.apiBaseUrl))} must use https:// or http://`,
      }),
    );
  }
  if (parsed.search !== "" || parsed.hash !== "") {
    return Effect.fail(
      new ConfigError({
        message: `The configured X Ads API base URL ${JSON.stringify(String(config.apiBaseUrl))} must not include a query string or fragment`,
      }),
    );
  }
  if (config.auth._tag === "OAuth1") {
    if (
      isBlank(config.auth.consumerKey) ||
      isBlank(config.auth.consumerSecret) ||
      isBlank(config.auth.accessToken) ||
      isBlank(config.auth.accessTokenSecret)
    ) {
      return Effect.fail(
        new ConfigError({
          message:
            "X Ads OAuth 1.0a credentials require non-empty consumerKey, consumerSecret, accessToken, and accessTokenSecret",
        }),
      );
    }
  } else if (isBlank(config.auth.bearerToken)) {
    return Effect.fail(
      new ConfigError({
        message: "X Ads Bearer credentials require a non-empty bearerToken",
      }),
    );
  }
  return Effect.succeed({ ...config, apiBaseUrl } as Checked<Config>);
};

const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/**
 * Layer authenticating with RFC 5849 OAuth 1.0a HMAC-SHA1 credentials.
 * Pass `apiBaseUrl: SANDBOX_API_BASE_URL` to target the X Ads sandbox.
 */
export const fromOAuth1 = (config: {
  readonly consumerKey: Redacted.Redacted<string>;
  readonly consumerSecret: Redacted.Redacted<string>;
  readonly accessToken: Redacted.Redacted<string>;
  readonly accessTokenSecret: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      auth: {
        _tag: "OAuth1",
        consumerKey: config.consumerKey,
        consumerSecret: config.consumerSecret,
        accessToken: config.accessToken,
        accessTokenSecret: config.accessTokenSecret,
      },
      apiBaseUrl: trimSlash(config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
    }),
  );

/**
 * Layer authenticating with an OAuth 2.0 Bearer token (`ads.read` / `ads.write`).
 */
export const fromBearerToken = (config: {
  readonly bearerToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      auth: {
        _tag: "Bearer",
        bearerToken: config.bearerToken,
      },
      apiBaseUrl: trimSlash(config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
    }),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  consumerKey: /*@__PURE__*/ EffectConfig.Redacted("X_ADS_CONSUMER_KEY"),
  consumerSecret: /*@__PURE__*/ EffectConfig.Redacted("X_ADS_CONSUMER_SECRET"),
  accessToken: /*@__PURE__*/ EffectConfig.Redacted("X_ADS_ACCESS_TOKEN"),
  accessTokenSecret: /*@__PURE__*/ EffectConfig.Redacted("X_ADS_ACCESS_TOKEN_SECRET"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("X_ADS_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads OAuth 1.0a credentials from `X_ADS_CONSUMER_KEY`,
 * `X_ADS_CONSUMER_SECRET`, `X_ADS_ACCESS_TOKEN`, and
 * `X_ADS_ACCESS_TOKEN_SECRET` (plus optional `X_ADS_API_BASE_URL`) through
 * Effect `Config`, so it follows whichever `ConfigProvider` is installed.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (e) =>
        new ConfigError({
          message: `X Ads credentials require X_ADS_CONSUMER_KEY, X_ADS_CONSUMER_SECRET, X_ADS_ACCESS_TOKEN, and X_ADS_ACCESS_TOKEN_SECRET: ${e.message}`,
        }),
    ),
    /*@__PURE__*/ Effect.map(
      ({ consumerKey, consumerSecret, accessToken, accessTokenSecret, apiBaseUrl }): Config => ({
        auth: {
          _tag: "OAuth1",
          consumerKey,
          consumerSecret,
          accessToken,
          accessTokenSecret,
        },
        apiBaseUrl: trimSlash(apiBaseUrl),
      }),
    ),
  ),
);
