import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import * as API from "../src/api.ts";
import { API_ERRORS } from "../src/errors.ts";
import { restProtocol, type RestErrorInfo, type RestParseErrorInfo } from "../src/protocol-rest.ts";
import * as S from "../src/schema.ts";
import * as Sse from "../src/sse.ts";
import * as T from "../src/trait.ts";

class Creds extends Context.Service<Creds, { readonly host: string }>()("SseTest/Creds") {}

class TestUnknownError extends Schema.TaggedError<TestUnknownError>()("TestUnknownError", {
  info: Schema.Unknown,
}) {}

class TestParseError extends Schema.TaggedError<TestParseError>()("TestParseError", {
  info: Schema.Unknown,
}) {}

const Protocol = restProtocol({
  credentials: Effect.gen(function* () {
    return yield* Creds;
  }),
  baseUrl: (creds: { readonly host: string }) => `https://${creds.host}`,
  headers: () => ({}),
  unknownError: (info: RestErrorInfo) => new TestUnknownError({ info }),
  parseError: (info: RestParseErrorInfo) => new TestParseError({ info }),
});

const Frame = S.Struct({ type: S.String, n: S.optional(S.Number) });

const events = (framing: unknown, frame: S.Top = Frame) =>
  API.makeStreaming(() => ({
    input: S.Struct({}).pipe(T.Http({ method: "GET", uri: "/events" })),
    output: S.Struct({ items: S.Array(frame) }),
    errors: [],
    serviceErrors: API_ERRORS,
    protocol: Protocol,
    framing,
  }));

const respond = (body: string, status = 200, contentType = "text/event-stream") =>
  Layer.mergeAll(
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.succeed(
          HttpClientResponse.fromWeb(
            request,
            new Response(body, { status, headers: { "content-type": contentType } }),
          ),
        ),
      ),
    ),
    Layer.succeed(Creds, { host: "api.test" }),
  );

const run = <A, E>(effect: Effect.Effect<A, E, any>, layer: Layer.Layer<any>) =>
  Effect.runPromise(
    Effect.result(effect.pipe(Effect.provide(layer))) as Effect.Effect<any, never, never>,
  );

const body = (...lines: string[]) => lines.join("\n") + "\n";

describe("SSE framing", () => {
  test("the call is the stream: one decoded frame per event", async () => {
    const result = await run(
      Stream.runCollect(events(Sse.sse)({})),
      respond(
        body(
          "retry: 3000",
          ": keep-alive",
          "",
          'data: {"type":"a","n":1}',
          "",
          "event: delta",
          'data: {"type":"b",',
          'data: "n":2}',
          "",
        ),
      ),
    );
    expect(result.success).toEqual([
      { type: "a", n: 1 },
      { type: "b", n: 2 },
    ]);
  });

  test("`yield* operation` returns a call that is the stream", async () => {
    const op = events(Sse.sse);
    const result = await run(
      Effect.gen(function* () {
        const call = yield* op;
        return yield* Stream.runCollect(call({}));
      }),
      respond(body('data: {"type":"a"}', "")),
    );
    expect(result.success).toEqual([{ type: "a" }]);
  });

  test("ignore drops events and done ends the stream", async () => {
    const result = await run(
      Stream.runCollect(events(Sse.make({ ignore: ["ping"], done: "[DONE]" }))({})),
      respond(
        body(
          "event: ping",
          "data: {}",
          "",
          'data: {"type":"a"}',
          "",
          "data: [DONE]",
          "",
          'data: {"type":"after"}',
          "",
        ),
      ),
    );
    expect(result.success).toEqual([{ type: "a" }]);
  });

  test("envelope frames the whole event, and last ends the stream after it", async () => {
    const Event = S.Struct({ event: S.String, id: S.optional(S.String), data: Frame });
    const result = await run(
      Stream.runCollect(events(Sse.make({ envelope: true, last: ["completed"] }), Event)({})),
      respond(
        body(
          ":keepalive",
          "",
          "event: delta",
          "id: 7",
          'data: {"type":"a"}',
          "",
          "event: completed",
          'data: {"type":"b"}',
          "",
          "event: delta",
          'data: {"type":"after"}',
          "",
        ),
      ),
    );
    expect(result.success).toEqual([
      { event: "delta", id: "7", data: { type: "a" } },
      // An event without an `id:` line keeps the last event ID (WHATWG SSE).
      { event: "completed", id: "7", data: { type: "b" } },
    ]);
  });

  test("an error event fails the stream with the unknown error", async () => {
    const result = await run(
      Stream.runCollect(events(Sse.make({ error: ["failure"] }))({})),
      respond(
        body(
          'data: {"type":"a"}',
          "",
          "event: failure",
          'data: {"code":"overloaded","message":"try later"}',
          "",
        ),
      ),
    );
    expect(result.failure._tag).toBe("TestUnknownError");
    expect(result.failure.info).toMatchObject({
      status: 200,
      code: "overloaded",
      message: "try later",
    });
  });

  test("a plain call that collects an error event fails as the stream does", async () => {
    const op = API.makeStreamable(() => ({
      input: S.Struct({ stream: S.optional(S.Boolean) }).pipe(
        T.Http({ method: "POST", uri: "/run" }),
      ),
      output: S.Struct({ items: S.Array(Frame) }),
      errors: [],
      serviceErrors: API_ERRORS,
      protocol: Protocol,
      framing: Sse.make({ error: ["error"] }),
      items: Frame,
      streamInput: { stream: true },
    })) as unknown as ((input: unknown) => Effect.Effect<unknown, any, any>) & {
      readonly stream: (input: unknown) => Stream.Stream<unknown, any, any>;
    };
    const failing = body(
      'data: {"type":"a"}',
      "",
      "event: error",
      'data: "Error: boom"',
      "",
      'data: {"type":"after"}',
      "",
    );
    const plain = await run(op({ stream: true }), respond(failing));
    const streamed = await run(Stream.runCollect(op.stream({})), respond(failing));
    expect(plain.failure._tag).toBe("TestUnknownError");
    expect(plain.failure.info).toEqual(streamed.failure.info);
    expect(plain.failure.info).toMatchObject({
      status: 200,
      message: 'the stream failed: "Error: boom"',
      body: "Error: boom",
    });

    const ok = await run(
      op({ stream: true }),
      respond(body('data: {"type":"a"}', "", 'data: {"type":"b","n":2}', "")),
    );
    expect(ok.success).toEqual({ items: [{ type: "a" }, { type: "b", n: 2 }] });
  });

  test("data that is not JSON fails with the parse error", async () => {
    const result = await run(
      Stream.runCollect(events(Sse.sse)({})),
      respond(body("data: not json", "")),
    );
    expect(result.failure._tag).toBe("TestParseError");
  });

  test("a failed status fails before any event, as a plain call does", async () => {
    const result = await run(
      Stream.runCollect(events(Sse.sse)({})),
      respond('{"message":"nope"}', 404, "application/json"),
    );
    expect(result.failure._tag).toBe("NotFound");
  });
});
