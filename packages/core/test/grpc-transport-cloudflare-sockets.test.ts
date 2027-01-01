import * as http from "node:http";
import type { AddressInfo } from "node:net";
import * as net from "node:net";
import { Readable, Writable } from "node:stream";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Tracer from "effect/Tracer";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import * as API from "../src/api.ts";
import { API_ERRORS } from "../src/errors.ts";
import * as CloudflareSockets from "../src/grpc-transport-cloudflare-sockets.ts";
import { trailersOf } from "../src/grpc-transport.ts";
import {
  decodeMessageOrThrow,
  encodeMessageOrThrow,
  frame,
  unframeOrThrow,
  type ProtoDescriptors,
} from "../src/protobuf.ts";
import { grpcProtocol } from "../src/protocol-grpc.ts";
import * as S from "../src/schema.ts";
import * as T from "../src/trait.ts";

/** The reads of the next socket; without them, it reaches a real server over TCP. */
const scripted = vi.hoisted(() => ({
  reads: undefined as Uint8Array[] | undefined,
  closes: 0,
}));

// workerd's `cloudflare:sockets`, over a plain TCP socket.
vi.mock("cloudflare:sockets", () => ({
  connect: (address: { hostname: string; port: number }) => {
    const reads = scripted.reads;
    if (reads !== undefined) {
      scripted.reads = undefined;
      return {
        readable: new ReadableStream<Uint8Array>(
          {
            pull: (controller) => {
              const next = reads.shift();
              if (next === undefined) return new Promise<void>(() => undefined);
              controller.enqueue(next);
            },
          },
          { highWaterMark: 0 },
        ),
        writable: new WritableStream<Uint8Array>(),
        close: async () => void scripted.closes++,
      };
    }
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
    "test.Req": [[1, "count", "int32"]],
    "test.Reply": [[1, "index", "int32"]],
  },
  enums: {},
  methods: {
    "/test.Svc/Count": ["test.Req", "test.Reply", 1],
    "/test.Svc/Get": ["test.Req", "test.Reply"],
  },
};

/** Chunked replies with the status in trailers, each frame split across writes. */
const server = http.createServer((req, res) => {
  if (req.url === "/names") {
    // Names every object has, each sent more than once.
    res.writeHead(200, [
      ["constructor", "a"],
      ["x-a", "1"],
      ["constructor", "b"],
      ["valueof", "c"],
      ["x-a", "2"],
      ["trailer", "constructor, __proto__"],
    ]);
    res.write("body");
    res.addTrailers([
      ["constructor", "a"],
      ["__proto__", "b"],
      ["constructor", "c"],
      ["__proto__", "d"],
    ] as unknown as http.OutgoingHttpHeaders);
    res.end();
    return;
  }
  const chunks: Buffer[] = [];
  req.on("data", (chunk: Buffer) => chunks.push(chunk));
  req.on("end", async () => {
    const [payload] = unframeOrThrow(new Uint8Array(Buffer.concat(chunks)));
    const { count } = decodeMessageOrThrow(descriptors, "test.Req", payload!) as { count: number };
    res.writeHead(200, {
      "content-type": "application/grpc",
      trailer: "grpc-status, grpc-message",
    });
    for (let i = 1; i <= Math.max(count, 1); i++) {
      const bytes = frame(encodeMessageOrThrow(descriptors, "test.Reply", { index: i }));
      res.write(bytes.subarray(0, 3));
      await new Promise((resolve) => setTimeout(resolve, 5));
      res.write(bytes.subarray(3));
    }
    res.addTrailers(
      count === 7 ? { "grpc-status": "5", "grpc-message": "gone" } : { "grpc-status": "0" },
    );
    res.end();
  });
});

let url = "";
beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise((resolve) => server.close(resolve)));

class Endpoint extends Context.Service<Endpoint, { readonly url: string }>()(
  "SocketsTest/Endpoint",
) {}

class Gone extends T.applyErrorMatchers(
  Schema.TaggedError<Gone>()("Gone", { message: Schema.String }),
  [{ code: 5 }],
) {}

const Protocol = grpcProtocol({
  descriptors,
  credentials: Effect.gen(function* () {
    return yield* Endpoint;
  }),
  baseUrl: (endpoint) => endpoint.url,
  headers: () => ({}),
  unknownError: (info) => new Error(JSON.stringify(info)),
  parseError: (info) => new Error(String(info.cause)),
});

const Reply = S.Struct({ index: S.Number });

const get: API.OperationMethod<{ count: number }, { index: number }, any, Endpoint> = API.make(
  () => ({
    input: S.Struct({ count: S.Number }).pipe(T.Http({ method: "POST", uri: "/test.Svc/Get" })),
    output: Reply,
    errors: [Gone] as const,
    serviceErrors: API_ERRORS,
    protocol: Protocol,
  }),
) as any;

const count: API.StreamingOperationMethod<
  { count: number },
  { readonly items: ReadonlyArray<{ index: number }> },
  any,
  Endpoint
> = API.makeStreaming(() => ({
  input: S.Struct({ count: S.Number }).pipe(T.Http({ method: "POST", uri: "/test.Svc/Count" })),
  output: S.Struct({ items: S.Array(Reply) }),
  errors: [Gone] as const,
  serviceErrors: API_ERRORS,
  protocol: Protocol,
})) as any;

const layer = () =>
  Layer.mergeAll(Layer.succeed(Endpoint, { url }), CloudflareSockets.layer, FetchHttpClient.layer);

const run = <A, E>(effect: Effect.Effect<A, E, any>) =>
  Effect.runPromise(
    Effect.result(Effect.provide(effect, layer())) as Effect.Effect<any, never, never>,
  );

describe("gRPC over cloudflare:sockets", () => {
  test("a name sent more than once is one header, whatever the name", async () => {
    const response = await Effect.runPromise(
      CloudflareSockets.client
        .execute(HttpClientRequest.get(`${url}/names`))
        .pipe(Effect.provideService(Tracer.DisablePropagation, true)),
    );
    expect(response.headers).toMatchObject({ "x-a": "1, 2", valueof: "c" });
    expect(Object.entries(response.headers).filter(([name]) => name === "constructor")).toEqual([
      ["constructor", "a, b"],
    ]);
    expect(await Effect.runPromise(response.text)).toBe("body");
    expect(Object.entries(await Effect.runPromise(trailersOf(response)))).toEqual([
      ["constructor", "a, c"],
      ["__proto__", "b, d"],
    ]);
  });

  test("reads a chunked reply and its trailers", async () => {
    const result = await run(get({ count: 1 }));
    expect(result._tag).toBe("Success");
    expect(result.success).toEqual({ index: 1 });
  });

  test("a status in the chunked trailers is the operation's typed error", async () => {
    const result = await run(get({ count: 7 }));
    expect(result._tag).toBe("Failure");
    expect(result.failure._tag).toBe("Gone");
    expect(result.failure.message).toBe("gone");
  });

  test("streams messages split across chunks", async () => {
    const result = await run(Stream.runCollect(count({ count: 4 })));
    expect(result._tag).toBe("Success");
    expect(Array.from(result.success as Iterable<{ index: number }>).map((r) => r.index)).toEqual([
      1, 2, 3, 4,
    ]);
  });

  describe("a server that never ends what it sends", () => {
    const LIMIT = 65_536;
    const chunkedHead = "HTTP/1.1 200 OK\r\ntransfer-encoding: chunked\r\n\r\n";

    /** The body and trailers of a reply that arrives in `reads` and then hangs. */
    const read = async (...reads: ReadonlyArray<string>) => {
      scripted.reads = reads.map((part) => new TextEncoder().encode(part));
      scripted.closes = 0;
      const result = await Effect.runPromise(
        CloudflareSockets.client.execute(HttpClientRequest.get("http://grpc.test/")).pipe(
          Effect.flatMap((response) => Effect.all([response.text, trailersOf(response)])),
          Effect.provideService(Tracer.DisablePropagation, true),
          Effect.result,
        ),
      );
      expect(scripted.closes).toBe(1);
      if (Result.isSuccess(result)) return result.success;
      const { _tag, cause } = result.failure.reason as { _tag: string; cause?: unknown };
      return [_tag, (cause as Error).message];
    };

    // Each part with its terminator, split after every octet of it.
    test.each([
      ["response head", "HTTP/1.1 200 OK\r\ncontent-length: 1\r\nx-a: ", "", "\r\n\r\n", "b"],
      ["chunk-size line", "1;", chunkedHead, "\r\n", "b\r\n0\r\n\r\n"],
      ["trailer section", "x-a: ", `${chunkedHead}1\r\nb\r\n0\r\n`, "\r\n\r\n", ""],
    ])(
      "a %s of 65 536 octets is read, and one more is refused",
      async (what, start, before, terminator, after) => {
        const longest = start + "v".repeat(LIMIT - start.length);
        for (let at = 0; at <= terminator.length; at++) {
          const [body] = await read(
            before + longest + terminator.slice(0, at),
            terminator.slice(at) + after,
          );
          expect(body).toBe("b");
        }
        const refusal = [
          what === "response head" ? "TransportError" : "DecodeError",
          `the ${what} exceeds ${LIMIT} octets`,
        ];
        expect(await read(`${before}${longest}v${terminator}${after}`)).toEqual(refusal);
        expect(await read(before + longest, "v".repeat(terminator.length))).toEqual(refusal);
      },
    );
  });
});
