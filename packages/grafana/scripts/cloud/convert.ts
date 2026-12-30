#!/usr/bin/env -S node --conditions=bun
/**
 * convert -- turn the grafana.com ("GCOM") OpenAPI 3.0 spec into a Smithy 2.0
 * JSON model.
 *
 * Input:  specs/spec-mirror-grafana-cloud/specs/openapi.json  (spec submodule)
 *         patches/cloud/*.patch.json  (RFC-6902 patches to the model)
 * Output: .generated-specs/cloud/cloud.json
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";

const root = path.resolve(import.meta.dirname, "../..");
const outDir = ".generated-specs/cloud";

await runOpenApiConvert({
  root,
  outDir,
  finalize: false,
  specs: [
    {
      name: "cloud",
      specPath: "specs/spec-mirror-grafana-cloud/specs/openapi.json",
    },
  ],
  options: {
    namespace: "com.grafana.cloud",
    serviceName: "GrafanaCloud",
    // verbNoun names for ids the heuristic leaves as they are: `get*` on a
    // collection is `list*`, `post*` is `create*`/`update*`, and the `/v1/stacks`
    // ids drop their `V1` suffix (the deprecated unversioned ops are skipped).
    operationNames: {
      "GET /instances": "listInstances",
      "GET /instances/{instanceId}/plugins": "listInstancePlugins",
      "GET /instances/{instanceId}/users": "listInstanceUsers",
      "POST /instances/{instanceId}/api/serviceaccounts": "createInstanceServiceAccount",
      "GET /instances/{instanceId}/api/serviceaccounts/search": "searchInstanceServiceAccounts",
      "GET /instances/{instanceId}/api/serviceaccounts/{serviceAccountId}/tokens":
        "listInstanceServiceAccountTokens",
      "POST /instances/{instanceId}/api/serviceaccounts/{serviceAccountId}/tokens":
        "createInstanceServiceAccountToken",
      "GET /org-stack-regions": "listOrgStackRegions",
      "GET /orgs/{orgSlug}/instances": "listOrgInstances",
      "GET /orgs/{slugOrId}/members": "listOrgMembers",
      "GET /stack-regions": "listStackRegions",
      "GET /v1/accesspolicies": "listAccessPolicies",
      "POST /v1/accesspolicies": "createAccessPolicy",
      "GET /v1/accesspolicies/config": "getAccessPoliciesConfig",
      "POST /v1/accesspolicies/{id}": "updateAccessPolicy",
      "GET /v1/tokens": "listTokens",
      "GET /v1/stacks": "listStacks",
      "POST /v1/stacks": "createStack",
      "POST /v1/stacks/checkUrl": "checkStackSlug",
      "GET /v1/stacks/{idOrSlug}": "getStack",
      "POST /v1/stacks/{idOrSlug}": "updateStack",
      "DELETE /v1/stacks/{idOrSlug}": "deleteStack",
      "GET /v1/stacks/{idOrSlug}/connections": "getStackConnections",
      "GET /v1/stacks/{idOrSlug}/readiness": "checkStackReadiness",
    },
  },
});

await finalizeConvert({
  root,
  outDir,
  patchesFor: () => "cloud",
  telemetry: {
    system: "grafana-cloud-api",
    prefix: "GrafanaCloud",
    labelNamespace: "grafana_cloud",
  },
});
