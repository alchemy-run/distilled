#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn the Doppler OpenAPI spec into a Smithy 2.0 JSON model.
 *
 * Input:  specs/spec-mirror-doppler/specs/openapi.json  (spec submodule)
 *         patches/*.patch.json  (Smithy model patches)
 * Output: .generated-specs/doppler.json
 *
 * The OpenAPI→Smithy converter lives in
 * `@distilled.cloud/dev/codegen/openapi`; this script is Doppler's pipeline
 * config. `scripts/generate.ts` compiles the model into src/services.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "doppler",
      specPath: "specs/spec-mirror-doppler/specs/openapi.json",
    },
  ],
  // Apply Smithy model patches before operation renaming. Generation uses
  // this converted model without reapplying the patches.
  patchesDir: "patches",
  options: {
    namespace: "com.doppler.api",
    serviceName: "Doppler",
    skipDeprecated: true,
  },
});
