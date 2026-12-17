#!/usr/bin/env node
/**
 * Fetches Verified's two API descriptions to ../specs/.
 *
 * Verified documents its APIs at https://docs.verified.eu/:
 *
 *   ../specs/esign.json   eSign API (envelopes, documents, recipients).
 *                         Swagger 2.0, the "Resources" reference of the
 *                         "eSign API Documentation" Stoplight project
 *                         (its Export button).
 *   ../specs/aml.json     AML API v3 (projects, persons, assessments,
 *                         forms, workflows). OpenAPI 3.0, linked as
 *                         "OpenAPI References" from the "AML Documentation"
 *                         project and served by the API itself.
 *
 * Both are re-serialized so a whitespace-only upstream change produces no
 * diff.
 *
 * Usage:
 *   node fetch-specs.ts
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

const SPECS_DIR = "../specs";

const SPECS: ReadonlyArray<{ readonly url: string; readonly output: string }> = [
  {
    url: "https://stoplight.io/api/v1/projects/verified/api-documentation/nodes/reference/openapi.json?fromExportButton=true&snapshotType=http_service",
    output: "esign.json",
  },
  { url: "https://app.verified.eu/api/aml/v1/openapi.json", output: "aml.json" },
];

function assertDescription(url: string, doc: any) {
  const version = doc?.openapi ?? doc?.swagger;
  if (typeof version !== "string" || typeof doc.paths !== "object" || doc.paths === null) {
    throw new Error(`${url} returned a document without \`openapi\`/\`swagger\` and \`paths\``);
  }
  if (Object.keys(doc.paths).length === 0) {
    throw new Error(`${url} returned an API description with no paths`);
  }
}

async function main() {
  mkdirSync(SPECS_DIR, { recursive: true });

  for (const { url, output } of SPECS) {
    console.log(`Fetching ${url}...`);
    const response = await fetch(url, { headers: { accept: "application/json" } });
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }
    const doc = JSON.parse(await response.text());
    assertDescription(url, doc);

    const outputPath = `${SPECS_DIR}/${output}`;
    console.log(`Writing ${outputPath}...`);
    await writeFile(outputPath, JSON.stringify(doc, null, 2) + "\n");
  }

  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
