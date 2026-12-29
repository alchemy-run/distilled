#!/usr/bin/env -S node --conditions=bun
/**
 * convert -- turn the Official MCP Registry OpenAPI 3.1 spec into a Smithy 2.0 JSON model.
 *
 * Input:  specs/spec-mirror-mcp-registry/specs/openapi.json  (spec submodule)
 * Output: .generated-specs/mcp-registry.json
 *
 * The upstream spec exposes both `/v0.1/*` (current) and `/v0/*` (legacy alias)
 * paths with version suffixes in their operationIds (`-v0.1` / `-v0`).
 * `operationNames` maps `/v0.1/*` to clean verbNoun names and `/v0/*` to `*V0`.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "mcp-registry",
      specPath: "specs/spec-mirror-mcp-registry/specs/openapi.json",
    },
  ],
  options: {
    namespace: "io.modelcontextprotocol.registry",
    serviceName: "McpRegistry",
    operationNames: {
      "POST /v0.1/auth/dns": "exchangeDnsToken",
      "POST /v0.1/auth/github-at": "exchangeGithubToken",
      "POST /v0.1/auth/github-oidc": "exchangeGithubOidcToken",
      "POST /v0.1/auth/http": "exchangeHttpToken",
      "POST /v0.1/auth/oidc": "exchangeOidcToken",
      "GET /v0.1/health": "getHealth",
      "GET /v0.1/ping": "ping",
      "POST /v0.1/publish": "publishServer",
      "GET /v0.1/servers": "listServers",
      "PATCH /v0.1/servers/{serverName}/status": "updateServerAllVersionsStatus",
      "GET /v0.1/servers/{serverName}/versions": "getServerVersions",
      "GET /v0.1/servers/{serverName}/versions/{version}": "getServerVersion",
      "PUT /v0.1/servers/{serverName}/versions/{version}": "editServer",
      "PATCH /v0.1/servers/{serverName}/versions/{version}/status": "updateServerStatus",
      "POST /v0.1/validate": "validateServer",
      "GET /v0.1/version": "getVersion",
      "POST /v0/auth/dns": "exchangeDnsTokenV0",
      "POST /v0/auth/github-at": "exchangeGithubTokenV0",
      "POST /v0/auth/github-oidc": "exchangeGithubOidcTokenV0",
      "POST /v0/auth/http": "exchangeHttpTokenV0",
      "POST /v0/auth/oidc": "exchangeOidcTokenV0",
      "GET /v0/health": "getHealthV0",
      "GET /v0/ping": "pingV0",
      "POST /v0/publish": "publishServerV0",
      "GET /v0/servers": "listServersV0",
      "PATCH /v0/servers/{serverName}/status": "updateServerAllVersionsStatusV0",
      "GET /v0/servers/{serverName}/versions": "getServerVersionsV0",
      "GET /v0/servers/{serverName}/versions/{version}": "getServerVersionV0",
      "PUT /v0/servers/{serverName}/versions/{version}": "editServerV0",
      "PATCH /v0/servers/{serverName}/versions/{version}/status": "updateServerStatusV0",
      "POST /v0/validate": "validateServerV0",
      "GET /v0/version": "getVersionV0",
    },
  },
});
