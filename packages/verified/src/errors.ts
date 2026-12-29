export {
  API_ERRORS,
  BadGateway,
  BadRequest,
  Conflict,
  ConfigError,
  DEFAULT_ERRORS,
  Forbidden,
  GatewayTimeout,
  HTTP_STATUS_MAP,
  InternalServerError,
  Locked,
  NotFound,
  ServiceUnavailable,
  TooManyRequests,
  Unauthorized,
  UnprocessableEntity,
} from "@distilled.cloud/core/errors";
export type { DefaultErrors } from "@distilled.cloud/core/errors";

import * as Category from "@distilled.cloud/core/category";
import { API_ERRORS, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";

/** A failed response nothing else matched. */
export class UnknownVerifiedError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownVerifiedError>()(
    "UnknownVerifiedError",
    UnknownErrorFields,
  ) {}

/** A 2xx body that does not match the operation's output schema. */
export class VerifiedParseError
  extends /*@__PURE__*/ Schema.TaggedError<VerifiedParseError>()("VerifiedParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The login the credentials make (`fromPassword`) failed: Verified could
 * not be reached, refused the email and password, answered with something
 * that is not a token, or did not answer in time. `status` is the login
 * endpoint's HTTP status, when it answered. It is a failure of a request
 * at run time, so it is not a `ConfigError`.
 */
export class TokenRequestFailed
  extends /*@__PURE__*/ Schema.TaggedError<TokenRequestFailed>()("TokenRequestFailed", {
    message: Schema.String,
    status: /*@__PURE__*/ Schema.optional(Schema.Number),
  }).pipe(Category.withAuthError) {}

/**
 * The errors declared on the Verified service: any operation can return
 * them, and every generated operation lists them as its `serviceErrors`.
 * Each of core's status classes: the protocol builds the one for a failed
 * response's status when the operation's own classes do not match.
 */
export const VerifiedServiceErrors = API_ERRORS;
export type VerifiedServiceError = InstanceType<(typeof VerifiedServiceErrors)[number]>;
