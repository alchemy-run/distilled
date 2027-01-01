/**
 * Unkey credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). Unkey authenticates with a root key as
 * `Authorization: Bearer <rootKey>`.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.unkey.com";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()("UnkeyCredentials") {}

/** Base URL of the operations that send no credentials; `fromApiKey` and `CredentialsFromEnv` set it. */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "UnkeyApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

const layerOf = (config: Config): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(checkBaseUrl("Unkey apiBaseUrl", config.apiBaseUrl), (apiBaseUrl) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed({ ...config, apiBaseUrl })),
        Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
      ),
    ),
  );

/** Layer from a redacted root key + optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layerOf({
    apiKey: config.apiKey,
    apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
  });

/**
 * Reads UNKEY_ROOT_KEY (required) and UNKEY_API_BASE_URL (optional).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey = yield* EffectConfig.get("UNKEY_ROOT_KEY");

      if (!apiKey) {
        return yield* new ConfigError({
          message: "UNKEY_ROOT_KEY environment variable is required",
        });
      }

      return {
        apiKey: Redacted.make(apiKey),
        apiBaseUrl: (yield* EffectConfig.get("UNKEY_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
      };
    }),
    layerOf,
  ),
);
