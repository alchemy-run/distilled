#!/usr/bin/env node
/**
 * Fetch the Viber API reference pages into ../specs as JSON.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Viber publishes no machine-readable description of its APIs: no OpenAPI
 * document, no JSON schema. The only description is the reference on
 * https://developers.viber.com, one server-rendered page per API, with a
 * "Resource URL" per method (`https://chatapi.viber.com/pa/<method>`), JSON
 * samples of each request, response and callback, and tables of their
 * parameters. The `@distilled.cloud/viber` generator reads two of them:
 *
 *   - the REST Bot API (`/docs/api/rest-bot-api/`): a bot's webhook,
 *     messages, account and users, and the callbacks Viber POSTs to the
 *     webhook;
 *   - the Channels Post API (`/docs/tools/channels-post-api/`): a Channel's
 *     webhook, account and posts.
 *
 * Each page's article is transcribed block by block (headings with their
 * anchors, paragraphs, list items, tables and code samples, in page order)
 * with no interpretation: deciding what a sample or a table row means is the
 * generator's job, so a reworded page shows up as a diff of that page alone.
 *
 * Files mirror the URL path below /docs/:
 *   page: https://developers.viber.com/docs/api/rest-bot-api/
 *   file: ../specs/api/rest-bot-api.json
 *
 * `../specs/_manifest.json` lists every page with its file.
 */

import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";

const ORIGIN = "https://developers.viber.com";
const PAGES = ["/docs/api/rest-bot-api/", "/docs/tools/channels-post-api/"] as const;
const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");
const USER_AGENT =
  "Mozilla/5.0 (compatible; spec-mirror-viber; +https://github.com/distilled-mirror/spec-mirror-viber)";

/** A page with fewer Resource URLs than this is a broken page. */
const MIN_RESOURCE_URLS = 3;

// ---------------------------------------------------------------------------
// HTTP
// ---------------------------------------------------------------------------

const fetchHtml = async (url: string): Promise<string> => {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, {
      headers: { "user-agent": USER_AGENT, accept: "text/html" },
    });
    if (response.ok) return response.text();
    if (attempt >= 3) throw new Error(`${url}: ${response.status} ${response.statusText}`);
    await new Promise((done) => setTimeout(done, 1000 * attempt));
  }
};

// ---------------------------------------------------------------------------
// HTML → text
// ---------------------------------------------------------------------------

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

const decode = (text: string): string =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, entity: string) => {
    if (entity[0] === "#") {
      const code =
        entity[1] === "x" || entity[1] === "X"
          ? parseInt(entity.slice(2), 16)
          : parseInt(entity.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
    }
    return ENTITIES[entity.toLowerCase()] ?? whole;
  });

/**
 * Inline HTML as Markdown-ish text: links become `[text](href)` (relative
 * links made absolute), `<code>` becomes backticks, every other tag is
 * dropped and whitespace is collapsed.
 */
const inline = (html: string): string =>
  decode(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(
        /<a\b[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi,
        (_, href: string, body: string) => {
          const text = inline(body);
          const target = decode(href);
          return text === ""
            ? ""
            : `[${text}](${target.startsWith("/") ? ORIGIN + target : target})`;
        },
      )
      .replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_, body: string) => `\`${inline(body)}\``)
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[ \t\r\f\v]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .trim();

// ---------------------------------------------------------------------------
// Page → blocks
// ---------------------------------------------------------------------------

type Block =
  | {
      readonly type: "heading";
      readonly level: number;
      readonly id?: string;
      readonly text: string;
    }
  | { readonly type: "paragraph"; readonly text: string }
  | { readonly type: "listItem"; readonly text: string }
  | {
      readonly type: "table";
      readonly columns: readonly string[];
      readonly rows: readonly (readonly string[])[];
    }
  | { readonly type: "code"; readonly language?: string; readonly text: string };

interface Page {
  readonly url: string;
  readonly title: string;
  readonly blocks: readonly Block[];
}

const table = (html: string): Block => {
  const columns = [...html.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map((m) => inline(m[1]!));
  const rows: string[][] = [];
  for (const [, tr] of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...tr!.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => inline(m[1]!));
    if (cells.length > 0) rows.push(cells); // the header row has none
  }
  return { type: "table", columns, rows };
};

/** The article: the docs `<section>`, which holds the page's whole text. */
const article = (html: string, url: string): string => {
  const section =
    /<section\b[^>]*class=['"][^'"]*\bdocs\b[^'"]*['"][^>]*>([\s\S]*?)<\/section>/i.exec(html)?.[1];
  if (section === undefined) throw new Error(`${url}: no docs <section>`);
  return section;
};

const BLOCK = new RegExp(
  [
    String.raw`<h(?<hl>[1-6])\b(?<hattrs>[^>]*)>(?<h>[\s\S]*?)<\/h\k<hl>>`,
    String.raw`<table\b[\s\S]*?<\/table>`,
    String.raw`<pre\b[^>]*>\s*<code\b(?<cattrs>[^>]*)>(?<code>[\s\S]*?)<\/code>\s*<\/pre>`,
    String.raw`<li\b[^>]*>(?<li>[\s\S]*?)<\/li>`,
    String.raw`<p\b[^>]*>(?<p>[\s\S]*?)<\/p>`,
  ].join("|"),
  "gi",
);

/** Text of a code sample: tags dropped, entities decoded, whitespace kept. */
const codeText = (html: string): string =>
  decode(html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")).replace(/\s+$/, "");

const parsePage = (html: string, url: string): Page => {
  const body = article(html, url);
  let title: string | undefined;
  const blocks: Block[] = [];
  for (const match of body.matchAll(BLOCK)) {
    const g = match.groups!;
    if (g.hl !== undefined) {
      const text = inline(g.h!);
      if (g.hl === "1" && title === undefined) {
        title = text;
        continue;
      }
      const id = /\bid="([^"]*)"/.exec(g.hattrs ?? "")?.[1];
      blocks.push({
        type: "heading",
        level: Number(g.hl),
        ...(id !== undefined ? { id } : {}),
        text,
      });
    } else if (match[0].toLowerCase().startsWith("<table")) {
      blocks.push(table(match[0]));
    } else if (g.code !== undefined) {
      const language = /\blanguage-([a-z0-9]+)/i.exec(g.cattrs ?? "")?.[1];
      blocks.push({
        type: "code",
        ...(language !== undefined ? { language } : {}),
        text: codeText(g.code),
      });
    } else if (g.li !== undefined) {
      // A list item's paragraphs are read as the item; the `<p>` inside it
      // is not matched again because the item consumed it.
      const text = inline(g.li);
      if (text !== "") blocks.push({ type: "listItem", text });
    } else if (g.p !== undefined) {
      const text = inline(g.p);
      if (text !== "") blocks.push({ type: "paragraph", text });
    }
  }
  if (!title) throw new Error(`${url}: no <h1> title`);
  const resources = blocks.filter(
    (b) => b.type === "code" && /^https:\/\/chatapi\.viber\.com\/pa\/[a-z_]+$/.test(b.text.trim()),
  ).length;
  if (resources < MIN_RESOURCE_URLS) {
    throw new Error(
      `${url}: ${resources} Resource URL(s), expected at least ${MIN_RESOURCE_URLS} — the page layout changed`,
    );
  }
  return { url, title, blocks };
};

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

const fileFor = (path: string): string =>
  join(SPECS_DIR, `${path.replace(/^\/docs\//, "").replace(/\/+$/, "")}.json`);

const listJson = async (dir: string): Promise<string[]> => {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true }).catch(() => []);
  return entries
    .filter((e) => e.isFile() && e.name.endsWith(".json"))
    .map((e) => join(e.parentPath, e.name));
};

const pages = new Map<string, Page>();
for (const path of PAGES) {
  const url = `${ORIGIN}${path}`;
  const page = parsePage(await fetchHtml(url), url);
  pages.set(path, page);
  console.log(`  ${path}  (${page.blocks.length} blocks)`);
}

// Pages are written only after every one parsed, so a failed run leaves the
// previous snapshot whole. A file no page maps to any more is removed.
const written = new Set<string>();
for (const [path, page] of pages) {
  const file = fileFor(path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(page, null, 2)}\n`);
  written.add(file);
}
const manifestFile = join(SPECS_DIR, "_manifest.json");
written.add(manifestFile);
await writeFile(
  manifestFile,
  `${JSON.stringify(
    {
      source: `${ORIGIN}/docs/`,
      pages: [...pages.keys()].map((path) => ({
        path,
        title: pages.get(path)!.title,
        file: relative(SPECS_DIR, fileFor(path)),
      })),
    },
    null,
    2,
  )}\n`,
);
for (const file of await listJson(SPECS_DIR)) {
  if (!written.has(file)) {
    await rm(file);
    console.log(`  removed ${relative(SPECS_DIR, file)} (no longer fetched)`);
  }
}

console.log(`Done! ${pages.size} pages → ${SPECS_DIR}`);
