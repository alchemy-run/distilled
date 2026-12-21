/**
 * MCP Registry credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ token?, apiBaseUrl }` per request;
 * the protocol sends `Authorization: Bearer <token>` when a token is present.
 *
 * Public discovery (`listServers`, `getServerVersions`, `getServerVersion`,
 * `getHealth`, `ping`, `getVersion`), validation (`validateServer`), and
 * auth token-exchange operations (`exchangeGithubOidcToken`,
 * `exchangeGithubToken`, `exchangeDnsToken`, `exchangeHttpToken`,
 * `exchangeOidcToken`) work without a token ({@link anonymous} or
 * {@link CredentialsFromEnv} with `MCP_REGISTRY_TOKEN` unset). Authenticated
 * write operations (`publishServer`, `editServer`, `updateServerStatus`,
 * `updateServerAllVersionsStatus`) require a short-lived Registry JWT, which
 * callers can provide via {@link fromToken}, {@link credentials}, or
 * `MCP_REGISTRY_TOKEN`.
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

/** The Official MCP Registry origin. */
export const DEFAULT_API_BASE_URL = "https://registry.modelcontextprotocol.io";

export interface Config {
  /** Sent as `Authorization: Bearer`; omit for public reads and token exchange. */
  readonly token?: Redacted.Redacted<string>;
  /** API origin, without a trailing slash. Defaults to {@link DEFAULT_API_BASE_URL}. */
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "McpRegistryCredentials",
  ) {}

/**
 * Check `config`: `apiBaseUrl` must name an http(s) origin, and a provided
 * token must not be empty. For a `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const apiBaseUrl = originFromConfig("MCP Registry API base URL", config.apiBaseUrl);
  if (typeof apiBaseUrl !== "string") return Effect.fail(apiBaseUrl);
  if (config.token !== undefined && Redacted.value(config.token).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The MCP Registry token must not be empty" }));
  }
  return Effect.succeed({
    apiBaseUrl,
    ...(config.token !== undefined ? { token: config.token } : {}),
  } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/**
 * Layer from an optional redacted Registry JWT token and optional API base URL.
 * Without a token, only public read, validation, and token-exchange operations succeed.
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

/**
 * Layer from a redacted Registry JWT token (for example, returned by
 * `exchangeGithubOidcToken`, `exchangeDnsToken`, `exchangeHttpToken`,
 * `exchangeGithubToken`, or `exchangeOidcToken`) and optional API base URL.
 */
export const fromToken = (
  token: Redacted.Redacted<string>,
  config?: {
    readonly apiBaseUrl?: string;
  },
): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      token,
      apiBaseUrl: config?.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    }),
  );

/** Layer for unauthenticated public registry reads, validation, and token exchange. */
export const anonymous = (config?: {
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(Effect.succeed({ apiBaseUrl: config?.apiBaseUrl ?? DEFAULT_API_BASE_URL }));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  token: /*@__PURE__*/ EffectConfig.Redacted("MCP_REGISTRY_TOKEN").pipe(EffectConfig.option),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("MCP_REGISTRY_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `MCP_REGISTRY_TOKEN` (optional -- omitted for anonymous public reads)
 * and `MCP_REGISTRY_API_BASE_URL` (optional, default {@link DEFAULT_API_BASE_URL}).
 *
 * Configuration is read and checked once, when the layer is built: a problem
 * fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (cause) =>
        new ConfigError({
          message: `MCP Registry credentials could not be read: ${cause.message}`,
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
