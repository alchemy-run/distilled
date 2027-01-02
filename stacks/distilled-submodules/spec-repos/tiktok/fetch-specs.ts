#!/usr/bin/env node
/**
 * Fetch the TikTok Open API v2 documentation into ../specs as JSON pages.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * TikTok publishes no OpenAPI document or other machine-readable description
 * of its Open API v2 (`https://open.tiktokapis.com/v2/*`). Its official
 * documentation on `developers.tiktok.com` server-renders the navigation tree
 * and each page's structured HTML content inside `window._ROUTER_DATA`:
 *
 *   loaderData["docs/(lang)/layout"].tree         the docs navigation tree
 *   loaderData["docs/(lang)/(id)/page"].doc       { slug, title, content }
 *
 * The mirror walks the navigation tree for the six Open API v2 reference
 * sections (Server API / OAuth, Content Posting, Display, Data Portability,
 * Research, and Commercial Content), fetches every leaf page, validates that
 * the expected core endpoints are present, and writes each page as
 * `../specs/<section>/<slug>.json` plus `../specs/_manifest.json`.
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const ORIGIN = "https://developers.tiktok.com";
const ROOT = "/docs/en";
const ENTRY_SLUG = "content-posting-api-get-started";
const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");
const USER_AGENT =
  "Mozilla/5.0 (compatible; spec-mirror-tiktok; +https://github.com/distilled-mirror/spec-mirror-tiktok)";
const CONCURRENCY = 6;

const TARGET_SECTIONS = new Map<string, string>([
  ["general-introduction--integration-essentials--server-api", "server-api"],
  ["content-publishing--content-posting-api--api-reference", "content-posting"],
  ["content-display--display-api--api-reference", "display"],
  ["login-identity--data-portability-api--api-reference", "data-portability"],
  ["research-insights--research-tools--api-reference", "research"],
  ["research-insights--commercial-content-api--api-reference", "commercial-content"],
]);

const REQUIRED_SLUGS = [
  "oauth-get-a-user-access-token",
  "oauth-refresh-a-user-access-token",
  "oauth-revoke-a-user-access-token",
  "client-access-token-management",
  "oauth-error-handling",
  "tiktok-api-v2-error-handling",
  "tiktok-api-v2-rate-limit",
  "content-posting-api-reference-query-creator-info",
  "content-posting-api-reference-direct-post",
  "content-posting-api-reference-upload-video",
  "content-posting-api-reference-send-video-file",
  "content-posting-api-reference-photo-post",
  "content-posting-api-reference-get-video-status",
  "tiktok-api-v2-get-user-info",
  "tiktok-api-v2-video-list",
  "tiktok-api-v2-video-query",
  "tiktok-api-v2-video-object",
];

/** 45 pages across the six API v2 reference sections on 2026-12-20. */
const MIN_PAGES = 30;
const MIN_ENDPOINT_PAGES = 25;
const API_URL = /https:\/\/open\.tiktokapis\.com\/v2\//;

interface TreeNode {
  readonly id?: string;
  readonly slug?: string;
  readonly title?: string;
  readonly children?: readonly TreeNode[];
}

interface RouterData {
  readonly loaderData?: {
    readonly "docs/(lang)/layout"?: {
      readonly tree?: readonly TreeNode[];
    };
    readonly "docs/(lang)/(id)/page"?: {
      readonly doc?: {
        readonly slug?: string;
        readonly title?: string;
        readonly content?: string;
      };
    };
  };
}

interface PageEntry {
  readonly section: string;
  readonly slug: string;
  readonly file: string;
  readonly title: string;
}

const fetchRouterData = async (slug: string): Promise<RouterData> => {
  const url = `${ORIGIN}${ROOT}/${slug}`;
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": USER_AGENT, accept: "text/html" },
    });
    const html = await response.text();
    if (response.ok) {
      const match = /window\._ROUTER_DATA\s*=\s*(\{[\s\S]*?\});?\s*<\/script>/.exec(html);
      if (match !== null) {
        return JSON.parse(match[1]!) as RouterData;
      }
      if (attempt >= 3) {
        throw new Error(`${url}: response HTML contained no window._ROUTER_DATA`);
      }
    } else if (attempt >= 3) {
      throw new Error(`${url}: ${response.status} ${response.statusText}`);
    }
    await new Promise((done) => setTimeout(done, 1000 * attempt));
  }
};

const collectLeaves = (
  nodes: readonly TreeNode[] | undefined,
  section: string,
  seen: Set<string>,
  out: Array<{ section: string; slug: string }>,
): void => {
  for (const node of nodes ?? []) {
    if (node.children !== undefined && node.children.length > 0) {
      collectLeaves(node.children, section, seen, out);
    } else if (typeof node.slug === "string" && node.slug !== "" && !seen.has(node.slug)) {
      if (node.slug.split("/").includes("..")) continue;
      seen.add(node.slug);
      out.push({ section, slug: node.slug });
    }
  }
};

const walkTree = (
  nodes: readonly TreeNode[] | undefined,
  seen: Set<string>,
  out: Array<{ section: string; slug: string }>,
): void => {
  for (const node of nodes ?? []) {
    const section =
      (node.slug !== undefined ? TARGET_SECTIONS.get(node.slug) : undefined) ??
      (node.id !== undefined ? TARGET_SECTIONS.get(node.id) : undefined);
    if (section !== undefined) {
      collectLeaves(node.children, section, seen, out);
    } else if (node.children !== undefined && node.children.length > 0) {
      walkTree(node.children, seen, out);
    }
  }
};

const main = async () => {
  const entry = await fetchRouterData(ENTRY_SLUG);
  const tree = entry.loaderData?.["docs/(lang)/layout"]?.tree;
  if (!Array.isArray(tree) || tree.length === 0) {
    throw new Error(`${ORIGIN}${ROOT}/${ENTRY_SLUG}: navigation tree is missing or empty`);
  }

  const targets: Array<{ section: string; slug: string }> = [];
  walkTree(tree, new Set<string>(), targets);
  targets.sort((a, b) => `${a.section}/${a.slug}`.localeCompare(`${b.section}/${b.slug}`));

  if (targets.length < MIN_PAGES) {
    throw new Error(
      `navigation tree listed ${targets.length} pages; expected at least ${MIN_PAGES}`,
    );
  }
  const slugs = new Set(targets.map((t) => t.slug));
  for (const required of REQUIRED_SLUGS) {
    if (!slugs.has(required)) {
      throw new Error(`navigation tree is missing required page "${required}"`);
    }
  }

  const pages: Array<{
    readonly section: string;
    readonly slug: string;
    readonly title: string;
    readonly content: string;
  }> = [];

  for (let i = 0; i < targets.length; i += CONCURRENCY) {
    const batch = targets.slice(i, i + CONCURRENCY);
    const fetched = await Promise.all(
      batch.map(async ({ section, slug }) => {
        const data = await fetchRouterData(slug);
        const doc = data.loaderData?.["docs/(lang)/(id)/page"]?.doc;
        if (
          typeof doc?.title !== "string" ||
          doc.title.trim() === "" ||
          typeof doc?.content !== "string" ||
          doc.content.trim() === ""
        ) {
          throw new Error(`${ORIGIN}${ROOT}/${slug}: missing or empty doc content`);
        }
        return {
          section,
          slug,
          title: doc.title.trim(),
          content: doc.content,
        };
      }),
    );
    pages.push(...fetched);
  }

  const endpointPages = pages.filter((p) => API_URL.test(p.content)).length;
  if (endpointPages < MIN_ENDPOINT_PAGES) {
    throw new Error(
      `${endpointPages} pages reference open.tiktokapis.com/v2/; expected at least ${MIN_ENDPOINT_PAGES}`,
    );
  }

  // Replace the specs whole, so a page TikTok removed leaves the mirror too.
  await rm(SPECS_DIR, { recursive: true, force: true });
  await mkdir(SPECS_DIR, { recursive: true });

  const manifestPages: PageEntry[] = [];
  for (const page of pages) {
    const file = `${page.section}/${page.slug}.json`;
    const fullPath = join(SPECS_DIR, file);
    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(
      fullPath,
      `${JSON.stringify(
        {
          slug: page.slug,
          section: page.section,
          title: page.title,
          url: `${ORIGIN}${ROOT}/${page.slug}`,
          content: page.content,
        },
        null,
        2,
      )}\n`,
    );
    manifestPages.push({
      section: page.section,
      slug: page.slug,
      file,
      title: page.title,
    });
  }

  await writeFile(
    join(SPECS_DIR, "_manifest.json"),
    `${JSON.stringify({ source: `${ORIGIN}${ROOT}`, pages: manifestPages }, null, 2)}\n`,
  );

  console.log(
    `wrote ${pages.length} pages (${endpointPages} with open.tiktokapis.com/v2/ endpoints) to ${SPECS_DIR}`,
  );
};

await main();
