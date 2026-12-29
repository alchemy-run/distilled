/**
 * Dropbox error types -- hand-written.
 *
 * Re-exports the common HTTP errors from core and adds the Dropbox fallback
 * errors. Each generated service module also defines the per-status classes
 * its operations declare (`BadRequest` for Dropbox's text/plain 400,
 * `Forbidden`, `Conflict` for an endpoint-specific 409
 * `{ error_summary, error: { ".tag" } }`); those share `_tag`s with the core
 * classes here, so `catchTag` works against either.
 */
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

/** Unknown Dropbox error -- returned when nothing else matches the failure. */
export class UnknownDropboxError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownDropboxError>()(
    "UnknownDropboxError",
    UnknownErrorFields,
  ) {}

/** A 2xx body that does not match the operation's output schema (validating modes). */
export class DropboxParseError
  extends /*@__PURE__*/ Schema.TaggedError<DropboxParseError>()("DropboxParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The refresh-token request the credentials make failed: Dropbox could not
 * be reached, refused the app key, app secret or refresh token (`400
 * invalid_grant` for a revoked token), answered with something that is not
 * a token, or did not answer in time. `status` is the token endpoint's HTTP
 * status, when it answered. It is a failure of a request at run time, so it
 * is not a `ConfigError`.
 */
export class TokenRequestFailed
  extends /*@__PURE__*/ Schema.TaggedError<TokenRequestFailed>()("TokenRequestFailed", {
    message: Schema.String,
    status: /*@__PURE__*/ Schema.optional(Schema.Number),
  }).pipe(Category.withAuthError) {}

/**
 * The errors declared on the Dropbox service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`. Each of
 * core's status classes: the protocol builds the one for a failed response's
 * status when the operation's own classes do not match.
 */
export const DropboxServiceErrors = API_ERRORS;
export type DropboxServiceError = InstanceType<(typeof DropboxServiceErrors)[number]>;
