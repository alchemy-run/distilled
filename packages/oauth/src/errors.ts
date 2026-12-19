/**
 * Typed errors for OAuth 2.0 / 2.1 across RFC 6749, RFC 7009, RFC 7591,
 * RFC 8414, RFC 8628, RFC 9449 and RFC 9728.
 *
 * Known `{ error, error_description, error_uri }` codes map to dedicated
 * tagged classes; any other RFC error string maps to {@link OAuthError};
 * non-RFC responses map to core's HTTP status classes or
 * {@link UnknownOAuthError}.
 */
import * as Category from "@distilled.cloud/core/category";
import type { CryptoError } from "@distilled.cloud/core/crypto";
import {
  API_ERRORS,
  BadGateway,
  BadRequest,
  ConfigError,
  Conflict,
  Forbidden,
  GatewayTimeout,
  HTTP_STATUS_MAP,
  InternalServerError,
  InvalidInput,
  Locked,
  NotFound,
  ResponseErrorFields,
  SdkError,
  ServiceUnavailable,
  TooManyRequests,
  Unauthorized,
  UnknownErrorFields,
  UnprocessableEntity,
} from "@distilled.cloud/core/errors";
import { parseRetryAfterForStatus } from "@distilled.cloud/core/retry-after";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import type * as HttpClientError from "effect/http/HttpClientError";

export {
  API_ERRORS,
  BadGateway,
  BadRequest,
  ConfigError,
  Conflict,
  Forbidden,
  GatewayTimeout,
  InternalServerError,
  InvalidInput,
  Locked,
  NotFound,
  SdkError,
  ServiceUnavailable,
  TooManyRequests,
  Unauthorized,
  UnprocessableEntity,
};

/** Fields carried by every OAuth `{ error, error_description, error_uri }` failure. */
const OAuthErrorFields = {
  error: Schema.String,
  errorDescription: /*@__PURE__*/ Schema.optional(Schema.String),
  errorUri: /*@__PURE__*/ Schema.optional(Schema.String),
  message: Schema.String,
  ...ResponseErrorFields,
};

/** RFC 6749 §5.2 `invalid_request`. */
export class InvalidRequest
  extends /*@__PURE__*/ Schema.TaggedError<InvalidRequest>()(
    "InvalidRequest",
    OAuthErrorFields,
  ).pipe(Category.withBadRequestError) {}

/** RFC 6749 §5.2 `invalid_client`. */
export class InvalidClient
  extends /*@__PURE__*/ Schema.TaggedError<InvalidClient>()("InvalidClient", OAuthErrorFields).pipe(
    Category.withAuthError,
  ) {}

/** RFC 6749 §5.2 `invalid_grant`. Do not retry; send the user through authorization again. */
export class InvalidGrant
  extends /*@__PURE__*/ Schema.TaggedError<InvalidGrant>()("InvalidGrant", OAuthErrorFields).pipe(
    Category.withBadRequestError,
  ) {}

/** RFC 6749 §5.2 `unauthorized_client`. */
export class UnauthorizedClient
  extends /*@__PURE__*/ Schema.TaggedError<UnauthorizedClient>()(
    "UnauthorizedClient",
    OAuthErrorFields,
  ).pipe(Category.withAuthError) {}

/** RFC 6749 §5.2 `unsupported_grant_type`. */
export class UnsupportedGrantType
  extends /*@__PURE__*/ Schema.TaggedError<UnsupportedGrantType>()(
    "UnsupportedGrantType",
    OAuthErrorFields,
  ).pipe(Category.withBadRequestError) {}

/** RFC 6749 §5.2 `invalid_scope`. */
export class InvalidScope
  extends /*@__PURE__*/ Schema.TaggedError<InvalidScope>()("InvalidScope", OAuthErrorFields).pipe(
    Category.withBadRequestError,
  ) {}

/** RFC 7009 §2.2.1 `unsupported_token_type`. */
export class UnsupportedTokenType
  extends /*@__PURE__*/ Schema.TaggedError<UnsupportedTokenType>()(
    "UnsupportedTokenType",
    OAuthErrorFields,
  ).pipe(Category.withBadRequestError) {}

/** RFC 8628 §3.5 `authorization_pending`: the user has not completed device sign-in yet. */
export class AuthorizationPending
  extends /*@__PURE__*/ Schema.TaggedError<AuthorizationPending>()(
    "AuthorizationPending",
    OAuthErrorFields,
  ) {}

/**
 * RFC 8628 §3.5 `slow_down`: polling too fast; increase the polling interval
 * by 5 seconds. Not marked as a core throttling error so default HTTP retries
 * cannot swallow it before `pollDeviceToken` adds the +5 s interval.
 */
export class SlowDown
  extends /*@__PURE__*/ Schema.TaggedError<SlowDown>()("SlowDown", OAuthErrorFields) {}

/** RFC 8628 §3.5 `access_denied`: the user denied the authorization request. */
export class AccessDenied
  extends /*@__PURE__*/ Schema.TaggedError<AccessDenied>()("AccessDenied", OAuthErrorFields).pipe(
    Category.withAuthError,
  ) {}

/** RFC 8628 §3.5 `expired_token`: the device code expired; start a new device authorization. */
export class ExpiredToken
  extends /*@__PURE__*/ Schema.TaggedError<ExpiredToken>()("ExpiredToken", OAuthErrorFields).pipe(
    Category.withBadRequestError,
  ) {}

/** RFC 9449 §8 `use_dpop_nonce`: the server requires a fresh `DPoP-Nonce` in the DPoP proof. */
export class UseDpopNonce
  extends /*@__PURE__*/ Schema.TaggedError<UseDpopNonce>()("UseDpopNonce", {
    ...OAuthErrorFields,
    dpopNonce: /*@__PURE__*/ Schema.optional(Schema.String),
  }).pipe(Category.withBadRequestError) {}

/** Callback `state` is missing, unknown, already consumed, or expired. */
export class UnknownState
  extends /*@__PURE__*/ Schema.TaggedError<UnknownState>()("UnknownState", {
    state: /*@__PURE__*/ Schema.optional(Schema.String),
    message: Schema.String,
  }).pipe(Category.withBadRequestError) {}

/** Persistence failure from the caller-provided {@link OAuthTransactionStore}. */
export class OAuthTransactionStoreError
  extends /*@__PURE__*/ Schema.TaggedError<OAuthTransactionStoreError>()(
    "OAuthTransactionStoreError",
    {
      operation: /*@__PURE__*/ Schema.Literals(["set", "take"]),
      message: Schema.String,
      cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
    },
  ) {}

/**
 * Any other RFC OAuth error code (`invalid_redirect_uri`, `invalid_client_metadata`,
 * `invalid_target`, provider extensions).
 */
export class OAuthError
  extends /*@__PURE__*/ Schema.TaggedError<OAuthError>()("OAuthError", OAuthErrorFields).pipe(
    Category.withBadRequestError,
  ) {}

/** A non-RFC error response from an OAuth endpoint (for example, a provider's own JSON format). */
export class UnknownOAuthError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownOAuthError>()(
    "UnknownOAuthError",
    UnknownErrorFields,
  ) {}

/** A 2xx response from an OAuth endpoint that could not be parsed as expected. */
export class OAuthParseError
  extends /*@__PURE__*/ Schema.TaggedError<OAuthParseError>()("OAuthParseError", {
    message: Schema.String,
    body: Schema.Unknown,
    cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }).pipe(Category.withParseError) {}

/** RFC 8414 / OIDC / RFC 9728 metadata could not be fetched or validated. */
export class DiscoveryError
  extends /*@__PURE__*/ Schema.TaggedError<DiscoveryError>()("DiscoveryError", {
    target: Schema.String,
    message: Schema.String,
    tried: /*@__PURE__*/ Schema.optional(/*@__PURE__*/ Schema.Array(Schema.String)),
    cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }) {}

/** Typed OAuth protocol error classes across RFC 6749, 7009, 7591, 8628 and 9449. */
export type OAuthProtocolError =
  | InvalidRequest
  | InvalidClient
  | InvalidGrant
  | UnauthorizedClient
  | UnsupportedGrantType
  | InvalidScope
  | UnsupportedTokenType
  | AuthorizationPending
  | SlowDown
  | AccessDenied
  | ExpiredToken
  | UseDpopNonce
  | OAuthError;

/** Core HTTP status error classes returned on transport/gateway failures. */
export type OAuthHttpStatusError = InstanceType<(typeof API_ERRORS)[number]>;

/** Every typed failure an OAuth wire call can return. */
export type OAuthCallError =
  | OAuthProtocolError
  | OAuthHttpStatusError
  | UnknownOAuthError
  | OAuthParseError
  | HttpClientError.HttpClientError
  | InvalidInput
  | SdkError;

/** Every typed failure an OAuth `login()` call can return. */
export type OAuthLoginError = InvalidInput | CryptoError | SdkError | OAuthTransactionStoreError;

/** Every typed failure `parseCallback()` can return (pure local validation, no HTTP). */
export type OAuthParseCallbackError = InvalidInput | OAuthProtocolError;

/** Every typed failure an OAuth `callback()` call can return. */
export type OAuthCallbackError = OAuthCallError | UnknownState | OAuthTransactionStoreError;

/** Every typed failure a discovery call can return. */
export type OAuthDiscoveryError =
  | DiscoveryError
  | OAuthHttpStatusError
  | OAuthParseError
  | HttpClientError.HttpClientError
  | InvalidInput
  | SdkError;

const str = (value: unknown): string | undefined =>
  typeof value === "string" && value.length > 0 ? value : undefined;

interface ParsedOAuthErrorBody {
  readonly error: string;
  readonly errorDescription?: string;
  readonly errorUri?: string;
  readonly message: string;
}

/** Read an RFC 6749 §5.2 `{ error, error_description, error_uri }` (or Okta `{ errorCode, errorSummary }` on non-2xx) envelope. */
const parseOAuthErrorBody = (
  body: unknown,
  allowErrorCode = false,
): ParsedOAuthErrorBody | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const rec = body as Record<string, unknown>;
  const error = str(rec.error) ?? (allowErrorCode ? str(rec.errorCode) : undefined);
  if (error === undefined) return undefined;
  const errorDescription =
    str(rec.error_description) ?? (allowErrorCode ? str(rec.errorSummary) : undefined);
  const errorUri = str(rec.error_uri);
  return {
    error,
    ...(errorDescription !== undefined ? { errorDescription } : {}),
    ...(errorUri !== undefined ? { errorUri } : {}),
    message: errorDescription ?? error,
  };
};

/** Whether a 2xx body is an in-band OAuth failure (`{ error: "..." }`). */
export const isInBandOAuthError = (body: unknown): boolean =>
  parseOAuthErrorBody(body) !== undefined;

const OAUTH_ERROR_CLASS_BY_CODE = {
  invalid_request: InvalidRequest,
  invalid_client: InvalidClient,
  invalid_grant: InvalidGrant,
  unauthorized_client: UnauthorizedClient,
  unsupported_grant_type: UnsupportedGrantType,
  invalid_scope: InvalidScope,
  unsupported_token_type: UnsupportedTokenType,
  authorization_pending: AuthorizationPending,
  slow_down: SlowDown,
  access_denied: AccessDenied,
  expired_token: ExpiredToken,
} as const;

const firstArrayError = (errors: unknown): string | undefined => {
  if (!Array.isArray(errors) || errors.length === 0) return undefined;
  const first = errors[0];
  if (typeof first === "string" && first.length > 0) return first;
  if (first !== null && typeof first === "object") {
    const rec = first as Record<string, unknown>;
    return str(rec.detail) ?? str(rec.message) ?? str(rec.msg) ?? str(rec.title);
  }
  return undefined;
};

const nestedMessage = (value: unknown): string | undefined => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return undefined;
  const rec = value as Record<string, unknown>;
  return str(rec.error_description) ?? str(rec.message) ?? str(rec.error);
};

const fallbackMessage = (status: number, body: unknown): string => {
  if (body !== null && typeof body === "object") {
    const rec = body as Record<string, unknown>;
    const msg =
      str(rec.error_description) ??
      str(rec.errorSummary) ??
      str(rec.error_message) ??
      str(rec.message) ??
      nestedMessage(rec.error) ??
      nestedMessage(rec.detail) ??
      str(rec.msg) ??
      str(rec.description) ??
      str(rec.detail) ??
      str(rec.title) ??
      firstArrayError(rec.errors) ??
      firstArrayError(rec.detail) ??
      str(rec.error);
    if (msg !== undefined) return msg;
  } else if (typeof body === "string" && body.trim().length > 0) {
    return body.trim().slice(0, 200);
  }
  return `OAuth request failed with HTTP ${status}`;
};

/** Classify a failed OAuth HTTP response (or in-band 200 `{ error }`) into a typed error. */
export const classifyOAuthError = (
  status: number,
  body: unknown,
  headers: Record<string, string>,
): OAuthProtocolError | OAuthHttpStatusError | UnknownOAuthError => {
  const oauth = parseOAuthErrorBody(body, status >= 400);
  // Transient HTTP statuses (408, 429, 5xx) keep their retryable status class
  // and Retry-After hint even when the body carries an OAuth `{ error }` JSON
  // (e.g. 503 temporarily_unavailable, 500 server_error, 429 rate_limit_exceeded).
  const isTransientStatus = status === 408 || status === 429 || status >= 500;
  if (oauth !== undefined && !isTransientStatus) {
    const knownCls =
      OAUTH_ERROR_CLASS_BY_CODE[oauth.error as keyof typeof OAUTH_ERROR_CLASS_BY_CODE];
    // Non-RFC HTTP status errors (e.g. 404 { "error": "Not Found" }) fall through
    // to HTTP_STATUS_MAP unless the error code is a recognized OAuth code.
    if (knownCls !== undefined || oauth.error === "use_dpop_nonce" || status !== 404) {
      const base = {
        error: oauth.error,
        ...(oauth.errorDescription !== undefined
          ? { errorDescription: oauth.errorDescription }
          : {}),
        ...(oauth.errorUri !== undefined ? { errorUri: oauth.errorUri } : {}),
        message: oauth.message,
        body,
        headers,
      };
      if (oauth.error === "use_dpop_nonce") {
        const dpopNonce = str(headers["dpop-nonce"]);
        return new UseDpopNonce({
          ...base,
          ...(dpopNonce !== undefined ? { dpopNonce } : {}),
        });
      }
      const Cls = knownCls ?? OAuthError;
      return new Cls(base);
    }
  }

  const message = fallbackMessage(status, body);
  const StatusClass = HTTP_STATUS_MAP[status as keyof typeof HTTP_STATUS_MAP];
  if (StatusClass !== undefined) {
    const retryAfter = parseRetryAfterForStatus(status, headers);
    return new StatusClass({
      message,
      body,
      headers,
      ...(retryAfter !== undefined ? { retryAfter } : {}),
    } as any);
  }

  if (status >= 500) {
    return new InternalServerError({
      message,
      body,
      headers,
    });
  }

  return new UnknownOAuthError({ status, message, body });
};
