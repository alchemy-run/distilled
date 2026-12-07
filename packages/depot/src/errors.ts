import * as Category from "@distilled.cloud/core/category";
import { API_ERRORS, ResponseErrorFields, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import { applyErrorMatchers } from "@distilled.cloud/core/trait";

const connectErrorFields = { message: Schema.String, ...ResponseErrorFields };

export class DepotNotFound
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<DepotNotFound>()("DepotNotFound", connectErrorFields).pipe(
      Category.withNotFoundError,
    ),
    [{ status: 404, body: { "/code": "not_found" } }],
  ) {}

export class DepotAlreadyExists
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<DepotAlreadyExists>()(
      "DepotAlreadyExists",
      connectErrorFields,
    ).pipe(Category.withConflictError, Category.withAlreadyExistsError),
    [{ status: 409, body: { "/code": "already_exists" } }],
  ) {}

export class DepotFailedPrecondition
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<DepotFailedPrecondition>()(
      "DepotFailedPrecondition",
      connectErrorFields,
    ).pipe(Category.withBadRequestError),
    [{ status: 400, body: { "/code": "failed_precondition" } }],
  ) {}

export class DepotAborted
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<DepotAborted>()("DepotAborted", connectErrorFields).pipe(
      Category.withConflictError,
      Category.withAbortedError,
    ),
    [{ status: 409, body: { "/code": "aborted" } }],
  ) {}

export class UnknownDepotError extends Schema.TaggedError<UnknownDepotError>()(
  "UnknownDepotError",
  UnknownErrorFields,
) {}

export class DepotParseError extends Schema.TaggedError<DepotParseError>()("DepotParseError", {
  cause: Schema.Unknown,
}).pipe(Category.withParseError) {}

export const DepotServiceErrors = [
  DepotNotFound,
  DepotAlreadyExists,
  DepotFailedPrecondition,
  DepotAborted,
  ...API_ERRORS,
] as const;
export type DepotServiceError = InstanceType<(typeof DepotServiceErrors)[number]>;
