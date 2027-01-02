/**
 * DigitalOcean sign-in with OAuth 2.0 (authorization code with PKCE) --
 * hand-written.
 *
 * DigitalOcean's authorization server is `https://cloud.digitalocean.com/v1/oauth`
 * (metadata at `/.well-known/oauth-authorization-server`). A confidential
 * client (an app registered in the control panel, with a secret) provides
 * {@link secret}; a public client (a CLI or desktop app, registered through
 * Dynamic Client Registration) provides none. Every access token comes with
 * a refresh token, which works once.
 * https://docs.digitalocean.com/reference/api/oauth-api/
 *
 * @example
 * ```ts
 * import * as DigitalOceanOAuth from "@distilled.cloud/digitalocean/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* DigitalOceanOAuth.login({ clientId, redirectUri, scopes: ["read"], session });
 * // ...DigitalOcean redirects the user to redirectUri...
 * const token = yield* DigitalOceanOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* DigitalOceanOAuth.saveToken(userId, token);
 * // any later request:
 * DigitalOcean.getAccount({}).pipe(Effect.provide(DigitalOceanOAuth.credentials({ key: userId })));
 * // sign out:
 * yield* DigitalOceanOAuth.revoke(userId);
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
import { ApiBaseUrls, Credentials, DEFAULT_API_BASE_URL } from "./credentials.ts";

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
    "DigitalOceanOAuthTransactionStore",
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
    "DigitalOceanOAuthTokenStore",
  ) {}

/** The app's client secret. Leave it out for a public client. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "DigitalOceanOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The DigitalOcean client secret is empty" }))
    : Effect.succeed(value);

/** The client secret of your OAuth application in the DigitalOcean control panel. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `DIGITALOCEAN_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("DIGITALOCEAN_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () =>
        new ConfigError({ message: "DIGITALOCEAN_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "DigitalOcean",
    authorizationEndpoint: "https://cloud.digitalocean.com/v1/oauth/authorize",
    tokenEndpoint: "https://cloud.digitalocean.com/v1/oauth/token",
    revocationEndpoint: "https://cloud.digitalocean.com/v1/oauth/revoke",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/** Saves a transaction and returns the DigitalOcean authorization URL to send the user to. */
export const login = oauth.login;

/** Redeems DigitalOcean's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the user saved under `key` out: revokes their tokens at DigitalOcean
 * and deletes them from the `TokenStore`. DigitalOcean's revoke endpoint
 * requires an `Authorization` header, which is sent only with a
 * {@link ClientSecret}: a public client fails with `TokenRequestFailed`.
 */
export const revoke = oauth.revoke;

/**
 * DigitalOcean answers a used, expired or revoked refresh token with
 * `401 invalid_request`, not `invalid_grant`.
 */
const signInAgain = (
  e: OAuth.TokenRequestFailed,
): Effect.Effect<never, OAuth.SignInRequired | OAuth.TokenRequestFailed> =>
  e.status === 401 && e.code === "invalid_request"
    ? Effect.fail(
        new OAuth.SignInRequired({
          message: "No usable DigitalOcean token for this key: sign in again",
        }),
      )
    : Effect.fail(e);

/**
 * DigitalOcean credentials for the user saved under `key`. Each call reads
 * the token from the `TokenStore`, refreshes it when it expires (with
 * {@link ClientSecret} when one is provided), and saves the new one. Calls
 * on one layer value share the token and one refresh at a time.
 */
export const credentials = (options: {
  readonly key: string;
  /** API base URL. Defaults to `https://api.digitalocean.com`. */
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.unwrap(
    Effect.gen(function* () {
      const apiBaseUrl = yield* checkBaseUrl(
        "DigitalOcean apiBaseUrl",
        options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      );
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      const resolve = token.pipe(
        Effect.map((t) => ({ apiKey: t.accessToken, apiBaseUrl })),
        Effect.catchTag("TokenRequestFailed", signInAgain),
        Effect.provide(context),
      );
      return Layer.mergeAll(
        Layer.succeed(Credentials, resolve),
        Layer.succeed(ApiBaseUrls, Effect.succeed({ apiBaseUrl })),
      );
    }),
  );
};
