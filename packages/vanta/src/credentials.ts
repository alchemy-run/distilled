/**
 * Vanta credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). Vanta authenticates with OAuth 2.0 bearer tokens:
 * callers hand an already-fetched access token; the protocol sends it as
 * `Authorization: Bearer <token>`.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** Vanta commercial API root. Use {@link GOV_API_BASE_URL} for Vanta Gov. */
export const DEFAULT_API_BASE_URL = "https://api.vanta.com";

/** Vanta Gov (FedRAMP) API root. */
export const GOV_API_BASE_URL = "https://api.vanta-gov.com";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()("VantaCredentials") {}

/** Layer from a redacted access token + optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Vanta apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          apiKey: config.apiKey,
          apiBaseUrl,
        }),
    ),
  );

/**
 * Reads VANTA_ACCESS_TOKEN (required) and VANTA_API_BASE_URL (optional).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey = yield* EffectConfig.get("VANTA_ACCESS_TOKEN");

      if (!apiKey) {
        return yield* new ConfigError({
          message: "VANTA_ACCESS_TOKEN environment variable is required",
        });
      }

      return {
        apiKey: Redacted.make(apiKey),
        apiBaseUrl: yield* checkBaseUrl(
          "VANTA_API_BASE_URL",
          (yield* EffectConfig.get("VANTA_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
        ),
      };
    }),
    (config) => Effect.succeed(config),
  ),
);
