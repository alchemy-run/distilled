/**
 * What the generated ACP operations share -- hand-written: the connection's
 * service, and how a refusal fails.
 */

import type * as Duplex from "@distilled.cloud/core/duplex";
import * as Context from "effect/Context";
import { AcpRequestFailed, type AcpConnectionError, type AcpParseError } from "./errors.ts";

export type { AcpConnectionError, AcpParseError };

/** What every ACP operation fails with besides its own errors. */
export type AcpOpError = AcpRequestFailed | AcpConnectionError | AcpParseError;

/** A connection to one agent; `Acp.connect` opens it. */
export class AcpConnection
  extends /*@__PURE__*/ Context.Service<AcpConnection, Duplex.Connection<AcpOpError>>()(
    "@distilled.cloud/acp/AcpConnection",
  ) {}

// No request timeout: a prompt turn runs as long as the agent works on it.
export const AcpProtocol: Duplex.Protocol<AcpConnection, AcpOpError> = {
  connection: AcpConnection,
  refused: ({ type, code, message, body }) =>
    new AcpRequestFailed({ method: type, code, message, body }),
  timedOut: (type) =>
    new AcpRequestFailed({ method: type, message: "the agent did not answer in time", body: null }),
};
