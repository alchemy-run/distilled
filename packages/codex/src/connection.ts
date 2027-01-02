/**
 * A connection to a Codex app-server, as a layer -- hand-written. The
 * operations on it are generated from the app-server protocol schema.
 *
 * The SDK never starts Codex. The caller opens the connection (the stdio of a
 * `codex app-server` it started, a unix socket, or a WebSocket) and passes it
 * in as an Effect `Socket`. Codex sends one JSON-RPC message per line.
 */

import * as Duplex from "@distilled.cloud/core/duplex";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Socket from "effect/socket/Socket";
import { CodexConnectionError, CodexParseError } from "./errors.ts";
import { CodexConnection } from "./protocol.ts";
import { ASKS, EVENTS, type Handlers } from "./services/codex.ts";

export interface ConnectOptions<R> extends Handlers<R> {
  /** The open connection to the app-server. */
  readonly socket: Socket.Socket;
}

/**
 * A connection to the app-server on `socket`. It opens when the layer is built
 * and closes with the layer's scope. The `on*` handlers answer what Codex
 * asks; an ask with no handler is answered "method not found".
 */
export const connect = <R = never>({
  socket,
  ...handlers
}: ConnectOptions<R>): Layer.Layer<CodexConnection, CodexConnectionError, R> =>
  Layer.effect(
    CodexConnection,
    Effect.gen(function* () {
      const onUnreadable = ({ body, cause }: { body: unknown; cause: unknown }) =>
        new CodexParseError({ body, cause });
      return yield* Duplex.open<CodexConnectionError | CodexParseError, R>({
        events: EVENTS(),
        asks: ASKS(),
        handlers: handlers as Duplex.Handlers<R>,
        wire: Duplex.jsonRpc({ onUnreadable }),
        transport: yield* Duplex.lineTransport(socket, {
          onError: (cause) =>
            new CodexConnectionError({ message: "the connection to Codex failed", cause }),
          onTooLong: (message) => new CodexParseError({ body: message, cause: "line too long" }),
        }),
        onInvalid: onUnreadable,
        onClosed: () => new CodexConnectionError({ message: "Codex closed the connection" }),
        onOverflow: (type) =>
          new CodexConnectionError({ message: `${type} messages were not read fast enough` }),
      });
    }),
  );
