/**
 * RunReveal credentials -- hand-written.
 *
 * RunReveal takes a workspace API token as `Authorization: Basic <token>`,
 * the token as issued, with no `user:password` encoding
 * (https://docs.runreveal.com/api-reference#authentication). The token is
 * scoped to the workspace it was created in, so it also picks the workspace.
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

/** The RunReveal API origin (the spec's `servers` entry). */
export const DEFAULT_API_BASE_URL = "https://api.runreveal.com";

export interface Config {
  /** A RunReveal API token, sent as `Authorization: Basic <token>`. */
  readonly apiToken: Redacted.Redacted<string>;
  /** API origin, without a trailing slash. Defaults to {@link DEFAULT_API_BASE_URL}. */
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "RunRevealCredentials",
  ) {}

/**
 * Check `config`: `apiBaseUrl` must name an http(s) origin, and the token
 * must not be empty. For a `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const apiBaseUrl = originFromConfig("RunReveal API base URL", config.apiBaseUrl);
  if (typeof apiBaseUrl !== "string") return Effect.fail(apiBaseUrl);
  if (Redacted.value(config.apiToken).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The RunReveal API token must not be empty" }));
  }
  return Effect.succeed({ apiToken: config.apiToken, apiBaseUrl } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/** Layer from a redacted API token and an optional base URL. */
export const fromApiToken = (config: {
  readonly apiToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      apiToken: config.apiToken,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    }),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiToken: /*@__PURE__*/ EffectConfig.Redacted("RUNREVEAL_TOKEN"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("RUNREVEAL_BASEURL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `RUNREVEAL_TOKEN` (required) and `RUNREVEAL_BASEURL` (optional,
 * default {@link DEFAULT_API_BASE_URL}), the variables the official
 * `runreveal` CLI reads.
 *
 * Configuration is read and checked once, when the layer is built: a missing
 * token or a bad URL fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (cause) =>
        new ConfigError({
          message: `RunReveal credentials could not be read: ${cause.message}`,
        }),
    ),
  ),
);
