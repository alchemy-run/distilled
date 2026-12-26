/**
 * X Money error types.
 *
 * Re-exports the shared HTTP status errors from core and adds the X Money
 * fallback and parse errors.
 *
 * X Money answers a failed call with `{ code, message }`, where `code` is a
 * stable value such as `INVALID_REQUEST`, `IDEMPOTENCY_CONFLICT` or
 * `NOT_FOUND` (https://api.money.x.com/docs/errors) and the HTTP status
 * carries the category: 400, 401, 404, 409, 429 or 500. Failures map to
 * core's status classes; `code` is the code of an {@link UnknownXMoneyError}.
 *
 * A declined create is not an error: it returns `200` with the payment in
 * `DECLINED` and the cause in `last_error`.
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
 * Unknown X Money error -- returned when an error response matches
 * neither an operation's typed errors nor a shared HTTP status class.
 */
export class UnknownXMoneyError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownXMoneyError>()(
    "UnknownXMoneyError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class XMoneyParseError
  extends /*@__PURE__*/ Schema.TaggedError<XMoneyParseError>()("XMoneyParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the X Money service: any operation can return
 * them, and every generated operation lists them as its `serviceErrors`.
 */
export const XMoneyServiceErrors = API_ERRORS;
export type XMoneyServiceError = InstanceType<(typeof XMoneyServiceErrors)[number]>;
