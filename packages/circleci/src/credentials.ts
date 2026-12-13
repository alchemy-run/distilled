/**
 * CircleCI credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ token, apiBaseUrl }` per request; the
 * protocol sends `Authorization: Bearer <token>`. CircleCI's v3 API accepts
 * only that header and rejects a token in the query string. A personal API
 * token or a project API token both work.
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

/** The CircleCI cloud API origin (the spec's `servers` entry); routes carry `/api/v3`. */
export const DEFAULT_API_BASE_URL = "https://circleci.com";

export interface Config {
  /** A CircleCI personal or project API token, sent as `Authorization: Bearer`. */
  readonly token: Redacted.Redacted<string>;
  /** API origin, without a trailing slash. Defaults to {@link DEFAULT_API_BASE_URL}. */
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "CircleCICredentials",
  ) {}

/**
 * Check `config`: `apiBaseUrl` must name an http(s) origin, and the token must
 * not be empty. For a `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const apiBaseUrl = originFromConfig("CircleCI API base URL", config.apiBaseUrl);
  if (typeof apiBaseUrl !== "string") return Effect.fail(apiBaseUrl);
  if (Redacted.value(config.token).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The CircleCI API token must not be empty" }));
  }
  return Effect.succeed({ apiBaseUrl, token: config.token } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/** Layer from a redacted API token and an optional API base URL. */
export const fromToken = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      token: config.token,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    }),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  token: /*@__PURE__*/ EffectConfig.Redacted("CIRCLECI_TOKEN"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("CIRCLECI_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `CIRCLECI_TOKEN` (required) and `CIRCLECI_API_BASE_URL` (optional,
 * default {@link DEFAULT_API_BASE_URL}).
 *
 * Configuration is read and checked once, when the layer is built: a missing
 * token or a bad base URL fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (cause) =>
        new ConfigError({
          message: `CircleCI credentials could not be read: ${cause.message}`,
        }),
    ),
  ),
);
