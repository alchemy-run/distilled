/**
 * Apache Superset credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber).
 *
 * Superset authenticates HTTP API requests with a JWT access token
 * (`Authorization: Bearer <token>`), typically obtained from
 * `POST /api/v1/security/login`. Spec paths already include `/api/v1`, so
 * `apiBaseUrl` is the instance origin.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** Common local Superset listen address (the instance origin, not `/api/v1`). */
export const DEFAULT_API_BASE_URL = "http://localhost:8088";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "ApacheSupersetCredentials",
  ) {}

/**
 * The instance origin for operations that send no credentials. The
 * credentials layers set it to their `apiBaseUrl`.
 */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "ApacheSupersetApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

/** Layer from a JWT access token + optional instance URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(
      checkBaseUrl("ApacheSuperset apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Layer.mergeAll(
          Layer.succeed(Credentials, Effect.succeed({ apiKey: config.apiKey, apiBaseUrl })),
          Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
        ),
    ),
  );

/**
 * Reads SUPERSET_ACCESS_TOKEN (required) and SUPERSET_URL (optional instance
 * origin).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.gen(function* () {
    const apiKey = yield* EffectConfig.get("SUPERSET_ACCESS_TOKEN");

    if (!apiKey) {
      return yield* new ConfigError({
        message: "SUPERSET_ACCESS_TOKEN environment variable is required",
      });
    }

    return fromApiKey({
      apiKey: Redacted.make(apiKey),
      apiBaseUrl: (yield* EffectConfig.get("SUPERSET_URL")) ?? DEFAULT_API_BASE_URL,
    });
  }),
);
