/**
 * Okta credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). Dual-mode auth:
 *
 *   SSWS API token -> `Authorization: SSWS <apiToken>`
 *   OAuth access token -> `Authorization: Bearer <apiToken>`
 *
 * There is no global Okta host -- every org has its own domain
 * (`https://dev-123456.okta.com`, a custom domain, ...), so `apiBaseUrl` is
 * required.
 *
 * An OAuth access token expires after an hour: `OktaOAuth.org(...).credentials`
 * (`@distilled.cloud/okta/OAuth`) signs the user in and refreshes it.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** Okta Management API token schemes. */
export type AuthScheme = "SSWS" | "Bearer";

export interface Config {
  readonly apiToken: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  readonly authScheme: AuthScheme;
}

/** `OktaOAuth.org(...).credentials` fails with `TokenError` when it can't get or refresh the user's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "OktaCredentials",
  ) {}

/**
 * The org base URL of the operations that send no credentials (the
 * `/.well-known/` documents). `fromApiToken`, `fromAccessToken` and
 * `CredentialsFromEnv` set it to their `apiBaseUrl`; unset, those operations
 * fail with `ConfigError`.
 */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string, ConfigError>>(
  "OktaApiBaseUrl",
  {
    defaultValue: () =>
      Effect.fail(
        new ConfigError({
          message: "This Okta operation needs the org URL: provide Okta credentials or ApiBaseUrl",
        }),
      ),
  },
);

const apiBaseUrlLayer = (apiBaseUrl: string) =>
  Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl));

/** Layer from an SSWS API token + org base URL. */
export const fromApiToken = (config: {
  readonly apiToken: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  readonly authScheme?: AuthScheme;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(checkBaseUrl("Okta apiBaseUrl", config.apiBaseUrl), (apiBaseUrl) =>
      Layer.mergeAll(
        Layer.succeed(
          Credentials,
          Effect.succeed({
            apiToken: config.apiToken,
            apiBaseUrl,
            authScheme: config.authScheme ?? "SSWS",
          }),
        ),
        apiBaseUrlLayer(apiBaseUrl),
      ),
    ),
  );

/** Layer from an OAuth 2.0 access token + org base URL. */
export const fromAccessToken = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}): Layer.Layer<Credentials, ConfigError> =>
  fromApiToken({
    apiToken: config.accessToken,
    apiBaseUrl: config.apiBaseUrl,
    authScheme: "Bearer",
  });

/**
 * Reads OKTA_API_TOKEN + OKTA_ORG_URL (required) and OKTA_AUTH_SCHEME
 * (optional, `SSWS` or `Bearer`; default SSWS).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiToken = yield* EffectConfig.get("OKTA_API_TOKEN");
      const apiBaseUrl = yield* EffectConfig.get("OKTA_ORG_URL");
      const scheme = yield* EffectConfig.get("OKTA_AUTH_SCHEME");

      if (!apiToken || !apiBaseUrl) {
        return yield* new ConfigError({
          message: "OKTA_API_TOKEN and OKTA_ORG_URL environment variables are required",
        });
      }

      const authScheme: AuthScheme = scheme === "Bearer" || scheme === "SSWS" ? scheme : "SSWS";

      return {
        apiToken: Redacted.make(apiToken),
        apiBaseUrl,
        authScheme,
      };
    }),
    fromApiToken,
  ),
);

/** Auth headers for a resolved credentials config. */
export const formatHeaders = (config: Config): Record<string, string> => ({
  Authorization: `${config.authScheme} ${Redacted.value(config.apiToken)}`,
  Accept: "application/json",
});
