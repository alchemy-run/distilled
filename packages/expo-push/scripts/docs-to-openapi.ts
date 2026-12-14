/**
 * docs-to-openapi -- the Expo Push Service reference page → one OpenAPI
 * document.
 *
 * Expo publishes no machine-readable description of its push API. The spec
 * mirror (`stacks/distilled-submodules/spec-repos/expo-push`) saves the
 * Markdown twin of "Send notifications with the Expo Push Service"
 * verbatim, and this module reads it the way a person reading the page
 * would:
 *
 *   • Endpoints. A sentence that says "send a POST request to `<url>`"
 *     names an endpoint. The URLs share one origin (the server URL); the
 *     path of each URL is its route, and its last segment is the operation
 *     id.
 *   • Formats. A heading that ends in "format" (`### Push ticket format`)
 *     describes a body: the first table or code block under it. A format
 *     whose heading says "request" is a request body; any other is a
 *     response body.
 *   • Which format is whose. An endpoint's request body is the first
 *     request format the page links to after the endpoint's sentence, and
 *     its response is the first response format linked after it (the page
 *     links `[message object](#message-request-format)` right after the
 *     send URL, and `[**push tickets**](#push-ticket-format)` in the next
 *     section). When the sentence with the request link says "an array of
 *     up to N", the body is an array of at most N of that format.
 *   • Tables. A `Field | … | Type | Description` table describes an
 *     object: one member per row, typed from the Type cell (`string`,
 *     `number`, `boolean`, `Object`, `'a' | 'b'` for an enum, `X[]` for a
 *     list, `null` for nullable, and `|` for either). A paragraph under the
 *     heading that says "only the `x` field is required" makes `x`
 *     required. The Platform cell, when it is not every platform, and a
 *     later "**Note on `x`**" paragraph go into the member's description.
 *   • Code blocks. A format shown as annotated JSON (`"status": "error" |
 *     "ok"`, `"id": string, // comment`, `"details": JSON`, `[{…}, ...]`)
 *     is read with a small parser: a quoted key is a member, an unquoted key
 *     (`Receipt ID: {…}`) makes the object a map from that key, a quoted
 *     value is an enum value, `string[]` a list, `JSON` any object, and a
 *     `//` comment describes the member on its line or the next. Members of
 *     a request format are required (the format lists what to send), and
 *     members of a response format are optional.
 *
 * Nothing here names an Expo endpoint, member or shape: where the page is
 * wrong or incomplete (a member only prose describes, a type the page leaves
 * out), the fix is an RFC-6902 patch in `patches/`.
 */

import * as fs from "node:fs";
import * as path from "node:path";

type Schema = Record<string, any>;

export interface DocsToOpenApiResult {
  readonly spec: Schema;
  /** The operation id of each endpoint (the last segment of its URL). */
  readonly operations: readonly string[];
  readonly warnings: readonly string[];
}

// ---------------------------------------------------------------------------
// Markdown → blocks
// ---------------------------------------------------------------------------

type Block =
  | { readonly kind: "heading"; readonly depth: number; readonly text: string }
  | { readonly kind: "code"; readonly lang: string; readonly text: string }
  | { readonly kind: "table"; readonly rows: readonly (readonly string[])[] }
  | { readonly kind: "text"; readonly text: string };

/** Split a table row on the `|` that are not escaped (`\|`). */
const cells = (line: string): string[] =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replace(/\\\|/g, "|"));

const toBlocks = (markdown: string): Block[] => {
  const lines = markdown.replace(/^---\n[\s\S]*?\n---\n/, "").split("\n");
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    const text = paragraph.join(" ").trim();
    if (text !== "") blocks.push({ kind: "text", text });
    paragraph = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const fence = /^```(\S*)/.exec(line.trim());
    if (fence) {
      flush();
      const body: string[] = [];
      for (i++; i < lines.length && !lines[i]!.trim().startsWith("```"); i++) body.push(lines[i]!);
      blocks.push({ kind: "code", lang: fence[1]!, text: body.join("\n") });
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      flush();
      blocks.push({ kind: "heading", depth: heading[1]!.length, text: heading[2]!.trim() });
      continue;
    }
    if (line.trim().startsWith("|")) {
      flush();
      const rows: string[][] = [];
      for (; i < lines.length && lines[i]!.trim().startsWith("|"); i++) {
        if (!/^\|[\s|:-]+\|$/.test(lines[i]!.trim())) rows.push(cells(lines[i]!));
      }
      i--;
      blocks.push({ kind: "table", rows });
      continue;
    }
    // A list item starts its own text block, like a paragraph.
    if (line.trim() === "" || /^\s*[-*]\s+/.test(line)) flush();
    if (line.trim() !== "") paragraph.push(line.trim().replace(/^[-*]\s+/, ""));
  }
  flush();
  return blocks;
};

/** GitHub-style anchor of a heading. */
const slug = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[`*_]/g, "")
    .replace(/[^a-z0-9 -]/g, "")
    .trim()
    .replace(/\s+/g, "-");

/** Markdown inline → plain text: links keep their text, emphasis goes. */
const plain = (text: string): string =>
  text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/<[^>]+>/g, "")
    .trim();

const pascal = (text: string): string =>
  text
    .split(/[^A-Za-z0-9]+/)
    .filter((word) => word !== "")
    .map((word) => word[0]!.toUpperCase() + word.slice(1))
    .join("");

// ---------------------------------------------------------------------------
// Type cells (`string \| string[]`, `'a' \| 'b'`, `Object`)
// ---------------------------------------------------------------------------

const PRIMITIVES: Record<string, Schema> = {
  string: { type: "string" },
  number: { type: "number" },
  integer: { type: "integer" },
  boolean: { type: "boolean" },
  object: { type: "object" },
  json: { type: "object" },
};

/** A schema for `alternatives` (each a type name, a quoted value or `null`). */
const typeOf = (alternatives: readonly string[], where: string, warnings: string[]): Schema => {
  let nullable = false;
  const values: string[] = [];
  const schemas: Schema[] = [];
  for (const raw of alternatives) {
    const alt = raw.trim().replace(/^`|`$/g, "");
    const quoted = /^(['"])(.*)\1$/.exec(alt);
    if (quoted) {
      values.push(quoted[2]!);
      continue;
    }
    if (alt === "null") {
      nullable = true;
      continue;
    }
    const list = /^(\w+)\[\]$/.exec(alt);
    const name = (list ? list[1]! : alt).toLowerCase();
    const primitive = PRIMITIVES[name];
    if (primitive === undefined) {
      warnings.push(`${where}: unknown type "${alt}"; read as a string`);
    }
    const item = primitive ?? { type: "string" };
    schemas.push(list ? { type: "array", items: item } : item);
  }
  if (values.length > 0) schemas.unshift({ type: "string", enum: values });
  const schema: Schema =
    schemas.length === 1 ? { ...schemas[0] } : schemas.length === 0 ? {} : { oneOf: schemas };
  if (nullable) schema.nullable = true;
  return schema;
};

// ---------------------------------------------------------------------------
// Annotated JSON code blocks
// ---------------------------------------------------------------------------

type Token =
  | { readonly t: "punct"; readonly v: string; readonly line: number }
  | { readonly t: "string"; readonly v: string; readonly line: number }
  | { readonly t: "word"; readonly v: string; readonly line: number }
  | { readonly t: "comment"; readonly v: string; readonly line: number };

const tokenize = (code: string): Token[] => {
  const tokens: Token[] = [];
  let line = 1;
  for (let i = 0; i < code.length;) {
    const c = code[i]!;
    if (c === "\n") {
      line++;
      i++;
    } else if (/\s/.test(c)) {
      i++;
    } else if (code.startsWith("//", i)) {
      const end = code.indexOf("\n", i);
      const stop = end === -1 ? code.length : end;
      tokens.push({ t: "comment", v: code.slice(i + 2, stop).trim(), line });
      i = stop;
    } else if (code.startsWith("...", i)) {
      tokens.push({ t: "punct", v: "...", line });
      i += 3;
    } else if ("{}[]:,|".includes(c)) {
      tokens.push({ t: "punct", v: c, line });
      i++;
    } else if (c === '"' || c === "'") {
      const end = code.indexOf(c, i + 1);
      tokens.push({ t: "string", v: code.slice(i + 1, end), line });
      i = end + 1;
    } else {
      const word = /^[A-Za-z_$][\w$]*(\[\])?/.exec(code.slice(i));
      if (!word) throw new Error(`unexpected "${c}" on line ${line}`);
      tokens.push({ t: "word", v: word[0], line });
      i += word[0].length;
    }
  }
  return tokens;
};

/** Parse an annotated JSON format into a schema. */
const parseAnnotated = (
  code: string,
  required: boolean,
  where: string,
  warnings: string[],
): Schema => {
  const tokens = tokenize(code);
  let pos = 0;
  const peek = () => tokens[pos];
  const isPunct = (v: string) => peek()?.t === "punct" && peek()!.v === v;
  const expect = (v: string) => {
    if (!isPunct(v)) throw new Error(`${where}: expected "${v}", got "${peek()?.v}"`);
    pos++;
  };
  /** A comment on `line`, consumed. */
  const trailing = (line: number): string | undefined => {
    const token = peek();
    if (token?.t === "comment" && token.line === line) {
      pos++;
      return token.v;
    }
    return undefined;
  };

  const value = (): Schema => {
    const alternatives: Schema[] = [];
    const atoms: string[] = [];
    do {
      if (isPunct("{")) alternatives.push(object());
      else if (isPunct("[")) alternatives.push(array());
      else {
        const token = tokens[pos++]!;
        atoms.push(token.t === "string" ? JSON.stringify(token.v) : token.v);
      }
    } while (isPunct("|") && ++pos);
    if (atoms.length > 0) alternatives.push(typeOf(atoms, where, warnings));
    return alternatives.length === 1 ? alternatives[0]! : { oneOf: alternatives };
  };

  const array = (): Schema => {
    expect("[");
    const items = value();
    while (!isPunct("]")) {
      const token = tokens[pos++]!;
      if (token.t === "word" || token.t === "string") {
        throw new Error(`${where}: a list with two item types`);
      }
    }
    expect("]");
    return { type: "array", items };
  };

  const object = (): Schema => {
    expect("{");
    const properties: Record<string, Schema> = {};
    let mapKey: string | undefined;
    let mapValue: Schema | undefined;
    let pending: string[] = [];
    let last: Schema | undefined;
    while (!isPunct("}")) {
      const token = peek()!;
      if (token.t === "comment") {
        pos++;
        pending.push(token.v);
        continue;
      }
      if (token.t === "punct" && (token.v === "," || token.v === "...")) {
        pos++;
        const comment = trailing(token.line);
        if (comment !== undefined && last !== undefined) {
          last.description = [last.description, comment].filter(Boolean).join(" ");
        }
        continue;
      }
      // A key: a quoted member name, or unquoted words that name the keys of a map.
      let key: string;
      let quoted = false;
      if (token.t === "string") {
        key = token.v;
        quoted = true;
        pos++;
      } else {
        const words: string[] = [];
        while (peek()?.t === "word") words.push(tokens[pos++]!.v);
        key = words.join(" ");
      }
      expect(":");
      const schema = value();
      if (pending.length > 0) {
        schema.description = pending.join(" ");
        pending = [];
      }
      last = schema;
      if (quoted) {
        properties[key] = schema;
      } else {
        mapKey = key;
        mapValue = schema;
      }
    }
    expect("}");
    if (mapValue !== undefined) {
      if (Object.keys(properties).length > 0) {
        warnings.push(`${where}: an object with both members and "${mapKey}" keys; kept the map`);
      }
      return { type: "object", additionalProperties: mapValue, description: `Keyed by ${mapKey}.` };
    }
    const names = Object.keys(properties);
    return {
      type: "object",
      properties,
      ...(required && names.length > 0 ? { required: names } : {}),
    };
  };

  const schema = value();
  if (pos !== tokens.length) warnings.push(`${where}: text after the format was left out`);
  return schema;
};

// ---------------------------------------------------------------------------
// Field tables
// ---------------------------------------------------------------------------

const tableSchema = (
  rows: readonly (readonly string[])[],
  intro: readonly string[],
  notes: ReadonlyMap<string, string>,
  where: string,
  warnings: string[],
): Schema | undefined => {
  const header = rows[0]!.map((cell) => cell.toLowerCase());
  const name = header.indexOf("field");
  const type = header.indexOf("type");
  const description = header.indexOf("description");
  const platform = header.indexOf("platform");
  if (name === -1 || type === -1) return undefined;
  const allPlatforms = new Set(rows.slice(1).map((row) => row[platform] ?? ""));
  // The value every member shares says nothing; the most common one is "every platform".
  const counts = new Map<string, number>();
  for (const row of rows.slice(1))
    counts.set(row[platform] ?? "", (counts.get(row[platform] ?? "") ?? 0) + 1);
  const common = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

  const properties: Record<string, Schema> = {};
  for (const row of rows.slice(1)) {
    const member = row[name]!.replace(/`/g, "").trim();
    const schema = typeOf(row[type]!.split("|"), `${where}.${member}`, warnings);
    const parts = [
      platform !== -1 && allPlatforms.size > 1 && row[platform] !== common
        ? `${row[platform]}.`
        : undefined,
      description !== -1 ? plain(row[description] ?? "") : undefined,
      notes.get(member),
    ].filter((part): part is string => part !== undefined && part !== "");
    if (parts.length > 0) schema.description = parts.join(" ");
    properties[member] = schema;
  }
  const required = intro
    .flatMap((text) => [...text.matchAll(/`([^`]+)` fields? (?:is|are) required/g)])
    .map((match) => match[1]!)
    .filter((member) => member in properties);
  return { type: "object", properties, ...(required.length > 0 ? { required } : {}) };
};

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

interface Format {
  readonly anchor: string;
  readonly name: string;
  readonly request: boolean;
  readonly schema: Schema;
}

const ENDPOINT = /\b(GET|POST|PUT|PATCH|DELETE) request to `(https?:\/\/[^`]+)`/g;
const LINK = /\]\([^)]*#([a-z0-9-]+)\)/g;

export const docsToOpenApi = (specsDir: string): DocsToOpenApiResult => {
  const manifest = JSON.parse(fs.readFileSync(path.join(specsDir, "_manifest.json"), "utf8")) as {
    readonly pages: ReadonlyArray<{ readonly url: string; readonly file: string }>;
  };
  const warnings: string[] = [];
  const endpoints: Array<{
    method: string;
    url: string;
    description: string[];
    request?: Format;
    response?: Format;
    maxItems?: number;
    page: string;
  }> = [];
  const formats = new Map<string, Format>();

  for (const page of manifest.pages) {
    const blocks = toBlocks(fs.readFileSync(path.join(specsDir, page.file), "utf8"));

    // Formats: a heading that ends in "format", and the first table or code block under it.
    for (let i = 0; i < blocks.length; i++) {
      const heading = blocks[i]!;
      if (heading.kind !== "heading" || !/\bformat$/i.test(heading.text)) continue;
      const anchor = slug(heading.text);
      const request = /\brequest\b/i.test(heading.text);
      const intro: string[] = [];
      const notes = new Map<string, string>();
      let schema: Schema | undefined;
      let body = false;
      for (let j = i + 1; j < blocks.length && blocks[j]!.kind !== "heading"; j++) {
        const block = blocks[j]!;
        if (block.kind === "table" || block.kind === "code") body = true;
        if (block.kind !== "text") continue;
        // `**Note on `a` and `b`**: …` describes each member it names.
        const note = /^\*\*Note on (.+?)\*\*:?\s*(.*)$/.exec(block.text);
        if (note) {
          for (const [, member] of note[1]!.matchAll(/`([^`]+)`/g)) {
            notes.set(member!, [notes.get(member!), plain(note[2]!)].filter(Boolean).join(" "));
          }
        } else if (!body) intro.push(block.text);
      }
      for (let j = i + 1; j < blocks.length && blocks[j]!.kind !== "heading"; j++) {
        const block = blocks[j]!;
        const where = `${page.file}#${anchor}`;
        if (block.kind === "table") {
          schema = tableSchema(block.rows, intro, notes, where, warnings);
        } else if (block.kind === "code") {
          try {
            schema = parseAnnotated(block.text, request, where, warnings);
          } catch (cause) {
            warnings.push(`${where}: ${(cause as Error).message}`);
          }
        }
        if (schema !== undefined) break;
      }
      if (schema === undefined) {
        warnings.push(`${page.file}#${anchor}: no table or code block under the heading`);
        continue;
      }
      if (intro.length > 0 && schema.description === undefined) {
        schema.description = plain(intro.join(" "));
      }
      const name = pascal(heading.text.replace(/\bformat$/i, "").replace(/\brequest\b/i, ""));
      formats.set(anchor, { anchor, name, request, schema });
    }

    // Endpoints, and the formats the page links after each one.
    const texts = blocks.flatMap((block, index) =>
      block.kind === "text" ? [{ index, text: block.text }] : [],
    );
    for (const [position, { text }] of texts.entries()) {
      for (const match of text.matchAll(ENDPOINT)) {
        const endpoint: (typeof endpoints)[number] = {
          method: match[1]!.toLowerCase(),
          url: match[2]!,
          description: [plain(text)],
          page: page.url,
        };
        const after = texts.slice(position);
        for (const [offset, later] of after.entries()) {
          // Links in the endpoint's own sentence count only after its URL.
          const from = offset === 0 ? (match.index ?? 0) : 0;
          for (const link of later.text.slice(from).matchAll(LINK)) {
            const format = formats.get(link[1]!);
            if (format === undefined) continue;
            if (format.request && endpoint.request === undefined) {
              endpoint.request = format;
              const max = /\barray of up to (\d+)\b/.exec(later.text);
              if (max) endpoint.maxItems = Number(max[1]);
              // The paragraph that says what to send describes the endpoint best.
              if (offset > 0) endpoint.description = [plain(later.text)];
            } else if (!format.request && endpoint.response === undefined) {
              endpoint.response = format;
            }
          }
          if (endpoint.request !== undefined && endpoint.response !== undefined) break;
        }
        endpoints.push(endpoint);
      }
    }
  }

  if (endpoints.length === 0) throw new Error("docs-to-openapi: the pages name no endpoint");

  // The server is the origin of the endpoint URLs; each path is the rest of its URL.
  const origins = new Set(endpoints.map((endpoint) => new URL(endpoint.url).origin));
  if (origins.size !== 1) {
    throw new Error(`docs-to-openapi: endpoints on more than one host: ${[...origins].join(", ")}`);
  }
  const server = [...origins][0]!;

  const schemas: Record<string, Schema> = {};
  const ref = (format: Format): Schema => {
    schemas[format.name] = format.schema;
    return { $ref: `#/components/schemas/${format.name}` };
  };

  const paths: Record<string, Record<string, Schema>> = {};
  const operations: string[] = [];
  for (const endpoint of endpoints) {
    const route = new URL(endpoint.url).pathname;
    const operationId = route.split("/").pop()!;
    if (paths[route]?.[endpoint.method] !== undefined) continue;
    operations.push(operationId);
    if (endpoint.request === undefined) warnings.push(`${route}: the page links no request format`);
    if (endpoint.response === undefined)
      warnings.push(`${route}: the page links no response format`);
    const body =
      endpoint.request === undefined
        ? undefined
        : endpoint.maxItems !== undefined
          ? { type: "array", items: ref(endpoint.request), maxItems: endpoint.maxItems }
          : endpoint.request.schema;
    (paths[route] ??= {})[endpoint.method] = {
      operationId,
      description: endpoint.description.join("\n\n"),
      externalDocs: { url: endpoint.page },
      ...(body === undefined
        ? {}
        : { requestBody: { required: true, content: { "application/json": { schema: body } } } }),
      responses: {
        "200": {
          description: "OK",
          ...(endpoint.response === undefined
            ? {}
            : { content: { "application/json": { schema: endpoint.response.schema } } }),
        },
      },
    };
  }

  return {
    spec: {
      openapi: "3.0.3",
      info: { title: "Expo Push Service", version: "v2" },
      servers: [{ url: server }],
      paths,
      components: { schemas },
    },
    operations,
    warnings,
  };
};
