/**
 * LinkedIn credentials -- hand-written.
 *
 * The REST API (`https://api.linkedin.com`) takes a member's OAuth 2.0
 * access token as `Authorization: Bearer` on every call. The versioned
 * endpoints (`/rest/...`) also take the version they are called at as
 * `LinkedIn-Version: YYYYMM`; LinkedIn releases one a month and retires each
 * about a year later. The protocol sends {@link Config.apiVersion}, which
 * defaults to {@link DEFAULT_API_VERSION}, the version the operations were
 * generated from.
 *
 * The OAuth 2.0 token endpoint (`createAccessToken`, on
 * `https://www.linkedin.com`) takes the app's client id and secret in its
 * form instead and needs no layer; with one, it goes to
 * {@link Config.oauthBaseUrl}.
 *
 * Following the core convention the `Credentials` service holds an *effect*
 * resolving the current config, which the protocol runs per request on
 * the calling fiber.
 *
 * A layer here reads and checks its configuration when it is built
 * ({@link check}): a version that is not `YYYYMM` or a base URL that is not
 * an origin is a `ConfigError` at setup, and no call fails for it.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Redacted from "effect/Redacted";

/** The REST API's origin. */
export const DEFAULT_API_BASE_URL = "https://api.linkedin.com";

/** The OAuth 2.0 endpoints' origin. */
export const DEFAULT_OAUTH_BASE_URL = "https://www.linkedin.com";

/**
 * The `LinkedIn-Version` the operations were generated from: the newest
 * version of the Marketing API documentation in the spec mirror.
 */
export const DEFAULT_API_VERSION = "202611";

export interface Config {
  /** A member's access token. Only `createAccessToken` works without one. */
  readonly accessToken?: Redacted.Redacted<string>;
  /** `LinkedIn-Version`, `YYYYMM`. */
  readonly apiVersion: string;
  readonly apiBaseUrl: string;
  readonly oauthBaseUrl: string;
}

/**
 * What the service resolves: a {@link Config} that passed {@link check}.
 * `LinkedInOAuth.credentials` fails with `TokenError` when it can't get or
 * refresh the member's token.
 */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>, TokenError>>()(
    "LinkedInCredentials",
  ) {}

/**
 * Check `config`: fails with `ConfigError` for a version that is not
 * `YYYYMM` and for a base URL that is not an origin. Returns the config with
 * each base URL as its origin. For a `Credentials` layer of your own, for
 * example one that refreshes the access token.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  if (!/^\d{6}$/.test(config.apiVersion)) {
    return Effect.fail(
      new ConfigError({
        message: `The configured LinkedIn API version ${JSON.stringify(String(config.apiVersion))} is not YYYYMM (202611)`,
      }),
    );
  }
  const apiBaseUrl = originFromConfig("LinkedIn API base URL", config.apiBaseUrl);
  if (apiBaseUrl instanceof ConfigError) return Effect.fail(apiBaseUrl);
  const oauthBaseUrl = originFromConfig("LinkedIn OAuth base URL", config.oauthBaseUrl);
  if (oauthBaseUrl instanceof ConfigError) return Effect.fail(oauthBaseUrl);
  // The one place that says a Config is checked.
  return Effect.succeed({ ...config, apiBaseUrl, oauthBaseUrl } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/**
 * Layer from a redacted access token, with an optional version and base
 * URLs. Leave the token out for a layer that only exchanges or refreshes
 * one (`createAccessToken`).
 */
export const fromAccessToken = (config: {
  readonly accessToken?: Redacted.Redacted<string>;
  readonly apiVersion?: string;
  readonly apiBaseUrl?: string;
  readonly oauthBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      ...(config.accessToken === undefined ? {} : { accessToken: config.accessToken }),
      apiVersion: config.apiVersion ?? DEFAULT_API_VERSION,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      oauthBaseUrl: config.oauthBaseUrl ?? DEFAULT_OAUTH_BASE_URL,
    }),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  accessToken: /*@__PURE__*/ EffectConfig.Redacted("LINKEDIN_ACCESS_TOKEN"),
  apiVersion: /*@__PURE__*/ EffectConfig.String("LINKEDIN_API_VERSION").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_VERSION),
  ),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("LINKEDIN_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
  oauthBaseUrl: /*@__PURE__*/ EffectConfig.String("LINKEDIN_OAUTH_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_OAUTH_BASE_URL),
  ),
});

/**
 * Reads `LINKEDIN_ACCESS_TOKEN` (required), `LINKEDIN_API_VERSION`,
 * `LINKEDIN_API_BASE_URL` and `LINKEDIN_OAUTH_BASE_URL` (optional) through
 * Effect `Config` -- so it follows whatever `ConfigProvider` is installed
 * (in a Worker, one built from `env`). The environment is read, and the
 * values checked, once: when the layer is built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (e) =>
        new ConfigError({
          message: `LinkedIn credentials require LINKEDIN_ACCESS_TOKEN: ${e.message}`,
        }),
    ),
  ),
);
