/**
 * Dropbox sign-in with OAuth 2.0 (authorization code with PKCE) and app
 * authentication (client credentials) -- hand-written.
 *
 * The endpoints come from Dropbox's authorization server metadata
 * (`https://www.dropbox.com/.well-known/oauth-authorization-server`). A
 * confidential client (a web server) provides {@link secret}; a public
 * client (a CLI, desktop or mobile app) provides none. `login` asks for a
 * refresh token (`token_access_type=offline`) unless `extraParams` says
 * otherwise.
 * https://docs.dropboxapi.com/dropbox-api/docs/get-started/authorization
 *
 * @example
 * ```ts
 * import * as DropboxOAuth from "@distilled.cloud/dropbox/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* DropboxOAuth.login({ clientId, redirectUri, scopes: ["account_info.read"], session });
 * // ...Dropbox redirects the user to redirectUri...
 * const token = yield* DropboxOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* DropboxOAuth.saveToken(userId, token);
 * // any later request:
 * Users.getCurrentAccount({}).pipe(Effect.provide(DropboxOAuth.credentials({ key: userId })));
 * // sign out:
 * yield* DropboxOAuth.revoke(userId);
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
import {
  type BaseUrls,
  Credentials,
  DEFAULT_API_BASE_URL,
  DEFAULT_CONTENT_BASE_URL,
  DEFAULT_NOTIFY_BASE_URL,
  PublicBaseUrls,
  type ResolvedCredentials,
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
    "DropboxOAuthTransactionStore",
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
    "DropboxOAuthTokenStore",
  ) {}

/** The app secret. Leave it out for a public client (PKCE only). */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "DropboxOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Dropbox app secret is empty" }))
    : Effect.succeed(value);

/** The app secret from the Dropbox App Console. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `DROPBOX_APP_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("DROPBOX_APP_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "DROPBOX_APP_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "Dropbox",
    authorizationEndpoint: "https://www.dropbox.com/oauth2/authorize",
    tokenEndpoint: "https://api.dropboxapi.com/oauth2/token",
    revocationEndpoint: "https://api.dropboxapi.com/2/auth/token/revoke",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/**
 * Saves a transaction and returns the Dropbox authorization URL to send the
 * user to. It asks for a refresh token (`token_access_type: "offline"`);
 * pass `extraParams: { token_access_type: "online" }` for an access token
 * only.
 */
export const login = (
  options: OAuth.LoginOptions,
): Effect.Effect<string, OAuth.LoginError, TransactionStore> =>
  oauth.login({
    ...options,
    extraParams: { token_access_type: "offline", ...options.extraParams },
  });

/** Redeems Dropbox's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

const DEFAULT_HOSTS: Required<BaseUrls> = {
  apiBaseUrl: DEFAULT_API_BASE_URL,
  contentBaseUrl: DEFAULT_CONTENT_BASE_URL,
  notifyBaseUrl: DEFAULT_NOTIFY_BASE_URL,
};

const hostsOf = (urls: BaseUrls): Required<BaseUrls> | ConfigError => {
  const hosts = {
    apiBaseUrl: baseUrlFromConfig(
      "Dropbox apiBaseUrl",
      urls.apiBaseUrl ?? DEFAULT_HOSTS.apiBaseUrl,
    ),
    contentBaseUrl: baseUrlFromConfig(
      "Dropbox contentBaseUrl",
      urls.contentBaseUrl ?? DEFAULT_HOSTS.contentBaseUrl,
    ),
    notifyBaseUrl: baseUrlFromConfig(
      "Dropbox notifyBaseUrl",
      urls.notifyBaseUrl ?? DEFAULT_HOSTS.notifyBaseUrl,
    ),
  };
  for (const url of Object.values(hosts)) {
    if (typeof url !== "string") return url;
  }
  return hosts as Required<BaseUrls>;
};

const layerOf = (
  hosts: Required<BaseUrls>,
  resolve: Effect.Effect<ResolvedCredentials, OAuth.TokenError>,
) =>
  Layer.mergeAll(
    Layer.succeed(Credentials, resolve),
    Layer.succeed(PublicBaseUrls, Effect.succeed(hosts)),
  );

/**
 * Signs the user saved under `key` out: revokes their token at Dropbox
 * (`tokenRevoke`, which also disables its refresh token) and deletes it from
 * the `TokenStore`. A token Dropbox no longer accepts is only deleted.
 */
export const revoke = (
  key: string,
): Effect.Effect<
  void,
  OAuth.TokenRequestFailed | OAuth.StoreError,
  TokenStore | HttpClient.HttpClient
> =>
  Effect.gen(function* () {
    const store = yield* TokenStore;
    if (Option.isNone(yield* store.get(key))) return;
    const current = yield* oauth.token(key).pipe(
      Effect.map(Option.some),
      Effect.catchTag("SignInRequired", () => Effect.succeedNone),
    );
    if (Option.isSome(current)) {
      const client = yield* HttpClient.HttpClient;
      const user = { ...DEFAULT_HOSTS, accessToken: current.value.accessToken };
      yield* loadModule(() => import("./token-operation.ts")).pipe(
        Effect.flatMap(({ tokenRevoke }) =>
          tokenRevoke({}).pipe(
            Effect.provide(lenient),
            Effect.provide(layerOf(DEFAULT_HOSTS, Effect.succeed(user))),
            Effect.provideService(HttpClient.HttpClient, client),
          ),
        ),
        Effect.catch((cause) => {
          const status = responseStatusOf(cause);
          return status === 401
            ? Effect.void
            : Effect.fail(
                new OAuth.TokenRequestFailed({
                  message: `Dropbox token revoke failed: ${cause.message || cause._tag}`,
                  ...(status !== undefined ? { status } : {}),
                }),
              );
        }),
      );
    }
    yield* store.delete(key);
  });

/**
 * Dropbox credentials for the user saved under `key`. Each call reads the
 * token from the `TokenStore`, refreshes it when it expires (with
 * {@link ClientSecret} when one is provided), and saves the new one. Calls
 * on one layer value share the token and one refresh at a time.
 */
export const credentials = (
  options: BaseUrls & { readonly key: string },
): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.unwrap(
    Effect.gen(function* () {
      const hosts = hostsOf(options);
      if (hosts instanceof ConfigError) return yield* hosts;
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      return layerOf(
        hosts,
        token.pipe(
          Effect.map((t) => ({ ...hosts, accessToken: t.accessToken })),
          Effect.provide(context),
        ),
      );
    }),
  );
};

/**
 * Dropbox credentials for the app itself, with no user (app
 * authentication): the layer trades the app key and secret for an app
 * token and keeps it until it expires. Only the operations that list "App"
 * authentication accept it, such as `getSharedLinkMetadata`. An empty key
 * or secret fails the layer with `ConfigError`.
 */
export const appCredentials = (
  options: BaseUrls & {
    /** The app key (OAuth `client_id`). */
    readonly clientId: string;
    readonly clientSecret: Redacted.Redacted<string>;
  },
): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(
    Effect.gen(function* () {
      const hosts = hostsOf(options);
      if (hosts instanceof ConfigError) return yield* hosts;
      if (options.clientId.trim() === "" || Redacted.value(options.clientSecret).trim() === "") {
        return yield* new ConfigError({
          message: "The Dropbox app key and app secret must both be set",
        });
      }
      const token = oauth.clientCredentials({
        clientId: options.clientId.trim(),
        clientSecret: options.clientSecret,
      });
      const context = yield* Effect.context<HttpClient.HttpClient>();
      return layerOf(
        hosts,
        token.pipe(
          Effect.map((t) => ({ ...hosts, accessToken: t.accessToken })),
          Effect.catchTag("InvalidGrant", (e) =>
            Effect.fail(
              new OAuth.TokenRequestFailed({
                message: `Dropbox app token request failed: ${e.message}`,
              }),
            ),
          ),
          Effect.provide(context),
        ),
      );
    }),
  );
