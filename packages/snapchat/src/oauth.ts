/**
 * Snap sign-in with OAuth 2.0 (authorization code) -- hand-written.
 *
 * For an OAuth app set up in Snap Business Manager. Its token works with the
 * Marketing API (`snapchat-marketing-api`), the Public Profile API
 * (`snapchat-profile-api`) and the Conversions API
 * (`snapchat-offline-conversions-api`). The token requests send the client
 * ID and secret in the form body, as Snap's docs show, so provide
 * {@link secret}.
 * https://developers.snap.com/api/marketing-api/Ads-API/authentication
 *
 * @example
 * ```ts
 * import * as SnapchatOAuth from "@distilled.cloud/snapchat/OAuth";
 * import * as Ads from "@distilled.cloud/snapchat/ads";
 *
 * // `session`: a random value in a cookie of this browser
 * const url = yield* SnapchatOAuth.login({ clientId, redirectUri, scopes: ["snapchat-marketing-api"], session });
 * // ...Snap redirects the user to redirectUri...
 * const token = yield* SnapchatOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* SnapchatOAuth.saveToken(userId, token);
 * // any later request:
 * Ads.getAuthenticatedUser({}).pipe(Effect.provide(SnapchatOAuth.credentials({ key: userId })));
 * // sign out:
 * yield* SnapchatOAuth.revoke(userId);
 * ```
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";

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
    "SnapchatOAuthTransactionStore",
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
    "SnapchatOAuthTokenStore",
  ) {}

/** The OAuth app's client secret, shown once when Business Manager creates the app. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "SnapchatOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Snapchat client secret is empty" }))
    : Effect.succeed(value);

/** The OAuth app's client secret. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `SNAPCHAT_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("SNAPCHAT_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "SNAPCHAT_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "Snapchat",
    authorizationEndpoint: "https://accounts.snapchat.com/login/oauth2/authorize",
    tokenEndpoint: "https://accounts.snapchat.com/login/oauth2/access_token",
    // Snap documents this endpoint for Snap Kit apps; it answers 200 whether or not the token was valid.
    revocationEndpoint: "https://accounts.snapchat.com/accounts/oauth2/revoke",
    clientAuth: "body",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/** Saves a transaction and returns the Snap authorization URL to send the user to. */
export const login = oauth.login;

/** Redeems Snap's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the user saved under `key` out: revokes their tokens at Snap and
 * deletes them from the `TokenStore`.
 */
export const revoke = oauth.revoke;

/**
 * Snap credentials for the user saved under `key`, for every Snap service of
 * this SDK. Each call reads the token from the `TokenStore`, refreshes it
 * when it expires, and saves the new one. Calls on one layer value share the
 * token and one refresh at a time.
 */
export const credentials = (options: {
  readonly key: string;
}): Layer.Layer<Credentials, never, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ accessToken: t.accessToken })),
        Effect.provide(context),
      );
    }),
  );
};
