/**
 * Mastodon sign-in with OAuth 2.0 (authorization code with PKCE) -- hand-written.
 *
 * Every Mastodon server runs its own authorization server, and an app
 * registers on each server it uses (`createApplication`, `POST
 * /api/v1/apps`), which returns a client ID and secret for that server.
 * {@link server} takes the server and returns the OAuth calls for it; the
 * three services are shared, so provide the {@link ClientSecret} of the
 * server a call goes to. Mastodon tokens do not expire and have no refresh
 * token. https://docs.joinmastodon.org/spec/oauth/
 *
 * @example
 * ```ts
 * import * as MastodonOAuth from "@distilled.cloud/mastodon/OAuth";
 *
 * const social = yield* MastodonOAuth.server("mastodon.social");
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* social.login({ clientId, redirectUri, scopes: ["read"], session });
 * // ...the server redirects the user to redirectUri...
 * const token = yield* social.callback(request.url, { session: request.cookies.oauth });
 * yield* social.saveToken(userId, token);
 * // any later request:
 * Mastodon.verifyAccountCredentials({}).pipe(Effect.provide(social.credentials({ key: userId })));
 * // sign out:
 * yield* social.revoke(userId);
 * ```
 */

import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { check, type Config, Credentials } from "./credentials.ts";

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
    "MastodonOAuthTransactionStore",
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
    "MastodonOAuthTokenStore",
  ) {}

/** The client secret that the server returned when the app registered there. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "MastodonOAuthClientSecret",
  ) {}

/** The client secret from `createApplication` on the server. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(
    ClientSecret,
    Redacted.value(value).trim() === ""
      ? Effect.fail(new ConfigError({ message: "The Mastodon client secret is empty" }))
      : Effect.succeed(value),
  );

/**
 * The OAuth calls for one Mastodon server: a host (`mastodon.social`) or an
 * origin (`https://mastodon.social`). A server that is not an http(s)
 * origin fails with `ConfigError`.
 */
export const server = (host: string) =>
  Effect.gen(function* () {
    const checked = yield* check({ server: host });
    const origin = checked.server;
    const oauth = OAuth.make(
      {
        name: `Mastodon (${origin})`,
        authorizationEndpoint: `${origin}/oauth/authorize`,
        tokenEndpoint: `${origin}/oauth/token`,
        revocationEndpoint: `${origin}/oauth/revoke`,
      },
      { TransactionStore, TokenStore, ClientSecret },
    );
    const withToken = (t: OAuth.Token): Checked<Config> => ({
      ...checked,
      accessToken: t.accessToken,
    });

    return {
      /** The server's origin, e.g. `https://mastodon.social`. */
      origin,

      /** Saves a transaction and returns the server's authorization URL to send the user to. */
      login: oauth.login,

      /** Redeems the server's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
      callback: oauth.callback,

      /** Saves a token under `key` in the `TokenStore`, for `credentials`. */
      saveToken: oauth.saveToken,

      /**
       * Signs the user saved under `key` out: revokes their token at the
       * server and deletes it from the `TokenStore`.
       */
      revoke: oauth.revoke,

      /**
       * Mastodon credentials for the user saved under `key`, on this server.
       * Each call reads the token from the `TokenStore`.
       */
      credentials: (options: {
        readonly key: string;
      }): Layer.Layer<Credentials, never, TokenStore | HttpClient.HttpClient> => {
        const token = oauth.token(options.key);
        return Layer.effect(
          Credentials,
          Effect.map(Effect.context<TokenStore | HttpClient.HttpClient>(), (context) =>
            token.pipe(Effect.map(withToken), Effect.provide(context)),
          ),
        );
      },

      /**
       * Mastodon credentials for the app itself, with no user (the client
       * credentials grant): the layer trades the client ID and secret for an
       * app token, and keeps it. Use it for the methods that take an app
       * token, e.g. `verifyAppWorks`. An empty ID or secret fails the layer
       * with `ConfigError`.
       */
      appCredentials: (options: {
        readonly clientId: string;
        readonly clientSecret: Redacted.Redacted<string>;
        /** Defaults to the server's default, `read`. */
        readonly scopes?: ReadonlyArray<string>;
      }): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
        Layer.effect(
          Credentials,
          Effect.gen(function* () {
            if (
              options.clientId.trim() === "" ||
              Redacted.value(options.clientSecret).trim() === ""
            ) {
              return yield* new ConfigError({
                message: "The Mastodon client ID and client secret must both be set",
              });
            }
            const token = oauth.clientCredentials({
              clientId: options.clientId.trim(),
              clientSecret: options.clientSecret,
              ...(options.scopes !== undefined ? { scopes: options.scopes } : {}),
            });
            const context = yield* Effect.context<HttpClient.HttpClient>();
            return token.pipe(
              Effect.map(withToken),
              Effect.catchTag("InvalidGrant", (e) =>
                Effect.fail(
                  new OAuth.TokenRequestFailed({
                    message: `Mastodon app token request failed: ${e.message}`,
                  }),
                ),
              ),
              Effect.provide(context),
            );
          }),
        ),
    };
  });

/** The OAuth calls for one Mastodon server, as {@link server} returns them. */
export type Server = Effect.Success<ReturnType<typeof server>>;
