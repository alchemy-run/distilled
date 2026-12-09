/**
 * Grafana Cloud credentials -- hand-written.
 *
 * The grafana.com API takes a Grafana Cloud access policy token on every
 * call, as `Authorization: Bearer <token>`. Create one under
 * Administration -> Cloud access policies, with the scopes the calls need
 * (for example `stacks:read`).
 *
 * Every path is relative to {@link Config.apiBaseUrl}, which holds the
 * spec's `/api` server prefix (`https://grafana.com/api`).
 *
 * The `Credentials` service holds an *effect* resolving the current config,
 * which the protocol runs per request on the calling fiber.
 *
 * A layer here reads and checks its configuration when it is built
 * ({@link check}): a missing or empty token, or a base URL that is not an
 * http(s) URL, is a `ConfigError` at setup, and no call fails for it
 * (`AGENTS.md` rule 18).
 */
import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** The grafana.com API, with the spec's `/api` server prefix. */
export const DEFAULT_API_BASE_URL = "https://grafana.com/api";

export interface Config {
  /** Grafana Cloud access policy token, sent as `Authorization: Bearer`. */
  readonly token: Redacted.Redacted<string>;
  /** Base URL with the `/api` prefix, without a trailing slash. */
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "GrafanaCloudCredentials",
  ) {}

/** An absolute http(s) URL with no user, query or fragment; a path is allowed. */
const isBaseUrl = (value: string): boolean => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return (
    (url.protocol === "https:" || url.protocol === "http:") &&
    url.username === "" &&
    url.password === "" &&
    url.search === "" &&
    url.hash === ""
  );
};

const trimSlash = (url: string): string => url.replace(/\/+$/, "");

/**
 * Check `config`: fails with `ConfigError` for an empty token or a base URL
 * that is not an absolute http(s) URL without credentials, query or
 * fragment. For a `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  if (Redacted.value(config.token).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The Grafana Cloud token must not be empty" }));
  }
  const apiBaseUrl = trimSlash(config.apiBaseUrl);
  if (!isBaseUrl(apiBaseUrl)) {
    return Effect.fail(
      new ConfigError({
        message: `The configured Grafana Cloud API base URL ${JSON.stringify(String(config.apiBaseUrl))} is not an absolute http(s) URL without credentials, query or fragment`,
      }),
    );
  }
  // The one place that says a Config is checked.
  return Effect.succeed({ token: config.token, apiBaseUrl } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/** Layer from a redacted access policy token, with an optional base URL. */
export const credentials = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      token: config.token,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    }),
  );

/** Same as {@link credentials}: a layer from a redacted access policy token. */
export const fromApiKey = credentials;

const envConfig = /*@__PURE__*/ EffectConfig.all({
  token: /*@__PURE__*/ EffectConfig.Redacted("GRAFANA_CLOUD_TOKEN"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("GRAFANA_CLOUD_API_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `GRAFANA_CLOUD_TOKEN` (required) and `GRAFANA_CLOUD_API_URL`
 * (optional, default {@link DEFAULT_API_BASE_URL}). It follows whatever
 * `ConfigProvider` is installed (in a Worker, one built from `env`). The
 * environment is read, and the values checked, once: when the layer is
 * built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (e) =>
        new ConfigError({
          message: `Grafana Cloud credentials require GRAFANA_CLOUD_TOKEN: ${e.message}`,
        }),
    ),
  ),
);
