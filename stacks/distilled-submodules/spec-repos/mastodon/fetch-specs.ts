#!/usr/bin/env node
/**
 * Fetch the Mastodon API reference into ../specs as Markdown.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Mastodon publishes no OpenAPI document or other machine-readable
 * description of its client API (mastodon/mastodon#1404). The only
 * description is the reference at https://docs.joinmastodon.org, whose
 * source is the Markdown in the mastodon/documentation repository: one page
 * per group of API methods (`content/en/methods/statuses.md`) and one per
 * entity (`content/en/entities/Status.md`). Each method has its HTTP request
 * line, its parameters as definition lists, and its responses; each entity
 * has one heading per attribute with its type. The
 * `@distilled.cloud/mastodon` generator reads those pages.
 *
 * Only those two directories are downloaded, file by file from
 * raw.githubusercontent.com; the repository is never cloned. Pages are
 * written verbatim, under the same paths below `content/en/`:
 *   source: content/en/methods/admin/accounts.md
 *   file:   ../specs/methods/admin/accounts.md
 *
 * `../specs/_manifest.json` lists every method and entity page, sorted.
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const REPO = "mastodon/documentation";
const BRANCH = "main";
const ROOT = "content/en/";
const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");
const CONCURRENCY = 8;

/** The reference had 45 method pages and 73 entity pages in 2026-11. */
const MIN_METHOD_PAGES = 35;
const MIN_ENTITY_PAGES = 60;

/**
 * The mirror's workflow sets GITHUB_TOKEN. Without it the tree listing is an
 * unauthenticated API call (60 an hour), which one run stays well under.
 */
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

const get = async (url: string): Promise<Response> => {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, {
      headers: {
        "user-agent": "spec-mirror-mastodon",
        ...(GITHUB_TOKEN && url.startsWith("https://api.github.com/")
          ? { authorization: `Bearer ${GITHUB_TOKEN}` }
          : {}),
      },
    });
    if (response.ok) return response;
    if (attempt >= 3) throw new Error(`${url}: ${response.status} ${response.statusText}`);
    await new Promise((done) => setTimeout(done, 1000 * attempt));
  }
};

interface Tree {
  readonly sha: string;
  readonly truncated: boolean;
  readonly tree: ReadonlyArray<{ readonly path: string; readonly type: string }>;
}

/** A page of the reference: one H2 section per method, or the entity's attributes. */
const checkPage = (path: string, markdown: string): void => {
  if (!markdown.startsWith("---\n") || !/^title: /m.test(markdown)) {
    throw new Error(`${path}: not a reference page (no front matter title)`);
  }
};

const main = async () => {
  const tree = (await (
    await get(`https://api.github.com/repos/${REPO}/git/trees/${BRANCH}?recursive=1`)
  ).json()) as Tree;
  if (tree.truncated) throw new Error(`${REPO}: the tree listing was truncated`);

  const paths = tree.tree
    .filter((entry) => entry.type === "blob")
    .map((entry) => entry.path)
    .filter((path) => /^content\/en\/(methods\/.+|entities\/[^/]+)\.md$/.test(path))
    .filter((path) => !path.split("/").includes(".."))
    // `_index.md` is a section's table of contents, not a reference page.
    .filter((path) => !path.endsWith("/_index.md"))
    .sort();
  const methods = paths
    .filter((p) => p.startsWith(`${ROOT}methods/`))
    .map((p) => p.slice(ROOT.length));
  const entities = paths
    .filter((p) => p.startsWith(`${ROOT}entities/`))
    .map((p) => p.slice(ROOT.length));
  if (methods.length < MIN_METHOD_PAGES || entities.length < MIN_ENTITY_PAGES) {
    throw new Error(
      `found ${methods.length} method pages and ${entities.length} entity pages; expected at least ${MIN_METHOD_PAGES} and ${MIN_ENTITY_PAGES}`,
    );
  }

  // Read at the listed commit, so every page comes from the same tree.
  const pages = new Map<string, string>();
  const queue = [...paths];
  while (queue.length > 0) {
    const batch = queue.splice(0, CONCURRENCY);
    const results = await Promise.all(
      batch.map(async (path) => {
        const markdown = await (
          await get(`https://raw.githubusercontent.com/${REPO}/${tree.sha}/${path}`)
        ).text();
        checkPage(path, markdown);
        return [path.slice(ROOT.length), markdown] as const;
      }),
    );
    for (const [file, markdown] of results) pages.set(file, markdown);
  }

  // Replace the page directories whole, so a page Mastodon removed leaves the mirror too.
  await mkdir(SPECS_DIR, { recursive: true });
  for (const dir of ["methods", "entities"]) {
    await rm(join(SPECS_DIR, dir), { recursive: true, force: true });
  }
  for (const [file, markdown] of pages) {
    await mkdir(dirname(join(SPECS_DIR, file)), { recursive: true });
    await writeFile(join(SPECS_DIR, file), markdown);
  }
  await writeFile(
    join(SPECS_DIR, "_manifest.json"),
    `${JSON.stringify(
      { source: `https://github.com/${REPO}/tree/${BRANCH}/${ROOT}`, methods, entities },
      null,
      2,
    )}\n`,
  );

  console.log(
    `wrote ${methods.length} method pages and ${entities.length} entity pages to ${SPECS_DIR}`,
  );
};

await main();
