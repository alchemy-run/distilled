/**
 * Radar-specific error types.
 *
 * Radar answers a failure with the HTTP status and a `meta` object that
 * repeats the status as `code`, with a `message` and, for an invalid
 * parameter, its name as `param`
 * (https://docs.radar.com/api/fundamentals.md#errors):
 *
 *   { "meta": { "code": 400, "param": "latitude", "message": "latitude: Invalid latitude. ..." } }
 *
 * The protocol reads `meta.message` as the message and maps the status to
 * core's shared classes (400, 401, 403, 404, 409, 429, 5xx) or to the two
 * classes below; the whole body is on each error's `body`.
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
import { applyErrorMatchers } from "@distilled.cloud/core/trait";

/**
 * HTTP 402 -- the organization is disabled, its usage is exceeded, or the
 * operation isn't included in its plan (fundamentals.md, "Status codes";
 * route matching, route optimization and address validation document it as
 * "Your plan doesn't include ..."). Core has no class for the status.
 */
export class PaymentRequired
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<PaymentRequired>()("PaymentRequired", {
      message: Schema.String,
    }).pipe(Category.withQuotaError),
    [{ status: 402 }],
  ) {}

/**
 * HTTP 451 -- a location update from a country that the project's country
 * allowlist or blocklist excludes (fundamentals.md, "Status codes"; Track).
 * Core has no class for the status.
 */
export class UnavailableForLegalReasons
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<UnavailableForLegalReasons>()("UnavailableForLegalReasons", {
      message: Schema.String,
    }),
    [{ status: 451 }],
  ) {}

/**
 * A geolocation token that `GeolocationToken.verify` refused: malformed,
 * not HS256, a signature that doesn't verify under the JWT secret key,
 * expired, or for another user, product, transaction or environment.
 */
export class InvalidGeolocationToken
  extends /*@__PURE__*/ Schema.TaggedError<InvalidGeolocationToken>()("InvalidGeolocationToken", {
    message: Schema.String,
    cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }).pipe(Category.withAuthError) {}

/** Unknown Radar error -- returned when nothing else matches the failure. */
export class UnknownRadarError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownRadarError>()(
    "UnknownRadarError",
    UnknownErrorFields,
  ) {}

/** Schema parse error wrapper. */
export class RadarParseError
  extends /*@__PURE__*/ Schema.TaggedError<RadarParseError>()("RadarParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the Radar service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`. Each of
 * core's status classes, {@link PaymentRequired} for 402 and
 * {@link UnavailableForLegalReasons} for 451.
 */
export const RadarServiceErrors = [
  ...API_ERRORS,
  PaymentRequired,
  UnavailableForLegalReasons,
] as const;
export type RadarServiceError = InstanceType<(typeof RadarServiceErrors)[number]>;
