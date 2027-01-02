/**
 * Neon credentials -- hand-written.
 *
 * API-compatible port of the distilled v0 Neon credentials module: the
 * `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber).
 *
 * A layer here reads and checks its configuration when it is built: a
 * missing `NEON_API_KEY` is a `ConfigError` at setup, and no call fails for
 * it (`AGENTS.md` rule 18).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://console.neon.tech/api/v2";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

/** `NeonOAuth.credentials` fails with `TokenError` when it can't get or refresh the user's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "NeonCredentials",
  ) {}

/** Layer from a redacted API key + optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Neon apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          apiKey: config.apiKey,
          apiBaseUrl,
        }),
    ),
  );

/**
 * Reads NEON_API_KEY (required) and NEON_API_BASE_URL (optional), once: when
 * the layer is built. A missing key fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.gen(function* () {
    const apiKey = yield* EffectConfig.get("NEON_API_KEY");

    if (!apiKey) {
      return yield* new ConfigError({
        message: "NEON_API_KEY environment variable is required",
      });
    }

    // The service holds an effect; this one can no longer fail.
    return Effect.succeed({
      apiKey: Redacted.make(apiKey),
      apiBaseUrl: yield* checkBaseUrl(
        "NEON_API_BASE_URL",
        (yield* EffectConfig.get("NEON_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
      ),
    });
  }),
);
