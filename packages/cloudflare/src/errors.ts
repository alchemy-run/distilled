/**
 * Cloudflare-specific error types.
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
import * as Category from "@distilled.cloud/core/category";
import type { DefaultErrors as CoreDefaultErrors, Forbidden } from "@distilled.cloud/core/errors";
import { API_ERRORS, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";

// Schema parse error wrapper
export class CloudflareParseError
  extends /*@__PURE__*/ Schema.TaggedError<CloudflareParseError>()("CloudflareParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * Unknown Cloudflare error - returned when an error code is not recognized.
 * Contains the raw error code for later cataloging.
 */
export class UnknownCloudflareError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownCloudflareError>()("UnknownCloudflareError", {
    ...UnknownErrorFields,
    /** Cloudflare's numeric envelope error code. */
    code: /*@__PURE__*/ Schema.optional(Schema.Number),
    message: Schema.String,
  }) {}

/**
 * Cloudflare error code 7003 -- "invalid request: invalid route". Returned when
 * a path component (typically accountId / zoneId) doesn't match a real
 * Cloudflare resource. Mapped globally so every operation surfaces it as
 * InvalidRoute rather than UnknownCloudflareError.
 *
 * Per-operation patches that explicitly map code 7003 still produce their
 * service-local InvalidRoute class with the same `_tag`, so test assertions
 * on `e._tag === "InvalidRoute"` work for both global and per-op variants.
 */
export class InvalidRoute
  extends /*@__PURE__*/ Schema.TaggedError<InvalidRoute>()("InvalidRoute", {
    code: /*@__PURE__*/ Schema.optional(Schema.Number),
    message: Schema.String,
  }) {}

/**
 * HTTP error - non-2xx response without a parseable Cloudflare error body.
 */
export class CloudflareHttpError
  extends /*@__PURE__*/ Schema.TaggedError<CloudflareHttpError>()("CloudflareHttpError", {
    status: Schema.Number,
    statusText: Schema.String,
    message: Schema.String,
    body: /*@__PURE__*/ Schema.optional(Schema.String),
  }) {}

/**
 * Errors that any Cloudflare operation may surface in addition to status/code-
 * matched API errors declared per endpoint. `Forbidden` is here because any
 * authenticated call returns 403 when the token lacks a permission it needs.
 */
export type ClientErrors =
  | CloudflareHttpError
  | CloudflareParseError
  | Forbidden
  | InvalidRoute
  | UnknownCloudflareError;

/**
 * Default Cloudflare operation errors include the shared HTTP status errors from
 * core plus the client-level fallback/decode errors that the Cloudflare client
 * can emit at runtime.
 */
export type DefaultErrors = CoreDefaultErrors | ClientErrors;

// =============================================================================
// Legacy fallback classes (kept for generated-code compatibility)
// =============================================================================

import { withThrottlingError } from "@distilled.cloud/core/category";
import { withCategory } from "@distilled.cloud/core/error-category";
import { RETRYABLE } from "@distilled.cloud/core/errors";
import * as S from "@distilled.cloud/core/schema-lite-typed";

/** A single `{ code, message }` entry from the envelope's `errors` array. */
export interface CloudflareApiError {
  readonly code?: number;
  readonly message: string;
}

/**
 * Legacy generic Cloudflare API error. The protocol no longer constructs
 * this (failures map to the distilled-compatible DefaultErrors classes
 * above); it remains exported, and in {@link CloudflareServiceErrors}, so
 * every operation's error type still names it.
 */
export class CloudflareError
  extends /*@__PURE__*/ S.TaggedError<CloudflareError>()("CloudflareError", {
    status: S.Number,
    errors: /*@__PURE__*/ S.Array(
      /*@__PURE__*/ S.Struct({
        code: /*@__PURE__*/ S.optional(S.Number),
        message: S.String,
      }),
    ),
  }) {}

/** Legacy rate-limit error -- see {@link CloudflareError}'s note. */
export class CloudflareRateLimited
  extends /*@__PURE__*/ S.TaggedError<CloudflareRateLimited>()("CloudflareRateLimited", {
    status: S.Number,
    errors: /*@__PURE__*/ S.Array(
      /*@__PURE__*/ S.Struct({
        code: /*@__PURE__*/ S.optional(S.Number),
        message: S.String,
      }),
    ),
  }).pipe(/*@__PURE__*/ withCategory(RETRYABLE), withThrottlingError) {}

/**
 * The errors declared on the Cloudflare service: any operation can return
 * them, and every generated operation lists them as its `serviceErrors`.
 * Each of core's status classes (the protocol builds the one for a failed
 * response's status, and `Unauthorized`, `Forbidden`, `TooManyRequests`,
 * `GatewayTimeout` for Cloudflare's global error codes at any status),
 * {@link InvalidRoute} for code 7003, and the two legacy classes.
 */
export const CloudflareServiceErrors = [
  ...API_ERRORS,
  InvalidRoute,
  CloudflareRateLimited,
  CloudflareError,
] as const;
export type CloudflareServiceError = InstanceType<(typeof CloudflareServiceErrors)[number]>;

/** A SIP call event whose `Webhook-Signature` doesn't match the signing secret, or is stale. */
export class CloudflareSipWebhookSignatureError
  extends /*@__PURE__*/ Schema.TaggedError<CloudflareSipWebhookSignatureError>()(
    "CloudflareSipWebhookSignatureError",
    {
      message: Schema.String,
      cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
    },
  ).pipe(Category.withAuthError) {}

/** A signed SIP call event whose body is not a call event. */
export class CloudflareSipWebhookPayloadParseError
  extends /*@__PURE__*/ Schema.TaggedError<CloudflareSipWebhookPayloadParseError>()(
    "CloudflareSipWebhookPayloadParseError",
    {
      message: Schema.String,
      cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
    },
  ).pipe(Category.withParseError) {}
