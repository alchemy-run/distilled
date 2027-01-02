/**
 * Sign in with Vercel: OAuth 2.0 (authorization code with PKCE, and device
 * login) -- hand-written.
 *
 * The endpoints are Vercel's authorization server
 * (`https://vercel.com/.well-known/openid-configuration`), not the spec's
 * `oauth2` scheme, which is the older integration flow. Its access tokens
 * authenticate the REST API as bearer tokens. A confidential client (a web
 * server) provides {@link secret}; a public client (a CLI or desktop app)
 * provides none. Ask for `offline_access` to get a refresh token.
 * https://vercel.com/docs/sign-in-with-vercel/authorization-server-api
 *
 * @example
 * ```ts
 * import * as VercelOAuth from "@distilled.cloud/vercel/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* VercelOAuth.login({ clientId, redirectUri, scopes: ["openid", "offline_access"], session });
 * // ...Vercel redirects the user to redirectUri...
 * const token = yield* VercelOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* VercelOAuth.saveToken(userId, token);
 * // any later request:
 * getAuthUser({}).pipe(Effect.provide(VercelOAuth.credentials({ key: userId })));
 * // sign out:
 * yield* VercelOAuth.revoke(userId);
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
import { ApiBaseUrl, Credentials, DEFAULT_API_BASE_URL } from "./credentials.ts";

export {
  AccessDenied,
  AuthorizationFailed,
  DeviceCodeExpired,
  InvalidGrant,
  SignInRequired,
  StoreError,
  TokenRequestFailed,
  UnknownState,
} from "@distilled.cloud/core/oauth";
export type {
  AwaitDeviceLoginError,
  CallbackError,
  CallbackOptions,
  DeviceLogin,
  DeviceLoginError,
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
    "VercelOAuthTransactionStore",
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
    "VercelOAuthTokenStore",
  ) {}

/** The app's client secret. Leave it out for a public client. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "VercelOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Vercel client secret is empty" }))
    : Effect.succeed(value);

/** The client secret from your Vercel app's Manage page. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `VERCEL_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("VERCEL_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "VERCEL_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "Vercel",
    authorizationEndpoint: "https://vercel.com/oauth/authorize",
    tokenEndpoint: "https://api.vercel.com/login/oauth/token",
    revocationEndpoint: "https://api.vercel.com/login/oauth/token/revoke",
    deviceAuthorizationEndpoint: "https://api.vercel.com/login/oauth/device-authorization",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/** Saves a transaction and returns the Vercel authorization URL to send the user to. */
export const login = oauth.login;

/** Redeems Vercel's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the user saved under `key` out: revokes their tokens at Vercel and
 * deletes them from the `TokenStore`.
 */
export const revoke = oauth.revoke;

/**
 * Starts a sign-in on a device without a browser (RFC 8628). Show the user
 * `userCode` and `verificationUri`, then call {@link awaitDeviceLogin}.
 * Vercel enables device login per app: ask Vercel to turn it on for yours.
 */
export const deviceLogin = oauth.deviceLogin;

/** Polls Vercel until the user approves the device login, refuses it, or it expires. */
export const awaitDeviceLogin = oauth.awaitDeviceLogin;

/**
 * Vercel credentials for the user saved under `key`. Each call reads the
 * token from the `TokenStore`, refreshes it when it expires (with
 * {@link ClientSecret} when one is provided), and saves the new one. Calls
 * on one layer value share the token and one refresh at a time.
 */
export const credentials = (options: {
  readonly key: string;
  /** API base URL. Defaults to `https://api.vercel.com`. */
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.unwrap(
    Effect.gen(function* () {
      const apiBaseUrl = yield* checkBaseUrl(
        "Vercel apiBaseUrl",
        options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      );
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      const resolve = token.pipe(
        Effect.map((t) => ({ token: t.accessToken, apiBaseUrl })),
        Effect.provide(context),
      );
      return Layer.mergeAll(
        Layer.succeed(Credentials, resolve),
        Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
      );
    }),
  );
};
