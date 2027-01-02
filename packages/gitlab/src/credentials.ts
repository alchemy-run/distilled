/**
 * GitLab credentials -- hand-written.
 *
 * GitLab.com and every self-managed or Dedicated instance serve the same
 * REST API under `/api/v4` on their own host, so a call needs the instance
 * and, for most operations, a token:
 *
 *   - {@link credentials} / {@link CredentialsFromEnv}: calls go to the
 *     instance with `Authorization: Bearer <token>`. GitLab accepts a
 *     personal, project or group access token, and an OAuth 2.0 access
 *     token, this way (https://docs.gitlab.com/api/rest/authentication/).
 *   - {@link anonymous}: calls go to the instance with no `Authorization`.
 *     That reads what the instance makes public (public projects, their
 *     files, issues and merge requests).
 *   - `GitLabOAuth.credentials` (`@distilled.cloud/gitlab/OAuth`): the token
 *     of a user who signed in with OAuth, refreshed when it expires.
 *
 * The instance defaults to GitLab.com ({@link DEFAULT_BASE_URL}).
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

/** GitLab.com, the instance calls go to when no `baseUrl` is given. */
export const DEFAULT_BASE_URL = "https://gitlab.com";

export interface Config {
  /**
   * The GitLab instance: an origin (`https://gitlab.example.com`) or a host
   * (`gitlab.example.com`). Checked, it is the origin. Operation paths carry
   * `/api/v4` themselves.
   */
  readonly baseUrl: string;
  /** `Authorization: Bearer` value; absent for {@link anonymous} calls. */
  readonly token?: Redacted.Redacted<string>;
}

/**
 * What the service resolves: a {@link Config} that passed {@link check}.
 * `GitLabOAuth.credentials` fails with `TokenError` when it can't get or
 * refresh the user's token.
 */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>, TokenError>>()(
    "GitLabCredentials",
  ) {}

/**
 * Check `config`: `baseUrl` must name an http(s) origin (it becomes every
 * request's host), and a token must not be empty. For a `Credentials` layer
 * of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const baseUrl = originFromConfig("GitLab base URL", config.baseUrl);
  if (typeof baseUrl !== "string") return Effect.fail(baseUrl);
  if (config.token !== undefined && Redacted.value(config.token).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The GitLab token must not be empty" }));
  }
  // The one place that says a Config is checked.
  return Effect.succeed({
    baseUrl,
    ...(config.token !== undefined ? { token: config.token } : {}),
  } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/** Calls with a token, to `baseUrl` (default GitLab.com). */
export const credentials = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly baseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(Effect.succeed({ baseUrl: config.baseUrl ?? DEFAULT_BASE_URL, token: config.token }));

/** Calls with no `Authorization` header, to `baseUrl` (default GitLab.com). */
export const anonymous = (
  config: { readonly baseUrl?: string } = {},
): Layer.Layer<Credentials, ConfigError> =>
  layer(Effect.succeed({ baseUrl: config.baseUrl ?? DEFAULT_BASE_URL }));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  token: /*@__PURE__*/ EffectConfig.Redacted("GITLAB_TOKEN"),
  baseUrl: /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_BASE_URL)(
    /*@__PURE__*/ EffectConfig.String("GITLAB_BASE_URL"),
  ),
});

/**
 * Credentials from `GITLAB_TOKEN` (required) and `GITLAB_BASE_URL`
 * (optional, default GitLab.com). They are read through
 * `@distilled.cloud/core/config`, so a provided `ConfigProvider` supplies
 * them, and checked once, when the layer is built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (cause) => new ConfigError({ message: `GITLAB_TOKEN is required: ${cause.message}` }),
    ),
  ),
);
