export * from "@distilled.cloud/core/errors";

import * as Category from "@distilled.cloud/core/category";
import { API_ERRORS, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as S from "@distilled.cloud/core/schema-lite-typed";

/** A failure that no other error matches. */
export class UnknownInstaboxError
  extends /*@__PURE__*/ S.TaggedError<UnknownInstaboxError>()(
    "UnknownInstaboxError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's schema. */
export class InstaboxParseError
  extends /*@__PURE__*/ S.TaggedError<InstaboxParseError>()("InstaboxParseError", {
    body: S.Unknown,
    cause: S.Unknown,
  }).pipe(Category.withParseError) {}

export const InstaboxServiceErrors = API_ERRORS;
export type InstaboxServiceError = InstanceType<(typeof InstaboxServiceErrors)[number]>;
