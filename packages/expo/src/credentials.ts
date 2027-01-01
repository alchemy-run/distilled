/**
 * Expo credentials -- hand-written.
 *
 * API-compatible port of the distilled v0 expo-eas credentials module. The
 * `eas` service (Expo Application Services) is a single GraphQL endpoint.
 * Authentication is via a Personal/Organization Access Token issued from
 * https://expo.dev/settings/access-tokens, sent as
 * `Authorization: Bearer <token>`.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** Default EAS GraphQL host. The transport posts to `<host>/graphql`. */
export const DEFAULT_API_BASE_URL = "https://api.expo.dev";

export interface Config {
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()("ExpoCredentials") {}

const envConfig = /*@__PURE__*/ EffectConfig.all({
  accessToken: /*@__PURE__*/ EffectConfig.String("EXPO_TOKEN"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("EXPO_API_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Build credentials from environment variables.
 *
 * - `EXPO_TOKEN` -- Personal/Organization access token from
 *   https://expo.dev/settings/access-tokens (required)
 * - `EXPO_API_URL` -- override the API host (optional, defaults to
 *   https://api.expo.dev). Set to `https://staging-api.expo.dev` to target
 *   staging, mirroring eas-cli's `EXPO_STAGING=1` flag.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.flatMap(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.mapError(
        () =>
          new ConfigError({
            message: "EXPO_TOKEN environment variable is required",
          }),
      ),
      /*@__PURE__*/ Effect.map(({ accessToken, apiBaseUrl }) => ({
        accessToken: Redacted.make(accessToken),
        apiBaseUrl,
      })),
    ),
    (config) =>
      Effect.map(checkBaseUrl("EXPO_API_URL", config.apiBaseUrl), (apiBaseUrl) =>
        Effect.succeed({ ...config, apiBaseUrl }),
      ),
  ),
);
