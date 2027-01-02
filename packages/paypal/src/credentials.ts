/**
 * PayPal credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). PayPal REST is OAuth 2.0 client-credentials: callers
 * hand an already-fetched access token, or `PaypalOAuth.appCredentials`
 * (`@distilled.cloud/paypal/OAuth`) gets and renews one. The protocol sends
 * it as `Authorization: Bearer <token>`.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenRequestFailed } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** PayPal live REST API root. Use `https://api-m.sandbox.paypal.com` for sandbox. */
export const DEFAULT_API_BASE_URL = "https://api-m.paypal.com";

export const SANDBOX_API_BASE_URL = "https://api-m.sandbox.paypal.com";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

/** `PaypalOAuth.appCredentials` fails with `TokenRequestFailed` when PayPal refuses the token request. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenRequestFailed>>()(
    "PaypalCredentials",
  ) {}

/** Layer from a redacted access token + optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Paypal apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          apiKey: config.apiKey,
          apiBaseUrl,
        }),
    ),
  );

/**
 * Reads PAYPAL_ACCESS_TOKEN (required) and PAYPAL_API_BASE_URL (optional).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey = yield* EffectConfig.get("PAYPAL_ACCESS_TOKEN");

      if (!apiKey) {
        return yield* new ConfigError({
          message: "PAYPAL_ACCESS_TOKEN environment variable is required",
        });
      }

      return {
        apiKey: Redacted.make(apiKey),
        apiBaseUrl: yield* checkBaseUrl(
          "PAYPAL_API_BASE_URL",
          (yield* EffectConfig.get("PAYPAL_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
        ),
      };
    }),
    (config) => Effect.succeed(config),
  ),
);
