/**
 * Calls whose request streams (gRPC bidirectional streaming), end to end:
 * `API.makeBidiStreaming` -> `protocol-grpc` `duplex` -> `Send.send` ->
 * `grpc-transport-node-http2`.
 *
 * The server is an oracle written against the wire, not `node:http2`: raw
 * HTTP/2 frames over a Unix socket, its own flow-control windows and its own
 * protobuf, borrowing only the HPACK codec. It logs every frame of both
 * directions with one sequence number, so END_STREAM against RST_STREAM,
 * ordering and the bytes in flight are read off the wire. Tests wait for what
 * the server sees, never for a fixed time.
 */

import * as fs from "node:fs";
import * as net from "node:net";
import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpBody from "effect/http/HttpBody";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { afterAll, assert, beforeAll, describe, expect, expectTypeOf, test } from "vitest";
import * as API from "../src/api.ts";
import { API_ERRORS } from "../src/errors.ts";
import * as NodeHttp2 from "../src/grpc-transport-node-http2.ts";
import * as GrpcTransport from "../src/grpc-transport.ts";
import { encode as hpackEncode, makeDecoder } from "../src/hpack.ts";
import { CallMetadata, Deadline, grpcProtocol } from "../src/protocol-grpc.ts";
import * as S from "../src/schema.ts";
import { SdkError } from "../src/sdk-error.ts";
import * as T from "../src/trait.ts";

// Short: a Unix socket path is at most 107 bytes.
const SOCKET = `/tmp/distilled-grpc-duplex-${process.pid}.sock`;

// =============================================================================
// The server's own protobuf (`data = 1` bytes, `text = 2` string) and framing
// =============================================================================

const varint = (n: number): number[] => {
  const out: number[] = [];
  while (n > 0x7f) {
    out.push((n & 0x7f) | 0x80);
    n >>>= 7;
  }
  out.push(n);
  return out;
};
const message = (m: { text?: string; data?: Buffer }): Buffer => {
  const parts: Buffer[] = [];
  if (m.data) parts.push(Buffer.from([0x0a, ...varint(m.data.length)]), m.data);
  if (m.text !== undefined) {
    const text = Buffer.from(m.text, "utf8");
    parts.push(Buffer.from([0x12, ...varint(text.length)]), text);
  }
  const body = Buffer.concat(parts);
  const prefix = Buffer.alloc(5);
  prefix.writeUInt32BE(body.length, 1);
  return Buffer.concat([prefix, body]);
};
const textOf = (b: Buffer): string => {
  let i = 0;
  let text = "";
  const read = () => {
    let r = 0;
    for (let s = 0; ; s += 7) {
      const x = b[i++]!;
      r |= (x & 0x7f) << s;
      if (!(x & 0x80)) return r >>> 0;
    }
  };
  while (i < b.length) {
    const tag = read();
    const length = read();
    if (tag >>> 3 === 2) text = b.subarray(i, i + length).toString("utf8");
    i += length;
  }
  return text;
};

// =============================================================================
// The raw HTTP/2 server
// =============================================================================

const DATA = 0x0;
const HEADERS = 0x1;
const RST = 0x3;
const SETTINGS = 0x4;
const PING = 0x6;
const WINDOW_UPDATE = 0x8;
const CONTINUATION = 0x9;

const frameOf = (
  type: number,
  flags: number,
  id: number,
  payload: Uint8Array = Buffer.alloc(0),
) => {
  const out = Buffer.alloc(9 + payload.length);
  out.writeUIntBE(payload.length, 0, 3);
  out[3] = type;
  out[4] = flags;
  out.writeUInt32BE(id, 5);
  out.set(payload, 9);
  return out;
};

/** One frame on the wire, both directions in one sequence. */
interface Seen {
  readonly seq: number;
  readonly dir: "c2s" | "s2c";
  readonly kind: "HEADERS" | "DATA" | "TRAILERS" | "RST";
  readonly end: boolean;
  readonly code?: number;
  readonly text?: string;
}

type Inbound = { kind: "message"; text: string } | { kind: "end" } | { kind: "reset" };

interface Call {
  readonly name: string;
  readonly headers: ReadonlyArray<readonly [string, string]>;
  readonly frames: Seen[];
  readonly inbox: Inbound[];
  wake?: () => void;
  buffer: Buffer;
  /** Grant stream-level window for what the client sends. */
  grant: boolean;
  sendWindow: number;
  bytesIn: number;
  bytesOut: number;
  responded: boolean;
  finished: boolean;
  clientEnded: boolean;
  reset?: number;
  /** The server waits for window to send. */
  blocked: boolean;
}

let seq = 0;
const calls: Call[] = [];
const sockets = new Set<net.Socket>();
let connections = 0;
const watchers = new Set<() => void>();
const changed = () => {
  for (const watcher of watchers) watcher();
};

/** Resolves once `ready()` holds; fails the test after `ms`. */
const until = (ready: () => boolean, what: string, ms = 5000): Promise<void> =>
  new Promise((resolve, reject) => {
    if (ready()) return resolve();
    const timer = setTimeout(() => {
      watchers.delete(watch);
      reject(new Error(`timed out waiting for ${what}`));
    }, ms);
    const watch = () => {
      if (!ready()) return;
      clearTimeout(timer);
      watchers.delete(watch);
      resolve();
    };
    watchers.add(watch);
  });

/** The first call to `name` since `after` calls, if any yet. */
const callSince = (name: string, after: number): Call | undefined =>
  calls.slice(after).find((c) => c.name === name);
const nextCall = async (name: string, after: number): Promise<Call> => {
  await until(() => calls.length > after && calls.slice(after).some((c) => c.name === name), name);
  return calls.slice(after).find((c) => c.name === name)!;
};
const kinds = (call: Call, dir: "c2s" | "s2c" = "c2s") =>
  call.frames
    .filter((f) => f.dir === dir)
    .map((f) => (f.kind === "RST" ? `RST(${f.code})` : `${f.kind}${f.end ? "+END" : ""}`));

interface Connection {
  sendWindow: number;
  initialWindow: number;
  waiting: Array<() => void>;
  readonly calls: Map<number, Call>;
}

const handler = (socket: net.Socket, call: Call, id: number, connection: Connection) => {
  const write = (frame: Buffer, seen: Omit<Seen, "seq" | "dir">) => {
    call.frames.push({ seq: ++seq, dir: "s2c", ...seen });
    if (!socket.destroyed) socket.write(frame);
    changed();
  };
  const h = {
    call,
    next: async (): Promise<Inbound> => {
      while (call.inbox.length === 0) await new Promise<void>((r) => (call.wake = r));
      return call.inbox.shift()!;
    },
    /** Every message until the client ends or resets the stream. */
    drain: async (): Promise<Inbound> => {
      for (;;) {
        const x = await h.next();
        if (x.kind !== "message") return x;
      }
    },
    respond: (status = "200", headers: Array<[string, string]> = []) => {
      if (call.responded || call.finished) return;
      call.responded = true;
      const block = hpackEncode([
        [":status", status],
        ...(headers.some(([name]) => name === "content-type")
          ? []
          : ([["content-type", "application/grpc"]] as Array<[string, string]>)),
        ...headers,
      ]);
      write(frameOf(HEADERS, 0x4, id, block), { kind: "HEADERS", end: false });
    },
    /** One message, within the client's connection and stream windows. */
    send: async (m: { text?: string; data?: Buffer }) => {
      h.respond();
      let payload = message(m);
      while (payload.length > 0) {
        if (call.finished || socket.destroyed || call.reset !== undefined) return;
        const room = Math.min(16384, connection.sendWindow, call.sendWindow);
        if (room <= 0) {
          call.blocked = true;
          changed();
          await new Promise<void>((r) => connection.waiting.push(r));
          call.blocked = false;
          continue;
        }
        const chunk = payload.subarray(0, room);
        payload = payload.subarray(room);
        connection.sendWindow -= chunk.length;
        call.sendWindow -= chunk.length;
        call.bytesOut += chunk.length;
        write(frameOf(DATA, 0, id, chunk), {
          kind: "DATA",
          end: false,
          text: payload.length === 0 ? m.text : undefined,
        });
      }
    },
    trailers: (status: number, text?: string) => {
      h.respond();
      if (call.finished) return;
      call.finished = true;
      const fields: Array<[string, string]> = [["grpc-status", String(status)]];
      if (text !== undefined) fields.push(["grpc-message", text]);
      write(frameOf(HEADERS, 0x5, id, hpackEncode(fields)), {
        kind: "TRAILERS",
        end: true,
        code: status,
      });
    },
    trailersOnly: (status: number, text: string) => {
      call.finished = true;
      call.responded = true;
      const block = hpackEncode([
        [":status", "200"],
        ["content-type", "application/grpc"],
        ["grpc-status", String(status)],
        ["grpc-message", text],
      ]);
      write(frameOf(HEADERS, 0x5, id, block), { kind: "HEADERS", end: true, code: status });
    },
    /** The body ends with no trailers, so no grpc-status. */
    endWithoutStatus: () => {
      call.finished = true;
      write(frameOf(DATA, 0x1, id), { kind: "DATA", end: true });
    },
    reset: (code: number) => {
      call.finished = true;
      const payload = Buffer.alloc(4);
      payload.writeUInt32BE(code);
      write(frameOf(RST, 0, id, payload), { kind: "RST", end: false, code });
    },
    kill: () => socket.destroy(),
  };
  return h;
};
type Handler = ReturnType<typeof handler>;

const server = net.createServer((socket) => {
  connections++;
  sockets.add(socket);
  socket.on("close", () => sockets.delete(socket));
  socket.on("error", () => undefined);
  const decoder = makeDecoder();
  const connection: Connection = {
    sendWindow: 65535,
    initialWindow: 65535,
    waiting: [],
    calls: new Map(),
  };
  const wake = () => {
    for (const resume of connection.waiting.splice(0)) resume();
  };
  socket.write(frameOf(SETTINGS, 0, 0));
  let buffer = Buffer.alloc(0);
  let preface = false;
  let pending: { id: number; flags: number; block: Buffer } | undefined;
  const push = (call: Call, x: Inbound) => {
    call.inbox.push(x);
    call.wake?.();
  };
  const log = (call: Call, seen: Omit<Seen, "seq" | "dir">) => {
    call.frames.push({ seq: ++seq, dir: "c2s", ...seen });
    changed();
  };
  const onHeaders = (id: number, flags: number, block: Buffer) => {
    const fields = decoder.decodeOrThrow(new Uint8Array(block));
    const existing = connection.calls.get(id);
    if (existing !== undefined) {
      log(existing, { kind: "TRAILERS", end: (flags & 1) === 1 });
      if (flags & 1) push(existing, { kind: "end" });
      return;
    }
    const call: Call = {
      name: (fields.find(([k]) => k === ":path")?.[1] ?? "").split("/").pop() ?? "",
      headers: fields,
      frames: [],
      inbox: [],
      buffer: Buffer.alloc(0),
      grant: true,
      sendWindow: connection.initialWindow,
      bytesIn: 0,
      bytesOut: 0,
      responded: false,
      finished: false,
      clientEnded: false,
      blocked: false,
    };
    connection.calls.set(id, call);
    calls.push(call);
    log(call, { kind: "HEADERS", end: (flags & 1) === 1 });
    if (flags & 1) {
      call.clientEnded = true;
      push(call, { kind: "end" });
    }
    void scripts[call.name]?.(handler(socket, call, id, connection));
  };
  socket.on("data", (chunk: Buffer) => {
    buffer = Buffer.concat([buffer, chunk]);
    if (!preface) {
      if (buffer.length < 24) return;
      buffer = buffer.subarray(24);
      preface = true;
    }
    while (buffer.length >= 9) {
      const length = buffer.readUIntBE(0, 3);
      if (buffer.length < 9 + length) break;
      const type = buffer[3]!;
      const flags = buffer[4]!;
      const id = buffer.readUInt32BE(5) & 0x7fffffff;
      let payload = Buffer.from(buffer.subarray(9, 9 + length));
      buffer = buffer.subarray(9 + length);
      if (type === SETTINGS) {
        if (flags & 1) continue;
        for (let i = 0; i + 6 <= payload.length; i += 6) {
          if (payload.readUInt16BE(i) !== 4) continue;
          const value = payload.readUInt32BE(i + 2);
          const delta = value - connection.initialWindow;
          connection.initialWindow = value;
          for (const call of connection.calls.values()) call.sendWindow += delta;
        }
        socket.write(frameOf(SETTINGS, 1, 0));
        wake();
        continue;
      }
      if (type === PING) {
        if (!(flags & 1)) socket.write(frameOf(PING, 1, 0, payload));
        continue;
      }
      if (type === WINDOW_UPDATE) {
        const increment = payload.readUInt32BE(0) & 0x7fffffff;
        if (id === 0) connection.sendWindow += increment;
        else {
          const call = connection.calls.get(id);
          if (call !== undefined) call.sendWindow += increment;
        }
        wake();
        continue;
      }
      if (type === HEADERS) {
        let offset = 0;
        let padding = 0;
        if (flags & 0x8) {
          padding = payload[0]!;
          offset = 1;
        }
        if (flags & 0x20) offset += 5;
        const block = payload.subarray(offset, payload.length - padding);
        if (flags & 0x4) onHeaders(id, flags, block);
        else pending = { id, flags, block: Buffer.from(block) };
        continue;
      }
      if (type === CONTINUATION && pending !== undefined) {
        pending.block = Buffer.concat([pending.block, payload]);
        if (flags & 0x4) {
          const { id: at, flags: first, block } = pending;
          pending = undefined;
          onHeaders(at, first, block);
        }
        continue;
      }
      const call = connection.calls.get(id);
      if (call === undefined) continue;
      if (type === RST) {
        call.reset = payload.readUInt32BE(0);
        log(call, { kind: "RST", end: false, code: call.reset });
        push(call, { kind: "reset" });
        wake();
        continue;
      }
      if (type === DATA) {
        if (flags & 0x8) payload = payload.subarray(1, payload.length - payload[0]!);
        call.bytesIn += length;
        if (length > 0) {
          const increment = Buffer.alloc(4);
          increment.writeUInt32BE(length);
          socket.write(frameOf(WINDOW_UPDATE, 0, 0, increment));
          if (call.grant && !(flags & 1)) socket.write(frameOf(WINDOW_UPDATE, 0, id, increment));
        }
        call.buffer = Buffer.concat([call.buffer, payload]);
        const texts: string[] = [];
        while (call.buffer.length >= 5) {
          const size = call.buffer.readUInt32BE(1);
          if (call.buffer.length < 5 + size) break;
          const text = textOf(call.buffer.subarray(5, 5 + size));
          call.buffer = call.buffer.subarray(5 + size);
          texts.push(text);
          push(call, { kind: "message", text });
        }
        log(call, { kind: "DATA", end: (flags & 1) === 1, text: texts.join("|") || undefined });
        if (flags & 1) {
          call.clientEnded = true;
          push(call, { kind: "end" });
        }
      }
    }
  });
});

/** How the server answers each method, by name. */
const scripts: Record<string, (h: Handler) => void | Promise<void>> = {
  /** Answers each message once it arrives, and nothing before the first. */
  Echo: async (h) => {
    for (;;) {
      const x = await h.next();
      if (x.kind !== "message") break;
      await h.send({ text: `ack:${x.text}` });
    }
    if (h.call.reset === undefined) h.trailers(0);
  },
  /** Speaks before the client sends anything. */
  ServerFirst: async (h) => {
    await h.send({ text: "hello" });
    for (;;) {
      const x = await h.next();
      if (x.kind !== "message") break;
      await h.send({ text: `ack:${x.text}` });
    }
    if (h.call.reset === undefined) h.trailers(0);
  },
  /** Answers only once the client half-closes. */
  AfterEnd: async (h) => {
    if ((await h.drain()).kind !== "end") return;
    for (const text of ["r1", "r2", "r3"]) await h.send({ text });
    h.trailers(0);
  },
  /** Reads and never answers. */
  Hang: async (h) => {
    await h.drain();
  },
  /** Grants no stream window: the client's writes block at 65535 bytes. */
  NoGrant: async (h) => {
    h.call.grant = false;
    h.respond();
    await h.drain();
  },
  /** Sends as much as the client's windows let it. */
  Flood: async (h) => {
    await h.next();
    for (let i = 0; i < 64 && h.call.reset === undefined; i++) {
      await h.send({ text: `f${i}`, data: Buffer.alloc(64 * 1024, i & 0xff) });
    }
    h.trailers(0);
  },
  /** Finishes while the client may still be writing. */
  EarlyEnd: async (h) => {
    await h.next();
    await h.send({ text: "done" });
    h.trailers(0);
  },
  Precondition: async (h) => {
    await h.next();
    await h.send({ text: "x" });
    h.trailers(9, "precondition%20failed");
  },
  TrailersOnly: (h) => h.trailersOnly(5, "Thing 'missing' not found"),
  NoStatus: async (h) => {
    await h.next();
    await h.send({ text: "x" });
    h.endWithoutStatus();
  },
  ResetMid: async (h) => {
    await h.next();
    await h.send({ text: "x" });
    h.reset(2);
  },
  Kill: async (h) => {
    await h.next();
    await h.send({ text: "before" });
    h.kill();
  },
  Metadata: async (h) => {
    await h.drain();
    h.trailers(0);
  },
  Redirect: async (h) => {
    await h.next();
    h.respond(h.call.headers.find(([key]) => key === "x-redirect-code")?.[1] ?? "307", [
      ["location", "/t.Bidi/Echo"],
    ]);
    // Leave the response open; the client must release the writer without consuming the body.
    await h.drain();
  },
  /** Hold the request writer at its stream window, then reject with a response that never ends. */
  NotGrpc: async (h) => {
    h.call.grant = false;
    await until(() => h.call.bytesIn >= 65535, "the writer's exhausted window");
    h.respond("200", [["content-type", "text/plain"]]);
    await h.drain();
  },
  Say: async (h) => {
    const x = await h.next();
    await h.send({ text: x.kind === "message" ? x.text : "?" });
    h.trailers(0);
  },
  Count: async (h) => {
    const x = await h.next();
    for (let i = 0; i < 3; i++) {
      await h.send({ text: `${x.kind === "message" ? x.text : "?"}${i}` });
    }
    h.trailers(0);
  },
};

beforeAll(async () => {
  fs.rmSync(SOCKET, { force: true });
  await new Promise<void>((resolve) => server.listen(SOCKET, resolve));
});
afterAll(async () => {
  for (const socket of sockets) socket.destroy();
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(SOCKET, { force: true });
});

// =============================================================================
// Operations
// =============================================================================

const BIDI = ["Echo", "ServerFirst", "AfterEnd", "Hang", "NoGrant", "Flood", "EarlyEnd"];
const BIDI_MORE = [
  "Precondition",
  "TrailersOnly",
  "NoStatus",
  "ResetMid",
  "Kill",
  "Metadata",
  "Redirect",
  "NotGrpc",
];
const methods: Record<string, readonly [string, string, (0 | 1)?, (0 | 1)?]> = {
  "/t.Uni/Say": ["t.Msg", "t.Msg"],
  "/t.Uni/Count": ["t.Msg", "t.Msg", 1],
  "/t.Uni/Upload": ["t.Msg", "t.Msg", 0, 1],
};
for (const name of [...BIDI, ...BIDI_MORE]) methods[`/t.Bidi/${name}`] = ["t.Msg", "t.Msg", 1, 1];
const descriptors = {
  messages: {
    "t.Msg": [
      [1, "data", "bytes"],
      [2, "text", "string"],
    ],
  },
  enums: {},
  methods,
} as const;

class TestUnknown extends Schema.TaggedError<TestUnknown>()("TestUnknown", {
  info: Schema.Unknown,
}) {}
class TestParse extends Schema.TaggedError<TestParse>()("TestParse", { info: Schema.Unknown }) {}
class ThingNotFound extends T.applyErrorMatchers(
  Schema.TaggedError<ThingNotFound>()("ThingNotFound", { message: Schema.String }),
  [{ code: 5 }],
) {}
class PreconditionFailed extends T.applyErrorMatchers(
  Schema.TaggedError<PreconditionFailed>()("PreconditionFailed", { message: Schema.String }),
  [{ code: 9 }],
) {}
class Boom extends Schema.TaggedError<Boom>()("Boom", { n: Schema.Number }) {}

const options = {
  descriptors,
  credentials: Effect.succeed({ url: "http://localhost" }),
  baseUrl: (credentials: { url: string }) => credentials.url,
  headers: () => ({ "x-protocol": "1" }),
  unknownError: (info: unknown) => new TestUnknown({ info }),
  parseError: (info: unknown) => new TestParse({ info }),
};
const Grpc = grpcProtocol(options);
const GrpcWeb = grpcProtocol({ ...options, web: true });

const Msg = S.Struct({ data: S.optional(S.String), text: S.optional(S.String) });
const Out = S.Struct({ items: S.Array(Msg) });
const TypedMsg = Schema.Struct({
  data: Schema.optional(Schema.String),
  text: Schema.optional(Schema.String),
});
const TypedOut = Schema.Struct({ items: Schema.Array(TypedMsg) });
type M = { readonly text?: string | undefined; readonly data?: string | undefined };
type Items = { readonly items: ReadonlyArray<M> };

// Generated SDKs annotate each operation's type the same way.
type Bidi = API.BidiStreamingOperationMethod<M, Items, any, HttpClient.HttpClient>;
type Streaming = API.StreamingOperationMethod<M, Items, any, HttpClient.HttpClient>;

const bidi = (name: string, protocol = Grpc): Bidi =>
  API.makeBidiStreaming(() => ({
    input: Msg.pipe(T.Http({ method: "POST", uri: `/t.Bidi/${name}` })),
    output: Out,
    errors: [ThingNotFound, PreconditionFailed] as const,
    serviceErrors: API_ERRORS,
    protocol,
  })) as any;
const say: API.OperationMethod<M, M, any, HttpClient.HttpClient> = API.make(() => ({
  input: Msg.pipe(T.Http({ method: "POST", uri: "/t.Uni/Say" })),
  output: Msg,
  serviceErrors: API_ERRORS,
  protocol: Grpc,
})) as any;
const count: Streaming = API.makeStreaming(() => ({
  input: Msg.pipe(T.Http({ method: "POST", uri: "/t.Uni/Count" })),
  output: Out,
  serviceErrors: API_ERRORS,
  protocol: Grpc,
})) as any;
const upload: Bidi = API.makeBidiStreaming(() => ({
  input: Msg.pipe(T.Http({ method: "POST", uri: "/t.Uni/Upload" })),
  output: Out,
  serviceErrors: API_ERRORS,
  protocol: Grpc,
})) as any;
const sayAsBidi: Bidi = API.makeBidiStreaming(() => ({
  input: Msg.pipe(T.Http({ method: "POST", uri: "/t.Uni/Say" })),
  output: Out,
  serviceErrors: API_ERRORS,
  protocol: Grpc,
})) as any;
const echoAsStream: Streaming = API.makeStreaming(() => ({
  input: Msg.pipe(T.Http({ method: "POST", uri: "/t.Bidi/Echo" })),
  output: Out,
  serviceErrors: API_ERRORS,
  protocol: Grpc,
})) as any;
// `bidi("Echo")` described by data, the form bundle-lib gives a service module.
const echoData: Bidi = API.opBidiStreaming((i: unknown): any =>
  i === API.D
    ? [
        "$1",
        [
          null,
          {
            input: Msg.pipe(T.Http({ method: "POST", uri: "/t.Bidi/Echo" })),
            output: Out,
            errors: [ThingNotFound, PreconditionFailed],
            serviceErrors: API_ERRORS,
            protocol: Grpc,
          },
        ],
      ]
    : API.callBidiStreaming(echoData, i),
);

const transport = () =>
  Layer.mergeAll(GrpcTransport.layer(NodeHttp2.unixSocket(SOCKET)), FetchHttpClient.layer);
const run = <A, E>(effect: Effect.Effect<A, E, any>, layer: Layer.Layer<any> = transport()) =>
  Effect.runPromise(
    Effect.exit(
      Effect.provide(Effect.timeout(effect, "5 seconds"), layer) as Effect.Effect<A, E | Error>,
    ),
  );
const fork = <A, E>(effect: Effect.Effect<A, E, any>) =>
  Effect.runFork(Effect.provide(effect, transport()) as Effect.Effect<A, E>);
const texts = (items: Iterable<M>) => Array.from(items, (m) => m.text);
const failureOf = <E>(exit: Exit.Exit<unknown, E>): E => {
  assert(Exit.isFailure(exit), "expected a failed call");
  expect(Cause.hasDies(exit.cause)).toBe(false);
  const error = Cause.findError(exit.cause);
  assert(Result.isSuccess(error), "expected a typed failure, got an interruption");
  return error.success;
};

/** Counts how often the producer of a request stream starts, ends and is pulled. */
const producers = () => {
  const counts = { started: 0, finished: 0, pulled: 0 };
  const track = <A, E, R>(stream: Stream.Stream<A, E, R>) =>
    Stream.unwrap(
      Effect.sync(() => {
        counts.started++;
        return stream.pipe(
          Stream.tap(() => Effect.sync(() => counts.pulled++)),
          Stream.ensuring(Effect.sync(() => counts.finished++)),
        );
      }),
    );
  return { counts, track };
};

/**
 * The client sent HEADERS without END_STREAM, then `messages` in order, and
 * ended with END_STREAM on its last frame, with no reset. How the messages
 * fall into DATA frames is the transport's choice.
 */
const halfClosed = (call: Call, messages: ReadonlyArray<string>) => {
  const sent = call.frames.filter((f) => f.dir === "c2s");
  expect(sent[0]).toMatchObject({ kind: "HEADERS", end: false });
  expect(sent.slice(1).every((f) => f.kind === "DATA")).toBe(true);
  expect(sent.flatMap((f) => (f.text === undefined ? [] : f.text.split("|")))).toEqual(messages);
  expect(sent.map((f) => f.end)).toEqual([...sent.slice(1).map(() => false), true]);
  expect(call.reset).toBeUndefined();
};

const noEndStream = (call: Call) =>
  expect(call.frames.filter((f) => f.dir === "c2s" && f.end)).toEqual([]);

test("the callable and yieldable bidi forms retain the producer error and environment", () => {
  class ProducerContext extends Context.Service<ProducerContext, { readonly text: string }>()(
    "BidiProducerFixture",
  ) {}
  const operation = API.makeBidiStreaming(() => ({
    input: Schema.Struct({ text: Schema.String }).pipe(
      T.Http({ method: "POST", uri: "/t.Bidi/Echo" }),
    ),
    output: TypedOut,
    serviceErrors: API_ERRORS,
    protocol: Grpc,
  }));
  const producer = Stream.fromEffect(
    Effect.flatMap(ProducerContext, ({ text }) =>
      text.length === 0 ? Effect.fail(new Boom({ n: 1 })) : Effect.succeed({ text }),
    ),
  );
  type Parts<T> = T extends Stream.Stream<infer A, infer E, infer R> ? [A, E, R] : never;
  const ordinary = operation(Stream.empty);
  const direct = operation(producer);
  const yielded = Effect.gen(function* () {
    const send = yield* operation;
    return send(producer);
  });
  type Ordinary = Parts<typeof ordinary>;
  expectTypeOf<Parts<typeof direct>>().toEqualTypeOf<
    [Ordinary[0], Ordinary[1] | Boom, Ordinary[2] | ProducerContext]
  >();
  expectTypeOf<Parts<Effect.Success<typeof yielded>>>().toEqualTypeOf<
    [Ordinary[0], Ordinary[1] | Boom, ProducerContext]
  >();
  expectTypeOf<Ordinary[0]>().toEqualTypeOf<M>();
  expectTypeOf<Effect.Services<typeof yielded>>().toEqualTypeOf<HttpClient.HttpClient>();
  type Input = Parameters<typeof operation>[0];
  expectTypeOf<{ text: string }>().not.toExtend<Input>();
  expectTypeOf<Stream.Stream<{ text: number }>>().not.toExtend<Input>();
});

test("synthetic non-gRPC failures close only the real unread response; REST status decoding reads it once", async () => {
  for (const [status, custom] of [
    [200, true],
    [503, true],
    [200, false],
    [503, false],
  ] as const) {
    const counts = { acquired: 0, pulled: 0, finalized: 0 };
    // Like NodeHttp2, the transport already owns the response at headers; the body releases it.
    const body = Stream.make(new TextEncoder().encode('{"message":"fixture"}')).pipe(
      Stream.tap(() =>
        Effect.sync(() => {
          counts.pulled++;
        }),
      ),
      Stream.ensuring(
        Effect.sync(() => {
          counts.finalized++;
        }),
      ),
    );
    const client = GrpcTransport.fullDuplex(
      HttpClient.make((request) =>
        Effect.sync(() => {
          counts.acquired++;
        }).pipe(
          Effect.andThen(
            GrpcTransport.respond(request, {
              status,
              headers: { "content-type": "text/plain" },
              body,
              trailers: Effect.succeed({}),
            }),
          ),
          Effect.mapError(
            (cause) =>
              new HttpClientError.HttpClientError({
                reason: new HttpClientError.TransportError({ request, cause }),
              }),
          ),
        ),
      ),
    );
    const protocol = custom
      ? grpcProtocol({ ...options, statusError: (info) => new Boom({ n: info.code }) })
      : Grpc;
    const op = API.makeBidiStreaming(() => ({
      input: TypedMsg.pipe(T.Http({ method: "POST", uri: "/t.Bidi/Echo" })),
      output: TypedOut,
      serviceErrors: API_ERRORS,
      protocol,
    }));
    const result = await run(
      Stream.runDrain(op(Stream.empty)),
      Layer.mergeAll(GrpcTransport.layer(client), FetchHttpClient.layer),
    );
    const error = failureOf(result);
    if (custom) expect(error).toMatchObject({ _tag: "Boom", n: status === 200 ? 2 : 14 });
    expect(counts).toEqual({
      acquired: 1,
      pulled: status === 503 && !custom ? 1 : 0,
      finalized: 1,
    });
  }
});

// =============================================================================
// Tests
// =============================================================================

describe("bidirectional gRPC over node:http2: full duplex", () => {
  test("prepares one call before its required, mapped messages, even when the server speaks first", async () => {
    let resolved = 0;
    let routed = 0;
    let headers = 0;
    const second = new Boom({ n: 2 });
    const protocol = grpcProtocol({
      ...options,
      credentials: Effect.suspend(() => {
        resolved++;
        return resolved === 1 ? Effect.succeed({ url: "http://localhost" }) : Effect.fail(second);
      }),
      baseUrl: (credentials) => {
        routed++;
        return credentials.url;
      },
      headers: () => {
        headers++;
        return { "x-protocol": "prepared" };
      },
    });
    const op = API.makeBidiStreaming(() => ({
      input: Schema.Struct({ text: Schema.Number.pipe(T.StringEncoded()) }).pipe(
        T.Http({ method: "POST", uri: "/t.Bidi/ServerFirst" }),
      ),
      output: TypedOut,
      serviceErrors: API_ERRORS,
      protocol,
    }));
    const before = calls.length;
    const exit = await run(
      Effect.gen(function* () {
        const hello = yield* Deferred.make<void>();
        const produce = Stream.fromEffect(Deferred.await(hello)).pipe(
          Stream.flatMap(() => Stream.make({ text: 123 }, { text: 456 })),
        );
        return yield* Stream.runCollect(
          op(produce).pipe(Stream.tap(() => Deferred.succeed(hello, undefined))),
        );
      }),
    );
    expect(Exit.isSuccess(exit) && texts(exit.value)).toEqual(["hello", "ack:123", "ack:456"]);
    expect({ resolved, routed, headers }).toEqual({ resolved: 1, routed: 1, headers: 1 });
    const call = await nextCall("ServerFirst", before);
    halfClosed(call, ["123", "456"]);
    expect(call.headers.filter(([key]) => key === "x-protocol")).toEqual([
      ["x-protocol", "prepared"],
    ]);
    const hello = call.frames.find((f) => f.dir === "s2c" && f.text === "hello")!;
    const first = call.frames.find(
      (f) => f.dir === "c2s" && f.kind === "DATA" && f.text !== undefined,
    )!;
    expect(first.seq).toBeGreaterThan(hello.seq);
  });

  test("prepares a fresh call from the calling fiber's effect-valued credentials key", async () => {
    interface Creds {
      readonly url: string;
      readonly token: string;
    }
    class CredentialEffect extends Context.Service<CredentialEffect, Effect.Effect<Creds>>()(
      "GrpcDuplexTest/CredentialEffect",
    ) {}
    const refusal = new Boom({ n: 1 });
    let resolved = 0;
    let routed = 0;
    let headers = 0;
    const protocol = grpcProtocol({
      ...options,
      credentials: CredentialEffect,
      baseUrl: (value: Creds) => {
        routed++;
        return value.token === "refused" ? Effect.fail(refusal) : value.url;
      },
      headers: (value: Creds) => {
        headers++;
        return { "x-protocol": value.token };
      },
    });
    const op = API.makeBidiStreaming(() => ({
      input: TypedMsg.pipe(T.Http({ method: "POST", uri: "/t.Bidi/Echo" })),
      output: TypedOut,
      serviceErrors: API_ERRORS,
      protocol,
    }));
    const credential = (token: string) =>
      Effect.sync(() => {
        resolved++;
        return { url: "http://localhost", token };
      });
    for (const token of ["first", "second"]) {
      const before = calls.length;
      const exit = await run(
        Stream.runCollect(op(Stream.make({ text: "a" }, { text: "b" }))).pipe(
          Effect.provideService(CredentialEffect, credential(token)),
        ),
      );
      expect(Exit.isSuccess(exit) && texts(exit.value)).toEqual(["ack:a", "ack:b"]);
      const call = await nextCall("Echo", before);
      halfClosed(call, ["a", "b"]);
      expect(call.headers.filter(([key]) => key === "x-protocol")).toEqual([["x-protocol", token]]);
    }
    expect({ resolved, routed, headers }).toEqual({ resolved: 2, routed: 2, headers: 2 });
    const before = calls.length;
    const { counts, track } = producers();
    const rejected = await run(
      Stream.runDrain(op(track(Stream.make({ text: "no call" })))).pipe(
        Effect.provideService(CredentialEffect, credential("refused")),
      ),
    );
    expect(failureOf(rejected)).toBe(refusal);
    expect({ resolved, routed, headers }).toEqual({ resolved: 3, routed: 3, headers: 2 });
    expect(counts).toEqual({ started: 0, finished: 0, pulled: 0 });
    expect(calls.length).toBe(before);
  });

  test("a required message can be absent entirely; a whole JSON body uses the same encoder", async () => {
    let resolved = 0;
    const protocol = grpcProtocol({
      ...options,
      credentials: Effect.sync(() => {
        resolved++;
        return { url: "http://localhost" };
      }),
    });
    const empty = API.makeBidiStreaming(() => ({
      input: Schema.Struct({ text: Schema.String }).pipe(
        T.Http({ method: "POST", uri: "/t.Bidi/ServerFirst" }),
      ),
      output: TypedOut,
      serviceErrors: API_ERRORS,
      protocol,
    }));
    const before = calls.length;
    const exit = await run(Stream.runCollect(empty(Stream.empty)));
    expect(Exit.isSuccess(exit) && texts(exit.value)).toEqual(["hello"]);
    expect(resolved).toBe(1);
    halfClosed(await nextCall("ServerFirst", before), []);
    const raw = API.makeBidiStreaming(() => ({
      input: Schema.Struct({
        payload: Schema.Struct({ text: Schema.String }).pipe(T.HttpBody()),
      }).pipe(T.Http({ method: "POST", uri: "/t.Bidi/Echo" })),
      output: TypedOut,
      serviceErrors: API_ERRORS,
      protocol,
    }));
    const rawBefore = calls.length;
    const rawExit = await run(Stream.runCollect(raw(Stream.make({ payload: { text: "body" } }))));
    expect(Exit.isSuccess(rawExit) && texts(rawExit.value)).toEqual(["ack:body"]);
    expect(resolved).toBe(2);
    halfClosed(await nextCall("Echo", rawBefore), ["body"]);
  });

  test("credentials that fail on the first resolution and message-specific HTTP bindings fail before any wire", async () => {
    const original = new Boom({ n: 1 });
    const badCredentials = grpcProtocol({ ...options, credentials: Effect.fail(original) });
    const noCredentials = API.makeBidiStreaming(() => ({
      input: Schema.Struct({ text: Schema.String }).pipe(
        T.Http({ method: "POST", uri: "/t.Bidi/Echo" }),
      ),
      output: TypedOut,
      serviceErrors: API_ERRORS,
      protocol: badCredentials,
    }));
    const before = calls.length;
    expect(
      failureOf(await run(Stream.runDrain(noCredentials(Stream.make({ text: "fixture" }))))),
    ).toBe(original);
    for (const bind of [
      T.Header("x-mode"),
      T.Label("text"),
      T.Query("mode"),
      T.DeepQuery("mode"),
      T.FormDataFile(),
    ]) {
      const op = API.makeBidiStreaming(() => ({
        input: Schema.Struct({ text: Schema.String.pipe(bind) }).pipe(
          T.Http({ method: "POST", uri: "/t.Bidi/Echo" }),
        ),
        output: TypedOut,
        serviceErrors: API_ERRORS,
        protocol: Grpc,
      }));
      const { counts, track } = producers();
      const error = failureOf(
        await run(Stream.runDrain(op(track(Stream.make({ text: "fixture" }))))),
      );
      expect(error).toMatchObject({
        _tag: "SdkError",
        message: expect.stringContaining("streaming input member text"),
      });
      expect(counts).toEqual({ started: 0, finished: 0, pulled: 0 });
    }
    expect(calls.length).toBe(before);
  });

  test("the client writes after the server's first reply, and the server waits for its first message", async () => {
    const before = calls.length;
    const exit = await run(
      Effect.gen(function* () {
        const replied = yield* Deferred.make<void>();
        const input = Stream.concat(
          Stream.make({ text: "m1" }),
          Stream.fromEffect(Effect.as(Deferred.await(replied), { text: "m2" })),
        );
        return yield* Stream.runCollect(
          bidi("Echo")(input).pipe(Stream.tap(() => Deferred.succeed(replied, undefined))),
        );
      }),
    );
    expect(Exit.isSuccess(exit) && texts(exit.value)).toEqual(["ack:m1", "ack:m2"]);
    const call = await nextCall("Echo", before);
    halfClosed(call, ["m1", "m2"]);
    const ack = call.frames.find((f) => f.dir === "s2c" && f.text === "ack:m1")!;
    const m2 = call.frames.find((f) => f.dir === "c2s" && f.text === "m2")!;
    expect(m2.seq).toBeGreaterThan(ack.seq);
    expect(calls.slice(before).filter((c) => c.name === "Echo")).toHaveLength(1);
  });

  test("the server speaks first and the client waits for it before writing", async () => {
    const before = calls.length;
    const exit = await run(
      Effect.gen(function* () {
        const hello = yield* Deferred.make<void>();
        const input = Stream.fromEffect(Effect.as(Deferred.await(hello), { text: "after-hello" }));
        return yield* Stream.runCollect(
          bidi("ServerFirst")(input).pipe(Stream.tap(() => Deferred.succeed(hello, undefined))),
        );
      }),
    );
    expect(Exit.isSuccess(exit) && texts(exit.value)).toEqual(["hello", "ack:after-hello"]);
    const call = await nextCall("ServerFirst", before);
    const hello = call.frames.find((f) => f.dir === "s2c" && f.text === "hello")!;
    const first = call.frames.find((f) => f.dir === "c2s" && f.kind === "DATA")!;
    expect(first.seq).toBeGreaterThan(hello.seq);
  });

  test("the end of the input half-closes the stream and replies still arrive", async () => {
    const before = calls.length;
    const exit = await run(
      Stream.runCollect(bidi("AfterEnd")(Stream.make({ text: "a" }, { text: "b" }))),
    );
    expect(Exit.isSuccess(exit) && texts(exit.value)).toEqual(["r1", "r2", "r3"]);
    const call = await nextCall("AfterEnd", before);
    halfClosed(call, ["a", "b"]);
  });

  test("a server that finishes while the input is still open ends the call", async () => {
    const before = calls.length;
    const { counts, track } = producers();
    const exit = await run(
      Stream.runCollect(bidi("EarlyEnd")(track(Stream.forever(Stream.make({ text: "more" }))))),
    );
    expect(Exit.isSuccess(exit) && texts(exit.value)).toEqual(["done"]);
    expect(counts.finished).toBe(1);
    const call = await nextCall("EarlyEnd", before);
    // The server's status came first; whatever the client sends after it is moot.
    const trailers = call.frames.find((f) => f.kind === "TRAILERS")!;
    expect(call.frames.filter((f) => f.dir === "c2s" && f.end && f.seq < trailers.seq)).toEqual([]);
  });
});

describe("bidirectional gRPC over node:http2: failure and cancellation", () => {
  test("an invalid protobuf message after a reply fails with InvalidInput and resets the call", async () => {
    const before = calls.length;
    const received = await Effect.runPromise(Deferred.make<void>());
    const input = Stream.concat(
      Stream.make({ text: "first" }),
      Stream.fromEffect(Effect.as(Deferred.await(received), { data: "!!!" })),
    );
    const exit = await run(
      bidi("Echo")(input).pipe(
        Stream.tap(() => Deferred.succeed(received, undefined)),
        Stream.runDrain,
      ),
    );
    expect(failureOf(exit)).toMatchObject({ _tag: "InvalidInput", member: "t.Msg" });
    const call = await nextCall("Echo", before);
    await until(() => call.reset === 8, "reset after encoding failure");
    noEndStream(call);
  });

  test("a non-gRPC reply releases the blocked writer without reading the response", async () => {
    const before = calls.length;
    const { counts, track } = producers();
    const protocol = grpcProtocol({
      ...options,
      statusError: (info) => new Boom({ n: info.code }),
    });
    const op = API.makeBidiStreaming(() => ({
      input: TypedMsg.pipe(T.Http({ method: "POST", uri: "/t.Bidi/NotGrpc" })),
      output: TypedOut,
      serviceErrors: API_ERRORS,
      protocol,
    }));
    const input = track(
      Stream.concat(
        Stream.make({ data: Buffer.alloc(256 * 1024).toString("base64") }),
        Stream.never,
      ),
    );
    const error = failureOf(await run(Stream.runDrain(op(input))));
    expect(error).toMatchObject({ _tag: "Boom", n: 2 });
    const call = await nextCall("NotGrpc", before);
    await until(() => call.reset !== undefined, "RST for rejected response");
    expect(call.reset).toBe(8);
    expect(call.bytesIn).toBe(65535);
    noEndStream(call);
    expect(counts.finished).toBe(1);
    expect(Exit.isSuccess(await run(say({ text: "still available" })))).toBe(true);
  });

  test("an early consumer waits for the request producer's finalizer", async () => {
    const before = calls.length;
    const entered = await Effect.runPromise(Deferred.make<void>());
    const release = await Effect.runPromise(Deferred.make<void>());
    const input = Stream.concat(Stream.make({ text: "first" }), Stream.never).pipe(
      Stream.ensuring(
        Effect.andThen(Deferred.succeed(entered, undefined), Deferred.await(release)),
      ),
    );
    const fiber = fork(Stream.runCollect(bidi("Echo")(input).pipe(Stream.take(1))));
    let completed = false;
    fiber.addObserver(() => {
      completed = true;
    });
    try {
      await Effect.runPromise(Deferred.await(entered).pipe(Effect.timeout("3 seconds")));
      const call = await nextCall("Echo", before);
      await until(() => call.reset === 8, "early reader reset");
      expect(completed).toBe(false);
    } finally {
      await Effect.runPromise(Deferred.succeed(release, undefined));
    }
    const exit = await Effect.runPromise(Fiber.await(fiber));
    expect(Exit.isSuccess(exit) && texts(exit.value)).toEqual(["ack:first"]);
  });

  test("a failing input resets the stream (RST_STREAM 8 alone) and fails the call with its own error", async () => {
    const before = calls.length;
    const boom = new Boom({ n: 1 });
    const fiber = fork(
      Effect.gen(function* () {
        const sent = yield* Deferred.make<void>();
        const input = Stream.concat(
          Stream.make({ text: "m1" }),
          Stream.fromEffect(Effect.andThen(Deferred.await(sent), Effect.fail(boom))),
        );
        // The input fails once the server has the first message.
        yield* Effect.forkChild(
          Effect.andThen(
            Effect.promise(() => until(() => (callSince("Hang", before)?.bytesIn ?? 0) > 0, "m1")),
            Deferred.succeed(sent, undefined),
          ),
        );
        return yield* Stream.runCollect(bidi("Hang")(input));
      }),
    );
    const exit = await Effect.runPromise(Fiber.await(fiber));
    expect(failureOf(exit)).toBe(boom);
    const call = await nextCall("Hang", before);
    await until(() => call.reset !== undefined, "the reset");
    expect(call.reset).toBe(8);
    expect(kinds(call)).toEqual(["HEADERS", "DATA", "RST(8)"]);
    noEndStream(call);
  });

  test.each(["Hang", "Echo"])(
    "an independently interrupted producer terminates the call during %s",
    async (name) => {
      const before = calls.length;
      const ready = await Effect.runPromise(Deferred.make<void>());
      const received = await Effect.runPromise(Deferred.make<void>());
      const { counts, track } = producers();
      let original: Cause.Cause<never> | undefined;
      const autonomous = Effect.interrupt.pipe(
        Effect.onExit((exit) =>
          Effect.sync(() => {
            if (Exit.isFailure(exit)) original = exit.cause;
          }),
        ),
      );
      const input = track(
        Stream.concat(
          Stream.make({ text: "first" }),
          Stream.fromEffect(Effect.andThen(Deferred.await(ready), autonomous)),
        ),
      );
      const fiber = fork(
        Stream.runCollect(
          bidi(name)(input).pipe(Stream.tap(() => Deferred.succeed(received, undefined))),
        ),
      );
      try {
        const call = await nextCall(name, before);
        await until(() => call.frames.some((f) => f.dir === "c2s" && f.text === "first"), "first");
        if (name === "Echo") {
          // Exercise interruption after the response stream actually starts,
          // not just after the peer has written response headers.
          await Effect.runPromise(Deferred.await(received).pipe(Effect.timeout("3 seconds")));
        }
        expect(call.responded).toBe(name === "Echo");
        await Effect.runPromise(Deferred.succeed(ready, undefined));
        // Bound the observer, not the call: a hang must not look like the
        // producer itself cancelled the stream.
        const observed = await Effect.runPromise(
          Fiber.await(fiber).pipe(Effect.timeoutOption("1 second")),
        );
        const reset = await until(() => call.reset !== undefined, "producer reset", 500).then(
          () => call.reset,
          () => undefined,
        );
        const exit = observed._tag === "Some" ? observed.value : undefined;
        expect({
          completed: exit !== undefined,
          interrupted:
            exit !== undefined && Exit.isFailure(exit) && Cause.hasInterruptsOnly(exit.cause),
          reset,
          finished: counts.finished,
          ended: call.frames.some((f) => f.dir === "c2s" && f.end),
        }).toEqual({ completed: true, interrupted: true, reset: 8, finished: 1, ended: false });
        expect(original).toBeDefined();
        expect(exit !== undefined && Exit.isFailure(exit) && exit.cause.reasons).toEqual(
          original!.reasons,
        );
        expect(counts).toEqual({ started: 1, finished: 1, pulled: 1 });
        noEndStream(call);
        const connected = connections;
        const retained = await run(say({ text: "reused" }));
        expect(Exit.isSuccess(retained) && retained.value.text).toBe("reused");
        expect(connections).toBe(connected);
      } finally {
        // Only the red control needs this last-resort cancellation.
        await Effect.runPromise(Fiber.interrupt(fiber));
      }
    },
  );

  test("interrupting a call that waits for a reply resets the stream and ends the input", async () => {
    const before = calls.length;
    const { counts, track } = producers();
    const fiber = fork(
      Stream.runDrain(
        bidi("Hang")(track(Stream.concat(Stream.make({ text: "go" }), Stream.never))),
      ),
    );
    const call = await nextCall("Hang", before);
    await until(() => call.frames.some((f) => f.dir === "c2s" && f.text === "go"), "go");
    const exit = await Effect.runPromise(
      Effect.andThen(Fiber.interrupt(fiber), Fiber.await(fiber)),
    );
    expect(Exit.isFailure(exit) && Cause.hasInterruptsOnly(exit.cause)).toBe(true);
    await until(() => call.reset !== undefined, "the reset");
    expect(call.reset).toBe(8);
    noEndStream(call);
    await until(() => counts.finished === 1, "the producer to finish");
  });

  test("writes wait for the HTTP/2 window, and interrupting a blocked write resets the stream", async () => {
    const before = calls.length;
    const { counts, track } = producers();
    const big = Buffer.alloc(16 * 1024, 0x5a).toString("base64");
    const fiber = fork(
      Stream.runDrain(bidi("NoGrant")(track(Stream.forever(Stream.make({ data: big }))))),
    );
    const call = await nextCall("NoGrant", before);
    // The stream window (65535 bytes) is all the server can receive.
    await until(() => call.bytesIn >= 65535, "the window to fill");
    const pulled = counts.pulled;
    // Node buffers a little above the window; the producer is held there.
    for (let i = 0; i < 50; i++) await new Promise((resolve) => setImmediate(resolve));
    expect(call.bytesIn).toBe(65535);
    expect(counts.pulled).toBe(pulled);
    expect(counts.pulled).toBeLessThan(16);
    const exit = await Effect.runPromise(
      Effect.andThen(Fiber.interrupt(fiber), Fiber.await(fiber)),
    );
    expect(Exit.isFailure(exit) && Cause.hasInterruptsOnly(exit.cause)).toBe(true);
    await until(() => call.reset !== undefined, "the reset");
    expect(call.reset).toBe(8);
    noEndStream(call);
    await until(() => counts.finished === 1, "the producer to finish");
  });

  test("a reader that stops holds the server back by flow control", async () => {
    const before = calls.length;
    const fiber = fork(
      Effect.gen(function* () {
        const go = yield* Deferred.make<void>();
        const received: M[] = [];
        yield* Effect.forkChild(
          Effect.andThen(
            Effect.promise(() =>
              until(() => callSince("Flood", before)?.blocked === true, "flow control"),
            ),
            Deferred.succeed(go, undefined),
          ),
        );
        yield* bidi("Flood")(Stream.make({ text: "start" })).pipe(
          Stream.runForEach((m) =>
            // Takes the first message, then stops reading until the server is held back.
            received.length === 0
              ? Effect.andThen(
                  Deferred.await(go),
                  Effect.sync(() => received.push(m)),
                )
              : Effect.sync(() => received.push(m)),
          ),
        );
        return received;
      }),
    );
    const call = await nextCall("Flood", before);
    await until(() => call.blocked, "flow control");
    // About the 1 MiB the client buffers, plus its windows; the server has 4 MiB to send.
    expect(call.bytesOut).toBeLessThan(2 * 1024 * 1024);
    const exit = await Effect.runPromise(Fiber.await(fiber));
    assert(Exit.isSuccess(exit));
    expect(exit.value).toHaveLength(64);
    for (const [i, item] of exit.value.entries()) {
      expect(item.text).toBe(`f${i}`);
      expect(Buffer.from(item.data ?? "", "base64").equals(Buffer.alloc(64 * 1024, i))).toBe(true);
    }
  });

  test("a deadline fails the call with DEADLINE_EXCEEDED and resets the stream", async () => {
    const before = calls.length;
    const exit = await run(
      Stream.runDrain(bidi("Hang")(Stream.concat(Stream.make({ text: "go" }), Stream.never))).pipe(
        Effect.provideService(Deadline, "200 millis"),
      ),
    );
    expect(failureOf(exit)).toMatchObject({ _tag: "GatewayTimeout" });
    const call = await nextCall("Hang", before);
    expect(call.headers.find(([k]) => k === "grpc-timeout")?.[1]).toBe("200m");
    await until(() => call.reset !== undefined, "the reset");
    expect(call.reset).toBe(8);
    noEndStream(call);
  });

  test("a lost connection fails the call, and the next call reconnects", async () => {
    const connected = connections;
    const { counts, track } = producers();
    const exit = await run(
      Stream.runCollect(
        bidi("Kill")(track(Stream.concat(Stream.make({ text: "k" }), Stream.never))),
      ),
    );
    expect(failureOf(exit)).toMatchObject({ _tag: "InternalServerError" });
    await until(() => counts.finished === 1, "the producer to finish");
    const again = await run(Stream.runCollect(bidi("AfterEnd")(Stream.make({ text: "x" }))));
    expect(Exit.isSuccess(again) && texts(again.value)).toEqual(["r1", "r2", "r3"]);
    expect(connections).toBeGreaterThan(connected);
  });
});

describe("bidirectional gRPC over node:http2: the call's status", () => {
  test("a non-zero status after a message is the operation's typed error", async () => {
    const received: M[] = [];
    const exit = await run(
      Stream.runForEach(bidi("Precondition")(Stream.make({ text: "p" })), (m) =>
        Effect.sync(() => received.push(m)),
      ),
    );
    expect(texts(received)).toEqual(["x"]);
    expect(failureOf(exit)).toBeInstanceOf(PreconditionFailed);
  });

  test("a trailers-only reply is the operation's typed error", async () => {
    const exit = await run(Stream.runCollect(bidi("TrailersOnly")(Stream.make({ text: "t" }))));
    expect(failureOf(exit)).toBeInstanceOf(ThingNotFound);
  });

  test("a reply with no grpc-status, or a server reset, is a typed error", async () => {
    const none = await run(Stream.runCollect(bidi("NoStatus")(Stream.make({ text: "n" }))));
    expect(failureOf(none)).toMatchObject({
      _tag: "InternalServerError",
      message: expect.stringContaining("without a grpc-status"),
    });
    const reset = await run(Stream.runCollect(bidi("ResetMid")(Stream.make({ text: "r" }))));
    expect(failureOf(reset)).toMatchObject({
      _tag: "InternalServerError",
      message: expect.stringContaining("HTTP/2 error 2"),
    });
  });
});

describe("bidirectional gRPC over node:http2: opening metadata", () => {
  test("repeated metadata goes out as separate header fields; unary calls ignore it", async () => {
    const before = calls.length;
    const metadata: GrpcTransport.Metadata = [
      ["x-method", "/a.A/B"],
      ["x-method", "/c.C/D"],
      ["x-id", "u1"],
      ["constructor", "C1"],
      ["constructor", "C2"],
      ["__proto__", "P1"],
      ["__proto__", "P2"],
    ];
    const exit = await run(
      Effect.gen(function* () {
        yield* Stream.runDrain(bidi("Metadata")(Stream.make({ text: "m" })));
        return yield* say({ text: "s" });
      }).pipe(Effect.provideService(CallMetadata, metadata)),
    );
    expect(Exit.isSuccess(exit)).toBe(true);
    const call = await nextCall("Metadata", before);
    expect(call.headers.filter(([k]) => k === "x-method")).toEqual([
      ["x-method", "/a.A/B"],
      ["x-method", "/c.C/D"],
    ]);
    expect(call.headers.filter(([k]) => k === "x-id")).toEqual([["x-id", "u1"]]);
    expect(call.headers.filter(([k]) => k === "constructor" || k === "__proto__")).toEqual([
      ["constructor", "C1"],
      ["constructor", "C2"],
      ["__proto__", "P1"],
      ["__proto__", "P2"],
    ]);
    expect(call.headers.some(([k]) => k === "x-protocol")).toBe(true);
    const unary = await nextCall("Say", before);
    expect(
      unary.headers.some(([k]) => ["x-method", "x-id", "constructor", "__proto__"].includes(k)),
    ).toBe(false);
  });

  test.each([
    [[["X-Upper", "v"]]],
    [[["x-line", "a\r\nb"]]],
    [[["x-control", "\u0001"]]],
    [[["x-del", "\u007f"]]],
    [[["grpc-status", "0"]]],
    [[["te", "gzip"]]],
    [[["connection", "close"]]],
    [[["content-length", "1"]]],
    [[["x-protocol", "override"]]],
  ] as const)("invalid metadata %j fails the call before anything is sent", async (metadata) => {
    const before = calls.length;
    const connected = connections;
    const { counts, track } = producers();
    const exit = await run(
      Stream.runCollect(bidi("Metadata")(track(Stream.make({ text: "m" })))).pipe(
        Effect.provideService(CallMetadata, metadata),
      ),
    );
    expect(failureOf(exit)).toMatchObject({ _tag: "SdkError" });
    expect(counts).toEqual({ started: 0, pulled: 0, finished: 0 });
    expect(calls.length).toBe(before);
    expect(connections).toBe(connected);
  });

  test.each([
    ["X-Upper", "fixture"],
    ["x bad", "fixture"],
    ["x-line", "fixture\r\n"],
    ["x-null", "fixture\0"],
    ["x-control", "fixture\u0001"],
    ["x-del", "fixture\u007f"],
    ["x-nonascii", "fixture-é"],
    ["grpc-status", "fixture"],
    ["te", "fixture"],
    ["connection", "fixture"],
    ["content-length", "fixture"],
  ] as const)(
    "direct invalid metadata %s fails before connecting or pulling",
    async (name, value) => {
      const before = calls.length;
      const connected = connections;
      const { counts, track } = producers();
      const body = GrpcTransport.withMetadata(
        HttpBody.stream(
          track(Stream.make(new Uint8Array(message({ text: "m" })))),
          "application/grpc",
        ),
        [[name, value]],
      );
      const request = HttpClientRequest.setBody(
        HttpClientRequest.post("http://localhost/t.Bidi/Metadata"),
        body,
      );
      const error = failureOf(await run(NodeHttp2.unixSocket(SOCKET).execute(request)));
      expect(error).toMatchObject({
        _tag: "HttpClientError",
        reason: {
          _tag: "EncodeError",
          description: `the metadata field ${JSON.stringify(name)} is not valid`,
        },
      });
      expect(counts).toEqual({ started: 0, pulled: 0, finished: 0 });
      expect(calls.length).toBe(before);
      expect(connections).toBe(connected);
    },
  );

  test("direct metadata appends repeated fields after an existing header", async () => {
    const before = calls.length;
    const body = GrpcTransport.withMetadata(
      HttpBody.stream(Stream.make(new Uint8Array(message({ text: "m" }))), "application/grpc"),
      [
        ["x-method", "one"],
        ["x-method", "two"],
        ["__proto__", "own"],
      ],
    );
    const request = HttpClientRequest.post("http://localhost/t.Bidi/Metadata").pipe(
      HttpClientRequest.setHeader("x-method", "original"),
      HttpClientRequest.setBody(body),
    );
    const exit = await run(
      Effect.flatMap(NodeHttp2.unixSocket(SOCKET).execute(request), (response) =>
        Stream.runDrain(response.stream),
      ),
    );
    expect(Exit.isSuccess(exit)).toBe(true);
    const call = await nextCall("Metadata", before);
    expect(call.headers.filter(([k]) => k === "x-method" || k === "__proto__")).toEqual([
      ["x-method", "original"],
      ["x-method", "one"],
      ["x-method", "two"],
      ["__proto__", "own"],
    ]);
    halfClosed(call, ["m"]);
  });
});

describe("bidirectional gRPC: HTTP opening responses and native header refusal", () => {
  test.each([301, 302, 303, 307, 308])(
    "redirect %i fails and releases an unended response",
    async (code) => {
      const before = calls.length;
      const { counts, track } = producers();
      const exit = await run(
        Stream.runCollect(
          bidi("Redirect")(track(Stream.concat(Stream.make({ text: "first" }), Stream.never))),
        ).pipe(Effect.provideService(CallMetadata, [["x-redirect-code", String(code)]])),
      );
      expect(failureOf(exit)).toMatchObject({
        _tag: "HttpClientError",
        reason: { _tag: "StatusCodeError", response: { status: code } },
      });
      expect(counts).toEqual({ started: 1, pulled: 1, finished: 1 });
      const call = await nextCall("Redirect", before);
      await until(() => call.reset === 8, "rejected response reset");
      expect(calls.slice(before).map((c) => c.name)).toEqual(["Redirect"]);
      noEndStream(call);
    },
  );

  test("a native singleton header rejection leaves the same pool usable", async () => {
    expect(Exit.isSuccess(await run(say({ text: "warm" })))).toBe(true);
    const before = calls.length;
    const connected = connections;
    const { counts, track } = producers();
    const exit = await run(
      Stream.runCollect(bidi("Metadata")(track(Stream.make({ text: "not sent" })))).pipe(
        Effect.provideService(CallMetadata, [
          ["authorization", "Bearer fixture1"],
          ["authorization", "Bearer fixture2"],
        ]),
      ),
    );
    expect(failureOf(exit)).toMatchObject({ _tag: "HttpClientError" });
    expect(counts).toEqual({ started: 0, pulled: 0, finished: 0 });
    expect(calls.length).toBe(before);
    const retained = await run(say({ text: "ordinary" }));
    expect(Exit.isSuccess(retained) && retained.value.text).toBe("ordinary");
    expect(connections).toBe(connected);
  });
});

describe("bidirectional gRPC: calls that can't be made fail before sending", () => {
  const refused = async (
    effect: Effect.Effect<unknown, unknown, any>,
    layer?: Layer.Layer<any>,
  ) => {
    const before = calls.length;
    const error = failureOf(await run(effect, layer));
    assert(error instanceof SdkError);
    expect(calls.length).toBe(before);
    return error.message;
  };
  const echo = () => Stream.runCollect(bidi("Echo")(Stream.make({ text: "x" })));

  test("over fetch, or a full-duplex client another client wraps", async () => {
    expect(await refused(echo(), FetchHttpClient.layer)).toContain("full-duplex");
    const wrapped = HttpClient.mapRequest(NodeHttp2.unixSocket(SOCKET), (request) => request);
    const overWrapped = Layer.mergeAll(GrpcTransport.layer(wrapped), FetchHttpClient.layer);
    expect(await refused(echo(), overWrapped)).toContain("full-duplex");
  });

  test("over gRPC-Web", async () => {
    const web = Stream.runCollect(bidi("Echo", GrpcWeb)(Stream.make({ text: "x" })));
    expect(await refused(web)).toContain("gRPC-Web");
  });

  test("a protocol without duplex", async () => {
    const { duplex: _, ...plain } = Grpc;
    const call = Stream.runCollect(bidi("Echo", plain)(Stream.make({ text: "x" })));
    expect(await refused(call)).toContain("can't stream requests");
  });

  test("a method whose descriptor doesn't stream requests, or answers once", async () => {
    expect(await refused(Stream.runCollect(sayAsBidi(Stream.make({ text: "x" }))))).toContain(
      "doesn't stream its request",
    );
    expect(await refused(Stream.runCollect(upload(Stream.make({ text: "x" }))))).toContain(
      "one response",
    );
  });

  test("a bidirectional method called with one request", async () => {
    expect(await refused(Stream.runCollect(echoAsStream({ text: "x" })))).toContain(
      "takes a stream of requests",
    );
  });

  test("an unknown descriptor does not disclose the concrete request URL", async () => {
    const error = await refused(Stream.runCollect(bidi("Unknown?key=fixture-query")(Stream.empty)));
    expect(error).toContain("no gRPC descriptor");
    expect(error).not.toContain("fixture-query");
  });
});

test("bidirectional transport failures show the descriptor path without query or credentials", async () => {
  const marker = "fixture-credential";
  const query = "fixture-query";
  const protocol = grpcProtocol({
    ...options,
    headers: () => ({ "x-api-key": marker }),
  });
  const client = GrpcTransport.fullDuplex(
    HttpClient.make((request, url) =>
      Effect.fail(
        new HttpClientError.HttpClientError({
          reason: new HttpClientError.TransportError({ request, cause: new Error(url.href) }),
        }),
      ),
    ),
  );
  const layer = Layer.mergeAll(GrpcTransport.layer(client), FetchHttpClient.layer);
  const { counts, track } = producers();
  const exit = await run(
    Stream.runCollect(bidi(`Echo?key=${query}`, protocol)(track(Stream.make({ text: "fixture" })))),
    layer,
  );
  const error = failureOf(exit);
  expect(error).toMatchObject({
    _tag: "HttpClientError",
    reason: { _tag: "TransportError", request: { url: "http://localhost/t.Bidi/Echo" } },
  });
  const rendered = JSON.stringify(error);
  expect(rendered).not.toContain(marker);
  expect(rendered).not.toContain(query);
  expect(Exit.isFailure(exit) && Cause.pretty(exit.cause)).not.toContain(query);
  expect(counts).toEqual({ started: 0, pulled: 0, finished: 0 });
});

describe("bidirectional gRPC: an operation described by data", () => {
  test("API.opBidiStreaming makes the same full-duplex call as makeBidiStreaming", async () => {
    const before = calls.length;
    const exit = await run(
      Effect.gen(function* () {
        const replied = yield* Deferred.make<void>();
        const input = Stream.concat(
          Stream.make({ text: "d1" }),
          Stream.fromEffect(Effect.as(Deferred.await(replied), { text: "d2" })),
        );
        const call = yield* echoData;
        return yield* Stream.runCollect(
          call(input).pipe(Stream.tap(() => Deferred.succeed(replied, undefined))),
        );
      }),
    );
    expect(Exit.isSuccess(exit) && texts(exit.value)).toEqual(["ack:d1", "ack:d2"]);
    const call = await nextCall("Echo", before);
    halfClosed(call, ["d1", "d2"]);
    const ack = call.frames.find((f) => f.dir === "s2c" && f.text === "ack:d1")!;
    const d2 = call.frames.find((f) => f.dir === "c2s" && f.text === "d2")!;
    expect(d2.seq).toBeGreaterThan(ack.seq);
    expect(echoData.output === Out).toBe(true);
    expect("pages" in echoData || "stream" in echoData).toBe(false);
  });
});

describe("unary and server-streaming calls are unchanged", () => {
  test("one request frame, END_STREAM with it, and the replies", async () => {
    const before = calls.length;
    const exit = await run(
      Effect.gen(function* () {
        const one = yield* say({ text: "u" });
        const many = yield* Stream.runCollect(count({ text: "c" }));
        return [one.text, ...texts(many)];
      }),
    );
    expect(Exit.isSuccess(exit) && exit.value).toEqual(["u", "c0", "c1", "c2"]);
    expect(kinds(await nextCall("Say", before))).toEqual(["HEADERS", "DATA+END"]);
    const stream = await nextCall("Count", before);
    expect(kinds(stream)).toEqual(["HEADERS", "DATA+END"]);
    expect(kinds(stream, "s2c")).toEqual(["HEADERS", "DATA", "DATA", "DATA", "TRAILERS+END"]);
  });
});

describe("the transport alone: streaming body ownership", () => {
  test.each(["Buffer", "Uint8Array"] as const)(
    "copies reused %s chunks before advancing the producer",
    async (kind) => {
      const before = calls.length;
      const expected = Array.from(
        { length: 24 },
        (_, i) => String(i).padStart(2, "0") + "x".repeat(480),
      );
      const length = message({ text: expected[0]! }).length;
      const reused = kind === "Buffer" ? Buffer.alloc(length) : new Uint8Array(length);
      const body = Stream.unfold(0, (i) =>
        Effect.sync(() => {
          if (i === expected.length) return undefined;
          reused.set(message({ text: expected[i]! }));
          return [reused, i + 1] as const;
        }),
      );
      const request = HttpClientRequest.post("http://localhost/t.Bidi/Echo").pipe(
        HttpClientRequest.setBody(HttpBody.stream(body, "application/grpc")),
      );
      const exit = await run(
        Effect.flatMap(NodeHttp2.unixSocket(SOCKET).execute(request), (response) =>
          Stream.runDrain(response.stream),
        ),
      );
      expect(Exit.isSuccess(exit)).toBe(true);
      const call = await nextCall("Echo", before);
      halfClosed(call, expected);
    },
  );

  test("a Stream body that fails is reset (RST_STREAM 8 alone), never half-closed", async () => {
    const before = calls.length;
    const fiber = Effect.runFork(
      Effect.gen(function* () {
        const sent = yield* Deferred.make<void>();
        yield* Effect.forkChild(
          Effect.andThen(
            Effect.promise(() => until(() => (callSince("Hang", before)?.bytesIn ?? 0) > 0, "m1")),
            Deferred.succeed(sent, undefined),
          ),
        );
        const body = Stream.concat(
          Stream.make(new Uint8Array(message({ text: "m1" }))),
          Stream.fromEffect(Effect.andThen(Deferred.await(sent), Effect.fail(new Boom({ n: 2 })))),
        );
        const request = HttpClientRequest.post("http://localhost/t.Bidi/Hang").pipe(
          HttpClientRequest.setBody(HttpBody.stream(body, "application/grpc")),
        );
        return yield* NodeHttp2.unixSocket(SOCKET).execute(request);
      }),
    );
    const exit = await Effect.runPromise(Fiber.await(fiber));
    expect(Exit.isFailure(exit)).toBe(true);
    expect(Exit.isFailure(exit) && Cause.hasDies(exit.cause)).toBe(false);
    const call = await nextCall("Hang", before);
    await until(
      () => call.reset !== undefined || call.frames.some((f) => f.dir === "c2s" && f.end),
      "a reset or an END_STREAM",
      2000,
    );
    noEndStream(call);
    expect(call.reset).toBe(8);
  });
});
