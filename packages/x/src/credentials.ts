/**
 * X credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ bearerToken, baseUrl }` per request;
 * the protocol sends the token as `Authorization: Bearer <token>`. Two of
 * the spec's three schemes are bearer tokens, and every operation accepts
 * one of them:
 *
 * - `OAuth2UserToken`: an OAuth 2.0 (PKCE) user access token, which acts as
 *   that user (post, like, send DMs, read `/2/users/me`).
 * - `BearerToken`: the app-only bearer token from the developer console,
 *   for public reads, streams and compliance jobs.
 *
 * The third, `UserToken` (OAuth 1.0a request signing), is never the only
 * scheme an operation accepts, so it is not supported.
 *
 * `X_BEARER_TOKEN` holds either token; `X_BASE_URL` points at another API
 * host. A user access token expires (after 2 hours by default): a caller
 * that refreshes it provides its own `Credentials` layer, whose effect runs
 * on every request.
 */
import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** X API v2 (the spec's `servers` entry). */
export const DEFAULT_BASE_URL = "https://api.x.com";

export interface Config {
  /** OAuth 2.0 user access token or app-only bearer token. */
  readonly bearerToken: Redacted.Redacted<string>;
  /** API origin, without a trailing slash. */
  readonly baseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()("XCredentials") {}

/** The checked configuration, or the `ConfigError` refusing its base URL. */
const check = (
  bearerToken: Redacted.Redacted<string>,
  baseUrl: string | undefined,
): Effect.Effect<Effect.Effect<Config>, ConfigError> => {
  const origin = originFromConfig("X base URL", baseUrl ?? DEFAULT_BASE_URL);
  return typeof origin === "string"
    ? Effect.succeed(Effect.succeed({ bearerToken, baseUrl: origin }))
    : Effect.fail(origin);
};

/**
 * Reads `X_BEARER_TOKEN` (required) and `X_BASE_URL` (optional), once: when
 * the layer is built. A missing token or a bad base URL fails the layer
 * with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ EffectConfig.all({
    bearerToken: /*@__PURE__*/ EffectConfig.Redacted("X_BEARER_TOKEN"),
    baseUrl: /*@__PURE__*/ EffectConfig.String("X_BASE_URL").pipe(
      /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_BASE_URL),
    ),
  }).pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "X_BEARER_TOKEN environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(({ bearerToken, baseUrl }) => check(bearerToken, baseUrl)),
  ),
);

/** Credentials from a redacted bearer token and an optional base URL. */
export const fromBearerToken = (config: {
  readonly bearerToken: Redacted.Redacted<string>;
  readonly baseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, check(config.bearerToken, config.baseUrl));

/**
 * Unauthenticated credentials for OAuth 2.0 token routes (`createOauth2Token`,
 * `revokeOauth2Token`) called before a bearer token exists.
 */
export const anonymous = (config?: {
  readonly baseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, check(Redacted.make(""), config?.baseUrl));
