/**
 * Radar credentials -- hand-written.
 *
 * Radar takes the project's API key in the `Authorization` header with no
 * prefix (https://docs.radar.com/api/fundamentals.md#authentication). Each
 * project has four keys: a publishable and a secret key, each for the Test
 * and the Live environment. The key decides which data a call reads and
 * writes, and each operation says which key type it needs: secret keys
 * (`prj_live_sk_...`) for the operations that read or change project data,
 * publishable keys (`prj_live_pk_...`) for the ones that are safe to call
 * from a client, and Maps, which refuses secret keys.
 *
 * A layer reads and checks its configuration when it is built ({@link check})
 * and fails there with `ConfigError`; no call fails for it (`AGENTS.md`
 * rule 18).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** Radar's API origin. Operation paths carry `/v1` (or `/maps`). */
export const DEFAULT_API_BASE_URL = "https://api.radar.io";

export interface Config {
  /** A secret or publishable project key, sent as `Authorization: <apiKey>`. */
  readonly apiKey: Redacted.Redacted<string>;
  /** The API origin. Defaults to {@link DEFAULT_API_BASE_URL}. Checked, it is an origin. */
  readonly apiBaseUrl?: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Required<Config>>>>()(
    "RadarCredentials",
  ) {}

/**
 * Check `config`: the key must not be empty, and `apiBaseUrl` must name an
 * http(s) origin (it becomes every request's host). For a `Credentials`
 * layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Required<Config>>, ConfigError> => {
  if (Redacted.value(config.apiKey).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The Radar API key must not be empty" }));
  }
  const apiBaseUrl = originFromConfig(
    "The Radar API base URL",
    config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
  );
  if (typeof apiBaseUrl !== "string") return Effect.fail(apiBaseUrl);
  // The one place that says a Config is checked.
  return Effect.succeed({ apiKey: config.apiKey, apiBaseUrl } as Checked<Required<Config>>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/** Calls with a secret or publishable project key. */
export const fromApiKey = (config: Config): Layer.Layer<Credentials, ConfigError> =>
  layer(Effect.succeed(config));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("RADAR_API_KEY"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.String("RADAR_API_BASE_URL"),
  ),
});

/**
 * Credentials from `RADAR_API_KEY` (required) and `RADAR_API_BASE_URL`
 * (optional). They are read through `@distilled.cloud/core/config`, so a
 * provided `ConfigProvider` supplies them, and checked once, when the layer
 * is built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.map(({ apiKey, apiBaseUrl }) => ({
      apiKey,
      ...(apiBaseUrl._tag === "Some" ? { apiBaseUrl: apiBaseUrl.value } : {}),
    })),
    /*@__PURE__*/ Effect.mapError(
      (cause) => new ConfigError({ message: `RADAR_API_KEY is required: ${cause.message}` }),
    ),
  ),
);
