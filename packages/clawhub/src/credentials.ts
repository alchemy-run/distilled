/**
 * ClawHub credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ token?, apiBaseUrl }` per request;
 * the protocol sends `Authorization: Bearer <token>` when a token is present.
 *
 * Public catalog reads (skills, packages, plugins, SDK usage, templates feed)
 * work without a token ({@link anonymous} or {@link CredentialsFromEnv} with
 * `CLAWHUB_TOKEN` unset). Authenticated calls (`whoami`, `publishSkill`,
 * `deleteSkill`, `undeleteSkill`) and higher rate limits require a ClawHub
 * API token.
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
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";

/** The public ClawHub API origin (the spec's `servers` entry). */
export const DEFAULT_API_BASE_URL = "https://clawhub.ai";

export interface Config {
  /** Sent as `Authorization: Bearer`; omit for public catalog reads. */
  readonly token?: Redacted.Redacted<string>;
  /** API origin, without a trailing slash. Defaults to {@link DEFAULT_API_BASE_URL}. */
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "ClawhubCredentials",
  ) {}

/**
 * Check `config`: `apiBaseUrl` must name an http(s) origin, and a provided
 * token must not be empty. For a `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const apiBaseUrl = originFromConfig("ClawHub API base URL", config.apiBaseUrl);
  if (typeof apiBaseUrl !== "string") return Effect.fail(apiBaseUrl);
  if (config.token !== undefined && Redacted.value(config.token).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The ClawHub API token must not be empty" }));
  }
  return Effect.succeed({
    apiBaseUrl,
    ...(config.token !== undefined ? { token: config.token } : {}),
  } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/**
 * Layer from an optional redacted token and optional API base URL.
 * Without a token, only public read operations succeed.
 */
export const credentials = (config: {
  readonly token?: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      ...(config.token !== undefined ? { token: config.token } : {}),
    }),
  );

/** Layer for unauthenticated public catalog reads (no `Authorization` header). */
export const anonymous = (config?: {
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(Effect.succeed({ apiBaseUrl: config?.apiBaseUrl ?? DEFAULT_API_BASE_URL }));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  token: /*@__PURE__*/ EffectConfig.Redacted("CLAWHUB_TOKEN").pipe(EffectConfig.option),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("CLAWHUB_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `CLAWHUB_TOKEN` (optional -- omitted for anonymous public reads) and
 * `CLAWHUB_API_BASE_URL` (optional, default {@link DEFAULT_API_BASE_URL}).
 *
 * Configuration is read and checked once, when the layer is built: a problem
 * fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (cause) =>
        new ConfigError({
          message: `ClawHub credentials could not be read: ${cause.message}`,
        }),
    ),
    /*@__PURE__*/ Effect.map(({ token, apiBaseUrl }) => {
      const value = Option.getOrUndefined(token);
      return {
        apiBaseUrl,
        ...(value !== undefined ? { token: value } : {}),
      };
    }),
  ),
);
