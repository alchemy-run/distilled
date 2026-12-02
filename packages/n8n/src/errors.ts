/**
 * n8n-specific error types.
 *
 * Re-exports the shared HTTP status errors from core and adds the n8n
 * fallback and parse errors.
 *
 * The n8n Public API answers a failed call with `{ message }`. The statuses
 * the document declares per operation (400, 401, 403, 404, 409, ...) are
 * generated as service-local classes; the 5xx and the other statuses core
 * knows map to core's status classes; any other status is an
 * {@link UnknownN8nError}.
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
import { API_ERRORS, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";

/**
 * Unknown n8n error -- returned when an error response matches neither an
 * operation's typed errors nor a shared HTTP status class.
 */
export class UnknownN8nError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownN8nError>()(
    "UnknownN8nError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class N8nParseError
  extends /*@__PURE__*/ Schema.TaggedError<N8nParseError>()("N8nParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the n8n service: any operation can return them, and
 * every generated operation lists them as its `serviceErrors`. Today that is
 * each of core's status classes (400, 401, 403, 404, 409, 429, the 5xx ...).
 */
export const N8nServiceErrors = API_ERRORS;
export type N8nServiceError = InstanceType<(typeof N8nServiceErrors)[number]>;
