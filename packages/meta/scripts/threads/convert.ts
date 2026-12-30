#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Threads API documentation → one Smithy JSON model in
 * .generated-specs.
 *
 * Input:  specs/spec-mirror-meta-threads/specs/_manifest.json  (+ the pages
 *         beside it)
 *         patches/threads/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/threads/threads.json
 *
 * Meta publishes no OpenAPI document for the Threads API. The spec mirror
 * saves the Markdown twin of every documentation page, and
 * `docs-to-openapi.ts` reads them into one OpenAPI document (see that file
 * for how each page is read); the shared OpenAPI → Smithy conversion takes
 * it from there. Where the documentation is wrong or incomplete, the fix is
 * a patch in patches/threads/.
 */

import * as path from "node:path";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import { convertOpenApiToSmithy } from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { docsToOpenApi } from "./docs-to-openapi.ts";

const root = path.resolve(import.meta.dirname, "../..");
const MANIFEST = "specs/spec-mirror-meta-threads/specs/_manifest.json";
const outDir = path.join(root, ".generated-specs", "threads");

/** Trait generate maps to `T.CommaDelimited()` (see src/threads/protocol.ts). */
export const COMMA_DELIMITED_TRAIT = "com.meta.threads#commaDelimited";

const docs = docsToOpenApi(path.dirname(resolveSpecPath(root, MANIFEST)));
for (const warning of docs.warnings) console.log(`   ⚠️  ${warning}`);

const model = convertOpenApiToSmithy(docs.spec, {
  namespace: "com.meta.threads",
  serviceName: "MetaThreads",
  deferNaming: true,
  // The documentation declares no errors: every failure is the Graph API
  // error object, which the protocol maps through core's status classes.
  statusToErrorClass: {},
  // docs-to-openapi names every operation already.
  operationNaming: "as-is",
});

// Every list goes in the query comma-separated (`children=1,2`,
// `fields=id,text`), as Meta's sample app sends `children`.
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
writeModel(path.join(outDir, "threads.json"), model);
const ops = Object.values<any>(model.shapes).filter((s) => s?.type === "operation").length;
console.log(`✅ threads: ${ops} operations, ${marked} comma-separated lists → ${outDir}`);

await finalizeConvert({
  root,
  outDir: ".generated-specs/threads",
  patchesFor: () => "threads",
  telemetry: { system: "meta-threads-api", prefix: "MetaThreads", labelNamespace: "meta_threads" },
  operationNaming: "as-is",
});
