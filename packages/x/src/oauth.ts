/**
 * X sign-in with OAuth 2.0 (authorization code with PKCE) -- hand-written.
 *
 * The token endpoint comes from the spec's `OAuth2UserToken` security scheme. A
 * confidential client (a web server) provides {@link secret}; the token
 * requests then authenticate with HTTP Basic, as X requires. A public client
 * (a CLI or desktop app) provides no secret.
 * https://docs.x.com/resources/fundamentals/authentication/oauth-2-0/authorization-code
 *
 * @example
 * ```ts
 * import * as XOAuth from "@distilled.cloud/x/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* XOAuth.login({ clientId, redirectUri, scopes: ["tweet.read", "users.read", "offline.access"], session });
 * // ...X redirects the user to redirectUri...
 * const token = yield* XOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* XOAuth.saveToken(userId, token);
 * // any later request:
 * X.getUsersMe({}).pipe(Effect.provide(XOAuth.credentials({ key: userId })));
 * // sign out:
 * yield* XOAuth.revoke(userId);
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
    "XOAuthTransactionStore",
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
  extends /*@__PURE__*/ Context.Service<TokenStore, OAuth.TokenStoreShape>()("XOAuthTokenStore") {}

/** The app's client secret. Leave it out for a public client. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "XOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The X client secret is empty" }))
    : Effect.succeed(value);

/** The client secret from the X developer console. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `X_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("X_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "X_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "X",
    issuer: "https://api.x.com",
    // The spec's `https://api.x.com/2/oauth2/authorize` is an API endpoint that answers
    // "Bad Authentication data"; X's docs send the browser here.
    authorizationEndpoint: "https://x.com/i/oauth2/authorize",
    tokenEndpoint: "https://api.x.com/2/oauth2/token",
    revocationEndpoint: "https://api.x.com/2/oauth2/revoke",
    // App-only tokens come from the v1.1 endpoint; `/2/oauth2/token` wants an undocumented `client_type`.
    clientCredentialsEndpoint: "https://api.x.com/oauth2/token",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/** Saves a transaction and returns the X authorization URL to send the user to. */
export const login = oauth.login;

/** Redeems X's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the user saved under `key` out: revokes their tokens at X and deletes
 * them from the `TokenStore`.
 */
export const revoke = oauth.revoke;

/**
 * X credentials for the user saved under `key`. Each call reads the token
 * from the `TokenStore`, refreshes it when it expires (with
 * {@link ClientSecret} when one is provided), and saves the new one. Calls
 * on one layer value share the token and one refresh at a time.
 */
export const credentials = (options: {
  readonly key: string;
  /** API origin. Defaults to `https://api.x.com`. */
  readonly baseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const origin = originFromConfig("X base URL", options.baseUrl ?? DEFAULT_BASE_URL);
      if (typeof origin !== "string") return yield* origin;
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ bearerToken: t.accessToken, baseUrl: origin })),
        Effect.provide(context),
      );
    }),
  );
};

/**
 * X credentials for the app itself, with no user (app-only): the layer trades
 * the API key and secret from the developer console for a bearer token, and
 * keeps it. Use it for the operations that read public data. An empty key or
 * secret fails the layer with `ConfigError`.
 * https://docs.x.com/resources/fundamentals/authentication/oauth-2-0/bearer-tokens
 */
export const appCredentials = (options: {
  readonly apiKey: string;
  readonly apiKeySecret: Redacted.Redacted<string>;
  /** API origin. Defaults to `https://api.x.com`. */
  readonly baseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const origin = originFromConfig("X base URL", options.baseUrl ?? DEFAULT_BASE_URL);
      if (typeof origin !== "string") return yield* origin;
      if (options.apiKey.trim() === "" || Redacted.value(options.apiKeySecret).trim() === "") {
        return yield* new ConfigError({
          message: "The X API key and API key secret must both be set",
        });
      }
      const token = oauth.clientCredentials({
        clientId: options.apiKey.trim(),
        clientSecret: options.apiKeySecret,
      });
      const context = yield* Effect.context<HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ bearerToken: t.accessToken, baseUrl: origin })),
        Effect.catchTag("InvalidGrant", (e) =>
          Effect.fail(
            new OAuth.TokenRequestFailed({
              message: `X app-only token request failed: ${e.message}`,
            }),
          ),
        ),
        Effect.provide(context),
      );
    }),
  );
