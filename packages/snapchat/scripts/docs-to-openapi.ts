/**
 * docs-to-openapi — Snap's API reference pages (markdown) → an OpenAPI 3
 * document, for the APIs Snap documents only as pages: the Marketing (Ads)
 * API and the Public Profile API.
 *
 * The spec mirror holds one markdown file per docs page and a
 * `_manifest.json` listing them (stacks/distilled-submodules/spec-repos/
 * snapchat/fetch-specs.ts). Every rule here is about the page format, never
 * about one operation or field; a fix for one operation is a patch in
 * `patches/<service>/`.
 *
 * What a page says about an operation, and where this reads it:
 *
 *   endpoint   a method and a URL on `adsapi.snapchat.com` or
 *              `businessapi.snapchat.com`, on one line (`` `GET https://…` ``,
 *              `GET [https://…](…)`) or as a method line followed by the URL
 *              in a code block. Example curl commands are not endpoints.
 *   name       the nearest heading above the endpoint that is not a label
 *              such as "HTTP Request" or "Parameters" ("Create a Campaign")
 *   section    that heading up to the next heading of a higher level, or of
 *              the same level that is not a label; an endpoint's examples
 *              are in its section
 *   parameters the `Parameter` table: rows named in the path are labels,
 *              the others are query parameters of a GET or DELETE
 *   request    the JSON after `-d` (or `-F` fields) in the section's curl
 *   response   the first JSON example in the section that is not the request
 *
 * Types come from the examples: a JSON string is a string, a number a
 * number, and so on. Every member is optional, since an example shows what
 * one call sent or got back, not what every call must.
 */

import * as fs from "node:fs";
import * as path from "node:path";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
type Method = (typeof METHODS)[number];

/** The API hosts, and the `servers` name an operation on each one gets. */
export const HOSTS = {
  "adsapi.snapchat.com": "ads",
  "businessapi.snapchat.com": "business",
} as const;

// ---------------------------------------------------------------------------
// Markdown → blocks
// ---------------------------------------------------------------------------

interface Heading {
  readonly kind: "heading";
  readonly line: number;
  readonly level: number;
  readonly text: string;
}
interface Code {
  readonly kind: "code";
  readonly line: number;
  readonly text: string;
}
interface Table {
  readonly kind: "table";
  readonly line: number;
  readonly header: readonly string[];
  readonly rows: readonly (readonly string[])[];
}
interface Text {
  readonly kind: "text";
  readonly line: number;
  readonly text: string;
}
type Block = Heading | Code | Table | Text;

/** Markdown inline text → plain text: no escapes, link targets, anchors or emphasis. */
const plain = (s: string): string =>
  s
    .replace(/\[\u200b?\*\*\]\(#[^)]*\)/g, "") // heading anchor `[​**](#id "Copy to clipboard")`
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // [text](url) → text
    .replace(/<(https?:\/\/[^>]+)>/g, "$1") // <url> → url
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/\\([\\`*_{}[\]()#+\-.!&|<>~])/g, "$1")
    .replace(/\*\*|__|`/g, "")
    .replace(/\u200b/g, "")
    .trim();

const splitRow = (line: string): string[] => {
  const cells: string[] = [];
  let cell = "";
  for (let i = 0; i < line.length; i++) {
    const c = line[i]!;
    if (c === "\\" && line[i + 1] === "|") {
      cell += "|";
      i++;
    } else if (c === "|") {
      cells.push(cell);
      cell = "";
    } else cell += c;
  }
  cells.push(cell);
  // Drop the empty cells outside the leading and trailing pipes.
  if (line.trimStart().startsWith("|")) cells.shift();
  if (line.trimEnd().endsWith("|")) cells.pop();
  return cells.map(plain);
};

const blocksOf = (markdown: string): Block[] => {
  const lines = markdown.split("\n");
  const blocks: Block[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const fence = /^\s*(```+|~~~+)/.exec(line);
    if (fence) {
      const start = i;
      const body: string[] = [];
      for (i++; i < lines.length && !lines[i]!.trimStart().startsWith(fence[1]!); i++) {
        body.push(lines[i]!);
      }
      blocks.push({ kind: "code", line: start, text: body.join("\n") });
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      blocks.push({
        kind: "heading",
        line: i,
        level: heading[1]!.length,
        text: plain(heading[2]!),
      });
      continue;
    }
    if (line.trimStart().startsWith("|") && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1] ?? "")) {
      const start = i;
      const header = splitRow(line);
      const rows: string[][] = [];
      for (i += 2; i < lines.length && lines[i]!.trimStart().startsWith("|"); i++) {
        rows.push(splitRow(lines[i]!));
      }
      i--;
      blocks.push({ kind: "table", line: start, header, rows });
      continue;
    }
    if (line.trim() !== "") blocks.push({ kind: "text", line: i, text: line });
  }
  return blocks;
};

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

const URL_RE = /https:\/\/(adsapi|businessapi)\.snapchat\.com(\/[^\s"'`)\]>]*)/;

interface Endpoint {
  readonly block: number;
  readonly method: Method;
  readonly host: keyof typeof HOSTS;
  /** Path with `{label}`s, without the query. */
  readonly path: string;
  /** Query parameters written into the endpoint URL. */
  readonly query: readonly string[];
}

/** A label name as one style: `{adAccountId}`, `{profile_Id}` → `ad_account_id`, `profile_id`. */
const labelName = (name: string): string =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "");

const parseUrl = (
  raw: string,
): { host: keyof typeof HOSTS; path: string; query: string[] } | undefined => {
  const match = URL_RE.exec(
    plain(raw)
      .replace(/%7B/gi, "{")
      .replace(/%7D/gi, "}")
      // `<ID>` placeholders are labels; `{id}}` is a doubled brace.
      .replace(/<([A-Za-z_]+)>/g, "{$1}")
      .replace(/\{+/g, "{")
      .replace(/\}+/g, "}"),
  );
  if (!match) return undefined;
  const [pathPart, queryPart = ""] = match[2]!.split("?");
  const pathOnly = pathPart!
    .replace(/\{([^}]*)\}/g, (_, name: string) => `{${labelName(name)}}`)
    .replace(/\/+$/, "");
  // A literal id where a label belongs is an example URL, not a template.
  if (/\/[0-9a-f]{8}-[0-9a-f]{4}-/.test(pathOnly)) return undefined;
  const query = queryPart
    .split("&")
    .map((pair) => pair.split("=")[0]!.trim())
    .filter((name) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(name));
  return { host: `${match[1]}.snapchat.com` as keyof typeof HOSTS, path: pathOnly, query };
};

const methodAt = (text: string): Method | undefined => {
  const m = /^\s*(?:[-*>]\s*)?(?:\*\*|`)?\s*(GET|POST|PUT|PATCH|DELETE)\b/.exec(text);
  return m ? (m[1] as Method) : undefined;
};

const endpointsOf = (blocks: readonly Block[]): Endpoint[] => {
  const found: Endpoint[] = [];
  // A page can name its base URL once (`Base URL: https://adsapi.snapchat.com/v1`)
  // and write each endpoint as `Method: GET` / `Endpoint: {base_url}/pixels/...`.
  const baseUrl = blocks
    .filter((b): b is Text => b.kind === "text")
    .map((b) => /^Base URL:\s*(https:\/\/\S+)/i.exec(plain(b.text))?.[1])
    .find((url) => url !== undefined);
  blocks.forEach((block, index) => {
    if (block.kind === "code" && baseUrl !== undefined) {
      const m = /Method:\s*(GET|POST|PUT|PATCH|DELETE)\s*\n\s*Endpoint:\s*\{base_url\}(\/\S*)/.exec(
        block.text,
      );
      const url = m ? parseUrl(`${baseUrl.replace(/\/$/, "")}${m[2]}`) : undefined;
      if (m && url) found.push({ block: index, method: m[1] as Method, ...url });
      return;
    }
    if (block.kind !== "text") return;
    const method = methodAt(block.text);
    if (!method) return;
    // The URL on the same line ...
    let url = parseUrl(block.text);
    // ... or in the next block, when the method stands alone on its line.
    if (!url && plain(block.text).replace(/[^A-Z]/g, "") === method) {
      const next = blocks[index + 1];
      if (next && (next.kind === "code" || next.kind === "text") && !/curl/.test(next.text)) {
        url = parseUrl(next.text.trim());
      }
    }
    if (url) found.push({ block: index, method, ...url });
  });
  return found;
};

// ---------------------------------------------------------------------------
// Examples
// ---------------------------------------------------------------------------

/** A JSON example, tolerating the comments, ellipses and trailing commas docs carry. */
export const parseJson = (text: string): unknown => {
  const attempt = (s: string) => {
    try {
      return JSON.parse(s) as unknown;
    } catch {
      return undefined;
    }
  };
  const direct = attempt(text);
  if (direct !== undefined) return direct;
  const cleaned = text
    .split("\n")
    .map((line) =>
      line.replace(/^(\s*(?:[^"\s][^"]*)?(?:"(?:[^"\\]|\\.)*"[^"]*)*?)\s\/\/.*$/, "$1"),
    )
    // Placeholder lines: `...`, `…`, `[[[ snip ]]]`.
    .filter((line) => !/^\s*(\.{2,}|…|\[+[^\]"]*\]+)\s*,?\s*$/.test(line))
    .join("\n")
    .replace(/,(\s*[}\]])/g, "$1");
  return attempt(cleaned);
};

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

interface CurlExample {
  /** The `-d` JSON body. */
  readonly body?: unknown;
  /** The `-F` multipart fields: name -> whether it is a file. */
  readonly form?: ReadonlyMap<string, boolean>;
  readonly query: readonly string[];
  /** The example URL's path, ids and all. */
  readonly path?: string;
}

/** The quoted argument at `text[start]` (a `'` or `"` string), unescaped. */
const quotedAt = (text: string, start: number): string | undefined => {
  const quote = text[start];
  if (quote !== "'" && quote !== '"') return undefined;
  let out = "";
  for (let i = start + 1; i < text.length; i++) {
    const c = text[i]!;
    if (quote === '"' && c === "\\" && i + 1 < text.length) {
      out += text[++i];
      continue;
    }
    if (c === quote) return out;
    out += c;
  }
  return undefined;
};

const curlOf = (text: string): CurlExample | undefined => {
  if (!/\bcurl\b/.test(text)) return undefined;
  let body: unknown;
  const data = /(?:^|\s)(?:-d|--data|--data-raw|--data-binary)\s+(['"])/.exec(text);
  if (data) {
    const raw = quotedAt(text, data.index + data[0].length - 1);
    if (raw !== undefined) body = parseJson(raw);
  }
  const form = new Map<string, boolean>();
  for (const m of text.matchAll(/(?:^|\s)(?:-F|--form)\s+(['"])([^=]+)=/g)) {
    const value = quotedAt(text, m.index! + m[0].length - m[2]!.length - 2);
    form.set(m[2]!.trim(), (value ?? "").includes("=@"));
  }
  const url = /https:\/\/(?:adsapi|businessapi)\.snapchat\.com[^\s"']*/.exec(text);
  const query = url ? (parseUrl(url[0].replace(/\\/g, ""))?.query ?? queryOfExample(url[0])) : [];
  const examplePath = url ? new URL(url[0].replace(/\\/g, "")).pathname : undefined;
  return { body, form: form.size > 0 ? form : undefined, query, path: examplePath };
};

/**
 * `template` with the one literal segment it lacks against the example's
 * path: some pages write `/v1/{ad_account_id}/creatives` over a curl to
 * `/v1/adaccounts/<id>/creatives`. Anything else returns `template`.
 */
const withExampleSegment = (template: string, example: string | undefined): string => {
  if (example === undefined) return template;
  const t = template.split("/").filter(Boolean);
  const e = example.split("/").filter(Boolean);
  if (e.length !== t.length + 1) return template;
  for (let i = 0; i < e.length; i++) {
    if (/^\{|^[0-9a-f-]{8,}$|^[0-9]+$/.test(e[i]!)) continue;
    const without = [...e.slice(0, i), ...e.slice(i + 1)];
    const fits = t.every((seg, j) => seg.startsWith("{") || seg === without[j]);
    // The template must name a label where the example's next segment is an id.
    if (fits && t[i]?.startsWith("{"))
      return `/${[...t.slice(0, i), e[i]!, ...t.slice(i)].join("/")}`;
  }
  return template;
};

/** An id in an example URL: a UUID, or a long run of hex digits. */
const isId = (segment: string): boolean => /^[0-9a-f-]{16,}$/i.test(segment);

/**
 * The template of an example URL's path: each id becomes a label named for
 * the segment before it (`/public_profiles/<id>` → `{public_profile_id}`).
 * For an endpoint written as a path the API hands out
 * (`https://businessapi.snapchat.com/{add_path}`), whose section's example
 * shows the path itself.
 */
const templateOf = (example: string): string | undefined => {
  const segments = example.split("/").filter(Boolean);
  const out: string[] = [];
  for (const [i, segment] of segments.entries()) {
    if (!isId(segment)) {
      out.push(segment);
      continue;
    }
    const owner = segments[i - 1];
    if (owner === undefined || isId(owner)) return undefined;
    const singular = owner.replace(/ies$/, "y").replace(/s$/, "");
    out.push(`{${labelName(singular)}_id}`);
  }
  return `/${out.join("/")}`;
};

/** Query names of an example URL (one with literal ids). */
const queryOfExample = (url: string): string[] =>
  (url.split("?")[1] ?? "")
    .split("&")
    .map((pair) => pair.split("=")[0]!.trim())
    .filter((name) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(name));

// ---------------------------------------------------------------------------
// Schemas from examples
// ---------------------------------------------------------------------------

type Schema = Record<string, unknown>;

const merge = (a: Schema | undefined, b: Schema): Schema => {
  if (a === undefined) return b;
  const description = (a.description ?? b.description) as string | undefined;
  const described = (schema: Schema): Schema =>
    description === undefined ? schema : { ...schema, description };
  // A member only a table names has no type: the other side's wins.
  if (a.type === undefined) return described({ ...b });
  if (b.type === undefined) return described({ ...a });
  // Two examples disagree: the member can hold either, so no type.
  if (a.type !== b.type) return described({});
  if (a.type === "object") {
    if (!a.properties || !b.properties) {
      return described({ type: "object", additionalProperties: true });
    }
    const props = { ...(a.properties as Record<string, Schema>) };
    for (const [k, v] of Object.entries(b.properties as Record<string, Schema>)) {
      props[k] = merge(props[k], v);
    }
    return described({ type: "object", properties: props });
  }
  if (a.type === "array") {
    const items = a.items as Schema | undefined;
    const bItems = b.items as Schema | undefined;
    return described({ type: "array", items: bItems ? merge(items, bItems) : (items ?? {}) });
  }
  return described(a);
};

const schemaOf = (value: unknown): Schema => {
  if (value === null || value === undefined) return {};
  if (typeof value === "string") return { type: "string" };
  if (typeof value === "number") return { type: "number" };
  if (typeof value === "boolean") return { type: "boolean" };
  if (Array.isArray(value)) {
    let items: Schema | undefined;
    for (const item of value) items = merge(items, schemaOf(item));
    return { type: "array", items: items ?? {} };
  }
  const properties: Record<string, Schema> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    // A key that is not a plain name is example data in a map, not a member.
    if (!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(k)) {
      return { type: "object", additionalProperties: true };
    }
    properties[k] = schemaOf(v);
  }
  return { type: "object", properties };
};

// ---------------------------------------------------------------------------
// Attribute tables
// ---------------------------------------------------------------------------

/** A table describing an object's members: name → description. */
type Attributes = ReadonlyMap<string, string>;

const attributeTablesOf = (blocks: readonly Block[]): Attributes[] =>
  blocks
    .filter(
      (b): b is Table =>
        b.kind === "table" &&
        /^(attributes?|fields?|properties|property)$/i.test(b.header[0] ?? ""),
    )
    .map((table) => {
      const desc = table.header.findIndex((h) => /^description$/i.test(h));
      const members = new Map<string, string>();
      for (const row of table.rows) {
        const name = row[0]!.replace(/[^A-Za-z0-9_.]/g, "");
        // `targeting.geos` rows describe a nested member, not this object's.
        if (/^[a-z][a-z0-9_]*$/.test(name)) members.set(name, desc >= 0 ? (row[desc] ?? "") : "");
      }
      return members;
    })
    .filter((members) => members.size > 0);

/**
 * The type of a member no example shows, where Snap's naming fixes it:
 * money is `*_micro`, an integer of micro-currency units (the "Monetary
 * Values" page), and a time is `*_time`, an ISO-8601 string.
 */
const untyped = (name: string): Schema =>
  name.endsWith("_micro") ? { type: "number" } : name.endsWith("_time") ? { type: "string" } : {};

/**
 * Each object in `schema` gains the members of the page's attribute table
 * that best matches it (at least two of its keys, and most of them): an
 * example shows the members one call used, the table lists them all. A
 * member only the table names has no example, so no type.
 */
const enrich = (schema: Schema, tables: readonly Attributes[]): Schema => {
  if (schema.type === "array" && schema.items) {
    return { ...schema, items: enrich(schema.items as Schema, tables) };
  }
  if (schema.type !== "object" || !schema.properties) return schema;
  const properties = Object.fromEntries(
    Object.entries(schema.properties as Record<string, Schema>).map(([k, v]) => [
      k,
      enrich(v, tables),
    ]),
  );
  const keys = Object.keys(properties);
  let best: Attributes | undefined;
  let bestHits = 1;
  for (const table of tables) {
    const hits = keys.filter((k) => table.has(k)).length;
    if (hits > bestHits && hits * 2 >= keys.length) {
      best = table;
      bestHits = hits;
    }
  }
  if (best) {
    for (const [name, description] of best) {
      const own = (properties[name] as Schema | undefined) ?? untyped(name);
      properties[name] = { ...own, ...(description ? { description } : {}) };
    }
  }
  return { ...schema, properties };
};

// ---------------------------------------------------------------------------
// Operations
// ---------------------------------------------------------------------------

/** Headings that label a part of an operation rather than name one. */
const LABEL =
  /^(http\s+(requests?|response)|request|response|parameters?|request\s+(parameters?|body)|query\s+parameters?|path\s+parameters?|body|example.*|sample.*|notes?|validations?|(additional\s+)?attributes?\b.*|response\s+(body|attributes|fields)|.*\battributes?)$/i;

/** A heading that only narrows its parent's ("By Ad Squad" under "Get Audience Size"). */
const NARROWING = /^(by|for|under|in|using|with|via)\b/i;

const STOP = new Set(["a", "an", "the", "all", "specific", "given", "single", "multiple"]);

/** `Create a Campaign` → `createCampaign`. */
const operationIdOf = (title: string): string => {
  const words = title
    .replace(/\(.*?\)/g, " ")
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && !STOP.has(w.toLowerCase()));
  return words
    .map((w, i) => (i === 0 ? w.toLowerCase() : w[0]!.toUpperCase() + w.slice(1).toLowerCase()))
    .join("");
};

interface Operation {
  readonly method: Method;
  readonly host: keyof typeof HOSTS;
  readonly path: string;
  readonly title: string;
  readonly description: string;
  readonly params: ReadonlyArray<{
    readonly name: string;
    readonly in: "path" | "query";
    readonly required: boolean;
    readonly description: string;
  }>;
  readonly body?: Schema;
  readonly multipart?: ReadonlyMap<string, boolean>;
  readonly response?: Schema;
  readonly page: string;
  /** The page's attribute tables. */
  readonly tables: readonly Attributes[];
}

const requiredCell = (cell: string | undefined): boolean =>
  cell !== undefined && /^(r|required|yes|true)\b/i.test(cell.trim());

const operationsOfPage = (page: string, markdown: string): Operation[] => {
  const blocks = blocksOf(markdown);
  const endpoints = endpointsOf(blocks);
  const tables = attributeTablesOf(blocks);
  // Every example URL on the page, for the query parameters of the routes
  // they call (a page shows one stats route with several sets of options).
  const examples = blocks
    .filter((b): b is Code => b.kind === "code")
    .flatMap((b) => [
      ...b.text.matchAll(/https:\/\/(?:adsapi|businessapi)\.snapchat\.com[^\s"']*/g),
    ])
    .map((m) => m[0].replace(/\\/g, ""));
  const ops: Operation[] = [];
  endpoints.forEach((endpoint, n) => {
    // The operation's heading: the nearest one above that names something.
    let headingIndex = -1;
    for (let i = endpoint.block - 1; i >= 0; i--) {
      const b = blocks[i]!;
      if (b.kind === "heading" && !LABEL.test(b.text)) {
        headingIndex = i;
        break;
      }
    }
    if (headingIndex < 0) return;
    const heading = blocks[headingIndex] as Heading;
    let title = heading.text;
    if (NARROWING.test(title)) {
      for (let i = headingIndex - 1; i >= 0; i--) {
        const b = blocks[i]!;
        if (b.kind === "heading" && b.level < heading.level && !LABEL.test(b.text)) {
          title = `${b.text} ${title}`;
          break;
        }
      }
    }
    let end = blocks.length;
    for (let i = headingIndex + 1; i < blocks.length; i++) {
      const b = blocks[i]!;
      if (
        b.kind === "heading" &&
        (b.level < heading.level || (b.level === heading.level && !LABEL.test(b.text)))
      ) {
        end = i;
        break;
      }
    }
    // Several endpoints under one heading: each gets the blocks up to the next one.
    const previous = endpoints[n - 1];
    const next = endpoints[n + 1];
    const from = previous && previous.block > headingIndex ? previous.block + 1 : headingIndex + 1;
    const to = next && next.block < end ? next.block : end;
    const section = blocks.slice(from, to);

    const description = section
      .filter((b): b is Text => b.kind === "text" && b.line < blocks[endpoint.block]!.line)
      .map((b) => plain(b.text))
      .filter((t) => t !== "" && !/^(http request|parameters?)$/i.test(t))
      .slice(0, 3)
      .join(" ");

    // Parameters table.
    let opPath = endpoint.path;
    const labels = new Set([...opPath.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]!));
    const params: Operation["params"][number][] = [];
    const seen = new Set<string>();
    for (const label of labels) {
      params.push({ name: label, in: "path", required: true, description: "" });
      seen.add(label);
    }
    const hasQuery = endpoint.method === "GET" || endpoint.method === "DELETE";
    // The parameters table comes before the response's description.
    const responseAt = section.findIndex(
      (b) =>
        (b.kind === "heading" || b.kind === "text") &&
        b.line > blocks[endpoint.block]!.line &&
        /^(http\s+)?response\b/i.test(plain(b.text)),
    );
    const table = section.find(
      (b, i): b is Table =>
        b.kind === "table" &&
        (responseAt < 0 || i < responseAt) &&
        /^(parameters?|name|query parameters?)$/i.test(b.header[0] ?? ""),
    );
    /** A label as the path spells it, for a table row that spells it without underscores. */
    const labelFor = (name: string): string | undefined =>
      [...labels].find((l) => l.replace(/_/g, "") === name.replace(/_/g, ""));
    // A label the table spells with underscores (`ad_squad_id` for
    // `{adsquadid}`) takes the table's spelling.
    if (table) {
      for (const row of table.rows) {
        const name = labelName(row[0]!.replace(/[^A-Za-z0-9_]/g, ""));
        const label = labelFor(name);
        if (label !== undefined && label !== name && name.includes("_")) {
          opPath = opPath.replace(`{${label}}`, `{${name}}`);
          labels.delete(label);
          labels.add(name);
          const i = params.findIndex((p) => p.name === label);
          params[i] = { ...params[i]!, name };
          seen.add(name);
        }
      }
    }
    if (table) {
      const req = table.header.findIndex((h) => /^required$/i.test(h));
      const desc = table.header.findIndex((h) => /^description$/i.test(h));
      for (const row of table.rows) {
        const name = labelName(row[0]!.replace(/[^A-Za-z0-9_]/g, ""));
        if (name === "" || !/^[a-z_]/.test(name)) continue;
        const description = desc >= 0 ? (row[desc] ?? "") : "";
        const label = labelFor(name);
        if (label !== undefined) {
          const i = params.findIndex((p) => p.name === label);
          params[i] = { ...params[i]!, description };
        } else if (hasQuery && !seen.has(name)) {
          seen.add(name);
          params.push({
            name,
            in: "query",
            required: req >= 0 && requiredCell(row[req]),
            description,
          });
        }
      }
    }

    // Examples.
    const codes = section.filter((b): b is Code => b.kind === "code");
    let curl: CurlExample | undefined;
    let response: unknown;
    /** With no curl, the first JSON object after the endpoint that is no response. */
    let plainBody: unknown;
    const endpointLine = blocks[endpoint.block]!.line;
    for (const code of codes) {
      const c = curlOf(code.text);
      if (c) {
        curl ??= c;
        continue;
      }
      const json = parseJson(code.text);
      if (!isObject(json)) continue;
      if (response === undefined && (curl !== undefined || "request_status" in json)) {
        response = json;
      } else if (
        plainBody === undefined &&
        curl === undefined &&
        code.line > endpointLine &&
        !("request_status" in json)
      ) {
        plainBody = json;
      }
    }
    const template = new RegExp(
      `^${opPath.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\\?\{[^}]+\\?\}/g, "[^/]+")}$`,
    );
    const pageQuery = hasQuery
      ? examples
          .filter((url) => template.test(new URL(url).pathname))
          .flatMap((url) => queryOfExample(url))
      : [];
    for (const name of [...endpoint.query, ...(curl?.query ?? []), ...pageQuery]) {
      if (!hasQuery && !endpoint.query.includes(name)) continue;
      if (seen.has(name) || labelFor(name) !== undefined) continue;
      seen.add(name);
      params.push({ name, in: "query", required: false, description: "" });
    }
    // A path the API hands out at run time (`/{add_path}`) takes its
    // template from the section's example, and is dropped without one.
    const handedOut = /^\/\{[^}/]+\}$/.test(opPath)
      ? curl?.path === undefined
        ? null
        : (templateOf(curl.path) ?? null)
      : undefined;
    if (handedOut === null) return;
    const hasBody =
      endpoint.method === "POST" || endpoint.method === "PUT" || endpoint.method === "PATCH";
    ops.push({
      method: endpoint.method,
      host: endpoint.host,
      path: handedOut ?? withExampleSegment(opPath, curl?.path),
      title,
      description,
      params,
      body: !hasBody
        ? undefined
        : curl?.body !== undefined
          ? schemaOf(curl.body)
          : plainBody !== undefined
            ? schemaOf(plainBody)
            : undefined,
      multipart: hasBody ? curl?.form : undefined,
      response: isObject(response) ? schemaOf(response) : undefined,
      page,
      tables,
    });
  });
  return ops;
};

// ---------------------------------------------------------------------------
// OpenAPI
// ---------------------------------------------------------------------------

export interface DocsToOpenApiOptions {
  /** The document's title. */
  readonly title: string;
  /** The host most operations use: the document's server. */
  readonly host: keyof typeof HOSTS;
}

/** The OpenAPI document for the pages listed in the `_manifest.json` at `manifestPath`. */
export const docsToOpenApi = (manifestPath: string, options: DocsToOpenApiOptions): unknown => {
  const dir = path.dirname(manifestPath);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
    readonly source: string;
    readonly pages: readonly string[];
  };
  const paths: Record<string, Record<string, unknown>> = {};
  const ids = new Set<string>();
  /**
   * Method + path with unnamed labels: one operation each. When several
   * pages show a route, the page about the route's resource wins (`ads.md`
   * for `/adsquads/{id}/ads`), else the first page.
   */
  const routes = new Map<string, Operation>();
  const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  /** 2: the page is about the route's resource; 1: the heading names it. */
  const score = (op: Operation) => {
    const resource = squash(
      op.path
        .split("/")
        .filter((s) => s !== "" && !s.startsWith("{"))
        .pop() ?? "",
    );
    if (resource === "") return 0;
    if (squash(path.basename(op.page, ".md")) === resource) return 2;
    return squash(op.title).includes(resource.replace(/s$/, "")) ? 1 : 0;
  };
  for (const page of manifest.pages) {
    const markdown = fs.readFileSync(path.join(dir, page), "utf8");
    for (const op of operationsOfPage(page, markdown)) {
      const route = `${op.method} ${op.host}${op.path.replace(/\{[^}]+\}/g, "{}")}`;
      const kept = routes.get(route);
      // The kept operation's examples gain the others' (a route documented
      // once per variant, like a creative of each type).
      const [winner, other] =
        kept === undefined || score(op) > score(kept) ? [op, kept] : [kept, op];
      routes.set(
        route,
        other === undefined
          ? winner
          : {
              ...winner,
              body:
                winner.body && other.body
                  ? merge(winner.body, other.body)
                  : (winner.body ?? other.body),
              response:
                winner.response && other.response
                  ? merge(winner.response, other.response)
                  : (winner.response ?? other.response),
            },
      );
    }
  }
  {
    for (const found of routes.values()) {
      // Members from the attribute tables of the page the operation comes from.
      const op: Operation = {
        ...found,
        body: found.body && enrich(found.body, found.tables),
        response: found.response && enrich(found.response, found.tables),
      };
      let id = operationIdOf(op.title) || `${op.method.toLowerCase()}Operation`;
      if (ids.has(id)) {
        const suffix = op.path
          .split("/")
          .filter((s) => s !== "" && !s.startsWith("{") && s !== "v1")
          .map((s) => s.replace(/[^A-Za-z0-9]+(.)?/g, (_, c: string = "") => c.toUpperCase()))
          .map((s) => s[0]!.toUpperCase() + s.slice(1))
          .join("");
        id = `${id}${op.method[0]}${op.method.slice(1).toLowerCase()}${suffix}`;
        for (let n = 2; ids.has(id); n++) id = `${id.replace(/\d+$/, "")}${n}`;
      }
      ids.add(id);

      const operation: Record<string, unknown> = {
        operationId: id,
        summary: op.title,
        ...(op.description ? { description: op.description } : {}),
        "x-docs-page": `${manifest.source}${op.page.replace(/\.md$/, "")}`,
        parameters: op.params.map((p) => ({
          name: p.name,
          in: p.in,
          required: p.in === "path" ? true : p.required,
          ...(p.description ? { description: p.description } : {}),
          schema: { type: "string" },
        })),
        responses: {
          "200": {
            description: "Success",
            content: {
              "application/json": {
                schema: op.response ?? { type: "object", additionalProperties: true },
              },
            },
          },
        },
      };
      if (op.multipart) {
        operation.requestBody = {
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: Object.fromEntries(
                  [...op.multipart].map(([name, file]) => [
                    name,
                    file ? { type: "string", format: "binary" } : { type: "string" },
                  ]),
                ),
              },
            },
          },
        };
      } else if (op.body) {
        operation.requestBody = { content: { "application/json": { schema: op.body } } };
      }
      if (op.host !== options.host) {
        operation.servers = [{ url: `https://${op.host}` }];
      }
      paths[op.path] ??= {};
      paths[op.path]![op.method.toLowerCase()] = operation;
    }
  }
  return {
    openapi: "3.0.3",
    info: { title: options.title, version: "v1" },
    servers: [{ url: `https://${options.host}` }],
    paths,
  };
};
