#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn the Sentry OpenAPI spec into a Smithy 2.0 JSON model.
 *
 * Input:  specs/spec-mirror-sentry/specs/openapi.json  (spec submodule)
 *         patches/*.patch.json  (RFC-6902 patches to the OpenAPI document)
 * Output: .generated-specs/sentry.json
 *
 * The OpenAPI→Smithy converter lives in
 * `@distilled.cloud/dev/codegen/openapi`; this script is Sentry's pipeline
 * config. `scripts/generate.ts` compiles the model into src/services.
 *
 * Sentry marks its experimental endpoints `x-sentry-experimental: true`.
 * Each one is marked `smithy.api#unstable`, so generate writes it to
 * `unstable/sentry` and the other operations to the stable `sentry` module.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

/** An endpoint Sentry marks experimental. */
const isExperimental = (op: Record<string, any>): boolean => op["x-sentry-experimental"] === true;

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "sentry",
      specPath: "specs/spec-mirror-sentry/specs/openapi.json",
    },
  ],
  // OpenAPI-document patches (v0 layout: flat patches/*.patch.json). The
  // smithy-model patch chain in generate.ts is disabled (`patchesDir: false`).
  patchesDir: "patches",
  options: {
    namespace: "com.sentry.api",
    serviceName: "Sentry",
    skipDeprecated: true,
    unstableOperation: isExperimental,
  },
});
