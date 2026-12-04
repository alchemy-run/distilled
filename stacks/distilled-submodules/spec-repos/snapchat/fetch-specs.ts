#!/usr/bin/env node
/**
 * Mirrors Snap's API specs into ../specs/.
 *
 * Snap publishes one machine-readable API description: the Conversions API
 * v3 OpenAPI document, kept in its official Java business SDK
 * (github.com/Snapchat/business-sdk-v3-java). The Marketing (Ads) API and
 * the Public Profile API are documented only as HTML pages.
 *
 * Only the file the distilled snapchat generator reads is downloaded, straight
 * from raw.githubusercontent.com — the upstream repository is never cloned.
 * Each Snap API gets its own directory under ../specs/, one per service of
 * the package.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/conversions/openapi.yaml
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";
import { dirname } from "path";

interface SpecFile {
  /** Upstream repository, as `<owner>/<repo>`. */
  repo: string;
  /** Branch (or tag/commit) to mirror. */
  ref: string;
  /** Path within {@link repo}. */
  path: string;
  /** Path within ../specs/ to write it to. */
  output: string;
}

const FILES: SpecFile[] = [
  {
    repo: "Snapchat/business-sdk-v3-java",
    ref: "main",
    path: "api/openapi.yaml",
    output: "conversions/openapi.yaml",
  },
];

const SPECS_DIR = "../specs";

/**
 * The raw URL for a path in a repository. Each segment is encoded
 * individually so paths containing characters like `(` survive the round
 * trip while the separators do not.
 */
const rawUrl = (file: SpecFile) =>
  `https://raw.githubusercontent.com/${file.repo}/${file.ref}/${file.path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;

async function main() {
  for (const file of FILES) {
    const url = rawUrl(file);
    console.log(`Fetching ${url}...`);

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }
    const text = await response.text();
    // A YAML OpenAPI document starts with its `openapi:` version and has paths.
    if (!/^openapi:\s*3\./m.test(text) || !/^paths:/m.test(text)) {
      throw new Error(`${url} is not an OpenAPI 3 document`);
    }

    const outputPath = `${SPECS_DIR}/${file.output}`;
    mkdirSync(dirname(outputPath), { recursive: true });
    console.log(`Writing ${outputPath}...`);
    await writeFile(outputPath, text);
  }

  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
