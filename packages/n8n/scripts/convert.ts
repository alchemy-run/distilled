#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the n8n Public API OpenAPI document → a Smithy JSON model in
 * .generated-specs.
 *
 * n8n publishes one OpenAPI 3.0 document for its Public API, built from the
 * API routes on each release and served at
 * `https://n8n-openapi-dfb.pages.dev/v1/openapi.yml` (the document the API
 * reference on docs.n8n.io loads). The mirror keeps it as YAML, parsed here
 * with the `yaml` package. Every route sits under `{instance}/api/v1`, takes
 * the `X-N8N-API-KEY` header and answers errors as `{ message }`, so the
 * whole API is one model and one service module, re-exported at the package
 * root (`N8n.getWorkflows`).
 *
 * Patches: patches/*.json (Smithy ops on upstream names), applied by
 * finalizeConvert.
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
    namespace: "com.n8n",
    serviceName: "N8n",
    // A credential here is a reference, never a secret: `extendsCredential`
    // on a workflow node names a credential type (`oAuth2Api`), and an
    // import's `bindings.credentials` maps source to target credential ids.
    // The secrets in a credential's `data` are marked by patches/sensitive.json.
    notSecretNouns: ["credential", "credentials"],
    // `Idempotency-Key` on the POST routes is a per-call input.
    headerParams: true,
    // `exportPackage` answers an `application/gzip` archive; the package
    // imports send one as a multipart file part.
    binaryTypes: true,
    // `cancelTestRun` answers 202 Accepted.
    successStatuses: ["200", "201", "202", "204"],
  },
});
