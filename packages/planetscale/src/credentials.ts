/**
 * PlanetScale credentials -- hand-written.
 *
 * API-compatible port of the distilled repo's planetscale credentials module.
 * Dual-mode: service tokens (PlanetScale's non-standard
 * `Authorization: <tokenId>:<token>` scheme) and OAuth access tokens
 * (`Authorization: Bearer <accessToken>`). The `Credentials` service holds an
 * *effect* that resolves the current credentials, so callers that rotate or
 * refresh tokens (e.g. alchemy's AuthProvider) Just Work -- the protocol
 * resolves it per request.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.planetscale.com/v1";

/**
 * Service-token credentials. Sent as `Authorization: <tokenId>:<token>`.
 *
 * `type` is optional and defaults to `"serviceToken"` so existing callers
 * that construct a bare `{ tokenId, token, organization, apiBaseUrl }`
 * continue to work unchanged.
 */
export interface ServiceTokenConfig {
  readonly type?: "serviceToken";
  readonly tokenId: Redacted.Redacted<string>;
  readonly token: Redacted.Redacted<string>;
  readonly organization: string;
  readonly apiBaseUrl: string;
}

/**
 * OAuth credentials. Sent as `Authorization: Bearer <accessToken>`.
 *
 * This config only carries the resolved access token used to authenticate
 * API requests. `PlanetScaleOAuth.credentials`
 * (`@distilled.cloud/planetscale/OAuth`) signs users in and refreshes it.
 */
export interface OAuthConfig {
  readonly type: "oauth";
  readonly accessToken: Redacted.Redacted<string>;
  readonly organization: string;
  readonly apiBaseUrl: string;
}

export type Config = ServiceTokenConfig | OAuthConfig;

/** `PlanetScaleOAuth.credentials` fails with `TokenError` when it can't get or refresh the user's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "PlanetScaleCredentials",
  ) {}

/**
 * Build the `Authorization` header for a resolved set of credentials.
 * Service tokens use PlanetScale's `<id>:<secret>` scheme; OAuth access
 * tokens use standard `Bearer`.
 */
export const formatHeaders = (config: Config): Record<string, string> =>
  config.type === "oauth"
    ? { Authorization: `Bearer ${Redacted.value(config.accessToken)}` }
    : {
        Authorization: `${Redacted.value(config.tokenId)}:${Redacted.value(config.token)}`,
      };

/**
 * The API base URL of the operations that send no credentials. Default
 * {@link DEFAULT_API_BASE_URL}; `fromOAuth` and `CredentialsFromEnv` set it
 * to their `apiBaseUrl`.
 */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "PlanetScaleApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

const configLayer = (config: Config): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(checkBaseUrl("PlanetScale apiBaseUrl", config.apiBaseUrl), (apiBaseUrl) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed({ ...config, apiBaseUrl })),
        Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
      ),
    ),
  );

/**
 * Build a `Credentials` Layer from an OAuth access token.
 */
export const fromOAuth = (input: {
  accessToken: Redacted.Redacted<string>;
  organization: string;
  apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  configLayer({
    type: "oauth",
    accessToken: input.accessToken,
    organization: input.organization,
    apiBaseUrl: input.apiBaseUrl ?? DEFAULT_API_BASE_URL,
  });

const envConfig = /*@__PURE__*/ EffectConfig.all({
  tokenId: /*@__PURE__*/ EffectConfig.Redacted("PLANETSCALE_API_TOKEN_ID"),
  token: /*@__PURE__*/ EffectConfig.Redacted("PLANETSCALE_API_TOKEN"),
  organization: /*@__PURE__*/ EffectConfig.String("PLANETSCALE_ORGANIZATION"),
});

/**
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.mapError(
        () =>
          new ConfigError({
            message:
              "PLANETSCALE_API_TOKEN_ID, PLANETSCALE_API_TOKEN, and PLANETSCALE_ORGANIZATION environment variables are required",
          }),
      ),
      /*@__PURE__*/ Effect.map(({ tokenId, token, organization }) => ({
        tokenId,
        token,
        organization,
        apiBaseUrl: DEFAULT_API_BASE_URL,
      })),
    ),
    configLayer,
  ),
);
