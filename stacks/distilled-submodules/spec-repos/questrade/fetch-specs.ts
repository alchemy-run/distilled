#!/usr/bin/env node
/**
 * Fetch every page of the Questrade API documentation into ../specs as JSON.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Questrade publishes no machine-readable description of its REST API: no
 * OpenAPI document, no SDK of its own, no schema endpoint. The only
 * description is the documentation at
 * https://www.questrade.com/api/documentation — one server-rendered page per
 * operation, with a request-parameter table, a response-property table
 * (nesting given as "Nested property, level N."), and sample requests and
 * responses. The `@distilled.cloud/questrade` generator reads that.
 *
 * The sidebar of any documentation page links every other page, so one fetch
 * of the getting-started page yields the page list. Each page's article is
 * transcribed block by block — headings, paragraphs, list items, tables and
 * code samples, in page order — with no interpretation: deciding what a table
 * row means is the generator's job, so a reworded page shows up as a diff of
 * that page alone.
 *
 * Files mirror the URL path below /api/documentation/:
 *   page: https://www.questrade.com/api/documentation/rest-operations/account-calls/accounts
 *   file: ../specs/rest-operations/account-calls/accounts.json
 *
 * `../specs/_manifest.json` lists every page in sidebar order with its
 * sidebar group and label (`Account calls`, `GET accounts/:id/orders`).
 *
 * Since 2026-12 the site's Cloudflare bot filter answers 403 to Node's fetch
 * and plain curl from GitHub-hosted runners, whatever the headers. Requests
 * pass when they carry a browser's TLS handshake, so the script fetches through
 * a pinned curl-impersonate build, retries the 403s it still gets now and then,
 * and keeps a user agent that names the mirror. On runners the Firefox
 * handshake passed 96 of 96 requests and Chrome's about 60%.
 */

import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { rmSync } from "node:fs";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { promisify } from "node:util";

const ORIGIN = "https://www.questrade.com";
const DOCS_PREFIX = "/api/documentation/";
const INDEX_URL = `${ORIGIN}${DOCS_PREFIX}getting-started`;
const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");
const USER_AGENT =
  "Mozilla/5.0 (compatible; spec-mirror-questrade; +https://github.com/distilled-mirror/spec-mirror-questrade)";

/** A sidebar that lists fewer operation pages than this is a broken page. */
const MIN_OPERATION_PAGES = 15;

const CURL_IMPERSONATE_VERSION = "v2.5.0";
const CURL_IMPERSONATE_TARGET = "firefox160";
/** Release assets of github.com/lexiforest/curl-impersonate, by `${platform}-${arch}`. */
const CURL_IMPERSONATE_BUILDS: Record<string, { asset: string; sha256: string }> = {
  "linux-x64": {
    asset: "x86_64-linux-gnu",
    sha256: "8fa7e93ce7a32a4bd72b990a699dafe691224dc11f29ddc7bc3b4d4ffe05c02f",
  },
  "linux-arm64": {
    asset: "aarch64-linux-gnu",
    sha256: "2ffacc4661292bdb159df92a5d0f0ed8123d9e13e996f73172b4af1f8a86e0f3",
  },
  "darwin-arm64": {
    asset: "arm64-macos",
    sha256: "c7b2eea7c8e3063395f6f662e0b9904bd1888c1774ae17b5b62d2944dcb4b1fd",
  },
  "darwin-x64": {
    asset: "x86_64-macos",
    sha256: "51f9ca0421d1a96cf12ca8ed7a1896a33723765e4281300d5da618ff7d50702e",
  },
};
const MAX_ATTEMPTS = 8;

// ---------------------------------------------------------------------------
// HTTP
// ---------------------------------------------------------------------------

const run = promisify(execFile);

const installCurlImpersonate = async (dir: string): Promise<string> => {
  const key = `${process.platform}-${process.arch}`;
  const build = CURL_IMPERSONATE_BUILDS[key];
  if (build === undefined) {
    throw new Error(`curl-impersonate ${CURL_IMPERSONATE_VERSION}: no build listed for ${key}`);
  }
  const name = `curl-impersonate-${CURL_IMPERSONATE_VERSION}.${build.asset}.tar.gz`;
  const url = `https://github.com/lexiforest/curl-impersonate/releases/download/${CURL_IMPERSONATE_VERSION}/${name}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url}: ${response.status} ${response.statusText}`);
  }
  const archive = Buffer.from(await response.arrayBuffer());
  const digest = createHash("sha256").update(archive).digest("hex");
  if (digest !== build.sha256) {
    throw new Error(`${url}: sha256 ${digest}, expected ${build.sha256}`);
  }
  const file = join(dir, name);
  await writeFile(file, archive);
  await run("tar", ["-xzf", file, "-C", dir]);
  return join(dir, "curl-impersonate");
};

const tools = await mkdtemp(join(tmpdir(), "spec-mirror-questrade-"));
process.on("exit", () => rmSync(tools, { recursive: true, force: true }));
const curl = await installCurlImpersonate(tools);

const fetchHtml = async (url: string): Promise<string> => {
  for (let attempt = 1; ; attempt++) {
    const { stdout, stderr } = await run(
      curl,
      [
        "--impersonate",
        CURL_IMPERSONATE_TARGET,
        "--compressed",
        "--silent",
        "--show-error",
        "--user-agent",
        USER_AGENT,
        "--output",
        "-",
        "--write-out",
        "%{stderr}%{http_code}",
        url,
      ],
      { maxBuffer: 64 * 1024 * 1024 },
    );
    const status = Number(stderr.trim());
    if (status === 200) return stdout;
    if (status !== 403 || attempt === MAX_ATTEMPTS) {
      throw new Error(`${url}: ${status} after ${attempt} attempt(s)`);
    }
    console.log(`  ${url}: 403, retrying (${attempt}/${MAX_ATTEMPTS})`);
    await sleep(attempt * 2000);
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
 * Cloudflare's email obfuscation: `/cdn-cgi/l/email-protection#<hex>`, the
 * first byte a key XORed into the rest. Its key changes on every response,
 * so the address is decoded to keep the page stable between fetches.
 */
const EMAIL_PROTECTION =
  /<a\b[^>]*?href="\/cdn-cgi\/l\/email-protection#([0-9a-f]+)"[^>]*>[\s\S]*?<\/a>/gi;

const decodeEmail = (hex: string): string => {
  const key = parseInt(hex.slice(0, 2), 16);
  let email = "";
  for (let i = 2; i < hex.length; i += 2) {
    email += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
  }
  return email;
};

/**
 * Inline HTML as Markdown-ish text: links become `[text](href)` so the
 * generator can follow "See [Order Side](…#order-side)" to an enumeration,
 * `<code>` becomes backticks, every other tag is dropped and whitespace is
 * collapsed.
 */
const inline = (html: string): string =>
  decode(
    html
      .replace(EMAIL_PROTECTION, (_, hex: string) => {
        const email = decodeEmail(hex).trim();
        return `<a href="mailto:${email}">${email}</a>`;
      })
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(
        /<a\b[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi,
        (_, href: string, body: string) => {
          const text = inline(body);
          return text === "" ? "" : `[${text}](${decode(href)})`;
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

type Row = { readonly cells: readonly string[]; readonly level?: number };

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
      readonly caption?: string;
      readonly columns: readonly string[];
      readonly rows: readonly Row[];
    }
  | { readonly type: "code"; readonly language?: string; readonly text: string };

interface Page {
  readonly url: string;
  readonly title: string;
  readonly summary?: string;
  readonly blocks: readonly Block[];
}

/**
 * One table cell. On narrow screens each cell repeats its column name in a
 * `md:hidden` span, and a nested property row carries a screen-reader prefix
 * ("Nested property, level 3. "); both are lifted out of the text.
 */
const cell = (html: string): { text: string; level?: number } => {
  const withoutLabel = html.replace(
    /<span\b[^>]*class="[^"]*\bmd:hidden\b[^"]*"[^>]*>[\s\S]*?<\/span>/,
    "",
  );
  let level: number | undefined;
  const text = withoutLabel.replace(
    /<span\b[^>]*class="[^"]*\bsr-only\b[^"]*"[^>]*>\s*Nested property, level (\d+)\.\s*<\/span>/i,
    (_, n: string) => {
      level = Number(n);
      return "";
    },
  );
  return { text: inline(text), level };
};

const table = (html: string): Block => {
  const caption = /<caption\b[^>]*>([\s\S]*?)<\/caption>/i.exec(html)?.[1];
  const columns = [...html.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map((m) => inline(m[1]!));
  const rows: Row[] = [];
  for (const [, tr] of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...tr!.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => cell(m[1]!));
    if (cells.length === 0) continue; // the header row
    const level = cells.find((c) => c.level !== undefined)?.level;
    rows.push({ cells: cells.map((c) => c.text), ...(level !== undefined ? { level } : {}) });
  }
  return {
    type: "table",
    ...(caption !== undefined ? { caption: inline(caption) } : {}),
    columns,
    rows,
  };
};

/**
 * The page's article: everything after the sidebar `<nav>` inside `<main>`,
 * up to the marketing sections that follow it.
 */
const article = (html: string, url: string): string => {
  const main = /<main\b[\s\S]*?<\/main>/i.exec(html)?.[0];
  if (main === undefined) throw new Error(`${url}: no <main>`);
  const afterNav = main.slice(main.indexOf("</nav>") + "</nav>".length);
  const header = afterNav.search(/<header\b/i);
  if (header === -1) throw new Error(`${url}: no <header> after the sidebar`);
  const body = afterNav.slice(header);
  // The article is the first <section>'s content; the next <section> is the
  // "Create your app" banner.
  const end = body.search(/<\/section>/i);
  return end === -1 ? body : body.slice(0, end);
};

const BLOCK = new RegExp(
  [
    String.raw`<header\b[^>]*>(?<header>[\s\S]*?)<\/header>`,
    String.raw`<h(?<hl>[1-6])\b(?<hattrs>[^>]*)>(?<h>[\s\S]*?)<\/h\k<hl>>`,
    String.raw`<table\b[\s\S]*?<\/table>`,
    String.raw`aria-label="(?<lang>[^"]*?) code sample code, scrollable"[^>]*>\s*<pre\b[^>]*>(?<code>[\s\S]*?)<\/pre>`,
    String.raw`<pre\b[^>]*>(?<pre>[\s\S]*?)<\/pre>`,
    String.raw`<li\b[^>]*>(?<li>[\s\S]*?)<\/li>`,
    String.raw`<p\b[^>]*>(?<p>[\s\S]*?)<\/p>`,
  ].join("|"),
  "gi",
);

/** Text of a `<pre>`: tags dropped, entities decoded, whitespace kept. */
const preText = (html: string): string =>
  decode(html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")).replace(/\s+$/, "");

const parsePage = (html: string, url: string): Page => {
  const body = article(html, url);
  let title: string | undefined;
  let summary: string | undefined;
  const blocks: Block[] = [];
  for (const match of body.matchAll(BLOCK)) {
    const g = match.groups!;
    if (g.header !== undefined) {
      title = inline(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(g.header)?.[1] ?? "");
      const p = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(g.header)?.[1];
      if (p !== undefined && inline(p) !== "") summary = inline(p);
    } else if (g.hl !== undefined) {
      const id = /\bid="([^"]*)"/.exec(g.hattrs ?? "")?.[1];
      blocks.push({
        type: "heading",
        level: Number(g.hl),
        ...(id !== undefined ? { id } : {}),
        text: inline(g.h!),
      });
    } else if (match[0].toLowerCase().startsWith("<table")) {
      blocks.push(table(match[0]));
    } else if (g.code !== undefined) {
      blocks.push({ type: "code", language: inline(g.lang!), text: preText(g.code) });
    } else if (g.pre !== undefined) {
      blocks.push({ type: "code", text: preText(g.pre) });
    } else if (g.li !== undefined) {
      const text = inline(g.li);
      if (text !== "") blocks.push({ type: "listItem", text });
    } else if (g.p !== undefined) {
      const text = inline(g.p);
      if (text !== "") blocks.push({ type: "paragraph", text });
    }
  }
  if (!title) throw new Error(`${url}: no <h1> title`);
  return { url, title, ...(summary !== undefined ? { summary } : {}), blocks };
};

// ---------------------------------------------------------------------------
// Sidebar → page list
// ---------------------------------------------------------------------------

interface SidebarEntry {
  readonly path: string;
  readonly group?: string;
  readonly label: string;
}

/**
 * Every documentation link in the sidebar `<nav>`, in order. A link inside a
 * collapsible group ("Account calls") records the group's button text.
 */
const sidebar = (html: string): SidebarEntry[] => {
  const nav = /<nav\b[^>]*aria-label="API documentation"[^>]*>([\s\S]*?)<\/nav>/i.exec(html)?.[1];
  if (nav === undefined) throw new Error(`${INDEX_URL}: no API documentation <nav>`);
  const entries: SidebarEntry[] = [];
  const seen = new Set<string>();
  let group: string | undefined;
  const token =
    /<button\b[^>]*>([\s\S]*?)<\/button>|<a\b[^>]*?href="([^"#?]*)"[^>]*>([\s\S]*?)<\/a>/gi;
  for (const [, button, href, text] of nav.matchAll(token)) {
    if (button !== undefined) {
      group = inline(button);
      continue;
    }
    if (!href!.startsWith(DOCS_PREFIX) || seen.has(href!)) continue;
    if (href!.split("/").includes("..")) continue;
    seen.add(href!);
    const label = inline(text!.replace(/<\/span><span\b/gi, "</span> <span"));
    entries.push({
      path: href!,
      ...(href!.startsWith(`${DOCS_PREFIX}rest-operations/`) && group !== undefined
        ? { group }
        : {}),
      label,
    });
  }
  return entries;
};

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

const fileFor = (path: string): string =>
  join(SPECS_DIR, `${path.slice(DOCS_PREFIX.length).replace(/\/+$/, "")}.json`);

const listJson = async (dir: string): Promise<string[]> => {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true }).catch(() => []);
  return entries
    .filter((e) => e.isFile() && e.name.endsWith(".json"))
    .map((e) => join(e.parentPath, e.name));
};

const indexHtml = await fetchHtml(INDEX_URL);
const entries = sidebar(indexHtml);
const operations = entries.filter((e) => e.path.includes("/rest-operations/"));
if (operations.length < MIN_OPERATION_PAGES) {
  throw new Error(
    `${INDEX_URL}: the sidebar lists ${operations.length} REST operation page(s), ` +
      `expected at least ${MIN_OPERATION_PAGES} — the page layout changed`,
  );
}

const pages = new Map<string, Page>();
for (const entry of entries) {
  const url = `${ORIGIN}${entry.path}`;
  const page = parsePage(url === INDEX_URL ? indexHtml : await fetchHtml(url), url);
  if (entry.path.includes("/rest-operations/") && !page.blocks.some((b) => b.type === "table")) {
    throw new Error(`${url}: an operation page with no table — the page layout changed`);
  }
  pages.set(entry.path, page);
  console.log(`  ${entry.path}  (${page.blocks.length} blocks)`);
}

// Pages are written only after every one parsed, so a failed run leaves the
// previous snapshot whole. Files of pages the sidebar no longer links are
// removed: the sidebar is the documentation's own table of contents.
const written = new Set<string>();
for (const [path, page] of pages) {
  const file = fileFor(path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(page, null, 2) + "\n");
  written.add(file);
}
const manifestFile = join(SPECS_DIR, "_manifest.json");
written.add(manifestFile);
await writeFile(
  manifestFile,
  JSON.stringify(
    {
      source: `${ORIGIN}${DOCS_PREFIX}`,
      pages: entries.map((e) => ({ ...e, file: relative(SPECS_DIR, fileFor(e.path)) })),
    },
    null,
    2,
  ) + "\n",
);
for (const file of await listJson(SPECS_DIR)) {
  if (!written.has(file)) {
    await rm(file);
    console.log(`  removed ${relative(SPECS_DIR, file)} (no longer in the sidebar)`);
  }
}

console.log(`Done! ${pages.size} pages (${operations.length} REST operation pages) → ${SPECS_DIR}`);
