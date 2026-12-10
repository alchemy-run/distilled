#!/usr/bin/env -S node --conditions=bun
/**
 * convert -- turn the MotherDuck REST API OpenAPI 3.0 spec into a Smithy 2.0
 * JSON model.
 *
 * Input:  specs/spec-mirror-motherduck/specs/openapi.json  (spec submodule)
 * Output: .generated-specs/motherduck.json
 */
import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

const root = path.resolve(import.meta.dirname, "..");

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "motherduck",
      specPath: "specs/spec-mirror-motherduck/specs/openapi.json",
    },
    {
      // The remote MCP server's tools, described by hand: the server
      // publishes no OpenAPI document (see manual-specs/mcp.openapi.json).
      name: "mcp",
      specPath: path.join(root, "manual-specs/mcp.openapi.json"),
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
