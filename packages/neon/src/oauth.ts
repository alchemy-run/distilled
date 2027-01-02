/**
 * Neon sign-in with OAuth 2.0 (authorization code with PKCE) -- hand-written.
 *
 * Neon's authorization server is `https://oauth2.neon.tech` (OpenID Connect
 * discovery at `/.well-known/openid-configuration`). Neon registers OAuth
 * applications only for its partners. A confidential client (a web server)
 * provides {@link secret}; a public client (a CLI, like `neonctl`) provides
 * none. Ask for the `offline` and `offline_access` scopes to get a refresh
 * token.
 * https://neon.com/docs/guides/oauth-integration
 *
 * @example
 * ```ts
 * import * as NeonOAuth from "@distilled.cloud/neon/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* NeonOAuth.login({ clientId, redirectUri, scopes: ["openid", "offline", "offline_access", "urn:neoncloud:projects:read"], session });
 * // ...Neon redirects the user to redirectUri...
 * const token = yield* NeonOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* NeonOAuth.saveToken(userId, token);
 * // any later request:
 * Neon.listProjects({}).pipe(Effect.provide(NeonOAuth.credentials({ key: userId })));
 * // sign out:
 * yield* NeonOAuth.revoke(userId);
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
    "NeonOAuthTransactionStore",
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
    "NeonOAuthTokenStore",
  ) {}

/** The app's client secret. Leave it out for a public client. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "NeonOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Neon client secret is empty" }))
    : Effect.succeed(value);

/** The client secret Neon gave you for your OAuth application. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `NEON_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("NEON_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "NEON_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "Neon",
    authorizationEndpoint: "https://oauth2.neon.tech/oauth2/auth",
    tokenEndpoint: "https://oauth2.neon.tech/oauth2/token",
    revocationEndpoint: "https://oauth2.neon.tech/oauth2/revoke",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/** Saves a transaction and returns the Neon authorization URL to send the user to. */
export const login = oauth.login;

/** Redeems Neon's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the user saved under `key` out: revokes their tokens at Neon and
 * deletes them from the `TokenStore`.
 */
export const revoke = oauth.revoke;

/**
 * Neon credentials for the user saved under `key`. Each call reads the token
 * from the `TokenStore`, refreshes it when it expires (with
 * {@link ClientSecret} when one is provided), and saves the new one. Calls
 * on one layer value share the token and one refresh at a time.
 */
export const credentials = (options: {
  readonly key: string;
  /** API base URL. Defaults to `https://console.neon.tech/api/v2`. */
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const apiBaseUrl = baseUrlFromConfig(
        "Neon apiBaseUrl",
        options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      );
      if (typeof apiBaseUrl !== "string") return yield* apiBaseUrl;
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ apiKey: t.accessToken, apiBaseUrl })),
        Effect.provide(context),
      );
    }),
  );
};
