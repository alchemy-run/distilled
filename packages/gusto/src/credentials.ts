/**
 * Gusto credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). Gusto authenticates REST calls with an access
 * token as `Authorization: Bearer <token>` and versions the API with the
 * `X-Gusto-API-Version` header. A company's OAuth access token expires
 * after 2 hours: `GustoOAuth` (`@distilled.cloud/gusto/OAuth`) refreshes it.
 *
 * Demo traffic uses `https://api.gusto-demo.com`; production uses
 * `https://api.gusto.com`.
 *
 * @see https://docs.gusto.com/app-integrations/docs/authentication
 * @see https://docs.gusto.com/app-integrations/docs/api-versioning
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.gusto.com";
/** Dated REST API version this package is generated against. */
export const DEFAULT_API_VERSION = "2026-06-15";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  readonly apiVersion: string;
}

/** `GustoOAuth` credentials fail with `TokenError` when they can't get or refresh the company's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "GustoCredentials",
  ) {}

/** Base URL and API version of the operations that send no credentials; `fromApiKey` and `CredentialsFromEnv` set them. */
export const ApiEndpoint = /*@__PURE__*/ Context.Reference<
  Effect.Effect<{ readonly apiBaseUrl: string; readonly apiVersion: string }>
>("GustoApiEndpoint", {
  defaultValue: () =>
    Effect.succeed({ apiBaseUrl: DEFAULT_API_BASE_URL, apiVersion: DEFAULT_API_VERSION }),
});

const layerOf = (config: Config): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(checkBaseUrl("Gusto apiBaseUrl", config.apiBaseUrl), (apiBaseUrl) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed({ ...config, apiBaseUrl })),
        Layer.succeed(ApiEndpoint, Effect.succeed({ apiBaseUrl, apiVersion: config.apiVersion })),
      ),
    ),
  );

/** Layer from a redacted access token + optional base URL and API version. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  readonly apiVersion?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layerOf({
    apiKey: config.apiKey,
    apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    apiVersion: config.apiVersion ?? DEFAULT_API_VERSION,
  });

/**
 * Reads GUSTO_ACCESS_TOKEN (or GUSTO_API_TOKEN / GUSTO_API_KEY),
 * GUSTO_API_BASE_URL, and GUSTO_API_VERSION.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey =
        (yield* EffectConfig.get("GUSTO_ACCESS_TOKEN")) ??
        (yield* EffectConfig.get("GUSTO_API_TOKEN")) ??
        (yield* EffectConfig.get("GUSTO_API_KEY"));

      if (!apiKey) {
        return yield* new ConfigError({
          message:
            "GUSTO_ACCESS_TOKEN (or GUSTO_API_TOKEN / GUSTO_API_KEY) environment variable is required",
        });
      }

      return {
        apiKey: Redacted.make(apiKey),
        apiBaseUrl: (yield* EffectConfig.get("GUSTO_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
        apiVersion: (yield* EffectConfig.get("GUSTO_API_VERSION")) ?? DEFAULT_API_VERSION,
      };
    }),
    layerOf,
  ),
);
