#!/usr/bin/env node
/**
 * Fetches the X API v2 OpenAPI spec, the X Ads API documentation and the
 * X Money (X Pay) OpenAPI spec to ../specs/.
 *
 * X publishes ONE OpenAPI 3.0 document for API v2, served by the API itself
 * at https://api.x.com/2/openapi.json (the document its developer docs
 * render). There is no git repo and no versioned URL, so the mirror
 * snapshots it.
 *
 * X publishes no OpenAPI document or other machine-readable description of
 * the X Ads API v12 (ads-api.x.com/12). Its Mintlify documentation serves
 * every page as Markdown (`text/markdown`) and lists them in an index,
 * https://docs.x.com/x-ads-api/llms.txt. Files mirror the URL path below
 * /x-ads-api/:
 *   page: https://docs.x.com/x-ads-api/campaign-management/reference.md
 *   file: ../specs/ads/campaign-management/reference.md
 *
 * X Money publishes one OpenAPI 3.1 document in YAML at
 * https://api.money.x.com/docs/openapi.yaml (the document its API reference
 * renders). It is mirrored verbatim.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Output:
 *   ../specs/openapi.json        the X API v2 OpenAPI document
 *   ../specs/ads/_manifest.json  every X Ads page, sorted
 *   ../specs/ads/llms.txt        X's index of the X Ads pages
 *   ../specs/ads/<page>.md       one file per X Ads page
 *   ../specs/money/openapi.yaml  the X Money OpenAPI document
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");

const OPENAPI_SPEC_URL = "https://api.x.com/2/openapi.json";

const ADS_ORIGIN = "https://docs.x.com";
const ADS_ROOT = "/x-ads-api";
const ADS_DIR = join(SPECS_DIR, "ads");
const ADS_USER_AGENT =
  "Mozilla/5.0 (compatible; spec-mirror-x; +https://github.com/distilled-mirror/spec-mirror-x)";
const ADS_CONCURRENCY = 6;
/** 34 pages (including 5 reference pages + analytics.md) on 2026-12-20. */
const ADS_MIN_PAGES = 25;
const ADS_MIN_REFERENCE_PAGES = 5;
const ADS_PAGE_LINK = /\]\(https:\/\/docs\.x\.com\/x-ads-api\/([a-z0-9/_-]+)\.md\)/g;
const ADS_ENDPOINT_HEADER = /^#{2,4}\s+(GET|POST|PUT|DELETE|PATCH)\s+/m;

const fetchOpenApi = async () => {
  console.log(`Fetching OpenAPI spec from ${OPENAPI_SPEC_URL}...`);

  const response = await fetch(OPENAPI_SPEC_URL, {
    headers: {
      accept: "application/json",
      "user-agent": "distilled.cloud-x-spec-mirror",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch OpenAPI spec: ${response.status} ${response.statusText}`);
  }

  const spec = (await response.json()) as Record<string, unknown>;

  // Fail here rather than three steps later in the generator: an error or
  // rate-limit body is still valid JSON, but it is not an OpenAPI document.
  if (typeof spec.openapi !== "string" || spec.paths === undefined) {
    throw new Error(
      `${OPENAPI_SPEC_URL} returned JSON without \`openapi\`/\`paths\` — not an OpenAPI document`,
    );
  }

  const output = join(SPECS_DIR, "openapi.json");
  console.log(`Writing spec to ${output}...`);
  await mkdir(SPECS_DIR, { recursive: true });
  // 2-space indent + trailing newline, so a whitespace-only change upstream
  // produces no diff.
  await writeFile(output, JSON.stringify(spec, null, 2) + "\n");

  console.log(`Done! OpenAPI ${spec.openapi} — ${Object.keys(spec.paths as object).length} paths`);
};

const MONEY_SPEC_URL = "https://api.money.x.com/docs/openapi.yaml";

const fetchMoneyOpenApi = async () => {
  console.log(`Fetching OpenAPI spec from ${MONEY_SPEC_URL}...`);
  const response = await fetch(MONEY_SPEC_URL, {
    headers: { accept: "application/yaml, text/yaml", "user-agent": ADS_USER_AGENT },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${MONEY_SPEC_URL}: ${response.status} ${response.statusText}`);
  }
  const text = await response.text();
  if (!/^openapi: 3\./m.test(text) || !/^paths:/m.test(text)) {
    throw new Error(`${MONEY_SPEC_URL} returned no top-level \`openapi\`/\`paths\` keys`);
  }
  const dir = join(SPECS_DIR, "money");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "openapi.yaml"), text);
  console.log(`Done! X Money OpenAPI, ${text.length} bytes`);
};

const fetchMarkdown = async (path: string): Promise<string> => {
  const url = `${ADS_ORIGIN}${path}`;
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, {
      headers: { "user-agent": ADS_USER_AGENT, accept: "text/markdown, text/plain" },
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

const fetchAdsDocs = async () => {
  const index = await fetchMarkdown(`${ADS_ROOT}/llms.txt`);
  const pages = [...new Set([...index.matchAll(ADS_PAGE_LINK)].map((m) => m[1]!))].sort();
  const reference = pages.filter((page) => page.endsWith("/reference"));
  if (pages.length < ADS_MIN_PAGES || reference.length < ADS_MIN_REFERENCE_PAGES) {
    throw new Error(
      `llms.txt lists ${pages.length} pages, ${reference.length} of them reference pages; expected at least ${ADS_MIN_PAGES} and ${ADS_MIN_REFERENCE_PAGES}`,
    );
  }

  const contents = new Map<string, string>();
  for (let i = 0; i < pages.length; i += ADS_CONCURRENCY) {
    const batch = pages.slice(i, i + ADS_CONCURRENCY);
    const results = await Promise.all(
      batch.map(
        async (page) =>
          [page, stripPreamble(await fetchMarkdown(`${ADS_ROOT}/${page}.md`))] as const,
      ),
    );
    for (const [page, markdown] of results) contents.set(page, markdown);
  }

  for (const page of reference) {
    if (!ADS_ENDPOINT_HEADER.test(contents.get(page)!)) {
      throw new Error(`${ADS_ROOT}/${page}.md: a reference page with no endpoint section`);
    }
  }

  // Replace the Ads pages whole, so a page X removed leaves the mirror too.
  await rm(ADS_DIR, { recursive: true, force: true });
  await mkdir(ADS_DIR, { recursive: true });
  await writeFile(join(ADS_DIR, "llms.txt"), index);
  for (const page of pages) {
    const file = join(ADS_DIR, `${page}.md`);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, contents.get(page)!);
  }
  await writeFile(
    join(ADS_DIR, "_manifest.json"),
    `${JSON.stringify({ source: `${ADS_ORIGIN}${ADS_ROOT}`, pages }, null, 2)}\n`,
  );

  console.log(`wrote ${pages.length} pages (${reference.length} reference pages) to ${ADS_DIR}`);
};

await fetchOpenApi();
await fetchAdsDocs();
await fetchMoneyOpenApi();
