#!/usr/bin/env node
/**
 * Fetches bunny.net's OpenAPI documents to ../specs/.
 *
 * bunny.net lists its machine-readable descriptions in
 * https://bunny.net/docs/llms.txt ("OpenAPI Specs"). Every one is mirrored
 * except the Partner Portal API.
 *
 *   ../specs/core.json           Core platform (pull zones, storage zones, DNS, ...)
 *   ../specs/scripting.json      Edge Scripting
 *   ../specs/containers.json     Magic Containers
 *   ../specs/database.json       Bunny Database
 *   ../specs/shield.json         Bunny Shield
 *   ../specs/stream.json         Stream (video libraries)
 *   ../specs/logging.json        CDN logging
 *   ../specs/storage.json        Edge Storage (files in a storage zone)
 *   ../specs/origin-errors.json  Origin error logs
 *
 * Documents are re-serialized so a whitespace-only upstream change produces
 * no diff.
 *
 * Usage:
 *   node fetch-specs.ts
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

const SPECS_DIR = "../specs";
const CORE = "https://core-api-public-docs.b-cdn.net/docs/v3";
const DOCS = "https://bunny.net/docs/api-reference";

const SPECS: ReadonlyArray<{ readonly url: string; readonly output: string }> = [
  { url: `${CORE}/public.json`, output: "core.json" },
  { url: `${CORE}/compute.json`, output: "scripting.json" },
  { url: "https://api-mc.opsbunny.net/docs/public/swagger.json", output: "containers.json" },
  { url: "https://api.bunny.net/database/docs/private/api.json", output: "database.json" },
  { url: "https://api.bunny.net/shield/docs/v1/swagger.json", output: "shield.json" },
  {
    url: "https://video.bunnycdn.com/openapi/bunnynet-video-api.public.json",
    output: "stream.json",
  },
  { url: "https://logging.bunnycdn.com/docs/all/swagger.json", output: "logging.json" },
  { url: `${DOCS}/storage/openapi.json`, output: "storage.json" },
  { url: `${DOCS}/origin-errors/openapi.json`, output: "origin-errors.json" },
];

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

  for (const { url, output } of SPECS) {
    console.log(`Fetching ${url}...`);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }
    const doc = await response.json();
    assertOpenApi(url, doc);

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
