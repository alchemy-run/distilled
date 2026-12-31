import { Buffer } from "node:buffer";
import * as API from "@distilled.cloud/core/api";
import { DEFAULT_MAX_MESSAGE_BYTES } from "@distilled.cloud/core/max-message-bytes";
import type { StreamFraming } from "@distilled.cloud/core/protocol-rest";
import { lenient, strict } from "@distilled.cloud/core/response-validation";
import * as S from "@distilled.cloud/core/schema";
import * as T from "@distilled.cloud/core/trait";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import { fromApiKey } from "../src/credentials.ts";
import { DockerProgressError, DockerServiceErrors } from "../src/errors.ts";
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

  test("treats only a bodyless 204 as empty", async () => {
    const items = await Effect.runPromise(
      progress({}).pipe(Stream.runCollect, Effect.provide(respond(null, 204))),
    );
    expect(items).toEqual([]);
    for (const status of [200, 205]) {
      const failure = await Effect.runPromise(
        progress({}).pipe(Stream.runDrain, Effect.provide(respond(null, status)), Effect.flip),
      );
      expect(failure).toMatchObject({
        _tag: "HttpClientError",
        reason: { _tag: "EmptyBodyError", response: { status } },
      });
    }
  });
});

describe("plain Docker JSON framing", () => {
  test.each([eventsFrames, statsFrames])(
    "accepts split UTF-8, CRLF and a last record without LF without interpreting progress fields",
    async (framing) => {
      const bytes = new TextEncoder().encode(
        '\uFEFF{"id":"café"}\r\n \t\r\n{"error":"data","errorDetail":{"code":429}}',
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

  test.each(["Uint8Array", "Buffer"])(
    "retains partial records across reused %s chunks",
    async (kind) => {
      const encoder = new TextEncoder();
      const first = encoder.encode('{"id":"123');
      const second = encoder.encode('456"}\r\n{"id":"last"}');
      const offset = first.length - 3;
      const buffer = kind === "Buffer" ? Buffer.alloc(64) : new Uint8Array(64);
      let pulls = 0;
      const body = new ReadableStream<Uint8Array>(
        {
          pull(controller) {
            if (pulls++ === 0) {
              buffer.set(first);
              controller.enqueue(buffer.subarray(0, first.length));
            } else if (pulls === 2) {
              buffer.set(second, offset);
              controller.enqueue(buffer.subarray(offset, offset + second.length));
            } else {
              controller.close();
            }
          },
        },
        { highWaterMark: 0 },
      );
      const items = await Effect.runPromise(
        records(eventsFrames)({}).pipe(Stream.runCollect, Effect.provide(respond(body))),
      );
      expect(items).toEqual([{ id: "123456" }, { id: "last" }]);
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

  test("malformed UTF-8 is fatal after the valid prefix", async () => {
    const encoder = new TextEncoder();
    const bytes = new Uint8Array([
      ...encoder.encode('{"id":"first"}\n{"id":"private'),
      0xc3,
      0x28,
      ...encoder.encode('"}\n'),
    ]);
    const seen: unknown[] = [];
    const failure = await Effect.runPromise(
      records(eventsFrames)({}).pipe(
        Stream.runForEach((event) => Effect.sync(() => seen.push(event))),
        Effect.provide(respond(bytes)),
        Effect.flip,
      ),
    );
    expect(seen).toEqual([{ id: "first" }]);
    expect(failure).toMatchObject({ _tag: "DockerParseError", body: "[REDACTED]" });
    expect(JSON.stringify(failure)).not.toContain("private");
  });

  test("accepts the exact byte limit and rejects a too-large line without pulling again", async () => {
    const encoder = new TextEncoder();
    const prefix = encoder.encode('{"id":"');
    const suffix = encoder.encode('"}');
    const line = new Uint8Array(DEFAULT_MAX_MESSAGE_BYTES).fill(0x78);
    line.set(prefix);
    line.set(suffix, line.length - suffix.length);
    const plain = records(eventsFrames);
    const items = await Effect.runPromise(
      plain({}).pipe(Stream.runCollect, Effect.provide(respond(line))),
    );
    expect(items).toHaveLength(1);
    expect(items[0]?.id?.length).toBe(line.length - prefix.length - suffix.length);

    let pulls = 0;
    let canceled = 0;
    const body = new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          pulls++;
          if (pulls === 1) controller.enqueue(encoder.encode('{"id":"first"}\n'));
          else if (pulls === 2) controller.enqueue(line);
          else if (pulls === 3) controller.enqueue(Uint8Array.of(0x78));
          else controller.error(new Error("read beyond the refused line"));
        },
        cancel() {
          canceled++;
        },
      },
      { highWaterMark: 0 },
    );
    const seen: unknown[] = [];
    const failure = await Effect.runPromise(
      plain({}).pipe(
        Stream.runForEach((event) => Effect.sync(() => seen.push(event))),
        Effect.provide(respond(body)),
        Effect.flip,
      ),
    );
    expect(seen).toEqual([{ id: "first" }]);
    expect(failure).toMatchObject({ _tag: "DockerParseError", body: "[REDACTED]" });
    expect(pulls).toBe(3);
    expect(canceled).toBe(1);
  });

  test("an upstream failure is not clean EOF, and its partial line is not emitted", async () => {
    const upstream = new Error("source failed");
    const body = Stream.concat(
      Stream.make(new TextEncoder().encode('{"id":"first"}\n{"id":"partial"}')),
      Stream.fail(upstream),
    );
    const seen: unknown[] = [];
    const failure = await Effect.runPromise(
      eventsFrames
        .stream(
          Effect.succeed({
            body,
            item: (json) => Effect.succeed(json),
            invalid: () => new Error("invalid JSON"),
            error: () => new Error("progress"),
          }),
        )
        .pipe(
          Stream.runForEach((event) => Effect.sync(() => seen.push(event))),
          Effect.flip,
        ),
    );
    expect(seen).toEqual([{ id: "first" }]);
    expect(failure).toBe(upstream);
  });

  test("early consumption closes the response without reading the next chunk", async () => {
    let pulls = 0;
    let canceled = 0;
    const body = new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          pulls++;
          controller.enqueue(new TextEncoder().encode('{"id":"first"}\n'));
        },
        cancel() {
          canceled++;
        },
      },
      { highWaterMark: 0 },
    );
    const items = await Effect.runPromise(
      records(eventsFrames)({}).pipe(
        Stream.take(1),
        Stream.runCollect,
        Effect.provide(respond(body)),
      ),
    );
    expect(items).toEqual([{ id: "first" }]);
    expect(pulls).toBe(1);
    expect(canceled).toBe(1);
  });
});
