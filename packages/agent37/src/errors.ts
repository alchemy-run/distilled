/**
 * Agent37-specific error types.
 *
 * Re-exports the shared HTTP status errors from core and adds the Agent37
 * fallback and parse errors, plus one class per documented error code
 * (https://www.agent37.com/docs/agents-api/errors, and the pages of the
 * operations that answer them).
 *
 * Both planes answer `{ "error": { "code", "message" } }`; the Sandbox API
 * adds `detail` on `provisioning_failed`, and the Agent API adds `param`,
 * `hint` and `response_id`. Transport errors between the caller and an
 * instance's gateway, and `custom_auth_required`, carry the code as a flat
 * string, `{ "error": "<code>" }`.
 * Each class matches the code by body, at `/error/code` or `/error`, with the
 * documented status.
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
import { API_ERRORS, DurationSchema, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import { applyErrorMatchers, type ErrorMatcher } from "@distilled.cloud/core/trait";

/**
 * Unknown Agent37 error -- returned when an error response matches neither a
 * declared error class nor a shared HTTP status class.
 */
export class UnknownAgent37Error
  extends /*@__PURE__*/ Schema.TaggedError<UnknownAgent37Error>()(
    "UnknownAgent37Error",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class Agent37ParseError
  extends /*@__PURE__*/ Schema.TaggedError<Agent37ParseError>()("Agent37ParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * Agent37 webhook signature verification failed: a signature header is
 * missing or malformed, the timestamp is outside the tolerance window, or no
 * signature matches the raw request payload.
 */
export class Agent37WebhookSignatureError
  extends /*@__PURE__*/ Schema.TaggedError<Agent37WebhookSignatureError>()(
    "Agent37WebhookSignatureError",
    {
      message: Schema.String,
      cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
    },
  ).pipe(Category.withAuthError) {}

/** Agent37 webhook payload JSON parsing failed after signature verification. */
export class Agent37WebhookPayloadParseError
  extends /*@__PURE__*/ Schema.TaggedError<Agent37WebhookPayloadParseError>()(
    "Agent37WebhookPayloadParseError",
    {
      message: Schema.String,
      cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
    },
  ).pipe(Category.withParseError) {}

/** `code` in the error object, at each documented status. */
const code = (value: string, ...statuses: number[]): ErrorMatcher[] =>
  statuses.map((status) => ({ status, body: { "/error/code": value } }));

/** `code` as the flat string of `{ "error": "<code>" }`, at its status. */
const flat = (value: string, status: number): ErrorMatcher => ({
  status,
  body: { "/error": value },
});

// Codes both planes answer.

/** The key is missing, malformed, revoked or expired (401 `invalid_api_key`). */
export class InvalidApiKey
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<InvalidApiKey>()("InvalidApiKey", {
      message: Schema.String,
    }).pipe(Category.withAuthError),
    [...code("invalid_api_key", 401), flat("invalid_api_key", 401)],
  ) {}

/** The request came from an IP outside the key's allowlist (403 `ip_not_allowed`). */
export class IpNotAllowed
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<IpNotAllowed>()("IpNotAllowed", {
      message: Schema.String,
    }).pipe(Category.withAuthError),
    [...code("ip_not_allowed", 403), flat("ip_not_allowed", 403)],
  ) {}

/**
 * No instance, template, backup or member with that id in the workspace, an
 * instance URL that does not route, or an unknown route (404 `not_found`).
 */
export class ResourceNotFound
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ResourceNotFound>()("ResourceNotFound", {
      message: Schema.String,
    }).pipe(Category.withNotFoundError),
    [...code("not_found", 404), flat("not_found", 404)],
  ) {}

/**
 * A backup inside its 15-minute window, or an upstream provider rate limit on
 * the Agent API (429 `rate_limited`). Retried after `Retry-After`.
 */
export class RateLimited
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<RateLimited>()("RateLimited", {
      message: Schema.String,
      retryAfter: /*@__PURE__*/ Schema.optional(DurationSchema),
    }).pipe(
      Category.withThrottlingError,
      /*@__PURE__*/ Category.withRetryable({ throttling: true }),
    ),
    code("rate_limited", 429),
  ) {}

/** An unexpected platform or gateway error (500 `internal_error`). Retried. */
export class InternalError
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<InternalError>()("InternalError", {
      message: Schema.String,
    }).pipe(Category.withServerError, /*@__PURE__*/ Category.withRetryable()),
    [...code("internal_error", 500), flat("internal_error", 500)],
  ) {}

// Sandbox API codes.

/**
 * A request field is invalid, a lifecycle action came in the wrong state
 * (400 or 409 `invalid_request`), or a request body is over 1 MB, which an
 * exec over the cap answers (413 `invalid_request`).
 */
export class InvalidRequest
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<InvalidRequest>()("InvalidRequest", {
      message: Schema.String,
    }).pipe(Category.withBadRequestError),
    code("invalid_request", 400, 409, 413),
  ) {}

/** A template's staged image is over the 15 GB cap (400 `image_too_large`). */
export class ImageTooLarge
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ImageTooLarge>()("ImageTooLarge", {
      message: Schema.String,
    }).pipe(Category.withBadRequestError),
    code("image_too_large", 400),
  ) {}

/**
 * A write to a read-only system template, an invite to an existing member, or
 * removing the last admin (403 or 409 `forbidden`).
 */
export class ActionForbidden
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ActionForbidden>()("ActionForbidden", {
      message: Schema.String,
    }).pipe(Category.withAuthError),
    code("forbidden", 403, 409),
  ) {}

/** The wallet cannot cover the charge (402 `insufficient_balance`). */
export class InsufficientBalance
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<InsufficientBalance>()("InsufficientBalance", {
      message: Schema.String,
    }).pipe(Category.withQuotaError),
    code("insufficient_balance", 402),
  ) {}

/**
 * A create, start, resize or wake would take the workspace past its memory
 * limit (409 `instance_limit_reached`).
 */
export class InstanceLimitReached
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<InstanceLimitReached>()("InstanceLimitReached", {
      message: Schema.String,
    }).pipe(Category.withQuotaError),
    [...code("instance_limit_reached", 409), flat("instance_limit_reached", 409)],
  ) {}

/** A custom domain before top-ups total $50 (403 `tier_limit`). */
export class TierLimit
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<TierLimit>()("TierLimit", {
      message: Schema.String,
    }).pipe(Category.withQuotaError),
    code("tier_limit", 403),
  ) {}

/**
 * No host can fit the instance's `start`, `resize` or wake right now
 * (409 `capacity_unavailable`).
 */
export class CapacityUnavailable
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<CapacityUnavailable>()("CapacityUnavailable", {
      message: Schema.String,
    }).pipe(Category.withConflictError),
    code("capacity_unavailable", 409),
  ) {}

/** A template create or rename names a template that exists (409 `template_conflict`). */
export class TemplateConflict
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<TemplateConflict>()("TemplateConflict", {
      message: Schema.String,
    }).pipe(Category.withAlreadyExistsError),
    code("template_conflict", 409),
  ) {}

/**
 * A template build `start` on a started build, or while three builds run
 * (409 `build_conflict`).
 */
export class BuildConflict
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<BuildConflict>()("BuildConflict", {
      message: Schema.String,
    }).pipe(Category.withConflictError),
    code("build_conflict", 409),
  ) {}

/** The hostname is already registered (409 `domain_exists`). */
export class DomainExists
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<DomainExists>()("DomainExists", {
      message: Schema.String,
    }).pipe(Category.withAlreadyExistsError),
    code("domain_exists", 409),
  ) {}

/** The workspace already has 5 webhooks (409 `webhook_limit_reached`). */
export class WebhookLimitReached
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<WebhookLimitReached>()("WebhookLimitReached", {
      message: Schema.String,
    }).pipe(Category.withQuotaError),
    code("webhook_limit_reached", 409),
  ) {}

/**
 * The instance is mid-transition, or a backing service was briefly
 * unavailable (409 or 503 `try_again`). Retried.
 */
export class TryAgain
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<TryAgain>()("TryAgain", {
      message: Schema.String,
    }).pipe(Category.withConflictError, /*@__PURE__*/ Category.withRetryable()),
    code("try_again", 409, 503),
  ) {}

/** No host can fit the requested shape on create (503 `no_capacity`). Retried. */
export class NoCapacity
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<NoCapacity>()("NoCapacity", {
      message: Schema.String,
    }).pipe(Category.withServerError, /*@__PURE__*/ Category.withRetryable()),
    code("no_capacity", 503),
  ) {}

/**
 * Copying a template's image into private storage failed on Agent37's side
 * (502 `image_ingest_failed`). Retried.
 */
export class ImageIngestFailed
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ImageIngestFailed>()("ImageIngestFailed", {
      message: Schema.String,
    }).pipe(Category.withServerError, /*@__PURE__*/ Category.withRetryable()),
    code("image_ingest_failed", 502),
  ) {}

/**
 * A container or host operation failed (502 or 500 `provisioning_failed`).
 * `detail` is the tail of the container's console log. Retried: a failed
 * create debits nothing.
 */
export class ProvisioningFailed
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ProvisioningFailed>()("ProvisioningFailed", {
      message: Schema.String,
      detail: /*@__PURE__*/ Schema.optional(Schema.String),
    }).pipe(Category.withServerError, /*@__PURE__*/ Category.withRetryable()),
    code("provisioning_failed", 502, 500),
  ) {}

/**
 * A sleep could not save the instance's memory; it sleeps without it
 * (502 `memory_not_saved`).
 */
export class MemoryNotSaved
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<MemoryNotSaved>()("MemoryNotSaved", {
      message: Schema.String,
    }).pipe(Category.withServerError),
    code("memory_not_saved", 502),
  ) {}

/** A second public URL for a port that already has one (409 `public_port_exists`). */
export class PublicPortExists
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<PublicPortExists>()("PublicPortExists", {
      message: Schema.String,
    }).pipe(Category.withAlreadyExistsError),
    code("public_port_exists", 409),
  ) {}

/** The SSH key's fingerprint is already registered in the workspace (409 `ssh_key_exists`). */
export class SshKeyExists
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<SshKeyExists>()("SshKeyExists", {
      message: Schema.String,
    }).pipe(Category.withAlreadyExistsError),
    code("ssh_key_exists", 409),
  ) {}

/**
 * The toolkit has no managed OAuth app and needs your own credentials; its
 * flat body names it in `toolkit` (422 `custom_auth_required`).
 */
export class CustomAuthRequired
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<CustomAuthRequired>()("CustomAuthRequired", {
      message: Schema.String,
      toolkit: /*@__PURE__*/ Schema.optional(Schema.String),
    }).pipe(Category.withBadRequestError),
    [flat("custom_auth_required", 422)],
  ) {}

// Transport errors between the caller and an instance's gateway.

/** The instance is suspended for non-payment (402 `instance_suspended`). */
export class InstanceSuspended
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<InstanceSuspended>()("InstanceSuspended", {
      message: Schema.String,
    }).pipe(Category.withQuotaError),
    [flat("instance_suspended", 402)],
  ) {}

/** The instance is asleep and its `auto_wake` is `false` (409 `auto_wake_disabled`). Start it, then retry. */
export class AutoWakeDisabled
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<AutoWakeDisabled>()("AutoWakeDisabled", {
      message: Schema.String,
    }).pipe(Category.withConflictError),
    [flat("auto_wake_disabled", 409)],
  ) {}

/** The instance is not running (502 `container_unavailable`). Start it, then retry. */
export class ContainerUnavailable
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ContainerUnavailable>()("ContainerUnavailable", {
      message: Schema.String,
    }).pipe(Category.withServerError),
    [flat("container_unavailable", 502)],
  ) {}

/** The instance's service did not answer on the routed port (502 `container_unreachable`). Retried. */
export class ContainerUnreachable
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ContainerUnreachable>()("ContainerUnreachable", {
      message: Schema.String,
    }).pipe(Category.withServerError, /*@__PURE__*/ Category.withRetryable()),
    [flat("container_unreachable", 502)],
  ) {}

/** The platform could not reach the instance's host (502 `upstream_unreachable`). Retried. */
export class UpstreamUnreachable
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<UpstreamUnreachable>()("UpstreamUnreachable", {
      message: Schema.String,
    }).pipe(Category.withServerError, /*@__PURE__*/ Category.withRetryable()),
    [flat("upstream_unreachable", 502)],
  ) {}

/** Too many simultaneous connections to one instance (503 `instance_saturated`). Retried. */
export class InstanceSaturated
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<InstanceSaturated>()("InstanceSaturated", {
      message: Schema.String,
    }).pipe(Category.withServerError, /*@__PURE__*/ Category.withRetryable()),
    [flat("instance_saturated", 503)],
  ) {}

/** The instance's host is still joining the platform network (503 `host_mesh_not_ready`). Retried. */
export class HostMeshNotReady
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<HostMeshNotReady>()("HostMeshNotReady", {
      message: Schema.String,
    }).pipe(Category.withServerError, /*@__PURE__*/ Category.withRetryable()),
    [flat("host_mesh_not_ready", 503)],
  ) {}

/** Waking a sleeping instance took over about 3 minutes (503 `wake_timeout`). Retried. */
export class WakeTimeout
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<WakeTimeout>()("WakeTimeout", {
      message: Schema.String,
    }).pipe(Category.withTimeoutError, /*@__PURE__*/ Category.withRetryable()),
    [flat("wake_timeout", 503)],
  ) {}

/** Waking a sleeping instance failed; the next request tries again (503 `wake_failed`). Retried. */
export class WakeFailed
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<WakeFailed>()("WakeFailed", {
      message: Schema.String,
    }).pipe(Category.withServerError, /*@__PURE__*/ Category.withRetryable()),
    [flat("wake_failed", 503)],
  ) {}

/**
 * The instance went silent for 15 minutes (504 `upstream_timeout`). The work
 * keeps running in the instance, so the call is not retried.
 */
export class UpstreamTimeout
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<UpstreamTimeout>()("UpstreamTimeout", {
      message: Schema.String,
    }).pipe(Category.withTimeoutError),
    [flat("upstream_timeout", 504)],
  ) {}

// Agent API codes.

/** A request field is invalid; `param` names it (400 `validation_error`). */
export class ValidationError
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ValidationError>()("ValidationError", {
      message: Schema.String,
      param: /*@__PURE__*/ Schema.optional(Schema.String),
      hint: /*@__PURE__*/ Schema.optional(Schema.String),
    }).pipe(Category.withBadRequestError),
    code("validation_error", 400),
  ) {}

/** The `path` is not a directory (400 `not_a_directory`). */
export class NotADirectory
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<NotADirectory>()("NotADirectory", {
      message: Schema.String,
    }).pipe(Category.withBadRequestError),
    code("not_a_directory", 400),
  ) {}

/** No response with that id (404 `response_not_found`). */
export class ResponseNotFound
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ResponseNotFound>()("ResponseNotFound", {
      message: Schema.String,
    }).pipe(Category.withNotFoundError),
    code("response_not_found", 404),
  ) {}

/** No profile with that name on the instance (404 `profile_not_found`). */
export class ProfileNotFound
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ProfileNotFound>()("ProfileNotFound", {
      message: Schema.String,
    }).pipe(Category.withNotFoundError),
    code("profile_not_found", 404),
  ) {}

/** No file or directory at that path (404 `file_not_found`). */
export class FileNotFound
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<FileNotFound>()("FileNotFound", {
      message: Schema.String,
    }).pipe(Category.withNotFoundError),
    code("file_not_found", 404),
  ) {}

/** The harness cannot rename sessions (405 `rename_unsupported`). */
export class RenameUnsupported
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<RenameUnsupported>()("RenameUnsupported", {
      message: Schema.String,
    }).pipe(Category.withBadRequestError),
    code("rename_unsupported", 405),
  ) {}

/**
 * A response is already running on the session; `response_id` names it
 * (409 `session_busy`).
 */
export class SessionBusy
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<SessionBusy>()("SessionBusy", {
      message: Schema.String,
      response_id: /*@__PURE__*/ Schema.optional(Schema.String),
    }).pipe(Category.withConflictError),
    code("session_busy", 409),
  ) {}

/** Another session already has the requested title (409 `title_conflict`). */
export class TitleConflict
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<TitleConflict>()("TitleConflict", {
      message: Schema.String,
    }).pipe(Category.withConflictError),
    code("title_conflict", 409),
  ) {}

/** A file is already at the path and `overwrite` is false (409 `file_exists`). */
export class FileExists
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<FileExists>()("FileExists", {
      message: Schema.String,
    }).pipe(Category.withAlreadyExistsError),
    code("file_exists", 409),
  ) {}

/** The file changed since `X-Expected-Mtime` (412 `modified`). */
export class FileModified
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<FileModified>()("FileModified", {
      message: Schema.String,
    }).pipe(Category.withConflictError),
    code("modified", 412),
  ) {}

/** A JSON request body over 2 MB (413 `payload_too_large`). */
export class PayloadTooLarge
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<PayloadTooLarge>()("PayloadTooLarge", {
      message: Schema.String,
    }).pipe(Category.withBadRequestError),
    code("payload_too_large", 413),
  ) {}

/** The agent backend failed without a more specific code (502 `agent_error`). */
export class AgentError
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<AgentError>()("AgentError", {
      message: Schema.String,
      hint: /*@__PURE__*/ Schema.optional(Schema.String),
    }).pipe(Category.withServerError),
    code("agent_error", 502),
  ) {}

/** The targeted harness is not provisioned on the instance, or is down (503 `agent_unavailable`). */
export class AgentUnavailable
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<AgentUnavailable>()("AgentUnavailable", {
      message: Schema.String,
      hint: /*@__PURE__*/ Schema.optional(Schema.String),
    }).pipe(Category.withServerError),
    code("agent_unavailable", 503),
  ) {}

/**
 * The errors declared on the Sandbox API: any of its operations can return
 * them, and each lists them as its `serviceErrors`. The documented codes,
 * then each of core's status classes.
 */
export const Agent37ServiceErrors = [
  InvalidApiKey,
  IpNotAllowed,
  InvalidRequest,
  ImageTooLarge,
  ActionForbidden,
  ResourceNotFound,
  InsufficientBalance,
  InstanceLimitReached,
  TierLimit,
  CapacityUnavailable,
  TemplateConflict,
  BuildConflict,
  DomainExists,
  WebhookLimitReached,
  TryAgain,
  RateLimited,
  NoCapacity,
  ImageIngestFailed,
  ProvisioningFailed,
  MemoryNotSaved,
  PublicPortExists,
  SshKeyExists,
  CustomAuthRequired,
  InternalError,
  ...API_ERRORS,
] as const;
export type Agent37ServiceError = InstanceType<(typeof Agent37ServiceErrors)[number]>;

/**
 * The errors declared on the Agent API: the transport errors of the
 * platform in front of each instance, the gateway's documented codes, then
 * each of core's status classes.
 */
export const Agent37AgentServiceErrors = [
  InvalidApiKey,
  IpNotAllowed,
  InstanceSuspended,
  ResourceNotFound,
  AutoWakeDisabled,
  InstanceLimitReached,
  ContainerUnavailable,
  ContainerUnreachable,
  UpstreamUnreachable,
  InstanceSaturated,
  HostMeshNotReady,
  WakeTimeout,
  WakeFailed,
  UpstreamTimeout,
  InternalError,
  ValidationError,
  NotADirectory,
  ResponseNotFound,
  ProfileNotFound,
  FileNotFound,
  RenameUnsupported,
  SessionBusy,
  TitleConflict,
  FileExists,
  FileModified,
  PayloadTooLarge,
  RateLimited,
  AgentError,
  AgentUnavailable,
  ...API_ERRORS,
] as const;
export type Agent37AgentServiceError = InstanceType<(typeof Agent37AgentServiceErrors)[number]>;
