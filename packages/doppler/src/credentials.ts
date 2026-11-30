import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
/**
 * Doppler credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). Auth is a Doppler API token sent as
 * `Authorization: Bearer <token>`.
 */
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Filter from "effect/Filter";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import * as Str from "effect/String";

export const DEFAULT_API_BASE_URL = "https://api.doppler.com";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "DopplerCredentials",
  ) {}

const validateToken = /*@__PURE__*/ Filter.compose(
  /*@__PURE__*/ Filter.mapFail(
    /*@__PURE__*/ Filter.compose(
      Filter.string,
      /*@__PURE__*/ Filter.fromPredicate((token: string) => Str.isNonEmpty(Str.trim(token))),
    ),
    () => new ConfigError({ message: "Doppler API token must not be empty" }),
  ),
  // Validate the actual HTTP header at setup, without imposing an ASCII-only
  // token format or exposing the token in a transport error.
  /*@__PURE__*/ Filter.mapFail(
    /*@__PURE__*/ Filter.try((token: string) => new Headers({ Authorization: `Bearer ${token}` })),
    () =>
      new ConfigError({ message: "Doppler API token is not a valid Authorization header value" }),
  ),
);

const normalizeOrigin = /*@__PURE__*/ Filter.mapFail(
  /*@__PURE__*/ Filter.compose(Filter.string, (value) => {
    const origin = originFromConfig("Doppler apiBaseUrl", value);
    return typeof origin === "string" ? Result.succeed(origin) : Result.fail(origin);
  }),
  // Do not expose an invalid configured value, which may contain credentials.
  () => new ConfigError({ message: "Doppler apiBaseUrl must be an HTTP(S) host or origin" }),
);

/**
 * Check the token and normalize the API origin at layer setup. Custom
 * credentials layers must use this check as well.
 */
export const check = /*@__PURE__*/ Effect.fnUntraced(function* (
  config: Config,
): Effect.fn.Return<Checked<Config>, ConfigError> {
  const token = yield* Effect.try({
    try: () => Redacted.value(config.apiKey),
    catch: () => new ConfigError({ message: "Doppler API token is unavailable" }),
  });
  yield* Effect.fromResult(validateToken(token));
  const apiBaseUrl = yield* Effect.fromResult(normalizeOrigin(config.apiBaseUrl));
  return { ...config, apiBaseUrl } as Checked<Config>;
});

const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, Effect.map(Effect.flatMap(config, check), Effect.succeed));

/** Layer from a redacted API token and optional base URL, checked at setup. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      apiKey: config.apiKey,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    }),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("DOPPLER_TOKEN").pipe(
    /*@__PURE__*/ EffectConfig.orElse(() => EffectConfig.Redacted("DOPPLER_API_KEY")),
  ),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("DOPPLER_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads DOPPLER_TOKEN or DOPPLER_API_KEY (required) and
 * DOPPLER_API_BASE_URL (optional).
 *
 * Uses the shared ConfigProvider-aware readers, so custom Effect
 * configuration sources work without a process environment. Configuration
 * is read once when the layer is built; failures are setup errors.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError((error) =>
      Match.valueTags(error, {
        ConfigError: (error) =>
          new ConfigError({
            key: error.key,
            message: "DOPPLER_TOKEN (or DOPPLER_API_KEY) environment variable is required",
          }),
        SourceError: () =>
          new ConfigError({ message: "Unable to read Doppler credential configuration" }),
      }),
    ),
  ),
);
