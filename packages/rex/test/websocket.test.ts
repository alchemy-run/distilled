import * as fs from "node:fs";
import * as http from "node:http";
import * as os from "node:os";
import * as path from "node:path";
import { ConfigError } from "@distilled.cloud/core/config";
import { InvalidInput } from "@distilled.cloud/core/protocol-http";
import * as NodeWS from "@effect/platform-node/NodeWS";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { afterEach, describe, expect, test } from "vitest";
import {
  API_REVISION,
  CONTROL_PATH,
  CONTROL_SUBPROTOCOL,
  Data,
  layer,
  RexConnection,
  TransportClosed,
} from "../src/index.ts";
import * as RexUnix from "../src/unix-socket.ts";

const LIMIT = 4096;

const decodeFrame = Schema.decodeSync(
  Schema.fromJsonString(
    Schema.Struct({
      type: Schema.String,
      id: Schema.optionalKey(Schema.String),
      method: Schema.optionalKey(Schema.String),
    }),
  ),
);

const closers: Array<() => void> = [];
afterEach(() => {
  for (const close of closers.splice(0)) close();
});

interface Seen {
  readonly paths: Array<string | undefined>;
  readonly protocols: Array<string>;
  readonly sizes: Array<number>;
  readonly closes: Array<number>;
}

const serveRex = async (listen: (server: http.Server) => Promise<void>): Promise<Seen> => {
  const seen: Seen = { paths: [], protocols: [], sizes: [], closes: [] };
  const server = http.createServer();
  const wss = new NodeWS.WebSocketServer({
    server,
    path: CONTROL_PATH,
    maxPayload: LIMIT,
    handleProtocols: (protocols) =>
      protocols.has(CONTROL_SUBPROTOCOL) ? CONTROL_SUBPROTOCOL : false,
  });
  let seq = 0;
  wss.on("connection", (socket, request) => {
    seen.paths.push(request.url);
    seen.protocols.push(socket.protocol);
    socket.on("close", (code) => seen.closes.push(code));
    socket.on("message", (data: Buffer) => {
      seen.sizes.push(data.length);
      const frame = decodeFrame(data.toString("utf8"));
      if (frame.type === "hello") {
        socket.send(
          JSON.stringify({
            type: "welcome",
            protocol: CONTROL_SUBPROTOCOL,
            limits: { max_message_bytes: LIMIT },
            api_revision: API_REVISION,
            api_server_revision: API_REVISION,
          }),
        );
        return;
      }
      if (frame.method === "drop") {
        socket.terminate();
        return;
      }
      seq += 1;
      socket.send(
        JSON.stringify({
          type: "event",
          seq,
          payload: { type: "session_view_changed", payload: { revision: seq } },
        }),
      );
      socket.send(
        JSON.stringify({ type: "response", id: frame.id, seq, payload: { method: frame.method } }),
      );
    });
  });
  await listen(server);
  closers.push(() => {
    for (const client of wss.clients) client.terminate();
    wss.close();
    server.close();
  });
  return seen;
};

const onPort = (server: http.Server): Promise<string> =>
  new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve(typeof address === "object" && address !== null ? `${address.port}` : "");
    }),
  );

const spacedSocketPath = (): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rex sock "));
  closers.push(() => fs.rmSync(dir, { recursive: true, force: true }));
  return path.join(dir, "rex.sock");
};

const session = Effect.gen(function* () {
  const connection = yield* RexConnection;
  const stream = yield* connection.rawEvents;
  const answered = yield* connection.request("server.version", {});
  const event = yield* Stream.runCollect(Stream.take(stream, 1));
  const dropping = yield* Effect.forkScoped(Effect.flip(connection.request("drop", {})));
  const dropped = yield* Fiber.join(dropping);
  const streamFailure = yield* Effect.flip(Stream.runDrain(stream));
  return { answered, event, dropped, streamFailure };
});

describe("websocket transports", () => {
  test("a URL connect and a unix-socket connect (a space in its path) handshake, answer, stream events, and fail the stream when the socket drops", async () => {
    let port = "";
    const tcpSeen = await serveRex(async (server) => {
      port = await onPort(server);
    });
    const tcp = await Effect.runPromise(
      Effect.scoped(
        Effect.provide(
          session,
          layer({ url: `http://127.0.0.1:${port}/` }).pipe(
            Layer.provide(NodeWS.layerWebSocketConstructor),
          ),
        ),
      ),
    );

    const socketPath = spacedSocketPath();
    const unixSeen = await serveRex(
      (server) => new Promise<void>((resolve) => server.listen(socketPath, resolve)),
    );
    const unix = await Effect.runPromise(
      Effect.scoped(Effect.provide(session, RexUnix.layer({ socketPath }))),
    );

    for (const [result, seen] of [
      [tcp, tcpSeen],
      [unix, unixSeen],
    ] as const) {
      expect(seen.paths).toEqual([CONTROL_PATH]);
      expect(seen.protocols).toEqual([CONTROL_SUBPROTOCOL]);
      expect(result.answered).toEqual({
        _tag: "Success",
        seq: 1,
        value: { method: "server.version" },
      });
      expect(result.event).toEqual([
        { seq: 1, payload: { type: "session_view_changed", payload: { revision: 1 } } },
      ]);
      expect(result.dropped).toBeInstanceOf(TransportClosed);
      expect(result.dropped.message).toBe("the server closed the connection (1006)");
      expect(result.streamFailure).toBe(result.dropped);
    }
  });

  test("a request of exactly max_message_bytes on the wire goes out, one byte more fails locally, and the connection keeps working", async () => {
    const socketPath = spacedSocketPath();
    const seen = await serveRex(
      (server) => new Promise<void>((resolve) => server.listen(socketPath, resolve)),
    );
    const sized = (id: number, wireBytes: number) => {
      const envelope = JSON.stringify({
        type: "request",
        id: String(id),
        method: "echo",
        payload: { pad: "" },
      }).length;
      return { pad: "x".repeat(wireBytes - 1 - envelope) };
    };
    const result = await Effect.runPromise(
      Effect.scoped(
        Effect.provide(
          Effect.gen(function* () {
            const connection = yield* RexConnection;
            const atLimit = yield* connection.request("echo", sized(1, LIMIT));
            const overLimit = yield* Effect.flip(connection.request("echo", sized(2, LIMIT + 1)));
            const after = yield* connection.request("echo", {});
            return { atLimit, overLimit, after };
          }),
          RexUnix.layer({ socketPath }),
        ),
      ),
    );
    expect(result.atLimit).toMatchObject({ value: { method: "echo" } });
    expect(result.overLimit).toBeInstanceOf(InvalidInput);
    expect(result.overLimit.message).toBe(
      `The request is ${LIMIT + 1} bytes as sent, over the server's limit of ${LIMIT}`,
    );
    expect(result.after).toMatchObject({ value: { method: "echo" } });
    expect(seen.sizes.slice(1, 2)).toEqual([LIMIT]);
    expect(seen.closes.filter((code) => code === 1009)).toEqual([]);
  });

  test("the unix-socket WebSocketConstructor dials a plain Socket.makeWebSocket to the socket, and refuses a relative socket path when it is built", async () => {
    const socketPath = spacedSocketPath();
    const seen: { url?: string; protocol?: string } = {};
    const server = http.createServer();
    const wss = new NodeWS.WebSocketServer({
      server,
      handleProtocols: (protocols) =>
        protocols.has(Data.TerminalSubprotocol) ? Data.TerminalSubprotocol : false,
    });
    wss.on("connection", (socket, request) => {
      seen.url = request.url;
      seen.protocol = socket.protocol;
      socket.on("message", (data: Buffer) => socket.send(data));
    });
    await new Promise<void>((resolve) => server.listen(socketPath, resolve));
    closers.push(() => {
      for (const client of wss.clients) client.terminate();
      wss.close();
      server.close();
    });

    const echoed = await Effect.runPromise(
      Effect.scoped(
        Effect.gen(function* () {
          const socket = yield* Socket.makeWebSocket("ws://localhost/api/data", {
            protocols: [Data.TerminalSubprotocol],
          });
          const reader = yield* socket.reader;
          const writer = yield* socket.writer;
          yield* writer.write(new Uint8Array([1, 2, 3]));
          return yield* reader.pull;
        }).pipe(Effect.provide(RexUnix.layerWebSocketConstructor(socketPath))),
      ),
    );
    const refused = await Effect.runPromise(
      Effect.flip(Effect.scoped(Layer.build(RexUnix.layerWebSocketConstructor("rex.sock")))),
    );

    expect(seen).toEqual({ url: "/api/data", protocol: Data.TerminalSubprotocol });
    expect(echoed).toEqual([new Uint8Array([1, 2, 3])]);
    expect(refused).toBeInstanceOf(ConfigError);
  });
});
