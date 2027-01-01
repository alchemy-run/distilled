/**
 * Railway credentials -- hand-written.
 *
 * Railway's public API is a single GraphQL endpoint. It accepts two kinds of
 * token, and they go in *different headers*:
 *
 *   * account / team tokens -> `Authorization: Bearer <token>`
 *   * project tokens        -> `Project-Access-Token: <token>`
 *
 * A project token is scoped to one environment of one project and is what CI
 * usually gets; sending it as a Bearer token fails to authenticate, so the
 * token *kind* is part of the credential rather than something the protocol
 * guesses from the value.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";

/** Default Railway backboard host. The endpoint path is set per operation. */
export const DEFAULT_API_BASE_URL = "https://backboard.railway.com";

/**
 * Which header carries the token.
 *
 * - `"account"` -- `Authorization: Bearer <token>`; personal, team, and
 *   workspace tokens from https://railway.com/account/tokens
 * - `"project"` -- `Project-Access-Token: <token>`; a token scoped to a single
 *   project environment
 */
export type TokenKind = "account" | "project";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly tokenKind: TokenKind;
  readonly apiBaseUrl: string;
}

/**
 * Build a {@link Config} from a redacted token, trimming whitespace and
 * defaulting an empty or blank `apiBaseUrl` to {@link DEFAULT_API_BASE_URL}.
 */
export const toConfig = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly tokenKind: TokenKind;
  readonly apiBaseUrl?: string | undefined;
}): Config => {
  const apiBaseUrl = config.apiBaseUrl?.trim();
  return {
    token: Redacted.make(Redacted.value(config.token).trim()),
    tokenKind: config.tokenKind,
    apiBaseUrl: apiBaseUrl ? apiBaseUrl : DEFAULT_API_BASE_URL,
  };
};

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "RailwayCredentials",
  ) {}

const checked = (config: Config): Effect.Effect<Effect.Effect<Config>, ConfigError> =>
  Effect.map(checkBaseUrl("Railway apiBaseUrl", config.apiBaseUrl), (apiBaseUrl) =>
    Effect.succeed({ ...config, apiBaseUrl }),
  );

type TokenInput = {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string | undefined;
};

/** Build {@link Credentials} from a project token, sent as `Project-Access-Token`. */
export const CredentialsFromProjectToken = (
  config: TokenInput,
): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, checked(toConfig({ ...config, tokenKind: "project" })));

/**
 * Build {@link Credentials} from an account or workspace token, sent as
 * `Authorization: Bearer`.
 */
export const CredentialsFromApiToken = (
  config: TokenInput,
): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, checked(toConfig({ ...config, tokenKind: "account" })));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiToken: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("RAILWAY_API_TOKEN"),
  ),
  railwayToken: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("RAILWAY_TOKEN"),
  ),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.String("RAILWAY_API_URL"),
  ),
});

const MISSING_TOKEN =
  "Railway credentials not found. Set RAILWAY_API_TOKEN (account or workspace token) or RAILWAY_TOKEN (project token).";

/**
 * Build {@link Credentials} from environment variables, read the way the
 * Railway CLI reads them:
 *
 * - `RAILWAY_TOKEN` -- a project token, sent as `Project-Access-Token`.
 * - `RAILWAY_API_TOKEN` -- an account or workspace token, sent as
 *   `Authorization: Bearer`.
 * - `RAILWAY_API_URL` (optional) -- override the host. Defaults to
 *   `https://backboard.railway.com`.
 *
 * `RAILWAY_TOKEN` wins when both are set.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.flatMap(
    /*@__PURE__*/ Effect.gen(function* () {
      const config = yield* envConfig.pipe(
        Effect.mapError(
          (error) =>
            new ConfigError({
              message: `Failed to read Railway credentials: ${error.message}`,
            }),
        ),
      );

      const project = Option.getOrUndefined(config.railwayToken);
      const token = project ?? Option.getOrUndefined(config.apiToken);
      if (token === undefined) {
        return yield* new ConfigError({ message: MISSING_TOKEN });
      }

      const apiBaseUrl = Option.getOrUndefined(config.apiBaseUrl)?.trim();
      return {
        token,
        tokenKind: project !== undefined ? "project" : "account",
        apiBaseUrl: apiBaseUrl ? apiBaseUrl : DEFAULT_API_BASE_URL,
      } satisfies Config;
    }),
    checked,
  ),
);
