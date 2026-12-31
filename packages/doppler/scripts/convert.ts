#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn Doppler's OpenAPI documents into a Smithy 2.0 JSON model.
 *
 * Input:  specs/spec-mirror-doppler/specs/{core,share,audit-api}.json  (spec submodule)
 *         patches/*.patch.json  (RFC-6902 patches to the OpenAPI document)
 * Output: .generated-specs/doppler.json
 *
 * The OpenAPI→Smithy converter lives in
 * `@distilled.cloud/dev/codegen/openapi`; this script is Doppler's pipeline
 * config. `scripts/generate.ts` compiles the model into src/services.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";

const root = path.resolve(import.meta.dirname, "..");
const SPECS = "specs/spec-mirror-doppler/specs";

/** Add the paths of another mirrored document; a path item `spec` already has wins. */
const addPaths = (spec: any, file: string): void => {
  const other = JSON.parse(fs.readFileSync(resolveSpecPath(root, `${SPECS}/${file}`), "utf8"));
  for (const [template, item] of Object.entries<any>(other.paths)) {
    spec.paths[template] = { ...item, ...spec.paths[template] };
  }
  spec.paths = Object.fromEntries(
    Object.entries(spec.paths).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
};

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "doppler",
      specPath: `${SPECS}/core.json`,
      preprocess: (spec) => {
        addPaths(spec, "share.json");
        addPaths(spec, "audit-api.json");
      },
    },
  ],
  // OpenAPI-document patches (flat patches/*.patch.json). The smithy-model
  // patch chain in generate.ts is disabled (`patchesDir: false`).
  patchesDir: "patches",
  options: {
    namespace: "com.doppler.api",
    serviceName: "Doppler",
    skipDeprecated: true,
  },
});
