/**
 * Grafana-specific error types.
 *
 * Re-exports the common HTTP errors from core and adds the Grafana fallback
 * errors. Note the generated service module additionally defines its own
 * per-status matcher classes (BadRequest/NotFound/...) for the statuses each
 * operation declares -- those share `_tag`s with the core classes here, so
 * `catchTag` works against either.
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

/** Unknown Grafana error -- returned when nothing else matches the failure. */
export class UnknownGrafanaError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownGrafanaError>()(
    "UnknownGrafanaError",
    UnknownErrorFields,
  ) {}

/** Schema parse error wrapper. */
export class GrafanaParseError
  extends /*@__PURE__*/ Schema.TaggedError<GrafanaParseError>()("GrafanaParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * An `/apis` call without a namespace asked Grafana for the credentials'
 * namespace (`GET /apis/iam.grafana.app/v0alpha1/whoami`), and Grafana did
 * not answer one. `status` is the HTTP status, when there is one.
 */
export class NamespaceLookupFailed
  extends /*@__PURE__*/ Schema.TaggedError<NamespaceLookupFailed>()("NamespaceLookupFailed", {
    message: Schema.String,
    status: /*@__PURE__*/ Schema.optional(Schema.Number),
  }).pipe(Category.withAuthError) {}

/**
 * The errors declared on the Grafana service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`. Today that
 * is each of core's status classes (401, 403, 404, 429, the 5xx ...).
 */
export const GrafanaServiceErrors = API_ERRORS;
export type GrafanaServiceError = InstanceType<(typeof GrafanaServiceErrors)[number]>;
