import * as Category from "@distilled.cloud/core/category";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import * as T from "@distilled.cloud/core/trait";

/** A result that failed `core/response-validation`. */
export class AcpParseError
  extends /*@__PURE__*/ Schema.TaggedError<AcpParseError>()("AcpParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/** A wire error no declared class matched. */
export class UnknownAcpError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownAcpError>()("UnknownAcpError", {
    method: Schema.String,
    code: Schema.Number,
    message: Schema.String,
    data: Schema.optional(Schema.Unknown),
  }) {}

const wireError = {
  code: Schema.Number,
  message: Schema.String,
  data: Schema.optional(Schema.Unknown),
};

/** -32700: the peer received invalid JSON. */
export class InvalidJson
  extends /*@__PURE__*/ T.applyErrorMatchers(
    Schema.TaggedError<InvalidJson>()("InvalidJson", wireError).pipe(Category.withBadRequestError),
    [{ code: -32700 }],
  ) {}

/** -32600: the message was not a valid request object. */
export class InvalidRequest
  extends /*@__PURE__*/ T.applyErrorMatchers(
    Schema.TaggedError<InvalidRequest>()("InvalidRequest", wireError).pipe(
      Category.withBadRequestError,
    ),
    [{ code: -32600 }],
  ) {}

/** -32601: the method does not exist or is not available. */
export class MethodNotFound
  extends /*@__PURE__*/ T.applyErrorMatchers(
    Schema.TaggedError<MethodNotFound>()("MethodNotFound", wireError).pipe(
      Category.withBadRequestError,
    ),
    [{ code: -32601 }],
  ) {}

/** -32602: invalid method parameters. */
export class InvalidParams
  extends /*@__PURE__*/ T.applyErrorMatchers(
    Schema.TaggedError<InvalidParams>()("InvalidParams", wireError).pipe(
      Category.withBadRequestError,
    ),
    [{ code: -32602 }],
  ) {}

/** -32603: internal JSON-RPC error. */
export class InternalError
  extends /*@__PURE__*/ T.applyErrorMatchers(
    Schema.TaggedError<InternalError>()("InternalError", wireError).pipe(Category.withServerError),
    [{ code: -32603 }],
  ) {}

/** -32800: the request was cancelled. */
export class RequestCancelled
  extends /*@__PURE__*/ T.applyErrorMatchers(
    Schema.TaggedError<RequestCancelled>()("RequestCancelled", wireError).pipe(
      Category.withAbortedError,
    ),
    [{ code: -32800 }],
  ) {}

/** -32000: authentication is required before this operation. */
export class AuthenticationRequired
  extends /*@__PURE__*/ T.applyErrorMatchers(
    Schema.TaggedError<AuthenticationRequired>()("AuthenticationRequired", wireError).pipe(
      Category.withAuthError,
    ),
    [{ code: -32000 }],
  ) {}

/** -32002: a resource, such as a session, was not found. */
export class ResourceNotFound
  extends /*@__PURE__*/ T.applyErrorMatchers(
    Schema.TaggedError<ResourceNotFound>()("ResourceNotFound", wireError).pipe(
      Category.withNotFoundError,
    ),
    [{ code: -32002 }],
  ) {}

/** -32022 (v2): no protocol version the agent supports is at or below the requested one. */
export class UnsupportedProtocolVersion
  extends /*@__PURE__*/ T.applyErrorMatchers(
    Schema.TaggedError<UnsupportedProtocolVersion>()("UnsupportedProtocolVersion", wireError).pipe(
      Category.withBadRequestError,
    ),
    [{ code: -32022 }],
  ) {}

/** -32003 (unstable): a quota limit was reached. */
export class QuotaExceeded
  extends /*@__PURE__*/ T.applyErrorMatchers(
    Schema.TaggedError<QuotaExceeded>()("QuotaExceeded", wireError).pipe(Category.withQuotaError),
    [{ code: -32003 }],
  ) {}

/** -32004 (unstable): the receiver, or a service it depends on, is at capacity. */
export class Overloaded
  extends /*@__PURE__*/ T.applyErrorMatchers(
    Schema.TaggedError<Overloaded>()("Overloaded", wireError).pipe(
      Category.withServerError,
      /*@__PURE__*/ Category.withRetryable(),
    ),
    [{ code: -32004 }],
  ) {}

/** What any ACP v1 request may fail with. */
export const AcpV1ServiceErrors = [
  InvalidJson,
  InvalidRequest,
  MethodNotFound,
  InvalidParams,
  InternalError,
  RequestCancelled,
  AuthenticationRequired,
  ResourceNotFound,
] as const;
export type AcpV1ServiceError = InstanceType<(typeof AcpV1ServiceErrors)[number]>;

/** What any ACP v2 request may fail with. */
export const AcpV2ServiceErrors = [...AcpV1ServiceErrors, UnsupportedProtocolVersion] as const;
export type AcpV2ServiceError = InstanceType<(typeof AcpV2ServiceErrors)[number]>;

/** What any request of the unstable v1 schema may fail with. */
export const AcpV1UnstableServiceErrors = [
  ...AcpV1ServiceErrors,
  QuotaExceeded,
  Overloaded,
] as const;
export type AcpV1UnstableServiceError = InstanceType<(typeof AcpV1UnstableServiceErrors)[number]>;

/** What any request of the unstable v2 schema may fail with. */
export const AcpV2UnstableServiceErrors = [
  ...AcpV2ServiceErrors,
  QuotaExceeded,
  Overloaded,
] as const;
export type AcpV2UnstableServiceError = InstanceType<(typeof AcpV2UnstableServiceErrors)[number]>;
