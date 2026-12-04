/**
 * n8n-specific error types.
 *
 * Re-exports the shared HTTP status errors from core and adds the n8n
 * fallback and parse errors.
 *
 * n8n answers a failed call with `{ message }` (some 403s and 409s add
 * fields such as `reason` or `conflicts`). 400, 403, 404, 409 and 422 are
 * generated per operation as service-local classes; 401, 423, 429 and the
 * 5xx map to core's status classes; any other status (402, 413, 415) is an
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
 * The errors declared on the n8n service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`. Today that
 * is each of core's status classes (400, 401, 403, 404, 409, 423, 429, the
 * 5xx ...).
 */
export const N8nServiceErrors = API_ERRORS;
export type N8nServiceError = InstanceType<(typeof N8nServiceErrors)[number]>;
