/**
 * docs-to-openapi -- the WeChat Official Account API reference pages → one
 * OpenAPI document.
 *
 * The spec mirror saves the Markdown twin of every API page, in Chinese and
 * in English (see
 * stacks/distilled-submodules/spec-repos/wechat-official-account/fetch-specs.ts).
 * Every page has the same layout:
 *
 *   # <title>
 *   接口英文名：draft_add            the API's name: the operationId
 *   ## 1. 调用方式
 *   ```bash
 *   POST https://api.weixin.qq.com/cgi-bin/draft/add?access_token=ACCESS_TOKEN
 *   ```                             the method and the path
 *   ## 2. 请求参数
 *   ### 查询参数 `Query String Parameters`    the query
 *   ### 请求体 `Request Payload`              the body, or 无 (none)
 *   ### Body.articles(Array) `Object Payload` one table per nested object
 *   ### Body.button(Array).type `Enum`        the values of a member
 *   ## 3. 返回参数
 *   ### 返回体 `Response Payload`             the response body
 *   ### Res.item(Array) `Object Payload`
 *
 * and each table is a JSON array of rows: `参数名` (name), `类型` (type),
 * `必填` (required, 是 or 否; response rows have none), `说明` (description).
 *
 * The structure comes from the Chinese page, which is the reference; the
 * English one is its translation and sometimes loses a table or breaks its
 * JSON. The titles and descriptions come from the English page (generated
 * modules keep their doc comments Latin-1, so Chinese text would not read):
 * where the translation lost an inline code span
 * (`\u0000INLINECODE_n\u0000`), the description shows `...`, and a member
 * the English page lacks has no description.
 *
 * Types read: `string`, `number` / `int` / `Int` / `timestamp` (numbers),
 * `boolean`, `object` (the `Object Payload` table at its path, or any object
 * when there is none), `objarray` (a list of those), `array` (a list of
 * strings: OpenIDs, media ids, URLs), `numarray` and `formdata` (a file: the
 * body is then multipart/form-data). `-` is any value. A nested table's path
 * is its parent's, then `.<member>`, with `(Array)` after a list member
 * (the reference sometimes leaves that out, and both are read).
 *
 * Every page but the token pages lists `access_token`, the API call
 * credential, in its query. It stays a member, optional: the protocol fills
 * it in from the credentials when the call leaves it out.
 *
 * Some APIs are documented on more than one page (an invoice API under each
 * invoice scenario): the first page, in the manifest's order, is read, and
 * the others are named in a warning.
 */
import * as fs from "node:fs";
import * as path from "node:path";

const DOCS_ORIGIN = "https://developers.weixin.qq.com";
const API_ORIGIN = "https://api.weixin.qq.com";

/** Said of the `access_token` member, which the protocol fills in. */
const FILLED_IN = "Filled in from the credentials when the call leaves it out.";

type Schema = Record<string, any>;

interface Manifest {
  readonly source: string;
  readonly pages: readonly string[];
}

/** One row of a parameter table, in either language. */
interface Row {
  readonly name: string;
  readonly type: string;
  /** `undefined` for response rows. */
  readonly required: boolean | undefined;
  readonly description: string;
}

interface Table {
  readonly rows: readonly Row[];
  /** The values of an `Enum` table. */
  readonly values: readonly string[];
  readonly kind: "object" | "enum";
}

interface Page {
  readonly title: string;
  readonly name: string | undefined;
  readonly intro: string;
  readonly call: { readonly method: string; readonly url: string } | undefined;
  /** By path: `Query`, `Body`, `Res`, `Body.articles(Array)`, ... */
  readonly tables: ReadonlyMap<string, Table>;
}

/** Row keys of each language. */
const KEYS = {
  zh: {
    name: "参数名",
    type: "类型",
    required: "必填",
    yes: "是",
    no: "否",
    description: "说明",
    value: "枚举值",
  },
  en: {
    name: "Parameter",
    type: "Type",
    required: "Required",
    yes: "Yes",
    no: "No",
    description: "Description",
    value: "Enum Value",
  },
} as const;

type Language = keyof typeof KEYS;

/** The top-level tables, by the label every language gives them. */
const TOP_LEVEL: Record<string, string> = {
  "Query String Parameters": "Query",
  "Request Payload": "Body",
  "Response Payload": "Res",
};

const isRecord = (u: unknown): u is Record<string, unknown> =>
  typeof u === "object" && u !== null && !Array.isArray(u);

const text = (u: unknown): string => (typeof u === "string" ? u.trim() : "");

/** Links to other pages of the docs site become absolute links to their HTML pages. */
const absoluteLinks = (markdown: string): string =>
  markdown.replace(
    /\]\((\/[^)\s]*)\)/g,
    (_, href: string) => `](${DOCS_ORIGIN}${href.replace(/(?:\.en)?\.md(?=#|$)/, ".html")})`,
  );

/** The NUL character that brackets a lost inline code span. */
const NUL = String.fromCharCode(0);

/**
 * An English text, with `...` where the translation lost an inline code span
 * (`<NUL>INLINECODE_4<NUL>`: every other piece between NULs).
 */
const english = (value: string | undefined): string =>
  absoluteLinks(
    (value ?? "")
      .split(NUL)
      .map((piece, i) => (i % 2 === 1 && /^INLINECODE_\d+$/.test(piece) ? "`...`" : piece))
      .join(""),
  );

const readPage = (file: string, language: Language): Page => {
  const lines = fs.readFileSync(file, "utf8").split("\n");
  const title = /^# (.+)$/.exec(lines[0] ?? "")?.[1]?.trim();
  if (title === undefined) throw new Error(`${file}: no "# <title>" heading`);

  let name: string | undefined;
  const intro: string[] = [];
  let call: Page["call"];
  const tables = new Map<string, Table>();

  let section = 0; // the `## n.` section the line is in
  let heading: { path: string; kind: Table["kind"] } | undefined;
  let fence: { lang: string; lines: string[] } | undefined;

  for (const line of lines.slice(1)) {
    if (fence !== undefined) {
      if (!line.startsWith("```")) {
        fence.lines.push(line);
        continue;
      }
      const body = fence.lines.join("\n");
      if (fence.lang === "bash" && section === 1 && call === undefined) {
        const m = /^(GET|POST)\s+(\S+)/.exec(body.trim());
        if (m) call = { method: m[1]!, url: m[2]! };
      } else if (fence.lang === "json" && (section === 2 || section === 3) && heading) {
        const table = tables.has(heading.path)
          ? undefined
          : readTable(file, heading, body, language);
        if (table !== undefined) tables.set(heading.path, table);
        heading = undefined;
      }
      fence = undefined;
      continue;
    }
    const open = /^```\s*(\w*)/.exec(line);
    if (open) {
      fence = { lang: open[1]!.toLowerCase(), lines: [] };
      continue;
    }
    const h2 = /^## (\d+)\./.exec(line);
    if (h2) {
      section = Number(h2[1]);
      heading = undefined;
      continue;
    }
    const h3 = /^### (.*?)\s*`([^`]+)`\s*$/.exec(line);
    if (h3 && (section === 2 || section === 3)) {
      const [, label, kind] = h3;
      const top = TOP_LEVEL[kind!];
      heading =
        top !== undefined
          ? { path: top, kind: "object" }
          : kind === "Object Payload" || kind === "Enum"
            ? { path: label!.trim(), kind: kind === "Enum" ? "enum" : "object" }
            : undefined;
      continue;
    }
    if (section === 0) {
      const apiName = /^(?:接口英文名|API English Name)\s*[：:]\s*(\S+)/.exec(line);
      if (apiName) name = apiName[1];
      else if (line.trim() !== "" && !line.startsWith(">") && !line.startsWith("[")) {
        intro.push(line.trim());
      }
      continue;
    }
  }
  return { title, name, intro: intro.join("\n"), call, tables };
};

const readTable = (
  file: string,
  heading: { path: string; kind: Table["kind"] },
  json: string,
  language: Language,
): Table | undefined => {
  const keys = KEYS[language];
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (cause) {
    // The translation can break a table (a raw control character in a
    // string); the Chinese table is the one read for the structure.
    if (language === "en") return undefined;
    throw new Error(`${file}: ${heading.path}: the table is not JSON (${String(cause)})`);
  }
  if (!Array.isArray(parsed)) throw new Error(`${file}: ${heading.path}: the table is not a list`);
  const rows: Row[] = [];
  const values: string[] = [];
  for (const row of parsed) {
    if (!isRecord(row)) continue;
    if (heading.kind === "enum") {
      const value = text(row[keys.value]);
      if (value !== "") values.push(value);
      continue;
    }
    const required = text(row[keys.required]);
    rows.push({
      name: text(row[keys.name]),
      type: text(row[keys.type]),
      required: required === keys.yes ? true : required === keys.no ? false : undefined,
      description: text(row[keys.description]),
    });
  }
  return { rows, values, kind: heading.kind };
};

export interface DocsToOpenApiResult {
  readonly spec: Schema;
  /** Every operation's name, as the reference spells it (`draft_add`, `getAccessToken`). */
  readonly operations: readonly string[];
  readonly warnings: readonly string[];
}

export const docsToOpenApi = (specsDir: string): DocsToOpenApiResult => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(specsDir, "_manifest.json"), "utf8"),
  ) as Manifest;
  const warnings: string[] = [];
  const paths: Record<string, Record<string, Schema>> = {};
  const operations: string[] = [];
  const seen = new Map<string, string>();

  for (const page of manifest.pages) {
    const zhFile = path.join(specsDir, "zh", `${page}.md`);
    const enFile = path.join(specsDir, "en", `${page}.md`);
    const zh = readPage(zhFile, "zh");
    const en = fs.existsSync(enFile) ? readPage(enFile, "en") : undefined;
    const where = `${page}.md`;

    if (zh.call === undefined) throw new Error(`docs: ${where}: no "METHOD URL" call`);
    const url = new URL(zh.call.url);
    if (url.origin !== API_ORIGIN) {
      throw new Error(`docs: ${where}: the call is on ${url.origin}, not ${API_ORIGIN}`);
    }
    const method = zh.call.method.toLowerCase();
    const route = `${zh.call.method} ${url.pathname}`;
    const first = seen.get(route);
    if (first !== undefined) {
      warnings.push(`${route}: documented again by ${where}; read from ${first}.md`);
      continue;
    }
    seen.set(route, page);
    const name = zh.name ?? en?.name;
    if (name === undefined) throw new Error(`docs: ${where}: no API English name`);

    /** A member's description, from the English page's table at the same path. */
    const describe = (tablePath: string, member: string): string =>
      english(en?.tables.get(tablePath)?.rows.find((row) => row.name === member)?.description);

    const typeOf = (row: Row, tablePath: string, upload: { found: boolean }): Schema => {
      const at = `${where}: ${tablePath}.${row.name}`;
      const child = (suffix: string) => zh.tables.get(`${tablePath}.${row.name}${suffix}`);
      const nested = (list: boolean): Schema => {
        const table = list ? (child("(Array)") ?? child("")) : (child("") ?? child("(Array)"));
        if (table === undefined || table.kind !== "object" || table.rows.length === 0) {
          return { type: "object", additionalProperties: true };
        }
        const tableKey =
          list && child("(Array)") ? `${tablePath}.${row.name}(Array)` : `${tablePath}.${row.name}`;
        return objectOf(table, tableKey, upload);
      };
      switch (row.type.toLowerCase()) {
        case "string": {
          const values = child("")?.kind === "enum" ? child("")!.values : [];
          return values.length > 0 ? { type: "string", enum: [...values] } : { type: "string" };
        }
        case "number":
        case "int":
        case "timestamp":
          return { type: "number" };
        case "boolean":
          return { type: "boolean" };
        case "object":
          return nested(false);
        case "objarray":
          return { type: "array", items: nested(true) };
        case "array":
          return { type: "array", items: { type: "string" } };
        case "numarray":
          return { type: "array", items: { type: "number" } };
        case "formdata":
          upload.found = true;
          return { type: "string", format: "binary" };
        case "-":
          return {};
        default:
          throw new Error(`docs: ${at}: cannot read the type "${row.type}"`);
      }
    };

    /** The object a table describes. */
    const objectOf = (table: Table, tablePath: string, upload: { found: boolean }): Schema => {
      const properties: Record<string, Schema> = {};
      const required: string[] = [];
      for (const row of table.rows) {
        if (row.name === "") continue;
        const description = describe(tablePath, row.name);
        properties[row.name] = {
          ...typeOf(row, tablePath, upload),
          ...(description !== "" ? { description } : {}),
        };
        if (row.required === true) required.push(row.name);
      }
      return {
        type: "object",
        properties,
        ...(required.length > 0 ? { required } : {}),
      };
    };

    // ---- Query ----

    const parameters: Schema[] = [];
    for (const row of zh.tables.get("Query")?.rows ?? []) {
      if (row.name === "") continue;
      const upload = { found: false };
      const schema = typeOf(row, "Query", upload);
      if (upload.found || schema.type === "object" || schema.items?.type === "object") {
        throw new Error(`docs: ${where}: the query member ${row.name} is not a scalar`);
      }
      // The API call credential (a link to the access_token page): the
      // protocol fills it in from the credentials.
      const credential =
        row.name === "access_token" && row.description.includes("api_getaccesstoken");
      const description = describe("Query", row.name);
      parameters.push({
        name: row.name,
        in: "query",
        required: credential ? false : row.required === true,
        description: credential
          ? [description.replace(/\.?$/, "."), FILLED_IN].filter((s) => s !== ".").join(" ")
          : description,
        schema,
      });
    }

    // ---- Body ----

    const bodyTable = zh.tables.get("Body");
    let requestBody: Schema | undefined;
    if (bodyTable !== undefined && bodyTable.rows.length > 0) {
      if (method === "get") {
        // The token page lists its query a second time as a body.
        warnings.push(`${route}: ${where} documents a body for a GET; it is left out`);
      } else {
        const upload = { found: false };
        const schema = objectOf(bodyTable, "Body", upload);
        const clash = Object.keys(schema.properties).filter((member) =>
          parameters.some((parameter) => parameter.name === member),
        );
        if (clash.length > 0) {
          throw new Error(`docs: ${where}: ${clash.join(", ")} in both the query and the body`);
        }
        requestBody = {
          required: (schema.required?.length ?? 0) > 0,
          content: { [upload.found ? "multipart/form-data" : "application/json"]: { schema } },
        };
      }
    }

    // ---- Response ----

    const resTable = zh.tables.get("Res");
    const response =
      resTable !== undefined && resTable.rows.length > 0
        ? objectOf(resTable, "Res", { found: false })
        : { type: "object", properties: {} };

    const summary = en?.title ?? name;
    const intro = english(en?.intro);
    const docs = `${DOCS_ORIGIN}/doc/service/api/${page}.html`;
    operations.push(name);
    (paths[url.pathname] ??= {})[method] = {
      operationId: name,
      summary,
      ...(intro !== "" ? { description: intro } : {}),
      externalDocs: { url: docs },
      ...(parameters.length > 0 ? { parameters } : {}),
      ...(requestBody !== undefined ? { requestBody } : {}),
      responses: {
        "200": {
          description: "The response body. A failure has a non-zero `errcode`.",
          content: { "application/json": { schema: response } },
        },
      },
    };
  }

  const names = new Set<string>();
  for (const name of operations) {
    if (names.has(name)) throw new Error(`docs: two APIs are named ${name}`);
    names.add(name);
  }

  return {
    spec: {
      openapi: "3.0.3",
      info: {
        title: "WeChat Official Account API",
        version: "1",
        description: `Generated from the WeChat Official Account API reference at ${manifest.source}`,
      },
      servers: [{ url: API_ORIGIN }],
      paths,
    },
    operations,
    warnings,
  };
};
