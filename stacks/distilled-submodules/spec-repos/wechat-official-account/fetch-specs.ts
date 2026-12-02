#!/usr/bin/env node
/**
 * Fetch the WeChat Official Account API reference into ../specs as Markdown.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * WeChat publishes no OpenAPI document or other machine-readable description
 * of the Official Accounts Platform API (api.weixin.qq.com). Its reference
 * serves every page as Markdown too (`<page>.md`, `text/markdown`), and
 * https://developers.weixin.qq.com/doc/llms.txt lists them. Each page holds
 * the call (`METHOD https://api.weixin.qq.com/...`) and its parameters as
 * JSON tables: the query, the request body, the response body, and one table
 * per nested object.
 *
 * The reference is written in Chinese. The English pages (`<page>.md?lang=en`)
 * are a translation that sometimes loses an inline code span or a table, so
 * the mirror keeps both: the `@distilled.cloud/wechat-official-account`
 * generator reads the structure from the Chinese page and the descriptions
 * from the English one where it has them whole.
 *
 * The service account reference (`/doc/service/api/`) is mirrored: it holds
 * every page of the subscription account reference (`/doc/subscription/api/`)
 * and the APIs only service accounts have.
 *
 * Files mirror the URL path below /doc/service/api/, once per language:
 *   page: https://developers.weixin.qq.com/doc/service/api/draftbox/draftmanage/api_draft_add.md
 *   file: ../specs/zh/draftbox/draftmanage/api_draft_add.md
 *   page: https://developers.weixin.qq.com/doc/service/api/draftbox/draftmanage/api_draft_add.md?lang=en
 *   file: ../specs/en/draftbox/draftmanage/api_draft_add.md
 *
 * `../specs/_manifest.json` lists every page, sorted. Pages are written
 * verbatim.
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const ORIGIN = "https://developers.weixin.qq.com";
const ROOT = "/doc/service/api";
const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");
const USER_AGENT =
  "Mozilla/5.0 (compatible; spec-mirror-wechat-official-account; +https://github.com/distilled-mirror/spec-mirror-wechat-official-account)";
const CONCURRENCY = 6;

/** 209 service account API pages on 2026-12-01. */
const MIN_PAGES = 180;

const PAGE_LINK = /\]\(\/doc\/service\/api\/([A-Za-z0-9_/-]+)\.md\)/g;

type Language = "zh" | "en";

/**
 * The section headings every API page has. The translation can drop one (the
 * English `imgQrcode` page has no response section), so an English page only
 * needs its call.
 */
const SECTIONS: Record<Language, readonly string[]> = {
  zh: ["## 1. 调用方式", "## 2. 请求参数", "## 3. 返回参数"],
  en: ["## 1. Call Method"],
};

const fetchText = async (path: string, markdown: boolean): Promise<string> => {
  const url = `${ORIGIN}${path}`;
  for (let attempt = 1; ; attempt++) {
    let failure: string;
    try {
      const response = await fetch(url, {
        headers: { "user-agent": USER_AGENT, accept: "text/markdown, text/plain" },
      });
      const text = await response.text();
      const type = response.headers.get("content-type") ?? "";
      // Pages come as text/markdown, llms.txt as text/plain. A page that
      // moved answers with the HTML of the docs site.
      if (response.ok && type.startsWith(markdown ? "text/markdown" : "text/")) {
        return text;
      }
      failure = `${response.status} ${response.statusText} (${type})`;
    } catch (error) {
      // The host sometimes closes a connection mid-body.
      failure = String(error);
    }
    if (attempt >= 3) throw new Error(`${url}: ${failure}`);
    await new Promise((done) => setTimeout(done, 1000 * attempt));
  }
};

/** An API page must start with its title and have the call, request and response sections. */
const checkPage = (language: Language, page: string, markdown: string): void => {
  const missing = SECTIONS[language].filter((heading) => !markdown.includes(`\n${heading}\n`));
  if (!markdown.startsWith("# ") || missing.length > 0 || !markdown.includes("\n```bash\n")) {
    throw new Error(
      `${ROOT}/${page}.md (${language}): not an API reference page${missing.length > 0 ? `, no ${missing.join(", ")}` : ""}`,
    );
  }
};

const main = async () => {
  const index = await fetchText("/doc/llms.txt", false);
  const pages = [...new Set([...index.matchAll(PAGE_LINK)].map((m) => m[1]!))].sort();
  if (pages.length < MIN_PAGES) {
    throw new Error(`llms.txt lists ${pages.length} API pages; expected at least ${MIN_PAGES}`);
  }

  const fetched = new Map<string, string>();
  const queue = pages.flatMap((page) =>
    (["zh", "en"] as const).map((lang) => [page, lang] as const),
  );
  while (queue.length > 0) {
    const batch = queue.splice(0, CONCURRENCY);
    const results = await Promise.all(
      batch.map(async ([page, language]) => {
        const markdown = await fetchText(
          `${ROOT}/${page}.md${language === "en" ? "?lang=en" : ""}`,
          true,
        );
        checkPage(language, page, markdown);
        return [`${language}/${page}`, markdown] as const;
      }),
    );
    for (const [key, markdown] of results) fetched.set(key, markdown);
  }

  // Replace the page directories whole, so a page WeChat removed leaves the mirror too.
  await mkdir(SPECS_DIR, { recursive: true });
  for (const language of ["zh", "en"]) {
    await rm(join(SPECS_DIR, language), { recursive: true, force: true });
  }
  for (const key of [...fetched.keys()].sort()) {
    const file = join(SPECS_DIR, `${key}.md`);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, fetched.get(key)!);
  }
  await writeFile(
    join(SPECS_DIR, "_manifest.json"),
    `${JSON.stringify({ source: `${ORIGIN}${ROOT}/`, index: `${ORIGIN}/doc/llms.txt`, pages }, null, 2)}\n`,
  );

  console.log(`wrote ${pages.length} pages in Chinese and in English to ${SPECS_DIR}`);
};

await main();
