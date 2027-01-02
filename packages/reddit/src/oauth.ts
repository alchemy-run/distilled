/**
 * Reddit Ads sign-in with OAuth 2.0 (authorization code) -- hand-written.
 *
 * A Reddit Ads developer application has an app ID and a secret, so the
 * app is a confidential client: provide {@link secret} (or
 * {@link secretFromEnv}), and the token requests authenticate with HTTP
 * Basic, as Reddit requires. `login` asks for `duration=permanent`, so the
 * token comes with a refresh token. Pass a descriptive `userAgent`
 * (`platform:app-id:v1.0.0 (by /u/username)`): the token requests and the
 * API calls send it, and Reddit limits generic user agents.
 * https://ads-api.reddit.com/docs/v3/guides/quick-start/authenticate
 *
 * @example
 * ```ts
 * import * as RedditOAuth from "@distilled.cloud/reddit/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* RedditOAuth.login({ clientId, redirectUri, scopes: ["adsread"], session });
 * // ...Reddit redirects the user to redirectUri...
 * const token = yield* RedditOAuth.callback(request.url, { session: request.cookies.oauth, userAgent });
 * yield* RedditOAuth.saveToken(userId, token);
 * // any later request:
 * Ads.getMe({}).pipe(Effect.provide(RedditOAuth.credentials({ key: userId, userAgent })));
 * // sign out:
 * yield* RedditOAuth.revoke(userId, { userAgent });
 * ```
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import { baseUrlFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { check, Credentials, DEFAULT_API_BASE_URL } from "./credentials.ts";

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
    "RedditOAuthTransactionStore",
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
    "RedditOAuthTokenStore",
  ) {}

/** The developer application's secret. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "RedditOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Reddit client secret is empty" }))
    : Effect.succeed(value);

/** The secret of the developer application in Reddit Ads Manager. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `REDDIT_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("REDDIT_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "REDDIT_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "Reddit",
    authorizationEndpoint: "https://www.reddit.com/api/v1/authorize",
    tokenEndpoint: "https://www.reddit.com/api/v1/access_token",
    revocationEndpoint: "https://www.reddit.com/api/v1/revoke_token",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

const withUserAgent = <A, E, R>(
  effect: Effect.Effect<A, E, R>,
  userAgent: string | undefined,
): Effect.Effect<A, E, R | HttpClient.HttpClient> => {
  const value = userAgent?.trim();
  return value
    ? Effect.updateService(
        effect,
        HttpClient.HttpClient,
        HttpClient.mapRequest(HttpClientRequest.setHeader("user-agent", value)),
      )
    : effect;
};

/**
 * Saves a transaction and returns the Reddit authorization URL to send the
 * user to. Reddit Ads scopes: `adsread`, `adsconversions`, `adsedit` and
 * `adsdatadeletion`.
 */
export const login = (options: OAuth.LoginOptions) =>
  oauth.login({
    ...options,
    // Without `duration=permanent` Reddit issues no refresh token.
    extraParams: { duration: "permanent", ...options.extraParams },
  });

/**
 * Redeems Reddit's redirect (`?code=...&state=...`) for the user's token.
 * Pass the `session` that `login` got, and your app's `userAgent`.
 */
export const callback = (
  url: string,
  options?: OAuth.CallbackOptions & { readonly userAgent?: string },
) => withUserAgent(oauth.callback(url, options), options?.userAgent);

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the user saved under `key` out: revokes their tokens at Reddit and
 * deletes them from the `TokenStore`.
 */
export const revoke = (key: string, options?: { readonly userAgent?: string }) =>
  withUserAgent(oauth.revoke(key), options?.userAgent);

/**
 * Reddit Ads credentials for the user saved under `key`. Each call reads
 * the token from the `TokenStore`, refreshes it when it expires, and saves
 * the new one. Calls on one layer value share the token and one refresh at
 * a time. A malformed `apiBaseUrl` fails the layer with `ConfigError`.
 */
export const credentials = (options: {
  readonly key: string;
  /** Sent as `User-Agent` on the refresh and on every API call. */
  readonly userAgent?: string;
  /** Defaults to `https://ads-api.reddit.com/api/v3`. */
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = withUserAgent(oauth.token(options.key), options.userAgent);
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const apiBaseUrl = baseUrlFromConfig(
        "Reddit Ads API base URL",
        options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      );
      if (typeof apiBaseUrl !== "string") return yield* apiBaseUrl;
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      return token.pipe(
        Effect.flatMap((t) =>
          check({
            accessToken: t.accessToken,
            apiBaseUrl,
            ...(options.userAgent !== undefined ? { userAgent: options.userAgent } : {}),
          }).pipe(
            Effect.mapError(
              (e) =>
                new OAuth.TokenRequestFailed({ message: `Reddit token unusable: ${e.message}` }),
            ),
          ),
        ),
        Effect.provide(context),
      );
    }),
  );
};
