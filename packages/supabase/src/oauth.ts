/**
 * Supabase sign-in with OAuth 2.0 (authorization code with PKCE) for the
 * Management API -- hand-written.
 *
 * The endpoints come from the spec's `oauth2` security scheme and Supabase's
 * authorization server metadata
 * (`https://api.supabase.com/.well-known/oauth-authorization-server`).
 * Supabase requires the app's client secret on token requests, so provide
 * {@link secret} or {@link secretFromEnv}.
 * https://supabase.com/docs/guides/integrations/build-a-supabase-oauth-integration
 *
 * @example
 * ```ts
 * import * as SupabaseOAuth from "@distilled.cloud/supabase/OAuth";
 *
 * // `session`: a random value in a cookie of this browser
 * const url = yield* SupabaseOAuth.login({ clientId, redirectUri, scopes: ["projects:read"], session });
 * // ...Supabase redirects the user to redirectUri...
 * const token = yield* SupabaseOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* SupabaseOAuth.saveToken(userId, token);
 * // any later request:
 * Supabase.v1ListAllProjects({}).pipe(Effect.provide(SupabaseOAuth.credentials({ key: userId })));
 * // sign out:
 * yield* SupabaseOAuth.revoke(userId);
 * ```
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import { baseUrlFromConfig } from "@distilled.cloud/core/protocol-http";
import { responseStatusOf } from "@distilled.cloud/core/response-status";
import { lenient } from "@distilled.cloud/core/response-validation";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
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
    "SupabaseOAuthTransactionStore",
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
    "SupabaseOAuthTokenStore",
  ) {}

/** The app's client secret. Supabase requires it on every token request. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "SupabaseOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Supabase client secret is empty" }))
    : Effect.succeed(value);

/** The client secret of your Supabase OAuth app. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `SUPABASE_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("SUPABASE_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "SUPABASE_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "Supabase",
    authorizationEndpoint: "https://api.supabase.com/v1/oauth/authorize",
    tokenEndpoint: "https://api.supabase.com/v1/oauth/token",
    revocationEndpoint: "https://api.supabase.com/v1/oauth/revoke",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/** Saves a transaction and returns the Supabase authorization URL to send the user to. */
export const login = oauth.login;

/** Redeems Supabase's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the user saved under `key` out: revokes the app's authorization and
 * its tokens at Supabase (`v1RevokeToken`, with the refresh token and the
 * client secret), then deletes them from the `TokenStore`.
 */
export const revoke = (
  key: string,
): Effect.Effect<
  void,
  OAuth.TokenRequestFailed | OAuth.StoreError,
  TokenStore | ClientSecret | HttpClient.HttpClient
> =>
  Effect.gen(function* () {
    const store = yield* TokenStore;
    const stored = yield* store.get(key);
    if (Option.isNone(stored)) return;
    const token = stored.value;
    const refreshToken = token.refreshToken;
    if (refreshToken !== undefined) {
      const clientSecret = yield* ClientSecret;
      const client = yield* HttpClient.HttpClient;
      yield* loadModule(() => import("./revoke-operation.ts")).pipe(
        Effect.flatMap(({ v1RevokeToken }) =>
          v1RevokeToken({
            client_id: token.clientId,
            client_secret: clientSecret,
            refresh_token: refreshToken,
          }).pipe(
            Effect.provide(lenient),
            Effect.provideService(
              Credentials,
              Effect.succeed({ accessToken: token.accessToken, apiBaseUrl: DEFAULT_API_BASE_URL }),
            ),
            Effect.provideService(HttpClient.HttpClient, client),
          ),
        ),
        Effect.mapError((cause) => {
          const status = responseStatusOf(cause);
          return new OAuth.TokenRequestFailed({
            message: `Supabase token revoke failed: ${cause.message || cause._tag}`,
            ...(status !== undefined ? { status } : {}),
          });
        }),
      );
    }
    yield* store.delete(key);
  });

/**
 * Supabase credentials for the user saved under `key`. Each call reads the
 * token from the `TokenStore`, refreshes it with {@link ClientSecret} when it
 * expires, and saves the new one. Calls on one layer value share the token
 * and one refresh at a time.
 */
export const credentials = (options: {
  readonly key: string;
  /** API base URL. Defaults to `https://api.supabase.com`. */
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const apiBaseUrl = baseUrlFromConfig(
        "Supabase apiBaseUrl",
        options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      );
      if (typeof apiBaseUrl !== "string") return yield* apiBaseUrl;
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ accessToken: t.accessToken, apiBaseUrl })),
        Effect.provide(context),
      );
    }),
  );
};
