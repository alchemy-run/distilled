/**
 * Porkbun credentials -- hand-written.
 *
 * Porkbun authenticates with a public API key and a secret API key, sent as
 * `X-API-Key` / `X-Secret-API-Key` (header auth; the JSON-body form is
 * equivalent). The `Credentials` service holds an *effect* that resolves the
 * current credentials on every request (the protocol resolves it per
 * request on the calling fiber).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.porkbun.com/api/json/v3";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly secretApiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "PorkbunCredentials",
  ) {}

/** Auth headers for a resolved credentials config. */
export const formatHeaders = (config: Config): Record<string, string> => ({
  "X-API-Key": Redacted.value(config.apiKey),
  "X-Secret-API-Key": Redacted.value(config.secretApiKey),
});

/** Layer from a redacted API key pair + optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly secretApiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Porkbun apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          apiKey: config.apiKey,
          secretApiKey: config.secretApiKey,
          apiBaseUrl,
        }),
    ),
  );

/**
 * Reads PORKBUN_API_KEY and PORKBUN_SECRET_API_KEY (required) and
 * PORKBUN_API_BASE_URL (optional).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey = yield* EffectConfig.get("PORKBUN_API_KEY");
      const secretApiKey = yield* EffectConfig.get("PORKBUN_SECRET_API_KEY");

      if (!apiKey || !secretApiKey) {
        return yield* new ConfigError({
          message: "PORKBUN_API_KEY and PORKBUN_SECRET_API_KEY environment variables are required",
        });
      }

      return {
        apiKey: Redacted.make(apiKey),
        secretApiKey: Redacted.make(secretApiKey),
        apiBaseUrl: yield* checkBaseUrl(
          "PORKBUN_API_BASE_URL",
          (yield* EffectConfig.get("PORKBUN_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
        ),
      };
    }),
    (config) => Effect.succeed(config),
  ),
);
