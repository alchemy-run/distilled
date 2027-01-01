/**
 * Trigger.dev credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.trigger.dev";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "TriggerDevCredentials",
  ) {}

/**
 * The base URL of the operations that send no credentials
 * (`getTimezonesV1`). Default {@link DEFAULT_API_BASE_URL}; `fromApiKey` and
 * `CredentialsFromEnv` set it to their `apiBaseUrl`.
 */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "TriggerDevApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

const withApiBaseUrl = (config: Config): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(checkBaseUrl("TriggerDev apiBaseUrl", config.apiBaseUrl), (apiBaseUrl) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed({ ...config, apiBaseUrl })),
        Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
      ),
    ),
  );

/** Layer from a redacted API key + optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  withApiBaseUrl({
    apiKey: config.apiKey,
    apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
  });

/**
 * Reads TRIGGER_DEV_API_KEY (required) and TRIGGER_DEV_API_BASE_URL
 * (optional). TRIGGER_SECRET_KEY is accepted as a vendor-docs alias.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey =
        (yield* EffectConfig.get("TRIGGER_DEV_API_KEY")) ??
        (yield* EffectConfig.get("TRIGGER_SECRET_KEY"));

      if (!apiKey) {
        return yield* new ConfigError({
          message: "TRIGGER_DEV_API_KEY (or TRIGGER_SECRET_KEY) environment variable is required",
        });
      }

      return {
        apiKey: Redacted.make(apiKey),
        apiBaseUrl: (yield* EffectConfig.get("TRIGGER_DEV_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
      };
    }),
    withApiBaseUrl,
  ),
);
