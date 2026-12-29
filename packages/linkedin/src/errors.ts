/**
 * LinkedIn error types.
 *
 * The REST API answers a failure with Rest.li's error object
 *
 *     { "status": 403, "serviceErrorCode": 100, "code": "ACCESS_DENIED",
 *       "message": "Not enough permissions to access: ..." }
 *
 * and the OAuth 2.0 token endpoint with
 *
 *     { "error": "invalid_request", "error_description": "..." }
 *
 * Both map by status onto the core classes re-exported here: `BadRequest`,
 * `Unauthorized`, `Forbidden`, `NotFound`, `TooManyRequests` and the 5xx
 * family, the last two retryable. The documentation declares no errors per
 * operation, so these are every operation's typed errors.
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
 * A non-2xx, non-5xx status that neither the operation nor the core map
 * covers. `code` is Rest.li's `code` (`ACCESS_DENIED`) or the OAuth
 * endpoint's `error` (`invalid_request`) when the body carries one.
 */
export class UnknownLinkedInError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownLinkedInError>()(
    "UnknownLinkedInError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class LinkedInParseError
  extends /*@__PURE__*/ Schema.TaggedError<LinkedInParseError>()("LinkedInParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the LinkedIn service: any operation can return
 * them, and every generated operation lists them as its `serviceErrors`.
 * Today that is each of core's status classes (401, 403, 404, 429, the
 * 5xx ...).
 */
export const LinkedInServiceErrors = API_ERRORS;
export type LinkedInServiceError = InstanceType<(typeof LinkedInServiceErrors)[number]>;
