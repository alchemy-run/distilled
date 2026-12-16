/**
 * MotherDuck credentials -- hand-written.
 *
 * MotherDuck's REST API and its remote MCP server take an access token on
 * every call, as `Authorization: Bearer <token>`. Create one under
 * Settings -> Access Tokens. Managing service accounts and their tokens
 * needs the token of an organization Admin.
 *
 * {@link Config.apiUrl} is the API origin (`https://api.motherduck.com`).
 *
 * The `Credentials` service holds an *effect* resolving the current config,
 * which the protocol runs per request on the calling fiber.
 *
 * A layer here reads and checks its configuration when it is built
 * ({@link check}): a missing or empty token, or an API URL that is not an
 * origin, is a `ConfigError` at setup, and no call fails for it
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

/** The MotherDuck API origin, the default of `MOTHERDUCK_API_URL`. */
export const DEFAULT_API_URL = "https://api.motherduck.com";

export interface Config {
  /** MotherDuck access token, sent as `Authorization: Bearer`. */
  readonly token: Redacted.Redacted<string>;
  /** The API origin, without a trailing slash. */
  readonly apiUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "MotherDuckCredentials",
  ) {}

/**
 * Check `config`: fails with `ConfigError` for an empty token or an API URL
 * that is not an http(s) origin (core `originFromConfig`). For a
 * `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  if (Redacted.value(config.token).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The MotherDuck token must not be empty" }));
  }
  const apiUrl = originFromConfig("MotherDuck API URL", config.apiUrl);
  if (typeof apiUrl !== "string") return Effect.fail(apiUrl);
  // The one place that says a Config is checked.
  return Effect.succeed({ token: config.token, apiUrl } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/** Layer from a redacted access token, with an optional API URL. */
export const credentials = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly apiUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      token: config.token,
      apiUrl: config.apiUrl ?? DEFAULT_API_URL,
    }),
  );

/** Same as {@link credentials}: a layer from a redacted access token. */
export const fromApiKey = credentials;

const envConfig = /*@__PURE__*/ EffectConfig.all({
  token: /*@__PURE__*/ EffectConfig.Redacted("MOTHERDUCK_TOKEN"),
  apiUrl: /*@__PURE__*/ EffectConfig.String("MOTHERDUCK_API_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_URL),
  ),
});

/**
 * Reads `MOTHERDUCK_TOKEN` (required) and
 * `MOTHERDUCK_API_URL` (optional, default {@link DEFAULT_API_URL}).
 * `MOTHERDUCK_TOKEN` is the name MotherDuck's Terraform provider reads. It follows whatever
 * `ConfigProvider` is installed (in a Worker, one built from `env`). The
 * environment is read, and the values checked, once: when the layer is
 * built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (e) =>
        new ConfigError({
          message: `MotherDuck credentials require MOTHERDUCK_TOKEN: ${e.message}`,
        }),
    ),
  ),
);
