import { describe, expect, test } from "vitest";
import { generateService, type SdkSpec } from "../../src/codegen/generator.ts";
import { AUTH_TRAIT, convertOpenApiToSmithy } from "../../src/codegen/openapi.ts";

const ns = "com.example.api";

const op = (operationId: string, security?: unknown) => ({
  post: {
    operationId,
    ...(security === undefined ? {} : { security }),
    responses: {
      "200": {
        description: "OK",
        content: {
          "application/json": {
            schema: { type: "object", properties: { id: { type: "string" } } },
          },
        },
      },
    },
  },
});

const convert = (topLevel: unknown) =>
  convertOpenApiToSmithy(
    {
      openapi: "3.1.0",
      info: { title: "Example", version: "1" },
      ...(topLevel === undefined ? {} : { security: topLevel }),
      components: { securitySchemes: { bearer: { type: "http", scheme: "bearer" } } },
      paths: {
        "/login": op("login", []),
        "/anonymous": op("anonymous", [{}]),
        "/optional": op("optional", [{}, { bearer: [] }]),
        "/bearer": op("bearer", [{ bearer: [] }]),
        "/inherits": op("inherits"),
      },
    },
    { namespace: ns, serviceName: "Example" },
  );

const authOf = (model: any, name: string) => model.shapes[`${ns}#${name}`].traits[AUTH_TRAIT];

describe("convert reads security", () => {
  test("an empty requirement list or only empty requirements take no credentials", () => {
    const model = convert([{ bearer: [] }]);
    expect(authOf(model, "Login")).toEqual([]);
    expect(authOf(model, "Anonymous")).toEqual([]);
  });

  test("an optional or required scheme keeps the credentials", () => {
    const model = convert([{ bearer: [] }]);
    expect(authOf(model, "Optional")).toBeUndefined();
    expect(authOf(model, "Bearer")).toBeUndefined();
    expect(authOf(model, "Inherits")).toBeUndefined();
  });

  test("an operation inherits the document's security", () => {
    expect(authOf(convert([]), "Inherits")).toEqual([]);
    expect(authOf(convert(undefined), "Inherits")).toBeUndefined();
  });
});

const model = {
  smithy: "2.0",
  shapes: {
    "example#Service": {
      type: "service",
      version: "1",
      operations: [{ target: "example#Login" }, { target: "example#GetThing" }],
    },
    "example#Login": {
      type: "operation",
      input: { target: "example#Request" },
      output: { target: "example#Response" },
      traits: { "smithy.api#auth": [] },
    },
    "example#GetThing": {
      type: "operation",
      input: { target: "example#Request" },
      output: { target: "example#Response" },
    },
    "example#Request": { type: "structure", members: {} },
    "example#Response": { type: "structure", members: {} },
  },
};

const decl: NonNullable<SdkSpec["operationDecl"]> = {
  contextType: "OpContext",
  commonErrorType: "OpError",
  protocol: "DefaultProtocol",
  retry: "Retry.Retry",
};

describe("generate picks the noAuth protocol", () => {
  test("an operation with an empty auth trait uses noAuth, and the header imports it", () => {
    const { code } = generateService(model, {
      operationDecl: {
        ...decl,
        noAuth: { protocol: "PublicProtocol", contextType: "PublicOpContext" },
      },
    });
    const login = code.slice(code.indexOf("export const login"));
    expect(login.slice(0, login.indexOf("}));"))).toContain("protocol: PublicProtocol");
    expect(login).toContain("  PublicOpContext\n>");
    const getThing = code.slice(code.indexOf("export const getThing"));
    expect(getThing.slice(0, getThing.indexOf("}));"))).toContain("protocol: DefaultProtocol");
    expect(code).toContain("  PublicProtocol,\n  type PublicOpContext,\n");
  });

  test("without noAuth, the operation keeps the default protocol", () => {
    const { code } = generateService(model, { operationDecl: decl });
    expect(code).not.toContain("PublicProtocol");
    const login = code.slice(code.indexOf("export const login"));
    expect(login.slice(0, login.indexOf("}));"))).toContain("protocol: DefaultProtocol");
  });
});
