/**
 * TicketCo credentials -- hand-written.
 *
 * Every TicketCo document declares two security schemes, and most
 * operations require both together
 * (https://ticketco.events/docs/api/index.html):
 *
 * - `apiKeyAuth`: the API key, sent as `X-API-KEY`.
 * - `bearerAuth`: a user's access token, sent as `Authorization: Bearer`.
 *   `authenticateUser` (`POST /authentications/v1/credentials`, API key
 *   only) exchanges a username and a base64-encoded password for one; the
 *   spec says the token never expires.
 *
 * A few operations take the API key alone (Users, Validators, the
 * authentication calls), so the access token is optional: the protocol
 * sends the headers that are configured.
 *
 * A layer reads and checks its configuration once, when it is built
 * ({@link check}), and fails there with `ConfigError`; no call fails for it
 * (`AGENTS.md` rule 18).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";

/** The production API origin (the first production entry of the specs' `servers`). */
export const DEFAULT_API_BASE_URL = "https://api.ticketco.events";

export interface Config {
  /** A TicketCo API key, sent as `X-API-KEY`. */
  readonly apiKey: Redacted.Redacted<string>;
  /** A user's access token, sent as `Authorization: Bearer <token>` when set. */
  readonly accessToken?: Redacted.Redacted<string>;
  /** API origin, without a trailing slash. Defaults to {@link DEFAULT_API_BASE_URL}. */
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "TicketCoCredentials",
  ) {}

/**
 * Check `config`: `apiBaseUrl` must name an http(s) origin, and the API key
 * and access token (when given) must not be empty. For a `Credentials`
 * layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const apiBaseUrl = originFromConfig("TicketCo API base URL", config.apiBaseUrl);
  if (typeof apiBaseUrl !== "string") return Effect.fail(apiBaseUrl);
  if (Redacted.value(config.apiKey).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The TicketCo API key must not be empty" }));
  }
  if (config.accessToken !== undefined && Redacted.value(config.accessToken).trim() === "") {
    return Effect.fail(
      new ConfigError({ message: "The TicketCo access token must not be empty when given" }),
    );
  }
  return Effect.succeed({
    apiKey: config.apiKey,
    ...(config.accessToken !== undefined ? { accessToken: config.accessToken } : {}),
    apiBaseUrl,
  } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/** Layer from a redacted API key, an optional redacted access token and an optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly accessToken?: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      apiKey: config.apiKey,
      ...(config.accessToken !== undefined ? { accessToken: config.accessToken } : {}),
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    }),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("TICKETCO_API_KEY"),
  accessToken: /*@__PURE__*/ EffectConfig.Redacted("TICKETCO_ACCESS_TOKEN").pipe(
    /*@__PURE__*/ EffectConfig.option,
  ),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("TICKETCO_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `TICKETCO_API_KEY` (required), `TICKETCO_ACCESS_TOKEN` (optional)
 * and `TICKETCO_API_BASE_URL` (optional, default
 * {@link DEFAULT_API_BASE_URL}).
 *
 * Configuration is read and checked once, when the layer is built: a missing
 * key or a bad URL fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.map(({ apiKey, accessToken, apiBaseUrl }) => ({
      apiKey,
      ...(Option.isSome(accessToken) ? { accessToken: accessToken.value } : {}),
      apiBaseUrl,
    })),
    /*@__PURE__*/ Effect.mapError(
      (cause) =>
        new ConfigError({
          message: `TicketCo credentials could not be read: ${cause.message}`,
        }),
    ),
  ),
);
