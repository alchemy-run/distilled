/**
 * OVHcloud sign-in with OAuth 2.0 (authorization code with PKCE), and
 * service-account credentials (client credentials) -- hand-written.
 *
 * Each API region has its own authorization server, so {@link endpoint}
 * takes the region (`ovh-eu`, `ovh-ca`, `ovh-us`, as in `OVH_ENDPOINT`) and
 * returns the calls for it. Create the OAuth2 client with
 * `POST /me/api/oauth2/client`: `flow: "AUTHORIZATION_CODE"` and its
 * `callbackUrls` for a sign-in, `flow: "CLIENT_CREDENTIALS"` for a service
 * account. OVHcloud accepts only confidential clients, so every token request
 * needs the client secret: provide {@link secret} for a sign-in.
 * https://docs.ovhcloud.com/en/guides/account-and-service-management/account-information/authenticate-api-with-service-account
 *
 * @example
 * ```ts
 * import * as Me from "@distilled.cloud/ovh/me";
 * import * as OvhOAuth from "@distilled.cloud/ovh/OAuth";
 *
 * const ovh = OvhOAuth.endpoint("ovh-eu");
 * // `session`: a random value in a cookie of this browser
 * const url = yield* ovh.login({ clientId, redirectUri, scopes: ["all"], session });
 * // ...OVHcloud redirects the user to redirectUri...
 * const token = yield* ovh.callback(request.url, { session: request.cookies.oauth });
 * yield* OvhOAuth.saveToken(userId, token);
 * // any later request:
 * Me.getAccountDetails({}).pipe(Effect.provide(ovh.credentials({ key: userId })));
 * // sign out:
 * yield* ovh.revoke(userId);
 * ```
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { Credentials, ENDPOINTS } from "./credentials.ts";

export {
  AccessDenied,
  AuthorizationFailed,
  InvalidGrant,
  SignInRequired,
  StoreError,
  TokenRequestFailed,
  UnknownState,
} from "@distilled.cloud/core/oauth";
export type {
  CallbackError,
  CallbackOptions,
  LoginError,
  LoginOptions,
  Token,
  TokenError,
  TokenStoreShape,
  Transaction,
  TransactionStoreShape,
} from "@distilled.cloud/core/oauth";

/** Where `login` keeps a transaction until `callback` takes it back. */
export class TransactionStore
  extends /*@__PURE__*/ Context.Service<TransactionStore, OAuth.TransactionStoreShape>()(
    "OvhOAuthTransactionStore",
  )
{
  /** In memory: for an app where one process runs both `login` and `callback`. */
  static readonly memory: Layer.Layer<TransactionStore> = /*@__PURE__*/ Layer.sync(
    TransactionStore,
    OAuth.memoryTransactionStore,
  );
}

/** Where users' tokens live between requests, keyed by your own user key. */
export class TokenStore
  extends /*@__PURE__*/ Context.Service<TokenStore, OAuth.TokenStoreShape>()(
    "OvhOAuthTokenStore",
  ) {}

/** The OAuth2 client's secret. OVHcloud requires it on every token request. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "OvhOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The OVHcloud client secret is empty" }))
    : Effect.succeed(value);

/** The `clientSecret` that `POST /me/api/oauth2/client` returned. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `OVH_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("OVH_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "OVH_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

/** Saves a token under `key` in the `TokenStore`, for `credentials`. The store is shared by every region. */
export const saveToken = (
  key: string,
  token: OAuth.Token,
): Effect.Effect<void, OAuth.StoreError, TokenStore> =>
  Effect.flatMap(TokenStore, (store) => store.set(key, token));

/** An OVHcloud API region, as in `OVH_ENDPOINT`. */
export type Endpoint = keyof typeof ENDPOINTS;

const AUTHORIZATION_SERVERS: Record<Endpoint, string> = {
  "ovh-eu": "https://www.ovh.com/auth",
  "ovh-ca": "https://ca.ovh.com/auth",
  "ovh-us": "https://us.ovhcloud.com/auth",
};

/** The OAuth calls for one OVHcloud API region. */
export const endpoint = (region: Endpoint) => {
  const issuer = AUTHORIZATION_SERVERS[region];
  const oauth = OAuth.make(
    {
      name: "OVHcloud",
      authorizationEndpoint: `${issuer}/oauth2/authorize`,
      tokenEndpoint: `${issuer}/oauth2/token`,
      revocationEndpoint: `${issuer}/oauth2/revoke`,
    },
    { TransactionStore, TokenStore, ClientSecret },
  );
  const apiBaseUrlOf = (apiBaseUrl: string | undefined) =>
    checkBaseUrl("Ovh apiBaseUrl", apiBaseUrl ?? ENDPOINTS[region]);

  return {
    /** Saves a transaction and returns the OVHcloud authorization URL to send the user to. */
    login: oauth.login,

    /** Redeems OVHcloud's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
    callback: oauth.callback,

    /** Signs the user saved under `key` out: revokes their tokens at OVHcloud and deletes them from the `TokenStore`. */
    revoke: oauth.revoke,

    /**
     * OVHcloud credentials for the user saved under `key`. Each call reads
     * the token from the `TokenStore`, refreshes it with {@link ClientSecret}
     * when it expires, and saves the new one. Calls on one layer value share
     * the token and one refresh at a time.
     */
    credentials: (options: {
      readonly key: string;
      /** API root. Defaults to the region's v1 API, e.g. `https://eu.api.ovh.com/1.0`. */
      readonly apiBaseUrl?: string;
    }): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
      const token = oauth.token(options.key);
      return Layer.effect(
        Credentials,
        Effect.gen(function* () {
          const apiBaseUrl = yield* apiBaseUrlOf(options.apiBaseUrl);
          const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
          return token.pipe(
            Effect.map((t) => ({ apiKey: t.accessToken, apiBaseUrl })),
            Effect.provide(context),
          );
        }),
      );
    },

    /**
     * OVHcloud credentials for a service account (client credentials): the
     * layer trades its client ID and secret for an access token, and gets a
     * new one before it expires. An empty ID or secret fails the layer with
     * `ConfigError`.
     */
    appCredentials: (options: {
      readonly clientId: string;
      readonly clientSecret: Redacted.Redacted<string>;
      /** Defaults to `["all"]`; the account's IAM policies decide what the token can do. */
      readonly scopes?: ReadonlyArray<string>;
      /** API root. Defaults to the region's v1 API, e.g. `https://eu.api.ovh.com/1.0`. */
      readonly apiBaseUrl?: string;
    }): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
      Layer.effect(
        Credentials,
        Effect.gen(function* () {
          const apiBaseUrl = yield* apiBaseUrlOf(options.apiBaseUrl);
          if (
            options.clientId.trim() === "" ||
            Redacted.value(options.clientSecret).trim() === ""
          ) {
            return yield* new ConfigError({
              message: "The OVHcloud service account client ID and secret must both be set",
            });
          }
          const token = oauth.clientCredentials({
            clientId: options.clientId.trim(),
            clientSecret: options.clientSecret,
            scopes: options.scopes ?? ["all"],
          });
          const context = yield* Effect.context<HttpClient.HttpClient>();
          return token.pipe(
            Effect.map((t) => ({ apiKey: t.accessToken, apiBaseUrl })),
            Effect.catchTag("InvalidGrant", (e) =>
              Effect.fail(
                new OAuth.TokenRequestFailed({
                  message: `OVHcloud service account token request failed: ${e.message}`,
                }),
              ),
            ),
            Effect.provide(context),
          );
        }),
      ),
  };
};
