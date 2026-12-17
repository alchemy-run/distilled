#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn the Hostinger OpenAPI spec into a Smithy 2.0 JSON model.
 *
 * Input:  specs/spec-mirror-hostinger/specs/openapi.json  (spec submodule)
 *         patches/*.patch.json  (RFC-6902 patches to the OpenAPI document)
 * Output: .generated-specs/hostinger.json
 *
 * The OpenAPI→Smithy converter lives in
 * `@distilled.cloud/dev/codegen/openapi`; this script is Hostinger's
 * pipeline config. `scripts/generate.ts` compiles the model into src/services.
 *
 * An operation with `x-scalar-stability: experimental` is marked
 * `smithy.api#unstable`, so generate writes it to
 * src/unstable-services/hostinger.ts
 * (`@distilled.cloud/hostinger/unstable/hostinger`).
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "hostinger",
      specPath: "specs/spec-mirror-hostinger/specs/openapi.json",
    },
  ],
  // OpenAPI-document patches (v0 layout: flat patches/*.patch.json). The
  // smithy-model patch chain in generate.ts is disabled (`patchesDir: false`).
  patchesDir: "patches",
  options: {
    namespace: "com.hostinger.api",
    serviceName: "Hostinger",
    skipDeprecated: true,
    // Queued operations (WordPress core update, maintenance mode) answer
    // `202 Accepted` with a `job_id` body.
    successStatuses: ["200", "201", "202", "204"],
    unstableOperation: (op) => op["x-scalar-stability"] === "experimental",
  },
});
