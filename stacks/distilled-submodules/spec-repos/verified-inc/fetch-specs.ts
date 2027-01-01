#!/usr/bin/env node
/**
 * Fetch the Verified Inc API reference into ../specs as Markdown.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Verified Inc (verified.inc: 1-Click Signup, 1-Click Verify, 1-Click
 * Health) publishes no OpenAPI document or other machine-readable
 * description of its API (docs.verified.inc answers 404 for /openapi.json
 * and /openapi.yaml). Its documentation serves every page as Markdown and
 * lists them in an index, https://docs.verified.inc/llms.txt. The
 * `@distilled.cloud/verified-inc` generator reads the pages under
 * /reference/api/:
 *
 *   endpoints        one section per endpoint: its method and path, its
 *                    request body, query parameters and response body
 *   types            the shared types the endpoints return
 *                    (`1ClickEntity`, `1ClickVerificationEntity`, `Payer`)
 *   errors           the error body and every Verified error code
 *   environments     the Sandbox and Production base URLs
 *   authentication   the API key header
 *
 * Pages are written verbatim.
 *
 * Files mirror the URL path below /reference/api/:
 *   page: https://docs.verified.inc/reference/api/endpoints.md
 *   file: ../specs/api/endpoints.md
 *
 * `../specs/_manifest.json` lists every page, sorted.
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const ORIGIN = "https://docs.verified.inc";
const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");
const USER_AGENT =
  "Mozilla/5.0 (compatible; spec-mirror-verified-inc; +https://github.com/distilled-mirror/spec-mirror-verified-inc)";

/** The generator reads these pages; each must be in the index. */
const REQUIRED_PAGES = ["authentication", "endpoints", "environments", "errors", "types"];
/** 21 documented endpoints on 2026-12-18. */
const MIN_ENDPOINTS = 18;

const PAGE_LINK = /\]\(https:\/\/docs\.verified\.inc\/reference\/api\/([a-z0-9-]+)\.md\)/g;
const ENDPOINT_HEADING = /^### `(GET|POST|PUT|PATCH|DELETE) \//gm;

const fetchMarkdown = async (path: string, isPage: (text: string) => boolean): Promise<string> => {
  const url = `${ORIGIN}${path}`;
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, {
      headers: { "user-agent": USER_AGENT, accept: "text/markdown, text/plain" },
    });
    const text = await response.text();
    const type = response.headers.get("content-type") ?? "";
    // Pages and the index come as text/plain. A page that moved answers
    // with an HTML document.
    if (response.ok && /^text\/(markdown|plain)/.test(type) && isPage(text)) return text;
    if (attempt >= 3) {
      throw new Error(
        `${url}: ${response.status} ${response.statusText} (${type}), not a Markdown page`,
      );
    }
    await new Promise((done) => setTimeout(done, 1000 * attempt));
  }
};

/** A page starts with its title as the one H1. */
const hasTitle = (text: string): boolean => /^# \S/.test(text);

const main = async () => {
  const index = await fetchMarkdown("/llms.txt", (text) => text.startsWith("# "));
  const pages = [...new Set([...index.matchAll(PAGE_LINK)].map((m) => m[1]!))].sort();
  const missing = REQUIRED_PAGES.filter((page) => !pages.includes(page));
  if (missing.length > 0) {
    throw new Error(`llms.txt lists no /reference/api/ page for: ${missing.join(", ")}`);
  }

  const contents = new Map<string, string>();
  for (const page of pages) {
    contents.set(page, await fetchMarkdown(`/reference/api/${page}.md`, hasTitle));
  }
  const endpoints = [...(contents.get("endpoints") ?? "").matchAll(ENDPOINT_HEADING)].length;
  if (endpoints < MIN_ENDPOINTS) {
    throw new Error(
      `endpoints.md documents ${endpoints} endpoints; expected at least ${MIN_ENDPOINTS}`,
    );
  }

  // Replace the specs whole, so a page Verified removed leaves the mirror too.
  await rm(SPECS_DIR, { recursive: true, force: true });
  await mkdir(join(SPECS_DIR, "api"), { recursive: true });
  for (const page of pages) {
    await writeFile(join(SPECS_DIR, "api", `${page}.md`), contents.get(page)!);
  }
  await writeFile(
    join(SPECS_DIR, "_manifest.json"),
    `${JSON.stringify({ source: `${ORIGIN}/reference/api`, pages }, null, 2)}\n`,
  );

  console.log(`wrote ${pages.length} pages (${endpoints} endpoints) to ${SPECS_DIR}`);
};

await main();
