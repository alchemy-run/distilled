export * from "@distilled.cloud/core/errors";
import * as Category from "@distilled.cloud/core/category";
import { API_ERRORS, DurationSchema, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as S from "@distilled.cloud/core/schema-lite-typed";

const fields = {
  ...UnknownErrorFields,
  requestId: /*@__PURE__*/ S.optional(S.String),
  operationId: /*@__PURE__*/ S.optional(/*@__PURE__*/ S.NullOr(S.String)),
  retryable: /*@__PURE__*/ S.optional(S.Boolean),
};

export class UnknownInstaboxError
  extends /*@__PURE__*/ S.TaggedError<UnknownInstaboxError>()("UnknownInstaboxError", fields) {}

/** The provider explicitly says not to retry an otherwise transient status. */
export class InstaboxRequestRejected
  extends /*@__PURE__*/ S.TaggedError<InstaboxRequestRejected>()(
    "InstaboxRequestRejected",
    fields,
  ) {}

/** A documented conflict the provider explicitly says may succeed later. */
export class InstaboxRetryableConflict
  extends /*@__PURE__*/ S.TaggedError<InstaboxRetryableConflict>()("InstaboxRetryableConflict", {
    ...fields,
    retryAfter: /*@__PURE__*/ S.optional(DurationSchema),
  }).pipe(Category.withConflictError, /*@__PURE__*/ Category.withRetryable()) {}

export class InstaboxParseError
  extends /*@__PURE__*/ S.TaggedError<InstaboxParseError>()("InstaboxParseError", {
    body: S.Unknown,
    cause: S.Unknown,
  }).pipe(Category.withParseError) {}

export const InstaboxServiceErrors = API_ERRORS;
export type InstaboxServiceError = InstanceType<(typeof InstaboxServiceErrors)[number]>;
