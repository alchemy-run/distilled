/**
 * TikTok Business error types.
 *
 * Every response is the envelope
 *
 *     { "code": 40002, "message": "...", "request_id": "...", "data": {} }
 *
 * and its `code` decides the outcome, usually with HTTP 200: `0` (and
 * `20001`, partially successful) is a success, any other code a failure
 * (https://business-api.tiktok.com/portal/docs/return-codes/v2.0). The
 * protocol raises a failed code as one of core's classes re-exported here
 * when the code has that meaning, else as {@link TiktokBusinessError}
 * carrying the code:
 *
 *  - rate limits (40016, 40100, 40132, 40133): `TooManyRequests`, retried
 *  - a missing, invalid or expired access token (40102, 40104, 40105):
 *    `Unauthorized`
 *  - TikTok-side failures (50000, 50002, 51305): `InternalServerError`,
 *    retried; maintenance (60001): `ServiceUnavailable`, retried
 *
 * A non-2xx response (a gateway in front of the API) maps by status onto
 * the same core classes.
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
 * A failed return code with no core class of its own: a parameter error
 * (40002), no permission (40001), an advertiser that does not exist
 * (40300), and the rest of TikTok's return codes. `code` is the return
 * code, `requestId` the response's `request_id` (quote it to TikTok
 * support).
 */
export class TiktokBusinessError
  extends /*@__PURE__*/ Schema.TaggedError<TiktokBusinessError>()("TiktokBusinessError", {
    code: Schema.Number,
    message: Schema.String,
    requestId: /*@__PURE__*/ Schema.optional(Schema.String),
  }) {}

/**
 * A non-2xx, non-5xx status that neither the operation nor the core map
 * covers.
 */
export class UnknownTiktokBusinessError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownTiktokBusinessError>()(
    "UnknownTiktokBusinessError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class TiktokBusinessParseError
  extends /*@__PURE__*/ Schema.TaggedError<TiktokBusinessParseError>()("TiktokBusinessParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the TikTok Business service: any operation can
 * return them, and every generated operation lists them as its
 * `serviceErrors`. Today that is each of core's status classes (401, 403,
 * 404, 429, the 5xx ...).
 */
export const TiktokBusinessServiceErrors = API_ERRORS;
export type TiktokBusinessServiceError = InstanceType<(typeof TiktokBusinessServiceErrors)[number]>;
