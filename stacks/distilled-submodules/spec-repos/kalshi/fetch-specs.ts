#!/usr/bin/env node
/**
 * Fetches Kalshi's REST OpenAPI documents to ../specs/.
 *
 * Kalshi publishes its API descriptions on docs.kalshi.com as the source of
 * truth for its own clients:
 *
 *   ../specs/openapi.yaml        Trade API v2 (event contracts)
 *   ../specs/perps_openapi.yaml  Perpetuals / margin (same /trade-api/v2 base)
 *
 * Both are written verbatim. The AsyncAPI (WebSocket) document is not
 * mirrored: the generator reads only the REST documents.
 *
 * Usage:
 *   node fetch-specs.ts
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";
import YAML from "yaml";

const SPECS_DIR = "../specs";
const DOCS = "https://docs.kalshi.com";

const SPECS: ReadonlyArray<string> = ["openapi.yaml", "perps_openapi.yaml"];

function assertOpenApi(url: string, doc: any) {
  if (typeof doc?.openapi !== "string" || typeof doc.paths !== "object" || doc.paths === null) {
    throw new Error(`${url} returned a document without \`openapi\`/\`paths\``);
  }
  if (Object.keys(doc.paths).length === 0) {
    throw new Error(`${url} returned an OpenAPI document with no paths`);
  }
}

async function main() {
  mkdirSync(SPECS_DIR, { recursive: true });

  for (const file of SPECS) {
    const url = `${DOCS}/${file}`;
    console.log(`Fetching ${url}...`);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }
    const text = await response.text();
    assertOpenApi(url, YAML.parse(text));

    const outputPath = `${SPECS_DIR}/${file}`;
    console.log(`Writing ${outputPath}...`);
    await writeFile(outputPath, text);
  }

  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
