#!/usr/bin/env node
/**
 * Fetch the Agent37 API documentation into ../specs as Markdown.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Agent37 publishes no OpenAPI document or other machine-readable description
 * of its API (the Sandbox API on api.agent37.com, the Agent API on each
 * instance's own host). Its documentation serves every page as Markdown
 * (`text/markdown`) and lists them in an index,
 * https://www.agent37.com/docs/llms.txt. The `@distilled.cloud/agent37`
 * generator reads the pages under /docs/agents-api/:
 *
 *   the reference   one page per operation (`instances/create.md`) or one
 *                   section per operation (`webhooks.md`), each with its
 *                   field lines, its example request and its example response
 *   the guides      the limits and the values the reference links to
 *                   (`instance-sizing.md`, `instance-network.md`)
 *
 * The pages outside /docs/agents-api/ (the landing page, the quickstart, the
 * Python SDK) describe no endpoint and are left out. Pages are written
 * verbatim.
 *
 * Files mirror the URL path below /docs/agents-api/:
 *   page: https://www.agent37.com/docs/agents-api/instances/create.md
 *   file: ../specs/instances/create.md
 *
 * `../specs/_manifest.json` lists every page, sorted.
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const ORIGIN = "https://www.agent37.com";
const ROOT = "/docs";
const API = "agents-api";
const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");
const USER_AGENT =
  "Mozilla/5.0 (compatible; spec-mirror-agent37; +https://github.com/distilled-mirror/spec-mirror-agent37)";
const CONCURRENCY = 6;

/** 17 pages under instances/ (16 operations and the instance object) and 89 pages in all on 2026-12-07. */
const MIN_INSTANCE_PAGES = 14;
const MIN_PAGES = 70;

const PAGE_LINK = /\]\(https:\/\/www\.agent37\.com\/docs\/agents-api\/([a-z0-9/_-]+)\.md\)/g;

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

/** A page opens with a pointer to the index, then its title. */
const hasTitle = (text: string): boolean => /^# \S/m.test(text);

const main = async () => {
  const index = await fetchMarkdown(`${ROOT}/llms.txt`, (text) => text.startsWith("# "));
  const pages = [...new Set([...index.matchAll(PAGE_LINK)].map((m) => m[1]!))].sort();
  const instancePages = pages.filter((page) => page.startsWith("instances/"));
  if (instancePages.length < MIN_INSTANCE_PAGES || pages.length < MIN_PAGES) {
    throw new Error(
      `llms.txt lists ${pages.length} pages under ${ROOT}/${API}, ${instancePages.length} of them under instances/; expected at least ${MIN_PAGES} and ${MIN_INSTANCE_PAGES}`,
    );
  }

  const contents = new Map<string, string>();
  for (let i = 0; i < pages.length; i += CONCURRENCY) {
    const batch = pages.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      batch.map(
        async (page) => [page, await fetchMarkdown(`${ROOT}/${API}/${page}.md`, hasTitle)] as const,
      ),
    );
    for (const [page, markdown] of results) contents.set(page, markdown);
  }
  for (const page of instancePages) {
    if (page === "instances/object") continue;
    if (!/^curl -X (GET|POST|PUT|PATCH|DELETE) /m.test(contents.get(page)!)) {
      throw new Error(`${ROOT}/${API}/${page}.md: an operation page with no example request`);
    }
  }

  // Replace the specs whole, so a page Agent37 removed leaves the mirror too.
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
    `${JSON.stringify({ source: `${ORIGIN}${ROOT}/${API}`, pages }, null, 2)}\n`,
  );

  console.log(
    `wrote ${pages.length} pages (${instancePages.length} under instances/) to ${SPECS_DIR}`,
  );
};

await main();
