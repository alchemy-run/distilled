/**
 * Bluesky-specific error types.
 *
 * Re-exports the shared HTTP status errors from core and adds the Bluesky
 * fallback, parse and session errors.
 *
 * An XRPC failure is `{ "error": "<Name>", "message"?: "..." }`
 * (https://atproto.com/specs/xrpc#error-responses). The names a method
 * declares in its Lexicon (`RecordNotFound`, `InvalidSwap`, ...) are
 * generated per operation and matched on `error`, and carry the response's
 * status as their `code` (the name is their tag); anything else maps to
 * core's class for the status, then to {@link UnknownBlueskyError}, whose
 * `code` is the `error` name.
 */
export {
  BadGateway,
  BadRequest,
  Conflict,
  ConfigError,
  Forbidden,
  GatewayTimeout,
  InternalServerError,
  Locked,
  NotFound,
  ServiceUnavailable,
  TooManyRequests,
  Unauthorized,
  UnprocessableEntity,
  HTTP_STATUS_MAP,
  DEFAULT_ERRORS,
  API_ERRORS,
} from "@distilled.cloud/core/errors";
export type { DefaultErrors } from "@distilled.cloud/core/errors";
import * as Category from "@distilled.cloud/core/category";
import { API_ERRORS, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";

/**
 * Unknown Bluesky error -- returned when an error response matches
 * neither an operation's typed errors nor a shared HTTP status class.
 * `code` is the XRPC `error` name (`InvalidRequest`, `ExpiredToken`, ...).
 */
export class UnknownBlueskyError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownBlueskyError>()(
    "UnknownBlueskyError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class BlueskyParseError
  extends /*@__PURE__*/ Schema.TaggedError<BlueskyParseError>()("BlueskyParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * Signing in failed: the `com.atproto.server.createSession` or
 * `refreshSession` call that {@link fromAppPassword} makes when a call
 * needs a session. `code` is the XRPC `error` name
 * (`AuthenticationRequired` for a wrong password, `AuthFactorTokenRequired`
 * when the account asks for an email code).
 */
export class TokenRequestFailed
  extends /*@__PURE__*/ Schema.TaggedError<TokenRequestFailed>()("TokenRequestFailed", {
    message: Schema.String,
    status: /*@__PURE__*/ Schema.optional(Schema.Number),
    code: /*@__PURE__*/ Schema.optional(Schema.String),
  }).pipe(Category.withAuthError) {}

/**
 * The errors declared on the Bluesky service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`. Each of
 * core's status classes: the protocol builds the one for a failed
 * response's status when the operation's own classes do not match.
 */
export const BlueskyServiceErrors = API_ERRORS;
export type BlueskyServiceError = InstanceType<(typeof BlueskyServiceErrors)[number]>;
