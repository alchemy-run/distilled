/**
 * Slack credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ token, apiBaseUrl }` per request; the
 * protocol formats the `Authorization: Bearer <token>` header from it.
 *
 * Slack authorizes Web API calls with one bearer token, and the token's
 * PREFIX carries its kind (https://docs.slack.dev/authentication/tokens):
 *   * `xoxb-...` -- a bot token (what almost every integration uses)
 *   * `xoxp-...` -- a user token, for calls made on behalf of a user
 *   * `xoxe.xoxb-...` / `xoxe.xoxp-...` -- rotating (expiring) variants
 *   * `xapp-...` -- an app-level token (Socket Mode / `apps.connections.open`)
 * The header is the same for all of them, so there is no token-type knob.
 *
 * The OAuth exchange methods (`oauth.v2.access`, `openid.connect.token`, ...)
 * authenticate with `client_id`/`client_secret` args instead of a token, so
 * they need no `Credentials` layer.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/**
 * Slack Web API base URL. Every method is `POST/GET <base>/<method>`.
 * Override via `SLACK_API_URL` only to point at a proxy or a mock.
 */
export const DEFAULT_API_BASE_URL = "https://slack.com/api";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()("SlackCredentials") {}

const envConfig = /*@__PURE__*/ EffectConfig.all({
  // SLACK_BOT_TOKEN is the spelling Bolt and most hosting platforms use;
  // SLACK_TOKEN is the fallback (the node SDK's CLI convention).
  token: /*@__PURE__*/ EffectConfig.String("SLACK_BOT_TOKEN").pipe(
    /*@__PURE__*/ EffectConfig.orElse(() => EffectConfig.String("SLACK_TOKEN")),
  ),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("SLACK_API_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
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
            message: "SLACK_BOT_TOKEN (or SLACK_TOKEN) environment variable is required",
          }),
      ),
      /*@__PURE__*/ Effect.map(({ token, apiBaseUrl }) => ({
        token: Redacted.make(token),
        apiBaseUrl,
      })),
    ),
    (config) =>
      Effect.map(checkBaseUrl("SLACK_API_URL", config.apiBaseUrl), (apiBaseUrl) =>
        Effect.succeed({ ...config, apiBaseUrl }),
      ),
  ),
);

/** Convenience layer from a redacted token + optional base URL. */
export const credentials = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Slack apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          token: config.token,
          apiBaseUrl,
        }),
    ),
  );
