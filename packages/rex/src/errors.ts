/**
 * Rex error types -- hand-written. Rex refuses a request with
 * `{ code, message, status }`; `RexProtocol` (protocol.ts) picks the class.
 */

import * as Category from "@distilled.cloud/core/category";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";

/** A reply that does not match its schema. `body` and `cause` leave out the values of a reply that holds a secret. */
export class RexParseError
  extends /*@__PURE__*/ Schema.TaggedError<RexParseError>()("RexParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/** An event that does not match its schema. The event stream goes on. */
export class RexEventDecodeError
  extends /*@__PURE__*/ Schema.TaggedError<RexEventDecodeError>()("RexEventDecodeError", {
    seq: Schema.Number,
    message: Schema.String,
    received: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/** A subscriber's events were not read fast enough. Its stream ends; the connection goes on. */
export class RexEventsDropped
  extends /*@__PURE__*/ Schema.TaggedError<RexEventsDropped>()("RexEventsDropped", {
    message: Schema.String,
    seq: Schema.Number,
    capacity: Schema.Number,
  }) {}

/** A refusal whose code and status are those of no service error. */
export class UnknownRexError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownRexError>()("UnknownRexError", {
    method: Schema.String,
    code: Schema.String,
    message: Schema.String,
    status: Schema.Number,
  }) {}

/** The server closed the connection before its welcome, or sent none in time. */
export class RexHandshakeFailed
  extends /*@__PURE__*/ Schema.TaggedError<RexHandshakeFailed>()("RexHandshakeFailed", {
    message: Schema.String,
    closeCode: /*@__PURE__*/ Schema.optional(Schema.Number),
    closeReason: /*@__PURE__*/ Schema.optional(Schema.String),
  }).pipe(Category.withNetworkError) {}

/** The connection ended: the server closed it, the socket failed, or its scope closed. */
export class TransportClosed
  extends /*@__PURE__*/ Schema.TaggedError<TransportClosed>()("TransportClosed", {
    message: Schema.String,
    cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }).pipe(Category.withNetworkError) {}

/**
 * The server broke the control protocol: `ParseError` (not JSON),
 * `InvalidMessage` (a message without what its type needs) or `TooLarge`
 * (over the `MaxMessageBytes` limit).
 */
export class ProtocolViolation
  extends /*@__PURE__*/ Schema.TaggedError<ProtocolViolation>()("ProtocolViolation", {
    reason: /*@__PURE__*/ Schema.Literals(["ParseError", "InvalidMessage", "TooLarge"]),
    message: Schema.String,
    received: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }).pipe(Category.withParseError) {}

const wireError = {
  code: Schema.String,
  message: Schema.String,
  status: Schema.Number,
};

export class BadRequest
  extends /*@__PURE__*/ Schema.TaggedError<BadRequest>()("BadRequest", wireError).pipe(
    Category.withBadRequestError,
  ) {}

export class NotFound
  extends /*@__PURE__*/ Schema.TaggedError<NotFound>()("NotFound", wireError).pipe(
    Category.withNotFoundError,
  ) {}

export class MethodNotFound
  extends /*@__PURE__*/ Schema.TaggedError<MethodNotFound>()("MethodNotFound", wireError).pipe(
    Category.withBadRequestError,
  ) {}

export class SessionNotFound
  extends /*@__PURE__*/ Schema.TaggedError<SessionNotFound>()("SessionNotFound", wireError).pipe(
    Category.withNotFoundError,
  ) {}

export class Conflict
  extends /*@__PURE__*/ Schema.TaggedError<Conflict>()("Conflict", wireError).pipe(
    Category.withConflictError,
  ) {}

export class NotSupported
  extends /*@__PURE__*/ Schema.TaggedError<NotSupported>()("NotSupported", wireError).pipe(
    Category.withBadRequestError,
  ) {}

export class Refused
  extends /*@__PURE__*/ Schema.TaggedError<Refused>()("Refused", wireError).pipe(
    Category.withAbortedError,
  ) {}

export class ClientUnavailable
  extends /*@__PURE__*/ Schema.TaggedError<ClientUnavailable>()(
    "ClientUnavailable",
    wireError,
  ).pipe(Category.withConflictError) {}

export class TooLarge
  extends /*@__PURE__*/ Schema.TaggedError<TooLarge>()("TooLarge", wireError).pipe(
    Category.withBadRequestError,
  ) {}

export class RevisionTooLow
  extends /*@__PURE__*/ Schema.TaggedError<RevisionTooLow>()("RevisionTooLow", wireError).pipe(
    Category.withBadRequestError,
  ) {}

export class Timeout
  extends /*@__PURE__*/ Schema.TaggedError<Timeout>()("Timeout", wireError).pipe(
    Category.withTimeoutError,
  ) {}

export class InternalError
  extends /*@__PURE__*/ Schema.TaggedError<InternalError>()("InternalError", wireError).pipe(
    Category.withServerError,
  ) {}

export class BlockUnavailable
  extends /*@__PURE__*/ Schema.TaggedError<BlockUnavailable>()("BlockUnavailable", wireError).pipe(
    Category.withConflictError,
  ) {}

/** Every service error, by the `code` Rex answers with. */
export const RexServiceErrors = {
  bad_request: BadRequest,
  not_found: NotFound,
  method_not_found: MethodNotFound,
  session_not_found: SessionNotFound,
  conflict: Conflict,
  not_supported: NotSupported,
  refused: Refused,
  client_unavailable: ClientUnavailable,
  too_large: TooLarge,
  revision_too_low: RevisionTooLow,
  timeout: Timeout,
  internal: InternalError,
  block_unavailable: BlockUnavailable,
} as const;
export type RexServiceError = InstanceType<
  (typeof RexServiceErrors)[keyof typeof RexServiceErrors]
>;
