#!/usr/bin/env node
/**
 * Fetches Gusto's OpenAPI documents to ../specs/.
 *
 * Gusto's docs host one document per product and API version. VERSION is the
 * version `@distilled.cloud/gusto` sends as `X-Gusto-API-Version`; change it
 * together with `DEFAULT_API_VERSION` in packages/gusto/src/credentials.ts.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * The specs are saved to:
 *   ../specs/embedded-payroll.json
 *   ../specs/app-integrations.json
 */

import { mkdir, rm, writeFile } from "fs/promises";

const SPECS_DIR = "../specs";

const VERSION = "2026-06-15";

const SPECS = {
  "embedded-payroll.json": `https://docs.gusto.com/embedded-payroll/v${VERSION}/openapi/gusto-api.json`,
  "app-integrations.json": `https://docs.gusto.com/app-integrations/v${VERSION}/openapi/gusto-api.json`,
};

async function fetchSpec(url: string): Promise<Record<string, any>> {
  console.log(`Fetching ${url}...`);
  const response = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "distilled.cloud-gusto-spec-mirror" },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  const spec = (await response.json()) as Record<string, any>;
  if (typeof spec.openapi !== "string" || Object.keys(spec.paths ?? {}).length === 0) {
    throw new Error(`${url} returned JSON without \`openapi\`/\`paths\``);
  }
  if (spec.info?.version !== VERSION) {
    throw new Error(`${url} describes version ${spec.info?.version}, expected ${VERSION}`);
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
