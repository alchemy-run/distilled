#!/usr/bin/env node
/**
 * Mirrors LINE's OpenAPI documents into ../specs/.
 *
 * LINE publishes one OpenAPI 3.0 document per API in line/line-openapi, the
 * source its official SDKs are generated from. Only the documents the
 * distilled line generator reads are downloaded, verbatim, straight from
 * raw.githubusercontent.com — the upstream repository is never cloned.
 *
 * Left out: `webhook.yml` (the webhook event objects, served by no API) and
 * `module-attach.yml` (a partner endpoint on manager.line.biz with HTTP Basic
 * auth).
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/<name>.yml
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

/** Upstream repository, as `<owner>/<repo>`. */
const REPO = "line/line-openapi";
/** Branch (or tag/commit) to mirror. */
const REF = "main";

/** The documents, by file name (the same in the repository and in ../specs/). */
const FILES: ReadonlyArray<string> = [
  "messaging-api.yml",
  "channel-access-token.yml",
  "insight.yml",
  "manage-audience.yml",
  "liff.yml",
  "module.yml",
  "shop.yml",
];

const SPECS_DIR = "../specs";

mkdirSync(SPECS_DIR, { recursive: true });

const rawUrl = (path: string) =>
  `https://raw.githubusercontent.com/${REPO}/${REF}/${encodeURIComponent(path)}`;

async function main() {
  for (const file of FILES) {
    const url = rawUrl(file);
    console.log(`Fetching ${url}...`);

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }
    const text = await response.text();

    // Fail here rather than three steps later in the generator: an error
    // page or a gutted response is not an OpenAPI 3 document.
    if (!/^openapi:\s*["']?3\./m.test(text) || !/^paths:/m.test(text)) {
      throw new Error(
        `${url} has no top-level \`openapi: 3.x\` and \`paths\`: not an OpenAPI document`,
      );
    }

    const outputPath = `${SPECS_DIR}/${file}`;
    console.log(`Writing ${outputPath}...`);
    await writeFile(outputPath, text);
  }

  console.log(`Done! ${FILES.length} OpenAPI documents`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
