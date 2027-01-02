/**
 * Confluence sign-in with OAuth 2.0 (3LO, authorization code) -- hand-written.
 *
 * Atlassian's authorization server is `https://auth.atlassian.com`. Every
 * 3LO app is a confidential client: the token requests send the client
 * secret in the form body, so {@link secret} or {@link secretFromEnv} is
 * required. Refresh tokens rotate; the `TokenStore` keeps the latest.
 * https://developer.atlassian.com/cloud/confluence/oauth-2-3lo-apps/
 *
 * @example
 * ```ts
 * import * as ConfluenceOAuth from "@distilled.cloud/confluence/OAuth";
 *
 * // `session`: a random value in a cookie of this browser
 * const url = yield* ConfluenceOAuth.login({ clientId, redirectUri, scopes: ["read:space:confluence", "offline_access"], session });
 * // ...Atlassian redirects the user to redirectUri...
 * const token = yield* ConfluenceOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* ConfluenceOAuth.saveToken(accountId, token);
 * // any later request, for a site from `accessible-resources`:
 * Confluence.getSpaces({}).pipe(Effect.provide(ConfluenceOAuth.credentials({ key: accountId, cloudId })));
 * // sign out:
 * yield* ConfluenceOAuth.revoke(accountId);
 * ```
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import {
  TOKEN_BASE_URL,
  type Config,
  Credentials,
  check,
  siteBaseUrl,
  TOKEN_URL,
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
    "ConfluenceOAuthTransactionStore",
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
    "ConfluenceOAuthTokenStore",
  ) {}

/** The app's client secret, from the Atlassian developer console. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "ConfluenceOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Confluence OAuth client secret is empty" }))
    : Effect.succeed(value);

/** The client secret from the Atlassian developer console. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `CONFLUENCE_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("CONFLUENCE_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () =>
        new ConfigError({ message: "CONFLUENCE_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "Atlassian",
    authorizationEndpoint: `${TOKEN_BASE_URL}/authorize`,
    tokenEndpoint: TOKEN_URL,
    // Listed in https://auth.atlassian.com/.well-known/openid-configuration; the 3LO docs do not mention it.
    revocationEndpoint: `${TOKEN_BASE_URL}/oauth/revoke`,
    clientAuth: "body",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/**
 * Saves a transaction and returns the Atlassian authorization URL to send the
 * user to. Add `offline_access` to `scopes` to get a refresh token.
 */
export const login = (
  options: OAuth.LoginOptions,
): Effect.Effect<string, OAuth.LoginError, TransactionStore> =>
  oauth.login({
    ...options,
    // Atlassian requires both on the authorization URL.
    extraParams: { audience: "api.atlassian.com", prompt: "consent", ...options.extraParams },
  });

/** Redeems Atlassian's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = (
  url: string,
  options?: OAuth.CallbackOptions,
): Effect.Effect<
  OAuth.Token,
  OAuth.CallbackError,
  TransactionStore | ClientSecret | HttpClient.HttpClient
> => Effect.flatMap(ClientSecret, () => oauth.callback(url, options));

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the user saved under `key` out: revokes their tokens at Atlassian and
 * deletes them from the `TokenStore`.
 */
export const revoke = (
  key: string,
): Effect.Effect<
  void,
  OAuth.TokenRequestFailed | OAuth.StoreError,
  TokenStore | ClientSecret | HttpClient.HttpClient
> => Effect.flatMap(ClientSecret, () => oauth.revoke(key));

/**
 * Confluence credentials for the user saved under `key`, on the site `cloudId`
 * (an `id` from `GET https://api.atlassian.com/oauth/token/accessible-resources`).
 * Each call reads the token from the `TokenStore`, refreshes it when it
 * expires, and saves the new one. Calls on one layer value share the token
 * and one refresh at a time. A malformed cloud ID fails the layer with
 * `ConfigError`.
 */
export const credentials = (options: {
  readonly key: string;
  readonly cloudId: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | ClientSecret | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      yield* ClientSecret;
      const baseUrl = yield* siteBaseUrl({ cloudId: options.cloudId });
      const site = yield* check({ authorization: Redacted.make(""), baseUrl });
      const context = yield* Effect.context<TokenStore | ClientSecret | HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t): Checked<Config> => ({
          ...site,
          authorization: Redacted.make(`Bearer ${Redacted.value(t.accessToken)}`),
        })),
        Effect.provide(context),
      );
    }),
  );
};
