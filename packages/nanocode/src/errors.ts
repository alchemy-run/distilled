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

export class UnknownNanocodeError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownNanocodeError>()(
    "UnknownNanocodeError",
    UnknownErrorFields,
  ) {}

export class NanocodeParseError
  extends /*@__PURE__*/ Schema.TaggedError<NanocodeParseError>()("NanocodeParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

export const NanocodeServiceErrors = API_ERRORS;
export type NanocodeServiceError = InstanceType<(typeof NanocodeServiceErrors)[number]>;
