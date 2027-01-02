/**
 * Polar credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber).
 *
 * `PolarOAuth.credentials` (`@distilled.cloud/polar/OAuth`) signs a user in
 * and refreshes their OAuth token.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.polar.sh";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

/** `PolarOAuth.credentials` fails with `TokenError` when it can't get or refresh the user's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "PolarCredentials",
  ) {}

/** Layer from a redacted API key + optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Polar apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          apiKey: config.apiKey,
          apiBaseUrl,
        }),
    ),
  );

/**
 * Reads POLAR_API_KEY (required) and POLAR_API_BASE_URL (optional).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey = yield* EffectConfig.get("POLAR_API_KEY");

      if (!apiKey) {
        return yield* new ConfigError({
          message: "POLAR_API_KEY environment variable is required",
        });
      }

      return {
        apiKey: Redacted.make(apiKey),
        apiBaseUrl: yield* checkBaseUrl(
          "POLAR_API_BASE_URL",
          (yield* EffectConfig.get("POLAR_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
        ),
      };
    }),
    (config) => Effect.succeed(config),
  ),
);
