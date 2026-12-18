/**
 * Claude Platform (Anthropic) credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ apiKey, authToken, apiBaseUrl,
 * version }` per request; the protocol formats the credential and
 * `anthropic-version` headers from it.
 *
 * - `apiKey` is sent as `x-api-key`: a Claude API key, or an Admin API key
 *   for the `organizations` operations.
 * - `authToken` is sent as `Authorization: Bearer` instead, and no
 *   `x-api-key` goes with it: an OAuth access token (`ant auth login`, which
 *   the service-account and federation operations require with the
 *   `org:admin` scope), or a self-hosted environment's key for the worker
 *   endpoints. Those endpoints answer 401 to an API key.
 *
 * The API requires `anthropic-version` on every request. It defaults to the
 * version this package is generated against; an operation's own
 * `anthropic-version` member overrides it for one call.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";

/** The API root (the spec's `servers` entry; routes carry `/v1`). */
export const DEFAULT_API_BASE_URL = "https://api.anthropic.com";

/** The `anthropic-version` this package is generated against. */
export const DEFAULT_ANTHROPIC_VERSION = "2026-10-21";

export interface Config {
  /** Sent as `x-api-key`. Ignored when `authToken` is set. */
  readonly apiKey: Redacted.Redacted<string>;
  /** Sent as `Authorization: Bearer`, in place of `x-api-key`. */
  readonly authToken?: Redacted.Redacted<string> | undefined;
  readonly apiBaseUrl: string;
  readonly version: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "AnthropicCredentials",
  ) {}

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("ANTHROPIC_API_KEY").pipe(
    /*@__PURE__*/ EffectConfig.option,
  ),
  authToken: /*@__PURE__*/ EffectConfig.Redacted("ANTHROPIC_AUTH_TOKEN").pipe(
    /*@__PURE__*/ EffectConfig.option,
  ),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("ANTHROPIC_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
  version: /*@__PURE__*/ EffectConfig.String("ANTHROPIC_VERSION").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_ANTHROPIC_VERSION),
  ),
});

/**
 * Reads ANTHROPIC_API_KEY or ANTHROPIC_AUTH_TOKEN, and optionally
 * ANTHROPIC_BASE_URL and ANTHROPIC_VERSION. With both set, the API key is
 * the credential sent, as in Anthropic's own SDKs and CLI: unset it to use
 * the token.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.flatMap(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.mapError(
        () =>
          new ConfigError({
            message: "ANTHROPIC_BASE_URL or ANTHROPIC_VERSION could not be read",
          }),
      ),
    ),
    (config) =>
      Option.isNone(config.apiKey) && Option.isNone(config.authToken)
        ? Effect.fail(
            new ConfigError({
              message: "ANTHROPIC_API_KEY or ANTHROPIC_AUTH_TOKEN environment variable is required",
            }),
          )
        : Effect.succeed(
            Effect.succeed({
              apiKey: Option.getOrElse(config.apiKey, () => Redacted.make("")),
              authToken: Option.isSome(config.apiKey)
                ? undefined
                : Option.getOrUndefined(config.authToken),
              apiBaseUrl: config.apiBaseUrl,
              version: config.version,
            } satisfies Config),
          ),
  ),
);

/**
 * Layer from a redacted API key or auth token, plus an optional base URL
 * and API version. Give `authToken` for the operations that take a bearer
 * token; `apiKey` may then be left out.
 */
export const credentials = (config: {
  readonly apiKey?: Redacted.Redacted<string>;
  readonly authToken?: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  readonly version?: string;
}): Layer.Layer<Credentials> =>
  Layer.succeed(
    Credentials,
    Effect.succeed({
      apiKey: config.apiKey ?? Redacted.make(""),
      authToken: config.authToken,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      version: config.version ?? DEFAULT_ANTHROPIC_VERSION,
    }),
  );
