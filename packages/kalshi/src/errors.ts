/**
 * Kalshi error types.
 *
 * Re-exports the common HTTP errors from core, plus the unknown-error and
 * parse-error wrappers.
 *
 * Both Kalshi documents answer a failure with one shared body,
 * `{ code, message, details }`, and list only statuses per operation, so the
 * SDK dispatches on the HTTP status and keeps Kalshi's `code` on the error.
 */
export {
  BadGateway,
  BadRequest,
  Conflict,
  ConfigError,
  Forbidden,
  GatewayTimeout,
  InternalServerError,
  NotFound,
  ServiceUnavailable,
  TooManyRequests,
  Unauthorized,
  UnprocessableEntity,
  HTTP_STATUS_MAP,
  DEFAULT_ERRORS,
  API_ERRORS,
} from "@distilled.cloud/core/errors";
import * as Category from "@distilled.cloud/core/category";
import { API_ERRORS, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";

/**
 * Unknown Kalshi error -- returned when a failed response's HTTP status has
 * no mapped error class. `code` is Kalshi's own error code, when the body
 * has one.
 */
export class UnknownKalshiError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownKalshiError>()(
    "UnknownKalshiError",
    UnknownErrorFields,
  ) {}

/** Schema parse error wrapper. */
export class KalshiParseError
  extends /*@__PURE__*/ Schema.TaggedError<KalshiParseError>()("KalshiParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the Kalshi services: any operation can return
 * them, and every generated operation lists them as its `serviceErrors`.
 */
export const KalshiServiceErrors = API_ERRORS;
export type KalshiServiceError = InstanceType<(typeof KalshiServiceErrors)[number]>;
