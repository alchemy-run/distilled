/**
 * Limrun-specific error types.
 *
 * Re-exports the shared HTTP status errors from core and adds the Limrun
 * fallback and parse errors, plus the refusals Limrun reports in the
 * `reason` of its error body.
 *
 * Limrun error bodies are `{ message, reason? }` (the spec's `APIError`).
 * Observed live on 2026-12-03: `GET /v1/assets/{id}` for a missing asset
 * answers 404 `{"message":"no such asset found"}`, and a malformed instance
 * id answers 400 `{"message":"failed to parse id ..."}`. Core's status classes
 * type both.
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
import { applyErrorMatchers } from "@distilled.cloud/core/trait";

/**
 * Unknown Limrun error -- returned when an error response matches neither an
 * operation's typed errors nor a shared HTTP status class.
 */
export class UnknownLimrunError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownLimrunError>()(
    "UnknownLimrunError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class LimrunParseError
  extends /*@__PURE__*/ Schema.TaggedError<LimrunParseError>()("LimrunParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The organization has no active subscription. Declared by the spec's
 * `APIError.reason` enum (limrun-inc/go-sdk `testdata/openapi.yaml`).
 */
export class NoSubscription
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<NoSubscription>()("NoSubscription", {
      message: Schema.String,
    }).pipe(Category.withQuotaError),
    [{ body: { "/reason": "NoSubscription" } }],
  ) {}

/**
 * The organization has used all of its minutes. Declared by the spec's
 * `APIError.reason` enum (limrun-inc/go-sdk `testdata/openapi.yaml`).
 */
export class NoRemainingMinutes
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<NoRemainingMinutes>()("NoRemainingMinutes", {
      message: Schema.String,
    }).pipe(Category.withQuotaError),
    [{ body: { "/reason": "NoRemainingMinutes" } }],
  ) {}

/**
 * The organization runs as many instances as it may at once. Declared by the
 * spec's `APIError.reason` enum (limrun-inc/go-sdk `testdata/openapi.yaml`).
 */
export class ConcurrencyLimitReached
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ConcurrencyLimitReached>()("ConcurrencyLimitReached", {
      message: Schema.String,
    }).pipe(Category.withQuotaError),
    [{ body: { "/reason": "ConcurrencyLimitReached" } }],
  ) {}

/**
 * The errors declared on the Limrun service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`. The
 * `reason` refusals above, matched by body, then each of core's status
 * classes (401, 403, 404, 429, the 5xx ...).
 */
export const LimrunServiceErrors = [
  NoSubscription,
  NoRemainingMinutes,
  ConcurrencyLimitReached,
  ...API_ERRORS,
] as const;
export type LimrunServiceError = InstanceType<(typeof LimrunServiceErrors)[number]>;

/**
 * The instance no longer runs: once it is deleted or terminated, Limrun's
 * edge stops routing its guest API and answers every request 404 with the
 * plain-text body `404 page not found` (observed 2026-12-04).
 */
export class InstanceNotRunning
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<InstanceNotRunning>()("InstanceNotRunning", {
      message: Schema.String,
    }).pipe(Category.withNotFoundError),
    [{ status: 404, message: "404 page not found" }],
  ) {}

/**
 * The guest API refused the instance token: it answers 403 with an empty
 * body to a bearer token it did not issue for this instance (observed
 * 2026-12-04). A missing token is core's `Unauthorized` (401, plain text).
 */
export class InstanceTokenRejected
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<InstanceTokenRejected>()("InstanceTokenRejected", {
      message: Schema.String,
    }).pipe(Category.withAuthError),
    [{ status: 403 }],
  ) {}

/**
 * An execution's event stream ended before its `exitCode` event. The
 * execution may still run: its events replay from the start on the next
 * `streamExecEvents`.
 */
export class ExecStreamClosed
  extends /*@__PURE__*/ Schema.TaggedError<ExecStreamClosed>()("ExecStreamClosed", {
    message: Schema.String,
    execId: Schema.String,
  }).pipe(Category.withRetryableError) {}

/**
 * The errors declared on the guest API of a macOS instance: every generated
 * `macos` operation lists them as its `serviceErrors`. The instance being
 * gone or its token refused, then each of core's status classes.
 */
export const GuestServiceErrors = [
  InstanceNotRunning,
  InstanceTokenRejected,
  ...API_ERRORS,
] as const;
export type GuestServiceError = InstanceType<(typeof GuestServiceErrors)[number]>;

/**
 * The errors declared on the token service: every generated `sts`
 * operation lists them as its `serviceErrors`. Each of core's status
 * classes; the exchange's OAuth refusals are typed on the operation.
 */
export const TokenServiceErrors = [...API_ERRORS] as const;
export type TokenServiceError = InstanceType<(typeof TokenServiceErrors)[number]>;

/**
 * The workload-identity exchange that {@link fromWorkloadIdentity} runs when
 * a call needs a Limrun token failed: reading the subject token, the token
 * service's refusal (`code` is the exchange error's tag, such as
 * `SubjectTokenRejected`), or a response without a usable token.
 */
export class TokenRequestFailed
  extends /*@__PURE__*/ Schema.TaggedError<TokenRequestFailed>()("TokenRequestFailed", {
    message: Schema.String,
    code: /*@__PURE__*/ Schema.optional(Schema.String),
    cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }).pipe(Category.withAuthError) {}
