/**
 * Telegram-specific error types.
 *
 * The Bot API answers a failure with `{ ok: false, error_code, description }`
 * and the HTTP status `error_code` names (400 "Bad Request: chat not found",
 * 401, 403 "Forbidden: bot was blocked by the user", 409, 429, ...). The
 * protocol maps the status to core's shared classes, which carry the
 * `description` as their message and the whole envelope as `body`.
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

/** Unknown Telegram error -- returned when nothing else matches the failure. */
export class UnknownTelegramError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownTelegramError>()(
    "UnknownTelegramError",
    UnknownErrorFields,
  ) {}

/** Schema parse error wrapper. */
export class TelegramParseError
  extends /*@__PURE__*/ Schema.TaggedError<TelegramParseError>()("TelegramParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the Telegram service: any operation can return
 * them, and every generated operation lists them as its `serviceErrors`.
 * Today that is each of core's status classes (400, 401, 403, 404, 409,
 * 429, the 5xx ...).
 */
export const TelegramServiceErrors = API_ERRORS;
export type TelegramServiceError = InstanceType<(typeof TelegramServiceErrors)[number]>;
