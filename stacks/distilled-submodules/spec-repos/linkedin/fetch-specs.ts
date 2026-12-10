#!/usr/bin/env node
/**
 * Fetch the LinkedIn API documentation into ../specs as Markdown.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * LinkedIn publishes no OpenAPI document or other machine-readable
 * description of its REST API (api.linkedin.com). Its documentation lives on
 * Microsoft Learn, which serves every page as Markdown when asked for
 * `text/markdown`, and lists the pages of each area in a table of contents,
 * `toc.json`. The mirror reads two of them:
 *
 *   /linkedin/marketing/toc.json  the Marketing APIs (Community Management,
 *                                 Advertising, Reporting, ...) and the shared
 *                                 pages they link (authentication, API
 *                                 concepts, the profile API)
 *   /linkedin/consumer/toc.json   the member's own APIs (Sign In with
 *                                 LinkedIn's `userinfo`, Share on LinkedIn)
 *
 * The Marketing APIs are versioned monthly (`LinkedIn-Version: 202611`), and
 * Learn shows each version of a page as a "moniker" (`li-lms-2026-11`). The
 * mirror reads the newest moniker the marketing table of contents lists and
 * fetches every page at that version.
 *
 * Each page is written from its title down: the YAML front matter Learn adds
 * holds build metadata (commit ids, word counts), not the API.
 *
 * Files mirror the URL path below /en-us/linkedin/:
 *   page: https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api
 *   file: ../specs/marketing/community-management/shares/posts-api.md
 *
 * `../specs/_manifest.json` lists every page, sorted, with the version.
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const ORIGIN = "https://learn.microsoft.com";
const ROOT = "/en-us/linkedin/";
const TOCS = [`${ROOT}marketing/toc.json`, `${ROOT}consumer/toc.json`];
const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");
const USER_AGENT =
  "Mozilla/5.0 (compatible; spec-mirror-linkedin; +https://github.com/distilled-mirror/spec-mirror-linkedin)";
const CONCURRENCY = 6;

/** About 230 pages on 2026-12-02. */
const MIN_PAGES = 150;
/** A sample request on the pages: `POST https://api.linkedin.com/rest/posts`. */
const SAMPLE_REQUEST = /^(GET|POST|DELETE|PUT|PATCH) https:\/\/api\.linkedin\.com\//m;
const MIN_PAGES_WITH_REQUESTS = 60;

interface TocItem {
  readonly href?: string;
  readonly monikers?: readonly string[];
  readonly children?: readonly TocItem[];
}

const get = async (url: string, accept: string): Promise<{ type: string; text: string }> => {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, { headers: { "user-agent": USER_AGENT, accept } });
    const text = await response.text();
    const type = response.headers.get("content-type") ?? "";
    if (response.ok) return { type, text };
    if (attempt >= 3) throw new Error(`${url}: ${response.status} ${response.statusText}`);
    await new Promise((done) => setTimeout(done, 1000 * attempt));
  }
};

const walk = (items: readonly TocItem[], visit: (item: TocItem) => void): void => {
  for (const item of items) {
    visit(item);
    walk(item.children ?? [], visit);
  }
};

/** A toc entry's page path below /en-us/linkedin/, or undefined for another site. */
const pagePath = (toc: string, href: string): string | undefined => {
  const url = new URL(href, `${ORIGIN}${toc}`);
  if (url.origin !== ORIGIN || !url.pathname.startsWith(ROOT)) return undefined;
  const page = url.pathname.slice(ROOT.length).replace(/\/$/, "/index");
  return page === "" ? undefined : page;
};

/** `li-lms-2026-11` → `202611`. */
const versionOf = (moniker: string): string => moniker.slice("li-lms-".length).replace("-", "");

const fetchPage = async (page: string, moniker: string): Promise<string> => {
  const path = `${ROOT}${page.replace(/\/index$/, "/")}`;
  const view = page.startsWith("marketing/") ? `?view=${moniker}` : "";
  const url = `${ORIGIN}${path}${view}`;
  const { type, text } = await get(url, "text/markdown");
  // A page that moved, or a host that ignored the Accept header, answers
  // with an HTML document.
  if (!type.startsWith("text/markdown")) throw new Error(`${url}: ${type}, not a Markdown page`);
  const title = text.search(/^# /m);
  if (title === -1) throw new Error(`${url}: a Markdown page with no title`);
  return text.slice(title);
};

const main = async () => {
  const pages = new Set<string>();
  const monikers = new Set<string>();
  for (const toc of TOCS) {
    const { text } = await get(`${ORIGIN}${toc}`, "application/json");
    const items = (JSON.parse(text) as { items?: readonly TocItem[] }).items ?? [];
    walk(items, (item) => {
      for (const moniker of item.monikers ?? []) {
        if (/^li-lms-\d{4}-\d{2}$/.test(moniker)) monikers.add(moniker);
      }
      if (item.href === undefined) return;
      const page = pagePath(toc, item.href);
      if (page !== undefined) pages.add(page);
    });
  }
  const moniker = [...monikers].sort().at(-1);
  if (moniker === undefined) throw new Error("the marketing table of contents names no version");
  const sorted = [...pages].sort();
  if (sorted.length < MIN_PAGES) {
    throw new Error(`the tables of contents list ${sorted.length} pages; expected ${MIN_PAGES}`);
  }

  const contents = new Map<string, string>();
  for (let i = 0; i < sorted.length; i += CONCURRENCY) {
    const batch = sorted.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      batch.map(async (page) => [page, await fetchPage(page, moniker)] as const),
    );
    for (const [page, markdown] of results) contents.set(page, markdown);
  }
  const withRequests = sorted.filter((page) => SAMPLE_REQUEST.test(contents.get(page)!)).length;
  if (withRequests < MIN_PAGES_WITH_REQUESTS) {
    throw new Error(
      `${withRequests} pages show a sample request; expected at least ${MIN_PAGES_WITH_REQUESTS}`,
    );
  }

  // Replace the specs whole, so a page LinkedIn removed leaves the mirror too.
  await rm(SPECS_DIR, { recursive: true, force: true });
  await mkdir(SPECS_DIR, { recursive: true });
  for (const page of sorted) {
    const file = join(SPECS_DIR, `${page}.md`);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, contents.get(page)!);
  }
  await writeFile(
    join(SPECS_DIR, "_manifest.json"),
    `${JSON.stringify(
      { source: `${ORIGIN}${ROOT}`, version: versionOf(moniker), moniker, pages: sorted },
      null,
      2,
    )}\n`,
  );

  console.log(
    `wrote ${sorted.length} pages (${withRequests} with sample requests) at ${moniker} to ${SPECS_DIR}`,
  );
};

await main();
