/**
 * Claude Platform (Anthropic) error types.
 *
 * Re-exports the shared HTTP status errors from core and adds the Anthropic
 * fallback and parse errors.
 *
 * Every failure is `{ type: "error", error: { type, message }, request_id }`
 * (`ErrorResponse` in the spec), where `error.type` is one of
 * `invalid_request_error`, `authentication_error`, `billing_error`,
 * `permission_error`, `not_found_error`, `rate_limit_error`,
 * `timeout_error`, `api_error` or `overloaded_error`. The spec gives every
 * operation the same envelope for every status, so the SDK dispatches on the
 * status and carries `error.type` on {@link UnknownAnthropicError} for
 * statuses nothing maps.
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
import * as Category from "@distilled.cloud/core/category";
import type {
  BadRequest as CoreBadRequest,
  Conflict as CoreConflict,
  DefaultErrors as CoreDefaultErrors,
  Forbidden as CoreForbidden,
  NotFound as CoreNotFound,
} from "@distilled.cloud/core/errors";
import { API_ERRORS, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import { applyErrorMatchers } from "@distilled.cloud/core/trait";

/**
 * HTTP 403 or 401 -- the endpoint takes an OAuth access token and was called
 * with an API key. The service-account and federation operations answer an Admin
 * API key with "This endpoint requires an OAuth access token with the
 * `org:admin` scope (from `ant auth login --scope org:admin` or a workload
 * identity federation service account)", and writes to a telemetry
 * destination answer "API keys can only read and test a telemetry
 * destination. To create, change or delete one, use the Console, `ant auth
 * login --admin` or a service account's OAuth token.", and the MCP tunnel
 * operations answer any API key with 401 "Authorization header with Bearer
 * token is required" (all probed 2026-12-17). Retrying with the same key
 * fails the same way: send `authToken` instead.
 */
export class OAuthTokenRequired
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<OAuthTokenRequired>()("OAuthTokenRequired", {
      message: Schema.String,
    }).pipe(Category.withAuthError),
    [
      { status: 403, message: { includes: "OAuth access token" } },
      { status: 403, message: { includes: "OAuth token" } },
      { status: 401, message: { includes: "Bearer token is required" } },
    ],
  ) {}

/**
 * HTTP 403 -- the credential is valid but lacks a scope the endpoint needs:
 * "Missing required scopes. Got: ['api:admin'] Needed one of:
 * ['read:rbac_groups', ...]" (probed 2026-12-17 with an Admin API key on the
 * RBAC, analytics, plugin and compliance-review endpoints). The message
 * names the scopes; a credential that has one of them succeeds.
 */
export class MissingScopes
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<MissingScopes>()("MissingScopes", {
      message: Schema.String,
    }).pipe(Category.withAuthError),
    [
      { status: 403, message: { includes: "Missing required scopes" } },
      // The Claude Tag operations word it their own way: "the API key lacks
      // the scope this request needs: `read:claude_tag` for a read, ...".
      { status: 403, message: { includes: "lacks the scope" } },
    ],
  ) {}

/**
 * HTTP 400 -- the organization is of a kind the endpoint does not serve:
 * "this endpoint is not supported for this organization type" (probed
 * 2026-12-17 on the spend-limit operations, with an API-billed
 * organization; spend limits belong to organizations on a seat-based
 * plan). The request was well formed, and no change to it will help.
 */
export class OrganizationTypeNotSupported
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<OrganizationTypeNotSupported>()(
      "OrganizationTypeNotSupported",
      { message: Schema.String },
    ).pipe(Category.withBadRequestError),
    [{ status: 400, message: { includes: "not supported for this organization type" } }],
  ) {}

/**
 * Unknown Anthropic error -- returned when a failed response's HTTP status
 * has no mapped error class (413 `request_too_large`, 402
 * `billing_error`). `code` is the body's `error.type`.
 */
export class UnknownAnthropicError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownAnthropicError>()(
    "UnknownAnthropicError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class AnthropicParseError
  extends /*@__PURE__*/ Schema.TaggedError<AnthropicParseError>()("AnthropicParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/** Errors any Anthropic operation may surface beyond the core HTTP defaults. */
export type ClientErrors = UnknownAnthropicError | AnthropicParseError;

/**
 * Default Anthropic operation errors: the shared HTTP status errors from
 * core for the statuses the spec lists on every operation (400, 401, 403,
 * 404, 408 and 504 as `GatewayTimeout`, 409, 429, 500, 503, and 529
 * `overloaded_error` as `ServiceUnavailable`), plus the Anthropic client
 * errors.
 */
export type DefaultErrors =
  | CoreDefaultErrors
  | CoreBadRequest
  | CoreForbidden
  | CoreNotFound
  | CoreConflict
  | OAuthTokenRequired
  | MissingScopes
  | OrganizationTypeNotSupported
  | ClientErrors;

/**
 * The errors declared on the Anthropic service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`. Each of
 * core's status classes (401, 403, 404, 429, the 5xx ...), and the two 403s
 * that say which credential would have worked ({@link OAuthTokenRequired}
 * and {@link MissingScopes}), and {@link OrganizationTypeNotSupported}.
 */
export const AnthropicServiceErrors = [
  ...API_ERRORS,
  OAuthTokenRequired,
  MissingScopes,
  OrganizationTypeNotSupported,
] as const;
export type AnthropicServiceError = InstanceType<(typeof AnthropicServiceErrors)[number]>;

/**
 * The token endpoint refused a workload identity federation exchange: 401
 * `authentication_error` "Authentication failed". The API gives the same
 * answer whether the federation rule does not exist, the identity token is
 * not one the rule's issuer signed, or its claims do not match the rule
 * (probed 2026-12-18 with an unknown rule id and a made-up token). The
 * organization's workload identity page in the Console logs the reason.
 */
export class FederationTokenRefused
  extends /*@__PURE__*/ Schema.TaggedError<FederationTokenRefused>()("FederationTokenRefused", {
    message: Schema.String,
    requestId: /*@__PURE__*/ Schema.optional(Schema.String),
  }).pipe(Category.withAuthError) {}

/**
 * A workload identity federation exchange failed for a reason other than a
 * refused token: the request was malformed (400 `invalid_request_error`,
 * e.g. "organization_id: must be a valid UUID"), the endpoint could not be
 * reached or did not answer in time, the identity token could not be read,
 * or the answer was not a token. `status` is the endpoint's HTTP status,
 * when it answered.
 */
export class FederationExchangeFailed
  extends /*@__PURE__*/ Schema.TaggedError<FederationExchangeFailed>()("FederationExchangeFailed", {
    message: Schema.String,
    status: /*@__PURE__*/ Schema.optional(Schema.Number),
    requestId: /*@__PURE__*/ Schema.optional(Schema.String),
  }).pipe(Category.withAuthError) {}
