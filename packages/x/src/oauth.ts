/**
 * X OAuth 2.0 token routes -- hand-written.
 *
 * The Authorization Code Flow with PKCE
 * (https://docs.x.com/resources/fundamentals/authentication/oauth-2-0/user-access-token)
 * ends with a `POST https://api.x.com/2/oauth2/token` that trades the `code`
 * X redirected back with for a user access token, and a refresh token when
 * the authorize request asked for `offline.access`. The same route trades the
 * refresh token for a new pair, and `POST /2/oauth2/revoke` invalidates
 * either token. X's OpenAPI description has none of the three.
 *
 * A confidential client authenticates with HTTP Basic (`client_id` and
 * `client_secret`); a public client sends `client_id` in the form instead.
 * Pass `client_secret` for the first, leave it out for the second.
 *
 * X refuses an exchange with a JSON body `{ "error", "error_description" }`.
 * It answers a wrong, used or expired code or refresh token with 400
 * `invalid_request`, told apart only by the description ("Value passed for
 * the authorization code was invalid.", "Value passed for the token was
 * invalid."), and a missing or wrong client authentication with 401
 * `unauthorized_client`. Those fail with their own tagged error; any other
 * refusal fails with `XOAuthError`.
 *
 * @example
 * ```ts
 * import * as OAuth from "@distilled.cloud/x/OAuth";
 *
 * const token = yield* OAuth.refreshUserAccessToken({
 *   client_id: "M1M5R3BMVy13QmpScXkzTUt5OE46MTpjaQ",
 *   client_secret: Redacted.make(secret),
 *   refresh_token: stored.refresh_token,
 * }).pipe(Effect.catchTag("InvalidRefreshToken", () => askTheUserToReconnect));
 * ```
 */
import * as Category from "@distilled.cloud/core/category";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Redacted from "effect/Redacted";
import { DEFAULT_BASE_URL } from "./credentials.ts";
import { XParseError } from "./errors.ts";

const errorFields = {
  message: Schema.String,
};

/** The `code` is wrong, already used, or expired. */
export class InvalidAuthorizationCode
  extends /*@__PURE__*/ Schema.TaggedError<InvalidAuthorizationCode>()(
    "InvalidAuthorizationCode",
    errorFields,
  ).pipe(Category.withBadRequestError) {}

/**
 * The `refresh_token` (or, on revoke, the `token`) is wrong, already used,
 * expired, or revoked: the user has to authorize the App again.
 */
export class InvalidRefreshToken
  extends /*@__PURE__*/ Schema.TaggedError<InvalidRefreshToken>()(
    "InvalidRefreshToken",
    errorFields,
  ).pipe(Category.withBadRequestError) {}

/**
 * The client authentication is missing or wrong: a confidential client
 * without its `client_secret`, or with the wrong one.
 */
export class UnauthorizedClient
  extends /*@__PURE__*/ Schema.TaggedError<UnauthorizedClient>()(
    "UnauthorizedClient",
    errorFields,
  ).pipe(Category.withAuthError) {}

/** A refused request whose `error` and description have no class of their own. */
export class XOAuthError
  extends /*@__PURE__*/ Schema.TaggedError<XOAuthError>()("XOAuthError", {
    ...errorFields,
    /** X's `error` code, or the HTTP status when the body has none. */
    error: Schema.String,
  }).pipe(Category.withBadRequestError) {}

/** A user access token, with its refresh token when `offline.access` was granted. */
export interface UserAccessToken {
  readonly access_token: Redacted.Redacted<string>;
  /** `bearer`. */
  readonly token_type: string;
  /** Space-separated scopes the user granted. */
  readonly scope: string;
  /** Seconds until `access_token` expires (7200 by default). */
  readonly expires_in?: number;
  /** Trades for a new pair with {@link refreshUserAccessToken}. Single use. */
  readonly refresh_token?: Redacted.Redacted<string>;
}

export type OAuthError =
  | InvalidAuthorizationCode
  | InvalidRefreshToken
  | UnauthorizedClient
  | XOAuthError
  | XParseError
  | HttpClientError.HttpClientError;

interface Client {
  readonly client_id: string;
  /** A confidential client's secret, sent as HTTP Basic. Leave it out for a public client. */
  readonly client_secret?: string | Redacted.Redacted<string>;
  /** API origin, without a trailing slash. Defaults to `https://api.x.com`. */
  readonly baseUrl?: string;
}

export interface ExchangeAuthorizationCodeRequest extends Client {
  /** The `code` X redirected back with. */
  readonly code: string;
  /** The `redirect_uri` the authorize request sent. */
  readonly redirect_uri: string;
  /** The PKCE verifier whose challenge the authorize request sent. */
  readonly code_verifier: string;
}

export interface RefreshUserAccessTokenRequest extends Client {
  readonly refresh_token: string | Redacted.Redacted<string>;
}

export interface RevokeTokenRequest extends Client {
  /** The access token or refresh token to invalidate. */
  readonly token: string | Redacted.Redacted<string>;
  /** Which kind `token` is, as a hint to X. */
  readonly token_type_hint?: "access_token" | "refresh_token";
}

/** What `POST /2/oauth2/revoke` answers. */
export interface RevokeTokenResult {
  /** X answers `true`, an unknown token included. */
  readonly revoked: boolean;
}

const reveal = (value: string | Redacted.Redacted<string>): string =>
  Redacted.isRedacted(value) ? Redacted.value(value) : value;

const optionalNumber = (value: unknown): number | undefined =>
  typeof value === "number" ? value : undefined;

const failure = (status: number, fields: Record<string, unknown>): OAuthError => {
  const error = typeof fields.error === "string" ? fields.error : String(status);
  const message =
    typeof fields.error_description === "string"
      ? fields.error_description
      : `X answered ${status}`;
  if (error === "invalid_request" && /authorization code was invalid/i.test(message))
    return new InvalidAuthorizationCode({ message });
  if (error === "invalid_request" && /value passed for the token was invalid/i.test(message))
    return new InvalidRefreshToken({ message });
  if (error === "unauthorized_client") return new UnauthorizedClient({ message });
  return new XOAuthError({ message, error });
};

/**
 * POST a form to one of the token routes. Answers the JSON object of a 2xx
 * response; a refusal fails with its tagged error.
 */
const post = (
  client: Client,
  route: string,
  params: Record<string, string | undefined>,
): Effect.Effect<Record<string, unknown>, OAuthError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const http = yield* HttpClient.HttpClient;
    const confidential = client.client_secret !== undefined;
    const form = Object.fromEntries(
      Object.entries({
        ...params,
        client_id: confidential ? undefined : client.client_id,
      }).filter((entry): entry is [string, string] => entry[1] !== undefined),
    );
    const request = HttpClientRequest.post(`${client.baseUrl ?? DEFAULT_BASE_URL}${route}`).pipe(
      HttpClientRequest.acceptJson,
      HttpClientRequest.bodyUrlParams(form),
    );
    const response = yield* http.execute(
      client.client_secret === undefined
        ? request
        : request.pipe(HttpClientRequest.basicAuth(client.client_id, reveal(client.client_secret))),
    );
    const ok = response.status >= 200 && response.status < 300;
    const text = yield* response.text;
    const body = yield* Effect.try({
      try: (): unknown => JSON.parse(text),
      catch: (cause): OAuthError =>
        ok ? new XParseError({ body: "[REDACTED]", cause }) : failure(response.status, {}),
    });
    const fields: Record<string, unknown> =
      body !== null && typeof body === "object" ? (body as Record<string, unknown>) : {};
    if (!ok || typeof fields.error === "string")
      return yield* Effect.fail(failure(response.status, fields));
    return fields;
  });

const userAccessToken = (
  fields: Record<string, unknown>,
): Effect.Effect<UserAccessToken, XParseError> =>
  typeof fields.access_token === "string"
    ? Effect.succeed({
        access_token: Redacted.make(fields.access_token),
        token_type: typeof fields.token_type === "string" ? fields.token_type : "bearer",
        scope: typeof fields.scope === "string" ? fields.scope : "",
        expires_in: optionalNumber(fields.expires_in),
        refresh_token:
          typeof fields.refresh_token === "string"
            ? Redacted.make(fields.refresh_token)
            : undefined,
      })
    : Effect.fail(
        new XParseError({ body: "[REDACTED]", cause: "No access_token in the response" }),
      );

/**
 * Trade the `code` from the authorize redirect for a user access token
 * (`grant_type=authorization_code`). A wrong, used or expired code fails
 * with `InvalidAuthorizationCode`; wrong client credentials with
 * `UnauthorizedClient`.
 */
export const exchangeAuthorizationCode = (
  request: ExchangeAuthorizationCodeRequest,
): Effect.Effect<UserAccessToken, OAuthError, HttpClient.HttpClient> =>
  post(request, "/2/oauth2/token", {
    grant_type: "authorization_code",
    code: request.code,
    redirect_uri: request.redirect_uri,
    code_verifier: request.code_verifier,
  }).pipe(Effect.flatMap(userAccessToken));

/**
 * Trade a refresh token for a new access token and refresh token
 * (`grant_type=refresh_token`). X's refresh tokens are single use: keep the
 * new one. A wrong, used, expired or revoked refresh token fails with
 * `InvalidRefreshToken`.
 */
export const refreshUserAccessToken = (
  request: RefreshUserAccessTokenRequest,
): Effect.Effect<UserAccessToken, OAuthError, HttpClient.HttpClient> =>
  post(request, "/2/oauth2/token", {
    grant_type: "refresh_token",
    refresh_token: reveal(request.refresh_token),
  }).pipe(Effect.flatMap(userAccessToken));

/** Invalidate an access token or a refresh token (`POST /2/oauth2/revoke`). */
export const revokeToken = (
  request: RevokeTokenRequest,
): Effect.Effect<RevokeTokenResult, OAuthError, HttpClient.HttpClient> =>
  post(request, "/2/oauth2/revoke", {
    token: reveal(request.token),
    token_type_hint: request.token_type_hint,
  }).pipe(Effect.map((fields) => ({ revoked: fields.revoked === true })));
