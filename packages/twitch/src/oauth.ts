/**
 * Twitch sign-in with OAuth 2.0 (authorization code with PKCE) -- hand-written.
 *
 * A confidential client (a web server) provides {@link secret}; the token
 * requests then send `client_id` and `client_secret` in the form body, as
 * Twitch requires. A public client (a CLI or desktop app, registered with
 * Client Type **Public**) provides no secret.
 * https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/
 *
 * @example
 * ```ts
 * import * as TwitchOAuth from "@distilled.cloud/twitch/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* TwitchOAuth.login({ clientId, redirectUri, scopes: ["user:read:follows"], session });
 * // ...Twitch redirects the user to redirectUri...
 * const token = yield* TwitchOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* TwitchOAuth.saveToken(userId, token);
 * // any later request:
 * Users.getUsers({}).pipe(Effect.provide(TwitchOAuth.credentials({ key: userId })));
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
import { Credentials, DEFAULT_API_BASE_URL } from "./credentials.ts";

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
    "TwitchOAuthTransactionStore",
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
    "TwitchOAuthTokenStore",
  ) {}

/** The app's client secret. Leave it out for a public client. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "TwitchOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Twitch client secret is empty" }))
    : Effect.succeed(value);

/** The client secret from the Twitch Developer Console. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `TWITCH_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("TWITCH_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "TWITCH_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "Twitch",
    authorizationEndpoint: "https://id.twitch.tv/oauth2/authorize",
    tokenEndpoint: "https://id.twitch.tv/oauth2/token",
    revocationEndpoint: "https://id.twitch.tv/oauth2/revoke",
    // HTTP Basic gets `400 {"message":"missing client id"}`.
    clientAuth: "body",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/**
 * Saves a transaction and returns the Twitch authorization URL to send the
 * user to. `extraParams` carries Twitch's own parameters, e.g.
 * `{ force_verify: "true" }`.
 */
export const login = oauth.login;

/** Redeems Twitch's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Twitch credentials for the user saved under `key`: the user access token
 * and the client ID it was issued to. Each call reads the token from the
 * `TokenStore`, refreshes it when it expires (with {@link ClientSecret} when
 * one is provided), and saves the new one. Calls on one layer value share
 * the token and one refresh at a time.
 */
export const credentials = (options: {
  readonly key: string;
  /** Defaults to `https://api.twitch.tv/helix`. */
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const apiBaseUrl = yield* checkBaseUrl(
        "Twitch apiBaseUrl",
        options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      );
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ accessToken: t.accessToken, clientId: t.clientId, apiBaseUrl })),
        Effect.provide(context),
      );
    }),
  );
};

/**
 * Twitch credentials for the app itself, with no user (an app access token
 * from the client credentials grant): the layer trades the client ID and
 * secret for a token, and keeps it until it expires. Use it for the
 * operations that accept an app access token. An empty ID or secret fails
 * the layer with `ConfigError`.
 * https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/#client-credentials-grant-flow
 */
export const appCredentials = (options: {
  readonly clientId: string;
  readonly clientSecret: Redacted.Redacted<string>;
  /** Defaults to `https://api.twitch.tv/helix`. */
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const apiBaseUrl = yield* checkBaseUrl(
        "Twitch apiBaseUrl",
        options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      );
      if (options.clientId.trim() === "" || Redacted.value(options.clientSecret).trim() === "") {
        return yield* new ConfigError({
          message: "The Twitch client ID and client secret must both be set",
        });
      }
      const clientId = options.clientId.trim();
      const token = oauth.clientCredentials({ clientId, clientSecret: options.clientSecret });
      const context = yield* Effect.context<HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ accessToken: t.accessToken, clientId, apiBaseUrl })),
        Effect.catchTag("InvalidGrant", (e) =>
          Effect.fail(
            new OAuth.TokenRequestFailed({
              message: `Twitch app access token request failed: ${e.message}`,
            }),
          ),
        ),
        Effect.provide(context),
      );
    }),
  );
