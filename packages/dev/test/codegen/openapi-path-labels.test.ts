import { describe, expect, test } from "vitest";
import { convertOpenApiToSmithy } from "../../src/codegen/openapi.ts";

const convert = (parameter: Record<string, unknown>) =>
  convertOpenApiToSmithy(
    {
      openapi: "3.1.0",
      info: { title: "Objects", version: "1" },
      paths: {
        "/buckets/{bucket}/objects/{key}": {
          get: {
            operationId: "getObject",
            parameters: [
              { name: "bucket", in: "path", required: true, schema: { type: "string" } },
              { name: "key", in: "path", required: true, schema: { type: "string" }, ...parameter },
            ],
            responses: { "204": { description: "Found" } },
          },
        },
      },
    },
    { namespace: "com.example.objects", serviceName: "Objects" },
  );

const uriOf = (model: ReturnType<typeof convert>) =>
  model.shapes["com.example.objects#GetObject"].traits["smithy.api#http"].uri;

describe("a path parameter with allowReserved", () => {
  test("is a greedy label, so its `/` stays in the path", () => {
    expect(uriOf(convert({ allowReserved: true }))).toBe("/buckets/{bucket}/objects/{key+}");
  });

  test("keeps the member a required label", () => {
    const key = convert({ allowReserved: true }).shapes["com.example.objects#GetObjectRequest"]
      .members.key;
    expect(key.traits["smithy.api#httpLabel"]).toEqual({});
    expect(key.traits["smithy.api#required"]).toEqual({});
  });

  test("only that parameter is greedy; any other is a plain label", () => {
    expect(uriOf(convert({}))).toBe("/buckets/{bucket}/objects/{key}");
    expect(uriOf(convert({ allowReserved: false }))).toBe("/buckets/{bucket}/objects/{key}");
  });
});
