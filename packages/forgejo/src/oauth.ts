/**
 * Forgejo sign-in with OAuth 2.0 -- hand-written.
 *
 * Authorization code with PKCE
 * (https://forgejo.org/docs/latest/user/oauth2-provider/). Every Forgejo
 * instance is its own authorization server, so {@link instance} returns the
 * calls for one instance. A confidential client (a web server) provides
 * {@link secret}; the token requests then send it in the form body. A
 * public client (a CLI with a loopback redirect) provides no secret.
 *
 * Forgejo has no scopes for OAuth tokens: a token can do anything the user
 * can. It has no revocation endpoint and no device login either.
 *
 * @example
 * ```ts
 * import * as ForgejoOAuth from "@distilled.cloud/forgejo/OAuth";
 *
 * const forgejo = yield* ForgejoOAuth.instance("https://codeberg.org");
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* forgejo.login({ clientId, redirectUri, scopes: [], session });
 * // ...Forgejo redirects the user to redirectUri...
 * const token = yield* forgejo.callback(request.url, { session: request.cookies.oauth });
 * yield* forgejo.saveToken(userId, token);
 * // any later request:
 * User.userGetCurrent({}).pipe(Effect.provide(forgejo.credentials({ key: userId })));
 * ```
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import { baseUrlFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { API_PATH, Credentials, normalizeBaseUrl } from "./credentials.ts";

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
    "ForgejoOAuthTransactionStore",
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
    "ForgejoOAuthTokenStore",
  ) {}

/** The application's client secret. Leave it out for a public client. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "ForgejoOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Forgejo client secret is empty" }))
    : Effect.succeed(value);

/** The application's client secret from Forgejo. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `FORGEJO_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("FORGEJO_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "FORGEJO_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const make = (root: string) => {
  const oauth = OAuth.make(
    {
      name: "Forgejo",
      authorizationEndpoint: `${root}/login/oauth/authorize`,
      tokenEndpoint: `${root}/login/oauth/access_token`,
      // Forgejo has no RFC 7009 endpoint, so an instance has no `revoke`.
      revocationEndpoint: "",
      clientAuth: "body",
    },
    { TransactionStore, TokenStore, ClientSecret },
  );
  const apiBaseUrl = normalizeBaseUrl(root);
  return {
    /** Saves a transaction and returns the Forgejo authorization URL to send the user to. */
    login: oauth.login,
    /** Redeems Forgejo's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
    callback: oauth.callback,
    /** Saves a token under `key` in the `TokenStore`, for `credentials`. */
    saveToken: oauth.saveToken,
    /**
     * Forgejo credentials for the user saved under `key`, on this instance.
     * Each call reads the token from the `TokenStore`, refreshes it when it
     * expires (after an hour by default), and saves the new one. Calls on
     * one layer value share the token and one refresh at a time.
     */
    credentials: (options: {
      readonly key: string;
    }): Layer.Layer<Credentials, never, TokenStore | HttpClient.HttpClient> => {
      const token = oauth.token(options.key);
      return Layer.effect(
        Credentials,
        Effect.map(Effect.context<TokenStore | HttpClient.HttpClient>(), (context) =>
          token.pipe(
            Effect.map((t) => ({ token: t.accessToken, apiBaseUrl })),
            Effect.provide(context),
          ),
        ),
      );
    },
  };
};

/** The OAuth calls for one Forgejo instance. */
export type Instance = ReturnType<typeof make>;

/**
 * The OAuth calls for the Forgejo instance at `baseUrl`: its root URL
 * (`https://codeberg.org`, `https://example.com/forgejo`) or its API root.
 * A value that is not an http(s) URL fails with `ConfigError`. The services
 * are shared by every instance.
 */
export const instance = (baseUrl: string): Effect.Effect<Instance, ConfigError> => {
  const checked = baseUrlFromConfig("Forgejo baseUrl", baseUrl);
  if (typeof checked !== "string") return Effect.fail(checked);
  return Effect.succeed(
    make(checked.endsWith(API_PATH) ? checked.slice(0, -API_PATH.length) : checked),
  );
};
