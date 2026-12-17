/**
 * Viber-specific error types.
 *
 * Viber answers every call with HTTP 200 and `{ status, status_message }`:
 * `status` 0 is success, any other value a failure, from the error codes
 * table of the reference
 * (https://developers.viber.com/docs/api/rest-bot-api/#error-codes):
 * 1 `invalidUrl`, 2 `invalidAuthToken`, 3 `badData`, 4 `missingData`,
 * 5 `receiverNotRegistered`, 6 `receiverNotSubscribed`, ... 12
 * `tooManyRequests`, ... 24 `noBalance`, and any other value a general
 * error. The protocol fails a call with `status` 2 with core's
 * `Unauthorized`, one with `status` 12 with core's `TooManyRequests` (which
 * the default retry policy retries), and any other with {@link ViberError},
 * which carries the code. A non-2xx answer (a 404 for a method Viber does
 * not know) maps through core's status classes.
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

/**
 * A call Viber refused: its answer had a `status` other than 0. `status` is
 * the code from the reference's error codes table (6
 * `receiverNotSubscribed`, 10 `webhookNotSet`, ...), `message` Viber's
 * `status_message`, and `body` the whole answer.
 */
export class ViberError
  extends /*@__PURE__*/ Schema.TaggedError<ViberError>()("ViberError", {
    status: Schema.Number,
    message: Schema.String,
    body: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }) {}

/** Unknown Viber error -- returned when nothing else matches the failure. */
export class UnknownViberError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownViberError>()(
    "UnknownViberError",
    UnknownErrorFields,
  ) {}

/** Schema parse error wrapper. */
export class ViberParseError
  extends /*@__PURE__*/ Schema.TaggedError<ViberParseError>()("ViberParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the Viber service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`. Today
 * that is each of core's status classes (400, 401, 403, 404, 409, 429, the
 * 5xx ...); {@link ViberError} comes from the protocol.
 */
export const ViberServiceErrors = API_ERRORS;
export type ViberServiceError = InstanceType<(typeof ViberServiceErrors)[number]>;
