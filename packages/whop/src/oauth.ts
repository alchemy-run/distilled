/**
 * Sign in with Whop (OAuth 2.0 authorization code with PKCE) -- hand-written.
 *
 * A confidential client (a web server) provides {@link secret}; the token
 * requests then authenticate with HTTP Basic. A public client (a CLI or
 * desktop app) provides no secret.
 * https://docs.whop.com/developer/guides/oauth
 *
 * @example
 * ```ts
 * import { getCurrentUser } from "@distilled.cloud/whop/users";
 * import * as WhopOAuth from "@distilled.cloud/whop/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* WhopOAuth.login({ clientId, redirectUri, scopes: ["openid", "profile"], session });
 * // ...Whop redirects the user to redirectUri...
 * const token = yield* WhopOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* WhopOAuth.saveToken(userId, token);
 * // any later request:
 * getCurrentUser({}).pipe(Effect.provide(WhopOAuth.credentials({ key: userId })));
 * // sign out:
 * yield* WhopOAuth.revoke(userId);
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
import { API_VERSION_DATE, ApiEndpoint, Credentials, DEFAULT_API_BASE_URL } from "./credentials.ts";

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
    "WhopOAuthTransactionStore",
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
    "WhopOAuthTokenStore",
  ) {}

/** The app's client secret. Leave it out for a public client. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "WhopOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Whop client secret is empty" }))
    : Effect.succeed(value);

/** The client secret from the app's page in the Whop dashboard. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `WHOP_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("WHOP_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "WHOP_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "Whop",
    authorizationEndpoint: "https://api.whop.com/oauth/authorize",
    tokenEndpoint: "https://api.whop.com/oauth/token",
    revocationEndpoint: "https://api.whop.com/oauth/revoke",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/** Saves a transaction and returns the Whop authorization URL to send the user to. */
export const login = oauth.login;

/** Redeems Whop's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the user saved under `key` out: revokes their tokens at Whop and
 * deletes them from the `TokenStore`.
 */
export const revoke = oauth.revoke;

/**
 * Whop credentials for the user saved under `key`. Each call reads the token
 * from the `TokenStore`, refreshes it when it expires (with
 * {@link ClientSecret} when one is provided), and saves the new one. Calls
 * on one layer value share the token and one refresh at a time. A bad
 * `apiBaseUrl` fails the layer with `ConfigError`.
 */
export const credentials = (options: {
  readonly key: string;
  /** Defaults to `https://api.whop.com/api/v1`. */
  readonly apiBaseUrl?: string;
  /** Defaults to {@link API_VERSION_DATE}. */
  readonly apiVersionDate?: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  const apiVersionDate = options.apiVersionDate ?? API_VERSION_DATE;
  return Layer.unwrap(
    Effect.gen(function* () {
      const apiBaseUrl = yield* checkBaseUrl(
        "Whop apiBaseUrl",
        options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      );
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      return Layer.mergeAll(
        Layer.succeed(
          Credentials,
          token.pipe(
            Effect.map((t) => ({ apiKey: t.accessToken, apiBaseUrl, apiVersionDate })),
            Effect.provide(context),
          ),
        ),
        Layer.succeed(ApiEndpoint, Effect.succeed({ apiBaseUrl, apiVersionDate })),
      );
    }),
  );
};
