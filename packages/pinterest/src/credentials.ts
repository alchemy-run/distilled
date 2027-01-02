/**
 * Pinterest credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ accessToken, baseUrl }` per request;
 * the protocol sends the token as `Authorization: Bearer <token>`. Every
 * operation accepts an OAuth 2.0 user access token (`pinterest_oauth2`).
 * Some ad and catalog reads also accept a `client_credentials` app token,
 * and the conversion events endpoints accept the conversion access token
 * from Ads Manager (`conversion_token`); all three are bearer tokens.
 *
 * `PINTEREST_ACCESS_TOKEN` holds the token; `PINTEREST_BASE_URL` points at
 * another API host, such as {@link SANDBOX_BASE_URL} for an app on trial
 * access. An access token expires (after 30 days):
 * `PinterestOAuth.credentials` (`@distilled.cloud/pinterest/OAuth`)
 * refreshes it.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** The Pinterest API host (the spec's `servers` entry, without `/v5`). */
export const DEFAULT_BASE_URL = "https://api.pinterest.com";

/** The sandbox host, for apps on trial access. */
export const SANDBOX_BASE_URL = "https://api-sandbox.pinterest.com";

export interface Config {
  /** OAuth 2.0 access token (user, client credentials or conversion token). */
  readonly accessToken: Redacted.Redacted<string>;
  /** API origin, without a trailing slash. The protocol adds `/v5`. */
  readonly baseUrl: string;
}

/** `PinterestOAuth.credentials` fails with `TokenError` when it can't get or refresh the user's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "PinterestCredentials",
  ) {}

/** The checked configuration, or the `ConfigError` refusing its base URL. */
const check = (
  accessToken: Redacted.Redacted<string>,
  baseUrl: string | undefined,
): Effect.Effect<Effect.Effect<Config>, ConfigError> => {
  const origin = originFromConfig("Pinterest base URL", baseUrl ?? DEFAULT_BASE_URL);
  return typeof origin === "string"
    ? Effect.succeed(Effect.succeed({ accessToken, baseUrl: origin }))
    : Effect.fail(origin);
};

/**
 * Reads `PINTEREST_ACCESS_TOKEN` (required) and `PINTEREST_BASE_URL`
 * (optional), once: when the layer is built. A missing token or a bad base
 * URL fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ EffectConfig.all({
    accessToken: /*@__PURE__*/ EffectConfig.Redacted("PINTEREST_ACCESS_TOKEN"),
    baseUrl: /*@__PURE__*/ EffectConfig.String("PINTEREST_BASE_URL").pipe(
      /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_BASE_URL),
    ),
  }).pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "PINTEREST_ACCESS_TOKEN environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(({ accessToken, baseUrl }) => check(accessToken, baseUrl)),
  ),
);

/** Credentials from a redacted access token and an optional base URL. */
export const fromAccessToken = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly baseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, check(config.accessToken, config.baseUrl));
