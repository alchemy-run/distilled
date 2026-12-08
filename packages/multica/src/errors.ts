/**
 * Multica errors -- hand-written.
 *
 * Re-exports core's HTTP status classes and adds the Multica fallback
 * errors. The server answers a failure with `{ "error": "<message>" }`, some
 * with a `"code"` too (`writeError` / `writeErrorCode` in
 * multica-ai/multica server/internal/handler/handler.go); core's default
 * REST envelope reads both.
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

/** Unknown Multica error -- returned when nothing else matches the failure. */
export class UnknownMulticaError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownMulticaError>()(
    "UnknownMulticaError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class MulticaParseError
  extends /*@__PURE__*/ Schema.TaggedError<MulticaParseError>()("MulticaParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the Multica service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`. Today
 * that is each of core's status classes (401, 403, 404, 429, the 5xx ...).
 */
export const MulticaServiceErrors = API_ERRORS;
export type MulticaServiceError = InstanceType<(typeof MulticaServiceErrors)[number]>;
