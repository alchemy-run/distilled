export {
  API_ERRORS,
  BadGateway,
  BadRequest,
  Conflict,
  ConfigError,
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
import { API_ERRORS, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";

export class UnknownExecutorError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownExecutorError>()(
    "UnknownExecutorError",
    UnknownErrorFields,
  ) {}

export class ExecutorParseError
  extends /*@__PURE__*/ Schema.TaggedError<ExecutorParseError>()("ExecutorParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

export const ExecutorServiceErrors = API_ERRORS;
export type ExecutorServiceError = InstanceType<(typeof ExecutorServiceErrors)[number]>;
