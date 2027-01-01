#!/usr/bin/env -S node --conditions=bun
/**
 * convert -- turn the RunReveal OpenAPI 3.0 spec into a Smithy 2.0 JSON model.
 *
 * Input:  specs/spec-mirror-runreveal/specs/openapi.json  (spec submodule)
 * Output: .generated-specs/runreveal.json
 *
 * Every route shares one host, one auth scheme and one error format, so the
 * whole API is one model and one service module, re-exported at the package
 * root (`RunReveal.listSources`).
 *
 * No operation has an `operationId`; `scripts/operation-names.ts` names each
 * one after the Go handler its summary names.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { operationNames } from "./operation-names.ts";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "runreveal",
      specPath: "specs/spec-mirror-runreveal/specs/openapi.json",
    },
  ],
  options: {
    namespace: "com.runreveal.api",
    serviceName: "RunReveal",
    operationNames,
    // Every operation lists the same 400/401/403/500 `{ error }` responses.
    statusToErrorClass: {},
  },
});
