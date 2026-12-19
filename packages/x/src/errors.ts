/**
 * X-specific error types.
 *
 * Re-exports the shared HTTP status errors from core and adds the X
 * fallback and parse errors.
 *
 * X answers a failed call with `application/problem+json`:
 * `{ type, title, detail, status }`, where `type` is a problem URL such as
 * `https://api.x.com/2/problems/resource-not-found` (or `about:blank` for a
 * bare 401/429) and `detail` the message. The spec declares only a
 * `default` error response, so failures map to core's status classes; the
 * problem `type` is the code of an {@link UnknownXError}.
 *
 * A 200 can also carry `errors` beside `data` (a post in a batch lookup
 * that does not exist): that is part of the operation's output.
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
 * Unknown X error -- returned when an error response matches
 * neither an operation's typed errors nor a shared HTTP status class.
 */
export class UnknownXError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownXError>()("UnknownXError", UnknownErrorFields) {}

/** A 2xx response that does not match the operation's output schema. */
export class XParseError
  extends /*@__PURE__*/ Schema.TaggedError<XParseError>()("XParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * An OAuth token refresh made by `Credentials` failed at run time (network
 * error, revoked refresh token, timeout, or `onRefresh` persistence failure).
 */
export class TokenRequestFailed
  extends /*@__PURE__*/ Schema.TaggedError<TokenRequestFailed>()("TokenRequestFailed", {
    message: Schema.String,
    status: /*@__PURE__*/ Schema.optional(Schema.Number),
  }).pipe(Category.withAuthError) {}

/**
 * The errors declared on the X service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`. Today that
 * is each of core's status classes (400, 401, 403, 404, 409, 429, the 5xx ...).
 */
export const XServiceErrors = API_ERRORS;
export type XServiceError = InstanceType<(typeof XServiceErrors)[number]>;
