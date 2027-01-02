/**
 * LinkedIn sign-in with OAuth 2.0 (3-legged, authorization code) -- hand-written.
 *
 * A web server provides {@link secret}; the token requests then send the
 * client ID and secret in the form body, as LinkedIn requires. An app on the
 * member's machine signs in with {@link nativeLogin} and no secret (LinkedIn's
 * native PKCE flow, which LinkedIn enables per app, with a loopback redirect).
 * Both redeem the redirect with the same {@link callback}.
 * https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow
 * https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow-native
 *
 * LinkedIn returns a refresh token only to apps it approved for programmatic
 * refresh tokens. Without one, {@link credentials} fails with `SignInRequired`
 * when the 60-day access token expires.
 *
 * @example
 * ```ts
 * import * as LinkedInOAuth from "@distilled.cloud/linkedin/OAuth";
 *
 * // `session`: a random value in a cookie of this browser
 * const url = yield* LinkedInOAuth.login({ clientId, redirectUri, scopes: ["openid", "profile"], session });
 * // ...LinkedIn redirects the member to redirectUri...
 * const token = yield* LinkedInOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* LinkedInOAuth.saveToken(memberId, token);
 * // any later request:
 * LinkedIn.getUserinfo({}).pipe(Effect.provide(LinkedInOAuth.credentials({ key: memberId })));
 * // sign out:
 * yield* LinkedInOAuth.revoke(memberId);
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
import {
  check,
  Credentials,
  DEFAULT_API_BASE_URL,
  DEFAULT_API_VERSION,
  DEFAULT_OAUTH_BASE_URL,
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
    "LinkedInOAuthTransactionStore",
  )
{
  /** In memory: for an app where one process runs both `login` and `callback`. */
  static readonly memory: Layer.Layer<TransactionStore> = /*@__PURE__*/ Layer.sync(
    TransactionStore,
    OAuth.memoryTransactionStore,
  );
}

/** Where members' tokens live between requests, keyed by your own member key. */
export class TokenStore
  extends /*@__PURE__*/ Context.Service<TokenStore, OAuth.TokenStoreShape>()(
    "LinkedInOAuthTokenStore",
  ) {}

/** The app's client secret. Leave it out for a native app that signs in with {@link nativeLogin}. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "LinkedInOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The LinkedIn client secret is empty" }))
    : Effect.succeed(value);

/** The client secret from the app's Auth tab. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `LINKEDIN_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("LINKEDIN_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "LINKEDIN_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const provider: OAuth.Provider = {
  name: "LinkedIn",
  authorizationEndpoint: `${DEFAULT_OAUTH_BASE_URL}/oauth/v2/authorization`,
  tokenEndpoint: `${DEFAULT_OAUTH_BASE_URL}/oauth/v2/accessToken`,
  revocationEndpoint: `${DEFAULT_OAUTH_BASE_URL}/oauth/v2/revoke`,
  clientAuth: "body",
};

const oauth = /*@__PURE__*/ OAuth.make(provider, { TransactionStore, TokenStore, ClientSecret });

const native = /*@__PURE__*/ OAuth.make(
  {
    ...provider,
    authorizationEndpoint: `${DEFAULT_OAUTH_BASE_URL}/oauth/native-pkce/authorization`,
  },
  { TransactionStore, TokenStore, ClientSecret },
);

const cancelled = new Set(["user_cancelled_login", "user_cancelled_authorize"]);

/** Saves a transaction and returns the LinkedIn authorization URL to send the member to. */
export const login = oauth.login;

/**
 * Like {@link login}, for a native app with no secret: the URL of LinkedIn's
 * native PKCE flow. `redirectUri` must be a loopback address
 * (`http://127.0.0.1:{port}/...`), and LinkedIn must have enabled the flow
 * for the app.
 */
export const nativeLogin = native.login;

/**
 * Redeems LinkedIn's redirect (`?code=...&state=...`) for the member's token.
 * Pass the `session` that `login` got. A member who cancels fails it with
 * `AccessDenied`.
 */
export const callback = (
  url: string,
  options?: OAuth.CallbackOptions,
): Effect.Effect<OAuth.Token, OAuth.CallbackError, TransactionStore | HttpClient.HttpClient> =>
  oauth.callback(url, options).pipe(
    // LinkedIn reports a cancel as `user_cancelled_login` or `user_cancelled_authorize`, not `access_denied`.
    Effect.catchTag("AuthorizationFailed", (e) =>
      Effect.fail(
        e.error !== undefined && cancelled.has(e.error)
          ? new OAuth.AccessDenied({ message: e.message })
          : e,
      ),
    ),
  );

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the member saved under `key` out: revokes their tokens at LinkedIn
 * and deletes them from the `TokenStore`. A token LinkedIn already considers
 * invalid is deleted too.
 */
export const revoke = (
  key: string,
): Effect.Effect<
  void,
  OAuth.TokenRequestFailed | OAuth.StoreError,
  TokenStore | HttpClient.HttpClient
> =>
  oauth.revoke(key).pipe(
    // LinkedIn answers a revoke of an unknown or expired token with 500 `invalid_access_token`.
    Effect.catchTag(
      "TokenRequestFailed",
      (e): Effect.Effect<void, OAuth.TokenRequestFailed | OAuth.StoreError, TokenStore> =>
        e.code === "invalid_access_token"
          ? Effect.flatMap(TokenStore, (store) => store.delete(key))
          : Effect.fail(e),
    ),
  );

/**
 * LinkedIn credentials for the member saved under `key`. Each call reads the
 * token from the `TokenStore`, refreshes it when it expires and LinkedIn gave
 * a refresh token, and saves the new one. Calls on one layer value share the
 * token and one refresh at a time. A bad version or base URL fails the layer
 * with `ConfigError`.
 */
export const credentials = (options: {
  readonly key: string;
  /** `LinkedIn-Version`, `YYYYMM`. Defaults to the version the operations were generated from. */
  readonly apiVersion?: string;
  /** API origin. Defaults to `https://api.linkedin.com`. */
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const checked = yield* check({
        apiVersion: options.apiVersion ?? DEFAULT_API_VERSION,
        apiBaseUrl: options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
        oauthBaseUrl: DEFAULT_OAUTH_BASE_URL,
      });
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ ...checked, accessToken: t.accessToken })),
        Effect.provide(context),
      );
    }),
  );
};
