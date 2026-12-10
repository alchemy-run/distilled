/**
 * Viber credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ token, apiBaseUrl }` per request.
 * The token is a bot's authentication token (its "app key", in the bot's
 * settings) or a Channel's (the Channel's info screen, "Developer Tools").
 * Every request sends it in the `X-Viber-Auth-Token` header
 * (https://developers.viber.com/docs/api/rest-bot-api/#authentication-token).
 *
 * A layer here reads and checks its configuration when it is built
 * ({@link check}): a missing or empty token, a token that would break the
 * header, or a base URL that is not an http(s) URL is a `ConfigError` at
 * setup, and no call fails for it (`AGENTS.md` rule 18).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://chatapi.viber.com/pa";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "ViberCredentials",
  ) {}

/** A token goes into a header: visible ASCII, no spaces. */
const TOKEN = /^[\x21-\x7e]+$/;

/**
 * Check `config`: fails with `ConfigError` for an empty token or one that is
 * not a header value, and for a base URL that is not an http(s) URL. For a
 * `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  if (!TOKEN.test(Redacted.value(config.token))) {
    return Effect.fail(
      new ConfigError({
        message:
          "The Viber authentication token must be the bot's or the Channel's token: printable ASCII, no spaces",
      }),
    );
  }
  if (!/^https?:\/\/[^/?#]+(\/[^?#]*)?$/.test(config.apiBaseUrl)) {
    return Effect.fail(
      new ConfigError({
        message: `The Viber API base URL must be an http(s) URL with no query, got "${config.apiBaseUrl}"`,
      }),
    );
  }
  // The one place that says a Config is checked.
  return Effect.succeed({
    token: config.token,
    apiBaseUrl: config.apiBaseUrl.replace(/\/+$/, ""),
  } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  token: /*@__PURE__*/ EffectConfig.Redacted("VIBER_AUTH_TOKEN"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("VIBER_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Credentials from `VIBER_AUTH_TOKEN` (required) and `VIBER_API_BASE_URL`
 * (optional). The environment is read, and the values checked, once: when
 * the layer is built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "VIBER_AUTH_TOKEN environment variable is required" }),
    ),
  ),
);

/** Layer from a redacted bot or Channel token + optional base URL. */
export const credentials = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      token: config.token,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    }),
  );
