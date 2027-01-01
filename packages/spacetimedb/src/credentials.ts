/**
 * SpacetimeDB credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). Auth is an OpenID Connect JWT sent as
 * `Authorization: Bearer <token>`. An empty token omits the header so
 * `/v1/database` anonymous access still works.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://maincloud.spacetimedb.com";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "SpacetimeDBCredentials",
  ) {}

/** Base URL of the operations that send no credentials; every credentials layer sets it. */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "SpacetimeDBApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

const layer = (config: Config): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(checkBaseUrl("SpacetimeDB apiBaseUrl", config.apiBaseUrl), (apiBaseUrl) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed({ ...config, apiBaseUrl })),
        Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
      ),
    ),
  );

/** Layer from a redacted token + optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer({
    apiKey: config.apiKey,
    apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
  });

/** Anonymous requests (no Authorization header). */
export const fromAnonymous = (config?: {
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  fromApiKey({ apiKey: Redacted.make(""), apiBaseUrl: config?.apiBaseUrl });

/**
 * Reads SPACETIMEDB_TOKEN or SPACETIME_TOKEN (optional -- empty is anonymous)
 * and SPACETIMEDB_API_BASE_URL or SPACETIMEDB_HOST (optional).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey =
        (yield* EffectConfig.get("SPACETIMEDB_TOKEN")) ??
        (yield* EffectConfig.get("SPACETIME_TOKEN")) ??
        "";
      const apiBaseUrl =
        (yield* EffectConfig.get("SPACETIMEDB_API_BASE_URL")) ??
        (yield* EffectConfig.get("SPACETIMEDB_HOST")) ??
        (yield* EffectConfig.get("SPACETIME_HOST")) ??
        DEFAULT_API_BASE_URL;

      if (!apiBaseUrl) {
        return yield* new ConfigError({
          message: "SPACETIMEDB_API_BASE_URL environment variable is required",
        });
      }

      return {
        apiKey: Redacted.make(apiKey),
        apiBaseUrl,
      };
    }),
    layer,
  ),
);
