#!/usr/bin/env node
/**
 * Mirrors the Rivet engine's OpenAPI spec into ../specs/.
 *
 * Only the 1 file the distilled rivet generator reads is downloaded, straight
 * from raw.githubusercontent.com — the upstream repository is never cloned.
 *
 * Each run mirrors the stable release with the highest version. Rivet still
 * patches 2.x beside 3.x, so GitHub's `releases/latest` can be the older line.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/openapi.json
 */

import { execFileSync } from "child_process";
import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

/** Upstream repository, as `<owner>/<repo>`. */
const REPO = "rivet-dev/rivet";
/** Path within {@link REPO}. */
const PATH = "engine/artifacts/openapi.json";

const SPECS_DIR = "../specs";

mkdirSync(SPECS_DIR, { recursive: true });

function highestVersionTag(): string {
  const refs = execFileSync(
    "git",
    ["ls-remote", "--tags", "--refs", `https://github.com/${REPO}.git`],
    { encoding: "utf8", timeout: 60_000 },
  );
  const tag = [...refs.matchAll(/refs\/tags\/(v\d+\.\d+\.\d+)$/gm)]
    .map(([, name]) => name!)
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .at(-1);
  if (tag === undefined) throw new Error(`No version tag in ${REPO}`);
  return tag;
}

async function main() {
  const url = `https://raw.githubusercontent.com/${REPO}/${highestVersionTag()}/${PATH}`;
  console.log(`Fetching ${url}...`);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  const spec = (await response.json()) as { openapi?: unknown; paths?: unknown };
  if (typeof spec.openapi !== "string" || spec.paths === undefined) {
    throw new Error(`${url} is not an OpenAPI document`);
  }

  const outputPath = `${SPECS_DIR}/openapi.json`;
  console.log(`Writing ${outputPath}...`);
  await writeFile(outputPath, JSON.stringify(spec, null, 2) + "\n");

  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
