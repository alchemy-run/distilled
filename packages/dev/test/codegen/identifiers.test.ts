import { describe, expect, test } from "vitest";
import { barrel } from "../../src/codegen/emit.ts";
import { generateService, type SdkSpec } from "../../src/codegen/generator.ts";
import { convertGraphQLClient, generateGraphQLClient } from "../../src/codegen/graphql-client.ts";

const hostile = 'A = 1;globalThis.__PWN__("x");/*';

const spec: SdkSpec = {
  operationDecl: {
    contextType: "ExampleContext",
    commonErrorType: "ExampleError",
    commonErrorClasses: [],
    protocol: "ExampleProtocol",
    retry: "Retry.Retry",
  },
};

const smithyModel = (names: { operation?: string; output?: string; error?: string }) => {
  const ns = "com.example";
  const output = `${ns}#${names.output ?? "Response"}`;
  const error = `${ns}#${names.error ?? "NotFound"}`;
  return {
    smithy: "2.0",
    shapes: {
      [`${ns}#${names.operation ?? "GetValue"}`]: {
        type: "operation",
        input: { target: `${ns}#Request` },
        output: { target: output },
        errors: [{ target: error }],
        traits: { "smithy.api#http": { method: "POST", uri: "/value" } },
      },
      [`${ns}#Request`]: { type: "structure", members: {} },
      [output]: { type: "structure", members: {} },
      [error]: { type: "structure", members: {}, traits: { "smithy.api#error": "client" } },
    },
  };
};

const named = (name: string, kind = "OBJECT") => ({ kind, name });
const graphqlSchema = (names: { type?: string; field?: string; argument?: string }) => {
  const project = names.type ?? "Project";
  return {
    queryType: { name: "Query" },
    types: [
      { kind: "SCALAR", name: "String" },
      {
        kind: "OBJECT",
        name: "Query",
        fields: [{ name: "project", type: named(project), args: [] }],
      },
      {
        kind: "OBJECT",
        name: project,
        fields: [
          {
            name: names.field ?? "parent",
            type: named(project),
            args: [{ name: names.argument ?? "id", type: named("String", "SCALAR") }],
          },
        ],
      },
    ],
  };
};

const graphqlOptions = {
  transportImport: "./transport.ts",
  requirementsImport: "./transport.ts",
  requirementsType: "Requirements",
};

describe("names emitted as identifiers", () => {
  test("valid names generate", () => {
    expect(generateService(smithyModel({}), spec).code).toContain("export const getValue");
    expect(
      generateGraphQLClient(convertGraphQLClient(graphqlSchema({})), graphqlOptions),
    ).toContain("export interface Project");
    expect(barrel("", [{ name: "$a_1", path: "./a.ts" }])).toBe(
      'export * as $a_1 from "./a.ts";\n',
    );
  });

  for (const part of ["operation", "output", "error"] as const) {
    test(`generateService rejects a hostile ${part} name`, () => {
      expect(() => generateService(smithyModel({ [part]: hostile }), spec)).toThrow(
        "is not a valid identifier",
      );
    });
  }

  test("generateService rejects a hostile operation export name", () => {
    expect(() =>
      generateService(smithyModel({}), { ...spec, opExportName: () => hostile }),
    ).toThrow("is not a valid identifier");
  });

  for (const part of ["type", "field", "argument"] as const) {
    test(`generateGraphQLClient rejects a hostile ${part} name`, () => {
      const name = part === "type" ? hostile : '[globalThis.__PWN__("x")]';
      expect(() =>
        generateGraphQLClient(
          convertGraphQLClient(graphqlSchema({ [part]: name })),
          graphqlOptions,
        ),
      ).toThrow("is not a valid identifier");
    });
  }

  test("generateGraphQLClient rejects a hostile input field name", () => {
    const schema = graphqlSchema({});
    schema.types.push({
      kind: "INPUT_OBJECT",
      name: "Filter",
      inputFields: [{ name: '[globalThis.__PWN__("x")]', type: named("String", "SCALAR") }],
    } as never);
    expect(() => generateGraphQLClient(convertGraphQLClient(schema), graphqlOptions)).toThrow(
      "is not a valid identifier",
    );
  });

  test("barrel rejects a hostile export name", () => {
    expect(() =>
      barrel("", [
        { name: 'a from "node:os";globalThis.__PWN__("x");export * as b', path: "./a.ts" },
      ]),
    ).toThrow("is not a valid identifier");
  });
});
