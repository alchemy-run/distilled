/**
 * Attio credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ apiKey, apiBaseUrl }` per request.
 * Attio takes a workspace API key or an OAuth access token the same way, as
 * `Authorization: Bearer <token>`.
 *
 * A layer reads and checks its configuration once, when it is built
 * ({@link check}), and fails there with `ConfigError`; no call fails for it
 * (`AGENTS.md` rule 18).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** The Attio REST API origin (the spec's `servers` entry). */
export const DEFAULT_API_BASE_URL = "https://api.attio.com";

export interface Config {
  /** Attio API key or OAuth access token, sent as `Authorization: Bearer`. */
  readonly apiKey: Redacted.Redacted<string>;
  /** API origin, without a trailing slash. Defaults to {@link DEFAULT_API_BASE_URL}. */
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "AttioCredentials",
  ) {}

/**
 * Check `config`: `apiBaseUrl` must name an http(s) origin, and the API key
 * must not be empty. For a `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const apiBaseUrl = originFromConfig("Attio API base URL", config.apiBaseUrl);
  if (typeof apiBaseUrl !== "string") return Effect.fail(apiBaseUrl);
  if (Redacted.value(config.apiKey).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The Attio API key must not be empty" }));
  }
  return Effect.succeed({ apiKey: config.apiKey, apiBaseUrl } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/** Layer from a redacted API key (or OAuth access token) and optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      apiKey: config.apiKey,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    }),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("ATTIO_API_KEY"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("ATTIO_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `ATTIO_API_KEY` (required) and `ATTIO_API_BASE_URL` (optional, default
 * {@link DEFAULT_API_BASE_URL}).
 *
 * Configuration is read and checked once, when the layer is built: a missing
 * key or a bad URL fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (cause) =>
        new ConfigError({
          message: `Attio credentials could not be read: ${cause.message}`,
        }),
    ),
  ),
);
