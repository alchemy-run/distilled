/**
 * Pinterest-specific error types.
 *
 * Re-exports the shared HTTP status errors from core and adds the
 * Pinterest fallback and parse errors.
 *
 * Pinterest answers a failed call with `{ code, message }`
 * (`Pinterest.Lib.Error` in the spec), where `code` is a number such as
 * `2` and `message` the reason (`"AdAccount not found."`). The spec
 * declares that body for 400, 401, 403, 404 and 429 on nearly every
 * operation. 400, 403, 404, 409 and 422 are generated per operation as
 * service-local classes with `code` and `message`; 401, 429 and the 5xx
 * map to core's status classes; any other status is an
 * {@link UnknownPinterestError} carrying the `code`.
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
 * Unknown Pinterest error -- returned when an error response matches
 * neither an operation's typed errors nor a shared HTTP status class.
 */
export class UnknownPinterestError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownPinterestError>()(
    "UnknownPinterestError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class PinterestParseError
  extends /*@__PURE__*/ Schema.TaggedError<PinterestParseError>()("PinterestParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the Pinterest service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`. Today that
 * is each of core's status classes (400, 401, 403, 404, 409, 429, the 5xx ...).
 */
export const PinterestServiceErrors = API_ERRORS;
export type PinterestServiceError = InstanceType<(typeof PinterestServiceErrors)[number]>;
