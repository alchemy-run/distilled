/**
 * TCP connections into a macOS instance's guest -- hand-written.
 *
 * A macOS instance has no public inbound address. `{apiUrl}/port-forward`
 * carries TCP connections to one guest port over a WebSocket, as
 * `MacosClient.startPortForward` in Limrun's TypeScript SDK does, in its
 * multiplexed mode (`?port=<port>&mode=multiplexed`):
 *
 *   every binary frame is a 4-byte big-endian connection id the client
 *   picks, then the payload. The instance dials the guest port when a new id
 *   first carries a payload. A frame with the id alone closes that
 *   connection, in either direction; there is no half-close. A guest port
 *   that refuses the dial answers with the close frame and no payload.
 *
 * {@link connect} is one connection, as a layer, and {@link read},
 * {@link write}, {@link close} and {@link exchange} are operations on it. To
 * make several connections over one WebSocket, provide {@link forward} and a
 * {@link connection} for each.
 *
 * Nothing here listens on a local port, so it runs on Workers, Bun and Node
 * alike. The bytes are raw TCP: HTTP through a connection is the caller's to
 * frame and parse.
 */

import { InvalidInput } from "@distilled.cloud/core/protocol-http";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import type * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Latch from "effect/Latch";
import * as Layer from "effect/Layer";
import * as Queue from "effect/Queue";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import {
  GuestSocketError,
  openGuestSocket,
  type GuestSocketContext,
  type GuestSocketOpenError,
} from "./guest-socket.ts";

/**
 * The guest closed a connection before sending a byte. That is how the
 * instance reports a dial nothing accepted: no process listens on the port.
 */
export class GuestPortRefused
  extends /*@__PURE__*/ Schema.TaggedError<GuestPortRefused>()("GuestPortRefused", {
    message: Schema.String,
    port: Schema.Number,
  }) {}

/** A write to a connection that is closed, by either side. */
export class GuestConnectionClosed
  extends /*@__PURE__*/ Schema.TaggedError<GuestConnectionClosed>()("GuestConnectionClosed", {
    message: Schema.String,
    port: Schema.Number,
    connectionId: Schema.Number,
  }) {}

export interface PortForwardRequest {
  /** The guest TCP port, 1 to 65535. */
  readonly port: number;
}

/** Why a guest connection's bytes stopped. */
export type GuestConnectionReadError = GuestPortRefused | GuestSocketError;

/** Why a write to a guest connection failed. */
export type GuestConnectionWriteError = GuestConnectionClosed | GuestSocketError;

/** Why a port forward did not open. */
export type PortForwardOpenError = GuestSocketOpenError | InvalidInput;

interface GuestTcpConnection {
  readonly port: number;
  /** The connection id on the port forward's WebSocket. */
  readonly id: number;
  /**
   * The bytes the guest sends, until it closes the connection. Read it once.
   * Fails with {@link GuestPortRefused} when the guest closes before sending
   * a byte, and with {@link GuestSocketError} when the WebSocket closes first.
   */
  readonly read: Stream.Stream<Uint8Array, GuestConnectionReadError>;
  /** Sends bytes to the guest; a string is sent as UTF-8. */
  readonly write: (data: Uint8Array | string) => Effect.Effect<void, GuestConnectionWriteError>;
  /** Closes the connection in both directions and ends `read`. */
  readonly close: Effect.Effect<void>;
}

/**
 * One TCP connection to a guest port. It closes with the scope of the layer
 * that opened it ({@link connect} or {@link connection}), or with {@link close}.
 */
export class GuestConnection
  extends /*@__PURE__*/ Context.Service<GuestConnection, GuestTcpConnection>()(
    "LimrunGuestConnection",
  ) {}

/**
 * A port forward: one WebSocket that carries any number of connections to
 * one guest port. It closes, with every connection on it, with the scope of
 * the layer that opened it ({@link forward}). The connections share the
 * WebSocket's flow control: one whose bytes are not read holds up the others
 * until it is read or closed.
 */
export class PortForward
  extends /*@__PURE__*/ Context.Service<
    PortForward,
    {
      readonly port: number;
      readonly connect: Effect.Effect<GuestTcpConnection, GuestSocketError, Scope.Scope>;
    }
  >()("LimrunPortForward") {}

const MAX_CONNECTION_ID = 0xffff_ffff;
const READ_BUFFER = 16;

const encoder = new TextEncoder();

const connectionHeader = (id: number): Uint8Array => {
  const header = new Uint8Array(4);
  new DataView(header.buffer).setUint32(0, id, false);
  return header;
};

const dataFrame = (id: number, payload: Uint8Array): Uint8Array => {
  const frame = new Uint8Array(4 + payload.length);
  new DataView(frame.buffer).setUint32(0, id, false);
  frame.set(payload, 4);
  return frame;
};

const concatBytes = (chunks: ReadonlyArray<Uint8Array>): Uint8Array => {
  const out = new Uint8Array(chunks.reduce((size, chunk) => size + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
};

interface OpenConnection {
  readonly queue: Queue.Queue<Uint8Array, GuestConnectionReadError | Cause.Done>;
  readonly closed: Latch.Latch;
  received: boolean;
}

const validPort = (port: number) => Number.isInteger(port) && port >= 1 && port <= 65535;

const openForward = (
  request: PortForwardRequest,
): Effect.Effect<PortForward["Service"], PortForwardOpenError, Scope.Scope | GuestSocketContext> =>
  Effect.gen(function* () {
    const { port } = request;
    if (!validPort(port)) {
      return yield* Effect.fail(
        new InvalidInput({
          member: "port",
          message: `port must be an integer from 1 to 65535, not ${port}`,
        }),
      );
    }
    const socket = yield* openGuestSocket("/port-forward", {
      port: String(port),
      mode: "multiplexed",
    });
    const connections = new Map<number, OpenConnection>();
    let closedWith: GuestSocketError | undefined;
    let nextId = 1;

    const protocolError = (message: string) => new GuestSocketError({ path: socket.path, message });

    const dispatch = (frame: Uint8Array | string) => {
      if (typeof frame === "string") {
        return Effect.fail(protocolError("/port-forward sent a text frame"));
      }
      if (frame.length < 4) {
        return Effect.fail(protocolError(`/port-forward sent a ${frame.length}-byte frame`));
      }
      const id = new DataView(frame.buffer, frame.byteOffset, 4).getUint32(0, false);
      const connection = connections.get(id);
      if (connection === undefined) return Effect.void;
      if (frame.length === 4) {
        connections.delete(id);
        return connection.received
          ? Queue.end(connection.queue)
          : Queue.fail(
              connection.queue,
              new GuestPortRefused({
                port,
                message: `guest port ${port} closed connection ${id} before sending a byte: nothing listens on it, or it closed at once`,
              }),
            );
      }
      connection.received = true;
      return Effect.raceFirst(
        Queue.offer(connection.queue, frame.subarray(4)),
        connection.closed.await,
      );
    };

    yield* Effect.gen(function* () {
      while (true) {
        const frames = yield* socket.pull;
        for (const frame of frames) yield* dispatch(frame);
      }
    }).pipe(
      Effect.catch((error) =>
        Effect.gen(function* () {
          closedWith = error;
          const open = [...connections.values()];
          connections.clear();
          for (const connection of open) yield* Queue.fail(connection.queue, error);
        }),
      ),
      Effect.forkScoped,
    );

    const connect: PortForward["Service"]["connect"] = Effect.gen(function* () {
      if (closedWith !== undefined) return yield* Effect.fail(closedWith);
      const id = nextId;
      nextId = nextId === MAX_CONNECTION_ID ? 1 : nextId + 1;
      const queue = yield* Queue.bounded<Uint8Array, GuestConnectionReadError | Cause.Done>(
        READ_BUFFER,
      );
      const closed = yield* Latch.make();
      const connection: OpenConnection = { queue, closed, received: false };
      connections.set(id, connection);

      const isOpen = () => connections.get(id) === connection;
      const close = Effect.suspend(() => {
        if (!isOpen()) return Effect.void;
        connections.delete(id);
        return Queue.end(queue).pipe(
          Effect.andThen(closed.open),
          Effect.andThen(socket.write(connectionHeader(id))),
          Effect.ignore({ log: "Debug" }),
        );
      });
      yield* Effect.addFinalizer(() => close);

      const write = (data: Uint8Array | string) =>
        Effect.suspend((): Effect.Effect<void, GuestConnectionWriteError> => {
          if (!isOpen()) {
            return Effect.fail(
              new GuestConnectionClosed({
                port,
                connectionId: id,
                message: `connection ${id} to guest port ${port} is closed`,
              }),
            );
          }
          const payload = typeof data === "string" ? encoder.encode(data) : data;
          return payload.length === 0 ? Effect.void : socket.write(dataFrame(id, payload));
        });

      const read = Stream.fromQueue(queue);

      return {
        port,
        id,
        read,
        write,
        close,
      } satisfies GuestTcpConnection;
    });

    return { port, connect };
  });

/**
 * A port forward to a guest TCP port of the instance on the fiber's
 * `InstanceConnection`. Needs a `Socket.WebSocketConstructor`
 * (`Socket.layerWebSocketConstructorGlobal` on any runtime with a global
 * `WebSocket`).
 */
export const forward = (
  request: PortForwardRequest,
): Layer.Layer<PortForward, PortForwardOpenError, GuestSocketContext> =>
  Layer.effect(PortForward, openForward(request));

/** One connection over the {@link PortForward} provided to it. Each call is a new connection. */
export const connection = (): Layer.Layer<GuestConnection, GuestSocketError, PortForward> =>
  Layer.effect(
    GuestConnection,
    PortForward.use((open) => open.connect),
  );

/** One connection to a guest TCP port, on a port forward of its own. */
export const connect = (
  request: PortForwardRequest,
): Layer.Layer<GuestConnection, PortForwardOpenError, GuestSocketContext> =>
  Layer.effect(
    GuestConnection,
    Effect.flatMap(openForward(request), (open) => open.connect),
  );

/**
 * The bytes the guest sends, until it closes the connection. Read it once.
 * Fails with {@link GuestPortRefused} when the guest closes before sending
 * a byte, and with {@link GuestSocketError} when the WebSocket closes first.
 */
export const read = (): Stream.Stream<Uint8Array, GuestConnectionReadError, GuestConnection> =>
  Stream.unwrap(GuestConnection.use((open) => Effect.succeed(open.read)));

/** Sends bytes to the guest; a string is sent as UTF-8. */
export const write = (input: {
  readonly data: Uint8Array | string;
}): Effect.Effect<void, GuestConnectionWriteError, GuestConnection> =>
  GuestConnection.use((open) => open.write(input.data));

/** Closes the connection in both directions and ends {@link read}. */
export const close = (): Effect.Effect<void, never, GuestConnection> =>
  GuestConnection.use((open) => open.close);

/**
 * Sends `data`, then reads until the guest closes the connection: one
 * request and its whole response, for protocols where the server closes
 * after answering (HTTP/1.1 with `Connection: close`).
 */
export const exchange = (input: {
  readonly data: Uint8Array | string;
}): Effect.Effect<
  Uint8Array,
  GuestConnectionReadError | GuestConnectionWriteError,
  GuestConnection
> => write(input).pipe(Effect.andThen(Stream.runCollect(read())), Effect.map(concatBytes));
