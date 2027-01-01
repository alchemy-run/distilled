#!/usr/bin/env -S node --conditions=bun
/**
 * convert -- the TikTok Open API v2 documentation -> one Smithy JSON model
 * in .generated-specs.
 *
 * Input:  specs/spec-mirror-tiktok/specs/_manifest.json  (+ the pages beside it)
 *         patches/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/tiktok.json
 *
 * TikTok publishes no OpenAPI document for Open API v2. The spec mirror saves
 * the structured HTML documentation pages from developers.tiktok.com, and
 * `docs-to-openapi.ts` reads their endpoint, parameter, request, and response
 * tables into one OpenAPI 3.0.3 document; the shared OpenAPI -> Smithy
 * conversion takes it from there. Where the documentation is wrong or
 * incomplete, the fix is a patch in patches/.
 */

import * as path from "node:path";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import { CONTENT_TYPE_TRAIT, convertOpenApiToSmithy } from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { docsToOpenApi } from "./docs-to-openapi.ts";

const root = path.resolve(import.meta.dirname, "..");
const MANIFEST = "specs/spec-mirror-tiktok/specs/_manifest.json";
const outDir = path.join(root, ".generated-specs");

const docs = docsToOpenApi(path.dirname(resolveSpecPath(root, MANIFEST)));
for (const warning of docs.warnings) console.log(`   ⚠️  ${warning}`);

const model = convertOpenApiToSmithy(docs.spec, {
  namespace: "com.tiktok",
  serviceName: "TikTok",
  deferNaming: true,
  // Support binary downloads (`downloadUserData`, `downloadResearchValidationTask`)
  // and multipart file uploads (`createResearchValidationTask`).
  binaryTypes: true,
  // Errors come from TikTok's error envelope (and OAuth error object), which
  // the protocol maps to typed errors in src/errors.ts even on HTTP 200.
  statusToErrorClass: {},
  // docs-to-openapi names every operation already.
  operationNaming: "as-is",
});

// Forward form-urlencoded / multipart content types onto the Smithy http trait
// so core's request builder encodes OAuth forms and file uploads directly.
for (const shape of Object.values<any>(model.shapes)) {
  if (shape?.type !== "operation") continue;
  const http = shape.traits?.["smithy.api#http"];
  const ct = shape.traits?.[CONTENT_TYPE_TRAIT];
  if (http !== undefined && (ct === "form-urlencoded" || ct === "multipart")) {
    http.contentType = ct;
  }
}

clearModels(outDir);
writeModel(path.join(outDir, "tiktok.json"), model);
const ops = Object.values<any>(model.shapes).filter((s) => s?.type === "operation").length;
console.log(`✅ tiktok: ${ops} operations -> ${outDir}`);

// One model, so its patches sit at the root of patches/.
await finalizeConvert({ root, operationNaming: "as-is" });
