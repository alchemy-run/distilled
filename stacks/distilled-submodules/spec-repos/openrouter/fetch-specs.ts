#!/usr/bin/env node
/**
 * Mirrors OpenRouter's OpenAPI document into ../specs/.
 *
 * `openrouter.ai` serves one OpenAPI 3.1 document for its whole API at
 * `/openapi.json`, the one its docs link to. It needs no credentials.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * The spec is saved to:
 *   ../specs/openapi.json
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

const OPENAPI_SPEC_URL = "https://openrouter.ai/openapi.json";
const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/openapi.json`;

mkdirSync(SPECS_DIR, { recursive: true });

async function main() {
  console.log(`Fetching ${OPENAPI_SPEC_URL}...`);

  const response = await fetch(OPENAPI_SPEC_URL, {
    headers: { "user-agent": "distilled.cloud-openrouter-spec-mirror" },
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
  if (typeof spec?.openapi !== "string" || spec.paths?.["/chat/completions"] === undefined) {
    throw new Error(`${OPENAPI_SPEC_URL} is not OpenRouter's OpenAPI document`);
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
