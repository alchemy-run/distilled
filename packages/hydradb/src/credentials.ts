/**
 * HydraDB credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ apiKey, apiBaseUrl }` per request;
 * the protocol sends the key as `Authorization: Bearer <key>`, the scheme
 * the OpenAPI document declares as `BearerAuth`. Keys are created in the
 * HydraDB dashboard (https://dashboard.hydradb.com).
 *
 * Operation paths start at the API root (`/databases`, `/context/ingest`),
 * so `apiBaseUrl` is the API origin.
 *
 * @see https://docs.hydradb.com/AGENTS.md
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Redacted from "effect/Redacted";

/** HydraDB's API origin (the spec's `servers` entry). */
export const DEFAULT_API_BASE_URL = "https://api.hydradb.com";

export interface Config {
  /** API key, sent as `Authorization: Bearer`. */
  readonly apiKey: Redacted.Redacted<string>;
  /** API origin, without a trailing slash. */
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "HydraDBCredentials",
  ) {}

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("HYDRADB_API_KEY"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("HYDRADB_API_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `HYDRADB_API_KEY` (required) and `HYDRADB_API_URL` (optional).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.map(({ apiKey, apiBaseUrl }) => ({
        apiKey,
        apiBaseUrl: apiBaseUrl.replace(/\/+$/, ""),
      })),
      /*@__PURE__*/ Effect.mapError(
        () => new ConfigError({ message: "HYDRADB_API_KEY environment variable is required" }),
      ),
    ),
    (config) => Effect.succeed(config),
  ),
);

/** Credentials from a redacted API key and an optional origin. */
export const credentials = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials> =>
  Layer.succeed(
    Credentials,
    Effect.succeed({
      apiKey: config.apiKey,
      apiBaseUrl: (config.apiBaseUrl ?? DEFAULT_API_BASE_URL).replace(/\/+$/, ""),
    }),
  );
