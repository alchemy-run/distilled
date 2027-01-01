/**
 * Codex error types -- hand-written.
 */

import * as Category from "@distilled.cloud/core/category";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";

/** A message from Codex that is not JSON-RPC, or does not match its schema. */
export class CodexParseError
  extends /*@__PURE__*/ Schema.TaggedError<CodexParseError>()("CodexParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/** Codex answered a request with a JSON-RPC error, for example -32600 for a request it refused. */
export class CodexRequestFailed
  extends /*@__PURE__*/ Schema.TaggedError<CodexRequestFailed>()("CodexRequestFailed", {
    method: Schema.String,
    code: /*@__PURE__*/ Schema.optional(Schema.Number),
    message: Schema.String,
    body: Schema.Unknown,
  }) {}

/** The connection to Codex failed or closed. */
export class CodexConnectionError
  extends /*@__PURE__*/ Schema.TaggedError<CodexConnectionError>()("CodexConnectionError", {
    message: Schema.String,
    cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }) {}
