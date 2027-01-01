/**
 * Meta Threads credentials -- hand-written.
 *
 * The Threads API takes a Threads access token on every call: a Threads user
 * access token (short- or long-lived) for most endpoints, an app access
 * token (`TH|<app-id>|<app-secret>`) for `getOembed` and `getDebugToken`.
 * Meta's sample app sends it as the `access_token` parameter; the API also
 * reads it from `Authorization: Bearer`, which keeps it out of URLs and
 * logs, so the protocol sends it there. A Facebook or Instagram token does
 * not work on graph.threads.net.
 *
 * Every Threads API path starts with a version (`/v1.0/...`). The protocol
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
import { checkBaseUrl, checkLabel } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** The Threads API origin. The API also answers on `https://graph.threads.com`. */
export const DEFAULT_API_BASE_URL = "https://graph.threads.net";

/** The Threads API version, the only one the documentation describes. */
export const DEFAULT_API_VERSION = "v1.0";

export interface Config {
  readonly accessToken: Redacted.Redacted<string>;
  /** Threads API version, e.g. `v1.0`, sent as the first path segment. */
  readonly apiVersion: string;
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "MetaThreadsCredentials",
  ) {}

/**
 * Check `config`: fails with `ConfigError` for a version that can't be a
 * URL path segment (`""`, `.`, `..`, a lone UTF-16 surrogate). For a
 * `Credentials` layer of your own, for example one that rotates tokens.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> =>
  checkLabel("apiVersion", config.apiVersion).pipe(
    // The one place that says a Config is checked.
    Effect.mapError(
      () =>
        new ConfigError({
          message: `The configured Threads API version ${JSON.stringify(String(config.apiVersion))} cannot be a URL path segment`,
        }),
    ),
    Effect.andThen(checkBaseUrl("Threads apiBaseUrl", config.apiBaseUrl)),
    Effect.map((apiBaseUrl) => ({ ...config, apiBaseUrl }) as Checked<Config>),
  );

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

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
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    }),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  accessToken: /*@__PURE__*/ EffectConfig.Redacted("META_THREADS_ACCESS_TOKEN"),
  apiVersion: /*@__PURE__*/ EffectConfig.String("META_THREADS_API_VERSION").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_VERSION),
  ),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("META_THREADS_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `META_THREADS_ACCESS_TOKEN` (required), `META_THREADS_API_VERSION` and
 * `META_THREADS_API_BASE_URL` (optional) through Effect `Config` -- so it follows
 * whatever `ConfigProvider` is installed (in a Worker, one built from `env`).
 * The environment is read, and the values checked, once: when the layer is
 * built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (e) =>
        new ConfigError({
          message: `Meta Threads credentials require META_THREADS_ACCESS_TOKEN: ${e.message}`,
        }),
    ),
    /*@__PURE__*/ Effect.map(({ accessToken, apiVersion, apiBaseUrl }): Config => ({
      accessToken,
      apiVersion,
      apiBaseUrl,
    })),
  ),
);
