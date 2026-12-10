/**
 * Boat-specific error types.
 *
 * Re-exports the common HTTP errors from core and adds the Boat fallback
 * errors. Note the generated service module additionally defines its own
 * per-status matcher classes (BadRequest/NotFound/...) for the statuses each
 * operation declares -- those share `_tag`s with the core classes here, so
 * `catchTag` works against either.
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

/** Unknown Boat error -- returned when nothing else matches the failure. */
export class UnknownBoatError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownBoatError>()(
    "UnknownBoatError",
    UnknownErrorFields,
  ) {}

/** Schema parse error wrapper. */
export class BoatParseError
  extends /*@__PURE__*/ Schema.TaggedError<BoatParseError>()("BoatParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the Boat service: any operation can return them, and
 * every generated operation lists them as its `serviceErrors`. Today that is
 * each of core's status classes (401, 403, 404, 429, the 5xx ...).
 */
export const BoatServiceErrors = API_ERRORS;
export type BoatServiceError = InstanceType<(typeof BoatServiceErrors)[number]>;

/** A webhook delivery whose signature doesn't match the secret, or that is too old. */
export class BoatWebhookSignatureError
  extends /*@__PURE__*/ Schema.TaggedError<BoatWebhookSignatureError>()(
    "BoatWebhookSignatureError",
    {
      message: Schema.String,
      cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
    },
  ).pipe(Category.withAuthError) {}
