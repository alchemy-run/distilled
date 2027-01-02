/**
 * PostHog credentials -- hand-written.
 *
 * API-compatible port of the distilled repo's posthog credentials module:
 * the `Credentials` service holds an *effect* that resolves the current
 * credentials on every request. The protocol resolves it per request
 * and formats the `Authorization: Bearer <key>` header.
 *
 * `PosthogOAuth.credentials` (`@distilled.cloud/posthog/OAuth`) signs a user
 * in and refreshes their OAuth token.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/**
 * Default PostHog API host (US Cloud).
 *
 * Override per-region by setting `POSTHOG_HOST` (e.g. `https://eu.posthog.com`
 * for EU Cloud, or your self-hosted instance URL). Operation paths in the spec
 * already include the `/api/...` prefix, so the host should NOT include it.
 */
export const DEFAULT_API_BASE_URL = "https://us.posthog.com";

export interface Config {
  /** PostHog Personal API key (sent as `Authorization: Bearer <key>`). */
  readonly apiKey: Redacted.Redacted<string>;
  /** Base host URL, e.g. `https://us.posthog.com`. */
  readonly apiBaseUrl: string;
}

/** `PosthogOAuth.credentials` fails with `TokenError` when it can't get or refresh the user's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "PosthogCredentials",
  ) {}

/**
 * The host of the operations that send no credentials. Default
 * {@link DEFAULT_API_BASE_URL}; `credentials` and `CredentialsFromEnv` set it
 * to their `apiBaseUrl`.
 */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "PosthogApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

const apiBaseUrlLayer = (apiBaseUrl: string) =>
  Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("POSTHOG_API_KEY"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("POSTHOG_HOST").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.mapError(
        () =>
          new ConfigError({
            message: "POSTHOG_API_KEY environment variable is required",
          }),
      ),
    ),
    (config) => credentials(config),
  ),
);

/** Convenience layer from a redacted key + optional host override. */
export const credentials = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(
      checkBaseUrl("Posthog apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Layer.mergeAll(
          Layer.succeed(Credentials, Effect.succeed({ apiKey: config.apiKey, apiBaseUrl })),
          apiBaseUrlLayer(apiBaseUrl),
        ),
    ),
  );
