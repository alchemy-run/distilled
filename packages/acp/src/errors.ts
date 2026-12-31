/**
 * ACP error types -- hand-written.
 */

import * as Category from "@distilled.cloud/core/category";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";

/** A message from the agent that is not JSON-RPC, or does not match its schema. */
export class AcpParseError
  extends /*@__PURE__*/ Schema.TaggedError<AcpParseError>()("AcpParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The agent answered a request with a JSON-RPC error. `code` is ACP's
 * `ErrorCode`, for example -32000 (authentication required) or -32002
 * (resource not found).
 */
export class AcpRequestFailed
  extends /*@__PURE__*/ Schema.TaggedError<AcpRequestFailed>()("AcpRequestFailed", {
    method: Schema.String,
    code: /*@__PURE__*/ Schema.optional(Schema.Number),
    message: Schema.String,
    body: Schema.Unknown,
  }) {}

/** The connection to the agent failed or closed. */
export class AcpConnectionError
  extends /*@__PURE__*/ Schema.TaggedError<AcpConnectionError>()("AcpConnectionError", {
    message: Schema.String,
    cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }) {}
