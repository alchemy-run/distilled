/**
 * GitLab sign-in with OAuth 2.0 -- hand-written.
 *
 * Authorization code with PKCE, and the device authorization grant
 * (https://docs.gitlab.com/api/oauth2/). Every GitLab instance is its own
 * authorization server, so {@link instance} returns the calls for one
 * instance; the top-level calls are GitLab.com's. A confidential client (a
 * web server) provides {@link secret}; the token requests then send it in
 * the form body. A public client (a CLI) provides no secret.
 *
 * @example
 * ```ts
 * import * as GitLabOAuth from "@distilled.cloud/gitlab/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* GitLabOAuth.login({ clientId, redirectUri, scopes: ["read_user", "api"], session });
 * // ...GitLab redirects the user to redirectUri...
 * const token = yield* GitLabOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* GitLabOAuth.saveToken(userId, token);
 * // any later request:
 * Users.getUser2({}).pipe(Effect.provide(GitLabOAuth.credentials({ key: userId })));
 * // a self-managed instance:
 * const gitlab = yield* GitLabOAuth.instance("https://gitlab.example.com");
 * ```
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { check, Credentials, DEFAULT_BASE_URL } from "./credentials.ts";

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
    "GitLabOAuthTransactionStore",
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
    "GitLabOAuthTokenStore",
  ) {}

/** The application's secret. Leave it out for a public (non-confidential) application. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "GitLabOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The GitLab client secret is empty" }))
    : Effect.succeed(value);

/** The application's secret from GitLab. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `GITLAB_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("GITLAB_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "GITLAB_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const make = (origin: string) => {
  const oauth = OAuth.make(
    {
      name: "GitLab",
      authorizationEndpoint: `${origin}/oauth/authorize`,
      tokenEndpoint: `${origin}/oauth/token`,
      revocationEndpoint: `${origin}/oauth/revoke`,
      deviceAuthorizationEndpoint: `${origin}/oauth/authorize_device`,
      clientAuth: "body",
    },
    { TransactionStore, TokenStore, ClientSecret },
  );
  return {
    /** Saves a transaction and returns the GitLab authorization URL to send the user to. */
    login: oauth.login,
    /** Redeems GitLab's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
    callback: oauth.callback,
    /** Saves a token under `key` in the `TokenStore`, for `credentials`. */
    saveToken: oauth.saveToken,
    /** Signs the user saved under `key` out: revokes their tokens at GitLab and deletes them from the `TokenStore`. */
    revoke: oauth.revoke,
    /** Starts a device login: show the user `userCode` and `verificationUri`, then call `awaitDeviceLogin`. */
    deviceLogin: oauth.deviceLogin,
    /** Polls GitLab until the user approves the device login, refuses it, or it expires. */
    awaitDeviceLogin: oauth.awaitDeviceLogin,
    /**
     * GitLab credentials for the user saved under `key`, on this instance.
     * Each call reads the token from the `TokenStore`, refreshes it when it
     * expires (after 2 hours), and saves the new one. Calls on one layer value
     * share the token and one refresh at a time.
     */
    credentials: (options: {
      readonly key: string;
    }): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
      const token = oauth.token(options.key);
      return Layer.effect(
        Credentials,
        Effect.gen(function* () {
          const checked = yield* check({ baseUrl: origin });
          const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
          return token.pipe(
            Effect.map((t) => ({ ...checked, token: t.accessToken })),
            Effect.provide(context),
          );
        }),
      );
    },
  };
};

/** The OAuth calls for one GitLab instance. */
export type Instance = ReturnType<typeof make>;

/**
 * The OAuth calls for the GitLab instance at `baseUrl`: an origin
 * (`https://gitlab.example.com`) or a host. A value that is not one fails
 * with `ConfigError`. The services are shared by every instance.
 */
export const instance = (baseUrl: string): Effect.Effect<Instance, ConfigError> => {
  const origin = originFromConfig("GitLab base URL", baseUrl);
  return typeof origin === "string" ? Effect.succeed(make(origin)) : Effect.fail(origin);
};

const gitlabCom = /*@__PURE__*/ make(DEFAULT_BASE_URL);

/** Saves a transaction and returns the GitLab.com authorization URL to send the user to. */
export const login = gitlabCom.login;

/** Redeems GitLab.com's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = gitlabCom.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = gitlabCom.saveToken;

/** Signs the user saved under `key` out: revokes their tokens at GitLab.com and deletes them from the `TokenStore`. */
export const revoke = gitlabCom.revoke;

/** Starts a device login on GitLab.com: show the user `userCode` and `verificationUri`, then call {@link awaitDeviceLogin}. */
export const deviceLogin = gitlabCom.deviceLogin;

/** Polls GitLab.com until the user approves the device login, refuses it, or it expires. */
export const awaitDeviceLogin = gitlabCom.awaitDeviceLogin;

/**
 * GitLab.com credentials for the user saved under `key`. Each call reads the
 * token from the `TokenStore`, refreshes it when it expires (after 2 hours),
 * and saves the new one. Calls on one layer value share the token and one
 * refresh at a time.
 */
export const credentials = gitlabCom.credentials;
