#!/usr/bin/env -S node --conditions=bun
/**
 * convert -- turn the DEV (Forem) API v1 OpenAPI 3.0 spec into a Smithy 2.0 JSON model.
 *
 * Input:  specs/spec-mirror-dev-to/specs/openapi.json  (spec submodule)
 * Output: .generated-specs/dev-to.json
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "dev-to",
      specPath: "specs/spec-mirror-dev-to/specs/openapi.json",
    },
  ],
  options: {
    namespace: "to.dev.api",
    serviceName: "DevTo",
    skipDeprecated: true,
    binaryTypes: true,
    statusToErrorClass: {
      "400": "BadRequest",
      "403": "Forbidden",
      "404": "NotFound",
      "409": "Conflict",
      "422": "UnprocessableEntity",
    },
  },
});
