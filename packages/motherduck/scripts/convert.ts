#!/usr/bin/env -S node --conditions=bun
/**
 * convert -- turn the MotherDuck REST API OpenAPI 3.0 spec and the MCP
 * server's `tools/list` into Smithy 2.0 JSON models.
 *
 * Input:  specs/spec-mirror-motherduck/specs/openapi.json    (spec submodule)
 *         specs/spec-mirror-motherduck/specs/mcp-tools.json  (spec submodule)
 * Output: .generated-specs/motherduck.json, .generated-specs/mcp.json
 */
import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

const root = path.resolve(import.meta.dirname, "..");

interface McpTool {
  readonly name: string;
  readonly description?: string;
  readonly inputSchema?: unknown;
  readonly outputSchema?: unknown;
}

/**
 * The MCP server's `tools/list` as an OpenAPI document: one operation per
 * tool at `POST /tools/<name>`, which McpProtocol sends as a JSON-RPC
 * `tools/call`. The request body is the tool's `inputSchema` and the 200 its
 * `outputSchema`; a tool that declares none returns an untyped object.
 */
const toolsToOpenApi = (list: { readonly tools: readonly McpTool[] }) => ({
  openapi: "3.0.3",
  info: { title: "MotherDuck MCP tools", version: "1.0.0" },
  paths: Object.fromEntries(
    list.tools.map((tool) => [
      `/tools/${tool.name}`,
      {
        post: {
          operationId: tool.name.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase()),
          description: tool.description,
          requestBody: {
            required: true,
            content: { "application/json": { schema: tool.inputSchema ?? { type: "object" } } },
          },
          responses: {
            200: {
              description: "The tool's structured result.",
              content: {
                "application/json": {
                  schema: tool.outputSchema ?? { type: "object", additionalProperties: true },
                },
              },
            },
          },
        },
      },
    ]),
  ),
});

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "motherduck",
      specPath: "specs/spec-mirror-motherduck/specs/openapi.json",
    },
    {
      // The remote MCP server's tools, as its `tools/list` returns them.
      name: "mcp",
      specPath: "specs/spec-mirror-motherduck/specs/mcp-tools.json",
      preprocess: toolsToOpenApi,
      options: {
        namespace: "com.motherduck.mcp",
        serviceName: "MotherDuckMcp",
        // A failed tool has one status for every cause; `patches/mcp/`
        // types each by its message.
        statusToErrorClass: {},
        operationNames: {},
      },
    },
  ],
  options: {
    namespace: "com.motherduck.api",
    serviceName: "MotherDuck",
    // The spec's operation ids are `tag-verb` (`users-list`,
    // `ducklings-getDucklingConfigForUser`); these are their verbNoun names.
    operationNames: {
      "GET /v1/users": "listUsers",
      "POST /v1/users": "createServiceAccount",
      "DELETE /v1/users/{username}": "deleteUser",
      "GET /v1/users/{username}/tokens": "listTokens",
      "POST /v1/users/{username}/tokens": "createToken",
      "DELETE /v1/users/{username}/tokens/{token_id}": "deleteToken",
      "POST /v1/tokens/short-lived": "createShortLivedToken",
      "GET /v1/users/{username}/instances": "getDucklingConfig",
      "PUT /v1/users/{username}/instances": "setDucklingConfig",
      "GET /v1/active_accounts": "listActiveAccounts",
      "POST /v1/dives/{dive_id}/embed-session": "createDiveEmbedSession",
    },
  },
});
