/**
 * One WebSocket connection, for the SDK operations that need one.
 *
 * It dials once and never again: a session behind a socket (a ticket, a
 * cursor, a terminal) does not survive a new connection. A constructor that
 * throws, as the global `WebSocket` does for handshake headers or a malformed
 * URL, fails with `SocketError` like any other refused handshake.
 */

import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import type * as Scope from "effect/Scope";
import * as Socket from "effect/socket/Socket";

export type Frame = Uint8Array | string;

export interface WebSocketOptions {
  /** Subprotocols to offer in the opening handshake. */
  readonly protocols?: ReadonlyArray<string>;
  /** Handshake headers, which only Node and Bun constructors can send. */
  readonly headers?: Readonly<Record<string, string>>;
  /** How long to wait for the socket to open. @default "15 seconds" */
  readonly openTimeout?: Duration.Input;
}

/** An open WebSocket. It closes (1000) with the scope it was opened in. */
export interface WebSocketConnection {
  /** The next frames, in order. Fails once the socket closes, whatever the close code. */
  readonly pull: Effect.Effect<ReadonlyArray<Frame>, Socket.SocketError>;
  readonly write: (frame: Frame) => Effect.Effect<void, Socket.SocketError>;
  /** Closes the socket (1000) now, before its scope does. */
  readonly close: Effect.Effect<void, Socket.SocketError>;
}

/** Opens a WebSocket in the ambient scope and waits until it is open. */
export const openWebSocket = (
  url: string,
  options: WebSocketOptions = {},
): Effect.Effect<
  WebSocketConnection,
  Socket.SocketError,
  Scope.Scope | Socket.WebSocketConstructor
> =>
  Effect.gen(function* () {
    const makeWebSocket = yield* Socket.WebSocketConstructor;
    const protocols = options.protocols === undefined ? undefined : [...options.protocols];
    const socket = yield* Socket.fromWebSocket(
      Effect.acquireRelease(
        Effect.try({
          try: () =>
            makeWebSocket(
              url,
              options.headers === undefined ? protocols : { protocols, headers: options.headers },
            ),
          catch: (cause) =>
            new Socket.SocketError({
              reason: new Socket.SocketOpenError({ kind: "Unknown", cause }),
            }),
        }),
        (ws) => Effect.sync(() => ws.close(1000)),
      ),
      { openTimeout: options.openTimeout ?? "15 seconds", disableReconnects: true },
    );
    const reader = yield* socket.reader;
    const writer = yield* socket.writer;
    return {
      pull: reader.pull,
      write: (frame) => writer.write(frame),
      close: writer.write(new Socket.CloseEvent(1000)),
    } satisfies WebSocketConnection;
  });

/** The close a socket failed with, when the peer closed it. */
export const closeOf = (error: Socket.SocketError): Socket.SocketCloseError | undefined =>
  error.reason._tag === "SocketCloseError" ? error.reason : undefined;

/** `ws(s)://` for an `http(s)://` URL. */
export const toWebSocketUrl = (httpUrl: string): string => httpUrl.replace(/^http/i, "ws");
