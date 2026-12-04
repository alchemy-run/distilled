#!/usr/bin/env node
/**
 * Mirrors the n8n Public API OpenAPI document into ../specs/.
 *
 * n8n builds the document from its Public API routes at release time
 * (`packages/cli`, `pnpm run build:data`) and publishes it with its own
 * "Util: Publish API Schema" workflow
 * (n8n-io/n8n `.github/workflows/util-publish-api-schema.yml`) to the
 * Cloudflare Pages project `n8n-openapi`, at `/v1/openapi.yml` on the
 * `stable` branch. The API reference on docs.n8n.io loads this URL. The
 * repository holds only a skeleton of it (`paths: {}`), so the published
 * file is the complete description.
 *
 * The document is downloaded verbatim, as YAML.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * The spec is saved to:
 *   ../specs/openapi.yml
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

const OPENAPI_SPEC_URL = "https://n8n-openapi-dfb.pages.dev/v1/openapi.yml";
const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/openapi.yml`;

mkdirSync(SPECS_DIR, { recursive: true });

async function main() {
  console.log(`Fetching ${OPENAPI_SPEC_URL}...`);

  const response = await fetch(OPENAPI_SPEC_URL, {
    headers: { "user-agent": "distilled.cloud-n8n-spec-mirror" },
  });
  if (!response.ok) {
    throw new Error(
      `Failed to fetch ${OPENAPI_SPEC_URL}: ${response.status} ${response.statusText}`,
    );
  }
  const text = await response.text();

  // Fail here rather than three steps later in the generator: an error page
  // or the repository's skeleton (`paths: {}`) is not the full document.
  if (!/^openapi:\s*["']?3\./m.test(text) || !/^paths:\s*$/m.test(text)) {
    throw new Error(
      `${OPENAPI_SPEC_URL} has no top-level \`openapi: 3.x\` and non-empty \`paths\`: not the n8n Public API document`,
    );
  }

  console.log(`Writing ${OUTPUT_PATH}...`);
  await writeFile(OUTPUT_PATH, text);

  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
