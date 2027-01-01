/**
 * Customer.io credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). The Journeys App API authenticates with an App API
 * Key as `Authorization: Bearer <apiKey>`.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.customer.io";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "CustomerioCredentials",
  ) {}

/**
 * The API origin of the operations that send no credentials. Default
 * {@link DEFAULT_API_BASE_URL}; `fromApiKey` and `CredentialsFromEnv` set it
 * to their `apiBaseUrl`.
 */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "CustomerioApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

const layerOf = (config: Config): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(checkBaseUrl("Customerio apiBaseUrl", config.apiBaseUrl), (apiBaseUrl) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed({ ...config, apiBaseUrl })),
        Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
      ),
    ),
  );

/** Layer from a redacted App API key + optional base URL (EU: https://api-eu.customer.io). */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layerOf({
    apiKey: config.apiKey,
    apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
  });

/**
 * Reads CUSTOMERIO_API_KEY (required) and CUSTOMERIO_API_BASE_URL (optional).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey = yield* EffectConfig.get("CUSTOMERIO_API_KEY");

      if (!apiKey) {
        return yield* new ConfigError({
          message: "CUSTOMERIO_API_KEY environment variable is required",
        });
      }

      return {
        apiKey: Redacted.make(apiKey),
        apiBaseUrl: (yield* EffectConfig.get("CUSTOMERIO_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
      };
    }),
    layerOf,
  ),
);
