import * as http from "node:http";
import * as http2 from "node:http2";
import type { AddressInfo } from "node:net";
import * as os from "node:os";
import * as path from "node:path";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import * as API from "../src/api.ts";
import { API_ERRORS } from "../src/errors.ts";
import * as NodeHttp2 from "../src/grpc-transport-node-http2.ts";
import * as MaxMessageBytes from "../src/max-message-bytes.ts";
import {
  decodeMessageOrThrow,
  encodeMessageOrThrow,
  frame,
  unframeOrThrow,
  type ProtoDescriptors,
} from "../src/protobuf.ts";
import { Deadline, grpcProtocol } from "../src/protocol-grpc.ts";
import * as S from "../src/schema.ts";
import * as T from "../src/trait.ts";

// =============================================================================
// An echo service, served by node:http2 (h2c) and node:http (HTTP/1.1)
// =============================================================================

const descriptors: ProtoDescriptors = {
  messages: {
    "test.EchoRequest": [
      [1, "text", "string"],
      [2, "count", "int32"],
    ],
    "test.EchoReply": [
      [1, "text", "string"],
      [2, "index", "int32"],
      [3, "tags", "string", 0, 1],
      [4, "note", "string", 0, 0, 1],
    ],
  },
  enums: {},
  methods: {
    "/test.Echo/Say": ["test.EchoRequest", "test.EchoReply"],
    "/test.Echo/Count": ["test.EchoRequest", "test.EchoReply", 1],
  },
};

type Request = { text: string; count: number };

/** How the server answers one call. */
type Script = (
  request: Request,
  send: {
    readonly message: (reply: Record<string, unknown>) => void;
    readonly end: (status: number, message?: string) => void;
    /** A trailers-only reply: the status in the headers, no body. */
    readonly fail: (status: number, message: string) => void;
  },
) => void | Promise<void>;

const scripts: Record<string, Script> = {
  "/test.Echo/Say": (request, send) => {
    if (request.text === "missing") return send.fail(5, "Thing 'missing' not found");
    if (request.text === "late-error") return send.end(9, "precondition%20failed");
    if (request.text === "hang") return;
    // An empty text is left off the wire: the client reads it as "".
    send.message(
      request.text === "" ? { index: 1 } : { text: request.text.toUpperCase(), index: 1 },
    );
    send.end(0);
  },
  "/test.Echo/Count": async (request, send) => {
    for (let i = 1; i <= request.count; i++) {
      send.message({ text: request.text, index: i });
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    if (request.text === "boom") return send.end(13, "stream broke");
    send.end(0);
  },
};

const seen: Array<{ path: string; headers: Record<string, unknown> }> = [];

const onStream = (stream: http2.ServerHttp2Stream, headers: http2.IncomingHttpHeaders) => {
  const path = String(headers[":path"]);
  seen.push({ path, headers: { ...headers } });
  const chunks: Buffer[] = [];
  stream.on("data", (chunk: Buffer) => chunks.push(chunk));
  stream.on("end", () => {
    const [payload] = unframeOrThrow(new Uint8Array(Buffer.concat(chunks)));
    const request = decodeMessageOrThrow(descriptors, "test.EchoRequest", payload!) as Request;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      stream.respond(
        { ":status": 200, "content-type": "application/grpc" },
        { waitForTrailers: true },
      );
    };
    void scripts[path]!(request, {
      message: (reply) => {
        start();
        if (!stream.destroyed)
          stream.write(frame(encodeMessageOrThrow(descriptors, "test.EchoReply", reply)));
      },
      end: (status, message) => {
        start();
        stream.once("wantTrailers", () =>
          stream.sendTrailers({
            "grpc-status": String(status),
            ...(message ? { "grpc-message": message } : {}),
          }),
        );
        if (!stream.destroyed) stream.end();
      },
      fail: (status, message) => {
        stream.respond(
          {
            ":status": 200,
            "content-type": "application/grpc",
            "grpc-status": String(status),
            "grpc-message": message,
          },
          { endStream: true },
        );
      },
    });
  });
  stream.on("error", () => undefined);
};

const h2Server = http2.createServer();
h2Server.on("stream", onStream);

/** The same service on a Unix domain socket (as Modal's API inside its containers). */
const socketServer = http2.createServer();
socketServer.on("stream", onStream);
const socketPath = path.join(os.tmpdir(), `distilled-grpc-${process.pid}.sock`);

const sessions = new Set<http2.ServerHttp2Session>();
for (const server of [h2Server, socketServer]) {
  server.on("session", (session) => {
    sessions.add(session);
    session.on("close", () => sessions.delete(session));
  });
}

/** HTTP/1.1, as a bridging proxy answers `fetch`: status in the headers, no trailers. */
const h1Server = http.createServer((req, res) => {
  const chunks: Buffer[] = [];
  req.on("data", (chunk: Buffer) => chunks.push(chunk));
  req.on("end", () => {
    const [payload] = unframeOrThrow(new Uint8Array(Buffer.concat(chunks)));
    const request = decodeMessageOrThrow(descriptors, "test.EchoRequest", payload!) as Request;
    if (request.text === "missing") {
      res.writeHead(200, {
        "content-type": "application/grpc",
        "grpc-status": "5",
        "grpc-message": "Thing 'missing' not found",
      });
      return res.end();
    }
    res.writeHead(200, { "content-type": "application/grpc" });
    res.end(
      frame(
        encodeMessageOrThrow(descriptors, "test.EchoReply", {
          text: request.text.toUpperCase(),
          index: 1,
        }),
      ),
    );
  });
});

/** gRPC-Web over HTTP/1.1, as `tonic-web` answers: the status in a trailer frame. */
const webSeen: Array<Record<string, unknown>> = [];
const trailerFrame = (trailers: Record<string, string>): Uint8Array => {
  const out = frame(
    new TextEncoder().encode(
      Object.entries(trailers)
        .map(([k, v]) => `${k}: ${v}\r\n`)
        .join(""),
    ),
  );
  out[0] = 0x80;
  return out;
};
const webServer = http.createServer((req, res) => {
  webSeen.push({ ...req.headers });
  const chunks: Buffer[] = [];
  req.on("data", (chunk: Buffer) => chunks.push(chunk));
  req.on("end", () => {
    const [payload] = unframeOrThrow(new Uint8Array(Buffer.concat(chunks)));
    const request = decodeMessageOrThrow(descriptors, "test.EchoRequest", payload!) as Request;
    const reply = (index: number) =>
      frame(encodeMessageOrThrow(descriptors, "test.EchoReply", { text: request.text, index }));
    if (request.text === "missing") {
      res.writeHead(200, {
        "content-type": "application/grpc-web+proto",
        "grpc-status": "5",
        "grpc-message": "Thing%20'missing'%20not%20found",
      });
      return res.end();
    }
    res.writeHead(200, { "content-type": "application/grpc-web+proto" });
    if (req.url === "/test.Echo/Count") {
      for (let i = 1; i <= request.count; i++) res.write(reply(i));
    } else if (request.text !== "late-error" && request.text !== "no-status") {
      res.write(reply(1));
    }
    if (request.text === "no-status") return res.end();
    res.end(
      trailerFrame(
        request.text === "late-error" || request.text === "boom"
          ? { "grpc-status": "9", "grpc-message": "precondition%20failed" }
          : { "grpc-status": "0" },
      ),
    );
  });
});

let h2Url = "";
let h1Url = "";
let webUrl = "";

beforeAll(async () => {
  await new Promise<void>((resolve) => h2Server.listen(0, "127.0.0.1", resolve));
  await new Promise<void>((resolve) => h1Server.listen(0, "127.0.0.1", resolve));
  await new Promise<void>((resolve) => socketServer.listen(socketPath, resolve));
  await new Promise<void>((resolve) => webServer.listen(0, "127.0.0.1", resolve));
  webUrl = `http://127.0.0.1:${(webServer.address() as AddressInfo).port}`;
  h2Url = `http://127.0.0.1:${(h2Server.address() as AddressInfo).port}`;
  h1Url = `http://127.0.0.1:${(h1Server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  // Node 22's http2 `close` waits for the clients' idle sessions; Node 24's
  // ends them.
  for (const session of sessions) session.destroy();
  await new Promise((resolve) => h2Server.close(resolve));
  await new Promise((resolve) => h1Server.close(resolve));
  await new Promise((resolve) => socketServer.close(resolve));
  await new Promise((resolve) => webServer.close(resolve));
});

// =============================================================================
// Operations
// =============================================================================

class Endpoint extends Context.Service<Endpoint, { readonly url: string }>()("GrpcTest/Endpoint") {}

class TestUnknownError extends Schema.TaggedError<TestUnknownError>()("TestUnknownError", {
  info: Schema.Unknown,
}) {}

class TestParseError extends Schema.TaggedError<TestParseError>()("TestParseError", {
  info: Schema.Unknown,
}) {}

class ThingNotFound extends T.applyErrorMatchers(
  Schema.TaggedError<ThingNotFound>()("ThingNotFound", { message: Schema.String }),
  [{ code: 5 }],
) {}

class PreconditionFailed extends T.applyErrorMatchers(
  Schema.TaggedError<PreconditionFailed>()("PreconditionFailed", { message: Schema.String }),
  [{ code: 9 }],
) {}

const Protocol = grpcProtocol({
  descriptors,
  credentials: Effect.gen(function* () {
    return yield* Endpoint;
  }),
  baseUrl: (endpoint) => endpoint.url,
  headers: () => ({ "x-test": "1" }),
  unknownError: (info) => new TestUnknownError({ info }),
  parseError: (info) => new TestParseError({ info }),
});

const WebProtocol = grpcProtocol({
  descriptors,
  credentials: Effect.gen(function* () {
    return yield* Endpoint;
  }),
  baseUrl: (endpoint) => endpoint.url,
  headers: () => ({}),
  unknownError: (info) => new TestUnknownError({ info }),
  parseError: (info) => new TestParseError({ info }),
  web: true,
});

const Reply = S.Struct({
  text: S.String,
  index: S.Number,
  tags: S.Array(S.String),
  note: S.optional(S.String),
});

const EchoInput = (uri: string) =>
  S.Struct({ text: S.String, count: S.optional(S.Number) }).pipe(T.Http({ method: "POST", uri }));

interface EchoRequest {
  readonly text: string;
  readonly count?: number;
}

interface EchoReply {
  readonly text: string;
  readonly index: number;
  readonly tags: ReadonlyArray<string>;
  readonly note?: string;
}

// Generated SDKs annotate each operation's type the same way.
const say: API.OperationMethod<EchoRequest, EchoReply, any, Endpoint> = API.make(() => ({
  input: EchoInput("/test.Echo/Say"),
  output: Reply,
  errors: [ThingNotFound, PreconditionFailed] as const,
  serviceErrors: API_ERRORS,
  protocol: Protocol,
})) as any;

const count: API.StreamingOperationMethod<
  EchoRequest,
  { readonly items: ReadonlyArray<EchoReply> },
  any,
  Endpoint
> = API.makeStreaming(() => ({
  input: EchoInput("/test.Echo/Count"),
  output: S.Struct({ items: S.Array(Reply) }),
  errors: [] as const,
  serviceErrors: API_ERRORS,
  protocol: Protocol,
})) as any;

const webSay: API.OperationMethod<EchoRequest, EchoReply, any, Endpoint> = API.make(() => ({
  input: EchoInput("/test.Echo/Say"),
  output: Reply,
  errors: [ThingNotFound, PreconditionFailed] as const,
  serviceErrors: API_ERRORS,
  protocol: WebProtocol,
})) as any;

const webCount: API.StreamingOperationMethod<
  EchoRequest,
  { readonly items: ReadonlyArray<EchoReply> },
  any,
  Endpoint
> = API.makeStreaming(() => ({
  input: EchoInput("/test.Echo/Count"),
  output: S.Struct({ items: S.Array(Reply) }),
  errors: [PreconditionFailed] as const,
  serviceErrors: API_ERRORS,
  protocol: WebProtocol,
})) as any;

const overHttp2 = () =>
  Layer.mergeAll(Layer.succeed(Endpoint, { url: h2Url }), NodeHttp2.layer, FetchHttpClient.layer);
const overSocket = () =>
  Layer.mergeAll(
    // The host is only the `:authority`; the socket carries the call.
    Layer.succeed(Endpoint, { url: "http://localhost" }),
    NodeHttp2.unixLayer(socketPath),
    FetchHttpClient.layer,
  );
const overFetch = () =>
  Layer.mergeAll(Layer.succeed(Endpoint, { url: h1Url }), FetchHttpClient.layer);

const overWeb = () =>
  Layer.mergeAll(Layer.succeed(Endpoint, { url: webUrl }), FetchHttpClient.layer);

const run = <A, E>(effect: Effect.Effect<A, E, any>, layer: Layer.Layer<any>) =>
  Effect.runPromise(
    Effect.result(Effect.provide(effect, layer)) as Effect.Effect<any, never, never>,
  );

const succeed = async <A>(effect: Effect.Effect<A, any, any>, layer: Layer.Layer<any>) => {
  const result = await run(effect, layer);
  if (result._tag !== "Success") throw new Error(`expected success, got ${String(result.failure)}`);
  return result.success as A;
};

const fail = async (effect: Effect.Effect<any, any, any>, layer: Layer.Layer<any>) => {
  const result = await run(effect, layer);
  if (result._tag !== "Failure") throw new Error("expected failure");
  return result.failure as any;
};

// =============================================================================
// Tests
// =============================================================================

describe("gRPC over a Unix domain socket", () => {
  test("a unary call and its typed error go over the socket", async () => {
    expect(await succeed(say({ text: "socket" }), overSocket())).toEqual({
      text: "SOCKET",
      index: 1,
      tags: [],
    });
    const error = await fail(say({ text: "missing" }), overSocket());
    expect(error._tag).toBe("ThingNotFound");
  });

  test("a server stream goes over the socket", async () => {
    const items = await succeed(Stream.runCollect(count({ text: "n", count: 3 })), overSocket());
    expect(items.map((item) => item.index)).toEqual([1, 2, 3]);
  });

  test("a missing socket is a transport error", async () => {
    const error = await fail(
      say({ text: "x" }),
      Layer.mergeAll(
        Layer.succeed(Endpoint, { url: "http://localhost" }),
        NodeHttp2.unixLayer(path.join(os.tmpdir(), "distilled-grpc-missing.sock")),
        FetchHttpClient.layer,
      ),
    );
    expect(error._tag).toBe("HttpClientError");
  });
});

describe("gRPC over node:http2", () => {
  test("sends one protobuf frame and decodes the reply, with proto3 defaults", async () => {
    expect(await succeed(say({ text: "hello" }), overHttp2())).toEqual({
      text: "HELLO",
      index: 1,
      tags: [],
    });
    expect(await succeed(say({ text: "" }), overHttp2())).toEqual({ text: "", index: 1, tags: [] });
    const call = seen.find((s) => s.path === "/test.Echo/Say")!;
    expect(call.headers["content-type"]).toBe("application/grpc");
    expect(call.headers.te).toBe("trailers");
    expect(call.headers["x-test"]).toBe("1");
    expect(call.headers.accept).toBeUndefined();
  });

  test("a status in the trailers is the operation's typed error", async () => {
    const error = await fail(say({ text: "late-error" }), overHttp2());
    expect(error._tag).toBe("PreconditionFailed");
    expect(error.message).toBe("precondition failed");
  });

  test("a trailers-only reply is the operation's typed error", async () => {
    const error = await fail(say({ text: "missing" }), overHttp2());
    expect(error._tag).toBe("ThingNotFound");
    expect(error.message).toBe("Thing 'missing' not found");
  });

  test("calling a server-streaming operation returns its stream", async () => {
    const items = await succeed(Stream.runCollect(count({ text: "n", count: 3 })), overHttp2());
    expect(items.map((item) => item.index)).toEqual([1, 2, 3]);
  });

  test("the call emits each message as it arrives", async () => {
    const started = Date.now();
    const arrivals: number[] = [];
    const items = await succeed(
      count({ text: "n", count: 4 }).pipe(
        Stream.tap(() => Effect.sync(() => arrivals.push(Date.now() - started))),
        Stream.runCollect,
      ),
      overHttp2(),
    );
    expect(Array.from(items).map((item) => item.index)).toEqual([1, 2, 3, 4]);
    // The first message arrives before the server has sent the last one.
    expect(arrivals[0]!).toBeLessThan(arrivals[3]! - 30);
  });

  test("taking part of a stream cancels the call", async () => {
    const items = await succeed(
      count({ text: "n", count: 50 }).pipe(Stream.take(2), Stream.runCollect),
      overHttp2(),
    );
    expect(Array.from(items).map((item) => item.index)).toEqual([1, 2]);
  });

  test("a stream that ends with an error status fails after its messages", async () => {
    const received: number[] = [];
    const error = await fail(
      count({ text: "boom", count: 2 }).pipe(
        Stream.runForEach((item) => Effect.sync(() => received.push(item.index))),
      ),
      overHttp2(),
    );
    expect(received).toEqual([1, 2]);
    // INTERNAL maps to HTTP 500, which core classifies.
    expect(error._tag).toBe("InternalServerError");
    expect(error.message).toBe("stream broke");
  });

  test("the deadline is sent as grpc-timeout and enforced", async () => {
    const error = await fail(
      say({ text: "hang" }).pipe(Effect.provideService(Deadline, "200 millis")),
      overHttp2(),
    );
    // DEADLINE_EXCEEDED maps to HTTP 504.
    expect(error._tag).toBe("GatewayTimeout");
    const call = seen.findLast((s) => s.path === "/test.Echo/Say")!;
    expect(call.headers["grpc-timeout"]).toBe("200m");
  });

  test("a call bound with yield* returns the stream", async () => {
    const items = await succeed(
      Effect.gen(function* () {
        const bound = yield* count;
        return yield* Stream.runCollect(bound({ text: "n", count: 2 }));
      }),
      overHttp2(),
    );
    expect(Array.from(items)).toHaveLength(2);
  });
});

describe("gRPC over the caller's HttpClient (HTTP/1.1, no trailers)", () => {
  test("decodes a reply whose status the transport can't see", async () => {
    expect(await succeed(say({ text: "hi" }), overFetch())).toEqual({
      text: "HI",
      index: 1,
      tags: [],
    });
  });

  test("reads a status the proxy put in the headers", async () => {
    const error = await fail(say({ text: "missing" }), overFetch());
    expect(error._tag).toBe("ThingNotFound");
  });
});

describe("the body of a unary reply", () => {
  const replying = (
    body: ReadableStream<Uint8Array> | null,
    headers: Record<string, string> = {},
  ) =>
    Layer.mergeAll(
      Layer.succeed(Endpoint, { url: "http://localhost" }),
      Layer.succeed(
        HttpClient.HttpClient,
        HttpClient.make((request) =>
          Effect.sync(() =>
            HttpClientResponse.fromWeb(
              request,
              new Response(body, { headers: { "content-type": "application/grpc", ...headers } }),
            ),
          ),
        ),
      ),
    );

  test("is not read past a message over the size limit", async () => {
    const chunk = frame(new Uint8Array(1024 * 1024)).subarray(0, 1024);
    let sent = 0;
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      pull: (controller) => {
        sent++;
        if (sent > 1024) controller.close();
        else controller.enqueue(chunk);
      },
      cancel: () => {
        cancelled = true;
      },
    });
    const error = await fail(
      say({ text: "x" }).pipe(Effect.provide(MaxMessageBytes.of(4096))),
      replying(body),
    );
    expect(error._tag).toBe("TestParseError");
    expect(String(error.info.cause)).toContain("4096-byte limit");
    expect(sent).toBeLessThan(5);
    expect(cancelled).toBe(true);
  });

  test("may be missing in a trailers-only reply", async () => {
    const error = await fail(say({ text: "x" }), replying(null, { "grpc-status": "5" }));
    expect(error._tag).toBe("ThingNotFound");
  });
});

describe("gRPC-Web over the caller's HttpClient", () => {
  test("sends gRPC-Web and reads the OK status from the trailer frame", async () => {
    expect(await succeed(webSay({ text: "hi" }), overWeb())).toEqual({
      text: "hi",
      index: 1,
      tags: [],
    });
    expect(webSeen.at(-1)).toMatchObject({
      "content-type": "application/grpc-web+proto",
      "x-grpc-web": "1",
    });
  });

  test("a status in the trailer frame is the operation's typed error", async () => {
    const error = await fail(webSay({ text: "late-error" }), overWeb());
    expect(error._tag).toBe("PreconditionFailed");
    expect(error.message).toBe("precondition failed");
  });

  test("a trailers-only reply is the operation's typed error", async () => {
    const error = await fail(webSay({ text: "missing" }), overWeb());
    expect(error._tag).toBe("ThingNotFound");
  });

  test("a reply with a message and no trailer frame fails", async () => {
    const error = await fail(webSay({ text: "no-status" }), overWeb());
    expect(error._tag).toBe("InternalServerError");
  });

  test("a stream collects every message, and fails on an error trailer", async () => {
    const ok = await succeed(Stream.runCollect(webCount({ text: "x", count: 3 })), overWeb());
    expect(ok.map((i) => i.index)).toEqual([1, 2, 3]);
    const error = await fail(Stream.runCollect(webCount({ text: "boom", count: 2 })), overWeb());
    expect(error._tag).toBe("PreconditionFailed");
  });
});
