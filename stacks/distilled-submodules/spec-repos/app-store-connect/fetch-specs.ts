#!/usr/bin/env node
/**
 * Mirrors Apple's App Store Connect API OpenAPI document into ../specs/.
 *
 * Apple publishes it as a zip that holds one JSON file, linked from
 * https://developer.apple.com/documentation/appstoreconnectapi.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * The spec is saved to:
 *   ../specs/openapi.json
 */

import { execFileSync } from "child_process";
import { mkdirSync, mkdtempSync, rmSync } from "fs";
import { writeFile } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";

const SPEC_URL =
  "https://developer.apple.com/sample-code/app-store-connect/app-store-connect-openapi-specification.zip";
const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/openapi.json`;

mkdirSync(SPECS_DIR, { recursive: true });

async function main() {
  console.log(`Fetching ${SPEC_URL}...`);

  const response = await fetch(SPEC_URL, {
    headers: { "user-agent": "distilled.cloud-app-store-connect-spec-mirror" },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${SPEC_URL}: ${response.status} ${response.statusText}`);
  }

  const dir = mkdtempSync(join(tmpdir(), "app-store-connect-spec-"));
  let text: string;
  try {
    const zip = join(dir, "spec.zip");
    await writeFile(zip, new Uint8Array(await response.arrayBuffer()));
    // `-p` prints the entry, so the archive cannot choose where it is written.
    text = execFileSync("unzip", ["-p", zip, "*.json", "-x", "__MACOSX/*"], {
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
    });
  } finally {
    rmSync(dir, { recursive: true });
  }

  const spec = JSON.parse(text) as { openapi?: unknown; paths?: unknown };
  if (typeof spec.openapi !== "string" || typeof spec.paths !== "object" || spec.paths === null) {
    throw new Error(`The archive at ${SPEC_URL} does not hold an OpenAPI document`);
  }

  console.log(`Writing ${OUTPUT_PATH}...`);
  await writeFile(OUTPUT_PATH, JSON.stringify(spec, null, 2) + "\n");
  console.log(`Done! ${Object.keys(spec.paths).length} paths`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
