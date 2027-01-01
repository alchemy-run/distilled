/**
 * A connection to an ACP agent, as a layer -- hand-written. The operations on
 * it are generated from the ACP schema.
 *
 * The SDK never starts the agent. The caller opens the connection (a TCP or
 * unix socket, a WebSocket, or the stdio of a process it started) and passes
 * it in as an Effect `Socket`. ACP sends one JSON-RPC 2.0 message per line.
 */

import type * as Duplex from "@distilled.cloud/core/duplex";
import * as Layer from "effect/Layer";
import type * as Socket from "effect/socket/Socket";
import type { AcpConnectionError } from "./errors.ts";
import { open } from "./open.ts";
import { AcpConnection } from "./protocol.ts";
import { ASKS, EVENTS, type Handlers } from "./services/acp.ts";

export interface ConnectOptions<R> extends Handlers<R> {
  /** The open connection to the agent. */
  readonly socket: Socket.Socket;
}

/**
 * A connection to the agent on `socket`. It opens when the layer is built and
 * closes with the layer's scope. The `on*` handlers answer what the agent
 * asks; an ask with no handler is answered "method not found".
 */
export const connect = <R = never>({
  socket,
  ...handlers
}: ConnectOptions<R>): Layer.Layer<AcpConnection, AcpConnectionError, R> =>
  Layer.effect(
    AcpConnection,
    open({
      socket,
      events: EVENTS(),
      asks: ASKS(),
      handlers: handlers as Duplex.Handlers<R>,
    }),
  );
