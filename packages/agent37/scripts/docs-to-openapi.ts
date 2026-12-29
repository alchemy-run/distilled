/**
 * docs-to-openapi -- the Agent37 documentation pages → one OpenAPI document
 * per plane.
 *
 * The spec mirror saves the Markdown twin of every page under
 * https://www.agent37.com/docs/agents-api/ (see
 * stacks/distilled-submodules/spec-repos/agent37/fetch-specs.ts). The pages
 * carry no endpoint declarations, so everything is read from what they show:
 *
 *   operations  every example request of the reference (a ` ```bash curl wrap `
 *               block, the first tab of an example; the guides repeat the
 *               reference's requests in blocks without `wrap`, which are
 *               not read) that calls one of the two planes: the Sandbox API
 *               on `api.agent37.com` (the examples of `exec` and `logs` call
 *               it on `sandbox.agent37.app`, "the `api.agent37.com` form of
 *               both still works and returns the same body") and the Agent
 *               API on an instance's own host, `<id>.agent37.app`. The path of an
 *               example carries real ids (`/v1/instances/ab12cd34ef/stop`);
 *               the route it stands for comes from the endpoint tables
 *               (`| Method | Path | Returns |`), the `` `METHOD /path` ``
 *               code spans and the endpoint lists in code blocks. Anything
 *               else in the pages is left out: the managed LLM router
 *               (`api.agent37.com/llm/v1/*`, a different credential), the
 *               harnesses' own APIs, third-party services and presigned
 *               upload URLs.
 *   ownership   a field line or an example belongs to the operation whose
 *               `curl` example is in the same section; a section with several
 *               belongs to each from its example to the next. A section with
 *               no example belongs to the operation named by the
 *               `` `METHOD /path` `` that opens one of its paragraphs.
 *               `## Request`, `## Response`, `## Path parameters`,
 *               `## Example` and their like belong to the section above them.
 *   fields      `**name** \`type\`` lines, with `*required*`,
 *               `(default: x)`, `| null`, `type[]` and dotted names
 *               (`data.status`); a bare `**name**` after the field of that
 *               name opens its members. A field is a request field under a
 *               request heading, when it is marked required or defaulted, or
 *               when the `curl` example sends it; it is a response field
 *               under a response heading or when the example response
 *               carries it. A name described twice is the request's the
 *               first time and the response's the second. A field in no
 *               example is the request's above the example request and the
 *               response's below an example response; anywhere else fails
 *               the run.
 *   requests    a field is a path label when the route names it, a query
 *               parameter when the example sends it with `--url-query` (or
 *               the method takes no body), a header when it is written as
 *               one (`X-Expected-Mtime`), and a member of the JSON body
 *               otherwise. What the example sends and no field line
 *               describes is optional, and typed from the example's JSON; a
 *               query parameter is then a string, a URL showing only text.
 *   responses   typed from the example response (` ```json 200 `,
 *               ` ```json response `), each key refined by its field line.
 *               An unlabelled example is one too, unless it has only what
 *               the request sends and a labelled response differs from it:
 *               then it repeats the request. The answer's status is the one
 *               the example's label or the endpoint table gives, and `2XX`
 *               where the page names none. A
 *               key of the example is required; a field with no key in it
 *               is optional (with no example at all, or one marked
 *               `(excerpt)`, every field is required). With several
 *               examples, a key is required when every one carries it. An
 *               example saved with `curl -o` answers bytes. With no example,
 *               the inline shape is read that the endpoint table's Returns
 *               cell, the endpoint list's comment, or the sentence
 *               "`METHOD /path` returns `{ … }`" gives. An operation left
 *               with no answer is listed in `unanswered`, for the caller to
 *               require a patch for.
 *   objects     a section the caller names (`# The instance object`,
 *               `## The budget object`) is one schema, built the same way
 *               from its example and its field lines. A response described
 *               as that object ("the full [instance object](…)", "the
 *               budget object"), or whose example has exactly its keys, is
 *               a reference to it; described with a `[...]`, it is a list
 *               of it in the envelope the shorthand or the example shows.
 *               Other object sections on a page describe the keys of that
 *               page's examples.
 *   shapes      an `object` field takes its members from the example, or
 *               from the shorthand in its description (`{ port, prefix?,
 *               label? }`, where `?` marks an optional member, the others
 *               are then required, and nothing gives a type). A field
 *               described as "key/value pairs" or as "keyed by" something
 *               is a map, and so is one whose shorthand names a placeholder
 *               (`{ "<id>": "<value>" }`); its values have the type the
 *               example's values share. `string | object` is a union.
 *   streams     a `| Event | Payload |` table is a union of `{ event, data }`
 *               frames, one per row, the payload typed from its shorthand
 *               and from the `event:` / `data:` example beside it.
 *   prose       an operation is documented by the title and the opening
 *               paragraph of the section its example opens, or of the
 *               outermost section above it that is the operation's alone.
 *               One whose example follows another's in a section has the
 *               paragraph that leads to its example. The pointer to the
 *               index that opens every twin is dropped.
 *
 * Nothing here knows an operation: what the pages state in prose alone (an
 * enum's values, a nullable the example does not show, an answer described
 * in words) is a patch in patches/.
 *
 * What cannot be read fails the run, naming the page and line or the
 * operation: a type, a field line with text after its type, a dotted field
 * with nothing above it, an example request body, `json` block or event
 * frame that is not JSON, two examples that give one value two types, two
 * descriptions of one schema that disagree, an unlabelled example that could
 * be the request or the response, a list with nothing showing its envelope,
 * an example with the keys of two objects, and an object on a page with no
 * operation. Two things are reported as warnings and left untyped: a field
 * line with no type that no example types either, and a member an example
 * shows only as `null`. The members a shorthand names without a value are
 * left untyped without one.
 */

import * as fs from "node:fs";
import * as path from "node:path";

type Schema = Record<string, any>;

export type Plane = "sandbox" | "agent";

interface Manifest {
  readonly source: string;
  readonly pages: readonly string[];
}

export interface DocsNames {
  /** `METHOD /path/{label}` → the operation's name. The labels name the path members. */
  readonly operations: Readonly<Record<string, string>>;
  /**
   * What a schema is called, by where the pages describe it: an object
   * section (`instances/object`, `budgets#the-budget-object`), or a place in
   * an operation (`POST /v1/webhooks response`,
   * `GET /v1/webhooks response.data[]`, `POST /v1/instances request.budget`).
   */
  readonly schemas: Readonly<Record<string, string>>;
  /** The page and section of a stream's `| Event | Payload |` table, and its union's name. */
  readonly streams: Readonly<Record<string, { readonly plane: Plane; readonly name: string }>>;
}

export interface DocsToOpenApiResult {
  readonly specs: Readonly<Record<Plane, Schema>>;
  readonly warnings: readonly string[];
  /** The operations no example, shorthand or field line gives an answer, by method and route. */
  readonly unanswered: readonly string[];
}

// ---------------------------------------------------------------------------
// Markdown
// ---------------------------------------------------------------------------

interface Section {
  readonly page: string;
  readonly line: number;
  readonly level: number;
  readonly title: string;
  /** `page` for the page's own section, `page#slug` below it. */
  readonly key: string;
  readonly parent: Section | undefined;
  readonly items: Item[];
}

interface Base {
  readonly section: Section;
  readonly line: number;
  /** Position in the page. */
  readonly at: number;
}

interface Field extends Base {
  readonly kind: "field";
  readonly name: string;
  readonly type: string | undefined;
  readonly required: boolean;
  readonly fallback: string | undefined;
  text: string;
}

interface Fence extends Base {
  readonly kind: "fence";
  readonly lang: string;
  readonly label: string;
  /** Marked `wrap`, as the reference marks every example of its own. */
  readonly wrap: boolean;
  readonly text: string;
}

interface Table extends Base {
  readonly kind: "table";
  readonly columns: readonly string[];
  readonly rows: ReadonlyArray<readonly string[]>;
}

interface Text extends Base {
  readonly kind: "text";
  readonly text: string;
  /** Whether the paragraph describes the field line above it. */
  ofField: boolean;
}

type Item = Field | Fence | Table | Text;

/** The twins escape `_`, `$`, `*`, `<` and `>` outside code. */
const unescape = (text: string): string => text.replace(/\\([_$*<>[\]|~])/g, "$1");

/** Prose as documentation: links keep their text. */
const prose = (text: string): string =>
  unescape(text)
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^> \[!\w+\]\n(>\n)?/gm, "")
    .replace(/^> ?/gm, "")
    .trim();

const slug = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[`*]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const FIELD =
  /^\*\*([A-Za-z][\w.\\-]*)\*\*(?: `([^`]+)`)?( \*required\*)?(?: \(default: ([^)]*)\))?\s*$/;

/** A name and a type: a field line, whatever follows. */
const FIELD_START = /^\*\*[A-Za-z](?:[\w.\\-]*\w)?\*\* `[^`]+`/;

const splitRow = (line: string): string[] =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replace(/\\\|/g, "|").trim());

/** Every twin opens with a pointer to the index, quoted above its title. */
const INDEX_POINTER = /^\n*> ## Documentation Index\n(?:>.*\n)*/;

/** YAML front matter above the pointer (since 2026-12, a search hint for agents). */
const FRONT_MATTER = /^---\n(?:.*\n)*?---\n/;

/** Blank a page's preamble, keeping its line count so line numbers still match the file. */
const blank = (preamble: string) => preamble.replace(/.+/g, "");

const readPage = (page: string, markdown: string): Section[] => {
  const top: Section = {
    page,
    line: 1,
    level: 1,
    title: "",
    key: page,
    parent: undefined,
    items: [],
  };
  const sections: Section[] = [top];
  let section = top;
  let at = 0;
  let fence:
    | { lang: string; label: string; wrap: boolean; line: number; lines: string[] }
    | undefined;
  let table: { line: number; rows: string[][] } | undefined;
  let text: { line: number; lines: string[] } | undefined;
  let field: Field | undefined;
  let paragraphs: Text[] = [];
  // The paragraphs under a field line describe it up to the next field line.
  // Under the last one of a list only the first does: the rest is the page's.
  const closeField = (last: boolean) => {
    if (field !== undefined) {
      const own = last ? paragraphs.slice(0, 1) : paragraphs;
      for (const paragraph of own) paragraph.ofField = true;
      field.text = own.map((paragraph) => paragraph.text).join("\n\n");
    }
    field = undefined;
    paragraphs = [];
  };

  const closeText = () => {
    if (text === undefined) return;
    const body = text.lines.join("\n").trim();
    if (body !== "") {
      const paragraph: Text = {
        kind: "text",
        section,
        line: text.line,
        at: at++,
        text: body,
        ofField: false,
      };
      section.items.push(paragraph);
      if (field !== undefined) paragraphs.push(paragraph);
    }
    text = undefined;
  };
  const closeTable = () => {
    if (table === undefined) return;
    const [columns, , ...rows] = table.rows;
    section.items.push({
      kind: "table",
      section,
      line: table.line,
      at: at++,
      columns: columns ?? [],
      rows,
    });
    table = undefined;
  };

  const lines = markdown.replace(FRONT_MATTER, blank).replace(INDEX_POINTER, blank).split("\n");
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]!;
    const line = i + 1;
    if (fence !== undefined) {
      if (/^\s*```\s*$/.test(raw)) {
        section.items.push({
          kind: "fence",
          section,
          line: fence.line,
          at: at++,
          lang: fence.lang,
          label: fence.label,
          wrap: fence.wrap,
          text: fence.lines.join("\n"),
        });
        fence = undefined;
      } else fence.lines.push(raw);
      continue;
    }
    const open = /^\s*```(\w*)\s*(.*)$/.exec(raw);
    if (open !== null) {
      closeText();
      closeTable();
      closeField(true);
      const label = open[2]!.replace(/\b(wrap|theme=\S+)/g, "").trim();
      fence = { lang: open[1]!, label, wrap: /\bwrap\b/.test(open[2]!), line, lines: [] };
      continue;
    }
    if (raw.startsWith("|")) {
      closeText();
      closeField(true);
      table ??= { line, rows: [] };
      table.rows.push(splitRow(raw));
      continue;
    }
    closeTable();
    const heading = /^(#{1,5}) (.+)$/.exec(raw);
    if (heading !== null) {
      closeText();
      closeField(true);
      const level = heading[1]!.length;
      const title = unescape(heading[2]!.trim());
      if (level === 1 && section === top && top.title === "") {
        (top as { title: string }).title = title;
        continue;
      }
      let parent: Section = section;
      while (parent.level >= level && parent.parent !== undefined) parent = parent.parent;
      section = { page, line, level, title, key: `${page}#${slug(title)}`, parent, items: [] };
      sections.push(section);
      continue;
    }
    const match = FIELD.exec(raw);
    if (match !== null) {
      closeText();
      closeField(false);
      field = {
        kind: "field",
        section,
        line,
        at: at++,
        name: unescape(match[1]!),
        type: match[2],
        required: match[3] !== undefined,
        fallback: match[4],
        text: "",
      };
      section.items.push(field);
      continue;
    }
    if (FIELD_START.test(raw)) {
      throw new Error(`${page}.md:${line}: a field line with more after its type than this reads`);
    }
    if (raw.trim() === "") {
      closeText();
      continue;
    }
    text ??= { line, lines: [] };
    text.lines.push(raw);
  }
  closeText();
  closeField(true);
  closeTable();
  return sections;
};

// ---------------------------------------------------------------------------
// Example requests
// ---------------------------------------------------------------------------

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
type Method = (typeof METHODS)[number];
const isMethod = (word: string): word is Method => (METHODS as readonly string[]).includes(word);

interface Curl {
  readonly method: Method;
  readonly host: string;
  readonly segments: readonly string[];
  readonly query: Readonly<Record<string, string>>;
  readonly headers: readonly string[];
  readonly body: unknown;
  readonly savesOutput: boolean;
}

/** Shell words of `text`; a line end that no `\` continues is `"\n"`. */
const shellWords = (text: string): string[] => {
  const words: string[] = [];
  let word: string | undefined;
  const push = () => {
    if (word !== undefined) words.push(word);
    word = undefined;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (c === "\\" && text[i + 1] === "\n") {
      push();
      i++;
    } else if (c === "'") {
      const end = text.indexOf("'", i + 1);
      const stop = end === -1 ? text.length : end;
      word = (word ?? "") + text.slice(i + 1, stop);
      i = stop;
    } else if (c === '"') {
      let j = i + 1;
      let value = "";
      for (; j < text.length && text[j] !== '"'; j++) {
        if (text[j] === "\\" && j + 1 < text.length) j++;
        value += text[j];
      }
      word = (word ?? "") + value;
      i = j;
    } else if (c === "\n" || c === "|" || c === ";") {
      push();
      words.push("\n");
    } else if (c === " " || c === "\t" || c === "(" || c === ")") {
      push();
    } else if (c === "#" && word === undefined) {
      const end = text.indexOf("\n", i);
      i = end === -1 ? text.length : end - 1;
    } else {
      word = (word ?? "") + c;
    }
  }
  push();
  return words;
};

const DATA_FLAGS = new Set(["-d", "--data-binary"]);

const readCurls = (text: string, where: string): Curl[] => {
  const curls: Curl[] = [];
  const words = shellWords(text);
  for (let i = 0; i < words.length; i++) {
    if (words[i] !== "curl") continue;
    let method: string | undefined;
    let url: string | undefined;
    let body: unknown;
    let sendsData = false;
    let savesOutput = false;
    const query: Record<string, string> = {};
    const headers: string[] = [];
    let j = i + 1;
    for (; j < words.length && words[j] !== "\n"; j++) {
      const word = words[j]!;
      const next = words[j + 1];
      if (word === "-X" || word === "--request") {
        method = next;
        j++;
      } else if (/^-X[A-Z]+$/.test(word)) {
        method = word.slice(2);
      } else if (word === "-H" || word === "--header") {
        headers.push((next ?? "").split(":")[0]!.trim());
        j++;
      } else if (word === "--url-query") {
        const [name, ...rest] = (next ?? "").split("=");
        query[name!] = rest.join("=");
        j++;
      } else if (DATA_FLAGS.has(word)) {
        sendsData = true;
        if (next !== undefined && /^\s*[{[]/.test(next)) {
          try {
            body = JSON.parse(next);
          } catch (cause) {
            throw new Error(`${where}: an example request whose body is not JSON`, { cause });
          }
        }
        j++;
      } else if (word === "-o") {
        savesOutput = true;
        j++;
      } else if (url === undefined && /^https?:\/\//.test(word)) {
        url = word;
      }
    }
    i = j;
    if (url === undefined) continue;
    const parsed = /^https?:\/\/([^/?]+)([^?]*)(?:\?(.*))?$/.exec(url);
    if (parsed === null) continue;
    for (const pair of (parsed[3] ?? "").split("&")) {
      if (pair !== "") query[pair.split("=")[0]!] = pair.split("=").slice(1).join("=");
    }
    const verb = (method ?? (sendsData ? "POST" : "GET")).toUpperCase();
    if (!isMethod(verb)) continue;
    curls.push({
      method: verb,
      host: parsed[1]!,
      segments: parsed[2]!.split("/").filter((s) => s !== ""),
      query,
      headers,
      body,
      savesOutput,
    });
  }
  return curls;
};

/** The plane a host serves, or `undefined` for anything else the pages call. */
const planeOf = (host: string): Plane | undefined => {
  if (host === "api.agent37.com" || host === "sandbox.agent37.app") return "sandbox";
  // `<id>-<port>.agent37.app` is a port's own URL, not the Agent API.
  if (/^[a-z0-9]+\.agent37\.app$/.test(host)) return "agent";
  return undefined;
};

/** Headers that carry the credential or describe the body. */
const PLUMBING_HEADERS = new Set([
  "authorization",
  "x-agent37-key",
  "content-type",
  "accept",
  "expect",
]);

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

const shapeOf = (segments: readonly string[]): string =>
  `/${segments.map((s) => (s.startsWith("{") ? "{}" : s)).join("/")}`;

const segmentsOf = (route: string): string[] => route.split("/").filter((s) => s !== "");

interface Mention {
  readonly method: Method;
  readonly segments: readonly string[];
  readonly query: readonly string[];
  /** What the page says it returns: a table's Returns cell, a list's comment. */
  readonly returns: string | undefined;
  readonly item: Item;
}

const INLINE = /`(GET|POST|PUT|PATCH|DELETE)\s+(\/v1\/[^`\s]*)`/g;
const LISTED = /^(GET|POST|PUT|PATCH|DELETE)\s+(\/v1\/\S+)(?:\s+#\s*(.*))?$/;

const readRoute = (
  method: string,
  address: string,
  returns: string | undefined,
  item: Item,
): Mention | undefined => {
  const [route, search = ""] = address.replace(/[.,;:]+$/, "").split("?");
  if (!isMethod(method) || route === undefined || /[<>…]/.test(route)) return undefined;
  const query = search
    .split("&")
    .map((pair) => pair.split("=")[0]!)
    .filter((name) => /^\w+$/.test(name));
  return { method, segments: segmentsOf(route), query, returns, item };
};

const mentionsOf = (item: Item): Mention[] => {
  const mentions: Array<Mention | undefined> = [];
  if (item.kind === "text" || item.kind === "field") {
    for (const m of item.text.matchAll(INLINE))
      mentions.push(readRoute(m[1]!, m[2]!, undefined, item));
  } else if (item.kind === "fence") {
    for (const line of item.text.split("\n")) {
      const m = LISTED.exec(line.trim());
      const shape = m === null ? null : /^\{.*\}/.exec(m[3] ?? "");
      if (m !== null)
        mentions.push(readRoute(m[1]!, m[2]!, shape === null ? m[3] : `\`${shape[0]}\``, item));
    }
  } else {
    const method = item.columns.indexOf("Method");
    const route = item.columns.indexOf("Path");
    const returns = item.columns.indexOf("Returns");
    if (method === -1 || route === -1) return [];
    for (const row of item.rows) {
      const address = /`(\/v1\/[^`]*)`/.exec(row[route] ?? "");
      const verb = /`(\w+)`/.exec(row[method] ?? "");
      if (address === null || verb === null) continue;
      mentions.push(
        readRoute(verb[1]!, address[1]!, returns === -1 ? undefined : row[returns], item),
      );
    }
  }
  return mentions.filter((m): m is Mention => m !== undefined);
};

// ---------------------------------------------------------------------------
// Schemas
// ---------------------------------------------------------------------------

const SCALARS: Readonly<Record<string, Schema>> = {
  string: { type: "string" },
  integer: { type: "integer" },
  number: { type: "number" },
  boolean: { type: "boolean" },
  object: { type: "object" },
  array: { type: "array", items: {} },
};

const readType = (type: string, where: string): Schema => {
  const parts = type.split("|").map((part) => part.trim());
  const nullable = parts.includes("null");
  const rest = parts.filter((part) => part !== "null");
  const one = (part: string): Schema => {
    if (part.endsWith("[]")) return { type: "array", items: one(part.slice(0, -2)) };
    const scalar = SCALARS[part];
    if (scalar === undefined) throw new Error(`${where}: unknown type "${type}"`);
    return structuredClone(scalar);
  };
  if (rest.length === 0) throw new Error(`${where}: unknown type "${type}"`);
  const schema = rest.length === 1 ? one(rest[0]!) : { oneOf: rest.map(one) };
  return nullable ? { ...schema, nullable: true } : schema;
};

const isObject = (schema: Schema | undefined): boolean =>
  schema?.type === "object" || schema?.properties !== undefined;

/** The schema a JSON example shows. `strict` makes every key required. */
const fromExample = (value: unknown, strict: boolean, where: string): Schema => {
  if (value === null) return { nullable: true };
  if (typeof value === "string") return { type: "string" };
  if (typeof value === "boolean") return { type: "boolean" };
  if (typeof value === "number") return { type: Number.isInteger(value) ? "integer" : "number" };
  if (Array.isArray(value)) {
    const items = value.map((entry) => fromExample(entry, strict, `${where}[]`));
    return { type: "array", items: items.length === 0 ? {} : mergeAll(items, `${where}[]`) };
  }
  const properties: Record<string, Schema> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    properties[key] = fromExample(entry, strict, `${where}.${key}`);
  }
  return {
    type: "object",
    properties,
    ...(strict && Object.keys(properties).length > 0 ? { required: Object.keys(properties) } : {}),
  };
};

/** One schema for two examples of the same value. Two types for it fail the run. */
const merge = (a: Schema, b: Schema, where: string): Schema => {
  if (a.type === undefined && a.oneOf === undefined && a.properties === undefined) {
    return { ...b, ...(a.nullable === true ? { nullable: true } : {}) };
  }
  if (b.type === undefined && b.oneOf === undefined && b.properties === undefined) {
    return { ...a, ...(b.nullable === true ? { nullable: true } : {}) };
  }
  const nullable = a.nullable === true || b.nullable === true ? { nullable: true } : {};
  if (isObject(a) && isObject(b)) {
    const properties: Record<string, Schema> = { ...a.properties };
    for (const [key, schema] of Object.entries<Schema>(b.properties ?? {})) {
      properties[key] =
        key in properties ? merge(properties[key]!, schema, `${where}.${key}`) : schema;
    }
    const required = (a.required ?? []).filter((key: string) => (b.required ?? []).includes(key));
    return {
      ...a,
      ...b,
      properties,
      ...nullable,
      ...(required.length > 0 ? { required } : { required: undefined }),
    };
  }
  if (a.type === "array" && b.type === "array") {
    return { ...a, items: merge(a.items ?? {}, b.items ?? {}, `${where}[]`), ...nullable };
  }
  if (a.type === "integer" && b.type === "number") return { ...b, ...nullable };
  if (a.type === "number" && b.type === "integer") return { ...a, ...nullable };
  if (a.type !== b.type) {
    throw new Error(`${where}: shown as ${JSON.stringify(a)} and as ${JSON.stringify(b)}`);
  }
  return { ...a, ...nullable };
};

const mergeAll = (schemas: readonly Schema[], where: string): Schema =>
  schemas.reduce((a, b) => merge(a, b, where));

const isOpen = (schema: Schema): boolean =>
  schema.type === undefined &&
  schema.oneOf === undefined &&
  schema.properties === undefined &&
  schema.$ref === undefined;

/** The members below `at` an example shows as `null` and nothing types. */
const nullOnly = (schema: Schema, at: string): string[] => [
  ...Object.entries<Schema>(schema.properties ?? {}).flatMap(([key, child]) =>
    isOpen(child) && child.nullable === true ? [`${at}.${key}`] : nullOnly(child, `${at}.${key}`),
  ),
  ...(schema.items === undefined ? [] : nullOnly(schema.items, `${at}[]`)),
  ...(isObject(schema.additionalProperties)
    ? nullOnly(schema.additionalProperties, `${at}{}`)
    : []),
  ...(schema.oneOf ?? []).flatMap((arm: Schema) => nullOnly(arm, at)),
];

/**
 * One schema for a value the pages describe in two places: what one leaves
 * open the other fills, a map's example is not its members, and a member is
 * required when every place that has it requires it.
 */
const unify = (a: Schema, b: Schema, where: string): Schema => {
  const nullable = a.nullable === true || b.nullable === true ? { nullable: true } : {};
  const description = a.description ?? b.description;
  const described = description === undefined ? {} : { description };
  if (isOpen(a)) return { ...b, ...nullable, ...described };
  if (isOpen(b)) return { ...a, ...nullable, ...described };
  const differ = (): never => {
    throw new Error(`${where}: described as ${JSON.stringify(a)} and as ${JSON.stringify(b)}`);
  };
  if (a.$ref !== undefined || b.$ref !== undefined)
    return a.$ref === b.$ref ? { ...a, ...nullable } : differ();
  if (a.oneOf !== undefined || b.oneOf !== undefined) {
    if (a.oneOf?.length !== b.oneOf?.length) return differ();
    const oneOf = a.oneOf.map((arm: Schema, i: number) => unify(arm, b.oneOf[i], `${where}|${i}`));
    return { ...b, ...a, oneOf, ...nullable, ...described };
  }
  if (a.type === "integer" && b.type === "number") return { ...a, ...b, ...nullable, ...described };
  if (a.type === "number" && b.type === "integer") return { ...b, ...a, ...nullable, ...described };
  if (a.type !== b.type) return differ();
  if (a.type === "array") {
    return {
      ...b,
      ...a,
      items: unify(a.items ?? {}, b.items ?? {}, `${where}[]`),
      ...nullable,
      ...described,
    };
  }
  if (a.type !== "object") return { ...b, ...a, ...nullable, ...described };
  if (a.additionalProperties !== undefined || b.additionalProperties !== undefined) {
    const map = a.additionalProperties !== undefined ? a : b;
    return {
      type: "object",
      additionalProperties: map.additionalProperties,
      ...nullable,
      ...described,
    };
  }
  if (a.properties === undefined) return { ...b, ...nullable, ...described };
  if (b.properties === undefined) return { ...a, ...nullable, ...described };
  const properties: Record<string, Schema> = {};
  const required: string[] = [];
  for (const key of new Set([...Object.keys(a.properties), ...Object.keys(b.properties)])) {
    const [left, right]: [Schema | undefined, Schema | undefined] = [
      a.properties[key],
      b.properties[key],
    ];
    properties[key] =
      left === undefined
        ? right!
        : right === undefined
          ? left
          : unify(left, right, `${where}.${key}`);
    const needs = (schema: Schema, has: Schema | undefined) =>
      has === undefined || (schema.required ?? []).includes(key);
    if (needs(a, left) && needs(b, right)) required.push(key);
  }
  return {
    type: "object",
    properties,
    ...(required.length > 0 ? { required } : {}),
    ...nullable,
    ...described,
  };
};

/** `{ tool, label?, error: { code, message } }`: names, `?` for optional, nothing typed. */
const readNames = (span: string, strict: boolean): Schema | undefined => {
  const tokens = span.match(/[{},:]|"?\w+"?\??/g) ?? [];
  if (tokens.join("") !== span.replace(/\s+/g, "")) return undefined;
  const marked = span.includes("?");
  let at = 0;
  const object = (): Schema | undefined => {
    if (tokens[at++] !== "{") return undefined;
    const properties: Record<string, Schema> = {};
    const required: string[] = [];
    while (at < tokens.length && tokens[at] !== "}") {
      const raw = tokens[at++]!;
      if (!/^"?\w+"?\??$/.test(raw)) return undefined;
      const name = raw.replace(/["?]/g, "");
      let schema: Schema = {};
      if (tokens[at] === ":") {
        at++;
        const inner = object();
        if (inner === undefined) return undefined;
        schema = inner;
      }
      properties[name] = schema;
      if ((strict || marked) && !raw.includes("?")) required.push(name);
      if (tokens[at] === ",") at++;
    }
    if (tokens[at++] !== "}") return undefined;
    return { type: "object", properties, ...(required.length > 0 ? { required } : {}) };
  };
  const schema = object();
  return at === tokens.length ? schema : undefined;
};

/** `shape` with the types `example` shows for what it leaves open. */
const typeFrom = (shape: Schema, example: Schema | undefined): Schema => {
  if (example === undefined) return shape;
  if (isOpen(shape)) return { ...example, ...shape };
  if (shape.properties === undefined || example.properties === undefined) return shape;
  const properties: Record<string, Schema> = {};
  for (const [key, member] of Object.entries<Schema>(shape.properties)) {
    properties[key] = typeFrom(member, example.properties[key]);
  }
  return { ...shape, properties };
};

/** A shorthand that opens with a `"key":` is JSON; any other is a list of names. */
const JSON_SHORTHAND = /^\{\s*(\}|"[^"]*"\s*:)/;

/**
 * The members a description spells out in a code span: `{ "cpu": 2,
 * "memory": 4 }` (typed), `{ port, prefix?, label? }` or `{ "at", "status" }`
 * (names only).
 */
const readShorthand = (text: string, strict: boolean, where: string): Schema | undefined => {
  for (const match of text.matchAll(/`(\{[^`]*\})`/g)) {
    const span = match[1]!;
    if (JSON_SHORTHAND.test(span)) {
      let value: unknown;
      try {
        value = JSON.parse(span.replace(/\[\s*\.\.\.\s*\]/g, "[]"));
      } catch (cause) {
        throw new Error(`${where}: a shorthand with keys that is not JSON: ${span}`, { cause });
      }
      return fromExample(value, strict, where);
    }
    const names = readNames(span, strict);
    if (names !== undefined) return names;
  }
  return undefined;
};

const describe = (schema: Schema, field: Field): Schema => {
  const text = prose(field.text);
  return text === "" ? schema : { ...schema, description: text };
};

/**
 * The schema of a field: its stated type, with the members the example at
 * its key (or the shorthand in its description) gives an object or a list.
 */
const fieldSchema = (field: Field, example: Schema | undefined, strict: boolean): Schema => {
  const where = `${field.section.page}.md:${field.line}`;
  if (field.type === undefined) {
    return describe(example ?? {}, field);
  }
  const stated = readType(field.type, where);
  const fill = (schema: Schema, shown: Schema | undefined): Schema => {
    if (schema.oneOf !== undefined) {
      return {
        ...schema,
        oneOf: schema.oneOf.map((arm: Schema) =>
          arm.type === "object" ? fill(arm, isObject(shown) ? shown : undefined) : arm,
        ),
      };
    }
    if (schema.type === "object") {
      if (/key\/value pairs/.test(field.text)) {
        const pairs: Schema[] = Object.values(shown?.properties ?? {});
        const types = new Set(pairs.map((pair) => pair.type).filter((type) => type !== undefined));
        const values = /string key\/value pairs/.test(field.text)
          ? { type: "string" }
          : types.size === 1 && !types.has("object") && !types.has("array")
            ? mergeAll(pairs, where)
            : {};
        return { ...schema, additionalProperties: values };
      }
      const named = readShorthand(field.text, strict, where);
      const keys = Object.keys(named?.properties ?? {});
      if (keys.length === 1 && (/^<.*>$/.test(keys[0]!) || /\bkeyed by\b/.test(field.text))) {
        return { ...schema, additionalProperties: named!.properties[keys[0]!] };
      }
      const example = isObject(shown) && shown?.properties !== undefined ? shown : undefined;
      const members =
        named === undefined || example === undefined
          ? (example ?? named)
          : {
              properties: { ...named.properties, ...example.properties },
              required: named.required ?? example.required,
            };
      return members === undefined
        ? schema
        : {
            ...schema,
            properties: members.properties,
            ...(members.required ? { required: members.required } : {}),
          };
    }
    if (schema.type === "array") {
      const items: Schema = schema.items ?? {};
      const shownItems: Schema | undefined = shown?.type === "array" ? shown.items : undefined;
      if (items.type === undefined)
        return { ...schema, items: shownItems ?? readShorthand(field.text, strict, where) ?? {} };
      if (items.type === "object") return { ...schema, items: fill(items, shownItems) };
    }
    return schema;
  };
  return describe(fill(stated, example), field);
};

// ---------------------------------------------------------------------------
// Reading the pages
// ---------------------------------------------------------------------------

/** Headings that hold a part of the operation the section above them documents. */
const PART =
  /^(request|response|path parameters|query parameters|body parameters|headers?|example|fields)\b|\bexample$/i;
const REQUEST_PART = /^(request|path parameters|query parameters|body parameters|headers?)\b/i;
const RESPONSE_PART = /^response\b|\bresponse example$/i;
/** Sections that describe an object's fields without an operation. */
const GLOSSARY = /^(the .+ (object|entry)|the event|fields)$/i;

interface Operation {
  readonly key: string;
  readonly method: Method;
  readonly route: string;
  readonly plane: Plane;
  readonly curls: Curl[];
  readonly mentions: Mention[];
  /** The field lines, examples and prose that are this operation's, in page order. */
  readonly items: Item[];
}

const jsonOf = (fence: Fence): unknown => {
  if (fence.lang !== "json") return undefined;
  try {
    return JSON.parse(fence.text);
  } catch (cause) {
    throw new Error(`${fence.section.page}.md:${fence.line}: a \`json\` block that is not JSON`, {
      cause,
    });
  }
};

const keysOf = (value: unknown): string[] =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? Object.keys(value) : [];

/** Every key of an example, at any depth. */
const deepKeys = (value: unknown, into: Set<string> = new Set()): Set<string> => {
  if (Array.isArray(value)) for (const entry of value) deepKeys(entry, into);
  else if (value !== null && typeof value === "object") {
    for (const [key, entry] of Object.entries(value)) {
      into.add(key);
      deepKeys(entry, into);
    }
  }
  return into;
};

export const docsToOpenApi = (dir: string, names: DocsNames): DocsToOpenApiResult => {
  const manifest: Manifest = JSON.parse(fs.readFileSync(path.join(dir, "_manifest.json"), "utf8"));
  const warnings: string[] = [];
  const unanswered: string[] = [];
  const untyped = (schema: Schema, at: string): void => {
    for (const member of nullOnly(schema, at)) {
      warnings.push(`${member}: shown only as \`null\`, and nothing gives its type`);
    }
  };
  const sections: Section[] = [];
  for (const page of manifest.pages) {
    sections.push(...readPage(page, fs.readFileSync(path.join(dir, `${page}.md`), "utf8")));
  }
  const items = sections.flatMap((section) => section.items);

  // ---- Routes: the labelled paths the pages write, by their shape ----------
  const routes = new Map<string, string[]>();
  for (const key of Object.keys(names.operations)) {
    const [, route] = key.split(" ");
    const segments = segmentsOf(route!);
    routes.set(shapeOf(segments), segments);
  }
  const mentions = items.flatMap(mentionsOf);
  const written = new Set<string>();
  for (const mention of mentions) written.add(shapeOf(mention.segments));

  /** The route an example's path stands for, as a shape. */
  const routeOf = (segments: readonly string[]): string | undefined => {
    const literal = shapeOf(segments);
    const fits = (shape: string, length: number): number => {
      const parts = segmentsOf(shape);
      if (parts.length !== length) return -1;
      let literals = 0;
      for (let i = 0; i < parts.length; i++) {
        if (parts[i] === "{}") continue;
        if (parts[i] !== segments[i]) return -1;
        literals++;
      }
      return literals;
    };
    let best: string | undefined;
    let score = -1;
    for (const shape of written) {
      const literals = fits(shape, segments.length);
      if (literals > score) [best, score] = [shape, literals];
    }
    if (best !== undefined) return best;
    // No page writes this route: the longest written route it starts with
    // gives the labels, and the rest is literal.
    for (const shape of written) {
      const length = segmentsOf(shape).length;
      if (length >= segments.length || !shape.includes("{}")) continue;
      const literals = fits(shape, length);
      if (literals > score)
        [best, score] = [`${shape}/${segments.slice(length).join("/")}`, literals];
    }
    return best ?? (segments.some((s) => /[${}<]/.test(s)) ? undefined : literal);
  };

  // ---- Operations: every example request on a plane ------------------------
  const operations = new Map<string, Operation>();
  const curlsOf = new Map<Fence, Array<{ curl: Curl; operation: Operation }>>();
  for (const item of items) {
    if (item.kind !== "fence" || item.lang !== "bash" || !item.wrap || item.label !== "curl")
      continue;
    for (const curl of readCurls(item.text, `${item.section.page}.md:${item.line}`)) {
      const plane = planeOf(curl.host);
      if (plane === undefined || curl.segments[0] !== "v1") continue;
      const shape = routeOf(curl.segments);
      const labelled = shape === undefined ? undefined : routes.get(shape);
      const key = `${curl.method} ${labelled === undefined ? (shape ?? `/${curl.segments.join("/")}`) : `/${labelled.join("/")}`}`;
      if (shape === undefined) {
        throw new Error(`${item.section.page}.md:${item.line}: no route for ${key}`);
      }
      if (names.operations[key] === undefined) {
        throw new Error(
          `${item.section.page}.md:${item.line}: ${key} has no name in the operation table of scripts/convert.ts`,
        );
      }
      let operation = operations.get(key);
      if (operation === undefined) {
        operation = {
          key,
          method: curl.method,
          route: key.split(" ")[1]!,
          plane,
          curls: [],
          mentions: [],
          items: [],
        };
        operations.set(key, operation);
      } else if (operation.plane !== plane) {
        throw new Error(`${item.section.page}.md:${item.line}: ${key} is called on both planes`);
      }
      operation.curls.push(curl);
      const list = curlsOf.get(item) ?? [];
      list.push({ curl, operation });
      curlsOf.set(item, list);
    }
  }
  for (const key of Object.keys(names.operations)) {
    if (!operations.has(key)) {
      throw new Error(
        `${key} is named in scripts/convert.ts, but no page has an example request for it`,
      );
    }
  }
  const reference = new Set([...curlsOf.keys()].map((fence) => fence.section.page));
  const operationOf = (mention: Mention): Operation | undefined => {
    const labelled = routes.get(shapeOf(mention.segments));
    return labelled === undefined
      ? undefined
      : operations.get(`${mention.method} /${labelled.join("/")}`);
  };
  for (const mention of mentions) operationOf(mention)?.mentions.push(mention);

  // ---- Ownership -------------------------------------------------------------
  const anchors = new Map<Section, Array<{ at: number; operation: Operation }>>();
  for (const [fence, list] of curlsOf) {
    const own = anchors.get(fence.section) ?? [];
    own.push({ at: fence.at, operation: list[0]!.operation });
    anchors.set(fence.section, own);
  }
  const named = new Map<Section, Operation | undefined>();
  const namedBy = (section: Section): Operation | undefined => {
    if (!named.has(section)) {
      let found: Operation | undefined;
      for (const item of section.items) {
        if (!reference.has(section.page)) break;
        if (item.kind !== "text" || !/^`(GET|POST|PUT|PATCH|DELETE) /.test(item.text)) continue;
        found = mentionsOf(item)
          .map(operationOf)
          .find((op) => op !== undefined);
        if (found !== undefined) break;
      }
      named.set(section, found);
    }
    return named.get(section);
  };
  const ownerOf = (item: Item): Operation | undefined => {
    let section = item.section;
    let at = item.at;
    for (;;) {
      const own = (anchors.get(section) ?? []).toSorted((a, b) => a.at - b.at);
      if (own.length > 0) {
        const before = own.filter((anchor) => anchor.at <= at);
        return (before.at(-1) ?? own[0]!).operation;
      }
      const inline = namedBy(section);
      if (inline !== undefined) return inline;
      if (section.parent === undefined || !PART.test(section.title)) return undefined;
      section = section.parent;
      at = Number.MAX_SAFE_INTEGER;
    }
  };
  const objectSections = new Map<string, Section>();
  for (const section of sections) {
    if (names.schemas[section.key] !== undefined) objectSections.set(section.key, section);
  }
  for (const key of Object.keys(names.schemas)) {
    if (!/ (request|response)/.test(key) && !objectSections.has(key.split(/[.[|]/)[0]!)) {
      throw new Error(`${key} is named in scripts/convert.ts, but no page has that section`);
    }
  }
  const isGlossary = (section: Section): boolean =>
    objectSections.has(section.key) || (GLOSSARY.test(section.title) && !PART.test(section.title));
  for (const item of items) {
    if (isGlossary(item.section)) continue;
    ownerOf(item)?.items.push(item);
  }

  // ---- Objects ---------------------------------------------------------------
  const components: Record<Plane, Record<string, Schema>> = { sandbox: {}, agent: {} };
  const objectPlane = new Map<string, Plane>();

  /** Put `field` where its name says: a dotted path, or the one place the example has that key. */
  const place = (root: Schema, field: Field, strict: boolean, addMissing: boolean): boolean => {
    const where = `${field.section.page}.md:${field.line}`;
    const segments = field.name.split(".");
    const descend = (schema: Schema): Schema =>
      schema.type === "array" ? (schema.items ??= {}) : schema;
    const find = (schema: Schema, name: string): Schema | undefined => {
      const node = descend(schema);
      if (node.properties === undefined) return undefined;
      if (name in node.properties) return node;
      const found: Schema[] = [];
      for (const child of Object.values<Schema>(node.properties)) {
        const inner = find(child, name);
        if (inner !== undefined) found.push(inner);
      }
      return found.length === 1 ? found[0] : undefined;
    };
    let node: Schema | undefined = descend(root);
    for (const segment of segments.slice(0, -1)) {
      const next: Schema | undefined = node?.properties?.[segment];
      if (next === undefined) {
        if (!addMissing) return false;
        throw new Error(`${where}: "${field.name}" has no field "${segment}" above it`);
      }
      if (next.type === undefined && next.properties === undefined) next.type = "object";
      node = descend(next);
    }
    const name = segments.at(-1)!;
    let parent = segments.length > 1 ? node : find(root, name);
    if (parent === undefined) {
      if (!addMissing) return false;
      parent = descend(root);
    }
    parent.properties ??= {};
    const shown: Schema | undefined = parent.properties[name];
    const schema = fieldSchema(field, shown, strict);
    if (shown?.nullable === true && schema.nullable !== true && field.type === undefined)
      schema.nullable = true;
    if (field.type === undefined && isOpen(schema) && schema.nullable !== true) {
      warnings.push(`${where}: "${field.name}" has no type, and no example shows one`);
    }
    parent.properties[name] = schema;
    return true;
  };

  /** A section's items with those of the parts below it, in page order. */
  const withParts = (section: Section): Item[] =>
    sections
      .filter((s) => {
        let up: Section | undefined = s;
        while (up !== undefined && up !== section && PART.test(up.title)) up = up.parent;
        return up === section;
      })
      .flatMap((s) => s.items);

  const buildObject = (section: Section): Schema => {
    const own = withParts(section);
    const examples = own
      .filter((item): item is Fence => item.kind === "fence")
      .map(jsonOf)
      .filter((value) => keysOf(value).length > 0);
    const schema: Schema =
      examples.length === 0
        ? { type: "object", properties: {} }
        : mergeAll(
            examples.map((e) => fromExample(e, true, section.key)),
            section.key,
          );
    const seen = new Set<string>();
    for (const item of own) {
      if (item.kind !== "field") continue;
      if (item.type === undefined && seen.has(item.name)) continue;
      seen.add(item.name);
      place(schema, item, true, true);
    }
    if (examples.length === 0) {
      const described = [...seen].filter((name) => !name.includes("."));
      if (described.length > 0) schema.required = described;
    }
    const intro = section.items.find((item) => item.kind === "text");
    return intro === undefined ? schema : { ...schema, description: prose(intro.text) };
  };

  const objects = new Map<
    string,
    { name: string; phrase: string; schema: Schema; section: Section }
  >();
  for (const [key, section] of objectSections) {
    const phrase = section.title.replace(/^the /i, "").toLowerCase();
    objects.set(key, { name: names.schemas[key]!, phrase, schema: buildObject(section), section });
  }

  // ---- Operations → paths ----------------------------------------------------
  const paths: Record<Plane, Record<string, Record<string, Schema>>> = { sandbox: {}, agent: {} };
  const usedNames = new Set<string>(objectSections.keys());

  /** The object a description says a response is, and whether it is a list of it. */
  const describedObject = (
    texts: readonly string[],
  ): { key: string; list: boolean } | undefined => {
    for (const text of texts) {
      for (const [key, object] of objects) {
        const [page, anchor] = key.split("#");
        const link = new RegExp(
          `\\]\\([^)]*/${page}(\\.md)?${anchor === undefined ? "(?![#\\w])" : `#${anchor}`}\\)`,
        );
        const phrase = /\b(object|entry)\b/.test(object.phrase)
          ? new RegExp(`\\b${object.phrase}\\b`, "i")
          : undefined;
        if (!link.test(text) && phrase?.test(text) !== true) continue;
        return { key, list: /\[\s*\.{3}\s*\]/.test(text) };
      }
    }
    return undefined;
  };

  /** Name the parts of a schema the caller named, as component schemas. */
  const nameParts = (plane: Plane, base: string, schema: Schema): Schema => {
    const walk = (node: Schema, at: string): Schema => {
      if (node.$ref !== undefined) return node;
      let out = node;
      if (node.properties !== undefined) {
        const properties: Record<string, Schema> = {};
        for (const [key, child] of Object.entries<Schema>(node.properties)) {
          properties[key] = walk(child, `${at}.${key}`);
        }
        out = { ...node, properties };
      } else if (node.type === "array" && node.items !== undefined) {
        out = { ...node, items: walk(node.items, `${at}[]`) };
      } else if (isObject(node.additionalProperties)) {
        out = { ...node, additionalProperties: walk(node.additionalProperties, `${at}{}`) };
      } else if (node.oneOf !== undefined) {
        out = {
          ...node,
          oneOf: node.oneOf.map((arm: Schema, i: number) => walk(arm, `${at}|${i}`)),
        };
      }
      const name = names.schemas[at];
      if (name === undefined) return out;
      usedNames.add(at);
      const { nullable, ...next } = out;
      const existing = components[plane][name];
      components[plane][name] =
        existing === undefined ? next : unify(existing, next, `${name} (${at})`);
      return {
        $ref: `#/components/schemas/${name}`,
        ...(nullable === true ? { nullable: true } : {}),
      };
    };
    return walk(schema, base);
  };

  const refTo = (plane: Plane, key: string): Schema => {
    const object = objects.get(key)!;
    const owner = objectPlane.get(key);
    if (owner !== undefined && owner !== plane) {
      throw new Error(`${key} is an object of both planes`);
    }
    if (owner === undefined) nameParts(plane, key, object.schema);
    objectPlane.set(key, plane);
    return { $ref: `#/components/schemas/${object.name}` };
  };

  for (const operation of [...operations.values()].toSorted((a, b) => a.key.localeCompare(b.key))) {
    const { plane, method, route } = operation;
    const where = operation.key;
    const labels = segmentsOf(route)
      .filter((s) => s.startsWith("{"))
      .map((s) => s.slice(1, -1));
    const fields = operation.items.filter((item): item is Field => item.kind === "field");
    const fences = operation.items.filter((item): item is Fence => item.kind === "fence");

    // -- What the examples send and answer --
    const bodies = operation.curls
      .map((curl) => curl.body)
      .filter((body) => keysOf(body).length > 0);
    const sentQuery = new Set(operation.curls.flatMap((curl) => Object.keys(curl.query)));
    for (const mention of operation.mentions) for (const name of mention.query) sentQuery.add(name);
    const sentHeaders = new Set(
      operation.curls
        .flatMap((curl) => curl.headers)
        .filter((h) => !PLUMBING_HEADERS.has(h.toLowerCase())),
    );
    const sentBody = new Set(bodies.flatMap(keysOf));
    const responses: Array<{ fence: Fence; value: unknown }> = [];
    const unlabelled: Array<{ fence: Fence; value: unknown }> = [];
    for (const fence of fences) {
      const value = jsonOf(fence);
      const keys = keysOf(value);
      if (keys.length === 0 && !Array.isArray(value)) continue;
      if (/^request\b/i.test(fence.label)) {
        bodies.push(value);
        for (const key of keys) sentBody.add(key);
      } else if (/^(\d{3}|response|example)\b/i.test(fence.label)) {
        responses.push({ fence, value });
      } else unlabelled.push({ fence, value });
    }
    // An unlabelled example of only what the request sends repeats the request,
    // when a labelled response shows it is not the answer.
    const labelled = new Set(responses.flatMap((r) => keysOf(r.value)));
    for (const { fence, value } of unlabelled) {
      const keys = keysOf(value);
      if (keys.length === 0 || keys.some((key) => !sentBody.has(key))) {
        responses.push({ fence, value });
      } else if (labelled.size === 0 || keys.every((key) => labelled.has(key))) {
        throw new Error(
          `${fence.section.page}.md:${fence.line}: an unlabelled example that is as much the request of ${where} as its response`,
        );
      }
    }
    responses.sort((a, b) => a.fence.at - b.fence.at);
    const answered = new Set(responses.flatMap((r) => [...deepKeys(r.value)]));
    const answeredTop = new Set(responses.flatMap((r) => keysOf(r.value)));
    const sends = (name: string): boolean =>
      labels.includes(name) ||
      sentQuery.has(name) ||
      sentHeaders.has(name) ||
      sentBody.has(name.split(".")[0]!);

    // -- Request or response --
    const requestFields: Field[] = [];
    const responseFields: Field[] = [];
    const seen = new Map<string, number>();
    const runs: Field[][] = [];
    let previous: Item | undefined;
    for (const item of operation.items) {
      if (item.kind === "field") {
        if (previous?.kind === "field" && previous.section === item.section)
          runs.at(-1)!.push(item);
        else runs.push([item]);
      }
      if (item.kind !== "text") previous = item;
    }
    const firstCurl = Math.min(
      ...operation.items
        .filter((item) => item.kind === "fence" && curlsOf.has(item))
        .map((item) => item.at),
    );
    for (const run of runs) {
      const marked = run.some((field) => field.required || field.fallback !== undefined);
      // A bare `**name**` after the field of that name opens its members.
      let under: string | undefined;
      for (const line of run) {
        const heading = line.section.title;
        const count = seen.get(`${line.section.key} ${line.name}`) ?? 0;
        seen.set(`${line.section.key} ${line.name}`, count + 1);
        if (line.type === undefined && count > 0) {
          under = line.name;
          continue;
        }
        const inside = responses.some((r) => {
          const value =
            under === undefined ? undefined : (r.value as Record<string, unknown>)[under];
          return keysOf(Array.isArray(value) ? value[0] : value).includes(line.name);
        });
        if (!inside) under = undefined;
        const field: Field = inside ? { ...line, name: `${under}.${line.name}` } : line;
        const top = field.name.split(".")[0]!;
        const first = field.at < firstCurl && responses.every((r) => r.fence.at > field.at);
        const twice =
          count === 0 &&
          fields.some((f) => f !== line && f.name === line.name && f.section === line.section);
        const sent = sends(field.name);
        const got = field.name.includes(".") ? answeredTop.has(top) : answered.has(field.name);
        let request: boolean;
        if (REQUEST_PART.test(heading)) request = true;
        else if (RESPONSE_PART.test(heading)) request = false;
        else if (field.required || field.fallback !== undefined) request = true;
        else if (sent && !got) request = true;
        else if (got && !sent) request = marked && first && twice;
        else if (sent && got)
          request = count === 0 && (marked || run.filter((f) => f.name === field.name).length > 1);
        else if (marked) request = true;
        else {
          const above = field.section === operation.items[0]?.section && first;
          if (!above && !responses.some((r) => r.fence.at < field.at)) {
            throw new Error(
              `${field.section.page}.md:${field.line}: "${field.name}" is in no example of ${where}, above its request or below its response`,
            );
          }
          request = above;
        }
        (request ? requestFields : responseFields).push(field);
      }
    }

    // -- Request --
    const parameters: Schema[] = [];
    const bodyExample =
      bodies.length === 0
        ? undefined
        : mergeAll(
            bodies.map((b) => fromExample(b, false, `${where} request`)),
            `${where} request`,
          );
    const body: Schema = { type: "object", properties: {} };
    const bodyRequired: string[] = [];
    const described = new Set<string>();
    const noBody = method === "GET" || method === "DELETE";
    for (const field of requestFields) {
      const name = field.name;
      if (described.has(name)) continue;
      described.add(name);
      const at = `${field.section.page}.md:${field.line}`;
      const location = labels.includes(name)
        ? "path"
        : /^[A-Z][A-Za-z0-9]*(-[A-Za-z0-9]+)+$/.test(name) || sentHeaders.has(name)
          ? "header"
          : sentQuery.has(name) ||
              noBody ||
              (bodies.length === 0 && sentQuery.size > 0 && !sentBody.has(name))
            ? "query"
            : "body";
      if (location !== "body") {
        if (field.type === undefined) throw new Error(`${at}: "${name}" has no type`);
        const { description, ...schema } = describe(readType(field.type, at), field);
        parameters.push({
          name,
          in: location,
          ...(location === "path" || field.required ? { required: true } : {}),
          ...(description === undefined ? {} : { description }),
          schema,
        });
        continue;
      }
      if (name.includes(".")) {
        if (
          body.properties[name.split(".")[0]!] === undefined &&
          bodyExample?.properties?.[name.split(".")[0]!] !== undefined
        ) {
          body.properties[name.split(".")[0]!] = structuredClone(
            bodyExample.properties[name.split(".")[0]!],
          );
        }
        body.properties[name.split(".")[0]!] ??= { type: "object", properties: {} };
        place(body, field, false, true);
        continue;
      }
      body.properties[name] = fieldSchema(field, bodyExample?.properties?.[name], false);
      if (field.required) bodyRequired.push(name);
    }
    for (const label of labels) {
      if (parameters.some((p) => p.in === "path" && p.name === label)) continue;
      parameters.push({ name: label, in: "path", required: true, schema: { type: "string" } });
    }
    for (const name of sentQuery) {
      if (parameters.some((p) => p.name === name)) continue;
      parameters.push({ name, in: "query", schema: { type: "string" } });
    }
    for (const [name, schema] of Object.entries<Schema>(bodyExample?.properties ?? {})) {
      if (!(name in body.properties)) body.properties[name] = schema;
    }
    if (bodyRequired.length > 0) body.required = bodyRequired;
    const hasBody = Object.keys(body.properties).length > 0;
    if (hasBody && noBody)
      throw new Error(`${where}: a ${method} with body fields ${Object.keys(body.properties)}`);

    // -- Response --
    const returns = operation.mentions
      .map((m) => m.returns)
      .filter((r): r is string => r !== undefined);
    const responseProse = operation.items
      .filter(
        (item): item is Text => item.kind === "text" && RESPONSE_PART.test(item.section.title),
      )
      .map((item) => item.text);
    /** The status the page gives the answer, or any success where it gives none. */
    const statusOf = (): string => {
      for (const { fence } of responses) {
        const status = /^(\d{3})\b/.exec(fence.label);
        if (status !== null) return status[1]!;
      }
      for (const text of returns) {
        const status = /`(\d{3})`/.exec(text);
        if (status !== null) return status[1]!;
      }
      return "2XX";
    };
    // "`GET /v1/version` returns the gateway build as `{ ... }`".
    const stated = operation.mentions.flatMap((mention) => {
      if (mention.item.kind !== "text" || !reference.has(mention.item.section.page)) return [];
      const route = `\`${mention.method} /${mention.segments.join("/")}`;
      const from = mention.item.text.indexOf(route);
      const sentence =
        from === -1 ? "" : mention.item.text.slice(from + route.length).split(/\.\s/)[0]!;
      return /^[^`]*`? returns\b/.test(sentence) ? [sentence] : [];
    });
    let response: Schema | undefined;
    const binary = operation.curls.some((curl) => curl.savesOutput) && responses.length === 0;
    if (responses.length > 0) {
      response = mergeAll(
        responses.map((r) => fromExample(r.value, true, `${where} response`)),
        `${where} response`,
      );
    } else if (!binary) {
      for (const text of [...returns, ...stated]) {
        const shown = readShorthand(text, true, `${where} response`);
        if (shown !== undefined) {
          response = shown;
          break;
        }
      }
    }
    if (responseFields.length > 0) {
      response ??= { type: "object", properties: {} };
      for (const field of responseFields) place(response, field, true, true);
      // An example marked `(excerpt)` leaves fields out; without it a field
      // the example lacks is one the response can lack.
      const excerpt = responses.some((r) => /\bexcerpt\b/.test(r.fence.label));
      if (responses.length === 0 || excerpt) {
        const described = responseFields.filter((f) => !f.name.includes(".")).map((f) => f.name);
        const required = [...new Set([...(response.required ?? []), ...described])];
        if (required.length > 0) response.required = required;
      }
    }
    // Keys no field line of the operation describes: the page's object sections do.
    if (response !== undefined) {
      const pages = new Set(operation.items.map((item) => item.section.page));
      const glossary = sections.filter(
        (s) => pages.has(s.page) && isGlossary(s) && !objectSections.has(s.key),
      );
      const describedHere = new Set(responseFields.map((f) => f.name));
      for (const section of glossary) {
        for (const item of section.items) {
          if (item.kind !== "field" || describedHere.has(item.name)) continue;
          if (place(response, item, true, false)) describedHere.add(item.name);
        }
      }
      for (const field of requestFields) {
        const node = response.properties?.[field.name];
        if (node !== undefined && node.description === undefined && node.$ref === undefined) {
          const text = prose(field.text);
          if (text !== "") node.description = text;
        }
      }
    }
    const said = describedObject([...returns, ...responseProse]);
    const samePage = (schema: Schema): Schema => {
      if (schema.properties === undefined) return schema;
      const keys = Object.keys(schema.properties).toSorted().join(" ");
      const same = [...objects].filter(
        ([, object]) =>
          operation.items.some((item) => item.section.page === object.section.page) &&
          Object.keys(object.schema.properties ?? {})
            .toSorted()
            .join(" ") === keys,
      );
      if (same.length > 1) {
        throw new Error(`${where}: its example has the keys of ${same.map(([key]) => key)}`);
      }
      return same.length === 0 ? schema : refTo(plane, same[0]![0]);
    };
    if (said !== undefined) {
      const ref = refTo(plane, said.key);
      const objectKeys = new Set(Object.keys(objects.get(said.key)!.schema.properties ?? {}));
      const within = (schema: Schema | undefined): boolean =>
        schema?.properties === undefined ||
        Object.keys(schema.properties).every((key) => objectKeys.has(key));
      if (!said.list) {
        if (!within(response)) {
          warnings.push(
            `${where}: its example has keys the ${objects.get(said.key)!.phrase} does not`,
          );
        }
        response = ref;
      } else {
        if (response === undefined) {
          throw new Error(
            `${where}: answers a list of ${objects.get(said.key)!.phrase}, and no example or shorthand shows what holds it`,
          );
        }
        for (const [key, child] of Object.entries<Schema>(response.properties ?? {})) {
          if (child.type === "array" && within(child.items))
            response.properties[key] = { ...child, items: ref };
        }
      }
    } else if (response !== undefined) {
      response = samePage(response);
      for (const [key, child] of Object.entries<Schema>(response.properties ?? {})) {
        if (child.type === "array" && child.items !== undefined) {
          response.properties[key] = { ...child, items: samePage(child.items) };
        }
      }
    }

    // -- The operation --
    // The section of its example describes it, or the outermost one above
    // that it owns, by title and opening paragraph. An operation whose example
    // follows another's has the paragraph that leads to the example.
    const example = [...curlsOf].find(([, list]) =>
      list.some((e) => e.operation === operation),
    )![0];
    const opened = (section: Section): boolean => {
      const first = (anchors.get(section) ?? []).toSorted((x, y) => x.at - y.at)[0];
      return first === undefined || first.operation === operation;
    };
    const around = new Set<Section>();
    for (let up: Section | undefined = example.section; up !== undefined; up = up.parent)
      around.add(up);
    const home = operation.items.find(
      (item) => around.has(item.section) && opened(item.section),
    )?.section;
    const firstField = home?.items.find((item) => item.kind === "field");
    const earlier = (anchors.get(example.section) ?? []).filter((x) => x.at < example.at);
    const intro =
      home === undefined
        ? example.section.items.findLast(
            (item): item is Text =>
              item.kind === "text" &&
              !item.ofField &&
              item.at < example.at &&
              earlier.length > 0 &&
              earlier.every((x) => x.at < item.at),
          )
        : home.items.find(
            (item): item is Text =>
              item.kind === "text" && (firstField === undefined || item.at < firstField.at),
          );
    const title = home?.title;
    const documentation = [title, intro === undefined ? undefined : prose(intro.text)]
      .filter(Boolean)
      .join("\n\n");
    const status = statusOf();
    const named = (part: string, schema: Schema): Schema => {
      const out = nameParts(plane, `${operation.key} ${part}`, schema);
      untyped(out, `${operation.key} ${part}`);
      return out;
    };
    if (response === undefined && !binary && status !== "204") unanswered.push(operation.key);
    const item: Schema = {
      operationId: names.operations[operation.key],
      ...(documentation === "" ? {} : { description: documentation }),
      ...(parameters.length > 0 ? { parameters } : {}),
      ...(hasBody
        ? {
            requestBody: {
              required: bodyRequired.length > 0,
              content: { "application/json": { schema: named("request", body) } },
            },
          }
        : {}),
      responses: {
        [status]: {
          description: "Success",
          ...(binary
            ? {
                content: {
                  "application/octet-stream": { schema: { type: "string", format: "binary" } },
                },
              }
            : response === undefined
              ? {}
              : { content: { "application/json": { schema: named("response", response) } } }),
        },
      },
    };
    (paths[plane][route] ??= {})[method.toLowerCase()] = item;
  }

  // ---- Objects no operation answers with, and streams ------------------------
  for (const [key, object] of objects) {
    if (objectPlane.has(key)) continue;
    const owner = [...operations.values()].find((op) =>
      op.items.some((item) => item.section.page === object.section.page),
    );
    if (owner === undefined) {
      throw new Error(`${key}: an object on a page with no operation, so of neither API`);
    }
    refTo(owner.plane, key);
  }
  for (const [key, stream] of Object.entries(names.streams)) {
    const section = sections.find((s) => s.key === key);
    const table = section?.items.find(
      (item): item is Table =>
        item.kind === "table" && item.columns[0] === "Event" && item.columns[1] === "Payload",
    );
    if (section === undefined || table === undefined) {
      throw new Error(`${key} is named in scripts/convert.ts, but no page has that event table`);
    }
    const shown = new Map<string, unknown>();
    for (const item of sections.filter((s) => s.page === section.page).flatMap((s) => s.items)) {
      if (item.kind !== "fence") continue;
      for (const frame of item.text.matchAll(/^event: (\S+)\ndata: (.*)$/gm)) {
        try {
          shown.set(frame[1]!, JSON.parse(frame[2]!));
        } catch (cause) {
          throw new Error(
            `${item.section.page}.md:${item.line}: the example frame of ${frame[1]} is not JSON`,
            { cause },
          );
        }
      }
    }
    const arms: Schema[] = [];
    const mapping: Record<string, string> = {};
    for (const row of table.rows) {
      const event = /`([^`]+)`/.exec(row[0] ?? "")?.[1];
      if (event === undefined)
        throw new Error(`${section.page}.md:${table.line}: an event row with no name`);
      const suffix = event
        .replace(/^response\./, "")
        .split(/[._]/)
        .map((word) => word[0]!.toUpperCase() + word.slice(1))
        .join("");
      const at = `${section.page}.md:${table.line}`;
      const payload = readShorthand(row[1] ?? "", true, at);
      if (payload === undefined)
        throw new Error(`${section.page}.md:${table.line}: ${event} has no payload`);
      const example = shown.get(event);
      const typed =
        example === undefined ? payload : typeFrom(payload, fromExample(example, true, at));
      const dataName = `${stream.name}${suffix}`;
      const frameName = `${stream.name.replace(/Event$/, "Frame")}${suffix}`;
      components[stream.plane][dataName] = {
        ...nameParts(stream.plane, `${key} ${event}`, typed),
        description: `\`${event}\`: ${prose(row[1] ?? "")}`,
      };
      components[stream.plane][frameName] = {
        type: "object",
        required: ["event", "data"],
        properties: {
          event: { type: "string", enum: [event] },
          data: { $ref: `#/components/schemas/${dataName}` },
        },
      };
      arms.push({ $ref: `#/components/schemas/${frameName}` });
      mapping[event] = `#/components/schemas/${frameName}`;
    }
    components[stream.plane][stream.name] = {
      oneOf: arms,
      discriminator: { propertyName: "event", mapping },
    };
  }
  for (const key of Object.keys(names.schemas)) {
    if (!usedNames.has(key)) {
      throw new Error(
        `${key} is named in scripts/convert.ts, but the pages describe no schema there`,
      );
    }
  }

  for (const schemas of Object.values(components)) {
    for (const [name, schema] of Object.entries(schemas)) untyped(schema, name);
  }

  const spec = (plane: Plane): Schema => ({
    openapi: "3.0.3",
    info: { title: `Agent37 ${plane}`, version: "v1" },
    paths: paths[plane],
    components: { schemas: components[plane] },
  });
  return { specs: { sandbox: spec("sandbox"), agent: spec("agent") }, warnings, unanswered };
};
