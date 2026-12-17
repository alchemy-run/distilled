#!/usr/bin/env node
/**
 * Fetch the Threads API documentation into ../specs as Markdown.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Meta publishes no OpenAPI document or other machine-readable description
 * of the Threads API (graph.threads.net). Its documentation serves every page
 * as Markdown (`text/markdown`) and lists them in an index,
 * https://developers.facebook.com/documentation/threads/llms.txt. The
 * `@distilled.cloud/meta-threads` generator reads two kinds of page:
 *
 *   reference/*.md  one `## \`METHOD /path\`` section per endpoint, each
 *                   with a parameter table
 *   the guides      `### Fields` tables and the example request and
 *                   response of each endpoint, which type the responses
 *
 * The changelog and the Threads MCP server pages describe no endpoint and
 * are left out. Pages are written verbatim.
 *
 * Files mirror the URL path below /documentation/threads/:
 *   page: https://developers.facebook.com/documentation/threads/reference/user.md
 *   file: ../specs/reference/user.md
 *
 * `../specs/_manifest.json` lists every page, sorted.
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const ORIGIN = "https://developers.facebook.com";
const ROOT = "/documentation/threads";
const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");
const USER_AGENT =
  "Mozilla/5.0 (compatible; spec-mirror-meta-threads; +https://github.com/distilled-mirror/spec-mirror-meta-threads)";
const CONCURRENCY = 6;

/** 9 reference pages and 47 other pages on 2026-11-30. */
const MIN_REFERENCE_PAGES = 8;
const MIN_PAGES = 35;

const PAGE_LINK =
  /\]\(https:\/\/developers\.facebook\.com\/documentation\/threads\/([a-z0-9/_-]+)\.md\)/g;

/** Pages with no endpoint in them. */
const SKIP = (page: string): boolean => page === "changelog" || page.startsWith("mcp-server");

const fetchMarkdown = async (path: string): Promise<string> => {
  const url = `${ORIGIN}${path}`;
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, {
      headers: { "user-agent": USER_AGENT, accept: "text/markdown, text/plain" },
    });
    const text = await response.text();
    const type = response.headers.get("content-type") ?? "";
    // Pages come as text/markdown, the llms.txt index as text/plain. A page
    // that moved answers with an HTML document.
    if (response.ok && /^text\/(markdown|plain)/.test(type) && text.startsWith("# ")) return text;
    if (attempt >= 3) {
      throw new Error(
        `${url}: ${response.status} ${response.statusText} (${type}), not a Markdown page`,
      );
    }
    await new Promise((done) => setTimeout(done, 1000 * attempt));
  }
};

const main = async () => {
  const index = await fetchMarkdown(`${ROOT}/llms.txt`);
  const pages = [...new Set([...index.matchAll(PAGE_LINK)].map((m) => m[1]!))]
    .filter((page) => !SKIP(page))
    .sort();
  const reference = pages.filter((page) => page.startsWith("reference/"));
  if (reference.length < MIN_REFERENCE_PAGES || pages.length < MIN_PAGES) {
    throw new Error(
      `llms.txt lists ${pages.length} pages, ${reference.length} of them reference pages; expected at least ${MIN_PAGES} and ${MIN_REFERENCE_PAGES}`,
    );
  }

  const contents = new Map<string, string>();
  for (let i = 0; i < pages.length; i += CONCURRENCY) {
    const batch = pages.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      batch.map(async (page) => [page, await fetchMarkdown(`${ROOT}/${page}.md`)] as const),
    );
    for (const [page, markdown] of results) contents.set(page, markdown);
  }
  for (const page of reference) {
    if (!/^## `(GET|POST|DELETE) /m.test(contents.get(page)!)) {
      throw new Error(`${ROOT}/${page}.md: a reference page with no endpoint section`);
    }
  }

  // Replace the specs whole, so a page Meta removed leaves the mirror too.
  await rm(SPECS_DIR, { recursive: true, force: true });
  await mkdir(SPECS_DIR, { recursive: true });
  await writeFile(join(SPECS_DIR, "llms.txt"), index);
  for (const page of pages) {
    const file = join(SPECS_DIR, `${page}.md`);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, contents.get(page)!);
  }
  await writeFile(
    join(SPECS_DIR, "_manifest.json"),
    `${JSON.stringify({ source: `${ORIGIN}${ROOT}`, pages }, null, 2)}\n`,
  );

  console.log(`wrote ${pages.length} pages (${reference.length} reference pages) to ${SPECS_DIR}`);
};

await main();
