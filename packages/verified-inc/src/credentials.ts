/**
 * Verified Inc credentials -- hand-written.
 *
 * Verified Inc takes the brand's API key in the `Authorization` header with
 * no prefix (https://docs.verified.inc/reference/api/authentication.md).
 * Each key belongs to one brand and one environment: a Sandbox key works
 * only against `https://core-api.sandbox-verifiedinc.com`, a Production key
 * only against `https://core-api.verified.inc`
 * (https://docs.verified.inc/reference/api/environments.md). So the
 * environment is part of the credentials.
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

/** The Production API origin. Operation paths carry `/v2`. */
export const PRODUCTION_API_BASE_URL = "https://core-api.verified.inc";

/** The Sandbox API origin, which returns mock data. Operation paths carry `/v2`. */
export const SANDBOX_API_BASE_URL = "https://core-api.sandbox-verifiedinc.com";

/** The environment an API key belongs to. */
export type Environment = "production" | "sandbox";

export interface Config {
  /** A brand's API key, sent as `Authorization: <apiKey>`. Use it only server side. */
  readonly apiKey: Redacted.Redacted<string>;
  /** The environment the key belongs to. Defaults to `"production"`. */
  readonly environment?: Environment;
  /**
   * The API origin. Defaults to the origin of {@link Config.environment}.
   * Checked, it is an origin.
   */
  readonly apiBaseUrl?: string;
}

/** What the credentials resolve to once checked. */
export interface Resolved {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

/** What the service resolves: credentials that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Resolved>>>()(
    "VerifiedIncCredentials",
  ) {}

/**
 * Check `config`: the key must not be empty, the environment must be
 * `"production"` or `"sandbox"`, and `apiBaseUrl` must name an http(s)
 * origin (it becomes every request's host). For a `Credentials` layer of
 * your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Resolved>, ConfigError> => {
  if (Redacted.value(config.apiKey).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The Verified Inc API key must not be empty" }));
  }
  const environment = config.environment ?? "production";
  if (environment !== "production" && environment !== "sandbox") {
    return Effect.fail(
      new ConfigError({
        message: `The Verified Inc environment must be "production" or "sandbox", got "${String(environment)}"`,
      }),
    );
  }
  const apiBaseUrl = originFromConfig(
    "The Verified Inc API base URL",
    config.apiBaseUrl ??
      (environment === "sandbox" ? SANDBOX_API_BASE_URL : PRODUCTION_API_BASE_URL),
  );
  if (typeof apiBaseUrl !== "string") return Effect.fail(apiBaseUrl);
  return Effect.succeed({ apiKey: config.apiKey, apiBaseUrl } as Checked<Resolved>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/** Calls with a brand's API key. */
export const fromApiKey = (config: Config): Layer.Layer<Credentials, ConfigError> =>
  layer(Effect.succeed(config));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("VERIFIED_INC_API_KEY"),
  environment: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.String("VERIFIED_INC_ENVIRONMENT"),
  ),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.String("VERIFIED_INC_API_BASE_URL"),
  ),
});

/**
 * Credentials from `VERIFIED_INC_API_KEY` (required),
 * `VERIFIED_INC_ENVIRONMENT` (`production`, the default, or `sandbox`) and
 * `VERIFIED_INC_API_BASE_URL` (optional). They are read through
 * `@distilled.cloud/core/config`, so a provided `ConfigProvider` supplies
 * them, and checked once, when the layer is built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.map(({ apiKey, environment, apiBaseUrl }) => ({
      apiKey,
      ...(environment._tag === "Some" ? { environment: environment.value as Environment } : {}),
      ...(apiBaseUrl._tag === "Some" ? { apiBaseUrl: apiBaseUrl.value } : {}),
    })),
    /*@__PURE__*/ Effect.mapError(
      (cause) => new ConfigError({ message: `VERIFIED_INC_API_KEY is required: ${cause.message}` }),
    ),
  ),
);
