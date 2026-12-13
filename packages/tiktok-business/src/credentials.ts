/**
 * TikTok Business credentials -- hand-written.
 *
 * The API for Business takes an access token on every call, in the
 * `Access-Token` header. Get one through the TikTok for Business OAuth flow
 * for your developer app (an advertiser or Business Center authorizes the
 * app), with the scopes the calls need.
 *
 * Every path is relative to {@link Config.apiBaseUrl}, which holds the API
 * version (`https://business-api.tiktok.com/open_api/v1.3`, the version the
 * spec describes).
 *
 * Following the core convention the `Credentials` service holds an *effect*
 * resolving the current config, which the protocol runs per request on
 * the calling fiber.
 *
 * A layer here reads and checks its configuration when it is built
 * ({@link check}): a missing access token or a base URL that is not an
 * http(s) URL is a `ConfigError` at setup, and no call fails for it.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** The API for Business, version 1.3. */
export const DEFAULT_API_BASE_URL = "https://business-api.tiktok.com/open_api/v1.3";

export interface Config {
  readonly accessToken: Redacted.Redacted<string>;
  /** Base URL with the API version, e.g. `https://business-api.tiktok.com/open_api/v1.3`. */
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "TiktokBusinessCredentials",
  ) {}

/** An absolute http(s) URL with no query or fragment. */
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

/**
 * Check `config`: fails with `ConfigError` for a base URL that is not an
 * absolute http(s) URL without credentials, query or fragment. For a
 * `Credentials` layer of your own, for example one that rotates tokens.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> =>
  isBaseUrl(config.apiBaseUrl)
    ? // The one place that says a Config is checked.
      Effect.succeed(config as Checked<Config>)
    : Effect.fail(
        new ConfigError({
          message: `The configured TikTok Business API base URL ${JSON.stringify(String(config.apiBaseUrl))} is not an absolute http(s) URL without credentials, query or fragment`,
        }),
      );

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

const trimSlash = (url: string): string => url.replace(/\/+$/, "");

/** Layer from a redacted access token, with an optional base URL. */
export const fromAccessToken = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      accessToken: config.accessToken,
      apiBaseUrl: trimSlash(config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
    }),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  accessToken: /*@__PURE__*/ EffectConfig.Redacted("TIKTOK_BUSINESS_ACCESS_TOKEN"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("TIKTOK_BUSINESS_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `TIKTOK_BUSINESS_ACCESS_TOKEN` (required) and
 * `TIKTOK_BUSINESS_API_BASE_URL` (optional) through Effect `Config` -- so it
 * follows whatever `ConfigProvider` is installed (in a Worker, one built
 * from `env`). The environment is read, and the values checked, once: when
 * the layer is built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (e) =>
        new ConfigError({
          message: `TikTok Business credentials require TIKTOK_BUSINESS_ACCESS_TOKEN: ${e.message}`,
        }),
    ),
    /*@__PURE__*/ Effect.map(({ accessToken, apiBaseUrl }): Config => ({
      accessToken,
      apiBaseUrl: trimSlash(apiBaseUrl),
    })),
  ),
);
