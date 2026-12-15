import { describe, expect, test } from "vitest";
import { convertOpenApiToSmithy } from "../../src/codegen/openapi.ts";

const NS = "com.example.depth";

// A chain of 60 components, Link0 → Link1 → … → Link59 → Leaf: each $ref
// adds one level, so Leaf is first reached past the converter's depth limit.
const CHAIN = 60;
const chain: Record<string, unknown> = {
  Leaf: {
    type: "object",
    properties: { id: { type: "string" } },
    required: ["id"],
  },
};
for (let i = 0; i < CHAIN; i++) {
  const next = i === CHAIN - 1 ? "Leaf" : `Link${i + 1}`;
  chain[`Link${i}`] = {
    type: "object",
    properties: { next: { $ref: `#/components/schemas/${next}` } },
  };
}

const model = convertOpenApiToSmithy(
  {
    openapi: "3.0.3",
    info: { title: "Depth", version: "1" },
    components: { schemas: chain },
    paths: {
      "/things": {
        get: {
          operationId: "getThing",
          responses: {
            "200": {
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    // `deep` is converted first and reaches Leaf through the chain.
                    properties: {
                      deep: { $ref: "#/components/schemas/Link0" },
                      direct: { $ref: "#/components/schemas/Leaf" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  { namespace: NS, serviceName: "Depth" },
) as { shapes: Record<string, any> };

describe("OpenAPI $ref depth", () => {
  test("a component first reached through a long $ref chain keeps its shape", () => {
    expect(model.shapes[`${NS}#Leaf`]?.type).toBe("structure");
    expect(Object.keys(model.shapes[`${NS}#Leaf`].members)).toEqual(["id"]);
    expect(model.shapes[`${NS}#Link${CHAIN - 1}`].members.next.target).toBe(`${NS}#Leaf`);
  });

  test("a later direct use of that component gets the same shape", () => {
    const output = model.shapes[`${NS}#GetThing`].output.target as string;
    expect(model.shapes[output].members.direct.target).toBe(`${NS}#Leaf`);
  });
});
