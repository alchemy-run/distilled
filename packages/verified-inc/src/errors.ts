/**
 * Verified Inc-specific error types.
 *
 * Verified Inc answers an application failure with the HTTP status and a
 * body whose `data` holds a Verified error code when one applies
 * (https://docs.verified.inc/reference/api/errors.md#application-errors):
 *
 *   { "name": "BadRequest", "message": "...", "code": 400, "className": "bad-request",
 *     "data": { "errorCode": "OCE011", "additionalInputs": ["birthDate", "ssn4"] } }
 *
 * Each documented error code is its own class on the operations that return
 * it, generated from the errors page. The protocol reads `message` as the
 * message, the declared fields of a class from `data`, and maps any other
 * status to core's shared classes or to {@link ApiKeyUsedClientSide}.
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
 * HTTP 418 -- Verified Inc's firewall blocked the request because the API
 * key was used client side, from a browser or an app
 * (errors.md, "API Key Used Client Side"). Call the API only from a server.
 * Core has no class for the status.
 */
export class ApiKeyUsedClientSide
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ApiKeyUsedClientSide>()("ApiKeyUsedClientSide", {
      message: Schema.String,
    }).pipe(Category.withAuthError),
    [{ status: 418 }],
  ) {}

/** Unknown Verified Inc error -- returned when nothing else matches the failure. */
export class UnknownVerifiedIncError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownVerifiedIncError>()(
    "UnknownVerifiedIncError",
    UnknownErrorFields,
  ) {}

/** Schema parse error wrapper. */
export class VerifiedIncParseError
  extends /*@__PURE__*/ Schema.TaggedError<VerifiedIncParseError>()("VerifiedIncParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the Verified Inc service: any operation can return
 * them, and every generated operation lists them as its `serviceErrors`.
 * Each of core's status classes (the firewall answers `403` for a blocked
 * request and `429` for a high request volume), and
 * {@link ApiKeyUsedClientSide} for `418`.
 */
export const VerifiedIncServiceErrors = [...API_ERRORS, ApiKeyUsedClientSide] as const;
export type VerifiedIncServiceError = InstanceType<(typeof VerifiedIncServiceErrors)[number]>;
