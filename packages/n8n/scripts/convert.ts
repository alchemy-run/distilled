#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn the n8n Public API's OpenAPI document into a Smithy 2.0
 * JSON model.
 *
 * Input:  specs/spec-mirror-n8n/specs/openapi.yml  (spec submodule)
 *         patches/*.json  (RFC-6902 ops on the Smithy model, upstream names)
 * Output: .generated-specs/n8n.json
 *
 * n8n publishes one bundled document, the one its API reference renders; the
 * mirror keeps it as YAML, parsed here with the `yaml` package. Every
 * instance (n8n Cloud or self-hosted) serves the API at
 * `<instance>/api/v1`: the base URL comes from the credentials.
 *
 * The OpenAPI→Smithy converter lives in `@distilled.cloud/dev/codegen/openapi`;
 * `scripts/generate.ts` compiles the model into src/services.
 */
import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { parse as parseYaml } from "yaml";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "n8n",
      specPath: "specs/spec-mirror-n8n/specs/openapi.yml",
    },
  ],
  parse: (text) => parseYaml(text),
  patchesDir: "patches",
  options: {
    namespace: "io.n8n.api",
    serviceName: "N8n",
    skipDeprecated: true,
  },
});
