/**
 * Snapchat credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ accessToken }` per request. The
 * Conversions API protocol sends the token as the `access_token` query
 * parameter, the one way Snap documents for every Conversions API endpoint.
 * It takes the long-lived Conversions API token from Ads Manager (Business
 * Details > Conversions API Tokens), which does not expire; the Test Events
 * endpoints (`/events/validate*`) also take an OAuth access token.
 *
 * `SNAPCHAT_ACCESS_TOKEN` holds the token. An OAuth access token expires
 * (after 60 minutes): `SnapchatOAuth.credentials`
 * (`@distilled.cloud/snapchat/OAuth`) refreshes it.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export interface Config {
  /** Conversions API token, or an OAuth access token. */
  readonly accessToken: Redacted.Redacted<string>;
}

/** `SnapchatOAuth.credentials` fails with `TokenError` when it can't get or refresh the user's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "SnapchatCredentials",
  ) {}

/**
 * Reads `SNAPCHAT_ACCESS_TOKEN` (required), once: when the layer is built. A
 * missing token fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ EffectConfig.Redacted("SNAPCHAT_ACCESS_TOKEN").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "SNAPCHAT_ACCESS_TOKEN environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.map((accessToken) => Effect.succeed({ accessToken })),
  ),
);

/** Credentials from a redacted access token. */
export const fromAccessToken = (config: {
  readonly accessToken: Redacted.Redacted<string>;
}): Layer.Layer<Credentials> =>
  Layer.succeed(Credentials, Effect.succeed({ accessToken: config.accessToken }));
