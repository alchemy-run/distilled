#!/usr/bin/env -S node --conditions=bun
/**
 * convert -- the X Ads API v12 documentation -> one Smithy JSON model in
 * .generated-specs/ads.
 *
 * Input:  specs/spec-mirror-x/specs/ads/_manifest.json (+ the pages beside it)
 *         patches/ads/*.json (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/ads/ads.json
 *
 * X publishes no OpenAPI document for the Ads API v12. The spec mirror saves
 * the Markdown twin of every documentation page, and `docs-to-openapi.ts`
 * reads them into one OpenAPI 3.1 document; the shared OpenAPI -> Smithy
 * conversion takes it from there. Where the documentation is wrong or
 * incomplete, the fix is a patch in patches/.
 */

import * as path from "node:path";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import { convertOpenApiToSmithy } from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { docsToOpenApi } from "./docs-to-openapi.ts";

const root = path.resolve(import.meta.dirname, "../..");
const MANIFEST = "specs/spec-mirror-x/specs/ads/_manifest.json";
const outDir = path.join(root, ".generated-specs", "ads");

/** Trait generate maps to `T.CommaDelimited()` (see src/traits.ts). */
export const COMMA_DELIMITED_TRAIT = "com.x.ads#commaDelimited";

const docs = docsToOpenApi(path.dirname(resolveSpecPath(root, MANIFEST)));
for (const warning of docs.warnings) console.log(`   warning: ${warning}`);

const model = convertOpenApiToSmithy(docs.spec, {
  namespace: "com.x.ads",
  serviceName: "XAds",
  deferNaming: true,
  binaryTypes: true,
  headerParams: true,
  // Error responses follow the uniform X Ads `{ errors: [{ code, message, ... }] }`
  // envelope handled by `XAdsProtocol` and `XAdsServiceErrors`.
  statusToErrorClass: {},
  // docs-to-openapi assigns clean verbNoun operationIds directly.
  operationNaming: "as-is",
});

// Mark every list query parameter as comma-delimited (`campaign_ids=a,b`,
// `metric_groups=ENGAGEMENT,BILLING`).
let marked = 0;
for (const shape of Object.values<any>(model.shapes)) {
  if (shape?.type !== "operation" || shape.input?.target === undefined) continue;
  const input = model.shapes[shape.input.target];
  for (const member of Object.values<any>(input?.members ?? {})) {
    if (typeof member.traits?.["smithy.api#httpQuery"] !== "string") continue;
    if (model.shapes[member.target]?.type !== "list") continue;
    member.traits[COMMA_DELIMITED_TRAIT] = {};
    marked++;
  }
}

clearModels(outDir);
writeModel(path.join(outDir, "ads.json"), model);
const ops = Object.values<any>(model.shapes).filter((s) => s?.type === "operation").length;
console.log(`ads: ${ops} operations, ${marked} comma-separated query lists -> ${outDir}`);

await finalizeConvert({
  root,
  outDir: ".generated-specs/ads",
  patchesDir: "patches/ads",
  operationNaming: "as-is",
  telemetry: { system: "x-ads-api", prefix: "XAds", labelNamespace: "x_ads" },
});
