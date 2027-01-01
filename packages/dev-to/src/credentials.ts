/**
 * DEV (Forem) credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ apiKey?, bearerToken?, apiBaseUrl }`
 * per request. DEV / Forem accepts either an API key (`api-key` header) or a
 * delegated JWT (`Authorization: Bearer`), while public read endpoints work
 * without credentials ({@link anonymous} or {@link CredentialsFromEnv} with
 * no key set).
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

/** The public DEV (Forem) API origin (the spec's `servers` entry). */
export const DEFAULT_API_BASE_URL = "https://dev.to";

export interface Config {
  /** DEV / Forem API key, sent as the `api-key` header. */
  readonly apiKey?: Redacted.Redacted<string>;
  /** Optional delegated JWT access token, sent as `Authorization: Bearer`. */
  readonly bearerToken?: Redacted.Redacted<string>;
  /** Forem instance origin, without a trailing slash. Defaults to {@link DEFAULT_API_BASE_URL}. */
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "DevToCredentials",
  ) {}

/**
 * Check `config`: `apiBaseUrl` must name an http(s) origin, and any provided
 * secret must not be empty. For a `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const apiBaseUrl = originFromConfig("DEV API base URL", config.apiBaseUrl);
  if (typeof apiBaseUrl !== "string") return Effect.fail(apiBaseUrl);
  if (config.apiKey !== undefined && Redacted.value(config.apiKey).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The DEV API key must not be empty" }));
  }
  if (config.bearerToken !== undefined && Redacted.value(config.bearerToken).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The DEV bearer token must not be empty" }));
  }
  return Effect.succeed({
    apiBaseUrl,
    ...(config.apiKey !== undefined ? { apiKey: config.apiKey } : {}),
    ...(config.bearerToken !== undefined ? { bearerToken: config.bearerToken } : {}),
  } as Checked<Config>);
};

/** Origin of the operations that send no credentials; every credentials layer sets it. */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "DevToApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(Effect.flatMap(config, check), (checked) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed(checked)),
        Layer.succeed(ApiBaseUrl, Effect.succeed(checked.apiBaseUrl)),
      ),
    ),
  );

/**
 * Layer from an optional redacted API key / bearer token and optional Forem
 * instance base URL. Without a key, only public read operations succeed.
 */
export const credentials = (config: {
  readonly apiKey?: Redacted.Redacted<string>;
  readonly bearerToken?: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      ...(config.apiKey !== undefined ? { apiKey: config.apiKey } : {}),
      ...(config.bearerToken !== undefined ? { bearerToken: config.bearerToken } : {}),
    }),
  );

/** Layer for unauthenticated public reads (no auth headers). */
export const anonymous = (config?: {
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(Effect.succeed({ apiBaseUrl: config?.apiBaseUrl ?? DEFAULT_API_BASE_URL }));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("DEV_TO_API_KEY").pipe(EffectConfig.option),
  bearerToken: /*@__PURE__*/ EffectConfig.Redacted("DEV_TO_BEARER_TOKEN").pipe(EffectConfig.option),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("DEV_TO_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `DEV_TO_API_KEY` (optional -- omitted for anonymous public reads),
 * `DEV_TO_BEARER_TOKEN` (optional delegated JWT), and `DEV_TO_API_BASE_URL`
 * (optional, default {@link DEFAULT_API_BASE_URL}).
 *
 * Configuration is read and checked once, when the layer is built: a problem
 * fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (cause) =>
        new ConfigError({
          message: `DEV credentials could not be read: ${cause.message}`,
        }),
    ),
    /*@__PURE__*/ Effect.map(({ apiKey, bearerToken, apiBaseUrl }) => {
      const key = Option.getOrUndefined(apiKey);
      const token = Option.getOrUndefined(bearerToken);
      return {
        apiBaseUrl,
        ...(key !== undefined ? { apiKey: key } : {}),
        ...(token !== undefined ? { bearerToken: token } : {}),
      };
    }),
  ),
);
