/**
 * Meta Threads error types.
 *
 * Failures arrive as the Graph API error object
 *
 *     { "error": { "message": "...", "type": "OAuthException", "code": 190,
 *                  "error_subcode": 463, "fbtrace_id": "..." } }
 *
 * and map by status onto the core classes re-exported here: `BadRequest`,
 * `Unauthorized`, `Forbidden`, `NotFound`, `TooManyRequests` and the 5xx
 * family, the last two retryable. The Threads API documentation declares no
 * errors, so these are every operation's typed errors.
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
 * covers. `code` is the Graph API's numeric `error.code` when the body
 * carries one.
 */
export class UnknownMetaThreadsError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownMetaThreadsError>()(
    "UnknownMetaThreadsError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class MetaThreadsParseError
  extends /*@__PURE__*/ Schema.TaggedError<MetaThreadsParseError>()("MetaThreadsParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the Meta Threads service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`. Today that
 * is each of core's status classes (401, 403, 404, 429, the 5xx ...).
 */
export const MetaThreadsServiceErrors = API_ERRORS;
export type MetaThreadsServiceError = InstanceType<(typeof MetaThreadsServiceErrors)[number]>;
