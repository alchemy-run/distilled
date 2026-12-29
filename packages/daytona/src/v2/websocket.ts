/**
 * One WebSocket connection for the toolbox and the sandbox events stream --
 * hand-written, internal.
 *
 * `Socket.makeWebSocket` calls the `WebSocketConstructor` inside an
 * `Effect.map`, so a constructor that throws (the global one does when it is
 * given handshake headers, and any one does for a malformed URL) would crash
 * the fiber. This dials through `Effect.try` instead, so that failure is a
 * `SocketError` like every other, and it never re-dials: each socket here is
 * one connection, with its own cursor or ticket.
 */

import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Socket from "effect/socket/Socket";

export interface OpenWebSocketOptions {
  /** Subprotocols to offer in the opening handshake. */
  readonly protocols?: ReadonlyArray<string>;
  /**
   * Handshake headers. Only Node and Bun constructors take them; the global
   * `WebSocket` refuses, and the socket fails with a `SocketOpenError`.
   */
  readonly headers?: Readonly<Record<string, string>>;
  /** How long to wait for the socket to open. @default 15 seconds */
  readonly openTimeout?: Duration.Input;
}

/** A socket over one WebSocket connection, closed (1000) with the reader's scope. */
export const openWebSocket = (
  url: string,
  options: OpenWebSocketOptions = {},
): Effect.Effect<Socket.Socket, never, Socket.WebSocketConstructor> =>
  Socket.WebSocketConstructor.use((makeWs) => {
    const protocols = options.protocols === undefined ? undefined : [...options.protocols];
    const constructorOptions: Socket.WebSocketConstructorOptions | undefined =
      options.headers === undefined ? protocols : { protocols, headers: options.headers };
    return Socket.fromWebSocket(
      Effect.acquireRelease(
        Effect.try({
          try: () => makeWs(url, constructorOptions),
          catch: (cause) =>
            new Socket.SocketError({
              reason: new Socket.SocketOpenError({ kind: "Unknown", cause }),
            }),
        }),
        (ws) => Effect.sync(() => ws.close(1000)),
      ),
      { openTimeout: options.openTimeout ?? "15 seconds", disableReconnects: true },
    );
  });

/** The close code a socket failure carries, when the peer closed the socket. */
export const closeCodeOf = (error: Socket.SocketError): number | undefined =>
  error.reason._tag === "SocketCloseError" ? error.reason.code : undefined;

/** `ws(s)://` for an `http(s)://` URL. */
export const toWebSocketUrl = (httpUrl: string): string => httpUrl.replace(/^http/i, "ws");
