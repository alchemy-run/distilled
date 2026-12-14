#!/usr/bin/env node
/**
 * Fetch the Expo Push Service reference into ../specs as Markdown.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Expo publishes no machine-readable description of its push API
 * (`https://exp.host/--/api/v2/push`): no OpenAPI document, no JSON schema.
 * The only description is the guide "Send notifications with the Expo Push
 * Service" (https://docs.expo.dev/push-notifications/sending-notifications/):
 * its endpoints, the request and response formats, the message field table
 * and the errors. Expo serves every docs page as Markdown too, at the page
 * URL plus `index.md`. The `@distilled.cloud/expo-push` generator reads that
 * page (`packages/expo-push/scripts/docs-to-openapi.ts`).
 *
 * The page is written verbatim:
 *   page: https://docs.expo.dev/push-notifications/sending-notifications/
 *   file: ../specs/push-notifications/sending-notifications.md
 *
 * `../specs/_manifest.json` lists the page with its file.
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const ORIGIN = "https://docs.expo.dev";
const PAGES = ["/push-notifications/sending-notifications/"] as const;
const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");
const USER_AGENT =
  "Mozilla/5.0 (compatible; spec-mirror-expo-push; +https://github.com/distilled-mirror/spec-mirror-expo-push)";

/** What every page the generator reads must still contain. */
const REQUIRED = [
  "https://exp.host/--/api/v2/push/send",
  "https://exp.host/--/api/v2/push/getReceipts",
  "### Message request format",
  "| Field |",
] as const;

const fetchMarkdown = async (path: string): Promise<string> => {
  const url = `${ORIGIN}${path}index.md`;
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, {
      headers: { "user-agent": USER_AGENT, accept: "text/markdown, text/plain" },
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

const main = async () => {
  const pages: Array<{ readonly url: string; readonly file: string }> = [];
  const texts = new Map<string, string>();
  for (const path of PAGES) {
    const markdown = await fetchMarkdown(path);
    const missing = REQUIRED.filter((needle) => !markdown.includes(needle));
    if (missing.length > 0) {
      throw new Error(`${ORIGIN}${path}: the page no longer has ${missing.join(", ")}`);
    }
    const file = `${path.replace(/^\/|\/$/g, "")}.md`;
    pages.push({ url: `${ORIGIN}${path}`, file });
    texts.set(file, markdown);
  }

  // Replace the payload whole, so a page Expo removed leaves the mirror too.
  await rm(SPECS_DIR, { recursive: true, force: true });
  for (const { file } of pages) {
    const target = join(SPECS_DIR, file);
    await mkdir(resolve(target, ".."), { recursive: true });
    await writeFile(target, texts.get(file)!);
  }
  await writeFile(
    join(SPECS_DIR, "_manifest.json"),
    `${JSON.stringify({ source: ORIGIN, pages }, null, 2)}\n`,
  );
  console.log(`wrote ${pages.length} page(s) to ${SPECS_DIR}`);
};

await main();
