/**
 * E2B-specific error types.
 *
 * Re-exports the common HTTP errors from core and adds the unknown-error
 * and parse-error wrappers. The control plane and envd both fail with a
 * `{ code, message }` body (Connect errors use a string `code` such as
 * `not_found`), and no operation narrows which statuses it produces, so the
 * SDK dispatches on the status (the classes here) and carries the body's
 * `code` through on {@link UnknownE2BError}. Specific failures alchemy
 * branches on are typed with patches.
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
import * as Category from "@distilled.cloud/core/category";
import type {
  BadRequest as CoreBadRequest,
  Conflict as CoreConflict,
  DefaultErrors as CoreDefaultErrors,
  Forbidden as CoreForbidden,
  Locked as CoreLocked,
  NotFound as CoreNotFound,
  UnprocessableEntity as CoreUnprocessableEntity,
} from "@distilled.cloud/core/errors";
import { API_ERRORS, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";

/** Unknown E2B error -- a failed response whose status has no mapped error class. */
export class UnknownE2BError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownE2BError>()(
    "UnknownE2BError",
    UnknownErrorFields,
  ) {}

/** Schema parse error wrapper. */
export class E2BParseError
  extends /*@__PURE__*/ Schema.TaggedError<E2BParseError>()("E2BParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The sandbox is paused or no longer exists: envd calls through E2B's proxy
 * answer 502 ("The sandbox was not found"; through a Cloudflare Worker,
 * Cloudflare's "error code: 502"). Resume a paused sandbox
 * (`sandboxes.connectSandbox`) before calling envd; retrying won't help, so
 * it is a conflict, not a server error. The generated envd
 * operations carry the same tag; this class is the streaming calls' copy.
 */
export class SandboxNotRunning
  extends /*@__PURE__*/ Schema.TaggedError<SandboxNotRunning>()("SandboxNotRunning", {
    code: Schema.Number,
    message: Schema.String,
  }).pipe(Category.withConflictError) {}

/** Errors any E2B operation may surface in addition to the shared HTTP status errors. */
export type ClientErrors = UnknownE2BError | E2BParseError;

/** Default E2B operation errors: any documented status can come back from any call. */
export type DefaultErrors =
  | CoreDefaultErrors
  | CoreBadRequest
  | CoreForbidden
  | CoreNotFound
  | CoreConflict
  | CoreUnprocessableEntity
  | CoreLocked
  | ClientErrors;

/**
 * The errors declared on the E2B service: any operation can return them, and
 * every generated operation lists them as its `serviceErrors`. Today that is
 * each of core's status classes (401, 403, 404, 429, the 5xx ...).
 */
export const E2BServiceErrors = API_ERRORS;
export type E2BServiceError = InstanceType<(typeof E2BServiceErrors)[number]>;

/** A webhook delivery whose signature doesn't match the secret, or that is too old. */
export class E2BWebhookSignatureError
  extends /*@__PURE__*/ Schema.TaggedError<E2BWebhookSignatureError>()("E2BWebhookSignatureError", {
    message: Schema.String,
    cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }).pipe(Category.withAuthError) {}
