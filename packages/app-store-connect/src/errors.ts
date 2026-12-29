/**
 * App Store Connect errors.
 *
 * Every failed request answers `{ errors: [{ status, code, title, detail }] }`
 * whatever the operation, so the status classes are declared once here, with
 * those entries typed as `errors`. The 5xx classes come from core, which also
 * raises them itself, so they have the entries only in `body`.
 */

import * as Category from "@distilled.cloud/core/category";
import {
  BadGateway,
  GatewayTimeout,
  InternalServerError,
  ResponseErrorFields,
  ServiceUnavailable,
  UnknownErrorFields,
} from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import { applyErrorMatchers } from "@distilled.cloud/core/trait";

export {
  BadGateway,
  ConfigError,
  GatewayTimeout,
  InternalServerError,
  InvalidInput,
  SdkError,
  ServiceUnavailable,
} from "@distilled.cloud/core/errors";

/** One entry of a failed response's `errors`. */
export const ApiError = /*@__PURE__*/ Schema.Struct({
  /** Identifies this occurrence. Give it to Apple when you report a problem. */
  id: /*@__PURE__*/ Schema.optional(Schema.String),
  /** The HTTP status, as a string. */
  status: Schema.String,
  /** Machine-readable and hierarchical, e.g. `ENTITY_ERROR.ATTRIBUTE.INVALID`. */
  code: Schema.String,
  title: Schema.String,
  /** Apple documents it as always there, but some entries come without it. */
  detail: /*@__PURE__*/ Schema.optional(Schema.String),
  /** What caused the error: a query `parameter`, or a JSON `pointer` into the request body. */
  source: /*@__PURE__*/ Schema.optional(
    /*@__PURE__*/ Schema.Struct({
      parameter: /*@__PURE__*/ Schema.optional(Schema.String),
      pointer: /*@__PURE__*/ Schema.optional(Schema.String),
    }),
  ),
  links: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  /**
   * On a 409, `associatedErrors` maps the path of each resource at fault to its
   * own entries, which say what a general `STATE_ERROR` is about.
   */
  meta: /*@__PURE__*/ Schema.optional(/*@__PURE__*/ Schema.Record(Schema.String, Schema.Unknown)),
});
export type ApiError = typeof ApiError.Type;

const StatusErrorFields = {
  /** The first entry's `detail`, or its `title` when it has none. */
  message: Schema.String,
  /** Every entry of the response body; absent when the body was not Apple's JSON. */
  errors: /*@__PURE__*/ Schema.optional(/*@__PURE__*/ Schema.Array(ApiError)),
  ...ResponseErrorFields,
};

/** 400: the request is malformed, e.g. an unknown query parameter. */
export class BadRequest
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<BadRequest>()("BadRequest", StatusErrorFields).pipe(
      Category.withBadRequestError,
    ),
    [{ status: 400 }],
  ) {}

/** 401: the token is missing, expired, or signed with a key Apple does not accept. */
export class Unauthorized
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<Unauthorized>()("Unauthorized", StatusErrorFields).pipe(
      Category.withAuthError,
    ),
    [{ status: 401 }],
  ) {}

/** 403: the API key's role does not allow the operation, or an agreement needs signing. */
export class Forbidden
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<Forbidden>()("Forbidden", StatusErrorFields).pipe(
      Category.withAuthError,
    ),
    [{ status: 403 }],
  ) {}

/** 404: no such resource, or the API key cannot see it. */
export class NotFound
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<NotFound>()("NotFound", StatusErrorFields).pipe(
      Category.withNotFoundError,
    ),
    [{ status: 404 }],
  ) {}

/** 409: the request is invalid for the resource's current state or attributes. */
export class Conflict
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<Conflict>()("Conflict", StatusErrorFields).pipe(
      Category.withConflictError,
    ),
    [{ status: 409 }],
  ) {}

/** 422: the request body is well-formed but cannot be processed. */
export class UnprocessableEntity
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<UnprocessableEntity>()(
      "UnprocessableEntity",
      StatusErrorFields,
    ).pipe(Category.withBadRequestError),
    [{ status: 422 }],
  ) {}

/** 429: over the hourly request limit. Retried by default. */
export class TooManyRequests
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<TooManyRequests>()("TooManyRequests", {
      ...StatusErrorFields,
      retryAfter: /*@__PURE__*/ Schema.optional(Schema.Duration),
    }).pipe(
      Category.withThrottlingError,
      /*@__PURE__*/ Category.withRetryable({ throttling: true }),
    ),
    [{ status: 429 }],
  ) {}

/** A failure no other class matched; `code` is the first entry's `code`. */
export class UnknownAppStoreConnectError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownAppStoreConnectError>()(
    "UnknownAppStoreConnectError",
    UnknownErrorFields,
  ) {}

/** A 2xx body that does not match the operation's output (see `ResponseValidation`). */
export class AppStoreConnectParseError
  extends /*@__PURE__*/ Schema.TaggedError<AppStoreConnectParseError>()(
    "AppStoreConnectParseError",
    { body: Schema.Unknown, cause: Schema.Unknown },
  ).pipe(Category.withParseError) {}

/** The errors any operation can return. Every generated operation lists them. */
export const AppStoreConnectServiceErrors = [
  BadRequest,
  Unauthorized,
  Forbidden,
  NotFound,
  Conflict,
  UnprocessableEntity,
  TooManyRequests,
  InternalServerError,
  BadGateway,
  ServiceUnavailable,
  GatewayTimeout,
] as const;
export type AppStoreConnectServiceError = InstanceType<
  (typeof AppStoreConnectServiceErrors)[number]
>;
