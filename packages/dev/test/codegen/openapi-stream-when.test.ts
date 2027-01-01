import { describe, expect, test, vi } from "vitest";
import { generateService, type SdkSpec } from "../../src/codegen/generator.ts";
import { STREAM_WHEN_TRAIT } from "../../src/codegen/members.ts";
import { convertOpenApiToSmithy } from "../../src/codegen/openapi.ts";
import { applyDeferredRename } from "../../src/codegen/rewrite-operation-ids.ts";

const ns = "com.example.chat";

const chunk = { type: "object", properties: { delta: { type: "string" } } };

const spec = (message: unknown, request: Record<string, unknown> = { stream: "boolean" }) => ({
  openapi: "3.1.0",
  info: { title: "Chat", version: "1" },
  paths: {
    "/chat": {
      post: {
        operationId: "chat_create",
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: Object.fromEntries(
                  Object.entries({ prompt: "string", ...request }).map(([k, type]) => [
                    k,
                    { type },
                  ]),
                ),
              },
            },
          },
        },
        responses: {
          "200": {
            description: "The answer.",
            content: {
              "application/json": {
                schema: { type: "object", properties: { text: { type: "string" } } },
              },
              "text/event-stream": { schema: message },
            },
          },
        },
      },
    },
  },
});

const convert = (
  doc: unknown,
  streamWhen?: ReadonlyArray<Record<string, string | boolean>>,
  deferNaming = false,
) =>
  convertOpenApiToSmithy(doc, {
    namespace: ns,
    serviceName: "Chat",
    deferNaming,
    ...(streamWhen === undefined ? {} : { streamWhen }),
  });

const traitOf = (model: any) => model.shapes[`${ns}#CreateChat`].traits[STREAM_WHEN_TRAIT];

describe("streamWhen", () => {
  test("a response with a body and a stream keeps the body and names the message", () => {
    const model = convert(spec(chunk), [{ stream: true }]);
    const op = model.shapes[`${ns}#CreateChat`];
    expect(Object.keys(model.shapes[op.output.target].members)).toEqual(["text"]);
    expect(traitOf(model)).toEqual({
      input: { stream: true },
      items: `${ns}#CreateChatStreamItem`,
      mediaType: "text/event-stream",
    });
    expect(Object.keys(model.shapes[`${ns}#CreateChatStreamItem`].members)).toEqual(["delta"]);
  });

  test("the first entry whose members the input has is the one it streams for", () => {
    const model = convert(spec(chunk, { format: "string" }), [{ stream: true }, { format: "sse" }]);
    expect(traitOf(model).input).toEqual({ format: "sse" });
  });

  test("messages that are whole events set envelope", () => {
    const event = { type: "object", properties: { event: { type: "string" }, data: chunk } };
    expect(traitOf(convert(spec(event), [{ stream: true }])).envelope).toBe(true);
  });

  test("an input that cannot ask for the stream leaves the body alone, with a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(traitOf(convert(spec(chunk, {}), [{ stream: true }]))).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("POST /chat"));
    warn.mockRestore();
  });

  test("off by default, and a bare string is no message", () => {
    expect(traitOf(convert(spec(chunk)))).toBeUndefined();
    expect(traitOf(convert(spec({ type: "string" }), [{ stream: true }]))).toBeUndefined();
  });

  test("the deferred operation name reaches the message's shape", () => {
    const model = convert(spec(chunk), [{ stream: true }], true);
    expect(model.shapes[`${ns}#ChatCreate`].traits[STREAM_WHEN_TRAIT].items).toBe(
      `${ns}#ChatCreateStreamItem`,
    );
    applyDeferredRename(model);
    expect(traitOf(model).items).toBe(`${ns}#CreateChatStreamItem`);
  });
});

describe("generating an operation that streams when asked", () => {
  const generate = (extraConfig: () => string[]) => {
    const sdk: SdkSpec = {
      streams: true,
      operationDecl: {
        contextType: "ChatContext",
        commonErrorType: "ChatError",
        commonErrorClasses: [],
        protocol: "ChatProtocol",
        retry: "Retry.Retry",
        extraConfig,
      },
    };
    return generateService(convert(spec(chunk), [{ stream: true }]), sdk).code;
  };

  test("fails when the SdkSpec names no framing", () => {
    expect(() => generate(() => [])).toThrow(/sets no `framing`/);
  });

  test("emits a streamable operation whose message is typed", () => {
    const code = generate(() => ["framing: T.sse"]);
    expect(code).toContain("API.makeStreamable(");
    expect(code).toContain(`streamInput: {"stream":true}`);
    expect(code).toContain("items: CreateChatStreamItem");
  });
});

describe("string constants", () => {
  const values = (shape: any) =>
    Object.values<any>(shape.members).map((m) => m.traits["smithy.api#enumValue"]);
  const convert = (message: unknown) =>
    convertOpenApiToSmithy(spec(message), {
      namespace: ns,
      serviceName: "Chat",
      streamWhen: [{ stream: true }],
    }).shapes;

  test("a const is a type of one value", () => {
    const event = (type: string) => ({
      type: "object",
      properties: { type: { type: "string", const: type } },
      required: ["type"],
    });
    const shapes = convert({ oneOf: [event("delta"), event("done")] });
    const union = shapes[`${ns}#CreateChatStreamItem`];
    expect(
      Object.values<any>(union.members).map((m) =>
        values(shapes[shapes[m.target].members.type.target]),
      ),
    ).toEqual([["delta"], ["done"]]);
  });

  test("a list of consts is one enum", () => {
    const shapes = convert({
      type: "object",
      properties: { mode: { oneOf: [{ const: "cancel" }, { const: "stop" }, { type: "null" }] } },
      required: ["mode"],
    });
    const mode = shapes[shapes[`${ns}#CreateChatStreamItem`].members.mode.target];
    expect(mode.type).toBe("enum");
    expect(values(mode)).toEqual(["cancel", "stop"]);
  });
});
