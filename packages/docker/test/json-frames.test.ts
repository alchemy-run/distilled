import { Buffer } from "node:buffer";
import * as API from "@distilled.cloud/core/api";
import { DEFAULT_MAX_MESSAGE_BYTES } from "@distilled.cloud/core/max-message-bytes";
import type { StreamFraming } from "@distilled.cloud/core/protocol-rest";
import { lenient, strict } from "@distilled.cloud/core/response-validation";
import * as S from "@distilled.cloud/core/schema-lite-typed";
import * as T from "@distilled.cloud/core/trait";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import { fromApiKey } from "../src/credentials.ts";
import { DockerParseError, DockerProgressError, DockerServiceErrors } from "../src/errors.ts";
import { eventsFrames, progressFrames, statsFrames } from "../src/json-frames.ts";
import { DockerProtocol } from "../src/protocol.ts";

// Exercise the shared protocol and framing, not a generated operation.
const records = (framing: StreamFraming) =>
  API.makeStreaming(() => ({
    input: S.Struct({}).pipe(T.Http({ method: "GET", uri: "/records" })),
    output: S.Struct({
      items: S.Array(
        S.Struct({
          status: S.optional(S.String),
          aux: S.optional(S.Unknown),
          id: S.optional(S.String),
          error: S.optional(S.String),
          errorDetail: S.optional(S.Unknown),
          signed: S.optional(S.BigInt.pipe(T.BigInt("signed"))),
          unsigned: S.optional(S.BigInt.pipe(T.BigInt("unsigned"))),
          list: S.optional(S.Array(S.BigInt.pipe(T.BigInt("unsigned")))),
          map: S.optional(S.Record(S.String, S.BigInt.pipe(T.BigInt("unsigned")))),
          plain: S.optional(S.Number),
        }),
      ),
    }),
    errors: [],
    serviceErrors: DockerServiceErrors,
    protocol: DockerProtocol,
    framing,
  }));

const progress = records(progressFrames);

const respond = (body: BodyInit | null, status = 200) =>
  Layer.mergeAll(
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.sync(() => HttpClientResponse.fromWeb(request, new Response(body, { status }))),
      ),
    ),
    fromApiKey({ apiBaseUrl: "https://docker.test" }),
    strict,
  );

// Inspect the original line and exercise framing directly, including transport
// errors and a producer that reuses its buffer between pulls.
const framed = <E>(body: Stream.Stream<Uint8Array, E>) =>
  eventsFrames.stream<E | DockerParseError, never>(
    Effect.succeed({
      body,
      item: (json, text) => Effect.succeed({ json, text }),
      invalid: (body) => new DockerParseError({ body, cause: "Invalid JSON frame" }),
      error: (_json, body) => new DockerParseError({ body, cause: "Unexpected frame error" }),
    }),
  );

describe("Docker progress framing", () => {
  test("decodes records independently, including empty records and open aux values", async () => {
    const items = await Effect.runPromise(
      progress({}).pipe(
        Stream.runCollect,
        Effect.provide(respond('{"status":"Pulling"}\n\n{}\n{"aux":{"ID":"fixture"}}\n')),
      ),
    );
    expect(items).toEqual([{ status: "Pulling" }, {}, { aux: { ID: "fixture" } }]);
  });

  test.each([
    {
      frame: '{"errorDetail":{"code":429,"message":"sensitive detail"}}',
      code: 429,
      detail: "sensitive detail",
    },
    {
      frame: '{"errorDetail":{"code":1,"message":"sensitive detail"}}',
      code: 1,
      detail: "sensitive detail",
    },
    { frame: '{"error":"sensitive detail"}', code: undefined, detail: "sensitive detail" },
    { frame: '{"errorDetail":{}}', code: undefined, detail: undefined },
  ])(
    "fails on a terminal progress error without discarding preceding records",
    async ({ frame, code, detail }) => {
      const seen: unknown[] = [];
      const failure = await Effect.runPromise(
        progress({}).pipe(
          Stream.runForEach((event) =>
            Effect.sync(() => {
              seen.push(event);
            }),
          ),
          Effect.provide(respond(`{"status":"Pulling"}\n${frame}\n{"status":"ignored"}\n`)),
          Effect.flip,
        ),
      );
      expect(seen).toEqual([{ status: "Pulling" }]);
      expect(failure).toBeInstanceOf(DockerProgressError);
      expect(failure).toMatchObject({
        _tag: "DockerProgressError",
        status: 200,
        message: "Docker progress stream failed",
      });
      if (failure instanceof DockerProgressError) {
        expect(failure.code).toBe(code);
        expect(failure.detail === undefined ? undefined : Redacted.value(failure.detail)).toBe(
          detail,
        );
        expect(JSON.stringify(failure)).not.toContain("sensitive detail");
      }
    },
  );

  test.each(['{"status":"sensitive detail"', '{"status":{"sensitive":"detail"}}'])(
    "withholds malformed or schema-invalid records",
    async (frame) => {
      const failure = await Effect.runPromise(
        progress({}).pipe(Stream.runDrain, Effect.provide(respond(frame)), Effect.flip),
      );
      expect(failure).toMatchObject({ _tag: "DockerParseError", body: "[REDACTED]" });
      expect(JSON.stringify(failure)).not.toContain("sensitive detail");
    },
  );

  test("keeps the actual HTTP failure distinct from a progress code", async () => {
    const failure = await Effect.runPromise(
      progress({}).pipe(
        Stream.runDrain,
        Effect.provide(respond('{"message":"Too many requests"}', 429)),
        Effect.flip,
      ),
    );
    expect(failure._tag).toBe("TooManyRequests");
  });

  test("treats a bodyless 204 as empty without hiding a missing 200 body", async () => {
    const items = await Effect.runPromise(
      progress({}).pipe(Stream.runCollect, Effect.provide(respond(null, 204))),
    );
    expect(items).toEqual([]);
    const failure = await Effect.runPromise(
      progress({}).pipe(Stream.runDrain, Effect.provide(respond(null)), Effect.flip),
    );
    expect(failure).toMatchObject({
      _tag: "HttpClientError",
      reason: { _tag: "EmptyBodyError" },
    });
  });
});

describe("plain Docker JSON framing", () => {
  test.each([eventsFrames, statsFrames])(
    "accepts split UTF-8, CRLF and a last record without LF without interpreting progress fields",
    async (framing) => {
      const bytes = new TextEncoder().encode(
        '{"id":"café"}\r\n{"error":"data","errorDetail":{"code":429}}',
      );
      const split = bytes.indexOf(0xc3) + 1;
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(bytes.subarray(0, split));
          controller.enqueue(bytes.subarray(split));
          controller.close();
        },
      });
      const items = await Effect.runPromise(
        records(framing)({}).pipe(Stream.runCollect, Effect.provide(respond(body))),
      );
      expect(items).toEqual([{ id: "café" }, { error: "data", errorDetail: { code: 429 } }]);
    },
  );

  test("preserves the generated item's strict and lenient response policies", async () => {
    const plain = records(statsFrames);
    const body = '{"id":3}';
    const failure = await Effect.runPromise(
      plain({}).pipe(Stream.runDrain, Effect.provide(respond(body)), Effect.flip),
    );
    expect(failure).toMatchObject({ _tag: "DockerParseError", body: "[REDACTED]" });
    const items = await Effect.runPromise(
      plain({}).pipe(Stream.runCollect, Effect.provide(lenient), Effect.provide(respond(body))),
    );
    expect(items).toEqual([{ id: 3 }]);
  });

  test("rejects non-object JSON, malformed lines and JSON-seq with a redacted error after the prefix", async () => {
    for (const tail of ["null", "[]", '"private"', '{"id":"private"', '\x1e{"id":"private"}']) {
      const seen: unknown[] = [];
      const failure = await Effect.runPromise(
        records(eventsFrames)({}).pipe(
          Stream.runForEach((event) => Effect.sync(() => seen.push(event))),
          Effect.provide(lenient),
          Effect.provide(respond('{"id":"first"}\n' + tail)),
          Effect.flip,
        ),
      );
      expect(seen).toEqual([{ id: "first" }]);
      expect(failure).toMatchObject({ _tag: "DockerParseError", body: "[REDACTED]" });
      expect(JSON.stringify(failure)).not.toContain("private");
    }
  });

  test.each([eventsFrames, statsFrames, progressFrames])(
    "preserves original integer tokens for marked members in strict and lenient mode",
    async (framing) => {
      const body =
        '{"signed":-9223372036854775808,"unsigned":18446744073709551615,' +
        '"list":[0,9007199254740993],"map":{"value":18446744073709551615},"plain":18446744073709551615}\n' +
        '{"signed":9223372036854775807,"unsigned":42,"plain":17}';
      for (const validation of [strict, lenient]) {
        const items = await Effect.runPromise(
          records(framing)({}).pipe(
            Stream.runCollect,
            Effect.provide(validation),
            Effect.provide(respond(body)),
          ),
        );
        expect(items).toEqual([
          {
            signed: -9223372036854775808n,
            unsigned: 18446744073709551615n,
            list: [0n, 9007199254740993n],
            map: { value: 18446744073709551615n },
            plain: Number(18446744073709551615n),
          },
          { signed: 9223372036854775807n, unsigned: 42n, plain: 17 },
        ]);
      }
    },
  );

  test.each(["Uint8Array", "Buffer"])(
    "preserves raw text, initial BOM, CRLF and partial lines across reused %s buffers",
    async (kind) => {
      const encoder = new TextEncoder();
      const pieces = [
        ...[0xef, 0xbb, 0xbf].map((byte) => Uint8Array.of(byte)),
        encoder.encode(' {"id":"ca'),
        Uint8Array.of(0x66, 0xc3),
        Uint8Array.of(0xa9, 0x22, 0x7d, 0x0d),
        encoder.encode('\n \t\r{"id":"second"}\r{"id":"last"}'),
      ];
      const buffer = kind === "Buffer" ? Buffer.alloc(64) : new Uint8Array(64);
      const source = Stream.unfold(0, (index) =>
        Effect.sync(() => {
          const piece = pieces[index];
          if (piece === undefined) return undefined;
          buffer.set(piece);
          return [buffer.subarray(0, piece.length), index + 1] as const;
        }),
      );
      const items = await Effect.runPromise(framed(source).pipe(Stream.runCollect));
      expect(items).toEqual([
        { json: { id: "café" }, text: ' {"id":"café"}' },
        { json: { id: "second" }, text: '{"id":"second"}' },
        { json: { id: "last" }, text: '{"id":"last"}' },
      ]);
    },
  );

  test("rejects malformed UTF-8 and oversized lines after the valid prefix without pulling again", async () => {
    const prefix = new TextEncoder().encode('{"id":"first"}\n');
    for (const tail of [
      Uint8Array.of(0x22, 0xff, 0x22, 0x0a),
      new Uint8Array(DEFAULT_MAX_MESSAGE_BYTES + 1).fill(0x20),
    ]) {
      const batch = new Uint8Array(prefix.length + tail.length);
      batch.set(prefix);
      batch.set(tail, prefix.length);
      let pulls = 0;
      const source = Stream.unfold(0, (index) =>
        Effect.sync(() => {
          pulls++;
          return index === 0 ? ([batch, 1] as const) : undefined;
        }),
      );
      const seen: unknown[] = [];
      const failure = await Effect.runPromise(
        framed(source).pipe(
          Stream.runForEach((line) => Effect.sync(() => seen.push(line))),
          Effect.flip,
        ),
      );
      expect(seen).toEqual([{ json: { id: "first" }, text: '{"id":"first"}' }]);
      expect(failure).toMatchObject({ _tag: "DockerParseError", body: "[REDACTED]" });
      expect(pulls).toBe(1);
    }
  });

  test("flushes only normal EOF, not upstream failure, and releases a bounded consumer", async () => {
    const first = new TextEncoder().encode('{"id":"first"}\n{"id":"not-completed"}');
    const failure = { _tag: "TransportFailure" };
    const seen: unknown[] = [];
    const failed = await Effect.runPromise(
      framed(Stream.make(first).pipe(Stream.concat(Stream.fail(failure)))).pipe(
        Stream.runForEach((line) => Effect.sync(() => seen.push(line))),
        Effect.flip,
      ),
    );
    expect(seen).toEqual([{ json: { id: "first" }, text: '{"id":"first"}' }]);
    expect(failed).toBe(failure);

    let pulls = 0;
    let finalized = 0;
    const endless = Stream.fromEffectRepeat(
      Effect.sync(() => {
        pulls++;
        return first;
      }),
    ).pipe(
      Stream.ensuring(
        Effect.sync(() => {
          finalized++;
        }),
      ),
    );
    const items = await Effect.runPromise(framed(endless).pipe(Stream.take(1), Stream.runCollect));
    expect(items).toEqual([{ json: { id: "first" }, text: '{"id":"first"}' }]);
    expect(pulls).toBe(1);
    expect(finalized).toBe(1);
  });
});
