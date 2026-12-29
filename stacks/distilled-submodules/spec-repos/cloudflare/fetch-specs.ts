#!/usr/bin/env node
/**
 * Fetch Cloudflare's OpenAPI description (`../specs/openapi.json`, from
 * https://github.com/cloudflare/api-schemas) and every Cloudflare API doc
 * page as Markdown into ../specs.
 *
 * Usage:
 *   node fetch-specs.ts
 *   node fetch-specs.ts --concurrency 16
 *   node fetch-specs.ts --limit 20            # smoke test
 *
 * The `@distilled.cloud/cloudflare` generator reads the API docs at
 * https://developers.cloudflare.com/api/. Every page there has a Markdown twin
 * at `<page>/index.md`, and the docs publish their own page index as a tree of
 * `llms.txt` files: `/api/llms.txt` lists the top-level sections, and each
 * section's `llms.txt` lists its pages under `## Pages` and its subsections
 * under `## Sections`. Walking that tree yields every page URL.
 *
 * Files mirror the URL path:
 *   page: https://developers.cloudflare.com/api/abuse-reports/emails/methods/list
 *   file: ../specs/api/abuse-reports/emails/methods/list/index.md
 *
 * Until December 2026 the docs lived under `/api/resources/…/subresources/…`
 * in another Markdown format; those pages now 404. Their copies under
 * `../specs/api/resources/` stay in place, like every local page the index no
 * longer lists: a page that vanishes from the docs is not evidence that its
 * API is gone. A page the index lists that fails to download is reported, and
 * any previously fetched copy is left in place.
 *
 * `../specs/_manifest.json` records every page URL, the ones missing upstream
 * and the ones only present locally.
 */

import { mkdir, readdir, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";

const ORIGIN = "https://developers.cloudflare.com";
const INDEX_URL = `${ORIGIN}/api/llms.txt`;
const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");

/** `--name value`, absent means the default. */
const flag = (name: string, fallback: number): number => {
  const at = process.argv.indexOf(`--${name}`);
  if (at === -1) return fallback;
  const value = Number(process.argv[at + 1]);
  if (!Number.isFinite(value)) {
    throw new Error(`--${name} needs a number`);
  }
  return value;
};

const CONCURRENCY = flag("concurrency", 12);
/** Only fetch the first N pages. For smoke tests; 0 fetches all of them. */
const LIMIT = flag("limit", 0);

// ---------------------------------------------------------------------------
// HTTP
// ---------------------------------------------------------------------------

type Fetched =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly status?: number; readonly cause?: unknown };

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** GET `url` as text; a 429, a 5xx or a network error is retried twice. */
const fetchText = async (url: string): Promise<Fetched> => {
  let last: Fetched = { ok: false };
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await sleep(1000 * 2 ** attempt);
    try {
      const response = await fetch(url, {
        headers: { "user-agent": "spec-mirror-cloudflare" },
      });
      if (response.ok) return { ok: true, text: await response.text() };
      last = { ok: false, status: response.status };
      if (response.status !== 429 && response.status < 500) return last;
    } catch (cause) {
      last = { ok: false, cause };
    }
  }
  return last;
};

const describe = (failure: { status?: number; cause?: unknown }): string =>
  failure.status !== undefined ? `HTTP ${failure.status}` : `${failure.cause ?? "network error"}`;

/** Run `f` over `items`, at most `limit` at a time, results in input order. */
const mapConcurrent = async <T, R>(
  items: readonly T[],
  limit: number,
  f: (item: T) => Promise<R>,
): Promise<R[]> => {
  const results = Array.from({ length: items.length }) as R[];
  let next = 0;
  const worker = async () => {
    for (let i = next++; i < items.length; i = next++) {
      results[i] = await f(items[i]!);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
  return results;
};

// ---------------------------------------------------------------------------
// Index
// ---------------------------------------------------------------------------

/**
 * The `/api/…` path of a link in an `llms.txt`, or undefined for any other
 * link. The index links pages on the docs' own `*.workers.dev` deployment;
 * only the path is kept, and every page is fetched from {@link ORIGIN}.
 */
const apiPath = (href: string): string | undefined => {
  if (!URL.canParse(href, ORIGIN)) return undefined;
  const path = new URL(href, ORIGIN).pathname;
  return path.startsWith("/api/") ? path : undefined;
};

/**
 * The page and section paths one `llms.txt` lists. Each list item links a
 * page (`…/index.md`) or a section (`…/llms.txt`); the root index lists its
 * sections under `## Pages`, so the heading does not tell them apart.
 */
const parseIndex = (text: string): { pages: string[]; sections: string[] } => {
  const pages: string[] = [];
  const sections: string[] = [];
  for (const line of text.split("\n")) {
    const link = /^\s*-\s+\[[^\]]*\]\(([^)\s]+)\)/.exec(line);
    const path = link ? apiPath(link[1]!) : undefined;
    if (path === undefined) continue;
    if (path.endsWith("/index.md")) pages.push(path);
    else if (path.endsWith("/llms.txt")) sections.push(path);
  }
  return { pages, sections };
};

/**
 * Every `index.md` path in the `llms.txt` tree under {@link INDEX_URL}, and
 * the section indexes that failed to download.
 */
const walkIndex = async (): Promise<{ pages: string[]; failedSections: string[] }> => {
  const root = await fetchText(INDEX_URL);
  if (!root.ok) {
    throw new Error(`Could not fetch ${INDEX_URL} (${describe(root)})`);
  }
  const pages = new Set<string>();
  const seen = new Set<string>(["/api/llms.txt"]);
  const failedSections: string[] = [];

  let level = parseIndex(root.text);
  for (;;) {
    for (const page of level.pages) pages.add(page);
    const queue = level.sections.filter((section) => !seen.has(section));
    if (queue.length === 0) break;
    for (const section of queue) seen.add(section);
    const fetched = await mapConcurrent(queue, CONCURRENCY, (section) =>
      fetchText(`${ORIGIN}${section}`),
    );
    const next = { pages: [] as string[], sections: [] as string[] };
    fetched.forEach((result, i) => {
      if (!result.ok) {
        console.warn(`⚠️  ${ORIGIN}${queue[i]} (${describe(result)})`);
        failedSections.push(`${ORIGIN}${queue[i]}`);
        return;
      }
      const parsed = parseIndex(result.text);
      next.pages.push(...parsed.pages);
      next.sections.push(...parsed.sections);
    });
    level = next;
  }
  return { pages: Array.from(pages).sort(), failedSections: failedSections.sort() };
};

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

interface PageEntry {
  /** The page URL, without the `/index.md` of its Markdown twin. */
  readonly pageUrl: string;
  readonly markdownUrl: string;
  readonly localPath: string;
}

type Outcome = "downloaded" | "missing" | "failed";

const fetchPage = async (entry: PageEntry): Promise<Outcome> => {
  const page = await fetchText(entry.markdownUrl);
  if (!page.ok) {
    if (page.status !== 404) {
      console.warn(`⚠️  ${entry.markdownUrl} (${describe(page)}) — keeping any existing copy`);
    }
    return page.status === 404 ? "missing" : "failed";
  }
  await mkdir(dirname(entry.localPath), { recursive: true });
  await writeFile(entry.localPath, page.text);
  return "downloaded";
};

// ---------------------------------------------------------------------------

/**
 * Cloudflare's own OpenAPI description, published several times a day at
 * https://github.com/cloudflare/api-schemas. The generator reads
 * `../specs/openapi.json`; the docs pages stay for comparison.
 */
const OPENAPI_URL = "https://raw.githubusercontent.com/cloudflare/api-schemas/main/openapi.json";

/** Download `openapi.json`; refuse a file that is not an OpenAPI document. */
const fetchOpenApi = async (): Promise<void> => {
  const fetched = await fetchText(OPENAPI_URL);
  if (!fetched.ok) {
    throw new Error(`Could not fetch ${OPENAPI_URL} (${describe(fetched)})`);
  }
  let doc: { openapi?: unknown; paths?: unknown };
  try {
    doc = JSON.parse(fetched.text);
  } catch (cause) {
    throw new Error(`${OPENAPI_URL} is not JSON`, { cause });
  }
  if (typeof doc.openapi !== "string" || typeof doc.paths !== "object" || doc.paths === null) {
    throw new Error(`${OPENAPI_URL} is not an OpenAPI document`);
  }
  await mkdir(SPECS_DIR, { recursive: true });
  await writeFile(join(SPECS_DIR, "openapi.json"), fetched.text);
  console.log(`   openapi.json: ${Object.keys(doc.paths).length} paths`);
};

const main = async () => {
  console.log(`🌩️  Cloudflare API docs mirror`);
  console.log(`   OpenAPI:    ${OPENAPI_URL}`);
  console.log(`   Page index: ${INDEX_URL}`);
  console.log(`   Output:     ${SPECS_DIR}`);

  await fetchOpenApi();

  const index = await walkIndex();
  if (index.pages.length === 0) {
    throw new Error(`${INDEX_URL} listed no /api/ pages — the index format changed`);
  }
  console.log(`   Found ${index.pages.length} pages in the index.`);

  let entries: PageEntry[] = index.pages.map((path) => ({
    pageUrl: `${ORIGIN}${path.slice(0, -"/index.md".length)}`,
    markdownUrl: `${ORIGIN}${path}`,
    localPath: join(SPECS_DIR, ...path.replace(/^\//, "").split("/")),
  }));
  if (LIMIT > 0) {
    entries = entries.slice(0, LIMIT);
    console.log(`   --limit set: only fetching ${entries.length} pages.`);
  }

  await mkdir(SPECS_DIR, { recursive: true });
  console.log(`\n⬇️  Fetching ${entries.length} markdown pages (concurrency ${CONCURRENCY}) ...\n`);
  const results = await mapConcurrent(entries, CONCURRENCY, fetchPage);

  const count = (outcome: Outcome) => results.filter((result) => result === outcome).length;
  const pagesWith = (outcome: Outcome) =>
    entries.filter((_, i) => results[i] === outcome).map((e) => e.pageUrl);

  if (count("downloaded") === 0) {
    throw new Error(
      `None of the ${entries.length} pages could be fetched — refusing to ` +
        `rewrite the manifest over a working mirror`,
    );
  }

  // Pages that exist locally but are no longer in the index. They are left on
  // disk: a page dropped from the docs is not evidence that its API is gone.
  const wanted = new Set(entries.map((e) => e.localPath));
  const onDisk = await readdir(SPECS_DIR, { recursive: true }).catch(() => [] as string[]);
  const unlisted =
    LIMIT > 0
      ? []
      : onDisk
          .filter((name) => name.endsWith("index.md"))
          .map((name) => join(SPECS_DIR, name))
          .filter((file) => !wanted.has(file))
          .map((file) => relative(SPECS_DIR, file))
          .sort();

  await writeFile(
    join(SPECS_DIR, "_manifest.json"),
    `${JSON.stringify(
      {
        source: INDEX_URL,
        count: entries.length,
        pages: entries.map((e) => ({
          page: e.pageUrl,
          markdown: e.markdownUrl,
        })),
        // Section indexes that failed to download; their pages are absent above.
        failedSections: index.failedSections,
        // 404 upstream; any previously fetched copy was kept.
        missing: pagesWith("missing"),
        // Failed for another reason; any previously fetched copy was kept.
        failed: pagesWith("failed"),
        // Present locally, absent from the index; kept as well.
        unlisted,
      },
      null,
      2,
    )}\n`,
  );

  const summary = [
    `${count("downloaded")} downloaded`,
    index.failedSections.length > 0
      ? `⚠️  ${index.failedSections.length} section indexes failed`
      : undefined,
    count("missing") > 0 ? `⚠️  ${count("missing")} missing upstream` : undefined,
    count("failed") > 0 ? `⚠️  ${count("failed")} failed` : undefined,
    unlisted.length > 0 ? `${unlisted.length} local pages no longer listed` : undefined,
  ].filter(Boolean);

  console.log(`\n✅ Done. ${summary.join(", ")}.`);
  for (const page of pagesWith("missing")) {
    console.log(`   missing upstream: ${page}`);
  }
};

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
