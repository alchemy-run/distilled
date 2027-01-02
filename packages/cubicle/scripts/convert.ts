#!/usr/bin/env -S node --conditions=bun
/** convert — Cubicle's OpenAPI document → one Smithy model in .generated-specs. */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "cubicle",
      specPath: "specs/spec-mirror-cubicle/specs/openapi.json",
    },
  ],
  options: {
    namespace: "sh.cubicle.api",
    serviceName: "Cubicle",
    headerParams: true,
    binaryTypes: true,
    successStatuses: ["200", "201", "202", "204"],
  },
});
