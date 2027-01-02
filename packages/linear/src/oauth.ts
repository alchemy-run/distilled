/**
 * Linear sign-in with OAuth 2.0 (authorization code with PKCE) -- hand-written.
 *
 * A confidential client (a web server) provides {@link secret}; the token
 * requests then send it in the form body. A public client (a CLI or desktop
 * app) provides no secret: Linear accepts PKCE alone. Access tokens last 24
 * hours; refresh tokens rotate on every refresh.
 * https://linear.app/developers/oauth-2-0-authentication
 *
 * @example
 * ```ts
 * import { Linear } from "@distilled.cloud/linear";
 * import * as LinearOAuth from "@distilled.cloud/linear/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* LinearOAuth.login({ clientId, redirectUri, scopes: ["read"], session });
 * // ...Linear redirects the user to redirectUri...
 * const token = yield* LinearOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* LinearOAuth.saveToken(userId, token);
 * // any later request:
 * viewer.pipe(Effect.provide(LinearOAuth.credentials({ key: userId })));
 * // sign out:
 * yield* LinearOAuth.revoke(userId);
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
    "LinearOAuthTransactionStore",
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
    "LinearOAuthTokenStore",
  ) {}

/** The app's client secret. Leave it out for a public client. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "LinearOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Linear client secret is empty" }))
    : Effect.succeed(value);

/** The client secret of your Linear OAuth application. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `LINEAR_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("LINEAR_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "LINEAR_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "Linear",
    authorizationEndpoint: "https://linear.app/oauth/authorize",
    tokenEndpoint: "https://api.linear.app/oauth/token",
    revocationEndpoint: "https://api.linear.app/oauth/revoke",
    clientAuth: "body",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

// Linear takes comma-separated scopes but answers with space-separated ones.
const commaScopes = (scopes: ReadonlyArray<string>): ReadonlyArray<string> =>
  scopes.length === 0 ? [] : [scopes.join(",")];

/**
 * Saves a transaction and returns the Linear authorization URL to send the
 * user to. Pass `extraParams: { actor: "app" }` to act as the app instead of
 * the user.
 */
export const login = (
  options: OAuth.LoginOptions,
): Effect.Effect<string, OAuth.LoginError, TransactionStore> =>
  oauth.login({ ...options, scopes: commaScopes(options.scopes) });

/** Redeems Linear's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the user saved under `key` out: revokes their tokens at Linear and
 * deletes them from the `TokenStore`.
 */
export const revoke = oauth.revoke;

/**
 * Linear credentials for the user saved under `key`. Each call reads the
 * token from the `TokenStore`, refreshes it when it expires (with
 * {@link ClientSecret} when one is provided), and saves the new one. Calls
 * on one layer value share the token and one refresh at a time.
 */
export const credentials = (options: {
  readonly key: string;
  /** API host. Defaults to `https://api.linear.app`. */
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const apiBaseUrl = yield* checkBaseUrl(
        "Linear apiBaseUrl",
        options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      );
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ token: t.accessToken, tokenKind: "oauth" as const, apiBaseUrl })),
        Effect.provide(context),
      );
    }),
  );
};

/**
 * Linear credentials for the app itself, with no user (client credentials):
 * an `app` actor token for the workspace that installed the app, kept until
 * it expires (30 days). Turn on client credentials tokens in the app's
 * settings first. An empty client ID or secret, or no scopes, fails the layer
 * with `ConfigError`.
 * https://linear.app/developers/oauth-2-0-authentication#client-credentials-tokens
 */
export const appCredentials = (options: {
  readonly clientId: string;
  readonly clientSecret: Redacted.Redacted<string>;
  readonly scopes: ReadonlyArray<string>;
  /** API host. Defaults to `https://api.linear.app`. */
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const apiBaseUrl = yield* checkBaseUrl(
        "Linear apiBaseUrl",
        options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      );
      if (options.clientId.trim() === "" || Redacted.value(options.clientSecret).trim() === "") {
        return yield* new ConfigError({
          message: "The Linear client ID and client secret must both be set",
        });
      }
      if (options.scopes.length === 0) {
        return yield* new ConfigError({ message: "Linear client credentials need scopes" });
      }
      const token = oauth.clientCredentials({
        clientId: options.clientId.trim(),
        clientSecret: options.clientSecret,
        scopes: commaScopes(options.scopes),
      });
      const context = yield* Effect.context<HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ token: t.accessToken, tokenKind: "oauth" as const, apiBaseUrl })),
        Effect.catchTag("InvalidGrant", (e) =>
          Effect.fail(
            new OAuth.TokenRequestFailed({
              message: `Linear app token request failed: ${e.message}`,
            }),
          ),
        ),
        Effect.provide(context),
      );
    }),
  );
