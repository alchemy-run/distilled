/**
 * Hashnode credentials -- hand-written.
 *
 * Hashnode's GraphQL API accepts a Personal Access Token sent bare as
 * `Authorization: <token>` (no `Bearer` prefix). Public read queries (`feed`,
 * `tag`, `user`, `post`) work without a token ({@link anonymous} or
 * {@link CredentialsFromEnv} with `HASHNODE_API_KEY` unset); `me`, Pro
 * publication queries, and all mutations require a token.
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

/** Default Hashnode GraphQL endpoint origin. */
export const DEFAULT_API_BASE_URL = "https://gql-beta.hashnode.com";

export interface Config {
  /** Personal Access Token, sent bare as `Authorization: <token>`. */
  readonly token?: Redacted.Redacted<string>;
  /** GraphQL endpoint origin, without a trailing slash. Defaults to {@link DEFAULT_API_BASE_URL}. */
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "HashnodeCredentials",
  ) {}

/**
 * Check `config`: `apiBaseUrl` must name an http(s) origin, and a provided
 * token must not be empty. For a `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const apiBaseUrl = originFromConfig("Hashnode API base URL", config.apiBaseUrl);
  if (typeof apiBaseUrl !== "string") return Effect.fail(apiBaseUrl);
  if (config.token !== undefined && Redacted.value(config.token).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The Hashnode API token must not be empty" }));
  }
  return Effect.succeed({
    apiBaseUrl,
    ...(config.token !== undefined ? { token: config.token } : {}),
  } as Checked<Config>);
};

const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/**
 * Layer from an optional redacted Personal Access Token and optional endpoint
 * origin. Without a token, only public read queries succeed.
 */
export const credentials = (config: {
  readonly token?: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      ...(config.token !== undefined ? { token: config.token } : {}),
    }),
  );

/** Layer for unauthenticated public queries (no `Authorization` header). */
export const anonymous = (config?: {
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(Effect.succeed({ apiBaseUrl: config?.apiBaseUrl ?? DEFAULT_API_BASE_URL }));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  token: /*@__PURE__*/ EffectConfig.Redacted("HASHNODE_API_KEY").pipe(EffectConfig.option),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("HASHNODE_API_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `HASHNODE_API_KEY` (optional -- omitted for anonymous public reads)
 * and `HASHNODE_API_URL` (optional, default {@link DEFAULT_API_BASE_URL}).
 *
 * Configuration is read and checked once, when the layer is built: a problem
 * fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (cause) =>
        new ConfigError({
          message: `Hashnode credentials could not be read: ${cause.message}`,
        }),
    ),
    /*@__PURE__*/ Effect.map(({ token, apiBaseUrl }) => {
      const value = Option.getOrUndefined(token);
      return {
        apiBaseUrl,
        ...(value !== undefined ? { token: value } : {}),
      };
    }),
  ),
);
