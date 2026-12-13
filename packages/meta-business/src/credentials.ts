/**
 * Meta Business credentials -- hand-written.
 *
 * The Graph API takes an access token on every call. Meta's Business SDKs
 * send it as the `access_token` parameter; the Graph API also reads it from
 * `Authorization: Bearer`, which keeps it out of URLs and logs, so the
 * protocol sends it there. Use a user, Page or system user access token with
 * the permissions the call needs (`ads_management`, `pages_manage_posts`,
 * `instagram_basic`, ...).
 *
 * Every Graph API path starts with a version (`/v27.0/...`). The protocol
 * puts {@link Config.apiVersion} there; it defaults to
 * {@link DEFAULT_API_VERSION}.
 *
 * Following the core convention the `Credentials` service holds an *effect*
 * resolving the current config, which the protocol runs per request on
 * the calling fiber.
 *
 * A layer here reads and checks its configuration when it is built
 * ({@link check}): a missing access token or a version that can't be a URL
 * path segment is a `ConfigError` at setup, and no call fails for it.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { invalidLabel } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** The Graph API origin. */
export const DEFAULT_API_BASE_URL = "https://graph.facebook.com";

/**
 * The Graph API version the node specs describe. The specs carry no version
 * of their own; this is the version of Meta's Business SDKs generated from
 * them (`FacebookAdsApi.VERSION` in facebook-nodejs-business-sdk). Update it
 * with the spec.
 */
export const DEFAULT_API_VERSION = "v27.0";

export interface Config {
  readonly accessToken: Redacted.Redacted<string>;
  /** Graph API version, e.g. `v27.0`, sent as the first path segment. */
  readonly apiVersion: string;
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "MetaBusinessCredentials",
  ) {}

/**
 * Check `config`: fails with `ConfigError` for a version that can't be a
 * URL path segment (`""`, `.`, `..`, a lone UTF-16 surrogate). For a
 * `Credentials` layer of your own, for example one that rotates tokens.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> =>
  invalidLabel("apiVersion", config.apiVersion) === undefined
    ? // The one place that says a Config is checked.
      Effect.succeed(config as Checked<Config>)
    : Effect.fail(
        new ConfigError({
          message: `The configured Graph API version ${JSON.stringify(String(config.apiVersion))} cannot be a URL path segment`,
        }),
      );

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

const trimSlash = (url: string): string => url.replace(/\/+$/, "");

/** Layer from a redacted access token, with an optional version and base URL. */
export const fromAccessToken = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiVersion?: string;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      accessToken: config.accessToken,
      apiVersion: config.apiVersion ?? DEFAULT_API_VERSION,
      apiBaseUrl: trimSlash(config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
    }),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  accessToken: /*@__PURE__*/ EffectConfig.Redacted("META_BUSINESS_ACCESS_TOKEN"),
  apiVersion: /*@__PURE__*/ EffectConfig.String("META_BUSINESS_API_VERSION").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_VERSION),
  ),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("META_BUSINESS_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `META_BUSINESS_ACCESS_TOKEN` (required), `META_BUSINESS_API_VERSION` and
 * `META_BUSINESS_API_BASE_URL` (optional) through Effect `Config` -- so it follows
 * whatever `ConfigProvider` is installed (in a Worker, one built from `env`).
 * The environment is read, and the values checked, once: when the layer is
 * built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (e) =>
        new ConfigError({
          message: `Meta Business credentials require META_BUSINESS_ACCESS_TOKEN: ${e.message}`,
        }),
    ),
    /*@__PURE__*/ Effect.map(({ accessToken, apiVersion, apiBaseUrl }): Config => ({
      accessToken,
      apiVersion,
      apiBaseUrl: trimSlash(apiBaseUrl),
    })),
  ),
);
