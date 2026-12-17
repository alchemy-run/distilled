/**
 * ClawHub-specific error types.
 *
 * Re-exports the common HTTP errors from core and adds the ClawHub fallback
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

/** Unknown ClawHub error -- returned when nothing else matches a non-5xx failure. */
export class UnknownClawhubError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownClawhubError>()(
    "UnknownClawhubError",
    UnknownErrorFields,
  ) {}

/** Response schema parse error -- raised under `ResponseValidation.strict` or `additionalProperties`. */
export class ClawhubParseError
  extends /*@__PURE__*/ Schema.TaggedError<ClawhubParseError>()("ClawhubParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * Errors declared on the ClawHub service: any operation can return them, and
 * every generated operation lists them as its `serviceErrors`.
 */
export const ClawhubServiceErrors = API_ERRORS;
export type ClawhubServiceError = InstanceType<(typeof ClawhubServiceErrors)[number]>;
