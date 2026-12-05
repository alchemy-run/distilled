/**
 * Google OAuth 2.0 for web server apps -- hand-written.
 *
 * The flow (https://developers.google.com/identity/protocols/oauth2/web-server)
 * ends with a `POST https://oauth2.googleapis.com/token` that trades the
 * `code` Google redirected back with for an access token, and a refresh
 * token when the authorize request asked for `access_type=offline`.
 * `POST https://oauth2.googleapis.com/revoke` revokes an access token or a
 * refresh token, and with it the user's grant. No discovery document
 * describes either. Refreshing the user's token is the `fromAuthorizedUser`
 * credentials layer.
 *
 * Google refuses with a JSON body `{ "error", "error_description" }`: a
 * wrong, used or expired code is 400 `invalid_grant`, a client it can't
 * authenticate (an unknown `client_id`) 401 `invalid_client`, and a token
 * the revoke endpoint does not know 400 `invalid_token`. Those fail with their own tagged error; any
 * other refusal fails with `GCPOAuthError`.
 *
 * @example
 * ```ts
 * import * as OAuth from "@distilled.cloud/gcp/OAuth";
 *
 * const tokens = yield* OAuth.exchangeAuthorizationCode({
 *   client_id: "123-abc.apps.googleusercontent.com",
 *   client_secret: Redacted.make(secret),
 *   code,
 *   redirect_uri: "https://example.com/oauth/callback",
 * }).pipe(Effect.catchTag("InvalidGrant", () => restartLogin));
 *
 * yield* OAuth.revokeToken({ token: tokens.refresh_token! });
 * ```
 */
import * as Category from "@distilled.cloud/core/category";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Redacted from "effect/Redacted";
import { GCPParseError } from "./errors.ts";

export const DEFAULT_TOKEN_URL = "https://oauth2.googleapis.com/token";
export const DEFAULT_REVOKE_URL = "https://oauth2.googleapis.com/revoke";

const errorFields = {
  message: Schema.String,
};

/**
 * The `code` is wrong, already used, or expired: restart the flow to ask
 * the user for consent again.
 */
export class InvalidGrant
  extends /*@__PURE__*/ Schema.TaggedError<InvalidGrant>()("InvalidGrant", errorFields).pipe(
    Category.withBadRequestError,
  ) {}

/** The `client_id` is unknown, or the `client_secret` is wrong. */
export class InvalidClient
  extends /*@__PURE__*/ Schema.TaggedError<InvalidClient>()("InvalidClient", errorFields).pipe(
    Category.withAuthError,
  ) {}

/** The token to revoke is unknown, expired, or already revoked. */
export class InvalidToken
  extends /*@__PURE__*/ Schema.TaggedError<InvalidToken>()("InvalidToken", errorFields).pipe(
    Category.withBadRequestError,
  ) {}

/** A refused request whose `error` has no class of its own. */
export class GCPOAuthError
  extends /*@__PURE__*/ Schema.TaggedError<GCPOAuthError>()("GCPOAuthError", {
    ...errorFields,
    /** Google's `error` code, or the HTTP status when the body has none. */
    error: Schema.String,
  }).pipe(Category.withBadRequestError) {}

/** What the authorization code is traded for. */
export interface UserTokens {
  readonly access_token: Redacted.Redacted<string>;
  /** Seconds until `access_token` expires. */
  readonly expires_in?: number;
  /** `Bearer`. */
  readonly token_type: string;
  /** Space-separated scopes the user granted. */
  readonly scope: string;
  /** Present when the authorize request set `access_type=offline`. */
  readonly refresh_token?: Redacted.Redacted<string>;
  /** Seconds until `refresh_token` expires, when the user granted time-based access. */
  readonly refresh_token_expires_in?: number;
  /** The user's OpenID Connect ID token, when the scopes include `openid`. */
  readonly id_token?: Redacted.Redacted<string>;
}

export type OAuthError =
  | InvalidGrant
  | InvalidClient
  | InvalidToken
  | GCPOAuthError
  | GCPParseError
  | HttpClientError.HttpClientError;

export interface ExchangeAuthorizationCodeRequest {
  readonly client_id: string;
  /** The client's secret. Clients of type iOS, Android and some others have none. */
  readonly client_secret?: string | Redacted.Redacted<string>;
  /** The `code` Google redirected back with. */
  readonly code: string;
  /** The `redirect_uri` the authorize request sent. */
  readonly redirect_uri: string;
  /** The PKCE verifier whose challenge the authorize request sent. */
  readonly code_verifier?: string | Redacted.Redacted<string>;
  /** Defaults to `https://oauth2.googleapis.com/token`. */
  readonly tokenUrl?: string;
}

export interface RevokeTokenRequest {
  /** The access token or refresh token to revoke. Revoking a refresh token also revokes its access tokens. */
  readonly token: string | Redacted.Redacted<string>;
  /** Defaults to `https://oauth2.googleapis.com/revoke`. */
  readonly revokeUrl?: string;
}

const reveal = (value: string | Redacted.Redacted<string>): string =>
  Redacted.isRedacted(value) ? Redacted.value(value) : value;

const optionalNumber = (value: unknown): number | undefined =>
  typeof value === "number" ? value : undefined;

const optionalSecret = (value: unknown): Redacted.Redacted<string> | undefined =>
  typeof value === "string" ? Redacted.make(value) : undefined;

const failure = (status: number, fields: Record<string, unknown>): OAuthError => {
  const error = typeof fields.error === "string" ? fields.error : String(status);
  const message =
    typeof fields.error_description === "string"
      ? fields.error_description
      : `Google answered ${status} ${error}`;
  switch (error) {
    case "invalid_grant":
      return new InvalidGrant({ message });
    case "invalid_client":
      return new InvalidClient({ message });
    case "invalid_token":
      return new InvalidToken({ message });
    default:
      return new GCPOAuthError({ message, error });
  }
};

/**
 * POST a form to `url`. Answers the JSON object of a 2xx response (`{}` for
 * an empty one); a refusal fails with its tagged error.
 */
const post = (
  url: string,
  params: Record<string, string | undefined>,
): Effect.Effect<Record<string, unknown>, OAuthError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const http = yield* HttpClient.HttpClient;
    const response = yield* http.execute(
      HttpClientRequest.post(url).pipe(
        HttpClientRequest.acceptJson,
        HttpClientRequest.bodyUrlParams(
          Object.fromEntries(
            Object.entries(params).filter(
              (entry): entry is [string, string] => entry[1] !== undefined,
            ),
          ),
        ),
      ),
    );
    const ok = response.status >= 200 && response.status < 300;
    const text = yield* response.text;
    const body = yield* text.trim() === ""
      ? Effect.succeed<unknown>({})
      : Effect.try({
          try: (): unknown => JSON.parse(text),
          // Never echo a success body: it holds tokens.
          catch: (cause): OAuthError =>
            ok ? new GCPParseError({ body: "[REDACTED]", cause }) : failure(response.status, {}),
        });
    const fields: Record<string, unknown> =
      body !== null && typeof body === "object" ? (body as Record<string, unknown>) : {};
    if (!ok) return yield* Effect.fail(failure(response.status, fields));
    return fields;
  });

/**
 * Trade the `code` from the authorize redirect for the user's tokens
 * (`grant_type=authorization_code`). A wrong, used or expired code fails
 * with `InvalidGrant`; an unknown client or a wrong secret with
 * `InvalidClient`.
 */
export const exchangeAuthorizationCode = (
  request: ExchangeAuthorizationCodeRequest,
): Effect.Effect<UserTokens, OAuthError, HttpClient.HttpClient> =>
  post(request.tokenUrl ?? DEFAULT_TOKEN_URL, {
    grant_type: "authorization_code",
    code: request.code,
    client_id: request.client_id,
    client_secret: request.client_secret === undefined ? undefined : reveal(request.client_secret),
    redirect_uri: request.redirect_uri,
    code_verifier: request.code_verifier === undefined ? undefined : reveal(request.code_verifier),
  }).pipe(
    Effect.flatMap((fields) =>
      typeof fields.access_token === "string"
        ? Effect.succeed({
            access_token: Redacted.make(fields.access_token),
            expires_in: optionalNumber(fields.expires_in),
            token_type: typeof fields.token_type === "string" ? fields.token_type : "Bearer",
            scope: typeof fields.scope === "string" ? fields.scope : "",
            refresh_token: optionalSecret(fields.refresh_token),
            refresh_token_expires_in: optionalNumber(fields.refresh_token_expires_in),
            id_token: optionalSecret(fields.id_token),
          })
        : Effect.fail(
            new GCPParseError({ body: "[REDACTED]", cause: "No access_token in the response" }),
          ),
    ),
  );

/**
 * Revoke an access token or a refresh token, and the grant it belongs to
 * (`POST https://oauth2.googleapis.com/revoke`). A token Google does not
 * know, or one already revoked, fails with `InvalidToken`.
 */
export const revokeToken = (
  request: RevokeTokenRequest,
): Effect.Effect<void, OAuthError, HttpClient.HttpClient> =>
  post(request.revokeUrl ?? DEFAULT_REVOKE_URL, { token: reveal(request.token) }).pipe(
    Effect.asVoid,
  );
