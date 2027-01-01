#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Limrun API's OpenAPI description → a Smithy JSON model in
 * .generated-specs.
 *
 * Limrun publishes its OpenAPI 3.0 description at
 * https://limrun.com/openapi.json, mirrored verbatim at
 * `specs/spec-mirror-limrun/specs/openapi.json`. The whole API is one model
 * and one service module, re-exported at the package root
 * (`Limrun.listIosInstances`).
 *
 * Header parameters are on because instance updates require `If-Match`,
 * and the `ETag` response header is surfaced on instance gets so a caller
 * has the value to send. The access-token host, pagination and sensitive
 * members are patches in `patches/limrun/`.
 *
 * The macOS guest API (exec and files inside a running macOS instance, at
 * the instance's `status.apiUrl`) has no published description. It is
 * described by hand in `manual-specs/macos.openapi.json` and converted to its
 * own model and module (`macos`); its typed errors and binary upload body are
 * patches in `patches/macos/`.
 *
 * The token service's workload-identity exchange
 * (`manual-specs/sts.openapi.json`) shares `POST /v1/access_tokens` with the
 * JSON access-token request, which the mirrored model keeps, and it takes no
 * API key, so it is its own model.
 *
 * The messages of a macOS instance's signaling and tunnel WebSockets are
 * listed in `manual-specs/<name>.messages.json` and become a model each, with
 * its patches in `patches/<name>/`.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { convertMessagesToSmithy } from "@distilled.cloud/dev/codegen/messages";
import { writeModel } from "@distilled.cloud/dev/codegen/models";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";

const root = path.resolve(import.meta.dirname, "..");

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "limrun",
      specPath: "specs/spec-mirror-limrun/specs/openapi.json",
    },
    {
      name: "macos",
      specPath: path.join(root, "manual-specs/macos.openapi.json"),
      options: {
        namespace: "com.limrun.macos",
        serviceName: "LimrunMacos",
        headerParams: false,
        binaryTypes: true,
        // Guest errors share one status across causes (404 for a missing
        // execution, file, or instance); `patches/macos/` types each.
        statusToErrorClass: {},
        operationNames: {},
      },
    },
    {
      name: "sts",
      specPath: path.join(root, "manual-specs/sts.openapi.json"),
      options: {
        namespace: "com.limrun.sts",
        serviceName: "LimrunSts",
        headerParams: false,
        statusToErrorClass: {},
        operationNames: {},
      },
    },
  ],
  options: {
    namespace: "com.limrun",
    serviceName: "Limrun",
    headerParams: true,
    responseHeaders: ["ETag"],
    // Keyed by `METHOD path`. The spec's ids carry a `V1` suffix on some
    // routes, `Organization` on every organization route, and `IOS`/`MacOS`;
    // these leave the three out.
    operationNames: {
      "DELETE /v1/access_tokens": "revokeCurrentAccessToken",
      "DELETE /v1/access_tokens/{tokenId}": "revokeAccessToken",
      "GET /v1/analytics/instances": "getInstanceAnalytics",
      "GET /v1/whoami": "getWhoAmI",
      "PUT /v1/assets": "putAsset",
      "POST /v1/assets/{assetId}/multipart/abort": "abortAssetMultipartUpload",
      "POST /v1/assets/{assetId}/multipart/complete": "completeAssetMultipartUpload",
      "GET /v1/android_instances": "listAndroidInstances",
      "POST /v1/android_instances": "createAndroidInstance",
      "GET /v1/android_instances/{id}": "getAndroidInstance",
      "PATCH /v1/android_instances/{id}": "updateAndroidInstance",
      "DELETE /v1/android_instances/{id}": "deleteAndroidInstance",
      "GET /v1/ios_instances": "listIosInstances",
      "POST /v1/ios_instances": "createIosInstance",
      "GET /v1/ios_instances/{id}": "getIosInstance",
      "PATCH /v1/ios_instances/{id}": "updateIosInstance",
      "DELETE /v1/ios_instances/{id}": "deleteIosInstance",
      "GET /v1/ios_instances/{id}/session_artifacts": "listIosInstanceSessionArtifacts",
      "GET /v1/ios_instances/{id}/snapshot": "getIosInstanceSnapshot",
      "POST /v1/ios_instances/{id}/device_state/ready": "completeIosInstanceDeviceStatePreparation",
      "GET /v1/macos_instances": "listMacosInstances",
      "POST /v1/macos_instances": "createMacosInstance",
      "GET /v1/macos_instances/{id}": "getMacosInstance",
      "PATCH /v1/macos_instances/{id}": "updateMacosInstance",
      "DELETE /v1/macos_instances/{id}": "deleteMacosInstance",
      "GET /v1/macos_instances/{id}/session_artifacts": "listMacosInstanceSessionArtifacts",
      "GET /v1/macos_instances/{id}/snapshot": "getMacosInstanceSnapshot",
      "PUT /v1/gradle_instances/{id}/snapshot": "putGradleInstanceSnapshot",
      "PUT /v1/xcode_instances/{id}/cache": "putXcodeInstanceCache",
      "GET /v1/xcode_instances/{id}/bazel_build_logs": "listXcodeInstanceBazelBuildLogs",
      "GET /v1/organizations/{organizationId}/gradle_snapshots": "listGradleSnapshots",
      "GET /v1/organizations/{organizationId}/gradle_snapshots/{key}": "getGradleSnapshot",
      "DELETE /v1/organizations/{organizationId}/gradle_snapshots/{key}": "deleteGradleSnapshot",
      "GET /v1/organizations/{organizationId}/ios_snapshots": "listIosSnapshots",
      "GET /v1/organizations/{organizationId}/ios_snapshots/{key}": "getIosSnapshot",
      "DELETE /v1/organizations/{organizationId}/ios_snapshots/{key}": "deleteIosSnapshot",
      "GET /v1/organizations/{organizationId}/xcode_snapshots": "listXcodeSnapshots",
      "GET /v1/organizations/{organizationId}/xcode_snapshots/{key}": "getXcodeSnapshot",
      "DELETE /v1/organizations/{organizationId}/xcode_snapshots/{key}": "deleteXcodeSnapshot",
      "GET /v1/organizations/{organizationId}/secrets": "listSecrets",
      "GET /v1/organizations/{organizationId}/secrets/{secretId}": "getSecret",
      "DELETE /v1/organizations/{organizationId}/secrets/{secretId}": "deleteSecret",
      "GET /v1/organizations/{organizationId}/node_pools": "listNodePools",
      "POST /v1/organizations/{organizationId}/node_pools": "createNodePool",
      "PATCH /v1/organizations/{organizationId}/node_pools/{id}": "updateNodePool",
      "DELETE /v1/organizations/{organizationId}/node_pools/{id}": "deleteNodePool",
      "GET /v1/organizations/{organizationId}/proxies": "listProxies",
      "POST /v1/organizations/{organizationId}/proxies": "createProxy",
      "PATCH /v1/organizations/{organizationId}/proxies/{id}": "updateProxy",
      "DELETE /v1/organizations/{organizationId}/proxies/{id}": "deleteProxy",
      "GET /v1/organizations/{organizationId}/tunnels": "listTunnels",
      "POST /v1/organizations/{organizationId}/tunnels": "createTunnel",
      "PATCH /v1/organizations/{organizationId}/tunnels/{id}": "updateTunnel",
      "DELETE /v1/organizations/{organizationId}/tunnels/{id}": "deleteTunnel",
      "POST /v1/organizations/{organizationId}/tunnels/{id}/token": "rotateTunnelToken",
    },
  },
});

const MESSAGES = {
  signaling: { namespace: "com.limrun.signaling", serviceName: "LimrunSignaling" },
  tunnel: { namespace: "com.limrun.tunnel", serviceName: "LimrunTunnel" },
} as const;

for (const [name, options] of Object.entries(MESSAGES)) {
  const document = fs.readFileSync(path.join(root, `manual-specs/${name}.messages.json`), "utf8");
  writeModel(
    path.join(root, `.generated-specs/${name}.json`),
    convertMessagesToSmithy(JSON.parse(document), options),
  );
}
await finalizeConvert({ root, include: (resource) => resource in MESSAGES });
