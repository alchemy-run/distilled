/**
 * Snapchat-specific error types.
 *
 * Re-exports the shared HTTP status errors from core and adds the Snapchat
 * fallback and parse errors.
 *
 * The Conversions API answers a failed call with the same body as a
 * successful one, `{ status: "INVALID", reason }` (`EventResponse` in the
 * spec), and sometimes `errors: { codes, error_msgs }`. For example, a bad
 * token gets 401 `{"status":"INVALID","reason":"Invalid access token"}`.
 * The protocol reads `reason` as the message. 401, 429 and the 5xx map to
 * core's status classes; any other status is an
 * {@link UnknownSnapchatError}.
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
 * Unknown Snapchat error -- returned when an error response matches neither
 * an operation's typed errors nor a shared HTTP status class.
 */
export class UnknownSnapchatError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownSnapchatError>()(
    "UnknownSnapchatError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class SnapchatParseError
  extends /*@__PURE__*/ Schema.TaggedError<SnapchatParseError>()("SnapchatParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the Snapchat services: any operation can return
 * them, and every generated operation lists them as its `serviceErrors`.
 * Today that is each of core's status classes (400, 401, 403, 404, 409, 429,
 * the 5xx ...).
 */
export const SnapchatServiceErrors = API_ERRORS;
export type SnapchatServiceError = InstanceType<(typeof SnapchatServiceErrors)[number]>;
