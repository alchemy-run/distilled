import type { ErrorOf } from "@distilled.cloud/core/protocol";
import * as S from "@distilled.cloud/core/schema-lite-typed";
import { headerSymbol, makeAnnotation } from "@distilled.cloud/core/trait";
import { UnknownErrorFields } from "@distilled.cloud/core/unknown-error";
import * as Category from "./category.ts";
// Imported from the leaf module, not `traits.ts`: that one imports every
// protocol, and each protocol imports this file, so the annotation would not
// yet exist when these classes are built. See error-message.ts.
import * as T from "./error-message.ts";
import type { AwsProtocol } from "./protocol.ts";

/**
 * The canonical message member every error class carries.
 *
 * Tagged with `T.ErrorMessage` so the response parser can find the message
 * without guessing at spelling -- see the trait's docs and distilled #160.
 */
const ErrorMessage = /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage());

// Defined here rather than imported from traits.ts: that module imports every
// protocol, and each protocol imports this file.
const HttpHeader = (name: string) => makeAnnotation(headerSymbol, name);

/** The AWS request ID: `x-amz-request-id` on the response. */
const RequestId = /*@__PURE__*/ S.optional(S.String).pipe(
  /*@__PURE__*/ HttpHeader("x-amz-request-id"),
);

/** The server's wait hint from `Retry-After`, as a Duration. */
const RetryAfter = /*@__PURE__*/ S.optional(S.Duration).pipe(
  /*@__PURE__*/ HttpHeader("Retry-After"),
);

//==== Common AWS Errors ====
export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()("AccessDeniedException", {
    // AWS explains WHICH action/resource was denied in the message -- keep it
    // so callers (and test logs) can see the actual authorization failure.
    message: ErrorMessage,
    requestId: RequestId,
  }).pipe(Category.withAuthError) {}

export class ExpiredTokenException
  extends /*@__PURE__*/ S.TaggedError<ExpiredTokenException>()("ExpiredTokenException", {
    message: ErrorMessage,
    requestId: RequestId,
  }).pipe(Category.withAuthError) {}

export class IncompleteSignature
  extends /*@__PURE__*/ S.TaggedError<IncompleteSignature>()("IncompleteSignature", {
    message: ErrorMessage,
    requestId: RequestId,
  }).pipe(Category.withAuthError) {}

/** AWS retries every 500, 502, 503 and 504 (Retry Behavior 2.1). */
export class InternalFailure
  extends /*@__PURE__*/ S.TaggedError<InternalFailure>()("InternalFailure", {
    message: ErrorMessage,
    requestId: RequestId,
    retryAfter: RetryAfter,
  }).pipe(Category.withServerError, /*@__PURE__*/ Category.withRetryable()) {}

export class MalformedHttpRequestException
  extends /*@__PURE__*/ S.TaggedError<MalformedHttpRequestException>()(
    "MalformedHttpRequestException",
    { message: ErrorMessage, requestId: RequestId },
  ).pipe(Category.withBadRequestError) {}

export class NotAuthorized
  extends /*@__PURE__*/ S.TaggedError<NotAuthorized>()("NotAuthorized", {
    message: ErrorMessage,
    requestId: RequestId,
  }).pipe(Category.withAuthError) {}

export class OptInRequired
  extends /*@__PURE__*/ S.TaggedError<OptInRequired>()("OptInRequired", {
    message: ErrorMessage,
    requestId: RequestId,
  }).pipe(Category.withAuthError) {}

export class RequestAbortedException
  extends /*@__PURE__*/ S.TaggedError<RequestAbortedException>()("RequestAbortedException", {
    message: ErrorMessage,
    requestId: RequestId,
  }).pipe(Category.withAbortedError) {}

export class RequestEntityTooLargeException
  extends /*@__PURE__*/ S.TaggedError<RequestEntityTooLargeException>()(
    "RequestEntityTooLargeException",
    { message: ErrorMessage, requestId: RequestId },
  ).pipe(Category.withBadRequestError) {}

export class RequestExpired
  extends /*@__PURE__*/ S.TaggedError<RequestExpired>()("RequestExpired", {
    message: ErrorMessage,
    requestId: RequestId,
  }).pipe(Category.withBadRequestError, Category.withTimeoutError) {}

/** A transient error code in the AWS SDKs' retry rules. */
export class RequestTimeoutException
  extends /*@__PURE__*/ S.TaggedError<RequestTimeoutException>()("RequestTimeoutException", {
    message: ErrorMessage,
    requestId: RequestId,
    retryAfter: RetryAfter,
  }).pipe(Category.withTimeoutError, /*@__PURE__*/ Category.withRetryable()) {}

export class ServiceUnavailable
  extends /*@__PURE__*/ S.TaggedError<ServiceUnavailable>()("ServiceUnavailable", {
    message: ErrorMessage,
    requestId: RequestId,
    retryAfter: RetryAfter,
  }).pipe(Category.withServerError, /*@__PURE__*/ Category.withRetryable()) {}

export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()("ThrottlingException", {
    message: ErrorMessage,
    requestId: RequestId,
    retryAfter: RetryAfter,
  }).pipe(Category.withThrottlingError) {}

export class UnrecognizedClientException
  extends /*@__PURE__*/ S.TaggedError<UnrecognizedClientException>()(
    "UnrecognizedClientException",
    { message: ErrorMessage, requestId: RequestId },
  ).pipe(Category.withAuthError) {}

export class UnknownOperationException
  extends /*@__PURE__*/ S.TaggedError<UnknownOperationException>()("UnknownOperationException", {
    message: ErrorMessage,
    requestId: RequestId,
  }).pipe(Category.withBadRequestError) {}

export class ValidationError
  extends /*@__PURE__*/ S.TaggedError<ValidationError>()("ValidationError", {
    message: ErrorMessage,
    requestId: RequestId,
  }).pipe(Category.withBadRequestError) {}

export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()("ValidationException", {
    /** The human-readable validation failure reason from the service. */
    message: ErrorMessage,
    /** Machine-readable reason code (e.g. "FIELD_VALIDATION_FAILED"). */
    reason: /*@__PURE__*/ S.optional(S.String),
    /** Per-field validation failures, when the service reports them. */
    fieldList: /*@__PURE__*/ S.optional(S.Any),
    requestId: RequestId,
  }).pipe(Category.withBadRequestError) {}

export class OperationAborted
  extends /*@__PURE__*/ S.TaggedError<OperationAborted>()("OperationAborted", {
    message: ErrorMessage,
    requestId: RequestId,
  }).pipe(Category.withAbortedError) {}

/**
 * An error the operation does not declare. `code` is the wire error code
 * (e.g. "DryRunOperation"), `body` the parsed error body, `status` the
 * HTTP status, `requestId` the AWS request ID, and `retryAfter` the
 * server's wait hint when the response carried one.
 */
export class UnknownAwsError
  extends /*@__PURE__*/ S.TaggedError<UnknownAwsError>()("UnknownAwsError", {
    ...UnknownErrorFields,
    /** The AWS service SDK ID (e.g., "S3", "DynamoDB") */
    service: /*@__PURE__*/ S.optional(S.String),
    /** The operation name (e.g., "createBucket", "putObject") */
    operation: /*@__PURE__*/ S.optional(S.String),
    message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
    requestId: RequestId,
    retryAfter: RetryAfter,
  }) {}

/**
 * Check if an error is a transient network error that should be retried.
 * These are low-level fetch/socket errors that indicate temporary connectivity issues.
 */
export const isTransientNetworkError = (err: unknown): boolean => {
  if (typeof err !== "object" || err === null) return false;
  const e = err as { code?: string; name?: string; cause?: unknown };
  // Check for common transient error codes
  if (
    e.code === "UND_ERR_SOCKET" ||
    e.code === "ECONNRESET" ||
    e.code === "UND_ERR_CONNECT_TIMEOUT" ||
    e.code === "EPIPE" ||
    e.name === "FetchError"
  ) {
    return true;
  }
  // Also check the cause chain for nested errors (fetch wraps errors)
  if (e.cause) {
    return isTransientNetworkError(e.cause);
  }
  return false;
};

/**
 * Error thrown when a fetch request fails due to a transient network issue.
 * Marked as retryable so the default retry policy will automatically retry these.
 */
export class TransientFetchError
  extends /*@__PURE__*/ S.TaggedError<TransientFetchError>()("TransientFetchError", {
    message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
    cause: S.Any,
  }).pipe(Category.withNetworkError, /*@__PURE__*/ Category.withRetryable()) {}

export class InternalError
  extends /*@__PURE__*/ S.TaggedError<InternalError>()("InternalError", {
    message: ErrorMessage,
    requestId: RequestId,
    retryAfter: RetryAfter,
  }).pipe(Category.withServerError, /*@__PURE__*/ Category.withRetryable()) {}

/**
 * The endpoint rules reject the call's parameters (e.g. a region that is not
 * a valid DNS name, a malformed ARN). A configuration error: retrying
 * cannot succeed.
 */
export class EndpointError
  extends /*@__PURE__*/ S.TaggedError<EndpointError>()("EndpointError", {
    message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(Category.withConfigurationError) {}

/** Error when no rule matches in the ruleset */
export class NoMatchingRuleError
  extends /*@__PURE__*/ S.TaggedError<NoMatchingRuleError>()("NoMatchingRuleError", {
    message: ErrorMessage,
  }) {}

export class ParseError
  extends /*@__PURE__*/ S.TaggedError<ParseError>()("ParseError", {
    message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
    requestId: RequestId,
    retryAfter: RetryAfter,
  }) {}

/**
 * The errors declared on every AWS service: any operation can return them
 * without listing them. Every generated operation has this list as its
 * `serviceErrors` (a service whose Smithy model declares errors of its own
 * adds them after these), and the protocol matches a failed response's
 * error code against the operation's own classes and these.
 */
export const AwsServiceErrors = [
  AccessDeniedException,
  ExpiredTokenException,
  IncompleteSignature,
  InternalError,
  InternalFailure,
  MalformedHttpRequestException,
  NotAuthorized,
  OperationAborted,
  OptInRequired,
  RequestAbortedException,
  RequestEntityTooLargeException,
  RequestExpired,
  RequestTimeoutException,
  ServiceUnavailable,
  ThrottlingException,
  UnknownOperationException,
  UnrecognizedClientException,
  ValidationError,
  ValidationException,
] as const;

/**
 * The `serviceErrors` of a service whose Smithy model declares errors of
 * its own: {@link AwsServiceErrors}, then the service's.
 */
export const awsServiceErrorsWith = <
  const Own extends ReadonlyArray<abstract new (...args: any) => unknown>,
>(
  ...own: Own
): readonly [...typeof AwsServiceErrors, ...Own] => [...AwsServiceErrors, ...own];

/** An instance of one of {@link AwsServiceErrors}. */
export type AwsServiceError = InstanceType<(typeof AwsServiceErrors)[number]>;

/** The errors every AWS service declares, under their earlier name. */
export type CommonAwsError = AwsServiceError;

/**
 * What every AWS operation fails with besides its own errors: the errors
 * its service declares ({@link AwsServiceError}), the errors the protocol
 * declares (read from `AwsProtocol`'s type: a response it can't read, an
 * error code no class answers to, an input it refuses, an endpoint or a
 * signature it can't build, a failed request, and what the provided
 * `Credentials`, `Region` and `Endpoint` layers fail with: nothing, for keys
 * given directly; see `ProviderErrors`).
 */
export type CommonErrors = AwsServiceError | ErrorOf<typeof AwsProtocol>;
