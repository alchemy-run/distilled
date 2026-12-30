import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import * as API from "../src/api.ts";
import { ndjson } from "../src/ndjson.ts";
import { encodeMessageOrThrow, frame, type ProtoDescriptors } from "../src/protobuf.ts";
import { grpcProtocol } from "../src/protocol-grpc.ts";
import { restProtocol, type RestErrorInfo, type RestParseErrorInfo } from "../src/protocol-rest.ts";
import * as ResponseValidation from "../src/response-validation.ts";
import * as S from "../src/schema-lite-typed.ts";
import * as T from "../src/trait.ts";

class ParseError extends Schema.TaggedError<ParseError>()("ParseError", {
  body: Schema.Unknown,
  cause: Schema.Unknown,
}) {}
class UnknownError extends Schema.TaggedError<UnknownError>()("UnknownError", {
  info: Schema.Unknown,
}) {}
const options = {
  credentials: Effect.void,
  baseUrl: () => "https://api.test",
  headers: () => ({}),
  parseError: ({ body, cause }: RestParseErrorInfo) => new ParseError({ body, cause }),
  unknownError: (info: RestErrorInfo) => new UnknownError({ info }),
};
const protocol = restProtocol(options);

const Signed = S.BigInt.pipe(T.BigInt("signed"));
const Unsigned = S.BigInt.pipe(T.BigInt("unsigned"));
const Item = S.Struct({
  id: Signed,
  size: S.optional(S.NullOr(Unsigned)).pipe(T.Body("size_bytes")),
  plain: S.optional(S.Number),
  extra: S.optional(S.Unknown),
  list: S.optional(S.Array(Signed)),
  map: S.optional(S.Record(S.String, Unsigned)),
});
const put = API.make(() => ({
  input: S.Struct({
    key: Signed.pipe(T.Label()),
    after: S.optional(Signed.pipe(T.Query())),
    item: Item,
  }).pipe(T.Http({ method: "POST", uri: "/items/{key}" })),
  output: Item,
  errors: [],
  serviceErrors: [],
  protocol,
}));

/** Run `effect` against a server that answers `body`, and record what was sent. */
const run = async <A, E>(
  effect: Effect.Effect<A, E, HttpClient.HttpClient>,
  body: BodyInit,
  headers: Record<string, string> = { "content-type": "application/json" },
) => {
  const sent: Array<{ url: string; body: string }> = [];
  const client = HttpClient.make((request) => {
    const b = request.body;
    sent.push({
      url: request.url,
      body: b._tag === "Uint8Array" ? new TextDecoder().decode(b.body) : "",
    });
    return Effect.succeed(
      HttpClientResponse.fromWeb(request, new Response(body, { status: 200, headers })),
    );
  });
  const result = await Effect.runPromise(
    Effect.result(Effect.provideService(effect, HttpClient.HttpClient, client)),
  );
  return { result, sent };
};

const MAX = 2n ** 64n - 1n;
const MIN = -(2n ** 63n);

describe("T.BigInt", () => {
  test("sends exact numbers in the body, and digits in the URL", async () => {
    const { result, sent } = await run(
      put({
        key: MIN,
        after: 7n,
        item: { id: MIN, size: MAX, plain: 1.5, list: [1n, MIN], map: { a: MAX } },
      }),
      '{"id":1}',
    );
    expect(Result.isSuccess(result)).toBe(true);
    expect(sent).toEqual([
      {
        url: `https://api.test/items/${MIN}?after=7`,
        body: `{"item":{"id":${MIN},"size_bytes":${MAX},"plain":1.5,"list":[1,${MIN}],"map":{"a":${MAX}}}}`,
      },
    ]);
  });

  test("reads numbers and quoted numbers exactly, and leaves unmarked members as JSON.parse does", async () => {
    const wire = `{"id":"${MIN}","size_bytes":${MAX},"plain":${MAX},"extra":{"a":[${MAX},"5"]},"list":[1,"2"],"map":{"a":${MAX}},"unmodeled":${MAX}}`;
    const { result } = await run(put({ key: 1n, item: { id: 1n } }), wire);
    expect(result).toMatchObject({
      success: {
        id: MIN,
        size: MAX,
        plain: Number(MAX),
        extra: { a: [Number(MAX), "5"] },
        list: [1n, 2n],
        map: { a: MAX },
        unmodeled: Number(MAX),
      },
    });
  });

  test("lets null, a missing member and a wrong type through, and strict mode refuses the wrong type", async () => {
    const call = put({ key: 1n, item: { id: 1n } });
    expect((await run(call, '{"size_bytes":null}')).result).toMatchObject({
      success: { size: null },
    });
    expect((await run(call, '{"id":1.5}')).result).toMatchObject({ success: { id: 1.5 } });
    const strict = Effect.provide(call, ResponseValidation.strict);
    expect((await run(strict, `{"id":${MIN}}`)).result).toMatchObject({ success: { id: MIN } });
    expect((await run(strict, `{"id":1.5,"plain":${MAX}}`)).result).toMatchObject({
      failure: { _tag: "ParseError", body: { id: 1.5, plain: Number(MAX) } },
    });
  });

  test("refuses a value past 64 bits before sending", async () => {
    const { result, sent } = await run(put({ key: 1n, item: { id: 2n ** 63n } }), "{}");
    expect(result).toMatchObject({ failure: { _tag: "InvalidInput" } });
    expect(sent).toEqual([]);
  });

  test("fails when the runtime cannot read the digits", async () => {
    const native = JSON.parse;
    JSON.parse = ((text: string, reviver?: (key: string, value: unknown) => unknown) =>
      native(text, reviver && ((k: string, v: unknown) => reviver(k, v)))) as typeof JSON.parse;
    try {
      const call = put({ key: 1n, item: { id: 1n } });
      expect((await run(call, `{"id":${MIN}}`)).result).toMatchObject({
        failure: { _tag: "SdkError" },
      });
      expect((await run(call, '{"id":5}')).result).toMatchObject({ success: { id: 5n } });
    } finally {
      JSON.parse = native;
    }
  });

  test("reads each frame of a stream exactly", async () => {
    const watch = API.makeStreaming(() => ({
      input: S.Struct({}).pipe(T.Http({ method: "GET", uri: "/watch" })),
      output: S.Struct({ items: S.Array(Item) }),
      framing: ndjson,
      errors: [],
      serviceErrors: [],
      protocol,
    }));
    const { result } = await run(Stream.runCollect(watch({})), `{"id":${MIN}}\n{"id":2}\n`);
    expect(result).toMatchObject({ success: [{ id: MIN }, { id: 2n }] });
  });
});

test("T.BigIntString carries 64-bit integers through gRPC", async () => {
  const descriptors: ProtoDescriptors = {
    messages: {
      "test.M": [
        [1, "i", "int64"],
        [2, "u", "uint64"],
        [3, "list", "sint64", 0, 1],
        [4, "map", "map", ["string", "fixed64"]],
      ],
    },
    enums: {},
    methods: { "/test.S/Echo": ["test.M", "test.M"] },
  };
  const Int64 = S.BigInt.pipe(T.BigIntString());
  const M = {
    i: S.optional(Int64),
    u: S.optional(Int64),
    list: S.optional(S.Array(Int64)),
    map: S.optional(S.Record(S.String, Int64)),
  };
  const echo = API.make(() => ({
    input: S.Struct(M).pipe(T.Http({ method: "POST", uri: "/test.S/Echo" })),
    output: S.Struct(M),
    errors: [],
    serviceErrors: [],
    protocol: grpcProtocol({ ...options, descriptors }),
  }));
  const value = { i: MIN, u: MAX, list: [-1n, 2n], map: { a: MAX } };
  const reply = (message: unknown) =>
    new Uint8Array(frame(encodeMessageOrThrow(descriptors, "test.M", message)));
  const grpc = { "content-type": "application/grpc", "grpc-status": "0" };

  const { result, sent } = await run(echo(value), reply(value), grpc);
  expect(result).toMatchObject({ success: value });
  expect(sent[0]!.body).toBe(new TextDecoder().decode(reply(value)));
  expect((await run(echo({}), reply({}), grpc)).result).toMatchObject({
    success: { i: 0n, u: 0n, list: [], map: {} },
  });
  expect((await run(echo({ i: 2n ** 63n }), reply({}), grpc)).result).toMatchObject({
    failure: { _tag: "InvalidInput" },
  });
});
