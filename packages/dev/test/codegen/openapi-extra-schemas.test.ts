import { describe, expect, test } from "vitest";
import { convertOpenApiToSmithy } from "../../src/codegen/openapi.ts";

const ns = "com.example.chat";

const spec = {
  openapi: "3.1.0",
  info: { title: "Chat", version: "1" },
  paths: {
    "/messages": {
      post: {
        operationId: "createMessage",
        responses: {
          "200": {
            description: "The message.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Message" } } },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      Message: { type: "object", properties: { text: { type: "string" } } },
      // No operation references it.
      StreamEvent: {
        type: "object",
        properties: { delta: { $ref: "#/components/schemas/Delta" } },
      },
      Delta: { type: "object", properties: { text: { type: "string" } } },
    },
  },
};

const convert = (extraSchemas?: readonly string[]) =>
  convertOpenApiToSmithy(spec, {
    namespace: ns,
    serviceName: "Chat",
    ...(extraSchemas ? { extraSchemas } : {}),
  }).shapes;

describe("extraSchemas", () => {
  test("a schema no operation uses is left out", () => {
    expect(convert()[`${ns}#StreamEvent`]).toBeUndefined();
  });

  test("a named schema comes in with the schemas it references", () => {
    const shapes = convert(["StreamEvent"]);
    expect(shapes[`${ns}#StreamEvent`]?.type).toBe("structure");
    expect(shapes[`${ns}#Delta`]?.type).toBe("structure");
  });

  test("a name the spec lacks fails", () => {
    expect(() => convert(["Missing"])).toThrow(/Missing, which the spec lacks/);
  });
});
