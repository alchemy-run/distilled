/**
 * Pinterest sign-in with OAuth 2.0 (authorization code) -- hand-written.
 *
 * The endpoints come from the spec's `pinterest_oauth2` security scheme and
 * its `/oauth/token` and `/oauth/token/revoke` routes. Every token request
 * authenticates the app with HTTP Basic, so provide {@link secret}: Pinterest
 * has no public clients.
 * https://developers.pinterest.com/docs/getting-started/set-up-authentication-and-authorization/
 *
 * @example
 * ```ts
 * import * as PinterestOAuth from "@distilled.cloud/pinterest/OAuth";
 *
 * // `session`: a random value in a cookie of this browser
 * const url = yield* PinterestOAuth.login({ clientId, redirectUri, scopes: ["user_accounts:read"], session });
 * // ...Pinterest redirects the user to redirectUri...
 * const token = yield* PinterestOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* PinterestOAuth.saveToken(userId, token);
 * // any later request:
 * Pinterest.getUserAccount({}).pipe(Effect.provide(PinterestOAuth.credentials({ key: userId })));
 * // sign out:
 * yield* PinterestOAuth.revoke(userId);
 * ```
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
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
    "PinterestOAuthTransactionStore",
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
    "PinterestOAuthTokenStore",
  ) {}

/** The app's secret key. Pinterest's token requests fail without it. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "PinterestOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Pinterest app secret key is empty" }))
    : Effect.succeed(value);

/** The app secret key from My apps. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `PINTEREST_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("PINTEREST_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () =>
        new ConfigError({ message: "PINTEREST_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "Pinterest",
    authorizationEndpoint: "https://www.pinterest.com/oauth/",
    tokenEndpoint: `${DEFAULT_BASE_URL}/v5/oauth/token`,
    revocationEndpoint: `${DEFAULT_BASE_URL}/v5/oauth/token/revoke`,
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/** Saves a transaction and returns the Pinterest authorization URL to send the user to. */
export const login = oauth.login;

/** Redeems Pinterest's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the user saved under `key` out: revokes their refresh token and
 * access token at Pinterest and deletes them from the `TokenStore`.
 * Pinterest requires two-factor authentication on the account that owns the
 * app for this call.
 */
export const revoke = oauth.revoke;

/**
 * Pinterest credentials for the user saved under `key`. Each call reads the
 * token from the `TokenStore`, refreshes it when it expires, and saves the
 * new one. Calls on one layer value share the token and one refresh at a
 * time.
 */
export const credentials = (options: {
  readonly key: string;
  /** API origin. Defaults to `https://api.pinterest.com`. */
  readonly baseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const origin = originFromConfig("Pinterest base URL", options.baseUrl ?? DEFAULT_BASE_URL);
      if (typeof origin !== "string") return yield* origin;
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ accessToken: t.accessToken, baseUrl: origin })),
        Effect.provide(context),
      );
    }),
  );
};

/**
 * Pinterest credentials for the app itself, acting as the app owner with no
 * other user (the client credentials grant). The layer trades the app ID and
 * secret key for a token with `scopes`, and keeps it until it expires. Only
 * the operations whose reference lists Client Credentials accept it, such as
 * the ad account reads. An empty ID, secret or scope list fails the layer
 * with `ConfigError`.
 */
export const appCredentials = (options: {
  readonly clientId: string;
  readonly clientSecret: Redacted.Redacted<string>;
  readonly scopes: ReadonlyArray<string>;
  /** API origin. Defaults to `https://api.pinterest.com`. */
  readonly baseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const origin = originFromConfig("Pinterest base URL", options.baseUrl ?? DEFAULT_BASE_URL);
      if (typeof origin !== "string") return yield* origin;
      if (options.clientId.trim() === "" || Redacted.value(options.clientSecret).trim() === "") {
        return yield* new ConfigError({
          message: "The Pinterest app ID and secret key must both be set",
        });
      }
      if (options.scopes.length === 0) {
        return yield* new ConfigError({
          message: "A Pinterest client credentials token needs at least one scope",
        });
      }
      const token = oauth.clientCredentials({
        clientId: options.clientId.trim(),
        clientSecret: options.clientSecret,
        scopes: options.scopes,
      });
      const context = yield* Effect.context<HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ accessToken: t.accessToken, baseUrl: origin })),
        Effect.catchTag("InvalidGrant", (e) =>
          Effect.fail(
            new OAuth.TokenRequestFailed({
              message: `Pinterest client credentials token request failed: ${e.message}`,
            }),
          ),
        ),
        Effect.provide(context),
      );
    }),
  );
