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
import { jsonArray, makeSplitter } from "../src/json-array.ts";
import { restProtocol, type RestErrorInfo, type RestParseErrorInfo } from "../src/protocol-rest.ts";
import * as S from "../src/schema.ts";
import * as T from "../src/trait.ts";

class Creds extends Context.Service<Creds, { readonly host: string }>()("JsonArrayTest/Creds") {}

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

const query = API.makeStreaming(() => ({
  input: S.Struct({}).pipe(T.Http({ method: "POST", uri: "/query" })),
  output: S.Struct({ items: S.Array(Frame) }),
  errors: [],
  serviceErrors: API_ERRORS,
  protocol: Protocol,
  framing: jsonArray,
}));

/** A response whose body is `chunks`, then stays open when `open` is set. */
const respond = (
  chunks: ReadonlyArray<string>,
  options: { status?: number; open?: boolean } = {},
) =>
  Layer.mergeAll(
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.succeed(
          HttpClientResponse.fromWeb(
            request,
            new Response(
              new ReadableStream<Uint8Array>({
                start(controller) {
                  for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk));
                  if (!options.open) controller.close();
                },
              }),
              {
                status: options.status ?? 200,
                headers: { "content-type": "application/json" },
              },
            ),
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

/** The elements of `body` fed to one splitter in `chunks`, or why it is malformed. */
const split = (chunks: ReadonlyArray<string>): ReadonlyArray<string> | string => {
  const splitter = makeSplitter();
  const out: string[] = [];
  for (const chunk of chunks) {
    const result = splitter.feed(chunk);
    if ("malformed" in result) return result.malformed;
    out.push(...result);
  }
  return splitter.finish(chunks.join("").trim().length > 0) ?? out;
};

describe("JSON array framing", () => {
  const tricky = `[ {"type":"a,]}","n":1},
    {"type":"b\\"[{"}, ["x", {"y": [1, 2]}], "s\\\\", 12.5e3, true, null ]`;
  const elements = [
    `{"type":"a,]}","n":1}`,
    `{"type":"b\\"[{"}`,
    `["x", {"y": [1, 2]}]`,
    `"s\\\\"`,
    `12.5e3`,
    `true`,
    `null`,
  ];

  test("splits every element, wherever the chunks break", () => {
    for (let i = 0; i <= tricky.length; i++) {
      for (let j = i; j <= tricky.length; j += 7) {
        expect(split([tricky.slice(0, i), tricky.slice(i, j), tricky.slice(j)])).toEqual(elements);
      }
    }
    expect(elements.map((e) => JSON.parse(e))).toEqual(JSON.parse(tricky));
  });

  test("an empty body and an empty array have no elements", () => {
    expect(split([])).toEqual([]);
    expect(split(["  "])).toEqual([]);
    expect(split(["[", " ]\n"])).toEqual([]);
  });

  test("a body that is not one array is malformed", () => {
    expect(split(['{"type":"a"}'])).toMatch(/starts with/);
    expect(split(['[{"type":"a"}'])).toMatch(/never closes/);
    expect(split(['[{"type":"a"}] x'])).toMatch(/after the closing/);
    expect(split(["[1,,2]"])).toMatch(/empty element/);
    expect(split(["[1,]"])).toMatch(/empty element/);
    expect(split(['[{"a":1} {"b":2}]'])).toMatch(/no ,/);
  });

  test("the call is the stream: one decoded frame per element", async () => {
    const result = await run(
      Stream.runCollect(query({})),
      respond(['[{"type":"a","n":1},', '{"ty', 'pe":"b"}]']),
    );
    expect(result.success).toEqual([{ type: "a", n: 1 }, { type: "b" }]);
  });

  test("emits an element before the array closes", async () => {
    // The body never ends: only an element emitted as it closes can arrive.
    const result = await run(
      Stream.runCollect(Stream.take(query({}), 1)),
      respond(['[{"type":"a"},', '{"type":'], { open: true }),
    );
    expect(result.success).toEqual([{ type: "a" }]);
  });

  test("a body cut off mid-array fails with the parse error", async () => {
    const result = await run(Stream.runCollect(query({})), respond(['[{"type":"a"},{"ty']));
    expect(result.failure._tag).toBe("TestParseError");
  });

  test("an element that is not JSON fails with the parse error", async () => {
    const result = await run(Stream.runCollect(query({})), respond(["[nope]"]));
    expect(result.failure._tag).toBe("TestParseError");
  });

  test("a failed status fails before any element, as a plain call does", async () => {
    const result = await run(
      Stream.runCollect(query({})),
      respond(['{"message":"nope"}'], { status: 404 }),
    );
    expect(result.failure._tag).toBe("NotFound");
  });
});
