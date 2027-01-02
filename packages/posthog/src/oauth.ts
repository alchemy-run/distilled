/**
 * Sign in with PostHog (OAuth 2.0 authorization code with PKCE, and device
 * login) -- hand-written.
 *
 * Each PostHog Cloud region (and each self-hosted instance) is its own
 * authorization server, and its tokens work only on that host. The calls
 * below use US Cloud; {@link forHost} returns the same calls for another
 * host, with the same stores and secret services.
 *
 * A confidential client (a web server) provides {@link secret}; the token
 * requests then send it in the form body, as PostHog requires. A public
 * client (a CLI, a desktop app, or a client ID metadata document) provides
 * no secret.
 * https://posthog.com/docs/api/oauth
 *
 * @example
 * ```ts
 * import { getUser } from "@distilled.cloud/posthog/users";
 * import * as PosthogOAuth from "@distilled.cloud/posthog/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* PosthogOAuth.login({ clientId, redirectUri, scopes: ["openid", "user:read"], session });
 * // ...PostHog redirects the user to redirectUri...
 * const token = yield* PosthogOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* PosthogOAuth.saveToken(userId, token);
 * // any later request:
 * getUser({ uuid: "@me" }).pipe(Effect.provide(PosthogOAuth.credentials({ key: userId })));
 * // sign out:
 * yield* PosthogOAuth.revoke(userId);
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
import { ApiBaseUrl, Credentials, DEFAULT_API_BASE_URL } from "./credentials.ts";

export {
  AccessDenied,
  AuthorizationFailed,
  DeviceCodeExpired,
  InvalidGrant,
  SignInRequired,
  StoreError,
  TokenRequestFailed,
  UnknownState,
} from "@distilled.cloud/core/oauth";
export type {
  AwaitDeviceLoginError,
  CallbackError,
  CallbackOptions,
  DeviceLogin,
  DeviceLoginError,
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
    "PosthogOAuthTransactionStore",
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
    "PosthogOAuthTokenStore",
  ) {}

/** The app's client secret. Leave it out for a public client. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "PosthogOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The PostHog client secret is empty" }))
    : Effect.succeed(value);

/** The client secret of a registered PostHog OAuth app. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `POSTHOG_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("POSTHOG_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "POSTHOG_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

/**
 * The OAuth calls of one PostHog host: `https://eu.posthog.com` for EU Cloud,
 * or a self-hosted instance's URL. `credentials` sends the operations to the
 * same host unless it gets another `apiBaseUrl`.
 */
export const forHost = (host: string) => {
  const origin = host.replace(/\/+$/, "");
  const oauth = OAuth.make(
    {
      name: "PostHog",
      authorizationEndpoint: `${origin}/oauth/authorize/`,
      tokenEndpoint: `${origin}/oauth/token/`,
      revocationEndpoint: `${origin}/oauth/revoke/`,
      deviceAuthorizationEndpoint: `${origin}/oauth/device-authorization/`,
      clientAuth: "body",
    },
    { TransactionStore, TokenStore, ClientSecret },
  );

  const credentials = (options: {
    readonly key: string;
    readonly apiBaseUrl?: string;
  }): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
    const token = oauth.token(options.key);
    return Layer.unwrap(
      Effect.gen(function* () {
        const apiBaseUrl = yield* checkBaseUrl("Posthog apiBaseUrl", options.apiBaseUrl ?? origin);
        const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
        return Layer.mergeAll(
          Layer.succeed(
            Credentials,
            token.pipe(
              Effect.map((t) => ({ apiKey: t.accessToken, apiBaseUrl })),
              Effect.provide(context),
            ),
          ),
          Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
        );
      }),
    );
  };

  return {
    login: oauth.login,
    callback: oauth.callback,
    saveToken: oauth.saveToken,
    revoke: oauth.revoke,
    deviceLogin: oauth.deviceLogin,
    awaitDeviceLogin: oauth.awaitDeviceLogin,
    credentials,
  };
};

const us = /*@__PURE__*/ forHost(DEFAULT_API_BASE_URL);

/** Saves a transaction and returns the PostHog authorization URL to send the user to. */
export const login = us.login;

/** Redeems PostHog's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = us.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = us.saveToken;

/**
 * Signs the user saved under `key` out: revokes their tokens at PostHog and
 * deletes them from the `TokenStore`.
 */
export const revoke = us.revoke;

/**
 * Starts a sign-in on a device without a browser. Show the user `userCode`
 * and `verificationUri`, then call {@link awaitDeviceLogin}.
 */
export const deviceLogin = us.deviceLogin;

/** Polls until the user approves the device login, refuses it, or it expires. */
export const awaitDeviceLogin = us.awaitDeviceLogin;

/**
 * PostHog credentials for the user saved under `key`. Each call reads the
 * token from the `TokenStore`, refreshes it when it expires (with
 * {@link ClientSecret} when one is provided), and saves the new one. Calls
 * on one layer value share the token and one refresh at a time. `apiBaseUrl`
 * defaults to `https://us.posthog.com`; a bad one fails the layer with
 * `ConfigError`.
 */
export const credentials = us.credentials;
