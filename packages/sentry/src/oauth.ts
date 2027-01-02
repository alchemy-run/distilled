/**
 * Sentry sign-in with OAuth 2.0 -- hand-written.
 *
 * Authorization code with PKCE, and the device authorization grant
 * (https://docs.sentry.io/api/auth/#oauth2). The top-level calls are
 * sentry.io's; {@link instance} returns the same calls for a self-hosted
 * Sentry. A confidential client (a web server) provides {@link secret}; the
 * token requests then send it in the form body. A public client (a CLI)
 * provides no secret. A token reaches only the organization the user picked
 * when they approved the app.
 *
 * @example
 * ```ts
 * import * as SentryOAuth from "@distilled.cloud/sentry/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* SentryOAuth.login({ clientId, redirectUri, scopes: ["org:read", "project:read"], session });
 * // ...Sentry redirects the user to redirectUri...
 * const token = yield* SentryOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* SentryOAuth.saveToken(userId, token);
 * // any later request:
 * Sentry.listOrganizations({}).pipe(Effect.provide(SentryOAuth.credentials({ key: userId })));
 * ```
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import { baseUrlFromConfig, checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { Credentials, DEFAULT_API_BASE_URL } from "./credentials.ts";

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
    "SentryOAuthTransactionStore",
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
    "SentryOAuthTokenStore",
  ) {}

/** The application's client secret. Leave it out for a public application. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "SentryOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Sentry client secret is empty" }))
    : Effect.succeed(value);

/** The application's client secret from Sentry. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `SENTRY_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("SENTRY_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "SENTRY_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const API_PATH = "/api/0";

const make = (root: string, defaultApiBaseUrl: string) => {
  const oauth = OAuth.make(
    {
      name: "Sentry",
      authorizationEndpoint: `${root}/oauth/authorize/`,
      tokenEndpoint: `${root}/oauth/token/`,
      // Sentry lists no RFC 7009 endpoint, so this module exports no `revoke`.
      revocationEndpoint: "",
      deviceAuthorizationEndpoint: `${root}/oauth/device/code/`,
      clientAuth: "body",
    },
    { TransactionStore, TokenStore, ClientSecret },
  );
  return {
    /** Saves a transaction and returns the Sentry authorization URL to send the user to. */
    login: oauth.login,
    /** Redeems Sentry's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
    callback: oauth.callback,
    /** Saves a token under `key` in the `TokenStore`, for `credentials`. */
    saveToken: oauth.saveToken,
    /** Starts a device login: show the user `userCode` and `verificationUri`, then call `awaitDeviceLogin`. */
    deviceLogin: oauth.deviceLogin,
    /** Polls Sentry until the user approves the device login, refuses it, or it expires. */
    awaitDeviceLogin: oauth.awaitDeviceLogin,
    /**
     * Sentry credentials for the user saved under `key`. Each call reads the
     * token from the `TokenStore`, refreshes it when it expires (after 30
     * days), and saves the new one. Calls on one layer value share the token
     * and one refresh at a time.
     */
    credentials: (options: {
      readonly key: string;
      /** API base URL, e.g. a regional host. Defaults to the URL the instance was made with. */
      readonly apiBaseUrl?: string;
    }): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
      const token = oauth.token(options.key);
      return Layer.effect(
        Credentials,
        Effect.gen(function* () {
          const apiBaseUrl = yield* checkBaseUrl(
            "Sentry apiBaseUrl",
            options.apiBaseUrl ?? defaultApiBaseUrl,
          );
          const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
          return token.pipe(
            Effect.map((t) => ({ apiKey: t.accessToken, apiBaseUrl })),
            Effect.provide(context),
          );
        }),
      );
    },
  };
};

/** The OAuth calls for one Sentry instance. */
export type Instance = ReturnType<typeof make>;

/**
 * The OAuth calls for the self-hosted Sentry at `baseUrl`: its root URL
 * (`https://sentry.example.com`) or its API root (`.../api/0`). The OAuth
 * endpoints are on the root; `credentials` calls `baseUrl`. A value that is
 * not an http(s) URL fails with `ConfigError`. The services are shared by
 * every instance.
 */
export const instance = (baseUrl: string): Effect.Effect<Instance, ConfigError> => {
  const checked = baseUrlFromConfig("Sentry baseUrl", baseUrl);
  if (typeof checked !== "string") return Effect.fail(checked);
  const root = checked.endsWith(API_PATH) ? checked.slice(0, -API_PATH.length) : checked;
  return Effect.succeed(make(root, checked));
};

const sentryIo = /*@__PURE__*/ make(DEFAULT_API_BASE_URL, DEFAULT_API_BASE_URL);

/** Saves a transaction and returns the sentry.io authorization URL to send the user to. */
export const login = sentryIo.login;

/** Redeems sentry.io's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = sentryIo.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = sentryIo.saveToken;

/** Starts a device login on sentry.io: show the user `userCode` and `verificationUri`, then call {@link awaitDeviceLogin}. */
export const deviceLogin = sentryIo.deviceLogin;

/** Polls sentry.io until the user approves the device login, refuses it, or it expires. */
export const awaitDeviceLogin = sentryIo.awaitDeviceLogin;

/**
 * sentry.io credentials for the user saved under `key`. Each call reads the
 * token from the `TokenStore`, refreshes it when it expires (after 30 days),
 * and saves the new one. Calls on one layer value share the token and one
 * refresh at a time.
 */
export const credentials = sentryIo.credentials;
