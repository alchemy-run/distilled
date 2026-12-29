#!/usr/bin/env node
/**
 * Mirrors the Dropbox API spec into ../specs/.
 *
 * Dropbox publishes one OpenAPI 3.1 document for its HTTP API, generated
 * from its Stone definitions, in dropbox/dropbox-api-spec. Only that file
 * is downloaded, straight from raw.githubusercontent.com — the upstream
 * repository is never cloned. It is mirrored verbatim as YAML;
 * packages/dropbox/scripts/convert.ts parses it with the `yaml` package.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/openapi.yaml
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";
import YAML from "yaml";

/** Upstream repository, as `<owner>/<repo>`. */
const REPO = "dropbox/dropbox-api-spec";
/** Branch (or tag/commit) to mirror. */
const REF = "main";
/** Path within {@link REPO} of the OpenAPI document. */
const SPEC_PATH = "openapi/openapi.yaml";

const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/openapi.yaml`;

mkdirSync(SPECS_DIR, { recursive: true });

const url = `https://raw.githubusercontent.com/${REPO}/${REF}/${SPEC_PATH}`;
console.log(`Fetching ${url}...`);
const response = await fetch(url, {
  headers: { "user-agent": "distilled.cloud-dropbox-spec-mirror" },
});
if (!response.ok) {
  throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
}
const text = await response.text();

// Fail here rather than three steps later in the generator: an error page
// or a truncated download is not an API description.
const spec = YAML.parse(text) as Record<string, unknown> | null;
if (
  typeof spec?.openapi !== "string" ||
  spec.paths === null ||
  typeof spec.paths !== "object" ||
  Array.isArray(spec.paths)
) {
  throw new Error(`${url} returned a document without \`openapi\` and \`paths\``);
}

console.log(`Writing ${OUTPUT_PATH}...`);
await writeFile(OUTPUT_PATH, text);
console.log(`  ${spec.openapi} — ${Object.keys(spec.paths).length} paths`);
