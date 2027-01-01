/**
 * What the generated Codex operations share -- hand-written: the connection's
 * service, and how a refusal fails.
 */

import type * as Duplex from "@distilled.cloud/core/duplex";
import * as Context from "effect/Context";
import { CodexRequestFailed, type CodexConnectionError, type CodexParseError } from "./errors.ts";

export type { CodexConnectionError, CodexParseError };

/** What every Codex operation fails with besides its own errors. */
export type CodexOpError = CodexRequestFailed | CodexConnectionError | CodexParseError;

/** A connection to one app-server; `Codex.connect` opens it. */
export class CodexConnection
  extends /*@__PURE__*/ Context.Service<CodexConnection, Duplex.Connection<CodexOpError>>()(
    "@distilled.cloud/codex/CodexConnection",
  ) {}

// No request timeout: a request can wait on a turn that runs for minutes.
export const CodexProtocol: Duplex.Protocol<CodexConnection, CodexOpError> = {
  connection: CodexConnection,
  refused: ({ type, code, message, body }) =>
    new CodexRequestFailed({ method: type, code, message, body }),
  timedOut: (type) =>
    new CodexRequestFailed({ method: type, message: "Codex did not answer in time", body: null }),
};
