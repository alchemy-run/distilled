/**
 * Intercom credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). Intercom authenticates REST calls with an access
 * token as `Authorization: Bearer <token>` and versions the API with the
 * `Intercom-Version` header.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.intercom.io";
/** Dated REST API version this package is generated against. */
export const DEFAULT_API_VERSION = "2.16";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  readonly apiVersion: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "IntercomCredentials",
  ) {}

/** Layer from a redacted access token + optional base URL and API version. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  readonly apiVersion?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Intercom apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          apiKey: config.apiKey,
          apiBaseUrl,
          apiVersion: config.apiVersion ?? DEFAULT_API_VERSION,
        }),
    ),
  );

/**
 * Reads INTERCOM_ACCESS_TOKEN (or INTERCOM_API_KEY), INTERCOM_API_BASE_URL,
 * and INTERCOM_API_VERSION.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey =
        (yield* EffectConfig.get("INTERCOM_ACCESS_TOKEN")) ??
        (yield* EffectConfig.get("INTERCOM_API_KEY"));

      if (!apiKey) {
        return yield* new ConfigError({
          message: "INTERCOM_ACCESS_TOKEN (or INTERCOM_API_KEY) environment variable is required",
        });
      }

      return {
        apiKey: Redacted.make(apiKey),
        apiBaseUrl: yield* checkBaseUrl(
          "INTERCOM_API_BASE_URL",
          (yield* EffectConfig.get("INTERCOM_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
        ),
        apiVersion: (yield* EffectConfig.get("INTERCOM_API_VERSION")) ?? DEFAULT_API_VERSION,
      };
    }),
    (config) => Effect.succeed(config),
  ),
);
