/**
 * docs-to-openapi -- the LinkedIn API documentation pages → one OpenAPI
 * document.
 *
 * LinkedIn documents its REST API on Microsoft Learn as prose with sample
 * requests and responses; it publishes no machine-readable description. The
 * spec mirror saves the Markdown of every page of the Marketing and Consumer
 * tables of contents (see
 * stacks/distilled-submodules/spec-repos/linkedin/fetch-specs.ts). The pages
 * are read like this:
 *
 *   requests   every code block whose first line is a request line,
 *              `POST https://api.linkedin.com/rest/posts` (the `http` tab of
 *              a sample, or a bare block). The `curl` tab beside it, and the
 *              lines under the request line, give its headers
 *              (`X-RestLi-Method: PARTIAL_UPDATE`); a form body
 *              (`grant_type=refresh_token&...`) under a
 *              `Content-Type: application/x-www-form-urlencoded` line makes
 *              a form operation.
 *   bodies     JSON under the request line in its own block, or the JSON
 *              block right after the request, before any heading.
 *   responses  the first JSON block under a heading that says "Response"
 *              (`#### Sample Response`) before the next request; for a GET
 *              or a form, which send no JSON, else the first JSON block
 *              after it.
 *   parameters a table right under a GET request, headed `Field`,
 *              `Parameter` or `Name`, adds the parameters it lists to those
 *              of the sample's query string.
 *
 * Every sample is then read as a Rest.li request (LinkedIn's protocol,
 * https://linkedin.github.io/rest.li/):
 *
 *   path       `/rest/` (versioned) or `/v2/`, then collections and keys in
 *              turn: `/rest/socialActions/{key}/comments/{key}`. A key is a
 *              path label named after its collection (`socialActionId`,
 *              `commentId`); a compound key `(account:{x},user:{y})` keeps
 *              its parentheses and has a label per part (`account`,
 *              `user`). A key that nests another (`(adEntity:(...))`) or a
 *              batch key in the path is not read.
 *   query      `q=<finder>` and `action=<action>` pick the method and stay
 *              in its URI (`/rest/posts?q=author`); `ids=List(...)` makes a
 *              batch get; every other parameter is a member, typed from the
 *              sample's value read as Rest.li data (`List(a,b)` a list,
 *              `(k:v)` an object, up to 15 digits an integer, `true`/`false`
 *              a boolean, the rest a string). A method Rest.li tells apart
 *              by its `X-RestLi-Method` header (`PARTIAL_UPDATE`,
 *              `BATCH_GET`, ...) carries it in {@link RestliRequest}.
 *   method     GET on a key is a get, with `ids` a batch get, with `q` a
 *              finder (`find<Collection>By<Finder>`), else a get-all
 *              (`list<Collection>`); POST on a collection is a create (or a
 *              batch method its `X-RestLi-Method` names), with `action` an
 *              action, and on a key a partial update; PUT on a key is an
 *              update (`replace`), DELETE on a key a delete. A POST with
 *              `ids` that sends no body and no other Rest.li method, or
 *              whose curl tab says `BATCH_GET`, is a batch get: some pages'
 *              `http` tab says POST where their curl tab sends GET.
 *
 * Several samples of the same method merge: their parameters, and the
 * schemas inferred from their bodies and responses. Every member is
 * optional, since a sample shows what one call sent or received, not what
 * the API requires. A create answers `201` with the new entity's id in the
 * `x-restli-id` header, which the output carries.
 *
 * Pages under `shared/api-guide/` describe the protocol with made-up
 * resources (`/v2/{service}`, `sampleService`) and are not read for
 * operations.
 */

import * as fs from "node:fs";
import * as path from "node:path";

type Schema = Record<string, any>;

interface Manifest {
  readonly source: string;
  readonly version: string;
  readonly pages: readonly string[];
}

/** What the OpenAPI document cannot say about an operation. */
export interface RestliRequest {
  /** The request's URI, with the finder or action as a literal query (`/rest/posts?q=author`). */
  readonly uri: string;
  /** The `X-RestLi-Method` header it sends (`BATCH_GET`), where Rest.li needs one. */
  readonly method?: string;
}

export interface DocsToOpenApiResult {
  readonly spec: Schema;
  /** By operation id. */
  readonly requests: Readonly<Record<string, RestliRequest>>;
  readonly warnings: readonly string[];
}

/** The host of the versioned and v2 REST APIs, and the OAuth 2.0 host. */
export const API_HOST = "https://api.linkedin.com";
export const OAUTH_HOST = "https://www.linkedin.com";

// ---------------------------------------------------------------------------
// Markdown
// ---------------------------------------------------------------------------

interface Block {
  readonly lang: string;
  readonly text: string;
  /** The heading above the block (`""` before any). */
  readonly heading: string;
  /**
   * The nearest heading above the block that names what it does, not
   * `#### Sample Request` (the page's title before any).
   */
  readonly topic: string;
  /** Counts headings: two blocks with the same value have no heading between them. */
  readonly headingIndex: number;
  /** A Markdown table (`lang` is `"|"`): its header row, then its rows. */
  readonly rows?: ReadonlyArray<readonly string[]>;
}

const splitRow = (line: string): string[] =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim());

/** `# [http](#tab/http)` opens a tab of a sample; it is not a heading. */
const TAB = /^#+\s*\[[^\]]*\]\(#tab\//;

const readBlocks = (markdown: string): { blocks: Block[]; title: string } => {
  const blocks: Block[] = [];
  let heading = "";
  let topic = "";
  let headingIndex = 0;
  let title = "";
  let fence: { lang: string; lines: string[]; marker: string } | undefined;
  let table: string[][] | undefined;
  for (const raw of markdown.split(/\r?\n/)) {
    if (fence === undefined && raw.trim().startsWith("|")) {
      if (table === undefined) {
        table = [];
        blocks.push({
          lang: "|",
          text: "",
          heading,
          topic: topic || title,
          headingIndex,
          rows: table,
        });
      }
      if (!/^\|[\s:|-]+\|?$/.test(raw.trim())) table.push(splitRow(raw));
      continue;
    }
    table = undefined;
    if (fence !== undefined) {
      if (raw.trim() === fence.marker) {
        blocks.push({
          lang: fence.lang,
          text: fence.lines.join("\n"),
          heading,
          topic: topic || title,
          headingIndex,
        });
        fence = undefined;
      } else fence.lines.push(raw);
      continue;
    }
    const open = /^\s*(```+)\s*([\w-]*)/.exec(raw);
    if (open !== null) {
      fence = { lang: open[2]!.toLowerCase(), lines: [], marker: open[1]! };
      continue;
    }
    if (TAB.test(raw)) continue;
    const h = /^(#{1,6})\s+(.*)$/.exec(raw);
    if (h !== null) {
      heading = h[2]!.replace(/\s*#+\s*$/, "").trim();
      headingIndex++;
      if (h[1] === "#" && title === "") title = heading.replace(/\s*-\s*LinkedIn.*$/, "");
      else if (!/\b(samples?|examples?|request|response|curl|http)\b/i.test(heading))
        topic = heading;
    }
  }
  return { blocks, title };
};

// ---------------------------------------------------------------------------
// JSON samples
// ---------------------------------------------------------------------------

/**
 * Strip `// comments` outside strings, `...` lines and trailing commas, then
 * parse.
 */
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
  const elided = out.replace(/^\s*\.\.\.\s*,?\s*$/gm, "");
  return JSON.parse(elided.replace(/,(\s*[}\]])/g, "$1"));
};

const isJsonBlock = (block: Block): boolean =>
  block.lang === "json" || (block.lang === "" && /^\s*[[{]/.test(block.text));

/** A schema for one sample value. `null` says nothing about the type. */
const inferSchema = (value: unknown): Schema | undefined => {
  if (value === null) return undefined;
  if (typeof value === "string") return { type: "string" };
  if (typeof value === "boolean") return { type: "boolean" };
  if (typeof value === "number")
    return Number.isSafeInteger(value) ? { type: "integer", format: "int64" } : { type: "number" };
  if (Array.isArray(value)) {
    let items: Schema | undefined;
    for (const v of value) items = mergeSchemas(items, inferSchema(v));
    return { type: "array", items: items ?? {} };
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    // A map keyed by URNs or ids (`results: { "urn:li:...": {...} }`) is a
    // map, not a structure with those names.
    if (entries.length > 0 && entries.every(([k]) => !/^[A-Za-z_$][\w$]*$/.test(k))) {
      let values: Schema | undefined;
      for (const [, v] of entries) values = mergeSchemas(values, inferSchema(v));
      return { type: "object", additionalProperties: values ?? {} };
    }
    const properties: Record<string, Schema> = {};
    for (const [k, v] of entries) properties[k] = inferSchema(v) ?? {};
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
      const values = mergeSchemas(
        a.properties === undefined ? a.additionalProperties : undefined,
        b.properties === undefined ? b.additionalProperties : undefined,
      );
      return a.properties === undefined && b.properties === undefined
        ? { type: "object", additionalProperties: values ?? {} }
        : { type: "object", additionalProperties: {} };
    }
    const properties: Record<string, Schema> = { ...a.properties };
    for (const [k, v] of Object.entries<Schema>(b.properties)) {
      properties[k] = k in properties ? (mergeSchemas(properties[k], v) ?? {}) : v;
    }
    return { type: "object", properties };
  }
  if (a.type === "array") return { type: "array", items: mergeSchemas(a.items, b.items) ?? {} };
  return a.type === b.type ? a : { type: "number" };
};

// ---------------------------------------------------------------------------
// Rest.li
// ---------------------------------------------------------------------------

const decodeComponent = (text: string): string => {
  try {
    return decodeURIComponent(text.replace(/\+/g, " "));
  } catch {
    return text;
  }
};

/**
 * A Rest.li 2.0 value (`List(a,b)`, `(k:v,k2:List(x))`, `urn%3Ali%3A...`)
 * as data, or `undefined` when its parentheses do not balance.
 */
const parseRestli = (text: string): unknown => {
  let at = 0;
  const value = (): unknown => {
    if (text.startsWith("List(", at)) {
      at += "List(".length;
      const items: unknown[] = [];
      if (text[at] === ")") {
        at++;
        return items;
      }
      for (;;) {
        items.push(value());
        if (text[at] === ",") at++;
        else if (text[at] === ")") {
          at++;
          return items;
        } else throw new Error("unbalanced List");
      }
    }
    if (text[at] === "(") {
      at++;
      const record: Record<string, unknown> = {};
      if (text[at] === ")") {
        at++;
        return record;
      }
      for (;;) {
        const colon = text.indexOf(":", at);
        if (colon === -1) throw new Error("no key");
        const key = decodeComponent(text.slice(at, colon));
        at = colon + 1;
        record[key] = value();
        if (text[at] === ",") at++;
        else if (text[at] === ")") {
          at++;
          return record;
        } else throw new Error("unbalanced record");
      }
    }
    const end = text.slice(at).search(/[,()]/);
    const raw = end === -1 ? text.slice(at) : text.slice(at, at + end);
    at += raw.length;
    return decodeComponent(raw);
  };
  try {
    const out = value();
    return at === text.length ? out : undefined;
  } catch {
    return undefined;
  }
};

/** A schema for Rest.li data read from a query string. */
const restliSchema = (value: unknown): Schema => {
  if (Array.isArray(value)) {
    let items: Schema | undefined;
    for (const v of value) items = mergeSchemas(items, restliSchema(v));
    return { type: "array", items: items ?? { type: "string" } };
  }
  if (value !== null && typeof value === "object") {
    const properties: Record<string, Schema> = {};
    for (const [k, v] of Object.entries(value)) properties[k] = restliSchema(v);
    return { type: "object", properties };
  }
  const text = String(value);
  if (/^-?\d{1,15}$/.test(text)) return { type: "integer", format: "int64" };
  if (text === "true" || text === "false") return { type: "boolean" };
  return { type: "string" };
};

// ---------------------------------------------------------------------------
// Samples
// ---------------------------------------------------------------------------

interface Sample {
  readonly method: string;
  readonly server: string;
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly form?: Readonly<Record<string, string>>;
  /** Parameters a table right under a GET request names. */
  readonly documented: ReadonlyMap<string, Schema>;
  readonly body?: unknown;
  readonly response?: unknown;
  readonly page: string;
  readonly heading: string;
  readonly topic: string;
}

const REQUEST_LINE =
  /^\s*['"]?(GET|POST|PUT|PATCH|DELETE)['"]?\s+['"]?(https:\/\/(?:api|www)\.linkedin\.com\/.*)$/;

/** The request line of a block, as method and URL, or undefined. */
const requestLine = (block: Block): { method: string; url: string; rest: string[] } | undefined => {
  if (block.lang === "curl" || block.lang === "bash" || block.lang === "shell") return undefined;
  const lines = block.text.split("\n").filter((l) => l.trim() !== "");
  // `\`\`\`POST` then the URL alone on the next line.
  if (/^(get|post|put|patch|delete)$/.test(block.lang) && /^\s*https:\/\//.test(lines[0] ?? "")) {
    lines[0] = `${block.lang.toUpperCase()} ${lines[0]!.trim()}`;
  }
  const m = REQUEST_LINE.exec(lines[0] ?? "");
  if (m === null) return undefined;
  const url = m[2]!
    .replace(/\s+HTTP\/[\d.]+\s*$/, "")
    .replace(/\s*\\\s*$/, "")
    .replace(/['"]\s*$/, "")
    .trim();
  return { method: m[1]!, url, rest: lines.slice(1) };
};

/**
 * The parameters of a table under a GET request: a first column headed
 * `Field`, `Parameter` or `Name`, typed from a `Type` or `Format` column
 * (`int` and `long` an integer, `boolean` a boolean, the rest a string).
 */
const tableParams = (rows: ReadonlyArray<readonly string[]>): Map<string, Schema> => {
  const params = new Map<string, Schema>();
  const [header = [], ...body] = rows;
  if (!/^(field|parameters?|name|query parameters?)$/i.test(header[0] ?? "")) return params;
  const typeColumn = header.findIndex((c) => /^(type|format)$/i.test(c));
  for (const row of body) {
    const name = (row[0] ?? "")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[`*\\]/g, "")
      .trim();
    if (!/^[A-Za-z][\w.]*$/.test(name)) continue;
    const type = typeColumn === -1 ? "" : (row[typeColumn] ?? "");
    params.set(
      name,
      /^\s*(int|integer|long)\b/i.test(type)
        ? { type: "integer", format: "int64" }
        : /^\s*boolean\b/i.test(type)
          ? { type: "boolean" }
          : { type: "string" },
    );
  }
  return params;
};

/** `-H 'Name: value'` and `Name: value` lines. */
const headersIn = (lines: readonly string[]): Record<string, string> => {
  const headers: Record<string, string> = {};
  for (const line of lines) {
    const m =
      /(?:-H|--header)\s+['"]([A-Za-z-]+):\s*([^'"]*)['"]/.exec(line) ??
      /^\s*([A-Za-z][A-Za-z-]+):\s*(\S.*)$/.exec(line);
    if (m !== null) headers[m[1]!.toLowerCase()] = m[2]!.trim();
  }
  return headers;
};

const samplesOf = (page: string, markdown: string, warnings: string[]): Sample[] => {
  const { blocks } = readBlocks(markdown);
  const samples: Sample[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i]!;
    const request = requestLine(block);
    if (request === undefined) continue;
    const where = `${page}.md "${block.heading}"`;
    const server = request.url.startsWith(OAUTH_HOST) ? OAUTH_HOST : API_HOST;
    const headers = headersIn(request.rest);
    let form: Record<string, string> | undefined;
    if (/x-www-form-urlencoded/.test(headers["content-type"] ?? "")) {
      // `a=1&b=2` on one line, or one `a=1` a line.
      const fields = request.rest
        .map((l) => l.trim())
        .filter((l) => /^[\w.]+=/.test(l))
        .flatMap((l) => [...new URLSearchParams(l)]);
      if (fields.length > 0) form = Object.fromEntries(fields);
    }
    let body: unknown;
    let response: unknown;
    const documented = new Map<string, Schema>();
    let firstJson: Block | undefined;
    const parse = (b: Block): unknown => {
      try {
        return parseExample(b.text);
      } catch {
        warnings.push(`${where}: a JSON sample is not JSON; skipped`);
        return undefined;
      }
    };
    // A body written in the request's own block, under its request line.
    const inline = request.rest.findIndex((l) => /^\s*[{[]/.test(l));
    if (inline !== -1 && request.method !== "GET" && form === undefined) {
      body = parse({ ...block, text: request.rest.slice(inline).join("\n") });
    }
    for (let j = i + 1; j < blocks.length; j++) {
      const next = blocks[j]!;
      if (requestLine(next) !== undefined) break;
      if (next.rows !== undefined) {
        if (request.method === "GET" && next.headingIndex === block.headingIndex) {
          for (const [name, schema] of tableParams(next.rows)) documented.set(name, schema);
        }
        continue;
      }
      if (next.lang === "curl" || /^\s*curl\b/.test(next.text)) {
        Object.assign(headers, { ...headersIn(next.text.split("\n")), ...headers });
        continue;
      }
      if (!isJsonBlock(next)) continue;
      if (
        body === undefined &&
        response === undefined &&
        request.method !== "GET" &&
        form === undefined &&
        next.headingIndex === block.headingIndex
      ) {
        body = parse(next);
        continue;
      }
      if (/response/i.test(next.heading)) {
        response = parse(next);
        break;
      }
      // A request with no body to send: the JSON under it is what it gets.
      if (firstJson === undefined && (request.method === "GET" || form !== undefined)) {
        firstJson = next;
      }
    }
    if (response === undefined && firstJson !== undefined) response = parse(firstJson);
    samples.push({
      method: request.method,
      server,
      url: request.url,
      headers,
      ...(form ? { form } : {}),
      documented,
      ...(body !== undefined ? { body } : {}),
      ...(response !== undefined ? { response } : {}),
      page,
      heading: block.heading,
      topic: block.topic,
    });
  }
  return samples;
};

// ---------------------------------------------------------------------------
// Operations
// ---------------------------------------------------------------------------

type Kind =
  | "get"
  | "batchGet"
  | "finder"
  | "getAll"
  | "create"
  | "batchCreate"
  | "action"
  | "partialUpdate"
  | "batchPartialUpdate"
  | "update"
  | "batchUpdate"
  | "delete"
  | "batchDelete"
  | "form";

/** The `X-RestLi-Method` header each kind sends, where Rest.li needs one. */
const RESTLI_METHOD: Partial<Record<Kind, string>> = {
  batchCreate: "BATCH_CREATE",
  partialUpdate: "PARTIAL_UPDATE",
  batchPartialUpdate: "BATCH_PARTIAL_UPDATE",
  batchUpdate: "BATCH_UPDATE",
  batchDelete: "BATCH_DELETE",
  batchGet: "BATCH_GET",
};

interface Operation {
  readonly kind: Kind;
  readonly method: string;
  readonly server: string;
  readonly route: string;
  readonly collections: readonly string[];
  readonly labels: readonly string[];
  readonly finder?: string;
  readonly action?: string;
  readonly summary: string;
  readonly docs: string;
  readonly query: Map<string, Schema>;
  readonly form?: Map<string, Schema>;
  body?: Schema;
  response?: Schema;
}

const pascal = (s: string): string =>
  s
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");

/** `adAccounts` → `adAccount`, `posts` → `post`; a name without `s` stays. */
const singular = (collection: string): string =>
  collection.endsWith("ies")
    ? `${collection.slice(0, -3)}y`
    : /[^s]s$/.test(collection)
      ? collection.slice(0, -1)
      : collection;

const COLLECTION = /^[a-zA-Z][a-zA-Z0-9]*$/;

/** The route of a sample's path, or why it cannot be read. */
const routeOf = (
  pathname: string,
): { route: string; collections: string[]; labels: string[]; endsOnKey: boolean } | string => {
  const segments = pathname.split("/").filter((s) => s !== "");
  const [prefix, ...rest] = segments;
  if (prefix !== "rest" && prefix !== "v2" && prefix !== "oauth") return `not a REST path`;
  if (prefix === "oauth") {
    return { route: pathname, collections: rest, labels: [], endsOnKey: false };
  }
  const collections: string[] = [];
  const labels: string[] = [];
  const parts: string[] = [prefix];
  for (let i = 0; i < rest.length; i++) {
    const segment = rest[i]!;
    if (i % 2 === 0) {
      if (!COLLECTION.test(segment)) return `"${segment}" is not a collection name`;
      collections.push(segment);
      parts.push(segment);
      continue;
    }
    if (segment.includes("=")) return `a batch key in the path`;
    const decoded = decodeComponent(segment);
    if (decoded.startsWith("(")) {
      const inner = decoded.slice(1, decoded.endsWith(")") ? -1 : undefined);
      if (inner.includes("(")) return `the nested key ${decoded}`;
      const names: string[] = [];
      for (const pair of inner.split(",")) {
        const name = pair.split(/[:=]/)[0]!.trim();
        if (!COLLECTION.test(name)) return `the compound key ${decoded}`;
        names.push(name);
      }
      labels.push(...names);
      parts.push(`(${names.map((n) => `${n}:{${n}}`).join(",")})`);
      continue;
    }
    const label = `${singular(collections.at(-1)!)}Id`;
    labels.push(label);
    parts.push(`{${label}}`);
  }
  return {
    route: `/${parts.join("/")}`,
    collections,
    labels,
    endsOnKey: rest.length % 2 === 0 && rest.length > 0,
  };
};

const kindOf = (
  sample: Sample,
  endsOnKey: boolean,
  query: { q?: string; action?: string; ids: boolean },
): Kind | undefined => {
  const restli = sample.headers["x-restli-method"]?.toUpperCase().replace(/[^A-Z_]/g, "");
  if (sample.form !== undefined) return "form";
  switch (sample.method) {
    case "GET":
      if (endsOnKey) return "get";
      if (query.ids) return "batchGet";
      if (query.q !== undefined) return "finder";
      return "getAll";
    case "POST":
      if (query.action !== undefined) return "action";
      if (endsOnKey) return "partialUpdate";
      if (restli === "BATCH_CREATE") return "batchCreate";
      if (restli === "BATCH_PARTIAL_UPDATE") return "batchPartialUpdate";
      if (restli === "PARTIAL_UPDATE" || restli === "BATCH_UPDATE") return undefined;
      return "create";
    case "PUT":
      if (endsOnKey) return "update";
      if (query.ids) return "batchUpdate";
      return undefined;
    case "DELETE":
      if (endsOnKey) return "delete";
      if (query.ids) return "batchDelete";
      return undefined;
    default:
      return undefined;
  }
};

/** The operation's name: its kind's verb and the path's collections. */
const nameOf = (op: Operation): string => {
  if (op.kind === "form") return `create${pascal(singular(op.collections.at(-1)!))}`;
  const parents = op.collections.slice(0, -1).map((c) => pascal(singular(c)));
  const last = op.collections.at(-1)!;
  const one = [...parents, pascal(singular(last))].join("");
  const many = [...parents, pascal(last)].join("");
  switch (op.kind) {
    case "get":
      return `get${one}`;
    case "batchGet":
      return `batchGet${many}`;
    case "finder":
      return `find${many}By${pascal(op.finder!)}`;
    case "getAll":
      return op.collections.length === 1 && op.labels.length === 0 && last === singular(last)
        ? `get${one}`
        : `list${many}`;
    case "create":
      return `create${one}`;
    case "batchCreate":
      return `batchCreate${many}`;
    case "action":
      return `${op.action}${pascal(one)}`;
    case "partialUpdate":
      return `update${one}`;
    case "batchPartialUpdate":
      return `batchUpdate${many}`;
    case "update":
      return `replace${one}`;
    case "batchUpdate":
      return `batchReplace${many}`;
    case "delete":
      return `delete${one}`;
    case "batchDelete":
      return `batchDelete${many}`;
  }
};

/** The parameters of a sample's query string, Rest.li-decoded. */
const queryOf = (search: string) => {
  const params = new Map<string, unknown>();
  let q: string | undefined;
  let action: string | undefined;
  let ids = false;
  for (const pair of search.replace(/^\?/, "").split("&")) {
    if (pair === "") continue;
    const eq = pair.indexOf("=");
    const name = decodeComponent(eq === -1 ? pair : pair.slice(0, eq));
    const raw = eq === -1 ? "" : pair.slice(eq + 1);
    if (name === "q") q = decodeComponent(raw);
    else if (name === "action") action = decodeComponent(raw);
    else {
      if (name === "ids") ids = true;
      if (/^[A-Za-z][\w.]*$/.test(name)) params.set(name, parseRestli(raw) ?? decodeComponent(raw));
    }
  }
  return { params, q, action, ids };
};

/**
 * The operation's request: its URI with the finder or the action as a
 * literal query (`/rest/posts?q=author`), and its `X-RestLi-Method`.
 */
const requestOf = (op: Operation): RestliRequest => {
  const query = op.finder ? `?q=${op.finder}` : op.action ? `?action=${op.action}` : "";
  const method = RESTLI_METHOD[op.kind];
  return { uri: `${op.route}${query}`, ...(method ? { method } : {}) };
};

/**
 * The operation's path in the OpenAPI document. One Rest.li collection
 * serves several methods on the same HTTP method and path, which an OpenAPI
 * path item cannot hold apart, so the key carries what tells them apart:
 * the finder or action, and the `X-RestLi-Method` as a fragment
 * (`/rest/posts#BATCH_GET`). OpenAPI → Smithy keeps the path only;
 * `convert.ts` puts each operation's {@link RestliRequest} back.
 */
const pathKeyOf = (op: Operation): string => {
  const { uri, method } = requestOf(op);
  return `${uri}${method ? `#${method}` : ""}`;
};

export const docsToOpenApi = (specsDir: string): DocsToOpenApiResult => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(specsDir, "_manifest.json"), "utf8"),
  ) as Manifest;
  const warnings: string[] = [];

  const samples: Sample[] = [];
  for (const page of manifest.pages) {
    if (page.startsWith("shared/api-guide/")) continue;
    const markdown = fs.readFileSync(path.join(specsDir, `${page}.md`), "utf8");
    samples.push(...samplesOf(page, markdown, warnings));
  }

  const operations = new Map<string, Operation>();
  for (const docSample of samples) {
    const where = `${docSample.page}.md "${docSample.heading}"`;
    // Some batch gets' http tab says `POST .../posts?ids=...` where their
    // curl tab sends GET with `X-RestLi-Method: batch_get`, as Rest.li does.
    const restliMethod = docSample.headers["x-restli-method"]?.toUpperCase();
    const batchGetAsPost =
      docSample.method === "POST" &&
      /[?&]ids=/.test(docSample.url) &&
      (restliMethod === "BATCH_GET" ||
        (restliMethod === undefined && docSample.body === undefined));
    const sample: Sample = batchGetAsPost ? { ...docSample, method: "GET" } : docSample;
    // Placeholders with spaces (`{encoded ugcPostUrn}`) are one key.
    const url = sample.url.replace(/\{[^}]*\}/g, (p) => p.replace(/\s+/g, "_"));
    const [, pathname = "", search = ""] =
      /^https:\/\/[^/]+(\/[^?#\s]*)(\?[^#\s]*)?/.exec(url) ?? [];
    const route = routeOf(pathname);
    if (typeof route === "string") {
      warnings.push(`${where}: ${sample.method} ${pathname}: ${route}; skipped`);
      continue;
    }
    if (sample.server === OAUTH_HOST && sample.form === undefined) continue;
    const query = queryOf(search);
    const kind = kindOf(sample, route.endsOnKey, query);
    if (kind === undefined) {
      warnings.push(`${where}: ${sample.method} ${pathname}: no Rest.li method; skipped`);
      continue;
    }
    if (route.collections.length === 0) continue;
    const key = [
      sample.server,
      sample.method,
      route.route,
      kind,
      kind === "finder" ? query.q : "",
      kind === "action" ? query.action : "",
    ].join(" ");
    let op = operations.get(key);
    if (op === undefined) {
      op = {
        kind,
        method: sample.method,
        server: sample.server,
        route: route.route,
        collections: route.collections,
        labels: route.labels,
        ...(kind === "finder" ? { finder: query.q! } : {}),
        ...(kind === "action" ? { action: query.action! } : {}),
        summary: sample.topic,
        docs: `${manifest.source}${sample.page}`,
        query: new Map(),
        ...(sample.form ? { form: new Map() } : {}),
      };
      operations.set(key, op);
    }
    for (const [name, value] of query.params) {
      op.query.set(name, mergeSchemas(op.query.get(name), restliSchema(value)) ?? {});
    }
    for (const [name, schema] of sample.documented) {
      if (!op.query.has(name) && name !== "q" && name !== "action") op.query.set(name, schema);
    }
    for (const name of Object.keys(sample.form ?? {})) op.form?.set(name, { type: "string" });
    if (sample.body !== undefined) op.body = mergeSchemas(op.body, inferSchema(sample.body));
    if (sample.response !== undefined) {
      op.response = mergeSchemas(op.response, inferSchema(sample.response));
    }
  }

  // A get-all sample with parameters on a collection that has finders is a
  // finder's sample that leaves out its `q` (the parameter overview above
  // the real sample).
  for (const [key, op] of operations) {
    if (op.kind !== "getAll" || op.query.size === 0) continue;
    const finders = [...operations.values()].filter(
      (o) => o.kind === "finder" && o.route === op.route && o.server === op.server,
    );
    if (finders.length === 0) continue;
    operations.delete(key);
    // Its parameters belong to the one finder that takes them all.
    const names = [...op.query.keys()];
    const takers = finders.filter((f) => names.every((n) => f.query.has(n)));
    if (takers.length !== 1) {
      warnings.push(`GET ${op.route}: parameters without a finder (${op.docs}); skipped`);
      continue;
    }
    for (const [name, schema] of op.query) {
      takers[0]!.query.set(name, mergeSchemas(takers[0]!.query.get(name), schema) ?? {});
    }
  }

  // ---- OpenAPI ----

  const paths: Record<string, Record<string, Schema>> = {};
  const requests: Record<string, RestliRequest> = {};
  const names = new Map<string, string>();
  /** `/rest/` wins over `/v2/` for one name; v2 operations come second. */
  const ordered = [...operations.values()].sort(
    (a, b) => Number(a.route.startsWith("/v2/")) - Number(b.route.startsWith("/v2/")),
  );
  const entries: Array<{ key: string; method: string; operation: Schema }> = [];
  for (const op of ordered) {
    const operationId = nameOf(op);
    const taken = names.get(operationId);
    if (taken !== undefined) {
      warnings.push(
        `${op.method} ${op.route}: ${operationId} already names ${taken}; skipped (${op.docs})`,
      );
      continue;
    }
    names.set(operationId, `${op.method} ${op.route}`);
    requests[operationId] = requestOf(op);

    const parameters: Schema[] = op.labels.map((name) => ({
      name,
      in: "path",
      required: true,
      schema: { type: "string" },
    }));
    for (const [name, schema] of [...op.query].sort(([a], [b]) => a.localeCompare(b))) {
      if (op.labels.includes(name)) continue;
      parameters.push({ name, in: "query", required: false, schema });
    }

    const objectOrOpen = (schema: Schema | undefined): Schema =>
      schema?.type === "object" ? schema : { type: "object", additionalProperties: {} };
    const created = op.kind === "create" || op.kind === "batchCreate";
    const output = objectOrOpen(op.response);
    const responses: Schema = created
      ? {
          "201": {
            description: "Created",
            headers: {
              "x-restli-id": {
                description: "The id of the created entity.",
                schema: { type: "string" },
              },
            },
            ...(op.response ? { content: { "application/json": { schema: output } } } : {}),
          },
        }
      : {
          "200": { description: "OK", content: { "application/json": { schema: output } } },
        };

    const requestBody =
      op.form !== undefined
        ? {
            content: {
              "application/x-www-form-urlencoded": {
                schema: {
                  type: "object",
                  properties: Object.fromEntries(op.form),
                },
              },
            },
          }
        : op.body?.type === "object"
          ? { content: { "application/json": { schema: op.body } } }
          : undefined;

    entries.push({
      key: pathKeyOf(op),
      method: op.method.toLowerCase(),
      operation: {
        operationId,
        summary: op.summary,
        externalDocs: { url: op.docs },
        ...(op.server === OAUTH_HOST ? { servers: [{ url: OAUTH_HOST }] } : {}),
        parameters,
        ...(requestBody ? { requestBody } : {}),
        responses,
      },
    });
  }
  // OpenAPI → Smithy names an operation's input and output `<Op>Request` and
  // `<Op>Response`, and a later shape with a name already taken gets a
  // number. An operation whose own name ends that way (`getLeadFormResponse`,
  // on `leadFormResponses`) goes first, so the number lands on the other
  // operation's output shape, never on an operation.
  const late = (e: (typeof entries)[number]) =>
    Number(!/(Request|Response)$/.test(e.operation.operationId));
  for (const { key, method, operation } of [...entries].sort((a, b) => late(a) - late(b))) {
    (paths[key] ??= {})[method] = operation;
  }

  return {
    spec: {
      openapi: "3.0.3",
      info: {
        title: "LinkedIn API",
        version: manifest.version,
        description: `Generated from the LinkedIn API documentation at ${manifest.source}`,
      },
      servers: [{ url: API_HOST }],
      paths,
    },
    requests,
    warnings,
  };
};
