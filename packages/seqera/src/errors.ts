/**
 * Seqera Platform-specific error types.
 *
 * Seqera answers a failure with its HTTP status and `{ "message": ... }`
 * (`ErrorResponse` in the spec), or `{ "msg", "status_code" }` on the GA4GH
 * WES routes. 401 and 403 have an empty body. The protocol maps the status to
 * the operation's declared classes, then core's shared classes, then
 * {@link UnknownSeqeraError}.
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

/** Unknown Seqera error -- returned when nothing else matches the failure. */
export class UnknownSeqeraError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownSeqeraError>()(
    "UnknownSeqeraError",
    UnknownErrorFields,
  ) {}

/** Schema parse error wrapper. */
export class SeqeraParseError
  extends /*@__PURE__*/ Schema.TaggedError<SeqeraParseError>()("SeqeraParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the Seqera service: any operation can return
 * them, and every generated operation lists them as its `serviceErrors`.
 */
export const SeqeraServiceErrors = API_ERRORS;
export type SeqeraServiceError = InstanceType<(typeof SeqeraServiceErrors)[number]>;
