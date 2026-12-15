import { describe, expect, test } from "vitest";
import { convertOpenApiToSmithy } from "../../src/codegen/openapi.ts";

const model = (
  schema: unknown,
  mediaType = "multipart/form-data",
  responseSchema: unknown = { type: "string", format: "binary" },
  components: Record<string, unknown> = {},
  options: { binaryTypes?: boolean; binaryRequestBodies?: boolean } = { binaryTypes: true },
) =>
  convertOpenApiToSmithy(
    {
      openapi: "3.0.3",
      info: { title: "Binary", version: "1" },
      components,
      paths: {
        "/files": {
          post: {
            operationId: "uploadFile",
            requestBody: { content: { [mediaType]: { schema } } },
            responses: {
              "200": {
                content: {
                  "application/octet-stream": {
                    schema: responseSchema,
                  },
                },
              },
            },
          },
        },
      },
    },
    { namespace: "com.example.binary", serviceName: "Binary", ...options },
  );

describe("OpenAPI binary contracts", () => {
  for (const options of [{}, { binaryTypes: false }]) {
    test(`binary conversion preserves existing contracts with ${JSON.stringify(options)}`, () => {
      const result = model(
        {
          type: "object",
          properties: {
            zip: { type: "string", format: "binary" },
            archive: { $ref: "#/components/schemas/Archive" },
          },
        },
        "multipart/form-data",
        { $ref: "#/components/schemas/Archive" },
        { schemas: { Archive: { type: "string", format: "binary" } } },
        options,
      );
      const request = result.shapes["com.example.binary#UploadFileRequest"];
      expect(request.members.zip.target).toBe("smithy.api#String");
      expect(request.members.archive.target).toBe("smithy.api#String");
      expect(result.shapes["com.example.binary#UploadFile"].output.target).toBe("smithy.api#Unit");
      expect(result.shapes["com.example.binary#UploadFileResponse"]).toBeUndefined();
    });
  }

  test("component-referenced binary responses retain the original reference's nullability", () => {
    const result = model(
      { type: "object" },
      "application/json",
      { $ref: "#/components/schemas/Archive", nullable: true },
      { schemas: { Archive: { type: "string", format: "binary" } } },
    );
    const body = result.shapes["com.example.binary#UploadFileResponse"].members.body;
    expect(body.target).toBe("smithy.api#Blob");
    expect(body.traits["com.distilled.openapi#rawResponse"]).toEqual({});
    expect(body.traits["com.distilled.openapi#nullable"]).toEqual({});
  });

  test("multipart binary fields become blobs, not text or base64", () => {
    const result = model({
      type: "object",
      properties: {
        zip: { type: "string", format: "binary" },
        encoded: { type: "string", format: "byte" },
        environment: { type: "string" },
      },
    });
    const request = result.shapes["com.example.binary#UploadFileRequest"];
    expect(request.members.zip.target).toBe("smithy.api#Blob");
    expect(request.members.encoded.target).toBe("smithy.api#String");
    expect(request.members.environment.target).toBe("smithy.api#String");
    const response = result.shapes["com.example.binary#UploadFileResponse"];
    expect(response.members.body.target).toBe("smithy.api#Blob");
    expect(response.members.body.traits["com.distilled.openapi#rawResponse"]).toEqual({});
  });
});

describe("a request body that is the bytes", () => {
  const upload = (
    mediaType: string,
    options: { binaryTypes?: boolean; binaryRequestBodies?: boolean } = {
      binaryTypes: true,
      binaryRequestBodies: true,
    },
  ) =>
    model(
      { type: "string", format: "binary" },
      mediaType,
      { type: "object", properties: { ok: { type: "boolean" } } },
      {},
      options,
    );
  const requestOf = (result: ReturnType<typeof model>, name = "UploadFileRequest") =>
    result.shapes[`com.example.binary#${name}`];
  const httpOf = (result: ReturnType<typeof model>) =>
    result.shapes["com.example.binary#UploadFile"].traits["smithy.api#http"];

  test("becomes a blob `body` sent as its media type", () => {
    const result = upload("application/octet-stream");
    expect(requestOf(result).members.body.target).toBe("smithy.api#Blob");
    expect(requestOf(result).members.body.traits["smithy.api#httpPayload"]).toEqual({});
    expect(httpOf(result).bodyMediaType).toBe("application/octet-stream");
  });

  test("documents the `body` member with the schema's description", () => {
    const result = model(
      { type: "string", format: "binary", description: "The file's bytes." },
      "application/octet-stream",
      { type: "object", properties: { ok: { type: "boolean" } } },
      {},
      { binaryTypes: true, binaryRequestBodies: true },
    );
    expect(requestOf(result).members.body.traits["smithy.api#documentation"]).toBe(
      "The file's bytes.",
    );
    expect(
      requestOf(upload("application/octet-stream")).members.body.traits["smithy.api#documentation"],
    ).toBeUndefined();
  });

  test("keeps the media type the spec names", () => {
    expect(httpOf(upload("image/png")).bodyMediaType).toBe("image/png");
  });

  test("is `required` when the request body is", () => {
    const required = convertOpenApiToSmithy(
      {
        openapi: "3.1.0",
        info: { title: "Binary", version: "1" },
        paths: {
          "/files/{id}": {
            put: {
              operationId: "putFile",
              parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
              requestBody: {
                required: true,
                content: {
                  "application/octet-stream": { schema: { type: "string", format: "binary" } },
                },
              },
              responses: { "204": { description: "Stored" } },
            },
          },
        },
      },
      {
        namespace: "com.example.binary",
        serviceName: "Binary",
        binaryTypes: true,
        binaryRequestBodies: true,
      },
    );
    expect(
      requestOf(required, "PutFileRequest").members.body.traits["smithy.api#required"],
    ).toEqual({});
  });

  test("a media type range is sent as opaque bytes", () => {
    expect(httpOf(upload("*/*")).bodyMediaType).toBe("application/octet-stream");
  });

  test("has no body member without binaryTypes, or without binaryRequestBodies", () => {
    for (const options of [
      { binaryTypes: false, binaryRequestBodies: true },
      { binaryTypes: true },
    ]) {
      const result = upload("application/octet-stream", options);
      expect(requestOf(result)).toBeUndefined();
      expect(httpOf(result).bodyMediaType).toBeUndefined();
    }
  });
});
