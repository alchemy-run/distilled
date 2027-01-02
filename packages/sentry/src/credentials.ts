/**
 * Sentry credentials -- hand-written.
 *
 * API-compatible port of the distilled v0 Neon credentials module: the
 * `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber).
 *
 * Sentry authenticates HTTP API requests with an auth token
 * (`Authorization: Bearer <token>`). Paths in the published OpenAPI document
 * already include the `/api/0` prefix, so `apiBaseUrl` is the instance origin
 * (`https://sentry.io`, a regional host like `https://us.sentry.io`, or a
 * self-hosted Sentry URL). For a user who signed in with OAuth,
 * `SentryOAuth.credentials` (`@distilled.cloud/sentry/OAuth`) refreshes the
 * user's token.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://sentry.io";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

/** `SentryOAuth.credentials` fails with `TokenError` when it can't get or refresh the user's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "SentryCredentials",
  ) {}

/** Layer from a redacted auth token + optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Sentry apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          apiKey: config.apiKey,
          apiBaseUrl,
        }),
    ),
  );

/**
 * Reads SENTRY_AUTH_TOKEN (required) and SENTRY_URL (optional).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey =
        (yield* EffectConfig.get("SENTRY_AUTH_TOKEN")) ??
        (yield* EffectConfig.get("SENTRY_API_KEY"));

      if (!apiKey) {
        return yield* new ConfigError({
          message: "SENTRY_AUTH_TOKEN (or SENTRY_API_KEY) environment variable is required",
        });
      }

      return {
        apiKey: Redacted.make(apiKey),
        apiBaseUrl: yield* checkBaseUrl(
          "SENTRY_URL (or SENTRY_API_BASE_URL)",
          (yield* EffectConfig.get("SENTRY_URL")) ??
            (yield* EffectConfig.get("SENTRY_API_BASE_URL")) ??
            DEFAULT_API_BASE_URL,
        ),
      };
    }),
    (config) => Effect.succeed(config),
  ),
);
