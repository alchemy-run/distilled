/**
 * Elasticsearch credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber).
 *
 * Elasticsearch authenticates REST requests with an API key sent as
 * `Authorization: ApiKey <key>` (the encoded form produced by the create
 * API key API, or Elastic Cloud's `ELASTIC_API_KEY`).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** Default local Elasticsearch HTTP endpoint. */
export const DEFAULT_API_BASE_URL = "http://localhost:9200";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "ElasticsearchCredentials",
  ) {}

/** Layer from a redacted API key + optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Elasticsearch apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          apiKey: config.apiKey,
          apiBaseUrl,
        }),
    ),
  );

/**
 * Reads ELASTICSEARCH_API_KEY (required) and ELASTICSEARCH_API_BASE_URL
 * (optional).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey = yield* EffectConfig.get("ELASTICSEARCH_API_KEY");

      if (!apiKey) {
        return yield* new ConfigError({
          message: "ELASTICSEARCH_API_KEY environment variable is required",
        });
      }

      return {
        apiKey: Redacted.make(apiKey),
        apiBaseUrl: yield* checkBaseUrl(
          "ELASTICSEARCH_API_BASE_URL",
          (yield* EffectConfig.get("ELASTICSEARCH_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
        ),
      };
    }),
    (config) => Effect.succeed(config),
  ),
);
