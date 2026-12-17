/**
 * LINE-specific error types.
 *
 * Re-exports the shared HTTP status errors from core and adds the LINE
 * fallback and parse errors.
 *
 * The Messaging API and its companions answer a failed call with
 * `{ message, details? }` (`ErrorResponse` in the documents); the Channel
 * Access Token API with `{ error, error_description? }`. The statuses each
 * document declares per operation (400, 403, 404, 409, 422) are generated
 * as service-local classes; 401, 429 and the 5xx map to core's status
 * classes; any other status is an {@link UnknownLineError}.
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
 * Unknown LINE error -- returned when an error response matches neither an
 * operation's typed errors nor a shared HTTP status class.
 */
export class UnknownLineError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownLineError>()(
    "UnknownLineError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class LineParseError
  extends /*@__PURE__*/ Schema.TaggedError<LineParseError>()("LineParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the LINE services: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`. Today that
 * is each of core's status classes (400, 401, 403, 404, 409, 429, the 5xx ...).
 */
export const LineServiceErrors = API_ERRORS;
export type LineServiceError = InstanceType<(typeof LineServiceErrors)[number]>;
