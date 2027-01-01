/**
 * Microsoft Advertising (Bing Ads v13 REST) error types.
 *
 * Re-exports the common HTTP error classes from core and adds the unknown-error
 * and parse-error wrappers. Microsoft Advertising returns structured
 * `ApplicationFault` JSON bodies (`AdApiFaultDetail`, `ApiFaultDetail`,
 * `ApiFault`, `ApiBatchFault`, `EditorialApiFaultDetail`, ...); the protocol
 * extracts the first fault's code/message + `TrackingId`, classifies semantic
 * throttling/auth/server fault codes into core's shared HTTP classes, and
 * falls back to {@link UnknownMicrosoftAdsError} for unmapped statuses.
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
import * as Category from "@distilled.cloud/core/category";
import { API_ERRORS, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";

/**
 * Unknown Microsoft Advertising error -- returned when a failed response's HTTP
 * status has no mapped error class. `code` carries the extracted fault code
 * (`ErrorCode` or numeric `Code`) when present.
 */
export class UnknownMicrosoftAdsError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownMicrosoftAdsError>()(
    "UnknownMicrosoftAdsError",
    UnknownErrorFields,
  ) {}

/** Schema parse error wrapper (raised in validating `ResponseValidation` modes). */
export class MicrosoftAdsParseError
  extends /*@__PURE__*/ Schema.TaggedError<MicrosoftAdsParseError>()("MicrosoftAdsParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on every Microsoft Advertising service: any operation
 * may return any of core's shared HTTP status classes, matched by HTTP status
 * or by `MicrosoftAdsProtocol`'s semantic fault classification.
 */
export const MicrosoftAdsServiceErrors = API_ERRORS;
export type MicrosoftAdsServiceError = InstanceType<(typeof MicrosoftAdsServiceErrors)[number]>;
