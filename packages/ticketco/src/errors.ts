/**
 * TicketCo-specific error types.
 *
 * TicketCo answers a failure with its HTTP status and a JSON:API error
 * document, `{ "errors": [{ "status", "code", "title", "detail",
 * "source": { "pointer" }, "meta" }] }`
 * (https://ticketco.events/docs/api/index.html, every document's error
 * responses). The protocol reads the first error's `code` as the code and
 * its `detail` (else `title`) as the message, and maps the status to the
 * operation's declared classes, then core's shared classes, then
 * {@link UnknownTicketCoError}.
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

/** Unknown TicketCo error -- returned when nothing else matches a non-5xx failure. */
export class UnknownTicketCoError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownTicketCoError>()(
    "UnknownTicketCoError",
    UnknownErrorFields,
  ) {}

/** Response schema parse error -- raised under `ResponseValidation.strict` or `additionalProperties`. */
export class TicketCoParseError
  extends /*@__PURE__*/ Schema.TaggedError<TicketCoParseError>()("TicketCoParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * Errors declared on the TicketCo service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`.
 */
export const TicketCoServiceErrors = API_ERRORS;
export type TicketCoServiceError = InstanceType<(typeof TicketCoServiceErrors)[number]>;
