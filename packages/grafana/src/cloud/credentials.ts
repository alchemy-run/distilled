/**
 * Grafana Cloud credentials -- hand-written.
 *
 * The grafana.com API takes a Grafana Cloud access policy token on every
 * call, as `Authorization: Bearer <token>`. Create one under
 * Administration -> Cloud access policies, with the scopes the calls need
 * (for example `stacks:read`).
 *
 * {@link Config.apiUrl} is the grafana.com origin (`https://grafana.com`),
 * as in Grafana's Terraform provider; the protocol adds the spec's `/api`
 * server prefix.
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

/** The grafana.com origin, the default of `GRAFANA_CLOUD_API_URL`. */
export const DEFAULT_API_URL = "https://grafana.com";

export interface Config {
  /** Grafana Cloud access policy token, sent as `Authorization: Bearer`. */
  readonly token: Redacted.Redacted<string>;
  /** The grafana.com origin, without `/api` and without a trailing slash. */
  readonly apiUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "GrafanaCloudCredentials",
  ) {}

/**
 * Check `config`: fails with `ConfigError` for an empty token or an API URL
 * that is not an http(s) origin (core `originFromConfig`). For a
 * `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  if (Redacted.value(config.token).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The Grafana Cloud token must not be empty" }));
  }
  const apiUrl = originFromConfig("Grafana Cloud API URL", config.apiUrl);
  if (typeof apiUrl !== "string") return Effect.fail(apiUrl);
  // The one place that says a Config is checked.
  return Effect.succeed({ token: config.token, apiUrl } as Checked<Config>);
};

/**
 * The grafana.com origin of the operations that send no credentials. Default
 * {@link DEFAULT_API_URL}; `credentials` and `CredentialsFromEnv` set it to
 * their checked `apiUrl`.
 */
export const ApiUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>("GrafanaCloudApiUrl", {
  defaultValue: () => Effect.succeed(DEFAULT_API_URL),
});

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(Effect.flatMap(config, check), (checked) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed(checked)),
        Layer.succeed(ApiUrl, Effect.succeed(checked.apiUrl)),
      ),
    ),
  );

/** Layer from a redacted access policy token, with an optional API URL. */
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

/** Same as {@link credentials}: a layer from a redacted access policy token. */
export const fromApiKey = credentials;

const envConfig = /*@__PURE__*/ EffectConfig.all({
  token: /*@__PURE__*/ EffectConfig.Redacted("GRAFANA_CLOUD_ACCESS_POLICY_TOKEN"),
  apiUrl: /*@__PURE__*/ EffectConfig.String("GRAFANA_CLOUD_API_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_URL),
  ),
});

/**
 * Reads `GRAFANA_CLOUD_ACCESS_POLICY_TOKEN` (required) and
 * `GRAFANA_CLOUD_API_URL` (optional, default {@link DEFAULT_API_URL}), the
 * names Grafana's Terraform provider reads. It follows whatever
 * `ConfigProvider` is installed (in a Worker, one built from `env`). The
 * environment is read, and the values checked, once: when the layer is
 * built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (e) =>
        new ConfigError({
          message: `Grafana Cloud credentials require GRAFANA_CLOUD_ACCESS_POLICY_TOKEN: ${e.message}`,
        }),
    ),
  ),
);
