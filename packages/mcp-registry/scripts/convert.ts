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

/** The protocol sends `Authorization` from the credentials; the spec also declares it per operation. */
const dropAuthorizationHeaders = (spec: any): void => {
  for (const pathItem of Object.values<any>(spec.paths)) {
    for (const operation of Object.values<any>(pathItem)) {
      if (!Array.isArray(operation?.parameters)) continue;
      operation.parameters = operation.parameters.filter(
        (p: any) => !(p.in === "header" && p.name === "Authorization"),
      );
    }
  }
};

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "mcp-registry",
      specPath: "specs/spec-mirror-mcp-registry/specs/openapi.json",
      preprocess: dropAuthorizationHeaders,
    },
  ],
  options: {
    namespace: "io.modelcontextprotocol.registry",
    serviceName: "McpRegistry",
    headerParams: true,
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
      "POST /v0.1/admin/automation-approval": "approveSweepActions",
      "GET /v0.1/admin/automation-policy": "getAutomationPolicy",
      "POST /v0.1/admin/automation-policy": "setAutomationPolicy",
      "GET /v0.1/admin/automation-runs": "listAutomationRuns",
      "POST /v0.1/admin/automation-undo": "undoAutomation",
      "GET /v0.1/admin/endpoint-incidents": "getEndpointIncidents",
      "POST /v0.1/admin/endpoint-mode": "setEndpointMode",
      "POST /v0.1/admin/endpoint-preview": "previewEndpointWatch",
      "POST /v0.1/admin/endpoint-revoke": "revokeEndpointWatch",
      "GET /v0.1/admin/moderation-history": "getModerationHistory",
      "GET /v0.1/admin/namespace-blocks": "listNamespaceBlocks",
      "DELETE /v0.1/admin/namespace-blocks/{namespace}": "unblockNamespace",
      "PUT /v0.1/admin/namespace-blocks/{namespace}": "blockNamespace",
      "POST /v0.1/admin/package-removal": "removePackageReference",
      "GET /v0.1/admin/sweep-findings": "listSweepFindings",
      "POST /v0.1/admin/sweep-findings": "observeSweepFindings",
      "POST /v0.1/admin/sweep-findings/{id}/dismissal": "dismissSweepFinding",
      "POST /v0.1/admin/sweep-findings/{id}/review": "reviewSweepFinding",
      "GET /v0.1/admin/sweep-preview": "getSweepPreview",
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
      "POST /v0/admin/automation-approval": "approveSweepActionsV0",
      "GET /v0/admin/automation-policy": "getAutomationPolicyV0",
      "POST /v0/admin/automation-policy": "setAutomationPolicyV0",
      "GET /v0/admin/automation-runs": "listAutomationRunsV0",
      "POST /v0/admin/automation-undo": "undoAutomationV0",
      "GET /v0/admin/endpoint-incidents": "getEndpointIncidentsV0",
      "POST /v0/admin/endpoint-mode": "setEndpointModeV0",
      "POST /v0/admin/endpoint-preview": "previewEndpointWatchV0",
      "POST /v0/admin/endpoint-revoke": "revokeEndpointWatchV0",
      "GET /v0/admin/moderation-history": "getModerationHistoryV0",
      "GET /v0/admin/namespace-blocks": "listNamespaceBlocksV0",
      "DELETE /v0/admin/namespace-blocks/{namespace}": "unblockNamespaceV0",
      "PUT /v0/admin/namespace-blocks/{namespace}": "blockNamespaceV0",
      "POST /v0/admin/package-removal": "removePackageReferenceV0",
      "GET /v0/admin/sweep-findings": "listSweepFindingsV0",
      "POST /v0/admin/sweep-findings": "observeSweepFindingsV0",
      "POST /v0/admin/sweep-findings/{id}/dismissal": "dismissSweepFindingV0",
      "POST /v0/admin/sweep-findings/{id}/review": "reviewSweepFindingV0",
      "GET /v0/admin/sweep-preview": "getSweepPreviewV0",
    },
  },
});
