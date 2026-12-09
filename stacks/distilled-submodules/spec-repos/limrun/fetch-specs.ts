#!/usr/bin/env node
/**
 * Mirrors the Limrun API spec into ../specs/.
 *
 * Limrun publishes no canonical OpenAPI document. The public description of
 * its control-plane API is the endpoint contract the official Go SDK keeps
 * at `testdata/openapi.yaml` in limrun-inc/go-sdk. Only that file is
 * downloaded, straight from raw.githubusercontent.com — the upstream
 * repository is never cloned.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * The spec is saved to:
 *   ../specs/openapi.yaml
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

/** Upstream repository, as `<owner>/<repo>`. */
const REPO = "limrun-inc/go-sdk";
/** Branch (or tag/commit) to mirror. */
const REF = "main";
/** Path within {@link REPO}. */
const PATH = "testdata/openapi.yaml";

const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/openapi.yaml`;

mkdirSync(SPECS_DIR, { recursive: true });

async function main() {
  const url = `https://raw.githubusercontent.com/${REPO}/${REF}/${PATH}`;
  console.log(`Fetching ${url}...`);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }

  const text = await response.text();

  if (!/^openapi: ['"]?3\./m.test(text) || !/^paths:/m.test(text)) {
    throw new Error(`${url} returned a body without top-level \`openapi\`/\`paths\``);
  }

  console.log(`Writing ${OUTPUT_PATH}...`);
  await writeFile(OUTPUT_PATH, text.endsWith("\n") ? text : `${text}\n`);

  console.log(`Done! ${text.match(/^  \/\S+:$/gm)?.length ?? 0} paths`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
