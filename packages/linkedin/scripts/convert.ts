#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the LinkedIn API documentation → one Smithy JSON model in
 * .generated-specs.
 *
 * Input:  specs/spec-mirror-linkedin/specs/_manifest.json  (+ the pages
 *         beside it)
 *         patches/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/linkedin.json
 *
 * LinkedIn publishes no OpenAPI document. The spec mirror saves the
 * Markdown of every documentation page, and `docs-to-openapi.ts` reads their
 * sample requests and responses into one OpenAPI document (see that file
 * for how); the shared OpenAPI → Smithy conversion takes it from there.
 * Where the documentation is wrong or incomplete, the fix is a patch in
 * patches/.
 */
import * as path from "node:path";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import { CONTENT_TYPE_TRAIT, convertOpenApiToSmithy } from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { docsToOpenApi, OAUTH_HOST } from "./docs-to-openapi.ts";

const root = path.resolve(import.meta.dirname, "..");
const MANIFEST = "specs/spec-mirror-linkedin/specs/_manifest.json";
const outDir = path.join(root, ".generated-specs");

/** Trait generate maps to `T.RestliMethod(...)` (see src/protocol.ts). */
export const RESTLI_METHOD_TRAIT = "com.linkedin#restliMethod";

const docs = docsToOpenApi(path.dirname(resolveSpecPath(root, MANIFEST)));
for (const warning of docs.warnings) console.log(`   ⚠️  ${warning}`);

const model = convertOpenApiToSmithy(docs.spec, {
  namespace: "com.linkedin",
  serviceName: "LinkedIn",
  deferNaming: true,
  // The documentation declares no errors: every failure is Rest.li's error
  // object, which the protocol maps through core's status classes.
  statusToErrorClass: {},
  // docs-to-openapi names every operation already.
  operationNaming: "as-is",
  // A create answers with the new entity's id in this header.
  responseHeaders: ["x-restli-id"],
  // The OAuth 2.0 token endpoint is on www.linkedin.com.
  servers: { [OAUTH_HOST]: "oauth" },
  successStatuses: ["200", "201", "204"],
});

// OpenAPI → Smithy keeps an operation's path only. Its request URI keeps
// the finder or action as a literal query (`/rest/posts?q=author`), and its
// `X-RestLi-Method` is a trait the protocol sends as the header. The OAuth
// token endpoint's form goes in the http trait, where core's request
// builder reads it (the converter leaves form-urlencoded to the SDK).
let methods = 0;
for (const [id, shape] of Object.entries<any>(model.shapes)) {
  if (shape?.type !== "operation") continue;
  const name = id.slice(id.indexOf("#") + 1);
  const request = docs.requests[name.charAt(0).toLowerCase() + name.slice(1)];
  if (request === undefined) throw new Error(`convert: no request for the operation ${name}`);
  const http = shape.traits["smithy.api#http"];
  http.uri = request.uri;
  if (shape.traits[CONTENT_TYPE_TRAIT] === "form-urlencoded") http.contentType = "form-urlencoded";
  if (request.method !== undefined) {
    shape.traits[RESTLI_METHOD_TRAIT] = request.method;
    methods++;
  }
}

clearModels(outDir);
writeModel(path.join(outDir, "linkedin.json"), model);
const ops = Object.values<any>(model.shapes).filter((s) => s?.type === "operation").length;
console.log(`✅ linkedin: ${ops} operations, ${methods} with an X-RestLi-Method → ${outDir}`);

// One model, so its patches sit at the root of patches/.
await finalizeConvert({ root, operationNaming: "as-is", patchesFor: () => "" });
