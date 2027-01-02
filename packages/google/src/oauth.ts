/**
 * Google sign-in with OAuth 2.0 (authorization code with PKCE, and device
 * login) -- hand-written.
 *
 * The endpoints come from Google's OpenID configuration
 * (`https://accounts.google.com/.well-known/openid-configuration`). A web
 * server and a device login provide {@link secret}; for a desktop app it is
 * optional. The token requests send it in the form body, as Google's docs
 * do.
 * https://developers.google.com/identity/protocols/oauth2/web-server
 * https://developers.google.com/identity/protocols/oauth2/native-app
 *
 * Google has no client credentials grant: an app that acts as itself uses a
 * service account (`fromServiceAccountKey`).
 *
 * @example
 * ```ts
 * import * as GoogleOAuth from "@distilled.cloud/google/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* GoogleOAuth.login({ clientId, redirectUri, scopes: ["openid", "email"], session });
 * // ...Google redirects the user to redirectUri...
 * const token = yield* GoogleOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* GoogleOAuth.saveToken(userId, token);
 * // any later request:
 * Drive.listFiles({}).pipe(Effect.provide(GoogleOAuth.credentials({ key: userId })));
 * // sign out:
 * yield* GoogleOAuth.revoke(userId);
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
import { OAUTH_TOKEN_URL } from "./credential-providers/oauth.ts";
import { type Config, Credentials, type ProviderOverrides } from "./credentials-service.ts";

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
    "GoogleOAuthTransactionStore",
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
    "GoogleOAuthTokenStore",
  ) {}

/** The OAuth client's secret, from the Google Cloud console. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "GoogleOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Google client secret is empty" }))
    : Effect.succeed(value);

/** The OAuth client's secret from the Google Cloud console. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `GOOGLE_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("GOOGLE_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "GOOGLE_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "Google",
    authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenEndpoint: OAUTH_TOKEN_URL,
    revocationEndpoint: "https://oauth2.googleapis.com/revoke",
    deviceAuthorizationEndpoint: "https://oauth2.googleapis.com/device/code",
    clientAuth: "body",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/**
 * Saves a transaction and returns the Google authorization URL to send the
 * user to. It asks for `access_type: "offline"` and `prompt: "consent"`
 * unless `extraParams` sets them: without both, Google returns no refresh
 * token to a user who consented before, and the token stops working after
 * an hour.
 */
export const login = (
  options: OAuth.LoginOptions,
): Effect.Effect<string, OAuth.LoginError, TransactionStore> =>
  oauth.login({
    ...options,
    extraParams: { access_type: "offline", prompt: "consent", ...options.extraParams },
  });

/** Redeems Google's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the user saved under `key` out: revokes their tokens at Google and
 * deletes them from the `TokenStore`. A token Google already revoked or
 * expired counts as revoked.
 */
export const revoke = (
  key: string,
): Effect.Effect<
  void,
  OAuth.TokenRequestFailed | OAuth.StoreError,
  TokenStore | HttpClient.HttpClient
> =>
  oauth.revoke(key).pipe(
    Effect.catchTag("TokenRequestFailed", (error) =>
      Effect.gen(function* () {
        // Google answers a token it already revoked or expired with 400 `invalid_token`, not 200.
        if (error.code !== "invalid_token") return yield* error;
        const store = yield* TokenStore;
        yield* store.delete(key);
      }),
    ),
  );

/**
 * Starts a sign-in on a device without a browser: show the user `userCode`
 * and `verificationUri`, then call {@link awaitDeviceLogin}. It needs a
 * "TVs and Limited Input devices" OAuth client and its {@link ClientSecret},
 * and Google allows only some scopes here (`openid`, `email`, `profile`,
 * `drive.file`, `drive.appdata`, `youtube`, `youtube.readonly`).
 * https://developers.google.com/identity/protocols/oauth2/limited-input-device
 */
export const deviceLogin = oauth.deviceLogin;

/** Polls Google until the user approves the device login, refuses it, or it expires. */
export const awaitDeviceLogin = oauth.awaitDeviceLogin;

/**
 * Google credentials for the user saved under `key`. Each call reads the
 * token from the `TokenStore`, refreshes it when it expires (with the
 * {@link ClientSecret} in scope when the layer is built), and saves the new
 * one. Calls on one layer value share the token and one refresh at a time.
 * `quotaProject` is sent as `X-Goog-User-Project`: some APIs bill a user's
 * call to it.
 */
export const credentials = (
  options: ProviderOverrides & { readonly key: string },
): Layer.Layer<Credentials, never, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t): Config => ({
          accessToken: t.accessToken,
          project: options.project,
          region: options.region,
          quotaProject: options.quotaProject,
        })),
        Effect.provide(context),
      );
    }),
  );
};
