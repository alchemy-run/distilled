/**
 * Sproutboat credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ apiKey, baseUrl }` per request; the
 * protocol sends the key as `Authorization: Bearer <key>`. The key is a team
 * API key (`sbk_...`) from the dashboard's Settings, API keys; it belongs to
 * one team and every call acts on that team's apps. `SPROUTBOAT_API_KEY`
 * holds it; `SPROUTBOAT_BASE_URL` points at another Cloud.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** Sproutboat Cloud (the spec's `servers` entry, and the CLI's default). */
export const DEFAULT_BASE_URL = "https://dash.sproutboat.com";

export interface Config {
  /** Team API key, `sbk_...`. */
  readonly apiKey: Redacted.Redacted<string>;
  /** API base URL, without a trailing slash. */
  readonly baseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "SproutboatCredentials",
  ) {}

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("SPROUTBOAT_API_KEY"),
  baseUrl: /*@__PURE__*/ EffectConfig.String("SPROUTBOAT_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_BASE_URL),
  ),
});

/**
 * The base URL of the operations that send no credentials (`getHealth`).
 * Default {@link DEFAULT_BASE_URL}; `fromApiKey` and `CredentialsFromEnv` set
 * it to their `baseUrl`.
 */
export const BaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>("SproutboatBaseUrl", {
  defaultValue: () => Effect.succeed(DEFAULT_BASE_URL),
});

const withBaseUrl = (config: Config): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(checkBaseUrl("Sproutboat baseUrl", config.baseUrl), (baseUrl) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed({ ...config, baseUrl })),
        Layer.succeed(BaseUrl, Effect.succeed(baseUrl)),
      ),
    ),
  );

/**
 * Reads `SPROUTBOAT_API_KEY` (required) and `SPROUTBOAT_BASE_URL` (optional).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.mapError(
        () => new ConfigError({ message: "SPROUTBOAT_API_KEY environment variable is required" }),
      ),
    ),
    withBaseUrl,
  ),
);

/** Credentials from a redacted team API key and an optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly baseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  withBaseUrl({
    apiKey: config.apiKey,
    baseUrl: config.baseUrl ?? DEFAULT_BASE_URL,
  });
