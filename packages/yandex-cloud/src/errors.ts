/**
 * Yandex Cloud error types.
 *
 * Re-exports the common HTTP errors from core and adds the Yandex Cloud
 * fallback errors. A failed REST call answers with the gRPC status as JSON,
 * `{ code, message, details }`, under the HTTP status gRPC transcoding maps
 * the code to (`NOT_FOUND` = 5 is a 404).
 */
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

/**
 * A failed response no declared error class matches. `code` is the gRPC
 * status code (`9` is `FAILED_PRECONDITION`), `body` the whole error body,
 * whose `details` carry the request ID.
 */
export class UnknownYandexCloudError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownYandexCloudError>()(
    "UnknownYandexCloudError",
    UnknownErrorFields,
  ) {}

export class YandexCloudParseError
  extends /*@__PURE__*/ Schema.TaggedError<YandexCloudParseError>()("YandexCloudParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The IAM token exchange at `iam.api.cloud.yandex.net/iam/v1/tokens` failed:
 * the endpoint refused the OAuth token or the service account's JWT, answered
 * with something that is not a token, or did not answer in time. `status` is
 * the endpoint's HTTP status, when it answered. It is a failure of a request
 * at run time, so it is not a `ConfigError`.
 */
export class TokenRequestFailed
  extends /*@__PURE__*/ Schema.TaggedError<TokenRequestFailed>()("TokenRequestFailed", {
    message: Schema.String,
    status: /*@__PURE__*/ Schema.optional(Schema.Number),
  }).pipe(Category.withAuthError) {}

/**
 * The errors declared on the Yandex Cloud service: any operation can return
 * them, and every generated operation lists them as its `serviceErrors`.
 * Today that is each of core's status classes (401, 403, 404, 409, 429, the
 * 5xx ...).
 */
export const YandexCloudServiceErrors = API_ERRORS;
export type YandexCloudServiceError = InstanceType<(typeof YandexCloudServiceErrors)[number]>;
