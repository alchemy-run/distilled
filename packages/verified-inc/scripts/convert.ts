#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Verified Inc API reference → one Smithy JSON model in
 * .generated-specs.
 *
 * Input:  specs/spec-mirror-verified-inc/specs/_manifest.json  (+ the pages
 *         under specs/api/ beside it)
 *         patches/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/verified-inc.json
 *
 * Verified Inc publishes no OpenAPI document. The spec mirror saves the
 * Markdown twin of every reference page, and `docs-to-openapi.ts` reads them
 * into one OpenAPI document (see that file for how each page is read); the
 * shared OpenAPI → Smithy conversion takes it from there. Where the
 * reference is wrong or incomplete, the fix is a patch in patches/.
 *
 * The documented Verified error codes (`OCE011`, `OCV001`) are added as
 * error shapes on the operations their family belongs to, each matched by
 * its `data.errorCode`, with the `data` members the errors page lists for
 * it.
 */

import * as path from "node:path";
import { readModel, writeModel } from "@distilled.cloud/dev/codegen/models";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { docsToOpenApi } from "./docs-to-openapi.ts";

const root = path.resolve(import.meta.dirname, "..");
const MANIFEST = "specs/spec-mirror-verified-inc/specs/_manifest.json";
const NAMESPACE = "inc.verified";
const modelPath = path.join(root, ".generated-specs", "verified-inc.json");

const docs = docsToOpenApi(path.dirname(resolveSpecPath(root, MANIFEST)));

/**
 * No operation returns the error body's `data`, so the conversion would
 * drop it. A synthetic operation that takes it keeps its shapes for the
 * error codes; it is removed again below.
 */
const TYPE_ROOT = "/__type-root/";
const ERROR_DATA = "ErrorData";
const withTypeRoot = (doc: any, name: string): any => ({
  ...doc,
  paths: {
    ...doc.paths,
    [`${TYPE_ROOT}${name}`]: {
      post: {
        operationId: name,
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: `#/components/schemas/${name}` } } },
        },
        responses: { "200": { description: "Kept" } },
      },
    },
  },
});

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "verified-inc",
      specPath: MANIFEST,
      preprocess: () => {
        for (const warning of docs.warnings) console.log(`   ⚠️  ${warning}`);
        return withTypeRoot(docs.spec, ERROR_DATA);
      },
    },
  ],
  patchesDir: false,
  finalize: false,
  options: {
    namespace: NAMESPACE,
    serviceName: "VerifiedInc",
    // Statuses map through `VerifiedIncServiceErrors`; error codes are added below.
    statusToErrorClass: {},
    // Network rules answer `201 Created`, a health batch `202 Accepted`.
    successStatuses: ["200", "201", "202", "204"],
    operationNaming: "as-is",
    operationNames: {
      "POST /v2/client/1-click": "createSessionKey",
      "GET /v2/1-click/verifications/device-ip": "getDeviceIp",
      "GET /v2/1-click/verifications/channels": "getVerificationChannels",
      "POST /v2/1-click/verifications": "createVerification",
      "POST /v2/1-click/verifications/{uuid}/deliver": "deliverVerification",
      "POST /v2/1-click/verifications/{uuid}/verify": "verifyCode",
      "GET /v2/1-click/verifications/{uuid}": "getVerification",
      "POST /v2/1-click": "createSignup",
      "GET /v2/1-click/{identityUuid}": "getSignup",
      "POST /v2/1-click/health": "createHealthLookup",
      "GET /v2/1-click/health/{healthDataUuid}": "getHealthLookup",
      "GET /v2/1-click/health/payers": "listPayers",
      "POST /v2/1-click/health/batches": "createHealthBatch",
      "GET /v2/1-click/health/batches/{batchUuid}": "getHealthBatch",
      "GET /v2/1-click/health/batches/{batchUuid}/results": "listHealthBatchResults",
      "GET /v2/settings/brand/health/network-rules": "listNetworkRules",
      "POST /v2/settings/brand/health/network-rules": "createNetworkRules",
      "GET /v2/settings/brand/health/network-rules/{uuid}": "getNetworkRule",
      "PATCH /v2/settings/brand/health/network-rules/{uuid}": "updateNetworkRule",
      "DELETE /v2/settings/brand/health/network-rules/{uuid}": "deleteNetworkRule",
      "POST /v2/settings/brand/health/network-rules/replace": "replaceNetworkRules",
    },
  },
});

const model = readModel(modelPath) as { shapes: Record<string, any> };
const operations = new Map<string, any>();
for (const shape of Object.values<any>(model.shapes)) {
  const http = shape.type === "operation" ? shape.traits?.["smithy.api#http"] : undefined;
  if (http) operations.set(`${http.method} ${http.uri}`, shape);
}
const rootId = [...operations.entries()].find(([key]) => key.includes(TYPE_ROOT))?.[1];
const rootOp = Object.keys(model.shapes).find((id) => model.shapes[id] === rootId);
if (!rootOp) throw new Error("errors: the model has no ErrorData type root");
const errorData = model.shapes[rootId.input.target];
delete model.shapes[rootOp];
delete model.shapes[rootId.input.target];
for (const shape of Object.values<any>(model.shapes)) {
  if (shape.type === "service") {
    shape.operations = shape.operations.filter((op: any) => op.target !== rootOp);
  }
}
for (const error of docs.errors) {
  const members: Record<string, any> = { message: { target: "smithy.api#String" } };
  for (const name of ["errorCode", ...error.members]) {
    const member = errorData.members?.[name];
    if (member) members[name] = { target: member.target };
    else console.log(`   ⚠️  errors.md ${error.code}: data.${name} is no member of ErrorData`);
  }
  const id = `${NAMESPACE}#${error.code}`;
  model.shapes[id] = {
    type: "structure",
    members,
    traits: {
      "smithy.api#error": "client",
      "smithy.api#documentation": [
        error.message && `\`${error.code}\`: "${error.message}".`,
        error.description,
      ]
        .filter(Boolean)
        .join("\n\n"),
      "com.distilled.openapi#errorMatchers": [{ body: { "/data/errorCode": error.code } }],
    },
  };
  for (const key of error.operations) {
    const op = operations.get(key);
    if (!op) throw new Error(`errors: ${error.code} names no operation ${key}`);
    op.errors = [...(op.errors ?? []), { target: id }];
  }
}
writeModel(
  modelPath,
  JSON.parse(
    JSON.stringify(model).replaceAll(
      `"${NAMESPACE}#${ERROR_DATA}Request`,
      `"${NAMESPACE}#${ERROR_DATA}`,
    ),
  ),
);

await finalizeConvert({
  root,
  operationNaming: "as-is",
  patchesFor: () => "",
  include: (resource) => resource === "verified-inc",
});
