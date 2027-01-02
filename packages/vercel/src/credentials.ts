/**
 * Vercel credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ token, apiBaseUrl }` per request; the
 * protocol formats the `Authorization: Bearer <token>` header from it.
 * The token is a Vercel access token -- personal, team, or an OAuth
 * integration's -- the REST API accepts all of them as bearer tokens.
 *
 * Vercel scopes most requests to a team via the `teamId`/`slug` QUERY
 * parameters, which the spec declares per operation; they stay ordinary input
 * fields rather than credential state, because a single token routinely spans
 * several teams.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** Vercel's REST API root. */
export const DEFAULT_API_BASE_URL = "https://api.vercel.com";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

/** `VercelOAuth.credentials` fails with `TokenError` when it can't get or refresh the user's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "VercelCredentials",
  ) {}

/**
 * The API root of the operations that send no credentials. Default
 * {@link DEFAULT_API_BASE_URL}; `credentials` and `CredentialsFromEnv` set it
 * to their `apiBaseUrl`.
 */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "VercelApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

const apiBaseUrlLayer = (apiBaseUrl: string) =>
  Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  // `VERCEL_TOKEN` is what the Vercel CLI and the official SDK read.
  token: /*@__PURE__*/ EffectConfig.String("VERCEL_TOKEN"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("VERCEL_API_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.mapError(
        () =>
          new ConfigError({
            message: "VERCEL_TOKEN environment variable is required",
          }),
      ),
      /*@__PURE__*/ Effect.map(({ token, apiBaseUrl }) => ({
        token: Redacted.make(token),
        apiBaseUrl,
      })),
    ),
    (config) => credentials(config),
  ),
);

/** Convenience layer from a redacted token + optional base URL. */
export const credentials = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(
      checkBaseUrl("Vercel apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Layer.mergeAll(
          Layer.succeed(Credentials, Effect.succeed({ token: config.token, apiBaseUrl })),
          apiBaseUrlLayer(apiBaseUrl),
        ),
    ),
  );
