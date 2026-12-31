import { describe, expect, test } from "vitest";
import { chunkSchemas } from "../../src/codegen/chunk.ts";
import { datafyOperations } from "../../src/codegen/datafy.ts";
import { dedupeSchemas } from "../../src/codegen/dedupe.ts";
import { generateService, RETRY_POLICY_TRAIT, type SdkSpec } from "../../src/codegen/generator.ts";
import {
  CLIENT_STREAMING_TRAIT,
  SERVER_STREAMING_TRAIT,
  STREAM_WHEN_TRAIT,
} from "../../src/codegen/members.ts";
import { PROTO_PRELUDE, TS_PROTO_PRELUDE } from "../../src/codegen/prelude.ts";
import { privatizeSchemas } from "../../src/codegen/privatize.ts";
import {
  assertDescriptorsCover,
  convertProtoToSmithy,
  parseProto,
  protoDescriptors,
  type ProtoConvertOptions,
} from "../../src/codegen/proto.ts";
import { annotateNestedCalls } from "../../src/codegen/pure.ts";
import { tableSchemas } from "../../src/codegen/table.ts";

// One RPC of each cardinality.
const file = parseProto(`
syntax = "proto3";
package card.v1;

service Card {
  rpc Unary(Msg) returns (Msg);
  rpc Server(Msg) returns (stream Msg);
  rpc Client(stream Msg) returns (Msg);
  rpc Bidi(stream Msg) returns (stream Msg);
}

message Msg {
  bytes data = 1;
}
`);

const convert = (options: Partial<ProtoConvertOptions> = {}) =>
  convertProtoToSmithy({
    files: [file],
    namespace: "com.card",
    serviceName: "Card",
    protoService: "card.v1.Card",
    ...options,
  });

const traitsOf = (model: ReturnType<typeof convert>["model"], name: string) =>
  (model.shapes[`com.card#${name}`] as { traits?: Record<string, unknown> } | undefined)?.traits;

const spec: SdkSpec = {
  prelude: PROTO_PRELUDE,
  tsPrelude: TS_PROTO_PRELUDE,
  unionStyle: "untagged",
  streams: true,
  operationDecl: {
    contextType: "CardContext",
    commonErrorType: "CardError",
    commonErrorClasses: [],
    protocol: "CardProtocol",
  },
};

/** The model with only the named RPCs. */
const only = (names: ReadonlyArray<string>) =>
  convert({ collectServerStreams: true, collectClientStreams: true, rpcNames: new Set(names) })
    .model;

describe("proto: client-streaming and bidirectional RPCs", () => {
  test("without collectClientStreams the converter and descriptors are unchanged", () => {
    for (const options of [
      { skipStreaming: true, collectServerStreams: true },
      { skipStreaming: true },
    ] as const) {
      const before = convert(options);
      const after = convert({ ...options, collectClientStreams: false });
      expect(after.model).toEqual(before.model);
      expect(before.skippedStreaming).toBe(options.collectServerStreams ? 2 : 3);
      expect(traitsOf(before.model, "Client")).toBeUndefined();
      expect(traitsOf(before.model, "Bidi")).toBeUndefined();
      const collect = { collectServerStreams: options.collectServerStreams };
      expect(protoDescriptors([file], { ...collect, collectClientStreams: false })).toEqual(
        protoDescriptors([file], collect),
      );
    }
    expect(protoDescriptors([file], { collectServerStreams: true }).methods).toEqual({
      "/card.v1.Card/Unary": ["card.v1.Msg", "card.v1.Msg"],
      "/card.v1.Card/Server": ["card.v1.Msg", "card.v1.Msg", 1],
    });
  });

  test("with collectClientStreams each cardinality gets its traits and descriptor", () => {
    const { model, converted, skippedStreaming } = convert({
      skipStreaming: true,
      collectServerStreams: true,
      collectClientStreams: true,
    });
    expect([converted, skippedStreaming]).toEqual([4, 0]);
    expect(traitsOf(model, "Unary")).not.toHaveProperty(CLIENT_STREAMING_TRAIT);
    expect(traitsOf(model, "Server")).toHaveProperty(SERVER_STREAMING_TRAIT);
    expect(traitsOf(model, "Server")).not.toHaveProperty(CLIENT_STREAMING_TRAIT);
    expect(traitsOf(model, "Client")).toHaveProperty(CLIENT_STREAMING_TRAIT);
    expect(traitsOf(model, "Client")).not.toHaveProperty(SERVER_STREAMING_TRAIT);
    expect(traitsOf(model, "Bidi")).toHaveProperty(CLIENT_STREAMING_TRAIT);
    expect(traitsOf(model, "Bidi")).toHaveProperty(SERVER_STREAMING_TRAIT);
    const options = { collectServerStreams: true, collectClientStreams: true };
    expect(protoDescriptors([file], options).methods).toEqual({
      "/card.v1.Card/Unary": ["card.v1.Msg", "card.v1.Msg"],
      "/card.v1.Card/Server": ["card.v1.Msg", "card.v1.Msg", 1],
      "/card.v1.Card/Client": ["card.v1.Msg", "card.v1.Msg", 0, 1],
      "/card.v1.Card/Bidi": ["card.v1.Msg", "card.v1.Msg", 1, 1],
    });
  });
});

describe("proto: descriptor cardinality matches the model", () => {
  test("all four cardinalities pass; stale method flags and missing methods fail", () => {
    const options = { collectServerStreams: true, collectClientStreams: true };
    const { model } = convert(options);
    const table = protoDescriptors([file], options);
    expect(() => assertDescriptorsCover([model], table)).not.toThrow();
    const missing = structuredClone(table);
    delete missing.methods["/card.v1.Card/Bidi"];
    expect(() => assertDescriptorsCover([model], missing)).toThrow(/no gRPC descriptor method/);
    const wrong = structuredClone(table);
    wrong.methods["/card.v1.Card/Bidi"] = ["card.v1.Msg", "card.v1.Msg", 1];
    expect(() => assertDescriptorsCover([model], wrong)).toThrow(/cardinality mismatch.*Bidi/);
    wrong.methods["/card.v1.Card/Bidi"] = ["card.v1.Msg", "card.v1.Msg", 1, 1];
    wrong.methods["/card.v1.Card/Unary"] = ["card.v1.Msg", "card.v1.Msg", 1];
    expect(() => assertDescriptorsCover([model], wrong)).toThrow(/cardinality mismatch.*Unary/);
  });
});

describe("generator: bidirectional operations", () => {
  test("a bidirectional RPC is made with makeBidiStreaming, with no call options", () => {
    const { code } = generateService(only(["Unary", "Server", "Bidi"]), {
      ...spec,
      clientStreams: true,
      operationDecl: {
        ...spec.operationDecl!,
        callInput: {
          type: "MaxMessageBytesInput",
          from: "@distilled.cloud/core/max-message-bytes",
          member: "maxMessageBytes",
        },
      },
    });
    expect(code).toMatch(/export const bidi: API\.BidiStreamingOperationMethod<\s*\w+,/);
    expect(code).toContain("API.makeBidiStreaming(");
    expect(code).toMatch(
      /export const server: API\.StreamingOperationMethod<\s*\w+ & MaxMessageBytesInput,/,
    );
    expect(code).toMatch(/export const unary: API\.OperationMethod<\s*\w+ & MaxMessageBytesInput,/);
  });

  test("a bidirectional RPC cannot also be paginated", () => {
    const model = (traits: Record<string, unknown>) => ({
      smithy: "2.0",
      shapes: {
        "com.card#Card": {
          type: "service",
          version: "1",
          operations: [{ target: "com.card#Bidi" }],
        },
        "com.card#Bidi": {
          type: "operation",
          input: { target: "com.card#Request" },
          output: { target: "com.card#Response" },
          traits: {
            "smithy.api#http": { method: "POST", uri: "/card.v1.Card/Bidi" },
            ...traits,
          },
        },
        "com.card#Request": { type: "structure", members: {} },
        "com.card#Response": {
          type: "structure",
          members: { items: { target: "com.card#Items" } },
        },
        "com.card#Items": { type: "list", member: { target: "smithy.api#String" } },
      },
    });
    const pagination = { "smithy.api#paginated": { mode: "single", items: "items" } };
    const bidi = { [CLIENT_STREAMING_TRAIT]: {}, [SERVER_STREAMING_TRAIT]: {} };
    const options = {
      ...spec,
      clientStreams: true,
      paginationProfiles: { default: { itemsFallback: "items" } },
    };
    expect(generateService(model(pagination), options).code).toContain("API.makePaginated(");
    expect(generateService(model(bidi), options).code).toContain("API.makeBidiStreaming(");
    expect(() => generateService(model({ ...pagination, ...bidi }), options)).toThrow(
      /com\.card#Bidi.*pagination/,
    );
  });

  test("a bidirectional RPC gets no retry or retryPolicy, which it never uses", () => {
    const model = structuredClone(only(["Unary", "Bidi"]));
    const service = Object.values(model.shapes).find(
      (shape) => (shape as { type?: string }).type === "service",
    ) as { traits?: Record<string, unknown> };
    service.traits = { ...service.traits, [RETRY_POLICY_TRAIT]: { maxAttempts: 3 } };
    const { code } = generateService(model, {
      ...spec,
      clientStreams: true,
      operationDecl: { ...spec.operationDecl!, retry: "Retry.Retry" },
    });
    const config = (name: string) =>
      code.slice(code.indexOf(`export const ${name}:`)).split("}));")[0];
    expect(config("unary")).toContain("retry: Retry.Retry,");
    expect(config("unary")).toContain('retryPolicy: {"maxAttempts":3},');
    expect(config("bidi")).toContain("API.makeBidiStreaming(");
    expect(config("bidi")).not.toContain("retry");
  });

  test("the unary and server-streaming code is the same with or without clientStreams", () => {
    const model = only(["Unary", "Server"]);
    expect(generateService(model, { ...spec, clientStreams: true }).code).toBe(
      generateService(model, spec).code,
    );
  });

  test("without clientStreams a request-streaming RPC fails generation", () => {
    expect(() => generateService(only(["Bidi"]), spec)).toThrow(/clientStreams/);
  });

  test("a client-streaming RPC with one response fails generation", () => {
    expect(() => generateService(only(["Client"]), { ...spec, clientStreams: true })).toThrow(
      /client streaming with one response/,
    );
  });

  test.each([
    ["Unary", true, "streamable"],
    ["Bidi", false, "bidi"],
    ["Client", false, "client-only"],
    ["Client", true, "incompatible"],
    ["Bidi", true, "incompatible"],
  ] as const)(
    "generator cardinality %s with streamWhen=%s is %s",
    (name, conditional, expected) => {
      const model = only([name]);
      const id = `com.card#${name}`;
      const op = model.shapes[id]!;
      if (conditional) {
        op.traits = {
          ...op.traits,
          [STREAM_WHEN_TRAIT]: { input: { data: "QQ==" }, items: op.output.target },
        };
      }
      const table = protoDescriptors([file], {
        collectServerStreams: true,
        collectClientStreams: true,
      });
      expect(() => assertDescriptorsCover([model], table)).not.toThrow();
      const generate = () => generateService(model, { ...spec, clientStreams: true }).code;
      switch (expected) {
        case "streamable":
          expect(generate()).toContain("API.makeStreamable(");
          break;
        case "bidi":
          expect(generate()).toContain("API.makeBidiStreaming(");
          break;
        case "client-only":
          expect(generate).toThrow(/client streaming with one response/);
          break;
        case "incompatible":
          expect(generate).toThrow(`${id}: client streaming is incompatible with streamWhen`);
          break;
      }
    },
  );

  test("the post-passes keep a bidirectional operation and the schemas it uses", () => {
    const code = [
      `export const In = S.Struct({});`,
      `export const Out = S.Struct({});`,
      `export const chat = API.makeBidiStreaming(() => ({ input: In, output: Out }));`,
    ].join("\n");
    expect(privatizeSchemas(code).code).toBe(
      [
        `const In = S.Struct({});`,
        `const Out = S.Struct({});`,
        `export const chat = API.makeBidiStreaming(() => ({ input: In, output: Out }));`,
      ].join("\n"),
    );
    expect(dedupeSchemas(code).code).toContain("export const chat = API.makeBidiStreaming(");
  });

  test("after the generate passes, datafy makes a bidirectional operation data", () => {
    const generated = generateService(only(["Unary", "Server", "Bidi"]), {
      ...spec,
      clientStreams: true,
    }).code;
    // The passes `generate` runs before writing a service module (codegen/cli.ts).
    const tabled = tableSchemas(
      chunkSchemas(privatizeSchemas(dedupeSchemas(annotateNestedCalls(generated)).code).code).code,
    ).code;
    expect(tabled).toMatch(/\bfunction __S\(/);
    const { code, operations } = datafyOperations(tabled);
    expect(operations).toBe(3);
    expect(code).toContain("export const bidi: API.BidiStreamingOperationMethod<");
    expect(code).toMatch(/API\.opBidiStreaming\(\(i: any\): any => i === API\.D \? /);
    expect(code).toContain("API.callBidiStreaming(bidi, i)");
    expect(code).toContain("API.callStreaming(server, i)");
    expect(code).toContain("API.call(unary, i)");
    expect(code).not.toMatch(/API\.makeBidiStreaming\(|\bfunction __S\(/);
  });
});
