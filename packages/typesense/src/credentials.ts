/**
 * Typesense credentials -- hand-written.
 *
 * API-compatible port of the distilled repo's typesense credentials module:
 * a static API key sent as the `X-TYPESENSE-API-KEY` header plus a
 * caller-supplied base URL. The `Credentials` service holds an *effect* so
 * layers may resolve the key lazily (env, vaults, ...).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/**
 * Typesense has no fixed default base URL -- users run their own server
 * (e.g. http://localhost:8108) or use Typesense Cloud (per-cluster URLs
 * like https://xxx.a1.typesense.net). Users must supply TYPESENSE_API_URL.
 */
export const DEFAULT_API_BASE_URL = "";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "TypesenseCredentials",
  ) {}

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.String("TYPESENSE_API_KEY"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("TYPESENSE_API_URL"),
});

/**
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.flatMap(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.mapError(
        () =>
          new ConfigError({
            message: "TYPESENSE_API_KEY and TYPESENSE_API_URL environment variables are required",
          }),
      ),
      /*@__PURE__*/ Effect.map(({ apiKey, apiBaseUrl }) => ({
        apiKey: Redacted.make(apiKey),
        apiBaseUrl,
      })),
    ),
    (config) =>
      Effect.map(checkBaseUrl("TYPESENSE_API_URL", config.apiBaseUrl), (apiBaseUrl) =>
        Effect.succeed({ ...config, apiBaseUrl }),
      ),
  ),
);

/** Convenience layer from a redacted key + base URL (kept for local tests). */
export const credentials = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(checkBaseUrl("Typesense apiBaseUrl", config.apiBaseUrl), (apiBaseUrl) =>
      Effect.succeed({
        apiKey: config.apiKey,
        apiBaseUrl,
      }),
    ),
  );

/** Auth headers for a resolved credentials config. */
export const formatHeaders = (config: Config): Record<string, string> => ({
  "X-TYPESENSE-API-KEY": Redacted.value(config.apiKey),
});
