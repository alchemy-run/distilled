export * from "@distilled.cloud/core/errors";

import * as Category from "@distilled.cloud/core/category";
import { API_ERRORS, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as S from "@distilled.cloud/core/schema-lite-typed";

/** A failure that no other error matches. */
export class UnknownCubicleError
  extends /*@__PURE__*/ S.TaggedError<UnknownCubicleError>()(
    "UnknownCubicleError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's schema. */
export class CubicleParseError
  extends /*@__PURE__*/ S.TaggedError<CubicleParseError>()("CubicleParseError", {
    body: S.Unknown,
    cause: S.Unknown,
  }).pipe(Category.withParseError) {}

export const CubicleServiceErrors = API_ERRORS;
export type CubicleServiceError = InstanceType<(typeof CubicleServiceErrors)[number]>;
