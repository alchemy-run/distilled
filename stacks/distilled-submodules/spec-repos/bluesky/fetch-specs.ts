#!/usr/bin/env node
/**
 * Mirrors Bluesky's Lexicon files (the AT Protocol's API descriptions) into
 * ../specs/.
 *
 * Bluesky publishes every XRPC method, record and object of the AT Protocol
 * as a Lexicon JSON document, in two repositories:
 *
 *   bluesky-social/atproto  lexicons/   com.atproto.*, tools.ozone.*
 *   bluesky-social/bsky     lexicons/   app.bsky.*, chat.bsky.*, network.bsky.*
 *
 * (atproto's `lexicons/README.md` names `bluesky-social/bsky` as the
 * canonical source of the `app.bsky` and `chat.bsky` namespaces.) The script
 * lists each `lexicons/` directory through the GitHub trees API and
 * downloads each `.json` file from raw.githubusercontent.com; neither
 * repository is cloned.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Files keep their path below `lexicons/`, which is the NSID:
 *   lexicon: app.bsky.feed.getTimeline
 *   file:    ../specs/app/bsky/feed/getTimeline.json
 *
 * `../specs/_manifest.json` lists every file with the repository it came
 * from, sorted. Each document is checked (a `lexicon: 1` document whose
 * `id` matches its path) and written as `JSON.stringify(doc, null, 2)`.
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");
const CONCURRENCY = 16;

const SOURCES = [
  { repo: "bluesky-social/atproto", ref: "main" },
  { repo: "bluesky-social/bsky", ref: "main" },
] as const;

/** 198 + 244 files on 2026-11-30; far fewer means a broken listing. */
const MIN_FILES = 350;

const headers = (): Record<string, string> => {
  const token = process.env.GITHUB_TOKEN;
  return {
    "user-agent": "spec-mirror-bluesky (+https://github.com/distilled-mirror/spec-mirror-bluesky)",
    accept: "application/vnd.github+json",
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  };
};

const fetchOk = async (url: string, init?: RequestInit): Promise<Response> => {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, init);
    if (response.ok) return response;
    if (attempt >= 3) throw new Error(`${url}: ${response.status} ${response.statusText}`);
    await new Promise((done) => setTimeout(done, 1000 * attempt));
  }
};

/** Every `lexicons/**.json` path in `repo` at `ref`. */
const listLexicons = async (repo: string, ref: string): Promise<string[]> => {
  const response = await fetchOk(
    `https://api.github.com/repos/${repo}/git/trees/${ref}?recursive=1`,
    { headers: headers() },
  );
  const tree = (await response.json()) as {
    truncated: boolean;
    tree: { path: string; type: string }[];
  };
  if (tree.truncated) throw new Error(`${repo}: the git tree listing is truncated`);
  return tree.tree
    .filter((entry) => entry.type === "blob" && /^lexicons\/.+\.json$/.test(entry.path))
    .map((entry) => entry.path)
    .filter((path) => !path.split("/").includes(".."));
};

const isLexicon = (doc: unknown, id: string): boolean =>
  typeof doc === "object" &&
  doc !== null &&
  (doc as { lexicon?: unknown }).lexicon === 1 &&
  (doc as { id?: unknown }).id === id &&
  typeof (doc as { defs?: unknown }).defs === "object";

async function main() {
  const files: { path: string; repo: string }[] = [];
  const seen = new Map<string, string>();
  for (const { repo, ref } of SOURCES) {
    for (const path of await listLexicons(repo, ref)) {
      const relative = path.slice("lexicons/".length);
      const owner = seen.get(relative);
      if (owner !== undefined) throw new Error(`${relative} is in both ${owner} and ${repo}`);
      seen.set(relative, repo);
      files.push({ path: relative, repo: `${repo}@${ref}` });
    }
  }
  if (files.length < MIN_FILES) {
    throw new Error(`only ${files.length} lexicon files listed (expected at least ${MIN_FILES})`);
  }
  files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

  const documents = new Map<string, unknown>();
  let next = 0;
  const worker = async () => {
    while (next < files.length) {
      const file = files[next++]!;
      const [repo, ref] = file.repo.split("@") as [string, string];
      const url = `https://raw.githubusercontent.com/${repo}/${ref}/lexicons/${file.path}`;
      const doc: unknown = await (await fetchOk(url)).json();
      const id = file.path
        .replace(/\.json$/, "")
        .split("/")
        .join(".");
      if (!isLexicon(doc, id)) throw new Error(`${url} is not the Lexicon document ${id}`);
      documents.set(file.path, doc);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  // Replace the whole tree, so a Lexicon removed upstream leaves the mirror.
  await rm(SPECS_DIR, { recursive: true, force: true });
  for (const file of files) {
    const out = join(SPECS_DIR, file.path);
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, JSON.stringify(documents.get(file.path), null, 2) + "\n");
  }
  await writeFile(
    join(SPECS_DIR, "_manifest.json"),
    JSON.stringify(
      files.map((file) => ({ path: file.path, source: file.repo })),
      null,
      2,
    ) + "\n",
  );
  console.log(`Wrote ${files.length} Lexicon documents to ${SPECS_DIR}`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
