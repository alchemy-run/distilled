/**
 * Shotstack-specific error types.
 *
 * Re-exports the common HTTP errors from core and adds the Shotstack fallback
 * and parse errors.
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

/** Unknown Shotstack error -- returned when nothing else matches the failure. */
export class UnknownShotstackError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownShotstackError>()(
    "UnknownShotstackError",
    UnknownErrorFields,
  ) {}

/** Schema parse error raised when a 2xx response fails validation. */
export class ShotstackParseError
  extends /*@__PURE__*/ Schema.TaggedError<ShotstackParseError>()("ShotstackParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the Shotstack services: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`.
 */
export const ShotstackServiceErrors = API_ERRORS;
export type ShotstackServiceError = InstanceType<(typeof ShotstackServiceErrors)[number]>;
