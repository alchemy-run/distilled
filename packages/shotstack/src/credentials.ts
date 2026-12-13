/**
 * Shotstack credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ apiKey, stage, apiBaseUrl }` per
 * request. Shotstack authenticates every API (Edit, Serve, Ingest) with the
 * `x-api-key` header and routes each environment via the stage path segment:
 * `v1` for production (default) or `stage` for the development sandbox. Each
 * API key is bound to one environment.
 *
 * A layer here reads and checks its configuration when it is built
 * ({@link check}): a missing `SHOTSTACK_API_KEY` or an unknown `SHOTSTACK_STAGE`
 * fails the layer with `ConfigError`, and no call fails for it.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** Shotstack API host (Edit, Serve, and Ingest share this root). */
export const DEFAULT_API_BASE_URL = "https://api.shotstack.io";

/** Shotstack environment stage: `v1` (production) or `stage` (sandbox). */
export type Stage = "v1" | "stage";

/** Production stage (default in the Shotstack OpenAPI specification). */
export const DEFAULT_STAGE: Stage = "v1";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly stage: Stage;
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "ShotstackCredentials",
  ) {}

const isStage = (value: string): value is Stage => value === "v1" || value === "stage";

/**
 * Check `config`: fails with `ConfigError` for a stage other than `"v1"` or
 * `"stage"` or an `apiBaseUrl` that is not an http(s) origin, and normalizes
 * `apiBaseUrl` to its origin. For a
 * `Credentials` layer written by hand.
 */
export const check = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly stage: string;
  readonly apiBaseUrl: string;
}): Effect.Effect<Checked<Config>, ConfigError> => {
  if (!isStage(config.stage)) {
    return Effect.fail(
      new ConfigError({
        key: "SHOTSTACK_STAGE",
        message: `Invalid Shotstack stage ${JSON.stringify(String(config.stage))}: expected "v1" or "stage"`,
      }),
    );
  }
  const apiBaseUrl = originFromConfig("Shotstack apiBaseUrl", config.apiBaseUrl);
  if (typeof apiBaseUrl !== "string") return Effect.fail(apiBaseUrl);
  const normalized: Config = {
    apiKey: config.apiKey,
    stage: config.stage,
    apiBaseUrl,
  };
  return Effect.succeed(normalized as Checked<Config>);
};

const layer = (
  config: Effect.Effect<
    {
      readonly apiKey: Redacted.Redacted<string>;
      readonly stage: string;
      readonly apiBaseUrl: string;
    },
    ConfigError
  >,
): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/** Layer from a redacted API key + optional stage (`"v1"` or `"stage"`) and base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly stage?: Stage;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      apiKey: config.apiKey,
      stage: config.stage ?? DEFAULT_STAGE,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    }),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("SHOTSTACK_API_KEY"),
  stage: /*@__PURE__*/ EffectConfig.String("SHOTSTACK_STAGE").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_STAGE),
  ),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("SHOTSTACK_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `SHOTSTACK_API_KEY` (required), `SHOTSTACK_STAGE` (optional, `"v1"` or
 * `"stage"`, default `"v1"`), and `SHOTSTACK_API_BASE_URL` (optional, default
 * `https://api.shotstack.io`) once when the layer is built. A missing key or
 * invalid stage fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      () =>
        new ConfigError({
          key: "SHOTSTACK_API_KEY",
          message: "SHOTSTACK_API_KEY environment variable is required",
        }),
    ),
  ),
);
