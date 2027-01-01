/**
 * Keenable error types -- hand-written.
 *
 * A failure is `{ error, message, type, code, fix, docs_url, retryable,
 * request_id }` (https://docs.keenable.ai/errors). The status picks the class;
 * `code` tells failures of one status apart and is on the error's `body`.
 * The 402, 413 and 451 classes core lacks are generated beside the operations
 * that declare them.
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

/** A failure whose HTTP status has no class of its own. `body` is the whole response body. */
export class UnknownKeenableError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownKeenableError>()(
    "UnknownKeenableError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class KeenableParseError
  extends /*@__PURE__*/ Schema.TaggedError<KeenableParseError>()("KeenableParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/** The errors any Keenable operation can return: core's status classes. */
export const KeenableServiceErrors = API_ERRORS;
export type KeenableServiceError = InstanceType<(typeof KeenableServiceErrors)[number]>;
