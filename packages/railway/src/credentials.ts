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
import { reveal } from "@distilled.cloud/core/redacted";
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

/** Build {@link Credentials} from an explicit token. */
export const CredentialsFromToken = (config: {
  readonly token: Redacted.Redacted<string>;
  /** Which header carries the token; nothing is guessed from its value. */
  readonly tokenKind: TokenKind;
  readonly apiBaseUrl?: string | undefined;
}): Layer.Layer<Credentials> => Layer.succeed(Credentials, Effect.succeed(toConfig(config)));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiToken: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("RAILWAY_API_TOKEN"),
  ),
  railwayToken: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("RAILWAY_TOKEN"),
  ),
  projectToken: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("RAILWAY_PROJECT_TOKEN"),
  ),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.String("RAILWAY_API_URL"),
  ),
});

const MISSING_TOKEN =
  "Railway credentials not found. Set RAILWAY_API_TOKEN (account or workspace token) or RAILWAY_TOKEN (project token).";

const MOVED_PROJECT_TOKEN =
  "RAILWAY_PROJECT_TOKEN is no longer read; put the project token in RAILWAY_TOKEN.";

/**
 * Build {@link Credentials} from environment variables, named as the Railway
 * CLI names them:
 *
 * - `RAILWAY_API_TOKEN` -- an account or workspace token, sent as
 *   `Authorization: Bearer`.
 * - `RAILWAY_TOKEN` -- a project token, sent as `Project-Access-Token`.
 * - `RAILWAY_API_URL` (optional) -- override the host. Defaults to
 *   `https://backboard.railway.com`.
 *
 * The variable decides the kind. When both `RAILWAY_TOKEN` and
 * `RAILWAY_API_TOKEN` are set, `RAILWAY_TOKEN` wins as a project token,
 * matching the Railway CLI. Any of these variables set to an empty or blank
 * value counts as unset (unlike the CLI, which treats an empty variable as
 * set). A leftover `RAILWAY_PROJECT_TOKEN` without `RAILWAY_TOKEN` fails even
 * when `RAILWAY_API_TOKEN` is set, rather than silently using the wider
 * account token in its place.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const config = yield* envConfig.pipe(
        Effect.mapError(
          (error) =>
            new ConfigError({
              message: `Failed to read Railway credentials: ${error.message}`,
            }),
        ),
      );

      const set = (
        value: Option.Option<string | Redacted.Redacted<string>>,
      ): string | undefined => {
        const raw = Option.getOrUndefined(value);
        if (raw === undefined) return undefined;
        const text = reveal(raw).trim();
        return text ? text : undefined;
      };
      const project = set(config.railwayToken);
      const account = set(config.apiToken);

      if (project === undefined && set(config.projectToken) !== undefined) {
        return yield* new ConfigError({ message: MOVED_PROJECT_TOKEN });
      }
      const token = project ?? account;
      if (token === undefined) {
        return yield* new ConfigError({ message: MISSING_TOKEN });
      }

      return {
        token: Redacted.make(token),
        tokenKind: project !== undefined ? "project" : "account",
        apiBaseUrl: set(config.apiBaseUrl) ?? DEFAULT_API_BASE_URL,
      } satisfies Config;
    }),
    (config) => Effect.succeed(config),
  ),
);
