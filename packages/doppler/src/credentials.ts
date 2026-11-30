import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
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
import { pipe } from "effect/Function";
import * as Url from "effect/http/Url";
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

/** The credential string is checked without retaining or reporting its value. */
const validateApiToken = /*@__PURE__*/ Filter.compose(
  Filter.string,
  /*@__PURE__*/ Filter.fromPredicate((token: string) => /^[!-~]+$/.test(token)),
);

// WHATWG URL parsing also accepts shorthand such as "https:host" and
// silently removes tabs/newlines and empty userinfo. Require an explicit
// HTTP(S) authority without userinfo before normalizing the URL.
const parseEndpoint = /*@__PURE__*/ pipe(
  Filter.string,
  /*@__PURE__*/ Filter.compose(
    /*@__PURE__*/ Filter.fromPredicate(
      (url: string) =>
        /^https?:\/\/[^/?#\\\s@]+(?:[/?#]|$)/i.test(url) && !/[\\\s\p{Cc}]/u.test(url),
    ),
  ),
  /*@__PURE__*/ Filter.compose(Url.fromString),
  /*@__PURE__*/ Filter.compose(
    /*@__PURE__*/ Filter.fromPredicate(
      (url: URL) =>
        (url.protocol === "http:" || url.protocol === "https:") &&
        Str.isEmpty(url.username) &&
        Str.isEmpty(url.password) &&
        !Str.includes("?")(url.href) &&
        !Str.includes("#")(url.href),
    ),
  ),
);

const invalidToken = () =>
  new ConfigError({
    message: "Doppler API token must contain only non-empty printable ASCII without whitespace",
  });

const invalidUrl = () =>
  new ConfigError({
    message:
      "Doppler apiBaseUrl must be an absolute HTTP(S) URL without credentials, query or fragment",
  });

/**
 * Validate configuration before constructing a credentials layer.
 *
 * A token must be non-empty printable ASCII, with no whitespace or HTTP
 * header delimiters. The endpoint must be an absolute HTTP(S) URL, without
 * userinfo, query parameters, fragments or ambiguous URL syntax. Trailing
 * slashes are removed so appending an operation URI preserves its path prefix.
 * Failure messages never include the supplied token or URL.
 *
 * Custom credentials layers must use this check as well.
 */
export const check = /*@__PURE__*/ Effect.fnUntraced(function* (
  config: Config,
): Effect.fn.Return<Checked<Config>, ConfigError> {
  const token = yield* Effect.try({
    try: () => Redacted.value(config.apiKey),
    catch: () => new ConfigError({ message: "Doppler API token is unavailable" }),
  });
  // Map filter failures before lifting them into Effect, so neither a raw
  // credential nor a URL parser diagnostic becomes an observable error.
  yield* Effect.fromResult(Result.mapError(validateApiToken(token), invalidToken));
  const apiBaseUrl = yield* Effect.fromResult(
    Result.mapBoth(parseEndpoint(config.apiBaseUrl), {
      onFailure: invalidUrl,
      onSuccess: (url) => Str.replace(/\/+$/, "")(url.href),
    }),
  );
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
