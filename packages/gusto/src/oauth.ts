/**
 * Gusto sign-in with OAuth 2.0 (authorization code) -- hand-written.
 *
 * A company admin approves the app for one company; the access token then
 * acts on that company and expires after 2 hours. Gusto's token and revoke
 * requests take `client_id` and `client_secret` in the form body, and every
 * one needs the secret, so only a server (a confidential client) can sign
 * users in. Development runs against `api.gusto-demo.com`; production
 * credentials work only on `api.gusto.com`, so the calls come from
 * {@link environment}.
 * https://docs.gusto.com/app-integrations/docs/oauth2
 *
 * @example
 * ```ts
 * import * as GustoOAuth from "@distilled.cloud/gusto/OAuth";
 *
 * const gusto = GustoOAuth.environment("demo");
 * // `session`: a random value in a cookie of this browser
 * const url = yield* gusto.login({ clientId, redirectUri, scopes: [], session });
 * // ...Gusto redirects the admin to redirectUri...
 * const token = yield* gusto.callback(request.url, { session: request.cookies.oauth });
 * yield* gusto.saveToken(companyUuid, token);
 * // any later request:
 * Gusto.getCompanies({ company_id: companyUuid }).pipe(
 *   Effect.provide(gusto.credentials({ key: companyUuid })),
 * );
 * // disconnect:
 * yield* gusto.revoke(companyUuid);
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
  ApiEndpoint,
  Credentials,
  DEFAULT_API_BASE_URL,
  DEFAULT_API_VERSION,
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
    "GustoOAuthTransactionStore",
  )
{
  /** In memory: for an app where one process runs both `login` and `callback`. */
  static readonly memory: Layer.Layer<TransactionStore> = /*@__PURE__*/ Layer.sync(
    TransactionStore,
    OAuth.memoryTransactionStore,
  );
}

/** Where companies' tokens live between requests, keyed by your own key (e.g. the company UUID). */
export class TokenStore
  extends /*@__PURE__*/ Context.Service<TokenStore, OAuth.TokenStoreShape>()(
    "GustoOAuthTokenStore",
  ) {}

/** The app's client secret. Gusto refuses every token request without it. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "GustoOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Gusto client secret is empty" }))
    : Effect.succeed(value);

/** The client secret from the Gusto Developer Portal. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `GUSTO_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("GUSTO_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "GUSTO_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

/** `production` is `https://api.gusto.com`; `demo` is `https://api.gusto-demo.com`. */
export type Environment = "production" | "demo";

const hosts: Record<Environment, string> = {
  production: DEFAULT_API_BASE_URL,
  demo: "https://api.gusto-demo.com",
};

/**
 * The OAuth calls for one Gusto environment. The services are shared, so
 * keep the tokens of each environment under their own keys.
 */
export const environment = (env: Environment) => {
  const host = hosts[env];
  const oauth = OAuth.make(
    {
      name: "Gusto",
      authorizationEndpoint: `${host}/oauth/authorize`,
      tokenEndpoint: `${host}/oauth/token`,
      revocationEndpoint: `${host}/oauth/revoke`,
      clientAuth: "body",
    },
    { TransactionStore, TokenStore, ClientSecret },
  );

  /**
   * Gusto credentials for the company saved under `key`. Each call reads the
   * token from the `TokenStore`, refreshes it with the {@link ClientSecret}
   * the layer got when it expires, and saves the new one. Calls on one layer
   * value share the token and one refresh at a time.
   */
  const credentials = (options: {
    readonly key: string;
    /** `X-Gusto-API-Version`. Defaults to {@link DEFAULT_API_VERSION}. */
    readonly apiVersion?: string;
  }): Layer.Layer<Credentials, never, TokenStore | ClientSecret | HttpClient.HttpClient> => {
    const token = oauth.token(options.key);
    const apiVersion = options.apiVersion ?? DEFAULT_API_VERSION;
    return Layer.mergeAll(
      Layer.effect(
        Credentials,
        Effect.map(Effect.context<TokenStore | ClientSecret | HttpClient.HttpClient>(), (context) =>
          token.pipe(
            Effect.map((t) => ({ apiKey: t.accessToken, apiBaseUrl: host, apiVersion })),
            Effect.provide(context),
          ),
        ),
      ),
      Layer.succeed(ApiEndpoint, Effect.succeed({ apiBaseUrl: host, apiVersion })),
    );
  };

  return {
    /** Saves a transaction and returns the Gusto authorization URL to send the admin to. */
    login: oauth.login,
    /** Redeems Gusto's redirect (`?code=...&state=...`) for the company's token. Pass the `session` that `login` got. */
    callback: oauth.callback,
    /** Saves a token under `key` in the `TokenStore`, for `credentials`. */
    saveToken: oauth.saveToken,
    /** Disconnects the company saved under `key`: revokes its tokens at Gusto and deletes them from the `TokenStore`. */
    revoke: oauth.revoke,
    credentials,
  };
};
