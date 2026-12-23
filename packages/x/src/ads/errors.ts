/**
 * X Ads API v12 error types.
 *
 * Failures arrive as `{ "errors": [{ "code": "INVALID_PARAMETER", "message": "...",
 * "parameter": "...", "details": "...", "value": "..." }], "request": { ... } }`
 * (documented at https://docs.x.com/x-ads-api/fundamentals/error-codes-and-responses.md).
 *
 * Core status classes (`BadRequest`, `Unauthorized`, `Forbidden`, `NotFound`,
 * `Locked`, `TooManyRequests`, `InternalServerError`, `ServiceUnavailable`,
 * `GatewayTimeout`, ...) cover HTTP statuses, while X Ads-specific classes in
 * {@link XAdsServiceErrors} match well-known CAPS_CASE wire error codes and
 * HTTP 405 `METHOD_NOT_ALLOWED`.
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
import { API_ERRORS, ResponseErrorFields, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import { applyErrorMatchers } from "@distilled.cloud/core/trait";

const XAdsErrorDetailFields = {
  message: Schema.String,
  parameter: /*@__PURE__*/ Schema.optional(Schema.String),
  details: /*@__PURE__*/ Schema.optional(Schema.String),
  value: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  ...ResponseErrorFields,
};

/**
 * HTTP 401 `UNAUTHORIZED_ACCESS` -- credentials lack access to the account or
 * OAuth signature verification failed.
 */
export class UnauthorizedAccess
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<UnauthorizedAccess>()(
      "UnauthorizedAccess",
      XAdsErrorDetailFields,
    ).pipe(Category.withAuthError),
    [{ status: 401, body: { "/errors/0/code": "UNAUTHORIZED_ACCESS" } }],
  ) {}

/**
 * HTTP 401 `EXPIRED_TIMESTAMP` -- the OAuth 1.0a request timestamp fell outside
 * X Ads' accepted clock-skew window.
 */
export class ExpiredTimestamp
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ExpiredTimestamp>()(
      "ExpiredTimestamp",
      XAdsErrorDetailFields,
    ).pipe(Category.withAuthError),
    [{ status: 401, body: { "/errors/0/code": "EXPIRED_TIMESTAMP" } }],
  ) {}

/**
 * HTTP 400 `INVALID_PARAMETER` -- a request parameter failed validation
 * (`parameter`, `details`, and `value` name the offending field).
 */
export class InvalidParameter
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<InvalidParameter>()(
      "InvalidParameter",
      XAdsErrorDetailFields,
    ).pipe(Category.withBadRequestError),
    [{ status: 400, body: { "/errors/0/code": "INVALID_PARAMETER" } }],
  ) {}

/**
 * HTTP 400 `MISSING_PARAMETER` -- a required request parameter was omitted.
 */
export class MissingParameter
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<MissingParameter>()(
      "MissingParameter",
      XAdsErrorDetailFields,
    ).pipe(Category.withBadRequestError),
    [{ status: 400, body: { "/errors/0/code": "MISSING_PARAMETER" } }],
  ) {}

/**
 * HTTP 405 `METHOD_NOT_ALLOWED` -- the HTTP verb is not supported for this route.
 */
export class MethodNotAllowed
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<MethodNotAllowed>()("MethodNotAllowed", {
      message: Schema.String,
      ...ResponseErrorFields,
    }).pipe(Category.withBadRequestError),
    [{ status: 405 }],
  ) {}

/**
 * A non-2xx, non-5xx status that neither the operation nor the service error
 * classes cover. `code` carries `errors[0].code` when present.
 */
export class UnknownXAdsError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownXAdsError>()(
    "UnknownXAdsError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class XAdsParseError
  extends /*@__PURE__*/ Schema.TaggedError<XAdsParseError>()("XAdsParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * Errors declared on the X Ads service: every generated operation lists them
 * as its `serviceErrors`.
 */
export const XAdsServiceErrors = [
  ...API_ERRORS,
  UnauthorizedAccess,
  ExpiredTimestamp,
  InvalidParameter,
  MissingParameter,
  MethodNotAllowed,
] as const;

export type XAdsServiceError = InstanceType<(typeof XAdsServiceErrors)[number]>;
