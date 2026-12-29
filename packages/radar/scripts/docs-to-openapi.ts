/**
 * docs-to-openapi -- the Radar REST API reference pages → one OpenAPI
 * document.
 *
 * The spec mirror saves the Markdown twin of every page under
 * docs.radar.com/api (see
 * stacks/distilled-submodules/spec-repos/radar/fetch-specs.ts). Each page is
 * read like this:
 *
 *   operation   a section whose body has an endpoint line,
 *               ``* **Endpoint**: `GET /v1/users/:id` ``. A line that names
 *               two endpoints (`` `GET /v1/geofences/:id` or
 *               `GET /v1/geofences/:tag/:externalId` ``) is one operation per
 *               endpoint, each with the path parameters its path names.
 *               Its `### Path parameters`, `### Query parameters` and
 *               `### Body parameters` subsections are tables of
 *               `| Parameter | Type | Required | Description |`; a dotted name
 *               (`items[].userId`, `destination.address`) is a member of the
 *               parameter before it. Bodies are JSON.
 *   response    the `### Response` subsection. Its prose names the members
 *               next to `meta` and links the object each one holds
 *               (`` `users`, an array of [user objects](#user-object) ``);
 *               its `| Field | Type | Description |` table adds members, by
 *               dotted path (`responses[].action.statusUrl`,
 *               `matrix[i][j].distance`, `routes.<mode>.duration`). A table
 *               after `` `places`, an array of place objects `` describes one
 *               item of that array. A top-level member that only the
 *               example response shows is added with the type its example
 *               value has. A response that is an image or a tile is binary;
 *               a map style or TileJSON document is an open JSON object.
 *   object      a section with a `| Field | Type | Description |` table of
 *               its own (`## User object`, `### Location insights`). A member
 *               whose description links that section holds that object.
 *
 * Every JSON response carries `meta` (fundamentals.md, "Response format":
 * `code`, and `hasMore` on lists, `message` and `param` on errors).
 *
 * Type text reads: `string`, `ISO 8601 string`, `number`, `boolean`,
 * `object`, `GeoJSON geometry`, `array`, `array of strings` / `numbers` /
 * `objects` / `arrays`. A description that says a value can be `null` makes
 * it nullable. Response members are optional: the pages say which features
 * add a member, not which members are always present.
 *
 * Lists page by a datetime cursor: a response section that says "pass the
 * `updatedAt` of the last user as `updatedBefore`" is returned as the
 * operation's keyset pagination, for convert.ts to stamp.
 */

import * as fs from "node:fs";
import * as path from "node:path";

type Schema = Record<string, any>;

interface Manifest {
  readonly source: string;
  readonly pages: readonly string[];
}

/** Keyset pagination read from a list operation's response section. */
export interface Keyset {
  readonly method: string;
  /** OpenAPI path (`/v1/users`). */
  readonly path: string;
  /** Query parameter the key goes to (`updatedBefore`). */
  readonly inputToken: string;
  /** The key's member on one item (`updatedAt`). */
  readonly outputToken: string;
  /** The response member holding the items (`users`). */
  readonly items: string;
  readonly pageSize?: string;
}

export interface DocsSpec {
  readonly spec: Schema;
  readonly pagination: readonly Keyset[];
  readonly warnings: readonly string[];
}

// ---------------------------------------------------------------------------
// Pages and sections
// ---------------------------------------------------------------------------

interface Section {
  readonly page: string;
  readonly level: number;
  readonly title: string;
  readonly slug: string;
  /** The lines between this heading and the next heading of any level. */
  readonly body: readonly string[];
  readonly children: Section[];
}

/** The anchor Mintlify gives a heading: `Units, modes, and geometry` → `units-modes-and-geometry`. */
const slugOf = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

/** Split a page into its heading sections (outside code fences), nested by level. */
const sectionsOf = (page: string, markdown: string): Section[] => {
  const lines = markdown.replace(/^---\n[\s\S]*?\n---\n/, "").split("\n");
  const flat: { level: number; title: string; body: string[] }[] = [];
  let fence = false;
  for (const line of lines) {
    if (/^\s*```/.test(line)) fence = !fence;
    const heading = fence ? null : /^(#{1,6}) (.+?)\s*$/.exec(line);
    if (heading) flat.push({ level: heading[1]!.length, title: heading[2]!, body: [] });
    else flat.at(-1)?.body.push(line);
  }
  const roots: Section[] = [];
  const stack: Section[] = [];
  for (const { level, title, body } of flat) {
    const section: Section = { page, level, title, slug: slugOf(title), body, children: [] };
    while (stack.length > 0 && stack.at(-1)!.level >= level) stack.pop();
    if (stack.length > 0) stack.at(-1)!.children.push(section);
    else roots.push(section);
    stack.push(section);
  }
  return roots;
};

const walk = function* (sections: readonly Section[]): Generator<Section> {
  for (const section of sections) {
    yield section;
    yield* walk(section.children);
  }
};

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

/** Split a table row on the `|` that are outside backticks. */
const cells = (row: string): string[] => {
  const out: string[] = [];
  let cell = "";
  let code = false;
  for (const ch of row.trim().replace(/^\|/, "").replace(/\|$/, "")) {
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

/** Every table in `lines`, with the header row and the `| - |` rule removed. */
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
    if (line.trimStart().startsWith("|")) current.push(line);
    else flush();
  }
  flush();
  return tables;
};

/** The backticked names in a name cell: `` `a`, `b` `` → `["a", "b"]`. */
const namesIn = (cell: string): string[] => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]!);

/**
 * The paths a name cell names. Later names without a dot share the first
 * name's parent: `` `user.fraud.lastMockedAt`, `lastJumpedAt` `` →
 * `user.fraud.lastMockedAt`, `user.fraud.lastJumpedAt`.
 */
const pathsIn = (cell: string): string[] => {
  const names = namesIn(cell);
  if (names.length === 0) return [];
  const first = names[0]!;
  const parent = first.includes(".") ? first.slice(0, first.lastIndexOf(".") + 1) : "";
  return [first, ...names.slice(1).map((n) => (n.includes(".") ? n : parent + n))];
};

// ---------------------------------------------------------------------------
// Objects and types
// ---------------------------------------------------------------------------

const DOCS_PAGE = /^https:\/\/docs\.radar\.com\/api\/([a-z0-9-]+)\.md#([a-z0-9-]+)$/;

const pascal = (text: string): string =>
  text
    .replace(/ object$/i, "")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join("");

class Reader {
  /** `users#user-object` → its section. */
  private readonly objects = new Map<string, Section>();
  /** Component name of each object section that a member referenced. */
  private readonly named = new Map<string, string>();
  readonly components: Record<string, Schema> = {
    Meta: {
      type: "object",
      description:
        "The response metadata. `code` matches the HTTP status; lists add `hasMore`; errors add `message`, and `param` for an invalid parameter.",
      properties: {
        code: { type: "number" },
        hasMore: { type: "boolean" },
        message: { type: "string" },
        param: { type: "string" },
      },
    },
    GeoJsonGeometry: {
      type: "object",
      description: "A GeoJSON geometry. `coordinates` are in `[longitude, latitude]` order.",
      properties: {
        type: { type: "string" },
        coordinates: { type: "array", items: {} },
      },
    },
  };
  readonly warnings: string[] = [];

  register(section: Section) {
    this.objects.set(`${section.page}#${section.slug}`, section);
  }

  /** The `$ref` of the object a link targets, or undefined when it targets no object. */
  refFor(page: string, href: string): Schema | undefined {
    const local = /^#([a-z0-9-]+)$/.exec(href);
    const remote = DOCS_PAGE.exec(href);
    const key = local ? `${page}#${local[1]}` : remote ? `${remote[1]}#${remote[2]}` : undefined;
    const section = key === undefined ? undefined : this.objects.get(key);
    if (section === undefined || key === undefined) return undefined;
    let name = this.named.get(key);
    if (name === undefined) {
      name = pascal(section.title);
      if (Object.prototype.hasOwnProperty.call(this.components, name))
        name = pascal(`${section.page} ${section.title}`);
      this.named.set(key, name);
      this.components[name] = { type: "object", properties: {} };
      this.components[name] = this.objectSchema(section, fieldTableOf(section.body)!);
    }
    return { $ref: `#/components/schemas/${name}` };
  }

  /** The schema of one object section's field table. */
  objectSchema(section: Section, table: Table): Schema {
    const description = section.body.find((l) => l.trim() !== "" && !l.startsWith("|"))?.trim();
    const schema = this.fieldsSchema(section.page, table.rows, "output");
    return description && !description.startsWith(">") ? { ...schema, description } : schema;
  }

  /** The first object a description links, as a `$ref`. */
  linkedRef(page: string, text: string): Schema | undefined {
    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const ref = this.refFor(page, m[1]!);
      if (ref) return ref;
    }
    return undefined;
  }

  /** The schema of a type cell, with the object its description links. */
  typeSchema(page: string, type: string, description: string, where: string): Schema {
    const t = type
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .trim()
      .toLowerCase();
    const linked = () => this.linkedRef(page, `${type} ${description}`);
    let schema: Schema;
    switch (t) {
      case "string":
      case "iso 8601 string":
        schema = { type: "string" };
        break;
      case "number":
        schema = { type: "number" };
        break;
      case "boolean":
        schema = { type: "boolean" };
        break;
      case "object":
        schema = linked() ?? { type: "object" };
        break;
      case "geojson geometry":
        schema = { $ref: "#/components/schemas/GeoJsonGeometry" };
        break;
      case "array":
        schema = { type: "array", items: {} };
        break;
      case "array of strings":
        schema = { type: "array", items: { type: "string" } };
        break;
      case "array of numbers":
        schema = { type: "array", items: { type: "number" } };
        break;
      case "array of objects":
        schema = { type: "array", items: linked() ?? { type: "object" } };
        break;
      case "array of arrays":
        schema = { type: "array", items: { type: "array", items: {} } };
        break;
      default:
        this.warnings.push(`${where}: unknown type "${type}"`);
        schema = {};
    }
    if (/\bor `null`|can be `null`/.test(description)) {
      schema = schema.$ref ? { allOf: [schema], nullable: true } : { ...schema, nullable: true };
    }
    return schema;
  }

  /**
   * One object schema from rows of `name | type | ... | description`. Dotted
   * names nest: `a[].b` is member `b` of the items of array `a`,
   * `m[i][j].x` of the items of the items of `m`, `r.<mode>.x` of every
   * value of map `r`.
   */
  fieldsSchema(
    page: string,
    rows: readonly (readonly string[])[],
    dir: "input" | "output",
    where = page,
  ): Schema {
    const root: Schema = { type: "object", properties: {} };
    for (const row of rows) {
      const type = row[1] ?? "";
      const description = row.at(-1) ?? "";
      const required = dir === "input" && row.length >= 4 && /^yes$/i.test(row[2] ?? "");
      for (const fieldPath of pathsIn(row[0] ?? "")) {
        const segments = fieldPath.split(".");
        let parent = root;
        for (const [i, segment] of segments.entries()) {
          const m = /^([^[\]]+)((?:\[[^\]]*\])*)$/.exec(segment);
          if (!m) {
            this.warnings.push(`${where}: unreadable field path "${fieldPath}"`);
            break;
          }
          const name = m[1]!;
          const depth = (m[2]!.match(/\[/g) ?? []).length;
          const leaf = i === segments.length - 1;
          parent = this.asObject(parent);
          const isMap = /^<.+>$/.test(name);
          const slot = isMap ? "additionalProperties" : name;
          const holder = isMap ? parent : parent.properties;
          if (leaf && depth === 0) {
            const own = this.typeSchema(page, type, description, `${where} ${fieldPath}`);
            const existing = holder[slot];
            holder[slot] = existing?.properties
              ? { ...own, ...existing, type: own.type ?? "object" }
              : { ...own, ...(description ? { description: clean(description) } : {}) };
            if (existing?.properties) holder[slot].description = clean(description);
            if (required && !isMap) (parent.required ??= []).push(name);
            break;
          }
          holder[slot] ??=
            depth > 0 ? { type: "array", items: {} } : { type: "object", properties: {} };
          let node = holder[slot];
          for (let d = 0; d < depth; d++) {
            if (node.type !== "array") {
              this.warnings.push(`${where}: "${fieldPath}" indexes a non-array`);
              break;
            }
            if (d === depth - 1 && leaf) {
              node.items = this.typeSchema(page, type, description, `${where} ${fieldPath}`);
            } else
              node.items =
                depth - d > 1 && node.items.type !== "array"
                  ? { type: "array", items: {} }
                  : node.items;
            node = node.items;
          }
          if (leaf) break;
          parent = node;
        }
      }
    }
    return this.collapseMaps(root);
  }

  /** Make `node` an object that can hold members, copying a referenced object's members. */
  private asObject(node: Schema): Schema {
    if (node.$ref) {
      const target = this.components[String(node.$ref).split("/").pop()!];
      const copy = structuredClone(target ?? { type: "object", properties: {} });
      delete node.$ref;
      Object.assign(node, copy);
    }
    if (node.allOf && node.allOf.length === 1) {
      const [only] = node.allOf;
      delete node.allOf;
      Object.assign(node, this.asObject({ ...only }));
    }
    node.type = "object";
    node.properties ??= {};
    return node;
  }

  /** An object with both named members and `<key>` members is a map of the merged value. */
  private collapseMaps(schema: Schema): Schema {
    if (!schema || typeof schema !== "object") return schema;
    for (const value of Object.values<any>(schema.properties ?? {})) this.collapseMaps(value);
    if (schema.items) this.collapseMaps(schema.items);
    if (schema.additionalProperties && typeof schema.additionalProperties === "object") {
      const value = this.collapseMaps(schema.additionalProperties);
      for (const named of Object.values<any>(schema.properties ?? {})) {
        for (const [k, v] of Object.entries<any>(named.properties ?? {})) {
          value.properties ??= {};
          value.properties[k] ??= v;
        }
      }
      schema.properties = {};
      delete schema.required;
    }
    return schema;
  }
}

/** Plain text of a description cell: links become their text. */
const clean = (text: string): string => text.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").trim();

const fieldTableOf = (lines: readonly string[]): Table | undefined =>
  tablesOf(lines).find((t) => t.header[0] === "Field" && t.header[1] === "Type");

const paramTableOf = (lines: readonly string[]): Table | undefined =>
  tablesOf(lines).find((t) => t.header[0] === "Parameter" && t.header[1] === "Type");

// ---------------------------------------------------------------------------
// Example values
// ---------------------------------------------------------------------------

/** The first JSON code block in `lines` that parses. */
const firstJson = (lines: readonly string[]): unknown => {
  let block: string[] | undefined;
  for (const line of lines) {
    if (block === undefined) {
      if (/^\s*```json\b/.test(line)) block = [];
    } else if (/^\s*```\s*$/.test(line)) {
      try {
        return JSON.parse(block.join("\n"));
      } catch {
        block = undefined;
        continue;
      }
    } else block.push(line);
  }
  return undefined;
};

/** The schema an example value has. `null` says nothing about the type. */
const inferred = (value: unknown): Schema => {
  if (value === null || value === undefined) return {};
  if (typeof value === "string") return { type: "string" };
  if (typeof value === "number") return { type: "number" };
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

// ---------------------------------------------------------------------------
// Operations
// ---------------------------------------------------------------------------

const ENDPOINT_LINE = /^\* \*\*Endpoint\*\*: (.+)$/;
const ENDPOINT = /`(GET|POST|PUT|PATCH|DELETE) ([^`\s]+)`/g;

const SMALL_WORDS = new Set(["a", "an", "the"]);

/** `Get a geofence` → `getGeofence`, `IP geocode` → `ipGeocode`. */
const operationIdOf = (title: string): string =>
  title
    .split(/[^A-Za-z0-9]+/)
    .filter((w) => w !== "" && !SMALL_WORDS.has(w.toLowerCase()))
    .map((w, i) => (i === 0 ? w.toLowerCase() : w[0]!.toUpperCase() + w.slice(1).toLowerCase()))
    .join("");

/** `/v1/users/:id` → `/v1/users/{id}`. */
const openApiPath = (raw: string): string => raw.replace(/:([A-Za-z]\w*)/g, "{$1}");

const pathParamsOf = (p: string): string[] => [...p.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!);

const subsection = (section: Section, title: RegExp): Section | undefined =>
  section.children.find((c) => title.test(c.title));

const paragraphs = (lines: readonly string[]): string[] =>
  lines
    .join("\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p !== "" && !p.startsWith("|") && !p.startsWith("```") && !p.startsWith("* **"));

/** The response schema and status of an operation section. */
const responseOf = (
  reader: Reader,
  section: Section,
  rawPath: string,
  where: string,
): { status: string; content: Schema | undefined; keyset?: Omit<Keyset, "method" | "path"> } => {
  const response = subsection(section, /^Response$/);
  const lines = response?.body ?? [];
  const prose = paragraphs(lines).join("\n");
  const format = section.body.map((l) => /^\* \*\*Format\*\*: (\w+)/.exec(l)?.[1]).find(Boolean);
  const imageType = /Content-Type: (image\/[a-z]+)/.exec(prose)?.[1];
  if (rawPath.endsWith(".pbf")) {
    return {
      status: "200",
      content: { "application/x-protobuf": { schema: { type: "string", format: "binary" } } },
    };
  }
  if (imageType || format === "JPEG" || format === "PNG") {
    const media = imageType ?? (format === "JPEG" ? "image/jpeg" : "image/png");
    return {
      status: "200",
      content: { [media]: { schema: { type: "string", format: "binary" } } },
    };
  }
  if (rawPath.endsWith(".json") || /isn't wrapped in a `meta` object/.test(prose)) {
    return {
      status: "200",
      content: {
        "application/json": {
          schema: {
            type: "object",
            additionalProperties: true,
            description: clean(paragraphs(lines)[0] ?? ""),
          },
        },
      },
    };
  }

  const status = /A `(\d{3})` response/.exec(prose)?.[1] ?? "200";
  const schema: Schema = {
    type: "object",
    properties: { meta: { $ref: "#/components/schemas/Meta" } },
  };

  // `users`, an array of [user objects](#user-object)
  const listed = new Set<string>();
  for (const m of prose.matchAll(/`(\w+)`, ([^`[.]*?)\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const ref = reader.refFor(section.page, m[3]!);
    if (!ref || m[1] === "meta") continue;
    schema.properties[m[1]!] = /array of/.test(m[2]!) ? { type: "array", items: ref } : ref;
    listed.add(m[1]!);
  }

  const table = fieldTableOf(lines);
  if (table) {
    // `places`, an array of place objects: the table describes one item.
    const itemsOf = /contains `meta`(?:, with a `hasMore` boolean,)? and `(\w+)`, an array of/.exec(
      prose,
    )?.[1];
    const roots = new Set(
      table.rows.flatMap((r) => pathsIn(r[0] ?? "")).map((p) => p.split(/[.[]/)[0]),
    );
    const prefix = itemsOf && !roots.has(itemsOf) ? `${itemsOf}[].` : "";
    const rows = table.rows
      .filter((r) => namesIn(r[0] ?? "")[0] !== "meta")
      .map((r) => [
        r[0]!.replace(/`([^`]+)`/g, (_, n: string) => `\`${prefix}${n}\``),
        ...r.slice(1),
      ]);
    const fields = reader.fieldsSchema(section.page, rows, "output", where);
    for (const [name, member] of Object.entries<any>(fields.properties)) {
      const existing = schema.properties[name];
      if (existing && prefix && name === itemsOf) {
        // The item is the linked object plus the members the table adds.
        const item = existing.items ?? existing;
        const target = item.$ref
          ? structuredClone(reader.components[String(item.$ref).split("/").pop()!])
          : { type: "object", properties: {} };
        target.properties = { ...target.properties, ...member.items?.properties };
        schema.properties[name] = { type: "array", items: target };
      } else schema.properties[name] = member;
    }
  }

  // Top-level members only the example response shows.
  const example = firstJson(subsection(section, /^Example$/)?.body ?? []);
  if (example && typeof example === "object" && !Array.isArray(example) && "meta" in example) {
    for (const [name, value] of Object.entries(example as Record<string, unknown>)) {
      if (schema.properties[name] === undefined) {
        schema.properties[name] = inferred(value);
        reader.warnings.push(`${where}: \`${name}\` typed from the example response`);
      }
    }
  }

  // A list that pages only under another parameter (`set sortBy=createdAt and
  // pass the createdAt of the last trip as createdBefore`) is not stamped: by
  // default it sorts by another key, and the cursor would skip items.
  const keyset = /\bset `\w+=\w+`/.test(prose)
    ? null
    : /pass the `(\w+)` of the last \w+ as `(\w+)`/.exec(prose);
  const items = /`(\w+)`, an array of/.exec(prose)?.[1];
  return {
    status,
    content: { "application/json": { schema } },
    ...(keyset && items
      ? { keyset: { inputToken: keyset[2]!, outputToken: keyset[1]!, items } }
      : {}),
  };
};

const paramsOf = (
  reader: Reader,
  section: Section,
  where: string,
): { path: Table | undefined; query: Table | undefined; body: Table | undefined } => ({
  path: paramTableOf(subsection(section, /^Path parameters$/)?.body ?? []),
  query: paramTableOf(subsection(section, /^Query parameters$/)?.body ?? []),
  body: (() => {
    const body = subsection(section, /^Body parameters$/);
    const table = body && paramTableOf(body.body);
    if (body && !table) reader.warnings.push(`${where}: body parameters without a table`);
    return table;
  })(),
});

export const docsToOpenApi = (dir: string): DocsSpec => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(dir, "_manifest.json"), "utf8"),
  ) as Manifest;
  const reader = new Reader();
  const pages = manifest.pages.map((page) =>
    sectionsOf(page, fs.readFileSync(path.join(dir, "api", `${page}.md`), "utf8")),
  );

  const isOperation = (s: Section) => s.body.some((l) => ENDPOINT_LINE.test(l));
  for (const sections of pages) {
    for (const section of walk(sections)) {
      if (isOperation(section) || /^(Response|Example|Errors)/.test(section.title)) continue;
      if (fieldTableOf(section.body)) reader.register(section);
    }
  }

  const paths: Record<string, Schema> = {};
  const pagination: Keyset[] = [];
  for (const sections of pages) {
    for (const section of walk(sections)) {
      const line = section.body.map((l) => ENDPOINT_LINE.exec(l)?.[1]).find(Boolean);
      if (!line) continue;
      const endpoints = [...line.matchAll(ENDPOINT)].map((m) => ({
        method: m[1]!.toLowerCase(),
        raw: m[2]!,
        path: openApiPath(m[2]!),
      }));
      const auth = section.body
        .map((l) => /^\* \*\*Authentication\*\*: (.+)$/.exec(l)?.[1])
        .find(Boolean);
      const summary = paragraphs(section.body)[0];
      const baseId = operationIdOf(section.title);
      for (const [index, endpoint] of endpoints.entries()) {
        const where = `${section.page}.md "${section.title}" ${endpoint.method.toUpperCase()} ${endpoint.path}`;
        const tables = paramsOf(reader, section, where);
        const names = pathParamsOf(endpoint.path);
        const pathRows = new Map(
          (tables.path?.rows ?? []).map((r) => [namesIn(r[0] ?? "")[0], r] as const),
        );
        const parameters: Schema[] = [
          ...names.map((name) => {
            const row = pathRows.get(name);
            if (!row) reader.warnings.push(`${where}: path parameter \`${name}\` has no row`);
            return {
              name,
              in: "path",
              required: true,
              schema: { type: "string" },
              ...(row ? { description: clean(row.at(-1)!) } : {}),
            };
          }),
          ...(tables.query?.rows ?? []).map((row) => {
            const name = namesIn(row[0] ?? "")[0]!;
            return {
              name,
              in: "query",
              required: /^yes$/i.test(row[2] ?? ""),
              schema: reader.typeSchema(
                section.page,
                row[1] ?? "",
                row.at(-1) ?? "",
                `${where} ${name}`,
              ),
              description: clean(row.at(-1) ?? ""),
            };
          }),
        ];
        const { status, content, keyset } = responseOf(reader, section, endpoint.raw, where);
        const operationId = index === 0 ? baseId : `${baseId}Variant${index}`;
        const operation: Schema = {
          operationId,
          tags: [section.page],
          summary: section.title,
          description: [summary && clean(summary), auth && `Authentication: ${auth}.`]
            .filter(Boolean)
            .join("\n\n"),
          externalDocs: { url: `https://docs.radar.com/api/${section.page}.md#${section.slug}` },
          parameters,
          responses: {
            [status]: content ? { description: "Success", content } : { description: "Success" },
          },
        };
        if (tables.body) {
          operation.requestBody = {
            required: true,
            content: {
              "application/json": {
                schema: reader.fieldsSchema(section.page, tables.body.rows, "input", where),
              },
            },
          };
        }
        (paths[endpoint.path] ??= {})[endpoint.method] = operation;
        if (keyset && endpoint.method === "get") {
          const limit = (tables.query?.rows ?? []).some((r) => namesIn(r[0] ?? "")[0] === "limit");
          pagination.push({
            method: "GET",
            path: endpoint.path,
            ...keyset,
            ...(limit ? { pageSize: "limit" } : {}),
          });
        }
      }
    }
  }

  return {
    spec: {
      openapi: "3.0.3",
      info: { title: "Radar API", version: "v1" },
      servers: [{ url: "https://api.radar.io" }],
      paths,
      components: { schemas: reader.components },
    },
    pagination,
    warnings: reader.warnings,
  };
};
