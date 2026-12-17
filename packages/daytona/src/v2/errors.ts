/**
 * Daytona-specific error types.
 *
 * Every Daytona v2 failure carries the `ErrorBody` / `ErrorEnvelope` JSON
 * envelope `{ code, message, source, trace_id?, ...extras }`, where `code` is
 * a stable machine-readable error code. Three kinds of class read it:
 *
 *   * an operation's own errors, generated from the spec's
 *     `x-daytona-error-codes` catalog for the codes its error responses cite
 *     (`scripts/convert.ts`), matched by status and `code`;
 *   * the service errors here ({@link DaytonaServiceErrors}), which any
 *     operation can return: the regional router's and the sandbox proxy's
 *     codes (`router-errors.json`, `proxy-errors.json` in the spec mirror),
 *     the 501 plane-routing codes, and a class per HTTP status the contract's
 *     `x-daytona-generic-codes` declares;
 *   * {@link UnknownDaytonaError} for any other non-5xx failure.
 */
export {
  API_ERRORS,
  BadGateway,
  BadRequest,
  ConfigError,
  Conflict,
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
import {
  API_ERRORS,
  DurationSchema,
  ResponseErrorFields,
  UnknownErrorFields,
} from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import { applyErrorMatchers } from "@distilled.cloud/core/trait";

/**
 * Unknown Daytona error -- a non-5xx failure that matches neither the
 * operation's errors nor a service error. Carries the status, the envelope's
 * `code` and `message`, and the raw body.
 */
export class UnknownDaytonaError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownDaytonaError>()(
    "UnknownDaytonaError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class DaytonaParseError
  extends /*@__PURE__*/ Schema.TaggedError<DaytonaParseError>()("DaytonaParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The JWT token exchange the credentials make (`POST /auth/token`) failed:
 * Daytona could not be reached, refused the sign-in token, answered with
 * something that is not a token, or did not answer in time. `status` is the
 * token endpoint's HTTP status, when it answered. It is a failure of a
 * request at run time, so it is not a `ConfigError`.
 */
export class TokenRequestFailed
  extends /*@__PURE__*/ Schema.TaggedError<TokenRequestFailed>()("TokenRequestFailed", {
    message: Schema.String,
    status: /*@__PURE__*/ Schema.optional(Schema.Number),
  }).pipe(Category.withAuthError) {}

/** The envelope fields every Daytona error carries besides `code`. */
const EnvelopeFields = {
  message: Schema.String,
  /** The service that produced the error (`DAYTONA_API`, `DAYTONA_ROUTER`, ...). */
  source: /*@__PURE__*/ Schema.optional(Schema.String),
  /** The trace ID to quote when contacting Daytona support. */
  trace_id: /*@__PURE__*/ Schema.optional(/*@__PURE__*/ Schema.NullOr(Schema.String)),
  ...ResponseErrorFields,
};

/** {@link EnvelopeFields} plus the server's retry hint, for errors that are retried. */
const RetryableEnvelopeFields = {
  ...EnvelopeFields,
  retryAfter: /*@__PURE__*/ Schema.optional(DurationSchema),
};

// ============================================================================
// HTTP status classes core does not have
// ============================================================================
//
// `x-daytona-generic-codes` in both OpenAPI documents (and `generic` in
// router-errors.json) lists the HTTP statuses any Daytona response can carry
// with a generic code. Core's API_ERRORS covers 400, 401, 403, 404, 408,
// 409, 422, 423, 429 and the 5xx; these are the rest.

/** `PAYMENT_REQUIRED` (402): the organization's billing does not allow the call. */
export class PaymentRequired
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<PaymentRequired>()("PaymentRequired", EnvelopeFields).pipe(
      Category.withQuotaError,
    ),
    [{ status: 402 }],
  ) {}

/** `METHOD_NOT_ALLOWED` (405): the route does not take this HTTP method. */
export class MethodNotAllowed
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<MethodNotAllowed>()("MethodNotAllowed", EnvelopeFields).pipe(
      Category.withBadRequestError,
    ),
    [{ status: 405 }],
  ) {}

/**
 * `GONE` (410): the route or resource no longer serves. A list served from
 * search instead names the route to use in `replacement`.
 */
export class Gone
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<Gone>()("Gone", {
      ...EnvelopeFields,
      /** The route to use instead. */
      replacement: /*@__PURE__*/ Schema.optional(/*@__PURE__*/ Schema.NullOr(Schema.String)),
    }).pipe(Category.withNotFoundError),
    [{ status: 410 }],
  ) {}

/** 412: an `If-Match` / `If-None-Match` precondition failed. */
export class PreconditionFailed
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<PreconditionFailed>()(
      "PreconditionFailed",
      EnvelopeFields,
    ).pipe(Category.withConflictError),
    [{ status: 412 }],
  ) {}

/** `PAYLOAD_TOO_LARGE` (413): the request body or its metadata is too large. */
export class PayloadTooLarge
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<PayloadTooLarge>()("PayloadTooLarge", EnvelopeFields).pipe(
      Category.withBadRequestError,
    ),
    [{ status: 413 }],
  ) {}

/** `UNSUPPORTED_MEDIA_TYPE` (415): the request body's content type is not accepted. */
export class UnsupportedMediaType
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<UnsupportedMediaType>()(
      "UnsupportedMediaType",
      EnvelopeFields,
    ).pipe(Category.withBadRequestError),
    [{ status: 415 }],
  ) {}

/** 428: the operation requires a precondition header (`If-Match`). */
export class PreconditionRequired
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<PreconditionRequired>()(
      "PreconditionRequired",
      EnvelopeFields,
    ).pipe(Category.withBadRequestError),
    [{ status: 428 }],
  ) {}

/**
 * `NOT_IMPLEMENTED` (501): this deployment does not serve the feature.
 * Declared so a 501 is not read as a retryable `InternalServerError`.
 */
export class NotImplemented
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<NotImplemented>()("NotImplemented", EnvelopeFields).pipe(
      Category.withServerError,
    ),
    [{ status: 501 }],
  ) {}

// ============================================================================
// Plane routing (501, not retryable)
// ============================================================================
//
// The API's `NotServedHere` response: "This API base URL does not serve the
// operation (`WORKLOAD_PLANE_ELSEWHERE`, `MANAGEMENT_PLANE_ELSEWHERE`); use
// the base URL configured for that API area". Sending the call again to the
// same base URL fails the same way.

/** `WORKLOAD_PLANE_ELSEWHERE` (501): this base URL serves no sandboxes; use the one that does. */
export class WorkloadPlaneElsewhere
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<WorkloadPlaneElsewhere>()(
      "WorkloadPlaneElsewhere",
      EnvelopeFields,
    ).pipe(Category.withConfigurationError),
    [{ status: 501, body: { "/code": "WORKLOAD_PLANE_ELSEWHERE" } }],
  ) {}

/** `MANAGEMENT_PLANE_ELSEWHERE` (501): this base URL does not serve account management. */
export class ManagementPlaneElsewhere
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ManagementPlaneElsewhere>()(
      "ManagementPlaneElsewhere",
      EnvelopeFields,
    ).pipe(Category.withConfigurationError),
    [{ status: 501, body: { "/code": "MANAGEMENT_PLANE_ELSEWHERE" } }],
  ) {}

// ============================================================================
// Regional router (`DAYTONA_ROUTER`, router-errors.json)
// ============================================================================

/** `REGION_MISMATCH` (400): the region the request states is not the sandbox's region. */
export class RegionMismatch
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<RegionMismatch>()("RegionMismatch", {
      ...EnvelopeFields,
      /** The region the request stated. */
      stated: /*@__PURE__*/ Schema.optional(/*@__PURE__*/ Schema.NullOr(Schema.String)),
      /** The sandbox's actual region. */
      actual: /*@__PURE__*/ Schema.optional(/*@__PURE__*/ Schema.NullOr(Schema.String)),
    }).pipe(Category.withBadRequestError),
    [{ status: 400, body: { "/code": "REGION_MISMATCH" } }],
  ) {}

/** `UNKNOWN_REGION` (400): the router does not know the region the request names. */
export class UnknownRegion
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<UnknownRegion>()("UnknownRegion", {
      ...EnvelopeFields,
      /** The region the request named. */
      region: /*@__PURE__*/ Schema.optional(/*@__PURE__*/ Schema.NullOr(Schema.String)),
    }).pipe(Category.withBadRequestError),
    [{ status: 400, body: { "/code": "UNKNOWN_REGION" } }],
  ) {}

/** `REGION_REQUIRED` (400): the router cannot place the request without a region. */
export class RegionRequired
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<RegionRequired>()("RegionRequired", EnvelopeFields).pipe(
      Category.withBadRequestError,
    ),
    [{ status: 400, body: { "/code": "REGION_REQUIRED" } }],
  ) {}

/** `IDEMPOTENCY_KEY_REQUIRED` (400): a create needs an `Idempotency-Key` header. */
export class IdempotencyKeyRequired
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<IdempotencyKeyRequired>()(
      "IdempotencyKeyRequired",
      EnvelopeFields,
    ).pipe(Category.withBadRequestError),
    [{ status: 400, body: { "/code": "IDEMPOTENCY_KEY_REQUIRED" } }],
  ) {}

/** `CREATE_BODY_TOO_LARGE` (413): a sandbox create's body is too large. */
export class CreateBodyTooLarge
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<CreateBodyTooLarge>()(
      "CreateBodyTooLarge",
      EnvelopeFields,
    ).pipe(Category.withBadRequestError),
    [{ status: 413, body: { "/code": "CREATE_BODY_TOO_LARGE" } }],
  ) {}

/** `PLACEMENT_UNAVAILABLE` (503): no region can place the sandbox right now. Retried. */
export class PlacementUnavailable
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<PlacementUnavailable>()(
      "PlacementUnavailable",
      RetryableEnvelopeFields,
    ).pipe(Category.withServerError, /*@__PURE__*/ Category.withRetryable()),
    [{ status: 503, body: { "/code": "PLACEMENT_UNAVAILABLE" } }],
  ) {}

// ============================================================================
// Sandbox proxy (`DAYTONA_PROXY`, proxy-errors.json)
// ============================================================================

/** `SANDBOX_WAKING` (503): the proxy is starting the stopped sandbox. Retried. */
export class SandboxWaking
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<SandboxWaking>()(
      "SandboxWaking",
      RetryableEnvelopeFields,
    ).pipe(Category.withServerError, /*@__PURE__*/ Category.withRetryable()),
    [{ status: 503, body: { "/code": "SANDBOX_WAKING" } }],
  ) {}

/** `SANDBOX_NOT_RUNNING` (409): the sandbox is not running and the proxy will not start it. */
export class SandboxNotRunning
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<SandboxNotRunning>()("SandboxNotRunning", EnvelopeFields).pipe(
      Category.withConflictError,
    ),
    [{ status: 409, body: { "/code": "SANDBOX_NOT_RUNNING" } }],
  ) {}

/** `SANDBOX_START_FAILED` (409): the proxy could not start the sandbox. */
export class SandboxStartFailed
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<SandboxStartFailed>()(
      "SandboxStartFailed",
      EnvelopeFields,
    ).pipe(Category.withConflictError),
    [{ status: 409, body: { "/code": "SANDBOX_START_FAILED" } }],
  ) {}

/**
 * The errors declared on the Daytona service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`. A class
 * with a `code` matcher wins over a status class for the same status.
 * `scripts/convert.ts` reads the codes matched here, so an operation never
 * declares its own class for one of them.
 */
export const DaytonaServiceErrors = [
  ...API_ERRORS,
  PaymentRequired,
  MethodNotAllowed,
  Gone,
  PreconditionFailed,
  PayloadTooLarge,
  UnsupportedMediaType,
  PreconditionRequired,
  NotImplemented,
  WorkloadPlaneElsewhere,
  ManagementPlaneElsewhere,
  RegionMismatch,
  UnknownRegion,
  RegionRequired,
  IdempotencyKeyRequired,
  CreateBodyTooLarge,
  PlacementUnavailable,
  SandboxWaking,
  SandboxNotRunning,
  SandboxStartFailed,
] as const;
export type DaytonaServiceError = InstanceType<(typeof DaytonaServiceErrors)[number]>;
