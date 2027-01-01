/**
 * Squarespace credentials -- hand-written.
 *
 * API-compatible port of the distilled v0-style credentials module: the
 * `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber).
 *
 * Commerce APIs accept an API key or OAuth access token as
 * `Authorization: Bearer ...`. Requests without a User-Agent are rejected.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.squarespace.com";

/**
 * Squarespace rejects requests without a User-Agent and rate-limits
 * generic client defaults more strictly.
 */
export const DEFAULT_USER_AGENT = "distilled.cloud-squarespace";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  readonly userAgent: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "SquarespaceCredentials",
  ) {}

/** Layer from a redacted API key + optional base URL / User-Agent. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  readonly userAgent?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Squarespace apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          apiKey: config.apiKey,
          apiBaseUrl,
          userAgent: config.userAgent ?? DEFAULT_USER_AGENT,
        }),
    ),
  );

/**
 * Reads SQUARESPACE_API_KEY (required) and optional base URL / User-Agent.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey = yield* EffectConfig.get("SQUARESPACE_API_KEY");

      if (!apiKey) {
        return yield* new ConfigError({
          message: "SQUARESPACE_API_KEY environment variable is required",
        });
      }

      return {
        apiKey: Redacted.make(apiKey),
        apiBaseUrl: yield* checkBaseUrl(
          "SQUARESPACE_API_BASE_URL",
          (yield* EffectConfig.get("SQUARESPACE_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
        ),
        userAgent: (yield* EffectConfig.get("SQUARESPACE_USER_AGENT")) ?? DEFAULT_USER_AGENT,
      };
    }),
    (config) => Effect.succeed(config),
  ),
);
