/**
 * Braintrust credentials -- hand-written.
 *
 * The `Credentials` service holds an effect that resolves the current
 * credentials on every request (the protocol resolves it per request on the
 * calling fiber).
 *
 * A layer reads and checks its configuration once, when it is built
 * ({@link check}): a missing or blank `BRAINTRUST_API_KEY` or a malformed
 * `BRAINTRUST_API_URL` is a `ConfigError` at setup, and no call fails for it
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

/** The US Braintrust API origin. EU Cloud is `https://api-eu.braintrust.dev`. */
export const DEFAULT_API_BASE_URL = "https://api.braintrust.dev";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  /** Braintrust API origin, without a trailing slash. */
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "BraintrustCredentials",
  ) {}

/** An `http://` origin on a loopback host, the only place plain HTTP is allowed. */
const LOOPBACK = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/**
 * Check `config`: the API key must not be blank, and `apiBaseUrl` (default
 * {@link DEFAULT_API_BASE_URL}) must be an `https://` origin (`http://` only
 * on loopback). For a `Credentials` layer of your own.
 */
export const check = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Effect.Effect<Checked<Config>, ConfigError> => {
  if (Redacted.value(config.apiKey).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The Braintrust API key must not be empty" }));
  }
  const apiBaseUrl = originFromConfig(
    "Braintrust API URL",
    (config.apiBaseUrl ?? DEFAULT_API_BASE_URL).trim(),
  );
  if (typeof apiBaseUrl !== "string") return Effect.fail(apiBaseUrl);
  if (apiBaseUrl.startsWith("http:") && !LOOPBACK.test(apiBaseUrl)) {
    return Effect.fail(
      new ConfigError({
        message: `Braintrust API URL "${apiBaseUrl}" must use https:// (http:// is allowed only on loopback)`,
      }),
    );
  }
  return Effect.succeed({ apiKey: config.apiKey, apiBaseUrl } as Checked<Config>);
};

/** The same function as {@link check}. */
export const validateCredentials = check;

/**
 * The API origin for operations that send no credentials. The credentials
 * layers set it to their `apiBaseUrl`.
 */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "BraintrustApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

const checkedLayer = (checked: Checked<Config>): Layer.Layer<Credentials> =>
  Layer.mergeAll(
    Layer.succeed(Credentials, Effect.succeed(checked)),
    Layer.succeed(ApiBaseUrl, Effect.succeed(checked.apiBaseUrl)),
  );

/** Layer from a redacted API key and optional base URL, checked when it is built. */
export const fromApiKey = (
  config: Parameters<typeof check>[0],
): Layer.Layer<Credentials, ConfigError> => Layer.unwrap(Effect.map(check(config), checkedLayer));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("BRAINTRUST_API_KEY"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("BRAINTRUST_API_URL").pipe(
    /*@__PURE__*/ EffectConfig.orElse(() => EffectConfig.String("BRAINTRUST_API_BASE_URL")),
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `BRAINTRUST_API_KEY` (required) and `BRAINTRUST_API_URL` /
 * `BRAINTRUST_API_BASE_URL` (optional, default {@link DEFAULT_API_BASE_URL}),
 * once when the layer is built. A missing or invalid value fails the layer
 * with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError((cause) =>
      cause instanceof ConfigError
        ? cause
        : new ConfigError({
            message: `Braintrust credentials could not be read: ${cause.message}`,
          }),
    ),
    /*@__PURE__*/ Effect.flatMap(check),
    /*@__PURE__*/ Effect.map(checkedLayer),
  ),
);
