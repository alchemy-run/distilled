/**
 * Opens a connection to an ACP agent -- hand-written. Every version of the
 * protocol sends one JSON-RPC 2.0 message per line; the versions differ in
 * their messages.
 */

import * as Duplex from "@distilled.cloud/core/duplex";
import * as Effect from "effect/Effect";
import type * as Socket from "effect/socket/Socket";
import { AcpConnectionError, AcpParseError } from "./errors.ts";

export const open = <R>(options: {
  readonly socket: Socket.Socket;
  readonly events: ReadonlyArray<Duplex.Event>;
  readonly asks: ReadonlyArray<Duplex.Ask>;
  readonly handlers: Duplex.Handlers<R>;
}) =>
  Effect.gen(function* () {
    const onUnreadable = ({ body, cause }: { body: unknown; cause: unknown }) =>
      new AcpParseError({ body, cause });
    return yield* Duplex.open<AcpConnectionError | AcpParseError, R>({
      events: options.events,
      asks: options.asks,
      handlers: options.handlers,
      wire: Duplex.jsonRpc({ onUnreadable }),
      transport: yield* Duplex.lineTransport(options.socket, {
        onError: (cause) =>
          new AcpConnectionError({ message: "the connection to the agent failed", cause }),
        onTooLong: (message) => new AcpParseError({ body: message, cause: "line too long" }),
      }),
      onInvalid: onUnreadable,
      onClosed: () => new AcpConnectionError({ message: "the agent closed the connection" }),
      onOverflow: (type) =>
        new AcpConnectionError({ message: `${type} messages were not read fast enough` }),
    });
  });
