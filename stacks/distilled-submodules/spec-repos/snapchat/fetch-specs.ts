#!/usr/bin/env node
/**
 * Mirrors Snap's API descriptions into ../specs/.
 *
 * - Conversions API v3: the one OpenAPI document Snap publishes, kept in its
 *   official Java business SDK (github.com/Snapchat/business-sdk-v3-java),
 *   downloaded from raw.githubusercontent.com — the repository is never
 *   cloned.
 * - Marketing (Ads) API and Public Profile API: Snap documents these only as
 *   pages on developers.snap.com. Every page there has a markdown twin
 *   (`<page>.md`), and the site's `llms.txt` indexes them. Each page under
 *   `/marketing-api/Ads-API/` and `/marketing-api/Public-Profile-API/` is
 *   saved as markdown, with a `_manifest.json` listing the pages; the
 *   distilled snapchat generator turns them into an OpenAPI description.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/conversions/openapi.yaml
 *   ../specs/ads/_manifest.json             + ../specs/ads/<page>.md
 *   ../specs/public-profile/_manifest.json  + ../specs/public-profile/<page>.md
 */

import { mkdirSync, rmSync } from "fs";
import { writeFile } from "fs/promises";
import { dirname } from "path";

const SPECS_DIR = "../specs";
const DOCS_ORIGIN = "https://developers.snap.com";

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

/** Docs sections mirrored as markdown: the docs path prefix and the ../specs/ directory. */
const DOCS: ReadonlyArray<{ prefix: string; output: string }> = [
  { prefix: "/marketing-api/Ads-API/", output: "ads" },
  { prefix: "/marketing-api/Public-Profile-API/", output: "public-profile" },
];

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

const fetchText = async (url: string): Promise<string> => {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url);
    if (response.ok) return response.text();
    if (attempt >= 3 || response.status < 500) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
  }
};

const write = async (output: string, text: string) => {
  const outputPath = `${SPECS_DIR}/${output}`;
  mkdirSync(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, text);
};

async function mirrorFiles() {
  for (const file of FILES) {
    const url = rawUrl(file);
    console.log(`Fetching ${url}...`);
    const text = await fetchText(url);
    // A YAML OpenAPI document starts with its `openapi:` version and has paths.
    if (!/^openapi:\s*3\./m.test(text) || !/^paths:/m.test(text)) {
      throw new Error(`${url} is not an OpenAPI 3 document`);
    }
    await write(file.output, text);
  }
}

async function mirrorDocs() {
  const index = await fetchText(`${DOCS_ORIGIN}/llms.txt`);
  const links = [...index.matchAll(/\]\((\/[^)\s]+\.md)\)/g)]
    .map((m) => m[1]!)
    .filter((link) => !link.split("/").includes(".."));
  for (const section of DOCS) {
    const pages = [...new Set(links.filter((link) => link.startsWith(section.prefix)))].sort();
    // A gutted index would silently drop most of the API.
    if (pages.length < 5) {
      throw new Error(`llms.txt lists only ${pages.length} pages under ${section.prefix}`);
    }
    rmSync(`${SPECS_DIR}/${section.output}`, { recursive: true, force: true });
    const files: string[] = [];
    for (const page of pages) {
      const url = `${DOCS_ORIGIN}${page}`;
      console.log(`Fetching ${url}...`);
      const text = await fetchText(url);
      // A markdown twin starts with its page title; anything else is an error page.
      if (!text.startsWith("# ")) throw new Error(`${url} is not a markdown page`);
      const file = page.slice(section.prefix.length);
      await write(`${section.output}/${file}`, text.endsWith("\n") ? text : `${text}\n`);
      files.push(file);
    }
    const manifest = { source: `${DOCS_ORIGIN}${section.prefix}`, pages: files };
    await write(`${section.output}/_manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`);
  }
}

async function main() {
  await mirrorFiles();
  await mirrorDocs();
  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
