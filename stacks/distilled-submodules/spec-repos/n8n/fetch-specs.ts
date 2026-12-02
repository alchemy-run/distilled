#!/usr/bin/env node
/**
 * Fetches the n8n Public API OpenAPI spec to ../specs/.
 *
 * n8n publishes ONE bundled OpenAPI 3.0 document, as YAML: the file its own
 * API reference (https://docs.n8n.io/api/api-reference/) renders. n8n's
 * repository holds only the skeleton of it
 * (`packages/cli/src/public-api/v1/openapi.yml`, with `paths: {}`); the paths
 * and components are generated from the API's routes at build time, so the
 * hosted file is the only complete description. It is mirrored verbatim, and
 * `packages/n8n/scripts/convert.ts` parses it with `yaml`.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * The spec is saved to:
 *   ../specs/openapi.yml
 */

const OPENAPI_SPEC_URL = "https://n8n-openapi-dfb.pages.dev/v1/openapi.yml";
const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/openapi.yml`;

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

mkdirSync(SPECS_DIR, { recursive: true });

async function main() {
  console.log(`Fetching OpenAPI spec from ${OPENAPI_SPEC_URL}...`);

  const response = await fetch(OPENAPI_SPEC_URL, {
    headers: { "user-agent": "distilled.cloud-n8n-spec-mirror" },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch OpenAPI spec: ${response.status} ${response.statusText}`);
  }

  const text = await response.text();

  // Fail here rather than three steps later in the generator: an error page
  // or a gutted response is still text, but it is not an OpenAPI document
  // with paths.
  const pathCount = (text.match(/^ {2}\/\S*:$/gm) ?? []).length;
  if (!/^openapi: /m.test(text) || !/^paths:$/m.test(text) || pathCount === 0) {
    throw new Error(
      `${OPENAPI_SPEC_URL} returned no \`openapi\` document with paths — not the n8n Public API spec`,
    );
  }

  console.log(`Writing spec to ${OUTPUT_PATH}...`);
  await writeFile(OUTPUT_PATH, text.endsWith("\n") ? text : `${text}\n`);

  console.log(`Done! ${pathCount} paths`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
