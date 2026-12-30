import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as SchemaTransformation from "effect/SchemaTransformation";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import * as API from "../src/api.ts";
import { exactIntegerCodec } from "../src/exact-integer.ts";
import { ndjson } from "../src/ndjson.ts";
import {
  BinaryResponse,
  RawResponseRoot,
  restProtocol,
  SensitiveValue,
  type RestErrorInfo,
  type RestParseErrorInfo,
} from "../src/protocol-rest.ts";
import * as Validation from "../src/response-validation.ts";
import * as S from "../src/schema-lite-typed.ts";
import * as T from "../src/trait.ts";

class ParseError extends Schema.TaggedError<ParseError>()("ExactParseError", {
  info: Schema.Unknown,
}) {}
class UnknownError extends Schema.TaggedError<UnknownError>()("ExactUnknownError", {
  info: Schema.Unknown,
}) {}
const options = {
  credentials: Effect.void,
  baseUrl: () => "https://fixture.invalid",
  headers: () => ({}),
  parseError: (info: RestParseErrorInfo) => new ParseError({ info }),
  unknownError: (info: RestErrorInfo) => new UnknownError({ info }),
};
const protocol = restProtocol(options);
const Signed = S.String.pipe(T.ExactInteger("signed"));
const Unsigned = S.String.pipe(T.ExactInteger("unsigned"));
const shape = S.Struct({
  id: Unsigned.pipe(T.Body("wire_id")),
  nested: S.Struct({ id: Signed, ordinary: S.Number }),
  map: S.Record(S.String, Unsigned),
  items: S.Array(Signed),
  tuple: S.Tuple([Unsigned, S.Number]),
  choice: S.Union([
    S.Struct({ kind: S.Literal("signed"), value: Signed }),
    S.Struct({ kind: S.Literal("ordinary"), value: S.Number }),
  ]),
  ordinary: S.Struct({ id: S.Number }),
  opaque: S.Unknown,
  nullable: S.NullOr(Unsigned),
  optional: S.optional(Signed),
});
const operation = API.make(() => ({
  input: S.Struct({
    id: Signed.pipe(T.Label("id")),
    since: Unsigned.pipe(T.Query("since")),
    values: S.Array(Unsigned).pipe(T.Query("values")),
    body: shape,
  }).pipe(T.Http({ method: "POST", uri: "/fixture/{id}" })),
  output: shape,
  errors: [],
  serviceErrors: [],
  protocol,
  exactIntegers: exactIntegerCodec,
}));
const output = <A extends Schema.Top>(schema: A) =>
  API.make(() => ({
    input: S.Struct({}).pipe(T.Http({ method: "GET", uri: "/fixture" })),
    output: schema,
    errors: [],
    serviceErrors: [],
    protocol,
    exactIntegers: exactIntegerCodec,
  }));
const wire =
  '{"wire_id":18446744073709551615,"nested":{"id":-9223372036854775808,"ordinary":1.25},' +
  '"map":{"item":9007199254740993,"__proto__":18446744073709551615},"items":[0,9223372036854775807],' +
  '"tuple":[18446744073709551615,1.25],"choice":{"kind":"signed","value":-9223372036854775808},' +
  '"ordinary":{"id":9007199254740993},"opaque":{"wire_id":9007199254740993},"nullable":null}';
const input = () => ({
  id: "-9223372036854775808",
  since: "18446744073709551615",
  values: ["0", "9007199254740993"],
  body: {
    id: "18446744073709551615",
    nested: { id: "-9223372036854775808", ordinary: 1.25 },
    map: Object.fromEntries([
      ["item", "9007199254740993"],
      ["__proto__", "18446744073709551615"],
    ]),
    items: ["0", "9223372036854775807"],
    tuple: ["18446744073709551615", 1.25] as const,
    choice: { kind: "signed" as const, value: "-9223372036854775808" },
    ordinary: { id: 9007199254740992 },
    opaque: { wire_id: 9007199254740992 },
    nullable: null,
  },
});
const fake = (body: string | Uint8Array<ArrayBuffer>, status = 200) => {
  const requests: Array<{ url: string; body: string }> = [];
  const client = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request, url) =>
      Effect.sync(() => {
        requests.push({
          url: String(url),
          body:
            request.body._tag === "Uint8Array" ? new TextDecoder().decode(request.body.body) : "",
        });
        return HttpClientResponse.fromWeb(request, new Response(body, { status }));
      }),
    ),
  );
  return {
    requests,
    run: <A, E>(effect: Effect.Effect<A, E, HttpClient.HttpClient>, mode = Validation.lenient) =>
      Effect.runPromise(Effect.result(effect.pipe(Effect.provide(client), Effect.provide(mode)))),
  };
};

describe("opt-in exact REST integers", () => {
  test("projects only marked typed paths in all validation modes; keeps exact wire bytes", async () => {
    for (const mode of [Validation.lenient, Validation.strict, Validation.additionalProperties]) {
      const fixture = fake(wire);
      const result = await fixture.run(operation(input()), mode);
      expect(Result.isSuccess(result)).toBe(true);
      if (Result.isFailure(result)) throw result.failure;
      expect(result.success).toMatchObject(input().body);
      expect(Object.getPrototypeOf(result.success.map)).toBe(Object.prototype);
      expect(Object.hasOwn(result.success.map, "__proto__")).toBe(true);
      expect(result.success.map["__proto__"]).toBe("18446744073709551615");
      const request = fixture.requests[0]!;
      const url = new URL(request.url);
      expect(url.pathname).toBe("/fixture/-9223372036854775808");
      expect(url.searchParams.get("since")).toBe("18446744073709551615");
      expect(url.searchParams.getAll("values")).toEqual(["0", "9007199254740993"]);
      // Unannotated unsafe numbers already rounded in caller memory stay ordinary.
      expect(request.body).toBe(
        '{"body":' +
          wire
            .replace(/"ordinary":\{"id":9007199254740993\}/, '"ordinary":{"id":9007199254740992}')
            .replace(
              /"opaque":\{"wire_id":9007199254740993\}/,
              '"opaque":{"wire_id":9007199254740992}',
            ) +
          "}",
      );
    }
    const other = await fake(
      wire.replace(
        '"kind":"signed","value":-9223372036854775808',
        '"kind":"ordinary","value":9007199254740993',
      ),
    ).run(operation(input()), Validation.strict);
    expect(other).toMatchObject({
      _tag: "Success",
      success: { choice: { kind: "ordinary", value: 9007199254740992 } },
    });
  });

  test("rejects out of range, non-canonical and non-numeric tokens even when lenient", async () => {
    const read = output(S.Struct({ id: Unsigned }));
    for (const token of [
      "18446744073709551616",
      "-1",
      "-0",
      "1e2",
      "1.0",
      "1.00000000000000001",
      '"9007199254740993"',
      "true",
      "null",
      "{}",
      "01",
    ]) {
      for (const mode of [Validation.lenient, Validation.strict]) {
        const result = await fake('{"id":' + token + "}").run(read({}), mode);
        expect(result).toMatchObject({
          _tag: "Failure",
          failure: { _tag: "ExactParseError", info: { body: "[REDACTED]" } },
        });
      }
    }
    for (const invalid of [
      1n,
      1,
      "18446744073709551616",
      "-1",
      "-0",
      "+1",
      "01",
      "1e2",
      "1.0",
      " 1",
      "1\n",
      "1\r",
      "1\u2028",
      JSON.rawJSON("1"),
    ]) {
      const fixture = fake(wire);
      const value = input();
      const result = await fixture.run(operation({ ...value, since: invalid as never }));
      expect(result).toMatchObject({
        _tag: "Failure",
        failure: { _tag: "InvalidInput", message: "Invalid exact integer" },
      });
      expect(fixture.requests).toHaveLength(0);
    }
    const override = await fake('{"wire_id":9007199254740993,"id":7}').run(
      output(S.Struct({ id: Unsigned.pipe(T.Body("wire_id")) }))({}),
    );
    expect(override).toMatchObject({ _tag: "Failure", failure: { _tag: "ExactParseError" } });
    const nested = output(S.Struct({ object: S.Struct({ id: Signed }), list: S.Array(Unsigned) }));
    for (const malformed of ['{"object":[],"list":[1]}', '{"object":{"id":1},"list":{}}']) {
      expect(await fake(malformed).run(nested({}), Validation.lenient)).toMatchObject({
        _tag: "Failure",
        failure: { _tag: "ExactParseError", info: { body: "[REDACTED]" } },
      });
    }
  });

  test("no unknown alias or custom serializer can replace a marked wire value", async () => {
    const alias = API.make(() => ({
      input: S.Struct({ id: Unsigned.pipe(T.Body("wire_id")) }).pipe(
        T.Http({ method: "POST", uri: "/fixture" }),
        T.KeyDictionary({ alias: ["wire_id", "old_wire_id"] }),
      ),
      output: S.Struct({}),
      errors: [],
      serviceErrors: [],
      protocol,
      exactIntegers: exactIntegerCodec,
    }));
    const fixture = fake("{}");
    const id = "18446744073709551615";
    for (const effect of [
      alias({ id, alias: 7 } as never),
      alias({ id, toJSON: () => ({ wire_id: 7 }) } as never),
      operation({ ...input(), body: { ...input().body, toJSON: () => ({ id: 7 }) } } as never),
    ]) {
      expect(await fixture.run(effect)).toMatchObject({
        _tag: "Failure",
        failure: { _tag: "InvalidInput" },
      });
    }
    expect(fixture.requests).toHaveLength(0);
    expect(await fixture.run(alias({ id, extension: 7 } as never))).toMatchObject({
      _tag: "Success",
    });
    expect(fixture.requests[0]!.body).toBe('{"wire_id":18446744073709551615,"extension":7}');
  });

  test("supports root exact values, lite bridge and mixed sensitive fields", async () => {
    for (const root of [
      Schema.String.pipe(T.ExactInteger("signed"), RawResponseRoot()),
      Signed.pipe(RawResponseRoot()),
      Schema.suspend(() => Schema.String.pipe(T.ExactInteger("signed"))).pipe(RawResponseRoot()),
    ]) {
      const read = output(root);
      expect(await fake("-9223372036854775808").run(read({}), Validation.strict)).toMatchObject({
        _tag: "Success",
        success: "-9223372036854775808",
      });
      expect(await fake('"-9223372036854775808"').run(read({}), Validation.strict)).toMatchObject({
        _tag: "Failure",
        failure: { _tag: "ExactParseError" },
      });
    }
    const secret = Unsigned.pipe(SensitiveValue());
    const credentials = API.make(() => ({
      input: S.Struct({ secret }).pipe(T.Http({ method: "POST", uri: "/fixture" })),
      output: S.Struct({ secret, ordinary: S.Number }),
      errors: [],
      serviceErrors: [],
      protocol,
      exactIntegers: exactIntegerCodec,
    }));
    const fixture = fake('{"secret":9007199254740993,"ordinary":1}');
    const result = await fixture.run(
      credentials({ secret: Redacted.make("18446744073709551615") as never }),
      Validation.strict,
    );
    expect(Result.isSuccess(result)).toBe(true);
    if (Result.isFailure(result)) throw result.failure;
    expect(Redacted.isRedacted(result.success.secret)).toBe(true);
    expect(Redacted.value(result.success.secret as unknown as Redacted.Redacted<string>)).toBe(
      "9007199254740993",
    );
    expect(fixture.requests[0]!.body).toBe('{"secret":18446744073709551615}');
    expect(
      await fake('{"secret":"9007199254740993","ordinary":1}').run(credentials({ secret: "1" })),
    ).toMatchObject({
      _tag: "Failure",
      failure: { _tag: "ExactParseError", info: { body: "[REDACTED]" } },
    });
  });

  test("fails before sending unsupported marked shapes/contexts", async () => {
    const stream = API.makeStreaming(() => ({
      input: S.Struct({}).pipe(T.Http({ method: "GET", uri: "/fixture" })),
      output: S.Struct({ items: S.Array(Signed) }),
      framing: ndjson,
      errors: [],
      serviceErrors: [],
      protocol,
      exactIntegers: exactIntegerCodec,
    }));
    const transformed = API.make(() => ({
      input: S.Struct({}).pipe(T.Http({ method: "GET", uri: "/fixture" })),
      output: S.Struct({ id: Unsigned }),
      errors: [],
      serviceErrors: [],
      protocol: restProtocol({ ...options, transformResponse: (body) => body }),
      exactIntegers: exactIntegerCodec,
    }));
    const header = API.make(() => ({
      input: S.Struct({ value: Unsigned.pipe(T.Header("x-id")) }).pipe(
        T.Http({ method: "GET", uri: "/fixture" }),
      ),
      output: S.Struct({}),
      errors: [],
      serviceErrors: [],
      protocol,
      exactIntegers: exactIntegerCodec,
    }));
    const inputOperation = <I extends Schema.Top>(input: I) =>
      API.make(() => ({
        input,
        output: S.Struct({}),
        errors: [],
        serviceErrors: [],
        protocol,
        exactIntegers: exactIntegerCodec,
      }));
    const markedTransform = Schema.NumberFromString.pipe(T.ExactInteger("unsigned"));
    const declaration = Schema.Redacted(Schema.String.pipe(T.ExactInteger("unsigned")));
    const duplicateLabel = inputOperation(
      S.Struct({
        ordinary: S.String.pipe(T.Label("id")),
        exact: Unsigned.pipe(T.Label("id")),
      }).pipe(T.Http({ method: "GET", uri: "/fixture/{id}" })),
    );
    const duplicateQuery = inputOperation(
      S.Struct({
        ordinary: S.String.pipe(T.Query("id")),
        exact: Unsigned.pipe(T.Query("id")),
      }).pipe(T.Http({ method: "GET", uri: "/fixture" })),
    );
    const missingLabel = inputOperation(
      S.Struct({ id: Unsigned.pipe(T.Label("id")) }).pipe(
        T.Http({ method: "GET", uri: "/fixture" }),
      ),
    );
    const fixture = fake("{}", 200);
    for (const effect of [
      output(S.Union([S.Struct({ value: Signed }), S.Struct({ value: S.Number })]))({}),
      output(S.Struct({ value: Unsigned.pipe(T.Header("x-id")) }))({}),
      output(S.Unknown.pipe(T.ExactInteger("signed")))({}),
      output(Unsigned.pipe(BinaryResponse()))({}),
      output(Schema.Struct({ value: markedTransform }))({}),
      output(Schema.Struct({ value: Schema.optional(Schema.NullOr(markedTransform)) }))({}),
      output(Schema.Struct({ value: declaration }))({}),
      duplicateLabel({ ordinary: "7", exact: "18446744073709551615" }),
      duplicateQuery({ ordinary: "7", exact: "18446744073709551615" }),
      missingLabel({ id: "18446744073709551615" }),
      header({ value: "1" }),
      transformed({}),
      Stream.runCollect(stream({})),
    ]) {
      expect(await fixture.run(effect)).toMatchObject({
        _tag: "Failure",
        failure: { _tag: "SdkError" },
      });
    }
    expect(fixture.requests).toHaveLength(0);
    // An unmarked transformed sibling keeps its existing value semantics.
    const ordinaryTransform = output(
      Schema.Struct({
        exact: Schema.String.pipe(T.ExactInteger("unsigned")),
        ordinary: Schema.NumberFromString,
      }),
    );
    expect(
      await fake('{"exact":9007199254740993,"ordinary":7}').run(ordinaryTransform({})),
    ).toMatchObject({ _tag: "Success", success: { exact: "9007199254740993", ordinary: 7 } });
  });

  test("validates original union arms and discriminator literals before resolving them", async () => {
    const marked = Schema.Struct({
      kind: Schema.Literal("wide"),
      n: Schema.String.pipe(T.ExactInteger("unsigned")),
    });
    const other = Schema.Struct({ kind: Schema.Literal("ordinary"), n: Schema.NumberFromString });
    const transformedArm = marked.pipe(
      Schema.decodeTo(
        Schema.Struct({ kind: Schema.Literal("wide"), n: Schema.Number }),
        SchemaTransformation.transform({
          decode: (value) => ({ ...value, n: Number(value.n) }),
          encode: (value) => ({ ...value, n: String(value.n) }),
        }),
      ),
    );
    const transformedTag = Schema.Literal("wide").pipe(
      Schema.decodeTo(
        Schema.Literal("ordinary"),
        SchemaTransformation.transform({
          decode: () => "ordinary" as const,
          encode: () => "wide" as const,
        }),
      ),
    );
    const wire = '{"kind":"wide","n":9007199254740993}';
    const fixture = fake(wire);
    const union = output(Schema.Union([transformedArm, other]));
    const differentTag = output(
      Schema.Union([
        Schema.Struct({ kind: transformedTag, n: Schema.String.pipe(T.ExactInteger("unsigned")) }),
        other,
      ]),
    );
    for (const effect of [Effect.asVoid(union({})), Effect.asVoid(differentTag({}))]) {
      expect(await fixture.run(effect)).toMatchObject({
        _tag: "Failure",
        failure: { _tag: "SdkError" },
      });
    }
    expect(fixture.requests).toHaveLength(0);
    const supported = output(Schema.Union([marked, other]));
    expect(await fixture.run(supported({}), Validation.strict)).toMatchObject({
      _tag: "Success",
      success: { kind: "wide", n: "9007199254740993" },
    });
    expect(await fake('{"kind":"ordinary","n":7}').run(supported({}))).toMatchObject({
      _tag: "Success",
      success: { kind: "ordinary", n: 7 },
    });
  });

  test("requires an explicit per-operation codec without sharing it through cached plans", async () => {
    const request = S.Struct({
      value: Unsigned,
      normal: S.optional(S.String.pipe(T.Query("normal"))),
      other: S.optional(S.String),
    }).pipe(T.Http({ method: "POST", uri: "/fixture" }));
    const response = S.Struct({ value: S.Number });
    const define = (enabled: boolean) =>
      API.make(() => ({
        input: request,
        output: response,
        errors: [],
        serviceErrors: [],
        protocol,
        exactIntegers: enabled ? exactIntegerCodec : undefined,
      }));
    const exact = define(true);
    const missing = define(false);
    const input = { value: "18446744073709551615" };
    const fixture = fake('{"value":9007199254740993}');
    const encoded = Result.getOrThrow(await fixture.run(API.encodeRequest(exact, input)));
    expect(encoded.body._tag).toBe("Uint8Array");
    if (encoded.body._tag === "Uint8Array") {
      expect(new TextDecoder().decode(encoded.body.body)).toBe('{"value":18446744073709551615}');
    }
    expect(await fixture.run(exact(input), Validation.strict)).toMatchObject({
      _tag: "Success",
      success: { value: 9007199254740992 },
    });
    class Input {
      readonly value = "18446744073709551615";
      readonly extension = "extra-kept";
      get normal() {
        return "query-kept";
      }
      get other() {
        return "body-kept";
      }
    }
    expect(await fixture.run(exact(new Input()), Validation.strict)).toMatchObject({
      _tag: "Success",
      success: { value: 9007199254740992 },
    });
    expect(new URL(fixture.requests[1]!.url).searchParams.get("normal")).toBe("query-kept");
    expect(fixture.requests[1]!.body).toBe(
      '{"value":18446744073709551615,"other":"body-kept","extension":"extra-kept"}',
    );
    expect(await fixture.run(missing(input))).toMatchObject({
      _tag: "Failure",
      failure: { _tag: "SdkError" },
    });
    expect(await fixture.run(API.encodeRequest(missing, input))).toMatchObject({
      _tag: "Failure",
      failure: { _tag: "SdkError" },
    });
    // Output-only marks also fail closed; an ordinary input must not reach the wire.
    const outputMissing = API.make(() => ({
      input: S.Struct({}).pipe(T.Http({ method: "GET", uri: "/fixture" })),
      output: S.Struct({ value: Unsigned }),
      errors: [],
      serviceErrors: [],
      protocol,
    }));
    expect(await fixture.run(outputMissing({}))).toMatchObject({
      _tag: "Failure",
      failure: { _tag: "SdkError" },
    });
    expect(fixture.requests).toHaveLength(2);
  });

  test("text-only parameters need neither rawJSON nor exact response parsing; binary is untouched", async () => {
    const query = API.make(() => ({
      input: S.Struct({ since: Unsigned.pipe(T.Query("since")) }).pipe(
        T.Http({ method: "GET", uri: "/fixture" }),
      ),
      output: S.Struct({ id: S.Number }),
      errors: [],
      serviceErrors: [],
      protocol,
      exactIntegers: exactIntegerCodec,
    }));
    const descriptor = Object.getOwnPropertyDescriptor(JSON, "rawJSON")!;
    try {
      Object.defineProperty(JSON, "rawJSON", { value: undefined, configurable: true });
      const fixture = fake('{"id":9007199254740993}');
      expect(await fixture.run(query({ since: "18446744073709551615" }))).toMatchObject({
        _tag: "Success",
        success: { id: 9007199254740992 },
      });
      expect(new URL(fixture.requests[0]!.url).searchParams.get("since")).toBe(
        "18446744073709551615",
      );
      expect(await fixture.run(operation(input()))).toMatchObject({
        _tag: "Failure",
        failure: { _tag: "SdkError" },
      });
      expect(fixture.requests).toHaveLength(1);
    } finally {
      Object.defineProperty(JSON, "rawJSON", descriptor);
    }
    const bytes = new Uint8Array([0, 255, 17]);
    const download = await fake(bytes).run(output(S.Unknown.pipe(BinaryResponse()))({}));
    expect(Result.isSuccess(download)).toBe(true);
    if (Result.isFailure(download)) throw download.failure;
    expect(
      (
        await Effect.runPromise(Stream.runCollect(download.success as Stream.Stream<Uint8Array>))
      )[0],
    ).toEqual(bytes);
  });
});
