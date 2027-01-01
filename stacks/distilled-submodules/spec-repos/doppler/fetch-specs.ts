#!/usr/bin/env node
/**
 * Fetches Doppler's OpenAPI documents to ../specs/.
 *
 * Doppler's docs host one document per API and list them in
 * https://docs.doppler.com/.well-known/api-catalog.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * The specs are saved to:
 *   ../specs/core.json       the main REST API
 *   ../specs/share.json      secret sharing links
 *   ../specs/audit-api.json  the audit API
 */

import { mkdir, rm, writeFile } from "fs/promises";

const SPECS_DIR = "../specs";

const SPECS = {
  "core.json": "https://docs.doppler.com/openapi/core.json",
  "share.json": "https://docs.doppler.com/openapi/share.json",
  "audit-api.json": "https://docs.doppler.com/openapi/audit-api.json",
};

async function fetchSpec(url: string): Promise<Record<string, any>> {
  console.log(`Fetching ${url}...`);
  const response = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "distilled.cloud-doppler-spec-mirror" },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  const spec = (await response.json()) as Record<string, any>;
  if (typeof spec.openapi !== "string" || Object.keys(spec.paths ?? {}).length === 0) {
    throw new Error(`${url} returned JSON without \`openapi\`/\`paths\``);
  }
  // Operations whose IDs reduce to one name are numbered in document order.
  spec.paths = Object.fromEntries(
    Object.entries(spec.paths).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
  return spec;
}

async function main() {
  const specs: Array<readonly [file: string, spec: Record<string, any>]> = [];
  for (const [file, url] of Object.entries(SPECS)) specs.push([file, await fetchSpec(url)]);

  await rm(SPECS_DIR, { recursive: true, force: true });
  await mkdir(SPECS_DIR, { recursive: true });
  for (const [file, spec] of specs) {
    await writeFile(`${SPECS_DIR}/${file}`, JSON.stringify(spec, null, 2) + "\n");
    console.log(`  ${file}: OpenAPI ${spec.openapi}, ${Object.keys(spec.paths).length} paths`);
  }
  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
