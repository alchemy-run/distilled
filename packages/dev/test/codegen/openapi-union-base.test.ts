import { describe, expect, test } from "vitest";
import { convertOpenApiToSmithy } from "../../src/codegen/openapi.ts";

const NS = "com.example.base";
const string = { type: "string" };

const convert = (schemas: Record<string, unknown>) => {
  const content = {
    "application/json": {
      schema: { type: "object", properties: { option: { $ref: "#/components/schemas/Option" } } },
    },
  };
  const { shapes } = convertOpenApiToSmithy(
    {
      openapi: "3.0.3",
      info: { title: "Base", version: "1" },
      components: { schemas },
      paths: {
        "/options": {
          get: { operationId: "getOption", responses: { "200": { description: "ok", content } } },
          post: {
            operationId: "setOption",
            requestBody: {
              content: { "application/json": { schema: { $ref: "#/components/schemas/Option" } } },
            },
            responses: { "204": { description: "ok" } },
          },
        },
      },
    },
    { namespace: NS, serviceName: "Base" },
  ) as { shapes: Record<string, any> };
  const members = (id: string) => Object.keys(shapes[id]?.members ?? {}).sort();
  const option = shapes[`${NS}#Option`];
  return {
    option,
    request: members(`${NS}#SetOptionRequest`),
    arms: () => Object.values<any>(option.members).map((m) => members(m.target)),
    names: () => Object.values<any>(option.members).map((m) => m.target.split("#")[1]),
  };
};

const Text = { type: "object", properties: { text: string }, required: ["text"] };
const Flag = { type: "object", properties: { on: { type: "boolean" } }, required: ["on"] };

describe("members declared beside a oneOf/anyOf", () => {
  test("every arm has them, and a request body stays one object", () => {
    const { arms, option, request } = convert({
      Option: { type: "object", properties: { id: string }, required: ["id"], oneOf: [Text, Flag] },
    });
    expect(option.type).toBe("union");
    expect(arms()).toEqual([
      ["id", "text"],
      ["id", "on"],
    ]);
    expect(request).toEqual(["id", "on", "text"]);
  });

  test("arms that only require members leave one object", () => {
    const { option } = convert({
      Option: {
        type: "object",
        properties: { domain: string, domains: { type: "array", items: string } },
        anyOf: [{ required: ["domain"] }, { required: ["domains"] }],
      },
    });
    expect(option.type).toBe("structure");
    expect(Object.keys(option.members)).toEqual(["domain", "domains"]);
  });

  test("an arm that extends the parent keeps its name and gets no sibling's members", () => {
    const extend = (own: object) => ({ allOf: [{ $ref: "#/components/schemas/Parent" }, own] });
    const refs = [{ $ref: "#/components/schemas/Text" }, { $ref: "#/components/schemas/Flag" }];
    const discriminator = {
      propertyName: "kind",
      mapping: { text: "#/components/schemas/Text", flag: "#/components/schemas/Flag" },
    };
    const parent = { type: "object", properties: { kind: string }, required: ["kind"] };
    const { arms, names } = convert({
      Parent: { ...parent, discriminator },
      Text: extend(Text),
      Flag: extend(Flag),
      Option: {
        allOf: [{ $ref: "#/components/schemas/Parent" }, { type: "object", discriminator }],
        oneOf: refs,
      },
    });
    expect(names()).toEqual(["Text", "Flag"]);
    expect(arms()).toEqual([
      ["kind", "text"],
      ["kind", "on"],
    ]);
  });
});
