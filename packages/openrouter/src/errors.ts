/**
 * OpenRouter error types -- hand-written.
 *
 * Every failure is `{ error: { code, message, metadata } }`, with the HTTP
 * status as `code`. The status picks the class; `error.metadata` (the
 * provider's name and its own error, `error_type`) is on the error's `body`.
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

/**
 * HTTP 402: the account or the key is out of credits, or a purchase needs its
 * payment. A purchase's challenges are in `headers["www-authenticate"]`.
 */
export class PaymentRequired
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<PaymentRequired>()("PaymentRequired", {
      message: Schema.String,
      ...ResponseErrorFields,
    }).pipe(Category.withQuotaError),
    [{ status: 402 }],
  ) {}

/** HTTP 408: the model did not answer in time. */
export class RequestTimeout
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<RequestTimeout>()("RequestTimeout", {
      message: Schema.String,
      ...ResponseErrorFields,
    }).pipe(Category.withTimeoutError),
    [{ status: 408 }],
  ) {}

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
export class UnknownOpenRouterError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownOpenRouterError>()(
    "UnknownOpenRouterError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class OpenRouterParseError
  extends /*@__PURE__*/ Schema.TaggedError<OpenRouterParseError>()("OpenRouterParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/** The errors any OpenRouter operation can return. */
export const OpenRouterServiceErrors = [
  ...API_ERRORS,
  PaymentRequired,
  RequestTimeout,
  Gone,
  PayloadTooLarge,
] as const;
export type OpenRouterServiceError = InstanceType<(typeof OpenRouterServiceErrors)[number]>;
