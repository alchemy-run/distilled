#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Limrun API's OpenAPI description → a Smithy JSON model in
 * .generated-specs.
 *
 * Limrun publishes no canonical OpenAPI document. Its public description is
 * the endpoint contract the official Go SDK keeps at
 * `testdata/openapi.yaml` (OpenAPI 3.0, YAML), mirrored verbatim at
 * `specs/spec-mirror-limrun/specs/openapi.yaml`. Its operations carry no
 * operationIds or tags, so the whole API is one model and one service
 * module, re-exported at the package root (`Limrun.listIosInstances`).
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
 * (`manual-specs/sts.openapi.json`) is also undescribed upstream; it shares
 * `POST /v1/access_tokens` with the JSON access-token request, so it cannot
 * live in the mirrored model.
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
import { parse as parseYaml } from "yaml";

const root = path.resolve(import.meta.dirname, "..");

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "limrun",
      specPath: "specs/spec-mirror-limrun/specs/openapi.yaml",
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
  parse: (text) => parseYaml(text),
  options: {
    namespace: "com.limrun",
    serviceName: "Limrun",
    headerParams: true,
    responseHeaders: ["ETag"],
    // Irregular names, keyed by `METHOD path`; the rest are verbNoun. Names
    // follow the official TypeScript SDK's methods where the path reads
    // otherwise (`assets.getOrCreate` is a PUT upsert by name,
    // `accessTokens.revoke`, `analytics.getInstances`).
    operationNames: {
      "PUT /v1/assets": "putAsset",
      "DELETE /v1/access_tokens/{tokenId}": "revokeAccessToken",
      "GET /v1/analytics/instances": "getInstanceAnalytics",
      "GET /v1/organizations/{organizationId}/ios_snapshots": "listIosSnapshots",
      "GET /v1/organizations/{organizationId}/ios_snapshots/{key}": "getIosSnapshot",
      "DELETE /v1/organizations/{organizationId}/ios_snapshots/{key}": "deleteIosSnapshot",
      "GET /v1/organizations/{organizationId}/xcode_snapshots": "listXcodeSnapshots",
      "GET /v1/organizations/{organizationId}/xcode_snapshots/{key}": "getXcodeSnapshot",
      "DELETE /v1/organizations/{organizationId}/xcode_snapshots/{key}": "deleteXcodeSnapshot",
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
