import { describe, expect, test } from "vitest";
import { addBinaryContentType } from "../../src/codegen/binary-response.ts";
import { generateService, JSON_HEADER_TRAIT } from "../../src/codegen/generator.ts";
import { convertOpenApiToSmithy } from "../../src/codegen/openapi.ts";

const ns = "com.example.files";

// Shaped like Dropbox's content endpoints: the argument travels in the
// `Dropbox-API-Arg` header and the result in `Dropbox-API-Result`, each
// declared with `content: application/json` instead of `schema`.
const spec = {
  openapi: "3.0.3",
  info: { title: "Files", version: "2" },
  paths: {
    "/files/upload": {
      post: {
        operationId: "FilesUpload",
        parameters: [
          {
            name: "Dropbox-API-Arg",
            in: "header",
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/UploadArg" } } },
          },
          { name: "X-Trace", in: "header", schema: { type: "string" } },
          {
            name: "X-Note",
            in: "header",
            content: { "text/plain": { schema: { type: "object" } } },
          },
        ],
        requestBody: {
          content: { "application/octet-stream": { schema: { type: "string", format: "binary" } } },
        },
        responses: {
          "200": {
            description: "ok",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/FileMetadata" } },
            },
          },
        },
      },
    },
    "/files/download": {
      post: {
        operationId: "FilesDownload",
        responses: {
          "200": {
            description: "ok",
            headers: {
              "Dropbox-API-Result": {
                content: {
                  "application/json": { schema: { $ref: "#/components/schemas/FileMetadata" } },
                },
              },
            },
            content: {
              "application/octet-stream": { schema: { type: "string", format: "binary" } },
            },
          },
        },
      },
    },
    "/files/get_metadata": {
      post: {
        operationId: "FilesGetMetadata",
        responses: {
          "200": {
            description: "ok",
            headers: {
              "Dropbox-API-Result": {
                content: {
                  "application/json": { schema: { $ref: "#/components/schemas/FileMetadata" } },
                },
              },
              "X-Revision": { schema: { type: "string" } },
            },
            content: {
              "application/json": {
                schema: { type: "object", properties: { id: { type: "string" } } },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      UploadArg: {
        type: "object",
        required: ["path"],
        properties: { path: { type: "string" }, autorename: { type: "boolean" } },
      },
      FileMetadata: {
        type: "object",
        required: ["name"],
        properties: { name: { type: "string" }, content_hash: { type: "string" } },
      },
    },
  },
};

const convert = () =>
  convertOpenApiToSmithy(spec, {
    namespace: ns,
    serviceName: "Files",
    headerParams: true,
    binaryTypes: true,
    responseHeaders: ["Dropbox-API-Result", "X-Revision"],
  });

type Model = ReturnType<typeof convert>;
const op = (model: Model, uri: string) =>
  Object.values<any>(model.shapes).find((d) => d.traits?.["smithy.api#http"]?.uri === uri);
const membersOf = (model: Model, id: string) => model.shapes[id].members;

describe("OpenAPI JSON-encoded headers", () => {
  test("a header parameter with JSON content targets its schema and carries the trait", () => {
    const model = convert();
    const members = membersOf(model, op(model, "/files/upload").input.target);
    const arg = members.dropboxAPIArg;
    expect(arg.target).toBe(`${ns}#UploadArg`);
    expect(arg.traits["smithy.api#httpHeader"]).toBe("Dropbox-API-Arg");
    expect(arg.traits[JSON_HEADER_TRAIT]).toEqual({});
    expect(arg.traits["smithy.api#required"]).toEqual({});
  });

  test("a header parameter with a plain schema, or non-JSON content, stays a string", () => {
    const model = convert();
    const members = membersOf(model, op(model, "/files/upload").input.target);
    for (const name of ["xTrace", "xNote"]) {
      expect(members[name].target).toBe("smithy.api#String");
      expect(members[name].traits[JSON_HEADER_TRAIT]).toBeUndefined();
    }
  });

  test("a response header with JSON content sits next to a binary body", () => {
    const model = convert();
    const outputId = op(model, "/files/download").output.target;
    const members = membersOf(model, outputId);
    expect(members.body.target).toBe("smithy.api#Blob");
    expect(members.dropboxAPIResult.target).toBe(`${ns}#FileMetadata`);
    expect(members.dropboxAPIResult.traits[JSON_HEADER_TRAIT]).toEqual({});
    addBinaryContentType(model);
    expect(membersOf(model, outputId).contentType.traits["smithy.api#httpHeader"]).toBe(
      "Content-Type",
    );
  });

  test("a response header with JSON content joins a JSON body; a plain one stays a string", () => {
    const model = convert();
    const members = membersOf(model, op(model, "/files/get_metadata").output.target);
    expect(members.id.target).toBe("smithy.api#String");
    expect(members.dropboxAPIResult.target).toBe(`${ns}#FileMetadata`);
    expect(members.dropboxAPIResult.traits[JSON_HEADER_TRAIT]).toEqual({});
    expect(members.xRevision.target).toBe("smithy.api#String");
    expect(members.xRevision.traits[JSON_HEADER_TRAIT]).toBeUndefined();
  });

  test("the generator binds a JSON header with T.Header(name, { json: true })", () => {
    const { code } = generateService(convert(), {
      operationDecl: {
        contextType: "FilesContext",
        commonErrorType: "FilesError",
        commonErrorClasses: [],
        protocol: "FilesProtocol",
      },
    });
    expect(code).toContain(`T.Header("Dropbox-API-Arg", { json: true })`);
    expect(code).toContain(`T.Header("Dropbox-API-Result", { json: true })`);
    expect(code).toContain(`T.Header("X-Trace")`);
  });
});
