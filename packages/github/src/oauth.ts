/**
 * GitHub OAuth -- hand-written.
 *
 * Sign-in with the core OAuth flow: {@link login}, {@link callback},
 * {@link saveToken} and {@link credentials} run the web application flow with
 * PKCE, and {@link deviceLogin} / {@link awaitDeviceLogin} run the device flow
 * (https://docs.github.com/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps).
 * The web flow needs {@link secret}, which the token requests send in the
 * form body. The device flow needs no secret, so a CLI uses it.
 *
 * {@link exchangeWebFlowCode} and {@link refreshUserAccessToken} are the
 * single token requests, for an app that runs the flow itself. GitHub
 * answers a refused exchange with HTTP 200 and an `error` field
 * (`{ "error": "bad_verification_code", "error_description": "..." }`). Each
 * documented `error` fails with its own tagged error; any other fails with
 * `GithubOAuthError`.
 *
 * @example
 * ```ts
 * import * as GithubOAuth from "@distilled.cloud/github/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* GithubOAuth.login({ clientId, redirectUri, scopes: ["read:user"], session });
 * // ...GitHub redirects the user to redirectUri...
 * const token = yield* GithubOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* GithubOAuth.saveToken(userId, token);
 * // any later request:
 * Users.getAuthenticated({}).pipe(Effect.provide(GithubOAuth.credentials({ key: userId })));
 * ```
 */

import * as Category from "@distilled.cloud/core/category";
import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { Credentials, DEFAULT_API_BASE_URL, DEFAULT_USER_AGENT } from "./credentials.ts";
import { GithubParseError } from "./errors.ts";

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

/** github.com's web host. GHES uses `https://HOSTNAME`. */
export const DEFAULT_WEB_BASE_URL = "https://github.com";

const errorFields = {
  message: Schema.String,
  /** GitHub's page about the error. */
  error_uri: /*@__PURE__*/ Schema.optional(Schema.String),
};

/** The `code` is wrong, already used, or expired (codes last ten minutes). */
export class BadVerificationCode
  extends /*@__PURE__*/ Schema.TaggedError<BadVerificationCode>()(
    "BadVerificationCode",
    errorFields,
  ).pipe(Category.withBadRequestError) {}

/** The `client_id` or `client_secret` is wrong. */
export class IncorrectClientCredentials
  extends /*@__PURE__*/ Schema.TaggedError<IncorrectClientCredentials>()(
    "IncorrectClientCredentials",
    errorFields,
  ).pipe(Category.withAuthError) {}

/** The `redirect_uri` does not match the one the App registered. */
export class RedirectUriMismatch
  extends /*@__PURE__*/ Schema.TaggedError<RedirectUriMismatch>()(
    "RedirectUriMismatch",
    errorFields,
  ).pipe(Category.withBadRequestError) {}

/** The user has no verified primary email address. */
export class UnverifiedUserEmail
  extends /*@__PURE__*/ Schema.TaggedError<UnverifiedUserEmail>()(
    "UnverifiedUserEmail",
    errorFields,
  ).pipe(Category.withBadRequestError) {}

/** The `refresh_token` is wrong, already used, or expired. */
export class BadRefreshToken
  extends /*@__PURE__*/ Schema.TaggedError<BadRefreshToken>()("BadRefreshToken", errorFields).pipe(
    Category.withBadRequestError,
  ) {}

/** A refused exchange whose `error` has no class of its own. */
export class GithubOAuthError
  extends /*@__PURE__*/ Schema.TaggedError<GithubOAuthError>()("GithubOAuthError", {
    ...errorFields,
    /** GitHub's `error` code. */
    error: Schema.String,
  }).pipe(Category.withBadRequestError) {}

const ERRORS = {
  bad_verification_code: BadVerificationCode,
  incorrect_client_credentials: IncorrectClientCredentials,
  redirect_uri_mismatch: RedirectUriMismatch,
  unverified_user_email: UnverifiedUserEmail,
  bad_refresh_token: BadRefreshToken,
} as const;

/** A user access token. */
export interface UserAccessToken {
  readonly access_token: Redacted.Redacted<string>;
  /** `bearer`. */
  readonly token_type: string;
  /** Comma-separated scopes the user granted (OAuth Apps; empty for GitHub Apps). */
  readonly scope: string;
  /** Seconds until `access_token` expires, when the App expires user tokens. */
  readonly expires_in?: number;
  /** Trades for a new token with {@link refreshUserAccessToken}. */
  readonly refresh_token?: Redacted.Redacted<string>;
  /** Seconds until `refresh_token` expires. */
  readonly refresh_token_expires_in?: number;
}

export type OAuthExchangeError =
  | BadVerificationCode
  | IncorrectClientCredentials
  | RedirectUriMismatch
  | UnverifiedUserEmail
  | BadRefreshToken
  | GithubOAuthError
  | GithubParseError
  | HttpClientError.HttpClientError;

interface Endpoint {
  /** Defaults to `https://github.com`; GHES uses `https://HOSTNAME`. */
  readonly webBaseUrl?: string;
  readonly userAgent?: string;
}

export interface ExchangeWebFlowCodeRequest extends Endpoint {
  readonly client_id: string;
  readonly client_secret: Redacted.Redacted<string>;
  /** The `code` GitHub redirected back with. */
  readonly code: string;
  /** The `redirect_uri` the authorize request sent, if it sent one. */
  readonly redirect_uri?: string;
  /** The PKCE verifier whose challenge the authorize request sent. */
  readonly code_verifier?: string;
}

export interface RefreshUserAccessTokenRequest extends Endpoint {
  readonly client_id: string;
  readonly client_secret: Redacted.Redacted<string>;
  readonly refresh_token: Redacted.Redacted<string>;
}

const optionalNumber = (value: unknown): number | undefined =>
  typeof value === "number" ? value : undefined;

const exchange = (
  endpoint: Endpoint,
  params: Record<string, string | undefined>,
): Effect.Effect<UserAccessToken, OAuthExchangeError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const client = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);
    const response = yield* client.execute(
      HttpClientRequest.post(
        `${endpoint.webBaseUrl ?? DEFAULT_WEB_BASE_URL}/login/oauth/access_token`,
      ).pipe(
        HttpClientRequest.setHeaders({
          Accept: "application/json",
          "User-Agent": endpoint.userAgent ?? DEFAULT_USER_AGENT,
        }),
        HttpClientRequest.bodyUrlParams(
          Object.fromEntries(
            Object.entries(params).filter((entry): entry is [string, string] => !!entry[1]),
          ),
        ),
      ),
    );
    const body = yield* response.json;
    const fields: Record<string, unknown> =
      body !== null && typeof body === "object" ? (body as Record<string, unknown>) : {};
    if (typeof fields.error === "string") {
      const message =
        typeof fields.error_description === "string" ? fields.error_description : fields.error;
      const error_uri = typeof fields.error_uri === "string" ? fields.error_uri : undefined;
      const ErrorClass = ERRORS[fields.error as keyof typeof ERRORS];
      return yield* ErrorClass
        ? Effect.fail(new ErrorClass({ message, error_uri }))
        : Effect.fail(new GithubOAuthError({ message, error_uri, error: fields.error }));
    }
    if (typeof fields.access_token !== "string") {
      return yield* Effect.fail(
        new GithubParseError({ body: "[REDACTED]", cause: "No access_token in the response" }),
      );
    }
    return {
      access_token: Redacted.make(fields.access_token),
      token_type: typeof fields.token_type === "string" ? fields.token_type : "bearer",
      scope: typeof fields.scope === "string" ? fields.scope : "",
      expires_in: optionalNumber(fields.expires_in),
      refresh_token:
        typeof fields.refresh_token === "string" ? Redacted.make(fields.refresh_token) : undefined,
      refresh_token_expires_in: optionalNumber(fields.refresh_token_expires_in),
    };
  });

/**
 * Trade the `code` from the web application flow's redirect for a user
 * access token. A wrong, used or expired code fails with
 * `BadVerificationCode`; wrong App credentials with
 * `IncorrectClientCredentials`.
 */
export const exchangeWebFlowCode = (
  request: ExchangeWebFlowCodeRequest,
): Effect.Effect<UserAccessToken, OAuthExchangeError, HttpClient.HttpClient> =>
  exchange(request, {
    client_id: request.client_id,
    client_secret: Redacted.value(request.client_secret),
    code: request.code,
    redirect_uri: request.redirect_uri,
    code_verifier: request.code_verifier,
  });

/**
 * Trade a refresh token for a new user access token (GitHub Apps that
 * expire user tokens). A wrong, used or expired refresh token fails with
 * `BadRefreshToken`.
 */
export const refreshUserAccessToken = (
  request: RefreshUserAccessTokenRequest,
): Effect.Effect<UserAccessToken, OAuthExchangeError, HttpClient.HttpClient> =>
  exchange(request, {
    client_id: request.client_id,
    client_secret: Redacted.value(request.client_secret),
    grant_type: "refresh_token",
    refresh_token: Redacted.value(request.refresh_token),
  });

/** Where `login` keeps a transaction until `callback` takes it back. */
export class TransactionStore
  extends /*@__PURE__*/ Context.Service<TransactionStore, OAuth.TransactionStoreShape>()(
    "GithubOAuthTransactionStore",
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
    "GithubOAuthTokenStore",
  ) {}

/** The app's client secret. Leave it out for a public client. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "GithubOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The GitHub client secret is empty" }))
    : Effect.succeed(value);

/** The client secret of the OAuth App or GitHub App. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `GITHUB_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("GITHUB_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "GITHUB_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "GitHub",
    authorizationEndpoint: `${DEFAULT_WEB_BASE_URL}/login/oauth/authorize`,
    tokenEndpoint: `${DEFAULT_WEB_BASE_URL}/login/oauth/access_token`,
    // GitHub has no RFC 7009 endpoint, so this module exports no `revoke`.
    revocationEndpoint: "",
    deviceAuthorizationEndpoint: `${DEFAULT_WEB_BASE_URL}/login/device/code`,
    clientAuth: "body",
    scopeSeparator: ",",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/** Saves a transaction and returns the GitHub authorization URL to send the user to. */
export const login = oauth.login;

/** Redeems GitHub's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Starts a device flow sign-in: show the user `userCode` and
 * `verificationUri`, then call {@link awaitDeviceLogin}. The app must have
 * the device flow enabled in its settings.
 */
export const deviceLogin = oauth.deviceLogin;

/** Polls GitHub until the user approves the device login, refuses it, or it expires. */
export const awaitDeviceLogin = oauth.awaitDeviceLogin;

/**
 * GitHub credentials for the user saved under `key`, for github.com. Each
 * call reads the token from the `TokenStore`; a GitHub App's user token
 * that expires is refreshed (with {@link ClientSecret} when one is
 * provided) and saved back. OAuth App tokens do not expire. Calls on one
 * layer value share the token and one refresh at a time.
 */
export const credentials = (options: {
  readonly key: string;
  readonly userAgent?: string;
}): Layer.Layer<Credentials, never, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  const userAgent = options.userAgent ?? DEFAULT_USER_AGENT;
  return Layer.effect(
    Credentials,
    Effect.map(Effect.context<TokenStore | HttpClient.HttpClient>(), (context) =>
      token.pipe(
        Effect.map((t) => ({ token: t.accessToken, apiBaseUrl: DEFAULT_API_BASE_URL, userAgent })),
        // GitHub answers a used or expired refresh token with `bad_refresh_token`, not `invalid_grant`.
        Effect.catchTag("TokenRequestFailed", (e) =>
          Effect.fail(
            e.code === "bad_refresh_token"
              ? new OAuth.SignInRequired({
                  message: `GitHub refused the refresh token: ${e.message}`,
                })
              : e,
          ),
        ),
        Effect.provide(context),
      ),
    ),
  );
};
