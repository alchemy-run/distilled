/**
 * Sign in with Hugging Face (OAuth 2.0 authorization code with PKCE, and
 * device login) -- hand-written.
 *
 * A confidential client (a web server) provides {@link secret}; the token
 * requests then authenticate with HTTP Basic. A public client (a CLI or
 * desktop app, or an app created without a secret) provides no secret.
 * https://huggingface.co/docs/hub/oauth
 *
 * @example
 * ```ts
 * import { getUserInfo } from "@distilled.cloud/huggingface/auth";
 * import * as HuggingFaceOAuth from "@distilled.cloud/huggingface/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* HuggingFaceOAuth.login({ clientId, redirectUri, scopes: ["openid", "profile"], session });
 * // ...Hugging Face redirects the user to redirectUri...
 * const token = yield* HuggingFaceOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* HuggingFaceOAuth.saveToken(userId, token);
 * // any later request:
 * getUserInfo({}).pipe(Effect.provide(HuggingFaceOAuth.credentials({ key: userId })));
 * // sign out:
 * yield* HuggingFaceOAuth.revoke(userId);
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
    "HuggingFaceOAuthTransactionStore",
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
    "HuggingFaceOAuthTokenStore",
  ) {}

/** The app's client secret. Leave it out for a public client. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "HuggingFaceOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Hugging Face client secret is empty" }))
    : Effect.succeed(value);

/** The client secret from the app's settings page. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `HF_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("HF_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "HF_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "Hugging Face",
    authorizationEndpoint: "https://huggingface.co/oauth/authorize",
    tokenEndpoint: "https://huggingface.co/oauth/token",
    revocationEndpoint: "https://huggingface.co/oauth/revoke",
    deviceAuthorizationEndpoint: "https://huggingface.co/oauth/device",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/** Saves a transaction and returns the Hugging Face authorization URL to send the user to. */
export const login = oauth.login;

/** Redeems Hugging Face's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the user saved under `key` out: revokes their tokens at Hugging Face
 * and deletes them from the `TokenStore`.
 */
export const revoke = oauth.revoke;

/**
 * Starts a sign-in on a device without a browser. Show the user `userCode`
 * and `verificationUri`, then call {@link awaitDeviceLogin}.
 */
export const deviceLogin = oauth.deviceLogin;

/** Polls until the user approves the device login, refuses it, or it expires. */
export const awaitDeviceLogin = oauth.awaitDeviceLogin;

/**
 * Hugging Face credentials for the user saved under `key`. Each call reads
 * the token from the `TokenStore`, refreshes it when it expires (with
 * {@link ClientSecret} when one is provided), and saves the new one. Calls
 * on one layer value share the token and one refresh at a time. A bad
 * `apiBaseUrl` fails the layer with `ConfigError`.
 */
export const credentials = (options: {
  readonly key: string;
  /** API root. Defaults to `https://huggingface.co`. */
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.unwrap(
    Effect.gen(function* () {
      const apiBaseUrl = yield* checkBaseUrl(
        "HuggingFace apiBaseUrl",
        options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      );
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      return Layer.mergeAll(
        Layer.succeed(
          Credentials,
          token.pipe(
            Effect.map((t) => ({ token: t.accessToken, apiBaseUrl })),
            Effect.provide(context),
          ),
        ),
        Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
      );
    }),
  );
};
