/**
 * RunReveal-specific error types.
 *
 * RunReveal answers a failure with its HTTP status and
 * `{ "success": false, "error": "<message>", "errorCode": "<code>" }`
 * (https://docs.runreveal.com/api-reference#responses). The protocol reads
 * `error` as the message and `errorCode` as the code, and maps the status to
 * core's shared classes, then {@link UnknownRunRevealError}.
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

/** Unknown RunReveal error -- returned when nothing else matches a non-5xx failure. */
export class UnknownRunRevealError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownRunRevealError>()(
    "UnknownRunRevealError",
    UnknownErrorFields,
  ) {}

/** Response schema parse error -- raised under `ResponseValidation.strict` or `additionalProperties`. */
export class RunRevealParseError
  extends /*@__PURE__*/ Schema.TaggedError<RunRevealParseError>()("RunRevealParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * Errors declared on the RunReveal service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`.
 */
export const RunRevealServiceErrors = API_ERRORS;
export type RunRevealServiceError = InstanceType<(typeof RunRevealServiceErrors)[number]>;
