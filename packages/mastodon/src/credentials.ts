/**
 * Mastodon credentials -- hand-written.
 *
 * Every Mastodon server serves the same API under its own host, so a call
 * needs the server and, for most methods, an access token:
 *
 *   - {@link credentials} / {@link CredentialsFromEnv}: calls go to the
 *     server with `Authorization: Bearer <accessToken>`. The token is a user
 *     token from the OAuth flow (`POST /oauth/token` with an authorization
 *     code), or an app token (`grant_type=client_credentials`).
 *     `MastodonOAuth.server` (`@distilled.cloud/mastodon/OAuth`) runs both
 *     flows and gives a layer for each.
 *   - {@link anonymous}: calls go to the server with no `Authorization`.
 *     That is how a client registers itself (`POST /api/v1/apps`), exchanges
 *     an authorization code for a token (`POST /oauth/token`), and reads
 *     what the server makes public (instance information, public timelines,
 *     accounts and statuses).
 *
 * A layer reads and checks its configuration when it is built ({@link check})
 * and fails there with `ConfigError`; no call fails for it (`AGENTS.md`
 * rule 18).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export interface Config {
  /**
   * The Mastodon server: a host (`mastodon.social`) or an origin
   * (`https://mastodon.social`). Checked, it is the origin.
   */
  readonly server: string;
  /** `Authorization: Bearer` value; absent for {@link anonymous} calls. */
  readonly accessToken?: Redacted.Redacted<string>;
}

/**
 * What the service resolves: a {@link Config} that passed {@link check}.
 * `MastodonOAuth` layers fail with `TokenError` when they can't get the token.
 */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>, TokenError>>()(
    "MastodonCredentials",
  ) {}

/**
 * Check `config`: `server` must name an http(s) origin (it becomes every
 * request's host), and a token must not be empty. For a `Credentials` layer
 * of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const server = originFromConfig("Mastodon server", config.server);
  if (typeof server !== "string") return Effect.fail(server);
  if (config.accessToken !== undefined && Redacted.value(config.accessToken).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The Mastodon access token must not be empty" }));
  }
  // The one place that says a Config is checked.
  return Effect.succeed({
    server,
    ...(config.accessToken !== undefined ? { accessToken: config.accessToken } : {}),
  } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/** Calls to `server` with an access token. */
export const credentials = (config: {
  readonly server: string;
  readonly accessToken: Redacted.Redacted<string>;
}): Layer.Layer<Credentials, ConfigError> => layer(Effect.succeed(config));

/**
 * Calls to `server` with no `Authorization` header: registering an app,
 * exchanging an authorization code for a token, and public reads.
 */
export const anonymous = (config: {
  readonly server: string;
}): Layer.Layer<Credentials, ConfigError> => layer(Effect.succeed({ server: config.server }));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  server: /*@__PURE__*/ EffectConfig.String("MASTODON_SERVER"),
  accessToken: /*@__PURE__*/ EffectConfig.Redacted("MASTODON_ACCESS_TOKEN"),
});

/**
 * Credentials from `MASTODON_SERVER` (`mastodon.social`) and
 * `MASTODON_ACCESS_TOKEN`, both required. They are read through
 * `@distilled.cloud/core/config`, so a provided `ConfigProvider` supplies
 * them, and checked once, when the layer is built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (cause) =>
        new ConfigError({
          message: `MASTODON_SERVER and MASTODON_ACCESS_TOKEN are required: ${cause.message}`,
        }),
    ),
  ),
);
