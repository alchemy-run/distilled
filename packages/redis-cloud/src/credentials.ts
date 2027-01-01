/**
 * Redis Cloud credentials -- hand-written.
 *
 * Every REST request authenticates with two API keys (and optionally an SSO
 * token), sent as headers:
 *
 *   x-api-key         -- account key (identifies the Redis Cloud account)
 *   x-api-secret-key  -- user key (identifies the caller)
 *   x-auth-token      -- optional SSO token
 *
 * See https://redis.io/docs/latest/operate/rc/api/get-started/manage-api-keys/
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

/**
 * Redis Cloud API root. Operation paths already include `/v1/...`, so the
 * version is not part of the base URL.
 */
export const DEFAULT_API_BASE_URL = "https://api.redislabs.com";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiSecretKey: Redacted.Redacted<string>;
  readonly authToken?: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "RedisCloudCredentials",
  ) {}

/** Auth headers for a resolved credentials config. */
export const formatHeaders = (config: Config): Record<string, string> => {
  const headers: Record<string, string> = {
    "x-api-key": Redacted.value(config.apiKey),
    "x-api-secret-key": Redacted.value(config.apiSecretKey),
  };
  if (config.authToken !== undefined) {
    headers["x-auth-token"] = Redacted.value(config.authToken);
  }
  return headers;
};

/** Layer from a redacted account key + user secret + optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiSecretKey: Redacted.Redacted<string>;
  readonly authToken?: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("RedisCloud apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          apiKey: config.apiKey,
          apiSecretKey: config.apiSecretKey,
          authToken: config.authToken !== undefined ? config.authToken : undefined,
          apiBaseUrl,
        }),
    ),
  );

/**
 * Reads REDIS_CLOUD_API_KEY and REDIS_CLOUD_API_SECRET_KEY (required),
 * REDIS_CLOUD_AUTH_TOKEN and REDIS_CLOUD_API_BASE_URL (optional).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey = yield* EffectConfig.get("REDIS_CLOUD_API_KEY");
      const apiSecretKey = yield* EffectConfig.get("REDIS_CLOUD_API_SECRET_KEY");

      if (!apiKey || !apiSecretKey) {
        return yield* new ConfigError({
          message:
            "REDIS_CLOUD_API_KEY and REDIS_CLOUD_API_SECRET_KEY environment variables are required",
        });
      }

      const authToken = yield* EffectConfig.get("REDIS_CLOUD_AUTH_TOKEN");
      return {
        apiKey: Redacted.make(apiKey),
        apiSecretKey: Redacted.make(apiSecretKey),
        authToken: authToken !== undefined ? Redacted.make(authToken) : undefined,
        apiBaseUrl: yield* checkBaseUrl(
          "REDIS_CLOUD_API_BASE_URL",
          (yield* EffectConfig.get("REDIS_CLOUD_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
        ),
      };
    }),
    (config) => Effect.succeed(config),
  ),
);
