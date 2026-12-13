/**
 * n8n credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ apiKey, baseUrl }` per request; the
 * protocol sends the key as `X-N8N-API-KEY` to `<baseUrl>/api/v1`. An API
 * key belongs to one n8n instance (n8n Cloud or self-hosted) and is created
 * in that instance's settings, so the instance URL has no default.
 *
 * `N8N_API_KEY` holds the key; `N8N_BASE_URL` is the instance origin, such
 * as `https://acme.app.n8n.cloud` or `http://localhost:5678`.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export interface Config {
  /** n8n API key, sent as `X-N8N-API-KEY`. */
  readonly apiKey: Redacted.Redacted<string>;
  /** Instance origin, without a trailing slash. The protocol adds `/api/v1`. */
  readonly baseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()("N8nCredentials") {}

/** The checked configuration, or the `ConfigError` refusing its base URL. */
const check = (
  apiKey: Redacted.Redacted<string>,
  baseUrl: string,
): Effect.Effect<Effect.Effect<Config>, ConfigError> => {
  const origin = originFromConfig("n8n base URL", baseUrl);
  return typeof origin === "string"
    ? Effect.succeed(Effect.succeed({ apiKey, baseUrl: origin }))
    : Effect.fail(origin);
};

/**
 * Reads `N8N_API_KEY` and `N8N_BASE_URL` (both required), once: when the
 * layer is built. A missing value or a bad base URL fails the layer with
 * `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ EffectConfig.all({
    apiKey: /*@__PURE__*/ EffectConfig.Redacted("N8N_API_KEY"),
    baseUrl: /*@__PURE__*/ EffectConfig.String("N8N_BASE_URL"),
  }).pipe(
    /*@__PURE__*/ Effect.mapError(
      () =>
        new ConfigError({
          message: "N8N_API_KEY and N8N_BASE_URL environment variables are required",
        }),
    ),
    /*@__PURE__*/ Effect.flatMap(({ apiKey, baseUrl }) => check(apiKey, baseUrl)),
  ),
);

/** Credentials from a redacted API key and the instance's base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly baseUrl: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, check(config.apiKey, config.baseUrl));
