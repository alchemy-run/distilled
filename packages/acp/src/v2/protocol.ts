/**
 * What the generated ACP v2 operations share -- hand-written. A connection
 * speaks one version, so v2 has its own connection service.
 */

import type * as Duplex from "@distilled.cloud/core/duplex";
import * as Context from "effect/Context";
import * as V1 from "../protocol.ts";
import type { AcpOpError } from "../protocol.ts";

export type { AcpConnectionError, AcpOpError, AcpParseError } from "../protocol.ts";

/** A connection to one agent that speaks ACP v2; this module's `connect` opens it. */
export class AcpConnection
  extends /*@__PURE__*/ Context.Service<AcpConnection, Duplex.Connection<AcpOpError>>()(
    "@distilled.cloud/acp/v2/AcpConnection",
  ) {}

export const AcpProtocol: Duplex.Protocol<AcpConnection, AcpOpError> = {
  connection: AcpConnection,
  refused: V1.AcpProtocol.refused,
  timedOut: V1.AcpProtocol.timedOut,
};
