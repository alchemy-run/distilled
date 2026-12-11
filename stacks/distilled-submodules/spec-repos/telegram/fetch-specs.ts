#!/usr/bin/env node
/**
 * Fetch the Telegram Bot API reference into ../specs as Markdown.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Telegram publishes no machine-readable description of the Bot API: no
 * OpenAPI document, no JSON or TL schema (tdlib/telegram-bot-api#855). The
 * only description is the reference at https://core.telegram.org/bots/api,
 * and Telegram serves it as Markdown too: `/bots/api.md` (the index of every
 * method), `/bots/api/types.md` (the index of every type), and one page per
 * method (`/bots/api/methods/<name>.md`) and per type
 * (`/bots/api/types/<name>.md`), each with a parameter or field table. The
 * `@distilled.cloud/telegram` generator reads those pages.
 *
 * The two index pages do not link every page (some types are linked only
 * from other type pages), so the script follows every method and type link
 * from page to page until it finds no new one. Pages are written verbatim.
 *
 * Files mirror the URL path below /bots/api/:
 *   page: https://core.telegram.org/bots/api/methods/createforumtopic.md
 *   file: ../specs/methods/createforumtopic.md
 *
 * `../specs/_manifest.json` lists every method and type page, sorted.
 */

import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const ORIGIN = "https://core.telegram.org";
const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");
const USER_AGENT =
  "Mozilla/5.0 (compatible; spec-mirror-telegram; +https://github.com/distilled-mirror/spec-mirror-telegram)";
const CONCURRENCY = 8;

/** The Bot API had 194 methods and 426 types in Bot API 10.5 (2026-11). */
const MIN_METHODS = 150;
const MIN_TYPES = 300;

const PAGE_LINK = /\(\/bots\/api\/(methods|types)\/([a-z0-9_]+)\.md(?:#[^)]*)?\)/g;

type Kind = "methods" | "types";

const fetchMarkdown = async (path: string): Promise<string> => {
  const url = `${ORIGIN}${path}`;
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, {
      headers: { "user-agent": USER_AGENT, accept: "text/markdown, text/plain" },
    });
    const text = await response.text();
    if (response.ok && text.startsWith("# ")) return text;
    // A missing page answers 200 with an HTML "Page not found" document.
    if (attempt >= 3) {
      throw new Error(`${url}: ${response.status} ${response.statusText}, not a Markdown page`);
    }
    await new Promise((done) => setTimeout(done, 1000 * attempt));
  }
};

/** Every method and type page a Markdown page links. */
const linksOf = (markdown: string): Array<readonly [Kind, string]> =>
  [...markdown.matchAll(PAGE_LINK)].map((m) => [m[1] as Kind, m[2]!] as const);

/** A method or type page must start with its heading and the reference note. */
const checkPage = (kind: Kind, name: string, markdown: string): void => {
  if (!/^# \S+\n/.test(markdown) || !markdown.includes("Part of the [Telegram Bot API]")) {
    throw new Error(`/bots/api/${kind}/${name}.md: not a Bot API reference page`);
  }
};

const main = async () => {
  const index = await fetchMarkdown("/bots/api.md");
  const typesIndex = await fetchMarkdown("/bots/api/types.md");

  const pages = new Map<string, string>();
  const queue: Array<readonly [Kind, string]> = [];
  const seen = new Set<string>();
  const enqueue = (links: Array<readonly [Kind, string]>) => {
    for (const [kind, name] of links) {
      const key = `${kind}/${name}`;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push([kind, name]);
    }
  };
  enqueue([...linksOf(index), ...linksOf(typesIndex)]);

  while (queue.length > 0) {
    const batch = queue.splice(0, CONCURRENCY);
    const results = await Promise.all(
      batch.map(async ([kind, name]) => {
        const markdown = await fetchMarkdown(`/bots/api/${kind}/${name}.md`);
        checkPage(kind, name, markdown);
        return [kind, name, markdown] as const;
      }),
    );
    for (const [kind, name, markdown] of results) {
      pages.set(`${kind}/${name}`, markdown);
      enqueue(linksOf(markdown));
    }
  }

  const keys = [...pages.keys()].sort();
  const methods = keys.filter((k) => k.startsWith("methods/")).map((k) => k.slice(8));
  const types = keys.filter((k) => k.startsWith("types/")).map((k) => k.slice(6));
  if (methods.length < MIN_METHODS || types.length < MIN_TYPES) {
    throw new Error(
      `found ${methods.length} methods and ${types.length} types; expected at least ${MIN_METHODS} and ${MIN_TYPES}`,
    );
  }

  // Replace the page directories whole, so a page Telegram removed leaves the mirror too.
  await mkdir(SPECS_DIR, { recursive: true });
  for (const dir of ["methods", "types"]) {
    await rm(join(SPECS_DIR, dir), { recursive: true, force: true });
    await mkdir(join(SPECS_DIR, dir), { recursive: true });
  }
  await writeFile(join(SPECS_DIR, "api.md"), index);
  await writeFile(join(SPECS_DIR, "types.md"), typesIndex);
  for (const key of keys) await writeFile(join(SPECS_DIR, `${key}.md`), pages.get(key)!);
  await writeFile(
    join(SPECS_DIR, "_manifest.json"),
    `${JSON.stringify({ source: `${ORIGIN}/bots/api`, methods, types }, null, 2)}\n`,
  );

  const written = (await readdir(join(SPECS_DIR, "methods"))).length;
  console.log(`wrote ${written} method pages and ${types.length} type pages to ${SPECS_DIR}`);
};

await main();
