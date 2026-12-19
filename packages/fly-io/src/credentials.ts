/**
 * Fly.io credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request. The protocol resolves it per request
 * and formats the `Authorization` header.
 *
 * Alchemy and `flyctl` read `FLY_API_TOKEN`. `FLY_IO_API_KEY` is kept as a
 * fallback for older distilled consumers. Optional `FLY_API_HOSTNAME`
 * overrides the Machines API host (default `https://api.machines.dev`).
 *
 * Managed REST (MPG) and GraphQL add-ons (Tigris, Redis) reuse this token.
 *
 * Sprites has its own service, {@link SpritesCredentials}: the Sprites API
 * rejects a Fly token, and the SDK never mints a Sprites token from one.
 * Create a Sprites token at sprites.dev/account or with `sprite login`,
 * and pass it as `SPRITES_TOKEN` or to {@link spritesCredentials}.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { SourceError } from "effect/ConfigProvider";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/**
 * Machines API host. The generated Machines routes carry the `/v1` prefix
 * (`/v1/apps/{app_name}/machines`), as the upstream OpenAPI spells them, so
 * the base URL must not.
 */
export const DEFAULT_API_BASE_URL = "https://api.machines.dev";

/** UI-EX REST + GraphQL host (MPG, Tigris, Redis). Not overridable via an invented env var. */
export const DEFAULT_FLY_API_BASE_URL = "https://api.fly.io";

/** Sprites REST root. Auth is the {@link SpritesCredentials} token as a bearer. */
export const DEFAULT_SPRITES_API_BASE_URL = "https://api.sprites.dev/v1";

/**
 * Normalize a Fly API hostname into the Machines API base URL.
 *
 * - unset / empty -> `https://api.machines.dev`
 * - trailing slashes stripped
 * - a trailing `/v1` is dropped: `flyctl` and older consumers set
 *   `FLY_API_HOSTNAME` to the `/v1` root, and the routes already carry it
 */
export const normalizeApiBaseUrl = (hostname?: string): string => {
  if (hostname === undefined) return DEFAULT_API_BASE_URL;
  const trimmed = hostname.trim().replace(/\/+$/, "");
  if (trimmed.length === 0) return DEFAULT_API_BASE_URL;
  return trimmed.endsWith("/v1") ? trimmed.slice(0, -3) : trimmed;
};

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "Fly-ioCredentials",
  ) {}

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("FLY_API_TOKEN").pipe(
    /*@__PURE__*/ EffectConfig.orElse(() => EffectConfig.Redacted("FLY_IO_API_KEY")),
  ),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("FLY_API_HOSTNAME").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(""),
  ),
});

const checkFlyToken = (
  apiKey: Redacted.Redacted<string>,
  source: string,
): Effect.Effect<Redacted.Redacted<string>, ConfigError> =>
  Redacted.value(apiKey).trim().length === 0
    ? Effect.fail(new ConfigError({ message: `${source} is empty` }))
    : Effect.succeed(apiKey);

/**
 * Its configuration is read and checked once, when the layer is built: a
 * missing or empty token fails the layer with `ConfigError`, and a
 * `ConfigProvider` that cannot read its source fails with `SourceError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError | SourceError> =
  /*@__PURE__*/ Layer.effect(
    Credentials,
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.catchTag("ConfigError", () =>
        Effect.fail(
          new ConfigError({
            message: "FLY_API_TOKEN (or FLY_IO_API_KEY) environment variable is required",
          }),
        ),
      ),
      /*@__PURE__*/ Effect.flatMap(({ apiKey, apiBaseUrl }) =>
        Effect.map(checkFlyToken(apiKey, "FLY_API_TOKEN (or FLY_IO_API_KEY)"), (checked) =>
          Effect.succeed({
            apiKey: checked,
            apiBaseUrl: normalizeApiBaseUrl(apiBaseUrl || undefined),
          }),
        ),
      ),
    ),
  );

/** Convenience layer from a redacted API token + optional base URL. */
export const credentials = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials> =>
  Layer.succeed(
    Credentials,
    Effect.succeed({
      apiKey: config.apiKey,
      apiBaseUrl: normalizeApiBaseUrl(config.apiBaseUrl),
    }),
  );

export interface SpritesConfig {
  /** Sprites token (`org-slug/org-id/token-id/secret`), sent as `Authorization: Bearer`. */
  readonly token: Redacted.Redacted<string>;
}

/**
 * Credentials for the Sprites operations (`@distilled.cloud/fly-io/sprites`).
 * Like {@link Credentials}, it holds an effect that the protocol resolves on
 * every request.
 */
export class SpritesCredentials
  extends /*@__PURE__*/ Context.Service<SpritesCredentials, Effect.Effect<SpritesConfig>>()(
    "Fly-ioSpritesCredentials",
  ) {}

const checkSpritesToken = (
  token: Redacted.Redacted<string>,
  source: string,
): Effect.Effect<SpritesConfig, ConfigError> =>
  Redacted.value(token).trim().length === 0
    ? Effect.fail(new ConfigError({ message: `${source} is empty` }))
    : Effect.succeed({ token });

/**
 * Reads `SPRITES_TOKEN` once, when the layer is built: a missing or empty
 * token fails the layer with `ConfigError`, and a `ConfigProvider` that
 * cannot read its source fails with `SourceError`.
 */
export const SpritesCredentialsFromEnv: Layer.Layer<SpritesCredentials, ConfigError | SourceError> =
  /*@__PURE__*/ Layer.effect(
    SpritesCredentials,
    /*@__PURE__*/ EffectConfig.Redacted("SPRITES_TOKEN").pipe(
      /*@__PURE__*/ Effect.catchTag("ConfigError", () =>
        Effect.fail(new ConfigError({ message: "SPRITES_TOKEN environment variable is required" })),
      ),
      /*@__PURE__*/ Effect.flatMap((token) => checkSpritesToken(token, "SPRITES_TOKEN")),
      /*@__PURE__*/ Effect.map((config) => Effect.succeed(config)),
    ),
  );

/** Layer from a Sprites token. An empty token fails the layer with `ConfigError`. */
export const spritesCredentials = (config: {
  readonly token: Redacted.Redacted<string>;
}): Layer.Layer<SpritesCredentials, ConfigError> =>
  Layer.effect(
    SpritesCredentials,
    Effect.map(checkSpritesToken(config.token, "The Sprites token"), (checked) =>
      Effect.succeed(checked),
    ),
  );
