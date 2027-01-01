#!/usr/bin/env node
/**
 * Mirrors the Expo API descriptions into ../specs/.
 *
 * - The EAS GraphQL schema: the 1 file the `eas` generator reads, straight
 *   from raw.githubusercontent.com — the upstream repository is never cloned.
 * - The Expo Push Service reference. Expo publishes no machine-readable
 *   description of its push API (`https://exp.host/--/api/v2/push`); the only
 *   description is the guide "Send notifications with the Expo Push Service".
 *   Expo serves every docs page as Markdown too, at the page URL plus
 *   `index.md`, and the `push` generator reads that page verbatim.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/graphql.schema.json
 *   ../specs/push/sending-notifications.md
 *   ../specs/push/_manifest.json
 */

import { mkdirSync } from "fs";
import { rm, writeFile } from "fs/promises";

/** Upstream repository, as `<owner>/<repo>`. */
const REPO = "expo/eas-cli";
/** Branch (or tag/commit) to mirror. */
const REF = "main";

interface SpecFile {
  /** Path within {@link REPO}. */
  path: string;
  /** Path within ../specs/ to write it to. */
  output: string;
}

const FILES: SpecFile[] = [
  {
    path: "packages/eas-cli/graphql.schema.json",
    output: "graphql.schema.json",
  },
];

const DOCS_ORIGIN = "https://docs.expo.dev";
const PUSH_PAGES = [
  { path: "/push-notifications/sending-notifications/", file: "sending-notifications.md" },
] as const;
/** What every push page the generator reads must still contain. */
const PUSH_REQUIRED = [
  "https://exp.host/--/api/v2/push/send",
  "https://exp.host/--/api/v2/push/getReceipts",
  "### Message request format",
  "| Field |",
] as const;
const USER_AGENT =
  "Mozilla/5.0 (compatible; spec-mirror-expo-eas; +https://github.com/distilled-mirror/spec-mirror-expo-eas)";

const SPECS_DIR = "../specs";
const PUSH_DIR = `${SPECS_DIR}/push`;

mkdirSync(SPECS_DIR, { recursive: true });

/**
 * The raw URL for a path in {@link REPO}. Each segment is encoded
 * individually so paths containing characters like `(` survive the round
 * trip while the separators do not.
 */
const rawUrl = (path: string) =>
  `https://raw.githubusercontent.com/${REPO}/${REF}/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;

const fetchMarkdown = async (path: string): Promise<string> => {
  const url = `${DOCS_ORIGIN}${path}index.md`;
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, {
      headers: { "user-agent": USER_AGENT, accept: "text/markdown, text/plain" },
      signal: AbortSignal.timeout(60_000),
    });
    const text = await response.text();
    const markdown = (response.headers.get("content-type") ?? "").startsWith("text/markdown");
    if (response.ok && markdown && text.startsWith("---\n")) return text;
    if (attempt >= 3) {
      throw new Error(`${url}: ${response.status} ${response.statusText}, not a Markdown page`);
    }
    await new Promise((done) => setTimeout(done, 1000 * attempt));
  }
};

async function main() {
  for (const file of FILES) {
    const url = rawUrl(file.path);
    console.log(`Fetching ${url}...`);

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }

    const outputPath = `${SPECS_DIR}/${file.output}`;
    console.log(`Writing ${outputPath}...`);
    await writeFile(outputPath, new Uint8Array(await response.arrayBuffer()));
  }

  const pages: Array<{ url: string; file: string; markdown: string }> = [];
  for (const page of PUSH_PAGES) {
    console.log(`Fetching ${DOCS_ORIGIN}${page.path}index.md...`);
    const markdown = await fetchMarkdown(page.path);
    const missing = PUSH_REQUIRED.filter((needle) => !markdown.includes(needle));
    if (missing.length > 0) {
      throw new Error(`${DOCS_ORIGIN}${page.path}: the page no longer has ${missing.join(", ")}`);
    }
    pages.push({ url: `${DOCS_ORIGIN}${page.path}`, file: page.file, markdown });
  }
  // Replace the push payload whole, so a page Expo removed leaves the mirror too.
  await rm(PUSH_DIR, { recursive: true, force: true });
  mkdirSync(PUSH_DIR, { recursive: true });
  for (const page of pages) {
    console.log(`Writing ${PUSH_DIR}/${page.file}...`);
    await writeFile(`${PUSH_DIR}/${page.file}`, page.markdown);
  }
  const manifest = { source: DOCS_ORIGIN, pages: pages.map(({ url, file }) => ({ url, file })) };
  await writeFile(`${PUSH_DIR}/_manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`);

  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
