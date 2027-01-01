/**
 * docs-to-openapi -- the Verified Inc API reference pages → one OpenAPI
 * document, plus the documented error codes.
 *
 * The spec mirror saves the Markdown twin of every page under
 * docs.verified.inc/reference/api (see
 * stacks/distilled-submodules/spec-repos/verified-inc/fetch-specs.ts). The
 * pages are read like this:
 *
 *   types         a heading that names a type (`` ### `1ClickEntity` ``)
 *                 with a `**1ClickEntity Type**` code block. The block is
 *                 TypeScript-like: `name?: type`, string-literal unions,
 *                 `T[]`, `[k: string]: T`, `...OtherType`, `//` comments. The
 *                 section's `| Property | ... | Description |` table gives
 *                 each member's description, by dotted path
 *                 (`` ↳ ↳ `results[i].memberId` ``).
 *   endpoints     a heading `` ### `POST /1-click/verifications` ``. Its
 *                 `| Path |` row is the path (`/1-click/{identityUuid}`,
 *                 with `?name={name}` query parameters); its quoted line
 *                 (`> Begin a verification flow`) the summary. Under
 *                 `#### Request`, a `**... Request Body**` block is the body:
 *                 TypeScript-like as above, or a JSON example whose values
 *                 give the types; its property table adds descriptions, the
 *                 required flags of a JSON body and members the example
 *                 leaves out. A GET's table is its query parameters. Under
 *                 `#### Response`, a `**... Response Body**` block is the
 *                 output, and a paragraph that starts with a status
 *                 (`` `201` with ... ``) its status.
 *   environments  the Production `| Base URL |` row: its origin is the
 *                 server, its path (`/v2`) prefixes every operation path.
 *   errors        each `### <product>` section under `## Application
 *                 Errors` lists error codes (`` ###### `OCE011` ``) with
 *                 their `message` and the `data.*` members they carry, and
 *                 says which path each code family belongs to ("Codes that
 *                 begin with `OCV` are specific to 1-Click Verify: the
 *                 `/1-click/verifications` path"). A generic family ("Codes
 *                 that begin with `ERR` are generic") belongs to every
 *                 endpoint of the product's section on the endpoints page.
 *                 The section's `**Error Type**` block is the error body;
 *                 its `data` member becomes `ErrorData`, which the codes'
 *                 members come from.
 */

import * as fs from "node:fs";
import * as path from "node:path";

type Schema = Record<string, any>;

interface Manifest {
  readonly source: string;
  readonly pages: readonly string[];
}

/** One documented error code, for convert.ts to add as an error shape. */
export interface ErrorCode {
  /** `OCE011`. */
  readonly code: string;
  readonly message: string | undefined;
  /** "When This Is Returned" and "How to Handle", joined. */
  readonly description: string;
  /** Members of `ErrorData` the code carries (`additionalInputs`). */
  readonly members: readonly string[];
  /** The operations that return it, as `METHOD /v2/path`. */
  readonly operations: readonly string[];
}

export interface DocsSpec {
  readonly spec: Schema;
  readonly errors: readonly ErrorCode[];
  readonly warnings: readonly string[];
}

interface Section {
  readonly level: number;
  readonly title: string;
  /** The lines between this heading and the next heading of any level. */
  readonly body: readonly string[];
  readonly children: Section[];
}

/** Split a page into its heading sections (outside code fences), nested by level. */
const sectionsOf = (markdown: string): Section[] => {
  const flat: { level: number; title: string; body: string[] }[] = [];
  let fence = false;
  for (const line of markdown.split("\n")) {
    if (/^\s*```/.test(line)) fence = !fence;
    const heading = fence ? null : /^(#{1,6}) (.+?)\s*$/.exec(line);
    if (heading) flat.push({ level: heading[1]!.length, title: heading[2]!, body: [] });
    else flat.at(-1)?.body.push(line);
  }
  const roots: Section[] = [];
  const stack: Section[] = [];
  for (const { level, title, body } of flat) {
    const section: Section = { level, title, body, children: [] };
    while (stack.length > 0 && stack.at(-1)!.level >= level) stack.pop();
    if (stack.length > 0) stack.at(-1)!.children.push(section);
    else roots.push(section);
    stack.push(section);
  }
  return roots;
};

const walk = function* (
  sections: readonly Section[],
  parents: readonly Section[] = [],
): Generator<{ section: Section; parents: readonly Section[] }> {
  for (const section of sections) {
    yield { section, parents };
    yield* walk(section.children, [...parents, section]);
  }
};

/** A section's own lines and those of every section below it. */
const allLines = (section: Section): string[] => [
  ...section.body,
  ...section.children.flatMap(allLines),
];

const subsection = (section: Section, title: RegExp): Section | undefined =>
  section.children.find((c) => title.test(c.title));

/** The plain lines of `lines`: outside code fences, quotes, tables, lists and bold labels. */
const proseOf = (lines: readonly string[]): string[] => {
  const out: string[] = [];
  let fence = false;
  for (const line of lines) {
    const text = line.trim();
    if (text.startsWith("```")) fence = !fence;
    else if (!fence && text !== "" && !/^([|>`-]|\*\*|---)/.test(text)) out.push(text);
  }
  return out;
};

/** The backticked name a heading holds: `` `1ClickEntity` `` → `1ClickEntity`. */
const codeTitle = (title: string): string | undefined => /^`([^`]+)`$/.exec(title.trim())?.[1];

interface Block {
  readonly label: string;
  readonly lang: string;
  readonly text: string;
}

/** Every code block that follows a `**Label**` line, in order. */
const blocksOf = (lines: readonly string[]): Block[] => {
  const blocks: Block[] = [];
  let label: string | undefined;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!.trim();
    const bold = /^\*\*(.+)\*\*$/.exec(line);
    if (bold) {
      label = bold[1]!;
      continue;
    }
    const fence = /^```(\w*)\s*$/.exec(line);
    if (fence) {
      const body: string[] = [];
      for (i++; i < lines.length && !/^\s*```\s*$/.test(lines[i]!); i++) body.push(lines[i]!);
      if (label !== undefined) blocks.push({ label, lang: fence[1]!, text: body.join("\n") });
      label = undefined;
      continue;
    }
    if (line !== "") label = undefined;
  }
  return blocks;
};

/** Split a table row on the `|` that are outside backticks and not escaped. */
const cells = (row: string): string[] => {
  const out: string[] = [];
  let cell = "";
  let code = false;
  const text = row.trim().replace(/^\|/, "").replace(/\|$/, "");
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === "\\" && text[i + 1] === "|") {
      cell += "|";
      i++;
      continue;
    }
    if (ch === "`") code = !code;
    if (ch === "|" && !code) {
      out.push(cell.trim());
      cell = "";
    } else cell += ch;
  }
  out.push(cell.trim());
  return out;
};

interface Table {
  readonly header: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

/** Every table in `lines` (outside quotes), with the header row and the `| - |` rule removed. */
const tablesOf = (lines: readonly string[]): Table[] => {
  const tables: Table[] = [];
  let current: string[] = [];
  const flush = () => {
    if (current.length >= 2) {
      tables.push({ header: cells(current[0]!), rows: current.slice(2).map(cells) });
    }
    current = [];
  };
  for (const line of lines) {
    if (line.startsWith("|")) current.push(line);
    else flush();
  }
  flush();
  return tables;
};

/** A table of members: its first column names one (`Property`, `Parameter`, `Query parameter`). */
const memberTablesOf = (lines: readonly string[]): Table[] =>
  tablesOf(lines).filter((t) => /^(Property|Parameter|Query parameter)$/.test(t.header[0] ?? ""));

const column = (table: Table, row: readonly string[], name: RegExp): string | undefined => {
  const index = table.header.findIndex((h) => name.test(h));
  return index < 0 ? undefined : row[index];
};

/** The backticked names in a name cell. */
const namesIn = (cell: string): string[] => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]!);

/** `` ↳ ↳ `results[i].memberId` `` → `results.memberId`; undefined for a cell that names several. */
const rowPath = (cell: string): string | undefined => {
  const names = namesIn(cell);
  if (names.length !== 1) return undefined;
  return names[0]!.replace(/\[i\]/g, "");
};

/** Plain text of a cell: links become their text, `<br>` and bullets become spaces. */
const clean = (text: string): string =>
  text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

/** OpenAPI component name of a documented type: `1ClickEntity` → `OneClickEntity`. */
const DIGITS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
export const componentName = (name: string): string =>
  name.replace(/^(\d)/, (d) => DIGITS[Number(d)]!);

const refTo = (name: string): Schema => ({ $ref: `#/components/schemas/${componentName(name)}` });

/** Remove `//` comments outside string literals. */
const stripComments = (text: string): string =>
  text
    .split("\n")
    .map((line) => {
      let quote = false;
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '"') quote = !quote;
        if (!quote && line[i] === "/" && line[i + 1] === "/") return line.slice(0, i);
      }
      return line;
    })
    .join("\n");

const TOKEN = /\s*(\.\.\.|[{}[\]():?,|;]|"(?:[^"\\]|\\.)*"|[A-Za-z0-9_$.-]+)/y;

const tokenize = (text: string): string[] => {
  const source = stripComments(text);
  const tokens: string[] = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < source.length) {
    const start = TOKEN.lastIndex;
    const m = TOKEN.exec(source);
    if (!m) {
      if (/^\s*$/.test(source.slice(start))) break;
      throw new Error(`unexpected text: ${source.slice(start, start + 30)}`);
    }
    tokens.push(m[1]!);
  }
  return tokens;
};

const PRIMITIVES: Record<string, Schema> = {
  string: { type: "string" },
  number: { type: "number" },
  integer: { type: "integer" },
  boolean: { type: "boolean" },
  Object: { type: "object" },
  object: { type: "object" },
  any: {},
  unknown: {},
};

/** Parse a TypeScript-like type block into a schema. Spreads become `allOf`. */
const parseType = (text: string): Schema => {
  const tokens = tokenize(text);
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];
  const expect = (token: string) => {
    if (tokens[pos] !== token) {
      throw new Error(`expected "${token}", got "${tokens[pos]}" at token ${pos}`);
    }
    pos++;
  };

  const object = (): Schema => {
    expect("{");
    const properties: Record<string, Schema> = {};
    const required: string[] = [];
    const spreads: Schema[] = [];
    let additional: Schema | undefined;
    while (peek() !== "}") {
      if (peek() === undefined) throw new Error("unclosed object");
      if (peek() === "," || peek() === ";") {
        next();
        continue;
      }
      if (peek() === "...") {
        next();
        const name = peek();
        if (name !== undefined && /^[A-Za-z0-9_$]+$/.test(name)) {
          next();
          spreads.push(refTo(name));
        }
        continue;
      }
      if (peek() === "[") {
        next();
        next();
        expect(":");
        type();
        expect("]");
        expect(":");
        additional = type();
        continue;
      }
      const raw = next()!;
      const name = raw.startsWith('"') ? (JSON.parse(raw) as string) : raw;
      let optional = false;
      if (peek() === "?") {
        next();
        optional = true;
      }
      expect(":");
      properties[name] = type();
      if (!optional) required.push(name);
    }
    expect("}");
    const own: Schema = { type: "object", properties };
    if (required.length > 0) own.required = required;
    if (additional !== undefined) own.additionalProperties = additional;
    if (spreads.length === 0) return own;
    if (spreads.length === 1 && Object.keys(properties).length === 0 && !additional) {
      return spreads[0]!;
    }
    return { allOf: [...spreads, own] };
  };

  const primary = (): Schema => {
    const token = peek();
    if (token === "{") return object();
    if (token === "(") {
      next();
      const inner = type();
      expect(")");
      return inner;
    }
    if (token === "[") {
      next();
      if (peek() === "...") next();
      const items = type();
      if (peek() === ",") next();
      expect("]");
      return { type: "array", items };
    }
    next();
    if (token === undefined) throw new Error("unexpected end of type");
    if (token.startsWith('"')) return { enum: [JSON.parse(token) as string] };
    if (token === "null") return { nullable: true };
    if (/^-?\d+(\.\d+)?$/.test(token)) return { enum: [Number(token)] };
    return PRIMITIVES[token] ? { ...PRIMITIVES[token] } : refTo(token);
  };

  const postfix = (): Schema => {
    let schema = primary();
    while (peek() === "[" && tokens[pos + 1] === "]") {
      pos += 2;
      schema = { type: "array", items: schema };
    }
    return schema;
  };

  const type = (): Schema => {
    if (peek() === "|") next();
    const members = [postfix()];
    while (peek() === "|") {
      next();
      members.push(postfix());
    }
    return union(members);
  };

  const result = type();
  if (pos < tokens.length) throw new Error(`unexpected "${tokens[pos]}" after the type`);
  return result;
};

/** One schema for `a | b | ...`. */
const union = (members: Schema[]): Schema => {
  if (members.length === 1) return members[0]!;
  const nullable = members.some((m) => m.nullable && Object.keys(m).length === 1);
  const rest = members.filter((m) => !(m.nullable && Object.keys(m).length === 1));
  let schema: Schema;
  if (rest.every((m) => Array.isArray(m.enum) && typeof m.enum[0] === "string")) {
    schema = { type: "string", enum: rest.flatMap((m) => m.enum) };
  } else if (rest.length === 1) {
    schema = rest[0]!;
  } else if (
    rest.every(
      (m) => m.type === "string" || (Array.isArray(m.enum) && typeof m.enum[0] === "string"),
    )
  ) {
    schema = { type: "string" };
  } else {
    schema = {};
  }
  return nullable ? { ...schema, nullable: true } : schema;
};

/** The schema of a table's Type cell, for members a code block leaves out. */
const cellType = (cell: string): Schema => {
  const text = clean(cell).replace(/\*\*/g, "");
  const values = [...text.matchAll(/- `"([^"`]+)"`/g)].map((m) => m[1]!);
  if (/^`?enum`?\b/.test(text) && /Possible values/.test(text) && values.length > 0) {
    return { type: "string", enum: values };
  }
  const t = namesIn(text).join(" ") || text;
  if (/^(string|enum)\b/.test(t)) return { type: "string" };
  if (/^integer$/.test(t)) return { type: "integer" };
  if (/^number$/.test(t)) return { type: "number" };
  if (/^boolean$/.test(t)) return { type: "boolean" };
  if (/^string\[\]$/.test(t)) return { type: "array", items: { type: "string" } };
  if (/^object\[\]$/.test(t)) return { type: "array", items: { type: "object", properties: {} } };
  if (/^object$/.test(t)) return { type: "object", properties: {} };
  return {};
};

/** The schema an example value has. `null` says nothing about the type. */
const inferred = (value: unknown): Schema => {
  if (value === null || value === undefined) return {};
  if (typeof value === "string") return { type: "string" };
  if (typeof value === "number") return { type: Number.isInteger(value) ? "integer" : "number" };
  if (typeof value === "boolean") return { type: "boolean" };
  if (Array.isArray(value)) {
    const objects = value.filter((v) => v !== null && typeof v === "object" && !Array.isArray(v));
    if (objects.length === value.length && objects.length > 0) {
      return { type: "array", items: inferred(Object.assign({}, ...objects)) };
    }
    return { type: "array", items: value.length > 0 ? inferred(value[0]) : {} };
  }
  return {
    type: "object",
    properties: Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, inferred(v)]),
    ),
  };
};

/** The member a dotted path names inside `schema` (through arrays, not through `$ref`). */
const memberAt = (
  schema: Schema,
  dotted: string,
  create?: (leaf: boolean) => Schema,
): { parent: Schema; name: string } | undefined => {
  let node = schema;
  const segments = dotted.split(".");
  for (const [i, name] of segments.entries()) {
    while (node.type === "array" && node.items) node = node.items;
    if (node.allOf) node = node.allOf.at(-1);
    if (!node.properties) {
      if (!create || node.$ref) return undefined;
      node.properties = {};
    }
    const leaf = i === segments.length - 1;
    if (leaf) return { parent: node, name };
    if (!node.properties[name]) {
      if (!create) return undefined;
      node.properties[name] = create(false);
    }
    node = node.properties[name];
  }
  return undefined;
};

class Reader {
  readonly components: Record<string, Schema> = {};
  readonly warnings: string[] = [];

  /** Parse a type block, or warn and return an open schema. */
  type(block: Block, where: string): Schema {
    try {
      return parseType(block.text);
    } catch (cause) {
      this.warnings.push(`${where}: unreadable type block (${(cause as Error).message})`);
      return {};
    }
  }

  /** A JSON example block's schema, or undefined when it doesn't parse. */
  example(block: Block, where: string): Schema | undefined {
    try {
      return inferred(JSON.parse(block.text));
    } catch {
      this.warnings.push(`${where}: example block is not JSON`);
      return undefined;
    }
  }

  /**
   * Apply a member table to `schema`: each row's description, and for a
   * schema read from an example (`fromExample`) its required flag and the
   * members the example leaves out.
   */
  applyTable(schema: Schema, table: Table, where: string, fromExample: boolean) {
    for (const row of table.rows) {
      const dotted = rowPath(row[0] ?? "");
      if (dotted === undefined) continue;
      const description = clean(column(table, row, /^Description$/) ?? "");
      const required = /^Required\b/.test(column(table, row, /^Required\?$/) ?? "");
      const type = column(table, row, /^Type$/);
      const found = memberAt(
        schema,
        dotted,
        fromExample ? () => ({ type: "object", properties: {} }) : undefined,
      );
      if (!found) {
        if (!fromExample) this.warnings.push(`${where}: table row \`${dotted}\` names no member`);
        continue;
      }
      const { parent, name } = found;
      if (!parent.properties[name]) {
        if (!fromExample) {
          this.warnings.push(`${where}: table row \`${dotted}\` names no member`);
          continue;
        }
        parent.properties[name] = type === undefined ? { type: "string" } : cellType(type);
      }
      const member = parent.properties[name];
      if (fromExample && type !== undefined) {
        const declared = cellType(type);
        if (declared.enum && member.type === "string") member.enum = declared.enum;
      }
      if (description && !member.description && !member.$ref) member.description = description;
      if (fromExample && required) {
        parent.required = [...new Set([...(parent.required ?? []), name])];
      }
    }
  }

  /** Flatten `allOf` spreads into one object, now that every component exists. */
  flatten(schema: Schema): Schema {
    if (!schema || typeof schema !== "object") return schema;
    if (Array.isArray(schema.allOf)) {
      const merged: Schema = { type: "object", properties: {} };
      const required = new Set<string>();
      for (const part of schema.allOf as Schema[]) {
        const target = part.$ref
          ? this.flatten(
              structuredClone(this.components[String(part.$ref).split("/").pop()!] ?? {}),
            )
          : this.flatten(part);
        Object.assign(merged.properties, target.properties ?? {});
        for (const r of target.required ?? []) required.add(r);
        if (target.additionalProperties) merged.additionalProperties = target.additionalProperties;
        if (target.description && !merged.description) merged.description = target.description;
      }
      if (required.size > 0) merged.required = [...required];
      return merged;
    }
    for (const key of ["properties"] as const) {
      for (const [name, value] of Object.entries<Schema>(schema[key] ?? {})) {
        schema[key][name] = this.flatten(value);
      }
    }
    if (schema.items) schema.items = this.flatten(schema.items);
    if (schema.additionalProperties && typeof schema.additionalProperties === "object") {
      schema.additionalProperties = this.flatten(schema.additionalProperties);
    }
    return schema;
  }

  /** Warn about every `$ref` to a type no page defines, and make it an open object. */
  checkRefs(schema: Schema, where: string) {
    if (!schema || typeof schema !== "object") return;
    if (schema.$ref) {
      const name = String(schema.$ref).split("/").pop()!;
      if (!this.components[name]) {
        this.warnings.push(`${where}: no type ${name}`);
        delete schema.$ref;
        schema.type = "object";
      }
      return;
    }
    for (const value of Object.values<Schema>(schema.properties ?? {}))
      this.checkRefs(value, where);
    if (schema.items) this.checkRefs(schema.items, where);
    if (typeof schema.additionalProperties === "object") {
      this.checkRefs(schema.additionalProperties, where);
    }
    for (const part of schema.allOf ?? []) this.checkRefs(part, where);
  }
}

const readTypes = (reader: Reader, sections: Section[]) => {
  for (const { section } of walk(sections)) {
    const name = codeTitle(section.title);
    if (name === undefined || /^(GET|POST|PUT|PATCH|DELETE) /.test(name)) continue;
    const block = blocksOf(section.body).find((b) => b.label === `${name} Type`);
    if (!block) continue;
    const where = `types.md ${name}`;
    const schema = reader.type(block, where);
    for (const table of memberTablesOf(section.body)) {
      reader.applyTable(schema, table, where, false);
    }
    const label = section.body.findIndex((l) => l.trim() === `**${name} Type**`);
    const description = proseOf(section.body.slice(0, label))[0];
    if (description) schema.description = clean(description);
    reader.components[componentName(name)] = schema;
  }
};

/** `{ origin, prefix }` of the Production base URL on the environments page. */
const baseUrlOf = (sections: Section[]): { origin: string; prefix: string } => {
  for (const { section } of walk(sections)) {
    if (section.title !== "Production") continue;
    for (const table of tablesOf(section.body)) {
      for (const row of table.rows) {
        if (row[0] !== "Base URL") continue;
        const url = namesIn(row[1] ?? "")[0];
        const m = url && /^(https:\/\/[^/]+)(\/.*)?$/.exec(url);
        if (m) return { origin: m[1]!, prefix: (m[2] ?? "").replace(/\/$/, "") };
      }
    }
  }
  throw new Error("environments.md: no Production `| Base URL |` row");
};

interface Endpoint {
  readonly method: string;
  /** Path as the docs write it, without the base URL's path. */
  readonly docPath: string;
  /** The `## ` section the endpoint is in (`1-Click Verify`). */
  readonly product: string;
}

const STATUS_PARAGRAPH = /^`(\d{3})\b/;

const readEndpoints = (
  reader: Reader,
  sections: Section[],
  prefix: string,
): { paths: Record<string, Schema>; endpoints: Endpoint[] } => {
  const paths: Record<string, Schema> = {};
  const endpoints: Endpoint[] = [];
  for (const { section, parents } of walk(sections)) {
    const heading = /^(GET|POST|PUT|PATCH|DELETE) (\/\S*)$/.exec(codeTitle(section.title) ?? "");
    if (!heading) continue;
    const method = heading[1]!;
    const pathRow = tablesOf(section.body)
      .flatMap((t) => t.rows)
      .find((r) => r[0] === "Path");
    const rawPath = (pathRow && namesIn(pathRow[1] ?? "")[0]) ?? heading[2]!;
    const [docPath, query] = rawPath.split("?") as [string, string | undefined];
    const product = parents.find((p) => p.level === 2)?.title ?? "";
    const where = `endpoints.md ${method} ${docPath}`;
    endpoints.push({ method, docPath, product });

    const summary = section.body.map((l) => /^> (?!\*\*)(.+)$/.exec(l.trim())?.[1]).find(Boolean);
    const notes = allLines(section)
      .map((l) => l.replace(/^>\s*/, "").trim())
      .filter((l) => /unauthenticated/i.test(l))
      .map((l) => clean(l.replace(/\*\*/g, "")));

    const parameters: Schema[] = [...docPath.matchAll(/\{(\w+)\}/g)].map((m) => ({
      name: m[1]!,
      in: "path",
      required: true,
      schema: { type: "string" },
    }));
    for (const m of (query ?? "").matchAll(/(\w+)=\{\w+\}/g)) {
      parameters.push({ name: m[1]!, in: "query", required: true, schema: { type: "string" } });
    }

    const request = subsection(section, /^Request$/);
    const requestLines = request ? allLines(request) : section.body;
    const requestBlocks = blocksOf(requestLines).filter((b) => / Request Body\b/.test(b.label));
    const requestTables = memberTablesOf(request?.body ?? section.body);
    let body: Schema | undefined;
    const typed = requestBlocks.find((b) => b.lang === "typescript");
    const json = requestBlocks.find((b) => b.lang === "json");
    if (typed) {
      body = reader.type(typed, `${where} request`);
      for (const table of requestTables) reader.applyTable(body, table, `${where} request`, false);
    } else if (json) {
      body = reader.example(json, `${where} request`);
      if (body) {
        for (const table of requestTables) reader.applyTable(body, table, `${where} request`, true);
      }
    } else if (method !== "GET" && method !== "DELETE" && requestTables.length > 0) {
      body = { type: "object", properties: {} };
      for (const table of requestTables) reader.applyTable(body, table, `${where} request`, true);
    } else {
      for (const table of requestTables) {
        for (const row of table.rows) {
          const names = namesIn(row[0] ?? "");
          if (names.length !== 1 || /[[\]]/.test(names[0]!)) {
            reader.warnings.push(`${where}: query row ${row[0]} is not one plain parameter`);
            continue;
          }
          const type = column(table, row, /^Type$/);
          parameters.push({
            name: names[0]!,
            in: "query",
            required: /^Required\b/.test(column(table, row, /^Required\?$/) ?? ""),
            schema: type === undefined ? { type: "string" } : cellType(type),
            description: clean(column(table, row, /^Description$/) ?? ""),
          });
        }
      }
    }

    const response = subsection(section, /^Response$/);
    const responseLines = response ? allLines(response) : [];
    const responseBlocks = blocksOf(responseLines).filter((b) =>
      /(^|\s)Response Body( \(.*\))?$/.test(b.label),
    );
    const status =
      responseLines.map((l) => STATUS_PARAGRAPH.exec(l.trim())?.[1]).find(Boolean) ?? "200";
    const responseBlock =
      responseBlocks.find((b) => b.lang === "typescript") ??
      responseBlocks.find((b) => b.lang === "json");
    let output: Schema | undefined;
    if (responseBlock?.lang === "typescript")
      output = reader.type(responseBlock, `${where} response`);
    else if (responseBlock) output = reader.example(responseBlock, `${where} response`);
    if (output) {
      for (const table of memberTablesOf(response?.body ?? [])) {
        reader.applyTable(output, table, `${where} response`, false);
      }
    } else {
      reader.warnings.push(`${where}: no response body block`);
    }

    const operation: Schema = {
      ...(summary ? { summary: clean(summary) } : {}),
      ...(notes.length > 0 ? { description: notes.join("\n\n") } : {}),
      tags: [product],
      externalDocs: { url: "https://docs.verified.inc/reference/api/endpoints.md" },
      parameters,
      responses: {
        [status]: output
          ? { description: "Success", content: { "application/json": { schema: output } } }
          : { description: "Success" },
      },
    };
    if (body) {
      operation.requestBody = { required: true, content: { "application/json": { schema: body } } };
    }
    (paths[`${prefix}${docPath}`] ??= {})[method.toLowerCase()] = operation;
  }
  return { paths, endpoints };
};

const FAMILY =
  /Codes that begin with `([A-Z]+)` are (?:(generic)|specific to .*?\[?`(\/[^`]+)` path)/;

const readErrors = (
  reader: Reader,
  sections: Section[],
  endpoints: readonly Endpoint[],
  prefix: string,
): ErrorCode[] => {
  const application = [...walk(sections)].find(
    ({ section }) => section.level === 2 && section.title === "Application Errors",
  )?.section;
  if (!application) throw new Error("errors.md: no `## Application Errors` section");

  const codes = new Map<string, ErrorCode>();
  for (const product of application.children) {
    const lines = allLines(product);
    const errorType = blocksOf(lines).find((b) => b.label === "Error Type");
    if (errorType) {
      const data = reader.type(errorType, `errors.md ${product.title} Error`).properties?.data;
      if (data) reader.components.ErrorData ??= data;
    }
    const families = new Map<string, string | null>();
    for (const line of lines) {
      const m = FAMILY.exec(line);
      if (m) families.set(m[1]!, m[2] ? null : m[3]!);
    }
    const operationsOf = (code: string): string[] => {
      const family = families.get(code.slice(0, 3));
      if (family === undefined) {
        reader.warnings.push(`errors.md ${code}: no "Codes that begin with" line for its family`);
        return [];
      }
      return endpoints
        .filter((e) =>
          family === null
            ? e.product === product.title
            : e.docPath === family || e.docPath.startsWith(`${family}/{`),
        )
        .map((e) => `${e.method} ${prefix}${e.docPath}`);
    };
    for (const { section } of walk(product.children)) {
      const code = codeTitle(section.title);
      if (code === undefined || !/^[A-Z]{3}\d{3}$/.test(code) || codes.has(code)) continue;
      const rows = tablesOf(section.body).flatMap((t) => t.rows);
      const message = rows
        .filter((r) => namesIn(r[0] ?? "")[0] === "message")
        .map((r) => namesIn(r[1] ?? "")[0]?.replace(/^"|"$/g, ""))
        .find(Boolean);
      const members = rows
        .map((r) => /^data\.(\w+)$/.exec(namesIn(r[0] ?? "")[0] ?? "")?.[1])
        .filter((m): m is string => m !== undefined);
      const quotes = new Map<string, string[]>();
      let quote: string[] | undefined;
      for (const line of section.body) {
        const title = /^> \*\*(.+)\*\*$/.exec(line.trim());
        if (title) quotes.set(title[1]!, (quote = []));
        else if (line.startsWith(">") && quote) quote.push(line.replace(/^>\s?/, ""));
        else quote = undefined;
      }
      const description = ["When This Is Returned", "How to Handle", "Note"]
        .map((t) => quotes.get(t)?.join(" "))
        .filter((t): t is string => t !== undefined && t.trim() !== "")
        .map((t) => clean(t.replace(/\*\*/g, "")))
        .join("\n\n");
      codes.set(code, { code, message, description, members, operations: operationsOf(code) });
    }
  }
  return [...codes.values()];
};

export const docsToOpenApi = (dir: string): DocsSpec => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(dir, "_manifest.json"), "utf8"),
  ) as Manifest;
  const page = (name: string): Section[] => {
    if (!manifest.pages.includes(name)) throw new Error(`_manifest.json lists no ${name} page`);
    return sectionsOf(fs.readFileSync(path.join(dir, "api", `${name}.md`), "utf8"));
  };

  const reader = new Reader();
  readTypes(reader, page("types"));
  const { origin, prefix } = baseUrlOf(page("environments"));
  const { paths, endpoints } = readEndpoints(reader, page("endpoints"), prefix);
  const errors = readErrors(reader, page("errors"), endpoints, prefix);

  for (const [name, schema] of Object.entries(reader.components)) {
    reader.components[name] = reader.flatten(schema);
    reader.checkRefs(reader.components[name], `component ${name}`);
  }
  for (const [p, methods] of Object.entries(paths)) {
    for (const [method, operation] of Object.entries<Schema>(methods)) {
      const where = `${method.toUpperCase()} ${p}`;
      for (const holder of [
        operation.requestBody?.content?.["application/json"],
        ...Object.values<Schema>(operation.responses).map((r) => r.content?.["application/json"]),
      ]) {
        if (!holder) continue;
        holder.schema = reader.flatten(holder.schema);
        reader.checkRefs(holder.schema, where);
      }
    }
  }

  return {
    spec: {
      openapi: "3.0.3",
      info: { title: "Verified Inc API", version: prefix.replace(/^\//, "") || "v1" },
      servers: [{ url: origin }],
      paths,
      components: { schemas: reader.components },
    },
    errors,
    warnings: reader.warnings,
  };
};
