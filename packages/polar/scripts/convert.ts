#!/usr/bin/env -S node --conditions=bun
import * as fs from "node:fs";
/**
 * convert — turn the Polar OpenAPI spec into a Smithy 2.0 JSON model.
 *
 * Input:  specs/spec-mirror-polar/specs/openapi.json  (spec submodule)
 *         patches/*.patch.json  (RFC-6902 patches to the OpenAPI document)
 * Output: .generated-specs/polar.json
 *
 * The OpenAPI→Smithy converter lives in
 * `@distilled.cloud/dev/codegen/openapi`; this script is Polar's pipeline
 * config. `scripts/generate.ts` compiles the model into src/services.
 */
import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { API_VERSION } from "../src/protocol.ts";

const specPath = "specs/spec-mirror-polar/specs/openapi.json";
// Requests pin `Polar-Version: API_VERSION`; the generated shapes must be
// that version's, or every response decodes against the wrong schema.
const specVersion = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, "..", specPath), "utf8"),
).info.version;
if (specVersion !== API_VERSION) {
  throw new Error(
    `The spec is Polar API ${specVersion} but src/protocol.ts pins ${API_VERSION}; update API_VERSION.`,
  );
}

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "polar",
      specPath,
    },
  ],
  // OpenAPI-document patches (flat patches/*.patch.json). The smithy-model
  // patch chain in generate.ts is disabled (`patchesDir: false`).
  patchesDir: "patches",
  options: {
    namespace: "com.polar.api",
    serviceName: "Polar",
    skipDeprecated: true,
  },
});
