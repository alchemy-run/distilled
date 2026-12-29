/**
 * GitLab-specific error types.
 *
 * GitLab answers a failure with the HTTP status and a JSON body
 * (https://docs.gitlab.com/api/rest/troubleshooting/#status-codes):
 * `{ "message": "404 Project Not Found" }`, `{ "message": { "name": ["has
 * already been taken"] } }` for a validation failure, or `{ "error":
 * "invalid_token", "error_description": ... }` from the OAuth layer. 401 for
 * a missing or invalid token, 403 for a token without the scope, 404 for a
 * resource that does not exist or that the caller cannot see, 409 for a
 * conflict, 422 for a request GitLab cannot process, 429 for a rate limit.
 * The protocol maps the status to core's shared classes, which carry the
 * body's message as their message and the whole body as `body`.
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

/** Unknown GitLab error -- returned when nothing else matches the failure. */
export class UnknownGitLabError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownGitLabError>()(
    "UnknownGitLabError",
    UnknownErrorFields,
  ) {}

/** Schema parse error wrapper. */
export class GitLabParseError
  extends /*@__PURE__*/ Schema.TaggedError<GitLabParseError>()("GitLabParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the GitLab service: any operation can return
 * them, and every generated operation lists them as its `serviceErrors`.
 * Today that is each of core's status classes (400, 401, 403, 404, 409,
 * 422, 429, the 5xx ...).
 */
export const GitLabServiceErrors = API_ERRORS;
export type GitLabServiceError = InstanceType<(typeof GitLabServiceErrors)[number]>;
