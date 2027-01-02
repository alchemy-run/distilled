/**
 * Supabase credentials -- hand-written.
 *
 * API-compatible port of the distilled repo's supabase credentials module:
 * the `Credentials` service holds an *effect* that resolves the current
 * credentials on every request. Auth is a plain personal access token sent
 * as `Authorization: Bearer <token>`; `CredentialsFromEnv` reads
 * `SUPABASE_ACCESS_TOKEN`.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.supabase.com";

export interface Config {
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

/** `SupabaseOAuth.credentials` fails with `TokenError` when it can't get or refresh the user's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "SupabaseCredentials",
  ) {}

const envConfig = /*@__PURE__*/ EffectConfig.all({
  accessToken: /*@__PURE__*/ EffectConfig.String("SUPABASE_ACCESS_TOKEN"),
});

/**
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.mapError(
        () =>
          new ConfigError({
            message: "SUPABASE_ACCESS_TOKEN environment variable is required",
          }),
      ),
      /*@__PURE__*/ Effect.map(({ accessToken }) => ({
        accessToken: Redacted.make(accessToken),
        apiBaseUrl: DEFAULT_API_BASE_URL,
      })),
    ),
    (config) => Effect.succeed(config),
  ),
);

/**
 * Convenience layer from a redacted token + optional base URL.
 */
export const credentials = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Supabase apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          accessToken: config.accessToken,
          apiBaseUrl,
        }),
    ),
  );

/** Auth headers for a resolved credential config. */
export const formatHeaders = (config: Config): Record<string, string> => ({
  Authorization: `Bearer ${Redacted.value(config.accessToken)}`,
});
