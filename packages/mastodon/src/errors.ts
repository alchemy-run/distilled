/**
 * Mastodon-specific error types.
 *
 * Mastodon answers a failure with `{ "error": "<message>" }` (and an
 * `error_description` from the OAuth endpoints) and the HTTP status
 * (https://docs.joinmastodon.org/entities/Error/): 401 for a missing or
 * invalid token, 403 for a token without the scope, 404 "Record not found",
 * 422 "Validation failed: ...", 429 for a rate limit, 503 while the server
 * is unavailable. The protocol maps the status to core's shared classes,
 * which carry `error` as their message and the whole body as `body`.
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
export type { DefaultErrors } from "@distilled.cloud/core/errors";

import * as Category from "@distilled.cloud/core/category";
import { API_ERRORS, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";

/** Unknown Mastodon error -- returned when nothing else matches the failure. */
export class UnknownMastodonError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownMastodonError>()(
    "UnknownMastodonError",
    UnknownErrorFields,
  ) {}

/** Schema parse error wrapper. */
export class MastodonParseError
  extends /*@__PURE__*/ Schema.TaggedError<MastodonParseError>()("MastodonParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the Mastodon service: any operation can return
 * them, and every generated operation lists them as its `serviceErrors`.
 * Today that is each of core's status classes (400, 401, 403, 404, 422,
 * 429, the 5xx ...).
 */
export const MastodonServiceErrors = API_ERRORS;
export type MastodonServiceError = InstanceType<(typeof MastodonServiceErrors)[number]>;
