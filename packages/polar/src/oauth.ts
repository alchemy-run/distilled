/**
 * Sign in with Polar (OAuth 2.0 authorization code with PKCE) -- hand-written.
 *
 * A confidential client (a web server) provides {@link secret}; the token
 * requests then authenticate with HTTP Basic. A public client (a CLI or
 * desktop app) provides no secret. {@link sandbox} holds the same calls for
 * Polar's sandbox, which has its own OAuth clients and API host.
 * https://polar.sh/docs/integrate/oauth2/connect
 *
 * @example
 * ```ts
 * import * as Polar from "@distilled.cloud/polar";
 * import * as PolarOAuth from "@distilled.cloud/polar/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* PolarOAuth.login({ clientId, redirectUri, scopes: ["openid", "email"], session });
 * // ...Polar redirects the user to redirectUri...
 * const token = yield* PolarOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* PolarOAuth.saveToken(userId, token);
 * // any later request:
 * Polar.oauth2Userinfo({}).pipe(Effect.provide(PolarOAuth.credentials({ key: userId })));
 * // sign out:
 * yield* PolarOAuth.revoke(userId);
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

/** Polar's sandbox API origin. */
export const SANDBOX_API_BASE_URL = "https://sandbox-api.polar.sh";

/** Where `login` keeps a transaction until `callback` takes it back. */
export class TransactionStore
  extends /*@__PURE__*/ Context.Service<TransactionStore, OAuth.TransactionStoreShape>()(
    "PolarOAuthTransactionStore",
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
    "PolarOAuthTokenStore",
  ) {}

/** The app's client secret. Leave it out for a public client. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "PolarOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Polar client secret is empty" }))
    : Effect.succeed(value);

/** The client secret of the OAuth app in Polar's settings. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `POLAR_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("POLAR_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "POLAR_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const make = (server: { readonly authorizationEndpoint: string; readonly apiBaseUrl: string }) => {
  const oauth = OAuth.make(
    {
      name: "Polar",
      authorizationEndpoint: server.authorizationEndpoint,
      tokenEndpoint: `${server.apiBaseUrl}/v1/oauth2/token`,
      revocationEndpoint: `${server.apiBaseUrl}/v1/oauth2/revoke`,
    },
    { TransactionStore, TokenStore, ClientSecret },
  );

  const credentials = (options: {
    readonly key: string;
    readonly apiBaseUrl?: string;
  }): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
    const token = oauth.token(options.key);
    return Layer.effect(
      Credentials,
      Effect.gen(function* () {
        const apiBaseUrl = yield* checkBaseUrl(
          "Polar apiBaseUrl",
          options.apiBaseUrl ?? server.apiBaseUrl,
        );
        const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
        return token.pipe(
          Effect.map((t) => ({ apiKey: t.accessToken, apiBaseUrl })),
          Effect.provide(context),
        );
      }),
    );
  };

  return {
    login: oauth.login,
    callback: oauth.callback,
    saveToken: oauth.saveToken,
    revoke: oauth.revoke,
    credentials,
  };
};

const production = /*@__PURE__*/ make({
  authorizationEndpoint: "https://polar.sh/oauth2/authorize",
  apiBaseUrl: DEFAULT_API_BASE_URL,
});

/**
 * The calls below for Polar's sandbox (`https://sandbox.polar.sh`), with the
 * same stores and secret services. A sandbox OAuth app has its own client ID
 * and secret, and `sandbox.credentials` defaults to {@link SANDBOX_API_BASE_URL}.
 */
export const sandbox = /*@__PURE__*/ make({
  authorizationEndpoint: "https://sandbox.polar.sh/oauth2/authorize",
  apiBaseUrl: SANDBOX_API_BASE_URL,
});

/**
 * Saves a transaction and returns the Polar authorization URL to send the
 * user to. `extraParams: { sub_type: "organization" }` asks the user to pick
 * one organization for the token.
 */
export const login = production.login;

/** Redeems Polar's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = production.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = production.saveToken;

/**
 * Signs the user saved under `key` out: revokes their tokens at Polar and
 * deletes them from the `TokenStore`.
 */
export const revoke = production.revoke;

/**
 * Polar credentials for the user saved under `key`. Each call reads the
 * token from the `TokenStore`, refreshes it when it expires (with
 * {@link ClientSecret} when one is provided), and saves the new one. Calls
 * on one layer value share the token and one refresh at a time. `apiBaseUrl`
 * defaults to `https://api.polar.sh`; a bad one fails the layer with
 * `ConfigError`.
 */
export const credentials = production.credentials;
