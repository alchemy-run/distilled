/**
 * SurrealDB Cloud error types -- hand-written.
 *
 * A failure arrives in one of three shapes: the gateway's own
 * `{ success: false, message, code? }`, a relayed `{ code, message }`, or, on
 * the cluster routes, a relayed `{ error: { code, message, trace_id? } }`. The
 * status picks the class, and the body stays on the error, with its
 * `trace_id`.
 *
 * Where a failure means something a caller acts on, a patch under `patches/`
 * types it per operation (`InvalidClusterState`, `ClusterAlreadyExists`,
 * `InvalidInstanceState`, `StorageCoolingOff`, ...). Those classes are exported
 * beside the operations.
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

/** A failure whose HTTP status has no class of its own. `body` is the whole response body. */
export class UnknownSurrealdbCloudError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownSurrealdbCloudError>()(
    "UnknownSurrealdbCloudError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class SurrealdbCloudParseError
  extends /*@__PURE__*/ Schema.TaggedError<SurrealdbCloudParseError>()("SurrealdbCloudParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The sign-in the `fromAccessToken` credentials make failed: the API could
 * not be reached, refused the access token, answered without a session token,
 * or did not answer in time. `status` is the HTTP status, when it answered.
 */
export class TokenRequestFailed
  extends /*@__PURE__*/ Schema.TaggedError<TokenRequestFailed>()("TokenRequestFailed", {
    message: Schema.String,
    status: /*@__PURE__*/ Schema.optional(Schema.Number),
  }).pipe(Category.withAuthError) {}

/**
 * The errors declared on the SurrealDB Cloud service: any operation can return
 * them, and every generated operation lists them as its `serviceErrors`. Each
 * of core's status classes, so a 404 is `NotFound` and a 403 is `Forbidden`
 * also on the operations whose spec lists neither.
 */
export const SurrealdbCloudServiceErrors = API_ERRORS;
export type SurrealdbCloudServiceError = InstanceType<(typeof SurrealdbCloudServiceErrors)[number]>;
