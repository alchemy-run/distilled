import { describe, expect, test } from "vitest";
import { convertOpenApiToSmithy } from "../../src/codegen/openapi.ts";

describe("OpenAPI request bodies", () => {
  test("follows a requestBodies $ref that points at another requestBodies entry", () => {
    // 1Password Events: AuditEventsRequest → CursorRequest → content.
    const model = convertOpenApiToSmithy(
      {
        openapi: "3.0.0",
        info: { title: "Events", version: "1" },
        components: {
          requestBodies: {
            AuditEventsRequest: { $ref: "#/components/requestBodies/CursorRequest" },
            CursorRequest: {
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: { cursor: { type: "string" } },
                  },
                },
              },
            },
          },
        },
        paths: {
          "/auditevents": {
            post: {
              operationId: "getAuditEvents",
              requestBody: { $ref: "#/components/requestBodies/AuditEventsRequest" },
              responses: { "200": { description: "ok" } },
            },
          },
        },
      },
      { namespace: "com.example.events", serviceName: "Events" },
    );
    const op = model.shapes["com.example.events#GetAuditEvents"];
    expect(op.input.target).toBe("com.example.events#GetAuditEventsRequest");
    const input = model.shapes["com.example.events#GetAuditEventsRequest"];
    expect(input.members.cursor.target).toBe("smithy.api#String");
  });

  test("adds the members of a oneOf beside base properties as optional members", () => {
    // MongoDB Atlas CloudProviderAccessRoleRequestUpdate: providerName + AWS/Azure branches.
    const model = convertOpenApiToSmithy(
      {
        openapi: "3.0.0",
        info: { title: "Atlas", version: "1" },
        components: {
          schemas: {
            Aws: {
              type: "object",
              properties: {
                providerName: { type: "string", enum: ["AWS"] },
                iamAssumedRoleArn: { type: "string" },
              },
              required: ["providerName", "iamAssumedRoleArn"],
            },
            Azure: {
              type: "object",
              properties: {
                providerName: { type: "string", enum: ["AZURE"] },
                tenantId: { type: "string" },
              },
              required: ["providerName", "tenantId"],
            },
            RoleUpdate: {
              type: "object",
              properties: { providerName: { type: "string" } },
              required: ["providerName"],
              oneOf: [{ $ref: "#/components/schemas/Aws" }, { $ref: "#/components/schemas/Azure" }],
            },
          },
        },
        paths: {
          "/roles/{roleId}": {
            patch: {
              operationId: "authorizeRole",
              parameters: [
                { name: "roleId", in: "path", required: true, schema: { type: "string" } },
              ],
              requestBody: {
                content: {
                  "application/json": { schema: { $ref: "#/components/schemas/RoleUpdate" } },
                },
              },
              responses: { "200": { description: "ok" } },
            },
          },
        },
      },
      { namespace: "com.example.atlas", serviceName: "Atlas" },
    );
    const input = model.shapes["com.example.atlas#AuthorizeRoleRequest"];
    expect(Object.keys(input.members).sort()).toEqual([
      "iamAssumedRoleArn",
      "providerName",
      "roleId",
      "tenantId",
    ]);
    // The base member keeps its own schema and required mark.
    expect(input.members.providerName.target).toBe("smithy.api#String");
    expect(input.members.providerName.traits["smithy.api#required"]).toEqual({});
    // A branch-only member is optional.
    expect(input.members.iamAssumedRoleArn.traits?.["smithy.api#required"]).toBeUndefined();
    expect(input.members.tenantId.traits?.["smithy.api#required"]).toBeUndefined();
  });
});
