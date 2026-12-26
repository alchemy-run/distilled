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

describe("errorClassNames: pascal", () => {
  const reasoned = (reason: string) => ({
    type: "object",
    properties: { reason: { type: "string", const: reason }, error: { type: "string" } },
    required: ["reason", "error"],
  });
  const kebab = {
    openapi: "3.1.0",
    info: { title: "Apps", version: "1" },
    paths: {
      "/apps/{app}/routes": {
        put: {
          operationId: "putRoutes",
          parameters: [{ name: "app", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": json({ type: "object", properties: { ok: { type: "boolean" } } }),
            "403": json({
              oneOf: [
                { $ref: "#/components/schemas/ErrorForbidden" },
                { $ref: "#/components/schemas/ErrorHostNotYours" },
              ],
            }),
            "409": json({ $ref: "#/components/schemas/ErrorRouteTaken" }),
            "400": json({
              oneOf: [
                { $ref: "#/components/schemas/ErrorConflict" },
                { type: "object", properties: { message: { type: "string" } } },
              ],
            }),
          },
        },
        delete: {
          operationId: "deleteRoutes",
          parameters: [{ name: "app", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "204": { description: "Gone" },
            "409": json({ $ref: "#/components/schemas/ErrorRouteTaken" }),
            "422": json({ $ref: "#/components/schemas/ErrorRouteTaken" }),
          },
        },
      },
    },
    components: {
      schemas: {
        ErrorForbidden: reasoned("forbidden"),
        ErrorHostNotYours: { ...reasoned("host-not-yours"), description: "Not the team's." },
        ErrorRouteTaken: reasoned("route-taken"),
        ErrorConflict: reasoned("conflict"),
      },
    },
  };
  const convertKebab = (options: object = {}) =>
    convertOpenApiToSmithy(kebab, {
      namespace: ns,
      serviceName: "Apps",
      errorDiscriminator: "reason",
      errorClassNames: "pascal",
      ...options,
    });
  const put = (model: ReturnType<typeof convertKebab>) =>
    Object.values(model.shapes).find(
      (s) => s.type === "operation" && s.traits?.["smithy.api#http"]?.method === "PUT",
    );

  test("a kebab-case value is a PascalCase class that still matches the value as sent", () => {
    const model = convertKebab();
    const shape = model.shapes[`${ns}#HostNotYours`];
    expect(shape.traits["smithy.api#documentation"]).toBe("Not the team's.");
    expect(shape.traits["smithy.api#httpError"]).toBe(403);
    expect(shape.traits[ERROR_MATCHERS_TRAIT]).toEqual([
      { status: 403, body: { "/reason": "host-not-yours" } },
    ]);
    expect(model.shapes[`${ns}#RouteTaken`].traits[ERROR_MATCHERS_TRAIT]).toEqual([
      { status: 409, body: { "/reason": "route-taken" } },
      { status: 422, body: { "/reason": "route-taken" } },
    ]);
  });

  test("a value whose class is a status class gets no class of its own: its branch keeps the status's class", () => {
    const model = convertKebab();
    const targets = put(model).errors.map((e: { target: string }) => e.target);
    // 400: a `conflict` value is not `Conflict`, the branch is the 400's `BadRequest`.
    // 403: `forbidden` is the plain 403 `Forbidden`, beside the typed `HostNotYours`.
    expect(targets).toEqual([
      `${ns}#BadRequest`,
      `${ns}#HostNotYours`,
      `${ns}#Forbidden`,
      `${ns}#RouteTaken`,
    ]);
    expect(model.shapes[`${ns}#Forbidden`].traits[ERROR_MATCHERS_TRAIT]).toEqual([{ status: 403 }]);
    expect(model.shapes[`${ns}#BadRequest`].traits[ERROR_MATCHERS_TRAIT]).toEqual([
      { status: 400 },
    ]);
    expect(model.shapes[`${ns}#Conflict`]).toBeUndefined();
  });

  test("the default still refuses a value that is not its own shape name", () => {
    expect(() => convertKebab({ errorClassNames: undefined })).toThrow(/not a free shape name/);
  });
});

describe("x-retryable", () => {
  const reasonBody = (reason: string, retryable?: boolean) => ({
    type: "object",
    ...(retryable === undefined ? {} : { "x-retryable": retryable }),
    properties: { error: { type: "string" }, reason: { type: "string", enum: [reason] } },
    required: ["error", "reason"],
  });
  const model = convertOpenApiToSmithy(
    {
      openapi: "3.1.0",
      info: { title: "Apps", version: "1" },
      paths: {
        "/apps": {
          get: {
            operationId: "apps.list",
            responses: {
              "200": json({ type: "object", properties: { id: { type: "string" } } }),
              "404": json(reasonBody("app-missing", false)),
              "502": json({
                oneOf: [reasonBody("agent-error", true), reasonBody("write-unknown")],
              }),
            },
          },
        },
      },
    },
    { namespace: ns, serviceName: "Apps", errorDiscriminator: "reason", errorClassNames: "pascal" },
  );
  const retryable = (name: string) => model.shapes[`${ns}#${name}`].traits["smithy.api#retryable"];

  test("marks the class of a variant whose schema carries x-retryable: true", () => {
    expect(retryable("AgentError")).toEqual({});
  });

  test("leaves variants without the mark, or with x-retryable: false, unmarked", () => {
    expect(retryable("WriteUnknown")).toBeUndefined();
    expect(retryable("AppMissing")).toBeUndefined();
  });
});
