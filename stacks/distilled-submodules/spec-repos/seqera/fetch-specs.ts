#!/usr/bin/env node
/**
 * Mirrors the Seqera Platform API spec into ../specs/.
 *
 * Seqera publishes one OpenAPI 3.0 document, served by Seqera Cloud itself and
 * linked from https://docs.seqera.io/platform-api. The YAML is mirrored
 * verbatim; the distilled seqera generator parses it.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * The spec is saved to:
 *   ../specs/seqera-api-latest.yml
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

const SPEC_URL = "https://cloud.seqera.io/openapi/seqera-api-latest.yml";
const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/seqera-api-latest.yml`;

mkdirSync(SPECS_DIR, { recursive: true });

async function main() {
  console.log(`Fetching ${SPEC_URL}...`);

  const response = await fetch(SPEC_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${SPEC_URL}: ${response.status} ${response.statusText}`);
  }
  const text = await response.text();
  // The web app answers unknown paths with a 200 HTML page, so check the shape.
  if (!/^openapi: ["']?3\./m.test(text) || !/^paths:/m.test(text)) {
    throw new Error(`${SPEC_URL} did not return an OpenAPI 3 document`);
  }

  console.log(`Writing ${OUTPUT_PATH}...`);
  await writeFile(OUTPUT_PATH, text);

  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
