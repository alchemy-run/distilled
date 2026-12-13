#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn the Clowder OpenAPI spec into a Smithy 2.0 JSON model.
 *
 * Input:  specs/spec-mirror-clowder/specs/openapi.json  (spec submodule)
 *         patches/*.patch.json  (RFC-6902 patches to the OpenAPI document)
 * Output: .generated-specs/clowder.json
 *
 * The OpenAPI→Smithy converter lives in
 * `@distilled.cloud/dev/codegen/openapi`; this script is Clowder's pipeline
 * config. `scripts/generate.ts` compiles the model into src/services.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "clowder",
      specPath: "specs/spec-mirror-clowder/specs/openapi.json",
    },
  ],
  // OpenAPI-document patches (flat patches/*.patch.json). The smithy-model
  // patch chain in generate.ts is disabled (`patchesDir: false`).
  patchesDir: "patches",
  options: {
    namespace: "com.clowder.api",
    serviceName: "Clowder",
    skipDeprecated: true,
    // Dotted oRPC ids: `buckets.credentials` is the one toVerbNoun can't reorder.
    operationNames: {
      "GET /buckets/{bucketId}/credentials": "getBucketCredentials",
    },
    // 412: the cluster isn't ready (still being set up, or no Kubernetes
    // credentials); 413: a Git repository over Clowder's limits. Core's status
    // map already covers the 408 a slow Git host answers, as GatewayTimeout.
    statusToErrorClass: {
      "400": "BadRequest",
      "403": "Forbidden",
      "404": "NotFound",
      "409": "Conflict",
      "412": "PreconditionFailed",
      "413": "PayloadTooLarge",
      "422": "UnprocessableEntity",
    },
  },
});
