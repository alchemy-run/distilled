import { describe, expect, test } from "vitest";
import { generateService } from "../../src/codegen/generator.ts";
import {
  isIdempotencyKeyHeader,
  markIdempotencyKeyHeaders,
} from "../../src/codegen/idempotency.ts";
import { convertOpenApiToSmithy } from "../../src/codegen/openapi.ts";

const ns = "com.example.orders";

const spec = {
  openapi: "3.0.3",
  info: { title: "Orders", version: "1" },
  paths: {
    "/orders": {
      post: {
        operationId: "OrdersCreate",
        parameters: [
          { name: "Idempotency-Key", in: "header", required: true, schema: { type: "string" } },
          { name: "X-Idempotency-Key", in: "header", schema: { type: "string" } },
          { name: "X-Neon-Idempotency-Key", in: "header", schema: { type: "string" } },
          { name: "X-Trace", in: "header", schema: { type: "string" } },
          { name: "Authorization", in: "header", schema: { type: "string" } },
        ],
        responses: { "201": { description: "created" } },
      },
    },
    "/orders/{id}/refund": {
      post: {
        operationId: "OrdersRefund",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "idempotency-key", in: "header", schema: { type: "string" } },
        ],
        responses: { "200": { description: "ok" } },
      },
    },
  },
};

const convert = (headerParams?: boolean) =>
  convertOpenApiToSmithy(spec, {
    namespace: ns,
    serviceName: "Orders",
    ...(headerParams === undefined ? {} : { headerParams }),
  });

type Model = ReturnType<typeof convert>;
const op = (model: Model, uri: string) =>
  Object.values<any>(model.shapes).find((d) => d.traits?.["smithy.api#http"]?.uri === uri);
const membersOf = (model: Model, id: string) => model.shapes[id].members;

describe("isIdempotencyKeyHeader", () => {
  test.each(["Idempotency-Key", "idempotency-key", "X-Idempotency-Key", "X-Neon-Idempotency-Key"])(
    "%s is an idempotency key",
    (name) => expect(isIdempotencyKeyHeader(name)).toBe(true),
  );

  test.each(["X-Trace", "Authorization", "Idempotency-Token", "X-Idempotency-Key-Extra"])(
    "%s is not an idempotency key",
    (name) => expect(isIdempotencyKeyHeader(name)).toBe(false),
  );
});

describe("OpenAPI idempotency-key headers", () => {
  test("are kept when headerParams is off; other headers are still dropped", () => {
    const model = convert();
    const members = membersOf(model, op(model, "/orders").input.target);
    expect(Object.keys(members).sort()).toEqual([
      "idempotencyKey",
      "xIdempotencyKey",
      "xNeonIdempotencyKey",
    ]);
    expect(members.idempotencyKey.traits["smithy.api#httpHeader"]).toBe("Idempotency-Key");
    expect(members.xIdempotencyKey.traits["smithy.api#httpHeader"]).toBe("X-Idempotency-Key");
    expect(members.xNeonIdempotencyKey.traits["smithy.api#httpHeader"]).toBe(
      "X-Neon-Idempotency-Key",
    );
    expect(members.idempotencyKey.traits["smithy.api#required"]).toEqual({});
    expect(members.xTrace).toBeUndefined();
    expect(members.authorization).toBeUndefined();

    const refund = membersOf(model, op(model, "/orders/{id}/refund").input.target);
    expect(refund.idempotencyKey.traits["smithy.api#httpHeader"]).toBe("idempotency-key");
  });

  test("headerParams: true still emits every declared header", () => {
    const model = convert(true);
    const members = membersOf(model, op(model, "/orders").input.target);
    expect(members.xTrace.traits["smithy.api#httpHeader"]).toBe("X-Trace");
    expect(members.authorization.traits["smithy.api#httpHeader"]).toBe("Authorization");
  });

  test("markIdempotencyKeyHeaders marks idempotency-key headers, not other headers", () => {
    const model = convert(true);
    expect(markIdempotencyKeyHeaders(model)).toBe(4);
    const members = membersOf(model, op(model, "/orders").input.target);
    for (const name of ["idempotencyKey", "xIdempotencyKey", "xNeonIdempotencyKey"]) {
      expect(members[name].traits["smithy.api#idempotencyToken"]).toEqual({});
    }
    expect(members.xTrace.traits["smithy.api#idempotencyToken"]).toBeUndefined();
    expect(members.authorization.traits["smithy.api#idempotencyToken"]).toBeUndefined();
    const refund = membersOf(model, op(model, "/orders/{id}/refund").input.target);
    expect(refund.idempotencyKey.traits["smithy.api#idempotencyToken"]).toEqual({});
    expect(markIdempotencyKeyHeaders(model)).toBe(0);
  });

  test("a response header named Idempotency-Key is not marked as a token", () => {
    const withResponseHeader = {
      ...spec,
      paths: {
        ...spec.paths,
        "/orders/{id}": {
          get: {
            operationId: "OrdersGet",
            parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
            responses: {
              "200": {
                description: "ok",
                headers: { "Idempotency-Key": { schema: { type: "string" } } },
              },
            },
          },
        },
      },
    };
    const model = convertOpenApiToSmithy(withResponseHeader, {
      namespace: ns,
      serviceName: "Orders",
      responseHeaders: ["Idempotency-Key"],
    });
    expect(markIdempotencyKeyHeaders(model)).toBe(4);
    const output = membersOf(model, op(model, "/orders/{id}").output.target);
    expect(output.idempotencyKey.traits["smithy.api#httpHeader"]).toBe("Idempotency-Key");
    expect(output.idempotencyKey.traits["smithy.api#idempotencyToken"]).toBeUndefined();
  });

  test("the generator emits T.IdempotencyToken() and makes a required key optional", () => {
    const model = convert();
    markIdempotencyKeyHeaders(model);
    const { code } = generateService(model, {
      operationDecl: {
        contextType: "OrdersContext",
        commonErrorType: "OrdersError",
        commonErrorClasses: [],
        protocol: "OrdersProtocol",
      },
    });
    expect(code).toContain(
      '"idempotencyKey": S.optional(S.String.pipe(T.Header("Idempotency-Key"), T.IdempotencyToken()))',
    );
    expect(code).toContain(
      '"xIdempotencyKey": S.optional(S.String.pipe(T.Header("X-Idempotency-Key"), T.IdempotencyToken()))',
    );
    expect(code).toContain(
      '"xNeonIdempotencyKey": S.optional(S.String.pipe(T.Header("X-Neon-Idempotency-Key"), T.IdempotencyToken()))',
    );
    expect(code).toContain("idempotencyKey?: string | undefined;");
  });
});
