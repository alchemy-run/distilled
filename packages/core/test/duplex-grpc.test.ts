/** gRPC methods whose request is a stream, as connections, against a `node:http2` server. */

import * as http2 from "node:http2";
import type { AddressInfo } from "node:net";
import * as net from "node:net";
import { Readable, Writable } from "node:stream";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import * as DuplexGrpc from "../src/duplex-grpc.ts";
import * as Duplex from "../src/duplex.ts";
import { API_ERRORS, NotFound } from "../src/errors.ts";
import * as CloudflareHttp2 from "../src/grpc-transport-cloudflare-http2.ts";
import * as NodeHttp2 from "../src/grpc-transport-node-http2.ts";
import {
  decodeMessageOrThrow,
  encodeMessageOrThrow,
  frame,
  FrameReader,
  type ProtoDescriptors,
} from "../src/protobuf.ts";
import { Deadline, grpcProtocol } from "../src/protocol-grpc.ts";
import type { ErrorOf } from "../src/protocol.ts";
import * as S from "../src/schema.ts";

// workerd's `cloudflare:sockets`.
vi.mock("cloudflare:sockets", () => ({
  connect: (address: { hostname: string; port: number }) => {
    if (address.hostname === "refused.test") throw new Error("connect refused");
    const socket = net.connect(address.port, address.hostname);
    return {
      readable: Readable.toWeb(socket) as ReadableStream<Uint8Array>,
      writable: Writable.toWeb(socket) as WritableStream<Uint8Array>,
      close: async () => void socket.destroy(),
    };
  },
}));

const descriptors: ProtoDescriptors = {
  messages: {
    "test.Chunk": [
      [1, "text", "string"],
      [2, "size", "int64"],
    ],
  },
  enums: {},
  methods: {
    "/test.Duplex/Talk": ["test.Chunk", "test.Chunk", 1],
    "/test.Duplex/Upload": ["test.Chunk", "test.Chunk"],
  },
};

interface Chunk {
  readonly text?: string;
  readonly size?: string;
}

interface Call {
  readonly received: Chunk[];
  /** The client ended its side. */
  ended: boolean;
  resetCode: number | undefined;
  readonly headers: http2.IncomingHttpHeaders;
}

interface Reply {
  readonly send: (chunk: Chunk) => boolean;
  readonly status: (code: number, message?: string) => void;
  readonly stream: http2.ServerHttp2Stream;
}

let calls: Call[] = [];
let sessions = 0;
let onOpen: (reply: Reply) => void = () => {};
let onMessage: (chunk: Chunk, reply: Reply) => void = () => {};
let onEnd: (reply: Reply, call: Call) => void = () => {};

const server = http2.createServer();
server.on("session", () => void sessions++);
server.on("stream", (stream: http2.ServerHttp2Stream, headers: http2.IncomingHttpHeaders) => {
  const call: Call = { received: [], ended: false, resetCode: undefined, headers };
  calls.push(call);
  let trailers: Record<string, string> = {};
  const reply: Reply = {
    stream,
    send: (chunk) => stream.write(frame(encodeMessageOrThrow(descriptors, "test.Chunk", chunk))),
    status: (code, message) => {
      trailers = { "grpc-status": String(code), ...(message ? { "grpc-message": message } : {}) };
      stream.end();
    },
  };
  stream.respond({ ":status": 200, "content-type": "application/grpc" }, { waitForTrailers: true });
  stream.on("wantTrailers", () => stream.sendTrailers(trailers));
  const reader = new FrameReader(1 << 20);
  stream.on("error", () => {});
  stream.on("data", (bytes: Uint8Array) => {
    for (const payload of reader.pushOrThrow(new Uint8Array(bytes))) {
      const chunk = decodeMessageOrThrow(descriptors, "test.Chunk", payload) as Chunk;
      call.received.push(chunk);
      onMessage(chunk, reply);
    }
  });
  stream.on("end", () => {
    if (stream.aborted) return;
    call.ended = true;
    onEnd(reply, call);
  });
  stream.on("close", () => (call.resetCode = stream.rstCode));
  onOpen(reply);
});

let url = "";
beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, resolve));
  url = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(() => void server.close());
beforeEach(() => {
  calls = [];
  onOpen = () => {};
  onMessage = () => {};
  onEnd = () => {};
});

const until = async (ready: () => boolean) => {
  for (let i = 0; i < 400 && !ready(); i++) await new Promise((resolve) => setTimeout(resolve, 5));
  expect(ready()).toBe(true);
};

/** The server has the first message. */
const arrived = Effect.promise(() => until(() => (calls[0]?.received.length ?? 0) > 0));

class ParseError extends Schema.TaggedError<ParseError>()("ParseError", {
  body: Schema.Unknown,
  cause: Schema.Unknown,
}) {}
class UnknownError extends Schema.TaggedError<UnknownError>()("UnknownError", {
  message: Schema.String,
}) {}

const parseError = (info: { readonly body: unknown; readonly cause: unknown }) =>
  new ParseError(info);
const Protocol = grpcProtocol({
  descriptors,
  credentials: Effect.succeed({ token: "secret" }),
  baseUrl: () => url,
  headers: ({ token }) => ({ authorization: `Bearer ${token}` }),
  unknownError: ({ message }) => new UnknownError({ message: message ?? "" }),
  parseError,
});
type Failure = ErrorOf<typeof Protocol>;

class Connection extends Context.Service<Connection, Duplex.Connection<Failure>>()("Connection") {}
const Shared = DuplexGrpc.protocol<Connection, Failure>(Connection, parseError);
const ChunkSchema = S.Struct({ text: S.optional(S.String), size: S.optional(S.String) });

const config = { protocol: Shared, input: ChunkSchema };
const write: (input: Chunk) => Effect.Effect<void, Failure, Connection> = Duplex.notify(() => ({
  ...config,
  type: "write",
}));
const end: () => Effect.Effect<void, Failure, Connection> = Duplex.notify(() => ({
  ...config,
  type: "end",
}));
const finish: () => Effect.Effect<Chunk, Failure, Connection> = Duplex.request(() => ({
  ...config,
  type: "finish",
  output: ChunkSchema,
  errors: [],
}));
const output: () => Stream.Stream<Result.Result<Chunk, ParseError>, Failure, Connection> =
  Duplex.events(() => ({ ...config, type: "output" }));

const connect = (name: "Talk" | "Upload") =>
  Layer.effect(
    Connection,
    DuplexGrpc.open({
      protocol: Protocol,
      method: `/test.Duplex/${name}`,
      serviceErrors: API_ERRORS,
      events: name === "Talk" ? [{ type: "output", input: ChunkSchema }] : undefined,
      parseError,
    }),
  );

let transport: Layer.Layer<HttpClient.HttpClient>;
const run = <A, E>(
  name: "Talk" | "Upload",
  program: Effect.Effect<A, E, Connection>,
): Promise<Exit.Exit<A, E | Failure>> =>
  Effect.runPromiseExit(
    program.pipe(Effect.provide(connect(name)), Effect.provide(transport), Effect.timeout(5000)),
  ) as never;
const texts = Stream.map((item: Result.Result<Chunk, ParseError>) => Result.getOrThrow(item).text);

describe.each([
  ["node:http2", NodeHttp2.layer],
  ["cloudflare:sockets", CloudflareHttp2.layer],
])("over %s", (name, layer) => {
  beforeAll(() => void (transport = Layer.merge(layer, FetchHttpClient.layer)));
  // A socket closed with unread bytes is a TCP reset, which Node's server reports as INTERNAL_ERROR (2).
  const cancelled = { resetCode: name === "node:http2" ? 8 : expect.toBeOneOf([2, 8]) };

  describe("a method that streams both ways", () => {
    test("sends after the server has answered, in one call", async () => {
      onMessage = (chunk, reply) => void reply.send({ text: `re: ${chunk.text}` });
      onEnd = (reply) => reply.status(0);
      const exit = await run(
        "Talk",
        Effect.gen(function* () {
          yield* write({ text: "0" });
          return yield* output().pipe(
            texts,
            Stream.tap((text) =>
              text === "re: 2" ? end() : write({ text: String(Number(text!.slice(4)) + 1) }),
            ),
            Stream.runCollect,
          );
        }),
      );
      expect(exit).toEqual(Exit.succeed(["re: 0", "re: 1", "re: 2"]));
      expect(calls).toHaveLength(1);
      expect(calls[0]!.headers.authorization).toBe("Bearer secret");
    });

    test("the server may speak first, and go on after our side ended", async () => {
      onOpen = (reply) => void reply.send({ text: "hello", size: "9007199254740993" });
      onEnd = (reply) => {
        reply.send({ text: "bye" });
        reply.status(0);
      };
      const exit = await run("Talk", Effect.andThen(end(), Stream.runCollect(output())));
      expect(exit).toEqual(
        Exit.succeed([
          Result.succeed({ text: "hello", size: "9007199254740993" }),
          Result.succeed({ text: "bye", size: "0" }),
        ]),
      );
    });

    test("a status other than OK is the service's typed error, for readers and writers", async () => {
      onMessage = (_, reply) => reply.status(5, "no such vm");
      const exit = await run(
        "Talk",
        Effect.gen(function* () {
          yield* write({ text: "x" });
          const read = yield* Effect.flip(Stream.runDrain(output()));
          const wrote = yield* Effect.flip(write({ text: "y" }));
          return [read, wrote];
        }),
      );
      const [read, wrote] = Exit.getSuccess(exit).pipe((o) => (o as { value: unknown[] }).value);
      expect(read).toBeInstanceOf(NotFound);
      expect(wrote).toBeInstanceOf(NotFound);
    });

    test("closing the connection resets the call and never ends our side", async () => {
      const exit = await run("Talk", Effect.andThen(write({ text: "x" }), arrived));
      expect(Exit.isSuccess(exit)).toBe(true);
      await until(() => calls[0]?.resetCode !== undefined);
      expect(calls[0]).toMatchObject({ ended: false, ...cancelled });
    });

    test("a slow reader gets every message", async () => {
      onOpen = (reply) => {
        for (let i = 0; i < 3000; i++) reply.send({ text: String(i) });
        reply.status(0);
      };
      const exit = await run("Talk", Effect.andThen(Effect.sleep(200), Stream.runCount(output())));
      expect(exit).toEqual(Exit.succeed(3000));
    });

    test("a write to a call that ended fails, also one that was waiting", async () => {
      onOpen = (reply) => setTimeout(() => reply.status(9, "stopped"), 50);
      const exit = await run(
        "Talk",
        Effect.flip(Effect.forever(write({ text: "x".repeat(100_000) }))),
      );
      expect(Exit.isSuccess(exit)).toBe(true);
    });

    test("a write after our side ended fails at once", async () => {
      const exit = await run("Talk", Effect.andThen(end(), Effect.flip(write({ text: "x" }))));
      expect(exit).toMatchObject({ value: { _tag: "HttpClientError" } });
    });

    test("the deadline in scope ends the call", async () => {
      const exit = await Effect.runPromise(
        Effect.flip(Stream.runDrain(output())).pipe(
          Effect.provide(connect("Talk")),
          Effect.provide(transport),
          Effect.provideService(Deadline, "50 millis"),
        ),
      );
      expect(String(exit)).toContain("Deadline");
      expect(calls.at(-1)!.headers["grpc-timeout"]).toBe("50m");
    });

    test("a big message each way, past every flow-control window", async () => {
      onMessage = (chunk, reply) => void reply.send({ text: chunk.text });
      onEnd = (reply) => reply.status(0);
      const text = "x".repeat(900_000);
      const exit = await run(
        "Talk",
        Effect.gen(function* () {
          for (let i = 0; i < 3; i++) yield* write({ text });
          yield* end();
          return yield* output().pipe(
            texts,
            Stream.map((got) => got === text),
            Stream.runCollect,
          );
        }),
      );
      expect(exit).toEqual(Exit.succeed([true, true, true]));
    });

    test("a writer does not wait on a connection that never opens", async () => {
      const before = url;
      url = "http://127.0.0.1:1";
      const exit = await run("Talk", Effect.flip(Effect.forever(write({ text: "x" }))));
      url = before;
      expect(exit).toMatchObject({ value: { _tag: "HttpClientError" } });
    });

    test.runIf(name === "cloudflare:sockets")("nor on a socket that can't be made", async () => {
      const before = url;
      url = "http://refused.test";
      const exit = await run("Talk", Effect.flip(Effect.forever(write({ text: "x" }))));
      url = before;
      expect(exit).toMatchObject({ value: { _tag: "HttpClientError" } });
    });

    test.runIf(name === "node:http2")("calls share one HTTP/2 connection", async () => {
      onEnd = (reply) => reply.status(0);
      const before = sessions;
      await Promise.all(
        [1, 2, 3].map(() => run("Talk", Effect.andThen(end(), Stream.runDrain(output())))),
      );
      expect(sessions - before).toBeLessThanOrEqual(1);
    });
  });

  describe("a method with one response", () => {
    test("finish ends our side and returns the response", async () => {
      onEnd = (reply, call) => {
        reply.send({ text: call.received.map((chunk) => chunk.text).join("") });
        reply.status(0);
      };
      const exit = await run(
        "Upload",
        Effect.gen(function* () {
          for (const text of ["a", "b", "c"]) yield* write({ text });
          return yield* finish();
        }),
      );
      expect(exit).toEqual(Exit.succeed({ text: "abc", size: "0" }));
    });

    test("a response that came before finish is kept for it", async () => {
      onMessage = (_, reply) => {
        reply.send({ text: "enough" });
        reply.status(0);
      };
      const exit = await run(
        "Upload",
        Effect.gen(function* () {
          yield* write({ text: "a" });
          yield* Effect.sleep(100);
          return yield* finish();
        }),
      );
      expect(exit).toEqual(Exit.succeed({ text: "enough", size: "0" }));
    });

    test("finish fails with the service's typed error", async () => {
      onEnd = (reply) => reply.status(5, "no such vm");
      const exit = await run("Upload", Effect.flip(finish()));
      expect(exit).toMatchObject({ value: { _tag: "NotFound" } });
    });

    test("an upload cut short is reset, so the server can't take it for a whole one", async () => {
      await run(
        "Upload",
        write({ text: "a" }).pipe(
          Effect.andThen(arrived),
          Effect.andThen(Effect.fail("disk error")),
        ),
      );
      await until(() => calls[0]?.resetCode !== undefined);
      expect(calls[0]).toMatchObject({ ended: false, ...cancelled });
    });
  });
});

test("a transport that can't send while it receives is refused before any request", async () => {
  const exit = await Effect.runPromiseExit(
    write({ text: "x" }).pipe(
      Effect.provide(connect("Talk")),
      Effect.provide(FetchHttpClient.layer),
    ),
  );
  expect(JSON.stringify(exit)).toContain("grpc-transport-node-http2");
  expect(calls).toHaveLength(0);
});
