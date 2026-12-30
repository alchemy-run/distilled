/**
 * OpenAI error types -- hand-written.
 *
 * Every failure is `{ error: { message, type, param, code } }`. The status
 * picks the class; `error.code` (`invalid_api_key`, `insufficient_quota`) and
 * `error.param` are on the error's `body`.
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
import { API_ERRORS, ResponseErrorFields, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import { applyErrorMatchers } from "@distilled.cloud/core/trait";

/** HTTP 410: the resource existed and is gone. */
export class Gone
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<Gone>()("Gone", {
      message: Schema.String,
      ...ResponseErrorFields,
    }).pipe(Category.withNotFoundError),
    [{ status: 410 }],
  ) {}

/** HTTP 413: the request or a file in it is over the endpoint's size limit. */
export class PayloadTooLarge
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<PayloadTooLarge>()("PayloadTooLarge", {
      message: Schema.String,
      ...ResponseErrorFields,
    }).pipe(Category.withBadRequestError),
    [{ status: 413 }],
  ) {}

/**
 * A failure whose HTTP status has no class of its own, or one the server
 * reports in the middle of a stream. `body` is the whole response body, or
 * the stream event.
 */
export class UnknownOpenAIError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownOpenAIError>()(
    "UnknownOpenAIError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class OpenAIParseError
  extends /*@__PURE__*/ Schema.TaggedError<OpenAIParseError>()("OpenAIParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/** The errors any OpenAI operation can return. */
export const OpenAIServiceErrors = [...API_ERRORS, Gone, PayloadTooLarge] as const;
export type OpenAIServiceError = InstanceType<(typeof OpenAIServiceErrors)[number]>;
