#!/usr/bin/env node
/**
 * Fetch the Radar REST API reference into ../specs as Markdown.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Radar publishes no OpenAPI document or other machine-readable description
 * of its REST API (docs.radar.com answers 404 for /openapi.json and
 * /openapi.yaml). Its documentation serves every page as Markdown
 * (`text/markdown`) and lists them in an index, https://docs.radar.com/llms.txt.
 * The `@distilled.cloud/radar` generator reads the pages under /api/:
 *
 *   the reference   one page per resource (`users.md`, `geofences.md`), with
 *                   one section per operation: its endpoint line, its
 *                   parameter tables, its response and an example
 *   the objects     the field tables of the objects the operations return
 *                   (`## User object` on `users.md`)
 *   fundamentals    the shared conventions: authentication, the `meta`
 *                   envelope, errors and pagination
 *
 * The guides and SDK pages outside /api/ describe no endpoint and are left
 * out. Pages are written verbatim.
 *
 * Files mirror the URL path below /api/:
 *   page: https://docs.radar.com/api/users.md
 *   file: ../specs/api/users.md
 *
 * `../specs/_manifest.json` lists every page, sorted.
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const ORIGIN = "https://docs.radar.com";
const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");
const USER_AGENT =
  "Mozilla/5.0 (compatible; spec-mirror-radar; +https://github.com/distilled-mirror/spec-mirror-radar)";
const CONCURRENCY = 6;

/** 14 pages under /api/ and 46 documented endpoints on 2026-12-14. */
const MIN_PAGES = 12;
const MIN_ENDPOINTS = 38;

const PAGE_LINK = /\]\(https:\/\/docs\.radar\.com\/api\/([a-z0-9-]+)\.md\)/g;
const ENDPOINT_LINE = /^\* \*\*Endpoint\*\*: `(GET|POST|PUT|PATCH|DELETE) /gm;

const fetchMarkdown = async (path: string, isPage: (text: string) => boolean): Promise<string> => {
  const url = `${ORIGIN}${path}`;
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, {
      headers: { "user-agent": USER_AGENT, accept: "text/markdown, text/plain" },
    });
    const text = await response.text();
    const type = response.headers.get("content-type") ?? "";
    // Pages come as text/markdown, the llms.txt index as text/plain. A page
    // that moved answers with an HTML document.
    if (response.ok && /^text\/(markdown|plain)/.test(type) && isPage(text)) return text;
    if (attempt >= 3) {
      throw new Error(
        `${url}: ${response.status} ${response.statusText} (${type}), not a Markdown page`,
      );
    }
    await new Promise((done) => setTimeout(done, 1000 * attempt));
  }
};

/** A page has its title as the one H1. */
const hasTitle = (text: string): boolean => /^# \S/m.test(text);

const main = async () => {
  const index = await fetchMarkdown("/llms.txt", (text) => text.startsWith("# "));
  const pages = [...new Set([...index.matchAll(PAGE_LINK)].map((m) => m[1]!))].sort();
  if (pages.length < MIN_PAGES || !pages.includes("fundamentals")) {
    throw new Error(
      `llms.txt lists ${pages.length} pages under /api/ (fundamentals: ${pages.includes("fundamentals")}); expected at least ${MIN_PAGES}, fundamentals among them`,
    );
  }

  const contents = new Map<string, string>();
  for (let i = 0; i < pages.length; i += CONCURRENCY) {
    const batch = pages.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      batch.map(async (page) => [page, await fetchMarkdown(`/api/${page}.md`, hasTitle)] as const),
    );
    for (const [page, markdown] of results) contents.set(page, markdown);
  }
  const endpoints = [...contents.values()].reduce(
    (count, markdown) => count + [...markdown.matchAll(ENDPOINT_LINE)].length,
    0,
  );
  if (endpoints < MIN_ENDPOINTS) {
    throw new Error(
      `the /api/ pages document ${endpoints} endpoints; expected at least ${MIN_ENDPOINTS}`,
    );
  }

  // Replace the specs whole, so a page Radar removed leaves the mirror too.
  await rm(SPECS_DIR, { recursive: true, force: true });
  await mkdir(join(SPECS_DIR, "api"), { recursive: true });
  for (const page of pages) {
    await writeFile(join(SPECS_DIR, "api", `${page}.md`), contents.get(page)!);
  }
  await writeFile(
    join(SPECS_DIR, "_manifest.json"),
    `${JSON.stringify({ source: `${ORIGIN}/api`, pages }, null, 2)}\n`,
  );

  console.log(`wrote ${pages.length} pages (${endpoints} endpoints) to ${SPECS_DIR}`);
};

await main();
