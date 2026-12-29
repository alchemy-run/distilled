#!/usr/bin/env -S node --conditions=bun
/**
 * convert -- turn the Attio REST API OpenAPI 3.1 spec into a Smithy 2.0 JSON model.
 *
 * Input:  specs/spec-mirror-attio/specs/openapi.json  (spec submodule)
 * Output: .generated-specs/attio.json
 *
 * Every route shares one host, one auth scheme and one error format, so the
 * whole API is one model and one service module, re-exported at the package
 * root (`Attio.getRecord`).
 *
 * No operation has an `operationId`; `scripts/operation-names.ts` names each
 * one after its spec `summary`.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { operationNames } from "./operation-names.ts";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "attio",
      specPath: "specs/spec-mirror-attio/specs/openapi.json",
    },
  ],
  options: {
    namespace: "com.attio.api",
    serviceName: "Attio",
    skipDeprecated: true,
    binaryTypes: true,
    operationNames,
    statusToErrorClass: {
      "400": "BadRequest",
      "403": "Forbidden",
      "404": "NotFound",
      "409": "Conflict",
      "413": "PayloadTooLarge",
      "422": "UnprocessableEntity",
    },
  },
});
