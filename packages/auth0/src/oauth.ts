/**
 * Auth0 sign-in with OAuth 2.0 (authorization code with PKCE) --
 * hand-written.
 *
 * Every tenant has its own domain, so {@link tenant} takes the domain and
 * returns the calls for it. `login` asks for a Management API token
 * (`audience` `https://{domain}/api/v2/`). Auth0 gives a signed-in user only
 * the `current_user` scopes of the Management API: the user can read and
 * update their own user (`read:current_user`, `update:current_user_metadata`,
 * ...). A Regular Web Application (confidential client) provides
 * {@link secret}; the token requests then send it in the form body
 * (`client_secret_post`, Auth0's default). A Native Application (a CLI or
 * desktop app, public client) provides no secret. For a token of the app
 * itself, use `Auth0.fromClientCredentials`.
 * https://auth0.com/docs/secure/tokens/access-tokens/management-api-access-tokens/get-management-api-tokens-for-single-page-applications
 *
 * @example
 * ```ts
 * import * as Auth0 from "@distilled.cloud/auth0";
 * import * as Auth0OAuth from "@distilled.cloud/auth0/OAuth";
 *
 * const tenant = Auth0OAuth.tenant("your-tenant.us.auth0.com");
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* tenant.login({ clientId, redirectUri, scopes: ["read:current_user", "offline_access"], session });
 * // ...Auth0 redirects the user to redirectUri...
 * const token = yield* tenant.callback(request.url, { session: request.cookies.oauth });
 * yield* Auth0OAuth.saveToken(userId, token);
 * // any later request:
 * Auth0.getUser({ id: userId }).pipe(Effect.provide(tenant.credentials({ key: userId })));
 * // sign out:
 * yield* tenant.revoke(userId);
 * ```
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import { checkBaseUrl, invalidHostLabelConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import {
  apiBaseUrlForDomain,
  Credentials,
  managementAudienceForDomain,
  tenantRootForDomain,
  tokenUrlForDomain,
} from "./credentials.ts";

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
    "Auth0OAuthTransactionStore",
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
    "Auth0OAuthTokenStore",
  ) {}

/** The app's client secret. Leave it out for a public client (a Native Application). */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "Auth0OAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Auth0 client secret is empty" }))
    : Effect.succeed(value);

/** The client secret of an Auth0 Regular Web Application. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `AUTH0_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("AUTH0_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "AUTH0_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

/** Saves a token under `key` in the `TokenStore`, for `credentials`. The store is shared by every tenant. */
export const saveToken = (
  key: string,
  token: OAuth.Token,
): Effect.Effect<void, OAuth.StoreError, TokenStore> =>
  Effect.flatMap(TokenStore, (store) => store.set(key, token));

/**
 * The OAuth calls for one Auth0 tenant domain, e.g.
 * `your-tenant.us.auth0.com` or a custom domain. A domain that is not a
 * host name fails every call, and the `credentials` layer, with
 * `ConfigError`.
 */
export const tenant = (domain: string) => {
  const invalid = invalidHostLabelConfig(
    "Auth0 domain",
    domain.replace(/^https?:\/\//, "").replace(/\/+$/, ""),
    true,
  );
  const root = tenantRootForDomain(domain);
  const oauth = OAuth.make(
    {
      name: "Auth0",
      authorizationEndpoint: `${root}/authorize`,
      tokenEndpoint: tokenUrlForDomain(domain),
      revocationEndpoint: `${root}/oauth/revoke`,
      clientAuth: "body",
    },
    { TransactionStore, TokenStore, ClientSecret },
  );
  const checked = <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E | ConfigError, R> =>
    invalid === undefined ? effect : Effect.fail(invalid);

  return {
    /**
     * Saves a transaction and returns the Auth0 authorization URL to send the
     * user to. It asks for the Management API (`audience`
     * `https://{domain}/api/v2/`); pass `extraParams: { audience }` for
     * another one, e.g. the canonical domain's when `domain` is a custom
     * domain. Ask for `offline_access` to get a refresh token.
     */
    login: (options: OAuth.LoginOptions) =>
      checked(
        oauth.login({
          ...options,
          extraParams: { audience: managementAudienceForDomain(domain), ...options.extraParams },
        }),
      ),

    /** Redeems Auth0's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
    callback: (url: string, options?: OAuth.CallbackOptions) =>
      checked(oauth.callback(url, options)),

    /** Signs the user saved under `key` out: revokes their refresh token at Auth0 and deletes their tokens from the `TokenStore`. */
    revoke: (key: string) => checked(oauth.revoke(key)),

    /**
     * Auth0 credentials for the user saved under `key`. Each call reads the
     * token from the `TokenStore`, refreshes it when it expires (with
     * {@link ClientSecret} when one is provided), and saves the new one.
     * Calls on one layer value share the token and one refresh at a time.
     */
    credentials: (options: {
      readonly key: string;
      /** The Management API root, used as given. Default `https://{domain}/api/v2`. */
      readonly apiBaseUrl?: string;
    }): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
      const token = oauth.token(options.key);
      return Layer.effect(
        Credentials,
        Effect.gen(function* () {
          if (invalid !== undefined) return yield* invalid;
          const apiBaseUrl =
            options.apiBaseUrl !== undefined
              ? yield* checkBaseUrl("Auth0 apiBaseUrl", options.apiBaseUrl)
              : apiBaseUrlForDomain(domain);
          const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
          return token.pipe(
            Effect.map((t) => ({ token: t.accessToken, domain, apiBaseUrl })),
            Effect.provide(context),
          );
        }),
      );
    },
  };
};
