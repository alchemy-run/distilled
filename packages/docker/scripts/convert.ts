#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn the Docker Engine Swagger 2.0 spec into a Smithy 2.0 JSON
 * model.
 *
 * Input:  specs/spec-mirror-docker/specs/swagger.json  (spec submodule)
 *         patches/*.patch.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/docker.json
 *
 * The OpenAPI→Smithy converter lives in
 * `@distilled.cloud/dev/codegen/openapi`; this script is Docker's pipeline
 * config. `scripts/generate.ts` compiles the model into src/services.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "docker",
      specPath: "specs/spec-mirror-docker/specs/swagger.json",
    },
  ],
  // Apply the Smithy patches before the deferred operation renames.
  patchesDir: "patches",
  options: {
    namespace: "com.docker.engine",
    serviceName: "Docker",
    skipDeprecated: true,
    // X-Registry-Auth / X-Registry-Config are real per-call inputs, not
    // protocol-level headers.
    headerParams: true,
    binaryTypes: true,
    // ContainerArchiveInfo describes the path without downloading its tar.
    extraHttpMethods: ["head"],
  },
});
