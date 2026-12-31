#!/usr/bin/env node
/**
 * Mirrors Keenable's OpenAPI document into ../specs/.
 *
 * `api.keenable.ai` serves one OpenAPI 3.0 document for its whole public API
 * at `/openapi.json`; the reference at https://docs.keenable.ai/api-reference
 * is a copy of it, which can be a version behind. The document needs no
 * credentials.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * The spec is saved to:
 *   ../specs/openapi.json
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

const OPENAPI_SPEC_URL = "https://api.keenable.ai/openapi.json";
const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/openapi.json`;

mkdirSync(SPECS_DIR, { recursive: true });

async function main() {
  console.log(`Fetching ${OPENAPI_SPEC_URL}...`);

  const response = await fetch(OPENAPI_SPEC_URL, {
    headers: { "user-agent": "distilled.cloud-keenable-spec-mirror" },
  });
  if (!response.ok) {
    throw new Error(
      `Failed to fetch ${OPENAPI_SPEC_URL}: ${response.status} ${response.statusText}`,
    );
  }

  const spec = (await response.json()) as {
    openapi?: unknown;
    paths?: Record<string, unknown>;
  };

  // An error body is valid JSON too.
  if (typeof spec?.openapi !== "string" || spec.paths?.["/v1/search"] === undefined) {
    throw new Error(`${OPENAPI_SPEC_URL} is not Keenable's OpenAPI document`);
  }

  console.log(
    `Writing ${OUTPUT_PATH} (OpenAPI ${spec.openapi}, ${Object.keys(spec.paths).length} paths)...`,
  );
  await writeFile(OUTPUT_PATH, JSON.stringify(spec, null, 2) + "\n");

  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
