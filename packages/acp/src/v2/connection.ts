/**
 * A connection to an ACP v2 agent, as a layer -- hand-written. The operations
 * on it are generated from the v2 schema.
 */

import type * as Duplex from "@distilled.cloud/core/duplex";
import * as Layer from "effect/Layer";
import type * as Socket from "effect/socket/Socket";
import type { AcpConnectionError } from "../errors.ts";
import { open } from "../open.ts";
import { ASKS, EVENTS, type Handlers } from "../unstable-services/v2.ts";
import { AcpConnection } from "./protocol.ts";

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
