import { describe, expect, test } from "vitest";
import { generateService, type SdkSpec } from "../../src/codegen/generator.ts";
import { SERVER_STREAMING_TRAIT } from "../../src/codegen/members.ts";
import { convertOpenApiToSmithy } from "../../src/codegen/openapi.ts";

const ns = "com.example.events";

const frame = (name: string, data: unknown) => ({
  type: "object",
  properties: { event: { type: "string", const: name }, data },
  required: ["event", "data"],
});

const spec = (content: Record<string, unknown>) => ({
  openapi: "3.1.0",
  info: { title: "Events", version: "1" },
  paths: {
    "/jobs/{id}/events": {
      get: {
        operationId: "streamJobEvents",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "The stream.", content } },
      },
    },
    "/jobs/{id}": {
      get: {
        operationId: "getJob",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          "200": {
            description: "The job.",
            content: {
              "application/json": {
                schema: { type: "object", properties: { state: { type: "string" } } },
              },
            },
          },
        },
      },
    },
  },
});

const sse = {
  "text/event-stream": {
    schema: {
      oneOf: [
        frame("state", { type: "object", properties: { state: { type: "string" } } }),
        frame("done", { type: "object", properties: { id: { type: "string" } } }),
      ],
    },
  },
};

const convert = (content: Record<string, unknown>, serverStreaming?: boolean) =>
  convertOpenApiToSmithy(spec(content), {
    namespace: ns,
    serviceName: "Events",
    ...(serverStreaming === undefined ? {} : { serverStreaming }),
  });

describe("serverStreaming", () => {
  test("a response that is only a stream of messages is a server-streaming operation", () => {
    const model = convert(sse, true);
    const op = model.shapes[`${ns}#StreamJobEvents`];
    expect(op.traits[SERVER_STREAMING_TRAIT]).toMatchObject({ mediaType: "text/event-stream" });
    const output = model.shapes[op.output.target];
    expect(output.traits["smithy.api#output"]).toEqual({});
    expect(output.members.items.traits["smithy.api#required"]).toEqual({});
    const list = model.shapes[output.members.items.target];
    expect(list.type).toBe("list");
    expect(model.shapes[list.member.target].type).toBe("union");
  });

  test("an SSE schema of whole events sets envelope", () => {
    const op = convert(sse, true).shapes[`${ns}#StreamJobEvents`];
    expect(op.traits[SERVER_STREAMING_TRAIT]).toEqual({
      mediaType: "text/event-stream",
      envelope: true,
    });
  });

  test("an SSE schema of the data alone sets no envelope", () => {
    const model = convert(
      {
        "text/event-stream": {
          schema: { type: "object", properties: { delta: { type: "string" } } },
        },
      },
      true,
    );
    expect(model.shapes[`${ns}#StreamJobEvents`].traits[SERVER_STREAMING_TRAIT]).toEqual({
      mediaType: "text/event-stream",
    });
  });

  test("an event's JSON-string data is read as its contentSchema", () => {
    const model = convert(
      {
        "text/event-stream": {
          schema: {
            type: "object",
            properties: {
              event: { type: "string" },
              data: {
                type: "string",
                contentMediaType: "application/json",
                contentSchema: { type: "object", properties: { n: { type: "integer" } } },
              },
            },
            required: ["event", "data"],
          },
        },
      },
      true,
    );
    const op = model.shapes[`${ns}#StreamJobEvents`];
    const list = model.shapes[model.shapes[op.output.target].members.items.target];
    const event = model.shapes[list.member.target];
    expect(model.shapes[event.members.data.target].type).toBe("structure");
  });

  test("an NDJSON stream reads the same way", () => {
    const model = convert(
      { "application/x-ndjson": { schema: frame("tick", { type: "integer" }) } },
      true,
    );
    const op = model.shapes[`${ns}#StreamJobEvents`];
    expect(op.traits[SERVER_STREAMING_TRAIT]).toEqual({ mediaType: "application/x-ndjson" });
    expect(model.shapes[model.shapes[op.output.target].members.items.target].type).toBe("list");
  });

  test("a stream whose schema is a bare string says nothing about a message, so it has no body", () => {
    const model = convert({ "text/event-stream": { schema: { type: "string" } } }, true);
    const op = model.shapes[`${ns}#StreamJobEvents`];
    expect(op.traits[SERVER_STREAMING_TRAIT]).toBeUndefined();
    expect(op.output.target).toBe("smithy.api#Unit");
  });

  test("a response that can also be JSON is not a stream", () => {
    const model = convert(
      {
        ...sse,
        "application/json": {
          schema: { type: "object", properties: { state: { type: "string" } } },
        },
      },
      true,
    );
    expect(model.shapes[`${ns}#StreamJobEvents`].traits[SERVER_STREAMING_TRAIT]).toBeUndefined();
  });

  test("off by default, and a plain JSON operation is never a stream", () => {
    const off = convert(sse);
    expect(off.shapes[`${ns}#StreamJobEvents`].traits[SERVER_STREAMING_TRAIT]).toBeUndefined();
    expect(off.shapes[`${ns}#StreamJobEvents`].output.target).toBe("smithy.api#Unit");
    expect(
      convert(sse, true).shapes[`${ns}#GetJob`].traits[SERVER_STREAMING_TRAIT],
    ).toBeUndefined();
  });
});

describe("generating a server-streaming operation", () => {
  const generate = (extraConfig: () => string[]) => {
    const spec: SdkSpec = {
      streams: true,
      union: ({ name }) => [`export type ${name} = unknown;`],
      operationDecl: {
        contextType: "EventsContext",
        commonErrorType: "EventsError",
        commonErrorClasses: [],
        protocol: "EventsProtocol",
        retry: "Retry.Retry",
        extraConfig,
      },
    };
    return generateService(convert(sse, true), spec).code;
  };

  test("fails when the SdkSpec names no framing for the media type, instead of emitting a stream that cannot stream", () => {
    expect(() => generate(() => [])).toThrow(
      /text\/event-stream but the SdkSpec sets no `framing`/,
    );
  });

  test("emits the operation with the framing the SdkSpec names", () => {
    const code = generate(() => ["framing: T.sse"]);
    expect(code).toContain("API.makeStreaming(");
    expect(code).toContain("framing: T.sse,");
  });
});
