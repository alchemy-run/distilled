#!/usr/bin/env node
/**
 * Mirrors the SurrealDB platform API's OpenAPI document into ../specs/.
 *
 * `api.surrealdb.com` serves ONE OpenAPI 3.0 document for its whole public
 * API (Cloud, accounts, learning, support), as YAML. The API names it itself:
 * `/.well-known/api-catalog` links it as `service-desc`, and `/llms.txt` and
 * the Swagger UI at `/docs` read it. The document needs no credentials and is
 * mirrored byte for byte.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * The spec is saved to:
 *   ../specs/public.yaml
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

const OPENAPI_SPEC_URL = "https://api.surrealdb.com/openapi/public.yaml";
const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/public.yaml`;

/**
 * Text the document must hold: an OpenAPI version, a `paths` map, and both
 * halves of the Cloud API the generator reads (dedicated instances and
 * clusters). A login page, an error body or a gutted document has none.
 */
const REQUIRED: readonly RegExp[] = [
  /^openapi: ["']?3\./m,
  /^paths:/m,
  /^ {2}["']?\/api\/cloud\/v0\/instances["']?:/m,
  /^ {2}["']?\/api\/cloud\/v0\/organizations\/\{orgID\}\/clusters["']?:/m,
];

mkdirSync(SPECS_DIR, { recursive: true });

async function main() {
  console.log(`Fetching ${OPENAPI_SPEC_URL}...`);

  const response = await fetch(OPENAPI_SPEC_URL, {
    headers: { "user-agent": "distilled.cloud-surrealdb-cloud-spec-mirror" },
  });
  if (!response.ok) {
    throw new Error(
      `Failed to fetch ${OPENAPI_SPEC_URL}: ${response.status} ${response.statusText}`,
    );
  }

  const text = await response.text();
  for (const pattern of REQUIRED) {
    if (!pattern.test(text)) {
      throw new Error(
        `${OPENAPI_SPEC_URL} is not the OpenAPI document the generator reads: no match for ${pattern}`,
      );
    }
  }

  console.log(`Writing ${OUTPUT_PATH}...`);
  await writeFile(OUTPUT_PATH, text);

  console.log(`Done! ${text.length} characters`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
