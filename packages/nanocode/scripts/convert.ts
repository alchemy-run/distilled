#!/usr/bin/env -S node --conditions=bun
// Nanocode publishes no API description for its runner: every operation and shape is a patch in patches/.

import * as path from "node:path";
import { writeModel } from "@distilled.cloud/dev/codegen/models";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";

const root = path.resolve(import.meta.dirname, "..");

writeModel(path.join(root, ".generated-specs", "nanocode.json"), {
  smithy: "2.0",
  metadata: {
    suppressions: [{ id: "HttpUriConflict", namespace: "*" }],
  },
  shapes: {
    "xyz.nanocode.api#Nanocode": {
      type: "service",
      version: "1.0",
      operations: [],
      traits: {
        "smithy.api#title": "Nanocode runner",
      },
    },
  },
});

await finalizeConvert({ root, operationNaming: "as-is" });
