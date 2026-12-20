#!/usr/bin/env node
/**
 * Fetch the X Ads API documentation into ../specs as Markdown.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * X publishes no OpenAPI document or other machine-readable description
 * of the X Ads API v12 (ads-api.x.com/12). Its Mintlify documentation serves
 * every page as Markdown (`text/markdown`) and lists them in an index,
 * https://docs.x.com/x-ads-api/llms.txt.
 *
 * Files mirror the URL path below /x-ads-api/:
 *   page: https://docs.x.com/x-ads-api/campaign-management/reference.md
 *   file: ../specs/campaign-management/reference.md
 *
 * `../specs/_manifest.json` lists every page, sorted.
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const ORIGIN = "https://docs.x.com";
const ROOT = "/x-ads-api";
const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");
const USER_AGENT =
  "Mozilla/5.0 (compatible; spec-mirror-x-ads; +https://github.com/distilled-mirror/spec-mirror-x-ads)";
const CONCURRENCY = 6;

/** 34 pages (including 5 reference pages + analytics.md) on 2026-12-20. */
const MIN_PAGES = 25;
const MIN_REFERENCE_PAGES = 5;

const PAGE_LINK = /\]\(https:\/\/docs\.x\.com\/x-ads-api\/([a-z0-9/_-]+)\.md\)/g;
const ENDPOINT_HEADER = /^#{2,4}\s+(GET|POST|PUT|DELETE|PATCH)\s+/m;

const fetchMarkdown = async (path: string): Promise<string> => {
  const url = `${ORIGIN}${path}`;
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, {
      headers: { "user-agent": USER_AGENT, accept: "text/markdown, text/plain" },
    });
    const text = await response.text();
    const type = response.headers.get("content-type") ?? "";
    if (response.ok && /^text\/(markdown|plain)/.test(type) && /^# /m.test(text)) {
      return text;
    }
    if (attempt >= 3) {
      throw new Error(
        `${url}: ${response.status} ${response.statusText} (${type}), not a Markdown page`,
      );
    }
    await new Promise((done) => setTimeout(done, 1000 * attempt));
  }
};

const stripPreamble = (markdown: string): string => {
  const title = markdown.search(/^# /m);
  return title > 0 ? markdown.slice(title) : markdown;
};

const main = async () => {
  const index = await fetchMarkdown(`${ROOT}/llms.txt`);
  const pages = [...new Set([...index.matchAll(PAGE_LINK)].map((m) => m[1]!))].sort();
  const reference = pages.filter((page) => page.endsWith("/reference"));
  if (pages.length < MIN_PAGES || reference.length < MIN_REFERENCE_PAGES) {
    throw new Error(
      `llms.txt lists ${pages.length} pages, ${reference.length} of them reference pages; expected at least ${MIN_PAGES} and ${MIN_REFERENCE_PAGES}`,
    );
  }

  const contents = new Map<string, string>();
  for (let i = 0; i < pages.length; i += CONCURRENCY) {
    const batch = pages.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      batch.map(
        async (page) => [page, stripPreamble(await fetchMarkdown(`${ROOT}/${page}.md`))] as const,
      ),
    );
    for (const [page, markdown] of results) contents.set(page, markdown);
  }

  for (const page of reference) {
    if (!ENDPOINT_HEADER.test(contents.get(page)!)) {
      throw new Error(`${ROOT}/${page}.md: a reference page with no endpoint section`);
    }
  }

  // Replace the specs whole, so a page X removed leaves the mirror too.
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
