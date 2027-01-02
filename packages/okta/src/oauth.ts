/**
 * Okta sign-in with OAuth 2.0 (authorization code with PKCE, and device
 * login) -- hand-written.
 *
 * Every org has its own domain, so {@link org} takes the org URL and returns
 * the calls for it. They use the org authorization server
 * (`https://{org}/oauth2/v1/...`): only it mints tokens with Okta API scopes
 * such as `okta.users.read`. A web app (confidential client) provides
 * {@link secret}; the token requests then use HTTP Basic. A native app (a CLI
 * or desktop app, public client) provides no secret, and is the only app
 * type that can use the device login.
 * https://developer.okta.com/docs/guides/implement-oauth-for-okta/main/
 *
 * @example
 * ```ts
 * import * as Okta from "@distilled.cloud/okta";
 * import * as OktaOAuth from "@distilled.cloud/okta/OAuth";
 *
 * const org = OktaOAuth.org("https://dev-123456.okta.com");
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* org.login({ clientId, redirectUri, scopes: ["okta.users.read.self", "offline_access"], session });
 * // ...Okta redirects the user to redirectUri...
 * const token = yield* org.callback(request.url, { session: request.cookies.oauth });
 * yield* OktaOAuth.saveToken(userId, token);
 * // any later request:
 * Okta.getUser({ id: "me" }).pipe(Effect.provide(org.credentials({ key: userId })));
 * // sign out:
 * yield* org.revoke(userId);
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
import { ApiBaseUrl, Credentials } from "./credentials.ts";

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
    "OktaOAuthTransactionStore",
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
    "OktaOAuthTokenStore",
  ) {}

/** The app's client secret. Leave it out for a public client (a native app). */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "OktaOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Okta client secret is empty" }))
    : Effect.succeed(value);

/** The client secret of an Okta web app. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `OKTA_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("OKTA_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "OKTA_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

/** Saves a token under `key` in the `TokenStore`, for `credentials`. The store is shared by every org. */
export const saveToken = (
  key: string,
  token: OAuth.Token,
): Effect.Effect<void, OAuth.StoreError, TokenStore> =>
  Effect.flatMap(TokenStore, (store) => store.set(key, token));

/**
 * The OAuth calls for one Okta org, e.g. `https://dev-123456.okta.com` or a
 * custom domain. An org URL that is not an HTTPS origin fails every call,
 * and the `credentials` layer, with `ConfigError`.
 */
export const org = (orgUrl: string) => {
  const origin = originFromConfig("Okta org URL", orgUrl);
  const issuer = typeof origin === "string" ? origin : orgUrl;
  const oauth = OAuth.make(
    {
      name: "Okta",
      authorizationEndpoint: `${issuer}/oauth2/v1/authorize`,
      tokenEndpoint: `${issuer}/oauth2/v1/token`,
      revocationEndpoint: `${issuer}/oauth2/v1/revoke`,
      deviceAuthorizationEndpoint: `${issuer}/oauth2/v1/device/authorize`,
    },
    { TransactionStore, TokenStore, ClientSecret },
  );
  const checked = <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E | ConfigError, R> =>
    typeof origin === "string" ? effect : Effect.fail(origin);

  return {
    /** Saves a transaction and returns the Okta authorization URL to send the user to. Ask for `offline_access` to get a refresh token. */
    login: (options: OAuth.LoginOptions) => checked(oauth.login(options)),

    /** Redeems Okta's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
    callback: (url: string, options?: OAuth.CallbackOptions) =>
      checked(oauth.callback(url, options)),

    /** Signs the user saved under `key` out: revokes their tokens at Okta and deletes them from the `TokenStore`. */
    revoke: (key: string) => checked(oauth.revoke(key)),

    /** Starts a sign-in on a device without a browser (a native app). Show the user `userCode` and `verificationUri`. */
    deviceLogin: (options: { readonly clientId: string; readonly scopes: ReadonlyArray<string> }) =>
      checked(oauth.deviceLogin(options)),

    /** Polls Okta until the user approves the device login, refuses it, or it expires. */
    awaitDeviceLogin: (device: OAuth.DeviceLogin) => checked(oauth.awaitDeviceLogin(device)),

    /**
     * Okta credentials for the user saved under `key`, sent as
     * `Authorization: Bearer`. Each call reads the token from the
     * `TokenStore`, refreshes it when it expires (with {@link ClientSecret}
     * when one is provided), and saves the new one. Calls on one layer value
     * share the token and one refresh at a time.
     */
    credentials: (options: {
      readonly key: string;
    }): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
      const token = oauth.token(options.key);
      return Layer.unwrap(
        Effect.gen(function* () {
          if (typeof origin !== "string") return yield* origin;
          const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
          return Layer.mergeAll(
            Layer.succeed(
              Credentials,
              token.pipe(
                Effect.map((t) => ({
                  apiToken: t.accessToken,
                  apiBaseUrl: origin,
                  authScheme: "Bearer" as const,
                })),
                Effect.provide(context),
              ),
            ),
            Layer.succeed(ApiBaseUrl, Effect.succeed(origin)),
          );
        }),
      );
    },
  };
};
