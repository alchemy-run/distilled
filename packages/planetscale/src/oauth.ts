/**
 * PlanetScale sign-in with OAuth 2.0 (authorization code with PKCE) --
 * hand-written.
 *
 * The endpoints come from the spec's `oauth2` security scheme and
 * PlanetScale's authorization server metadata
 * (`https://auth.planetscale.com/.well-known/oauth-authorization-server`).
 * PlanetScale requires PKCE on every code exchange. A confidential client (a
 * web server) provides {@link secret}; a public client (a CLI or desktop app)
 * provides none.
 * https://planetscale.com/docs/api/reference/oauth
 *
 * @example
 * ```ts
 * import * as PlanetScaleOAuth from "@distilled.cloud/planetscale/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* PlanetScaleOAuth.login({ clientId, redirectUri, scopes: ["read_user", "read_databases"], session });
 * // ...PlanetScale redirects the user to redirectUri...
 * const token = yield* PlanetScaleOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* PlanetScaleOAuth.saveToken(userId, token);
 * // any later request:
 * PlanetScale.listDatabases({ organization }).pipe(Effect.provide(PlanetScaleOAuth.credentials({ key: userId, organization })));
 * // sign out:
 * yield* PlanetScaleOAuth.revoke(userId);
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
import { ApiBaseUrl, type Config, Credentials, DEFAULT_API_BASE_URL } from "./credentials.ts";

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
    "PlanetScaleOAuthTransactionStore",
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
    "PlanetScaleOAuthTokenStore",
  ) {}

/** The app's client secret. Leave it out for a public client. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "PlanetScaleOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The PlanetScale client secret is empty" }))
    : Effect.succeed(value);

/** The client secret from your PlanetScale OAuth application. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `PLANETSCALE_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("PLANETSCALE_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () =>
        new ConfigError({ message: "PLANETSCALE_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "PlanetScale",
    authorizationEndpoint: "https://app.planetscale.com/oauth/authorize",
    tokenEndpoint: "https://auth.planetscale.com/oauth/token",
    revocationEndpoint: "https://auth.planetscale.com/oauth/revoke",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/** Saves a transaction and returns the PlanetScale authorization URL to send the user to. */
export const login = oauth.login;

/** Redeems PlanetScale's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the user saved under `key` out: revokes their tokens at PlanetScale and
 * deletes them from the `TokenStore`.
 */
export const revoke = oauth.revoke;

/**
 * PlanetScale credentials for the user saved under `key`, for the
 * operations on `organization`. Each call reads the token from the
 * `TokenStore`, refreshes it when it expires (with {@link ClientSecret} when
 * one is provided), and saves the new one. Calls on one layer value share
 * the token and one refresh at a time.
 */
export const credentials = (options: {
  readonly key: string;
  readonly organization: string;
  /** API base URL. Defaults to `https://api.planetscale.com/v1`. */
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.unwrap(
    Effect.gen(function* () {
      const apiBaseUrl = yield* checkBaseUrl(
        "PlanetScale apiBaseUrl",
        options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      );
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      const resolve = token.pipe(
        Effect.map((t): Config => ({
          type: "oauth",
          accessToken: t.accessToken,
          organization: options.organization,
          apiBaseUrl,
        })),
        Effect.provide(context),
      );
      return Layer.mergeAll(
        Layer.succeed(Credentials, resolve),
        Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
      );
    }),
  );
};
