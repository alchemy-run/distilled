/**
 * What the generated tunnel messages share -- hand-written: the socket's
 * service and its errors.
 */

import type * as Duplex from "@distilled.cloud/core/duplex";
import * as CoreSchema from "@distilled.cloud/core/schema-lite-typed";
import * as Context from "effect/Context";
import { LimrunParseError } from "./errors.ts";
import type { GuestSocketError } from "./guest-socket.ts";

/** The instance refused or ended the tunnel session with an `error` code. */
export class DestinationTunnelRefused
  extends /*@__PURE__*/ CoreSchema.TaggedError<DestinationTunnelRefused>()(
    "DestinationTunnelRefused",
    {
      message: CoreSchema.String,
      /** `unsupported_version`, `invalid_message`, `invalid_selector`, `already_active`, `unavailable` or `internal`. */
      code: CoreSchema.String,
    },
  ) {}

/** Why a running destination tunnel ended. */
export type DestinationTunnelError = DestinationTunnelRefused | GuestSocketError | LimrunParseError;

/** An open tunnel socket. */
export class TunnelConnection
  extends /*@__PURE__*/ Context.Service<
    TunnelConnection,
    Duplex.Connection<DestinationTunnelError>
  >()("LimrunTunnelConnection") {}

export const TunnelProtocol: Duplex.Protocol<TunnelConnection, DestinationTunnelError> = {
  connection: TunnelConnection,
  refused: ({ message }) => new DestinationTunnelRefused({ code: "internal", message }),
  timedOut: (type) =>
    new LimrunParseError({ body: type, cause: "the instance did not answer in time" }),
};
