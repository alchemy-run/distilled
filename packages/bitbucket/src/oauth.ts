/**
 * Bitbucket Cloud sign-in with OAuth 2.0 -- hand-written.
 *
 * Authorization code for a user, and client credentials for the consumer
 * itself (https://developer.atlassian.com/cloud/bitbucket/rest/intro/#oauth-2-0).
 * Every Bitbucket OAuth consumer is a confidential client: the token
 * requests need {@link secret}, sent as HTTP Basic, so a CLI without a
 * secret can't sign in. Scopes are set on the consumer, not in the
 * authorization request.
 *
 * @example
 * ```ts
 * import * as BitbucketOAuth from "@distilled.cloud/bitbucket/OAuth";
 *
 * // `session`: a random value in a cookie of this browser
 * const url = yield* BitbucketOAuth.login({ clientId, redirectUri, scopes: [], session });
 * // ...Bitbucket redirects the user to redirectUri...
 * const token = yield* BitbucketOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* BitbucketOAuth.saveToken(userId, token);
 * // any later request:
 * Bitbucket.getCurrentUser({}).pipe(Effect.provide(BitbucketOAuth.credentials({ key: userId })));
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
import { Credentials, DEFAULT_BASE_URL } from "./credentials.ts";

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
    "BitbucketOAuthTransactionStore",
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
    "BitbucketOAuthTokenStore",
  ) {}

/** The OAuth consumer's secret. Bitbucket requires it for every token request. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "BitbucketOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Bitbucket client secret is empty" }))
    : Effect.succeed(value);

/** The OAuth consumer's secret from the workspace settings. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `BITBUCKET_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("BITBUCKET_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () =>
        new ConfigError({ message: "BITBUCKET_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "Bitbucket",
    authorizationEndpoint: "https://bitbucket.org/site/oauth2/authorize",
    tokenEndpoint: "https://bitbucket.org/site/oauth2/access_token",
    // Bitbucket documents no RFC 7009 endpoint, so this module exports no `revoke`.
    revocationEndpoint: "",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

const bearer = (token: Redacted.Redacted<string>) =>
  Redacted.make(`Bearer ${Redacted.value(token)}`);

/** Saves a transaction and returns the Bitbucket authorization URL to send the user to. */
export const login = oauth.login;

/** Redeems Bitbucket's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Bitbucket credentials for the user saved under `key`. Each call reads the
 * token from the `TokenStore`, refreshes it with {@link ClientSecret} when it
 * expires, and saves the new one. Calls on one layer value
 * share the token and one refresh at a time.
 */
export const credentials = (options: {
  readonly key: string;
  /** API base URL. Defaults to `https://api.bitbucket.org/2.0`. */
  readonly baseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const baseUrl = yield* checkBaseUrl("Bitbucket baseUrl", options.baseUrl ?? DEFAULT_BASE_URL);
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ authorization: bearer(t.accessToken), baseUrl })),
        Effect.provide(context),
      );
    }),
  );
};

/**
 * Bitbucket credentials for the OAuth consumer itself, with no user (client
 * credentials): the layer trades the consumer's key and secret for an
 * access token, and gets a new one when it expires. The token acts as the
 * consumer's owner. An empty key or secret fails the layer with
 * `ConfigError`.
 */
export const appCredentials = (options: {
  /** The consumer's key. */
  readonly clientId: string;
  readonly clientSecret: Redacted.Redacted<string>;
  /** API base URL. Defaults to `https://api.bitbucket.org/2.0`. */
  readonly baseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const baseUrl = yield* checkBaseUrl("Bitbucket baseUrl", options.baseUrl ?? DEFAULT_BASE_URL);
      if (options.clientId.trim() === "" || Redacted.value(options.clientSecret).trim() === "") {
        return yield* new ConfigError({
          message: "The Bitbucket consumer key and secret must both be set",
        });
      }
      const token = oauth.clientCredentials({
        clientId: options.clientId.trim(),
        clientSecret: options.clientSecret,
      });
      const context = yield* Effect.context<HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ authorization: bearer(t.accessToken), baseUrl })),
        Effect.catchTag("InvalidGrant", (e) =>
          Effect.fail(
            new OAuth.TokenRequestFailed({
              message: `Bitbucket client credentials request failed: ${e.message}`,
            }),
          ),
        ),
        Effect.provide(context),
      );
    }),
  );
