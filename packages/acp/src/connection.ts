/**
 * A connection to an ACP agent, as a layer -- hand-written. The operations on
 * it are generated from the ACP schema.
 *
 * The SDK never starts the agent. The caller opens the connection (a TCP or
 * unix socket, a WebSocket, or the stdio of a process it started) and passes
 * it in as an Effect `Socket`. ACP sends one JSON-RPC 2.0 message per line.
 */

import * as Duplex from "@distilled.cloud/core/duplex";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Socket from "effect/socket/Socket";
import { AcpConnectionError, AcpParseError } from "./errors.ts";
import { AcpConnection } from "./protocol.ts";
import { ASKS, EVENTS, type Handlers } from "./services/acp.ts";

export interface ConnectOptions<R> extends Handlers<R> {
  /** The open connection to the agent. */
  readonly socket: Socket.Socket;
}

/**
 * A connection to the agent on `socket`. It opens when the layer is built and
 * closes with the layer's scope. The `on*` handlers answer what the agent
 * asks; an ask with no handler is answered "method not found". Interrupting a
 * call sends the agent `$/cancel_request`, and one from the agent interrupts
 * the handler of its ask.
 */
export const connect = <R = never>({
  socket,
  ...handlers
}: ConnectOptions<R>): Layer.Layer<AcpConnection, AcpConnectionError, R> =>
  Layer.effect(
    AcpConnection,
    Effect.gen(function* () {
      const onUnreadable = ({ body, cause }: { body: unknown; cause: unknown }) =>
        new AcpParseError({ body, cause });
      return yield* Duplex.open<AcpConnectionError | AcpParseError, R>({
        events: EVENTS(),
        asks: ASKS(),
        handlers: handlers as Duplex.Handlers<R>,
        wire: Duplex.jsonRpc({
          onUnreadable,
          cancellation: { method: "$/cancel_request", idParam: "requestId" },
        }),
        transport: yield* Duplex.lineTransport(socket, {
          onError: (cause) =>
            new AcpConnectionError({ message: "the connection to the agent failed", cause }),
        }),
        onInvalid: onUnreadable,
        onClosed: () => new AcpConnectionError({ message: "the agent closed the connection" }),
        onOverflow: (type) =>
          new AcpConnectionError({ message: `${type} messages were not read fast enough` }),
      });
    }),
  );
