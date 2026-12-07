import { describe, expect, test } from "vitest";
import { convertOpenApiToSmithy, ERROR_MATCHERS_TRAIT } from "../../src/codegen/openapi.ts";

const ns = "com.example.apps";

const tagged = (tag: string, description?: string) => ({
  type: "object",
  properties: {
    _tag: { type: "string", enum: [tag] },
    message: { type: "string" },
  },
  required: ["_tag", "message"],
  ...(description ? { description } : {}),
});

const json = (schema: unknown) => ({
  description: "error",
  content: { "application/json": { schema } },
});

const spec = {
  openapi: "3.1.0",
  info: { title: "Apps", version: "1" },
  paths: {
    "/apps/{app}": {
      get: {
        operationId: "apps.get",
        parameters: [{ name: "app", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          "200": json({ type: "object", properties: { id: { type: "string" } } }),
          "401": json({ $ref: "#/components/schemas/UnauthorizedEncoded" }),
          "404": json({ $ref: "#/components/schemas/AppNotFoundEncoded" }),
        },
      },
      delete: {
        operationId: "apps.remove",
        parameters: [{ name: "app", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          "204": { description: "Success" },
          "404": json({ $ref: "#/components/schemas/AppNotFoundEncoded" }),
          "409": json({
            anyOf: [
              { $ref: "#/components/schemas/AppWebhooksActiveEncoded" },
              { type: "object", properties: { _tag: { const: "AppWorkflowsActive" } } },
            ],
          }),
          "422": json({
            anyOf: [
              { $ref: "#/components/schemas/AppNotFoundEncoded" },
              { type: "object", properties: { reason: { type: "string" } } },
            ],
          }),
        },
      },
    },
  },
  components: {
    schemas: {
      UnauthorizedEncoded: tagged("Unauthorized"),
      AppNotFoundEncoded: tagged("AppNotFound", "The app does not exist."),
      AppWebhooksActiveEncoded: tagged("AppWebhooksActive"),
    },
  },
};

const convert = (errorDiscriminator?: string, defaultErrorStatuses?: string[]) =>
  convertOpenApiToSmithy(spec, {
    namespace: ns,
    serviceName: "Apps",
    ...(errorDiscriminator === undefined ? {} : { errorDiscriminator }),
    ...(defaultErrorStatuses === undefined ? {} : { defaultErrorStatuses }),
  });

const errorsOf = (model: ReturnType<typeof convert>, method: "GET" | "DELETE") =>
  Object.values(model.shapes)
    .find((s) => s.type === "operation" && s.traits?.["smithy.api#http"]?.method === method)
    .errors.map((e: { target: string }) => e.target);

describe("errorDiscriminator", () => {
  test("without it, errors stay status classes", () => {
    const model = convert();
    expect(errorsOf(model, "DELETE")).toEqual([
      `${ns}#NotFound`,
      `${ns}#Conflict`,
      `${ns}#UnprocessableEntity`,
    ]);
    expect(model.shapes[`${ns}#AppNotFound`]).toBeUndefined();
  });

  test("each discriminated branch becomes its own class", () => {
    const model = convert("_tag");
    expect(errorsOf(model, "GET")).toEqual([`${ns}#AppNotFound`]);
    expect(errorsOf(model, "DELETE")).toEqual([
      `${ns}#AppNotFound`,
      `${ns}#AppWebhooksActive`,
      `${ns}#AppWorkflowsActive`,
      `${ns}#UnprocessableEntity`,
    ]);
  });

  test("a class matches its value on every status that declares it", () => {
    const shape = convert("_tag").shapes[`${ns}#AppNotFound`];
    expect(shape.members).toEqual({ message: { target: "smithy.api#String" } });
    expect(shape.traits["smithy.api#error"]).toBe("client");
    expect(shape.traits["smithy.api#httpError"]).toBe(404);
    expect(shape.traits["smithy.api#documentation"]).toBe("The app does not exist.");
    expect(shape.traits[ERROR_MATCHERS_TRAIT]).toEqual([
      { status: 404, body: { "/_tag": "AppNotFound" } },
      { status: 422, body: { "/_tag": "AppNotFound" } },
    ]);
  });

  test("default error statuses stay skipped unless cleared", () => {
    expect(convert("_tag").shapes[`${ns}#Unauthorized`]).toBeUndefined();
    const model = convert("_tag", []);
    expect(errorsOf(model, "GET")).toEqual([`${ns}#Unauthorized`, `${ns}#AppNotFound`]);
    expect(model.shapes[`${ns}#Unauthorized`].traits[ERROR_MATCHERS_TRAIT]).toEqual([
      { status: 401, body: { "/_tag": "Unauthorized" } },
    ]);
  });

  test("a value that cannot be its own shape name fails the convert", () => {
    const clash = {
      ...spec,
      components: {
        schemas: { ...spec.components.schemas, AppNotFoundEncoded: tagged("app-not-found") },
      },
    };
    expect(() =>
      convertOpenApiToSmithy(clash, {
        namespace: ns,
        serviceName: "Apps",
        errorDiscriminator: "_tag",
      }),
    ).toThrow(/not a free shape name/);
  });
});
