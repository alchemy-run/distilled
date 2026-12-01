/**
 * docs-to-openapi -- the Threads API documentation pages → one OpenAPI
 * document.
 *
 * The spec mirror saves the Markdown twin of every Threads API documentation
 * page (see stacks/distilled-submodules/spec-repos/meta-threads/fetch-specs.ts).
 * The pages are read like this:
 *
 *   endpoints   every `## \`GET /{threads-user-id}/threads\`` section of a
 *               `reference/` page, with its `### Parameters` table and the
 *               page's `## Common parameters` that its "also uses these
 *               common parameters: ..." line names. A guide section that says
 *               "Use the `GET /access_token` endpoint", or that shows the
 *               request line alone in a code block
 *               (`POST https://graph.threads.com/oauth/access_token`), and
 *               has a `### Parameters` table adds the endpoints the
 *               reference leaves out (the token exchanges and the refresh).
 *   parameters  a row reads `` `name`<br><br>type `` | `**Required.**` or
 *               `**Optional.**`, a description, and `**Values:**` (an enum
 *               for a string, the items of a comma-separated list). A
 *               `{name}` in the path is a path label; every other parameter
 *               goes in the query string, for POST too, the way Meta's
 *               official sample app (github.com/fbsamples/threads_api)
 *               calls the API. Lists are comma-separated (`CommaDelimited`);
 *               the protocol sends an object JSON-encoded. `access_token` is
 *               the credentials' job and is left out.
 *   responses   the documentation types few responses. An output is built
 *               from what there is, every member optional (the Graph API
 *               returns only the fields asked for):
 *               - a `### Fields` table in the endpoint's section;
 *               - the `fields` parameter's values, typed from the example
 *                 responses where an example shows that field;
 *               - every example response of the endpoint: a guide's
 *                 ```bash curl ... ``` request, matched to the endpoint by
 *                 method, path and requested `fields`, and the ```json```
 *                 block after it.
 *               An endpoint that pages (`before`/`after`/`limit`) or whose
 *               example has a top-level `data` list answers
 *               `{ data: [item], paging }`, and the fields describe the item.
 *
 * Operation names come from the path: the first path label names the node
 * (`{threads-user-id}` → `User`), the rest the edge (`threads_publish` →
 * `ThreadsPublish`); GET is `get`, or `list` when it pages; POST on an edge
 * is `create`, on a node `update`; DELETE is `delete`.
 */
import * as fs from "node:fs";
import * as path from "node:path";

type Schema = Record<string, any>;

interface Manifest {
  readonly source: string;
  readonly pages: readonly string[];
}

export interface DocsToOpenApiResult {
  readonly spec: Schema;
  readonly warnings: readonly string[];
}

// ---------------------------------------------------------------------------
// Markdown
// ---------------------------------------------------------------------------

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/** The pages escape `{`, `}`, `<`, `&`, `@`, `'` and `"` as HTML entities. */
const decode = (text: string): string =>
  text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (whole, entity: string) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      return String.fromCodePoint(parseInt(entity.slice(2), 16));
    }
    if (entity.startsWith("#")) return String.fromCodePoint(parseInt(entity.slice(1), 10));
    return ENTITIES[entity.toLowerCase()] ?? whole;
  });

interface Table {
  readonly columns: readonly string[];
  readonly rows: ReadonlyArray<readonly string[]>;
}

interface CodeBlock {
  readonly lang: string;
  readonly text: string;
}

/** An `## ` section: its heading, its lines, and what they hold. */
interface Section {
  readonly page: string;
  readonly heading: string;
  /** Tables by the `### ` heading above them (`""` before any). */
  readonly tables: ReadonlyArray<{ readonly under: string; readonly table: Table }>;
  readonly code: readonly CodeBlock[];
  readonly prose: string;
}

const splitRow = (line: string): string[] =>
  line
    .trim()
    .slice(1, line.trim().endsWith("|") ? -1 : undefined)
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replace(/\\\|/g, "|").trim());

const readSections = (page: string, markdown: string): Section[] => {
  const sections: Section[] = [];
  let heading = "";
  let under = "";
  let tables: Array<{ under: string; table: { columns: string[]; rows: string[][] } }> = [];
  let code: CodeBlock[] = [];
  let prose: string[] = [];
  let fence: { lang: string; lines: string[] } | undefined;
  let table: { columns: string[]; rows: string[][] } | undefined;

  const flush = () => {
    if (heading !== "") {
      sections.push({ page, heading, tables, code, prose: prose.join("\n") });
    }
    tables = [];
    code = [];
    prose = [];
    under = "";
  };

  for (const raw of decode(markdown).split("\n")) {
    if (fence !== undefined) {
      if (/^```\s*$/.test(raw)) {
        code.push({ lang: fence.lang, text: fence.lines.join("\n") });
        fence = undefined;
      } else fence.lines.push(raw);
      continue;
    }
    const open = /^```(\w*)\s*$/.exec(raw);
    if (open !== null) {
      fence = { lang: open[1]!, lines: [] };
      table = undefined;
      continue;
    }
    if (raw.startsWith("|")) {
      if (/^\|\s*-{3}/.test(raw)) continue;
      const cells = splitRow(raw);
      if (table === undefined) {
        table = { columns: cells, rows: [] };
        tables.push({ under, table });
      } else table.rows.push(cells);
      continue;
    }
    table = undefined;
    const h2 = /^## (.*)$/.exec(raw);
    if (h2 !== null) {
      flush();
      heading = h2[1]!.trim();
      continue;
    }
    const h3 = /^###+ (.*)$/.exec(raw);
    if (h3 !== null) {
      under = h3[1]!.replace(/\s*\{#[^}]*\}\s*$/, "").trim();
      continue;
    }
    if (raw.trim() !== "") prose.push(raw.trim());
  }
  flush();
  return sections;
};

// ---------------------------------------------------------------------------
// Parameter and field rows
// ---------------------------------------------------------------------------

interface Row {
  readonly name: string;
  readonly type: string;
  readonly required: boolean;
  readonly description: string;
  /** `**Values:**`, in order. */
  readonly values: readonly string[];
}

/** `` `name`<br><br>numeric string `` → name and type. */
const readNameCell = (cell: string): { name: string; type: string } | undefined => {
  const m = /^`([^`]+)`(?:\s*\*\(default\)\*)?(?:<br>\s*<br>\s*(.*))?$/.exec(cell.trim());
  if (m === null) return undefined;
  return { name: m[1]!, type: (m[2] ?? "").trim() };
};

/** The values after `**Values:**`: `` `a`, `b` `` or a `* \`a\` — ...` list. */
const readValues = (description: string): string[] => {
  const at = description.indexOf("**Values:**");
  if (at === -1) return [];
  let rest = description.slice(at + "**Values:**".length);
  const next = rest.search(/<br>\s*<br>\s*\*\*|<br>\s*\*\*|\s\s<br>\s*\*\*/);
  if (next !== -1) rest = rest.slice(0, next);
  const bullets = [...rest.matchAll(/(?:^|<br>)\s*\*\s+`([^`]+)`/g)].map((m) => m[1]!);
  if (bullets.length > 0) return bullets;
  return [...rest.matchAll(/`([^`]+)`/g)].map((m) => m[1]!);
};

const readRows = (table: Table, where: string): Row[] => {
  const columns = table.columns.join("|");
  if (columns !== "Name|Description") {
    throw new Error(`docs: ${where}: unexpected table columns ${columns}`);
  }
  return table.rows.flatMap(([nameCell = "", description = ""]) => {
    const cell = readNameCell(nameCell);
    if (cell === undefined) throw new Error(`docs: ${where}: cannot read the row ${nameCell}`);
    return [
      {
        name: cell.name,
        type: cell.type,
        required: description.startsWith("**Required.**"),
        description: description
          .replace(/^\*\*(Required|Optional)\.\*\*\s*(<br>)?\s*/, "")
          .replace(/<br>/g, "\n")
          .trim(),
        values: readValues(description),
      },
    ];
  });
};

const isList = (row: Row): boolean =>
  /^list of /i.test(row.type) || /\bcomma-separated list\b/i.test(row.description);

/** The schema of a row's type. Lists are `CommaDelimited` in the query. */
const typeOf = (row: Row, where: string): Schema => {
  const type = row.type.toLowerCase();
  const item = (): Schema => {
    const base = /^list of (.*?)s?$/.exec(type)?.[1] ?? type;
    if (/^(numeric )?string$|^url string$/.test(base)) {
      return row.values.length > 0 ? { type: "string", enum: [...row.values] } : { type: "string" };
    }
    throw new Error(`docs: ${where}: cannot read the list type "${row.type}"`);
  };
  if (isList(row)) return { type: "array", items: item() };
  switch (type) {
    case "string":
      return row.values.length > 0 ? { type: "string", enum: [...row.values] } : { type: "string" };
    case "numeric string":
    case "url string":
    case "datetime":
      return { type: "string" };
    case "boolean":
      return { type: "boolean" };
    case "int":
    case "unixtime":
      return { type: "integer" };
    case "float":
      return { type: "number" };
    case "object":
      return { type: "object", additionalProperties: {} };
    default:
      throw new Error(`docs: ${where}: cannot read the type "${row.type}"`);
  }
};

// ---------------------------------------------------------------------------
// Example responses
// ---------------------------------------------------------------------------

/** Strip `// comments` outside strings and trailing commas, then parse. */
const parseExample = (text: string): unknown => {
  let out = "";
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (inString) {
      out += c;
      if (c === "\\") out += text[++i] ?? "";
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    if (c === "/" && text[i + 1] === "/") {
      while (i < text.length && text[i] !== "\n") i++;
      out += "\n";
      continue;
    }
    out += c;
  }
  // `...` stands for more of the same.
  const elided = out.replace(/^\s*\.\.\.\s*,?\s*$/gm, "");
  return JSON.parse(elided.replace(/,(\s*[}\]])/g, "$1"));
};

/** A schema for one example value. `null` says nothing about the type. */
const inferSchema = (value: unknown): Schema | undefined => {
  if (value === null) return undefined;
  if (typeof value === "string") return { type: "string" };
  if (typeof value === "boolean") return { type: "boolean" };
  if (typeof value === "number")
    return Number.isInteger(value) ? { type: "integer" } : { type: "number" };
  if (Array.isArray(value)) {
    let items: Schema | undefined;
    for (const v of value) items = mergeSchemas(items, inferSchema(v));
    return { type: "array", items: items ?? {} };
  }
  if (typeof value === "object") {
    const properties: Record<string, Schema> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      // `{ "<FIELD>": "<VALUE>" }` shows the shape of no field.
      if (/^<.*>$/.test(k)) continue;
      properties[k] = inferSchema(v) ?? {};
    }
    return { type: "object", properties };
  }
  return {};
};

/**
 * One schema that both describe. Two different types (an `integer` and a
 * `number` widen to `number`) or an open schema give `{}`.
 */
const mergeSchemas = (a: Schema | undefined, b: Schema | undefined): Schema | undefined => {
  if (a === undefined) return b;
  if (b === undefined) return a;
  const kind = (s: Schema) => (s.type === "integer" ? "number" : s.type);
  if (a.type === undefined || b.type === undefined || kind(a) !== kind(b)) return {};
  if (a.type === "object") {
    if (a.properties === undefined || b.properties === undefined) {
      return { type: "object", additionalProperties: {} };
    }
    const properties: Record<string, Schema> = { ...a.properties };
    for (const [k, v] of Object.entries<Schema>(b.properties)) {
      properties[k] = k in properties ? (mergeSchemas(properties[k], v) ?? {}) : v;
    }
    return { ...a, properties };
  }
  if (a.type === "array") return { type: "array", items: mergeSchemas(a.items, b.items) ?? {} };
  if (a.enum !== undefined || b.enum !== undefined) {
    const values = [...new Set([...(a.enum ?? []), ...(b.enum ?? [])])];
    return a.enum !== undefined && b.enum !== undefined ? { ...a, enum: values } : { type: a.type };
  }
  return a.type === b.type ? a : { type: "number" };
};

interface Example {
  readonly method: string;
  readonly segments: readonly string[];
  readonly fields: readonly string[];
  readonly response: unknown;
  readonly where: string;
}

const API_URL = /https:\/\/graph\.threads\.(?:com|net)(?:\/v\d+\.\d+)?(\/[^\s"'\\]*)/;

/** Every curl request in a section with the JSON block that follows it. */
const examplesOf = (section: Section, warnings: string[]): Example[] => {
  const out: Example[] = [];
  section.code.forEach((block, i) => {
    if (!/\bcurl\b/.test(block.text)) return;
    const url = API_URL.exec(block.text);
    if (url === null) return;
    const answer = section.code[i + 1];
    if (answer === undefined || answer.lang !== "json") return;
    const where = `${section.page}.md "${section.heading}"`;
    let response: unknown;
    try {
      response = parseExample(answer.text);
    } catch {
      warnings.push(`${where}: an example response is not JSON; skipped`);
      return;
    }
    // `curl -G -d k=v` is a GET with `k=v` in the query.
    const asGet = /\s-G\b|--get\b/.test(block.text);
    const explicit = /-X\s+(GET|POST|DELETE)\b/.exec(block.text)?.[1];
    const method =
      explicit ?? (asGet ? "GET" : /\s(-d|-F|--data[\w-]*)\s/.test(block.text) ? "POST" : "GET");
    const [pathPart = "", query = ""] = url[1]!.split("?");
    const data = [...block.text.matchAll(/(?:-d|--data-urlencode)\s+"([^"]*)"/g)].map((m) => m[1]!);
    const params = new URLSearchParams([query, ...(asGet ? data : [])].join("&"));
    const fields = params.get("fields")?.split(",") ?? [];
    const segments = pathPart.split("/").filter((s) => s !== "");
    out.push({ method, segments, fields, response, where });
  });
  return out;
};

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

interface Endpoint {
  readonly method: string;
  /** `/{threads_user_id}/threads` */
  readonly route: string;
  readonly segments: ReadonlyArray<{ readonly label?: string; readonly literal?: string }>;
  readonly summary: string;
  readonly params: readonly Row[];
  readonly fields?: readonly Row[];
  readonly docs: string;
}

const ENDPOINT_HEADING = /^`(GET|POST|DELETE) (\/[^`?\s]*)[^`]*`/;
const USE_ENDPOINT = /\bUse the `(GET|POST|DELETE) (\/[^`?\s]*)[^`]*` endpoint\b/;
/** A code block that holds only a request line: `POST https://graph.threads.com/oauth/access_token`. */
const REQUEST_LINE =
  /^(GET|POST|DELETE) https:\/\/graph\.threads\.(?:com|net)(?:\/v\d+\.\d+)?(\/[^?\s]*)\s*$/;

const label = (name: string): string => name.replace(/-/g, "_");

const segmentsOf = (route: string) =>
  route
    .split("/")
    .filter((s) => s !== "")
    .map((s) => {
      const m = /^\{([^}]+)\}$/.exec(s);
      return m ? { label: m[1]! } : { literal: s };
    });

const pascal = (s: string): string =>
  s
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");

/** Words of a path label or a placeholder (`threads-user-id`, `<THREADS_USER_ID>`). */
const words = (s: string): string[] =>
  s
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w !== "" && w !== "id");

/** A path segment's words; the Graph API's `me` is the token's user. */
const placeholderWords = (segment: string): string[] =>
  segment === "me" ? ["user"] : words(segment);

export const docsToOpenApi = (specsDir: string): DocsToOpenApiResult => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(specsDir, "_manifest.json"), "utf8"),
  ) as Manifest;
  const warnings: string[] = [];
  const DOCS = manifest.source;

  const sections: Section[] = [];
  for (const page of manifest.pages) {
    sections.push(
      ...readSections(page, fs.readFileSync(path.join(specsDir, `${page}.md`), "utf8")),
    );
  }

  const endpoints = new Map<string, Endpoint>();
  const add = (
    method: string,
    rawRoute: string,
    section: Section,
    params: Row[],
    fields?: Row[],
  ) => {
    const route = rawRoute.replace(/\{([^}]+)\}/g, (_, name: string) => `{${label(name)}}`);
    const key = `${method} ${route}`;
    if (endpoints.has(key)) return false;
    const summary = section.prose.split("\n")[0] ?? "";
    endpoints.set(key, {
      method,
      route,
      segments: segmentsOf(route),
      summary,
      params,
      ...(fields ? { fields } : {}),
      docs: `${DOCS}/${section.page}`,
    });
    return true;
  };

  /** The `### Parameters` rows of a section. */
  const paramsOf = (section: Section, common: Map<string, Row>): Row[] => {
    const where = `${section.page}.md "${section.heading}"`;
    const rows: Row[] = [];
    for (const { under, table } of section.tables) {
      if (under === "Parameters") rows.push(...readRows(table, where));
    }
    const uses = /also uses these \[?common parameters\]?(?:\([^)]*\))?:\s*(.*)$/m.exec(
      section.prose,
    );
    for (const [, name] of (uses?.[1] ?? "").matchAll(/`([^`]+)`/g)) {
      const row = common.get(name!);
      if (row === undefined) throw new Error(`docs: ${where}: no common parameter ${name}`);
      if (!rows.some((r) => r.name === name)) rows.push(row);
    }
    return rows;
  };

  const fieldsOf = (section: Section): Row[] | undefined => {
    const tables = section.tables.filter((t) => t.under === "Fields");
    if (tables.length === 0) return undefined;
    // Only a typed table (`` `name`<br><br>type ``) types a response.
    const rows = tables.flatMap((t) =>
      readRows(t.table, `${section.page}.md "${section.heading}"`),
    );
    return rows.every((r) => r.type !== "") ? rows : undefined;
  };

  // The reference pages.
  const byPage = new Map<string, Section[]>();
  for (const s of sections) byPage.set(s.page, [...(byPage.get(s.page) ?? []), s]);
  for (const page of manifest.pages.filter((p) => p.startsWith("reference/"))) {
    const pageSections = byPage.get(page) ?? [];
    const common = new Map<string, Row>();
    for (const s of pageSections.filter((s) => s.heading === "Common parameters")) {
      for (const { table } of s.tables) {
        for (const row of readRows(table, `${page}.md common parameters`))
          common.set(row.name, row);
      }
    }
    for (const section of pageSections) {
      const m = ENDPOINT_HEADING.exec(section.heading);
      if (m === null) continue;
      if (!add(m[1]!, m[2]!, section, paramsOf(section, common), fieldsOf(section))) {
        throw new Error(`docs: ${page}.md: ${m[1]} ${m[2]} is described twice`);
      }
    }
  }
  // Endpoints only a guide describes.
  for (const section of sections) {
    if (section.page.startsWith("reference/")) continue;
    const m =
      USE_ENDPOINT.exec(section.prose) ??
      section.code.map((block) => REQUEST_LINE.exec(block.text.trim())).find((r) => r !== null) ??
      null;
    if (m === null || !section.tables.some((t) => t.under === "Parameters")) continue;
    const route = m[2]!.replace(/\{([^}]+)\}/g, (_, name: string) => `{${label(name)}}`);
    if (endpoints.has(`${m[1]} ${route}`)) continue;
    add(m[1]!, m[2]!, section, paramsOf(section, new Map()), fieldsOf(section));
    warnings.push(`${m[1]} ${m[2]}: from the guide ${section.page}.md (no reference page)`);
  }

  // ---- Example responses ----

  /**
   * The names `fields` takes: its `**Values:**`, or the `### Fields` table
   * of the section its description links to (`retrieve-posts#fields`).
   */
  const fieldValues = (e: Endpoint): readonly string[] => {
    const row = e.params.find((p) => p.name === "fields");
    if (row === undefined) return [];
    if (row.values.length > 0) return row.values;
    const link = /\]\([^)]*\/documentation\/threads\/([a-z0-9/_-]+)#fields\)/.exec(row.description);
    if (link === null) return [];
    const table = (byPage.get(link[1]!) ?? [])
      .flatMap((s) => s.tables)
      .find((t) => t.under === "Fields");
    if (table === undefined)
      throw new Error(`docs: ${e.route}: no Fields table at ${link[1]}#fields`);
    return readRows(table.table, `${link[1]}.md fields`).map((r) => r.name);
  };

  const examples = new Map<string, unknown[]>();
  /**
   * Every field name's schemas, from every example. Where examples disagree
   * (`id` is a string on a post and a number on a location), the type most
   * examples show wins.
   */
  const seen = new Map<string, Schema[]>();
  const learn = (value: unknown) => {
    if (Array.isArray(value)) return value.forEach(learn);
    if (value === null || typeof value !== "object") return;
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === "data" || k === "paging") {
        learn(v);
        continue;
      }
      const schema = inferSchema(v);
      if (schema !== undefined && !/^<.*>$/.test(k)) seen.set(k, [...(seen.get(k) ?? []), schema]);
    }
  };
  const fieldType = (name: string): Schema => {
    const all = seen.get(name) ?? [];
    const kinds = new Map<string, Schema[]>();
    for (const s of all) kinds.set(String(s.type), [...(kinds.get(String(s.type)) ?? []), s]);
    const top = [...kinds.values()].sort((a, b) => b.length - a.length)[0] ?? [];
    return top.reduce<Schema | undefined>((acc, s) => mergeSchemas(acc, s), undefined) ?? {};
  };

  for (const section of sections) {
    for (const example of examplesOf(section, warnings)) {
      learn(example.response);
      // The route with the most literal segments that fits the path, then
      // the one whose labels name the placeholders (`/<THREADS_MEDIA_ID>`
      // against `/{threads_media_id}` and `/{location_id}`), then the one
      // whose `fields` take most of the fields the example asks for.
      const candidates = [...endpoints.entries()].filter(
        ([, e]) =>
          e.method === example.method &&
          e.segments.length === example.segments.length &&
          e.segments.every((s, i) => s.label !== undefined || s.literal === example.segments[i]),
      );
      const keepBest = (
        list: typeof candidates,
        score: (e: Endpoint) => number,
      ): typeof candidates => {
        const top = Math.max(...list.map(([, e]) => score(e)));
        return list.filter(([, e]) => score(e) === top);
      };
      let matches = keepBest(candidates, (e) => e.segments.filter((s) => s.literal).length);
      matches = keepBest(matches, (e) =>
        e.segments.reduce((n, s, i) => {
          if (s.label === undefined) return n;
          const said = new Set(placeholderWords(example.segments[i]!));
          return n + words(s.label).filter((w) => said.has(w)).length;
        }, 0),
      );
      matches = keepBest(matches, (e) => {
        const values = fieldValues(e);
        return example.fields.filter((f) => values.includes(f)).length;
      });
      if (matches.length !== 1) continue;
      const [key] = matches[0]!;
      examples.set(key, [...(examples.get(key) ?? []), example.response]);
    }
  }

  // ---- OpenAPI ----

  const PAGING: Schema = {
    type: "object",
    properties: {
      cursors: {
        type: "object",
        properties: { before: { type: "string" }, after: { type: "string" } },
      },
      next: { type: "string" },
      previous: { type: "string" },
    },
  };

  const paths: Record<string, Record<string, Schema>> = {};
  const operationIds = new Set<string>();

  for (const [key, e] of endpoints) {
    const where = key;
    const labels = e.segments.filter((s) => s.label !== undefined).map((s) => s.label!);
    const pages = e.params.some((p) => ["after", "before", "limit"].includes(p.name));
    const shown = examples.get(key) ?? [];
    const listShaped =
      pages ||
      shown.some(
        (r) => typeof r === "object" && r !== null && Array.isArray((r as { data?: unknown }).data),
      );

    // Name: the first label is the node, the rest of the path the edge.
    const first = e.segments[0]!;
    const node =
      first.label !== undefined
        ? pascal(first.label.replace(/^threads_/, "").replace(/_id$/, ""))
        : "";
    const edge = pascal(
      (first.label === undefined ? e.segments : e.segments.slice(1))
        .map((s) => s.literal ?? "")
        .join("_"),
    );
    const onNode = edge === "";
    const verb =
      e.method === "GET"
        ? pages
          ? "list"
          : "get"
        : e.method === "POST"
          ? onNode
            ? "update"
            : "create"
          : "delete";
    const operationId = `${verb}${node}${edge}`;
    if (operationIds.has(operationId)) {
      throw new Error(`docs: ${where}: operation name ${operationId} is taken`);
    }
    operationIds.add(operationId);

    const parameters: Schema[] = [];
    for (const row of e.params) {
      if (row.name === "access_token") continue;
      const asLabel = label(row.name);
      if (labels.includes(asLabel)) {
        parameters.push({
          name: asLabel,
          in: "path",
          required: true,
          description: row.description,
          schema: { type: "string" },
        });
        continue;
      }
      const schema = typeOf(row, `${where} ${row.name}`);
      parameters.push({
        name: row.name,
        in: "query",
        required: row.required,
        description: row.description,
        schema,
      });
    }
    for (const l of labels) {
      if (!parameters.some((p) => p.in === "path" && p.name === l)) {
        throw new Error(`docs: ${where}: no parameter row for the path label {${l}}`);
      }
    }

    // What one returned object holds: the examples first, then the Fields
    // table over them, then every `fields` name no example shows.
    let item: Schema = { type: "object", properties: {} };
    for (const response of shown) {
      const value =
        listShaped && typeof response === "object" && response !== null && "data" in response
          ? (response as { data: unknown }).data
          : response;
      const inferred =
        Array.isArray(value) && listShaped ? inferSchema(value)?.items : inferSchema(value);
      item = mergeSchemas(item, inferred) ?? item;
    }
    if (item.type !== "object" || item.properties === undefined) {
      item = { type: "object", properties: {} };
    }
    if (e.fields !== undefined) {
      const [wrapper, ...rest] = e.fields;
      const typed = (rows: readonly Row[]): Record<string, Schema> =>
        Object.fromEntries(
          rows.map((r) => [
            r.name,
            { ...typeOf(r, `${where} field ${r.name}`), description: r.description },
          ]),
        );
      item =
        wrapper?.name === "data" && /\bwrapper\b/i.test(wrapper.description)
          ? { type: "object", properties: { data: { type: "object", properties: typed(rest) } } }
          : { type: "object", properties: { ...item.properties, ...typed(e.fields) } };
    }
    for (const field of fieldValues(e)) item.properties[field] ??= fieldType(field);
    if (item.type !== "object") item = { type: "object", properties: {} };
    if (shown.length === 0 && fieldValues(e).length === 0 && e.fields === undefined) {
      warnings.push(`${where}: no field list, Fields table or example; the output is open`);
      item = { type: "object", additionalProperties: {} };
    }
    const output: Schema = listShaped
      ? {
          type: "object",
          properties: { data: { type: "array", items: item }, paging: PAGING },
        }
      : item;

    (paths[e.route] ??= {})[e.method.toLowerCase()] = {
      operationId,
      summary: e.summary,
      externalDocs: { url: e.docs },
      parameters,
      responses: {
        "200": { description: "OK", content: { "application/json": { schema: output } } },
      },
    };
  }

  return {
    spec: {
      openapi: "3.0.3",
      info: {
        title: "Threads API",
        version: "1.0",
        description: `Generated from the Threads API documentation at ${DOCS}`,
      },
      servers: [{ url: "https://graph.threads.net" }],
      paths,
    },
    warnings,
  };
};
