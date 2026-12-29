/**
 * docs-to-openapi -- the Mastodon API reference pages → one OpenAPI document.
 *
 * The spec mirror saves the Markdown source of docs.joinmastodon.org (see
 * stacks/distilled-submodules/spec-repos/mastodon/fetch-specs.ts). Each page
 * is read like this:
 *
 *   method page  `methods/<group>.md`: one `## <title> {#<anchor>}` section
 *                per method, with a ```http block holding the request line
 *                (`POST /api/v1/statuses HTTP/1.1`), a `**Returns:**` line,
 *                then `##### Path parameters` / `Query parameters` /
 *                `Form data parameters` / `Headers` definition lists
 *                (`name` on one line, `: {{<required>}} String. <text>` on
 *                the next) and `##### 200: OK` response headings. The group
 *                (`statuses`, `admin/accounts`) is the operation's tag.
 *   entity page  `entities/<Name>.md`: `## Attributes`, then one
 *                `### \`name\`` heading per attribute with `**Type:**` and,
 *                for an enum, one `` `value` = meaning `` line per value.
 *                Nested attributes spell their path in the heading
 *                (`configuration[urls][streaming]`, `history[][day]`,
 *                `poll.options[].title`). More entities follow as
 *                `## <Name> entity attributes {#<anchor>}` sections; method
 *                pages define a few the same way
 *                (`## \`GroupedNotificationsResults\` entity`).
 *
 * An attribute whose version history says it was added after Mastodon 4.0
 * is optional: servers run different versions, and an older one does not
 * send it.
 *
 * Type text reads: `String`, `Integer`, `Number`, `Float`, `Boolean`,
 * `Hash`, a link to an entity, `Array of <type>`, alternatives joined by
 * `or`, with `{{<nullable>}}` and `{{<optional>}}` marks, and a parenthetical
 * that names enum values (`String (Enumerable, oneOf \`public\`, ...)`).
 *
 * A section or attribute whose heading carries `{{%removed%}}` is skipped; one marked
 * `{{%deprecated%}}`, or whose version history says it was deprecated, is
 * deprecated. A method that answers with a stream of events (the streaming
 * API) is skipped: it is not request/response REST.
 *
 * Request bodies: a parameter whose text says it is sent as multipart form
 * data is a file, and its method takes multipart/form-data with each
 * parameter a form field under its bracketed name (`source[privacy]`), the
 * way Rails reads it. Every other body is JSON, with bracketed names nested
 * (`poll[options][]` → `{ poll: { options: [...] } }`).
 */

import * as fs from "node:fs";
import * as path from "node:path";

const DOCS_ORIGIN = "https://docs.joinmastodon.org";

type Schema = Record<string, any>;

interface Manifest {
  readonly source: string;
  readonly methods: readonly string[];
  readonly entities: readonly string[];
}

export interface DocsSpec {
  readonly spec: Schema;
  /** The method groups, as tags (`statuses`, `admin/accounts`). */
  readonly groups: readonly string[];
  readonly warnings: readonly string[];
}

// ---------------------------------------------------------------------------
// Pages and sections
// ---------------------------------------------------------------------------

interface Page {
  /** `entities/account`, `methods/admin/accounts` (lower case, no `.md`). */
  readonly key: string;
  /** `entities/Account.md`. */
  readonly file: string;
  readonly title: string;
  readonly sections: readonly Section[];
}

interface Section {
  /** The heading text without its marks and anchor. */
  readonly heading: string;
  readonly anchor: string | undefined;
  readonly removed: boolean;
  readonly deprecated: boolean;
  readonly lines: readonly string[];
}

const pageKey = (file: string): string => file.replace(/\.md$/, "").toLowerCase();

const readPage = (dir: string, file: string): Page => {
  const text = fs.readFileSync(path.join(dir, file), "utf8");
  const lines = text.split("\n");
  let start = 0;
  let title = path.basename(file, ".md");
  if (lines[0] === "---") {
    const end = lines.indexOf("---", 1);
    for (const line of lines.slice(1, end)) {
      const m = /^title:\s*(.+)$/.exec(line);
      if (m) title = m[1]!.trim().replace(/^["']|["']$/g, "");
    }
    start = end + 1;
  }
  const sections: Section[] = [];
  let current: { heading: string; lines: string[] } | undefined;
  let fence = false;
  for (const line of lines.slice(start)) {
    if (line.startsWith("```")) fence = !fence;
    // A method page groups some methods under an H2 (`## Server-side (v2)
    // methods`), one `### <title> {#<anchor>}` each.
    const h3Method = file.startsWith("methods/") && /^### .*\{#[^}]+\}\s*$/.test(line);
    if (!fence && (line.startsWith("## ") || h3Method)) {
      if (current) sections.push(toSection(current));
      current = { heading: line.replace(/^#+ /, ""), lines: [] };
      continue;
    }
    current?.lines.push(line);
  }
  if (current) sections.push(toSection(current));
  return { key: pageKey(file), file, title, sections };
};

const toSection = (s: { heading: string; lines: string[] }): Section => {
  // `{#anchor}`; one page drops the `#` (`{generate}`).
  const anchor = /\s\{#?([A-Za-z0-9_-]+)\}\s*$/.exec(s.heading)?.[1];
  const heading = s.heading
    .replace(/\s\{#?[A-Za-z0-9_-]+\}\s*$/, "")
    .replace(/\{\{[%<][^}]*[%>]\}\}/g, "")
    .trim();
  const versionDeprecated = s.lines.some((l) =>
    /^\S+ - deprecated(\.|,| in favou?r|\\?\s*$)/i.test(l.trim()),
  );
  return {
    heading,
    anchor,
    removed: /\{\{%\s*removed\s*%\}\}/.test(s.heading),
    deprecated: /\{\{%\s*deprecated\s*%\}\}/.test(s.heading) || versionDeprecated,
    lines: s.lines,
  };
};

// ---------------------------------------------------------------------------
// Text helpers
// ---------------------------------------------------------------------------

/** Hugo `relref` links and site-relative links → absolute docs links. */
const absoluteLinks = (text: string): string =>
  text
    .replace(/\]\(\{\{<\s*relref\s+"([^"]+)"\s*>\}\}\)/g, (_, ref: string) => {
      const [page, anchor] = ref.split("#");
      return `](${DOCS_ORIGIN}/${page!.replace(/^\//, "")}/${anchor ? `#${anchor}` : ""})`;
    })
    .replace(/\]\((\/[^)]*)\)/g, (_, href: string) => `](${DOCS_ORIGIN}${href})`);

/** Drop Hugo shortcodes (`{{<required>}}`, `{{%optional%}}`, `{{< hint >}}`). */
const stripShortcodes = (text: string): string => text.replace(/\{\{[%<][^}]*[%>]\}\}/g, "").trim();

/** Markdown line breaks (a trailing `\`) and surrounding space. */
const cleanLine = (line: string): string => line.replace(/\\+\s*$/, "").trim();

/** `a[b][c]`, `a[][b]`, `a.b[].c`, `params[poll][options[]]` → path tokens, `[]` for items. */
const pathTokens = (name: string): string[] =>
  [...name.matchAll(/(\[\])|([A-Za-z0-9_@:-]+)/g)].map((m) => (m[1] ? "[]" : m[2]!));

/** `Translation::Poll`, `V1::Filter` → `TranslationPoll`, `V1Filter`. */
const schemaName = (text: string): string =>
  text
    .split(/::|[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");

// ---------------------------------------------------------------------------
// Entities
// ---------------------------------------------------------------------------

interface EntityDef {
  readonly name: string;
  readonly page: Page;
  readonly section: Section;
}

/**
 * Whether a section defines an entity: the page's `## Attributes`, or a
 * `## <Name> entity attributes` / `## <Name> attributes` /
 * `## \`<Name>\` entity` section.
 */
const entitySectionName = (page: Page, section: Section): string | undefined => {
  if (section.removed) return undefined;
  if (/^attributes$/i.test(section.heading)) return page.title;
  const m = /^`?([A-Za-z0-9_:]+)`?\s+(entity\s+attributes|attributes|entity)$/i.exec(
    section.heading.replace(/\s+/g, " "),
  );
  return m ? m[1] : undefined;
};

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Ctx {
  /** `entities/status#tag` / `entities/status` → schema name. */
  readonly links: Map<string, string>;
  /** Schema names, for links that do not resolve by target. */
  readonly names: Set<string>;
  readonly warnings: string[];
}

const ref = (name: string): Schema => ({ $ref: `#/components/schemas/${name}` });

/** Resolve a Markdown link to an entity schema. */
const resolveLink = (ctx: Ctx, page: Page, label: string, target: string): string | undefined => {
  const relref = /relref\s+"([^"]+)"/.exec(target)?.[1];
  let key: string | undefined;
  if (relref) {
    const [p, anchor] = relref.replace(/^\//, "").split("#");
    key = `${p!.toLowerCase()}${anchor ? `#${anchor.toLowerCase()}` : ""}`;
  } else if (target.startsWith("#")) {
    key = `${page.key}${target.toLowerCase()}`;
  }
  if (key !== undefined) {
    const hit = ctx.links.get(key) ?? ctx.links.get(key.split("#")[0]!);
    if (hit && (ctx.links.has(key) || !key.includes("#"))) return hit;
  }
  const byLabel = schemaName(label);
  if (ctx.names.has(byLabel)) return byLabel;
  return undefined;
};

const SCALARS: Record<string, Schema> = {
  string: { type: "string" },
  strings: { type: "string" },
  integer: { type: "integer" },
  number: { type: "number" },
  float: { type: "number" },
  boolean: { type: "boolean" },
  hash: { type: "object", additionalProperties: true },
  object: { type: "object", additionalProperties: true },
  json: { type: "object", additionalProperties: true },
};

interface TypeResult {
  readonly schema: Schema | undefined;
  readonly nullable: boolean;
  readonly optional: boolean;
}

/**
 * Read a type phrase (`{{<nullable>}} Array of [Status](...) or null`,
 * `String (Enumerable, oneOf \`a\`, \`b\`)`). `enumLines` are the
 * `` `value` = meaning `` lines that follow an entity's type line.
 */
const readType = (
  ctx: Ctx,
  page: Page,
  raw: string,
  where: string,
  enumLines: readonly string[] = [],
): TypeResult => {
  let text = raw;
  const nullable = /\{\{<\s*nullable\s*>\}\}/.test(text) || /\bor null\b|,\s*or null/i.test(text);
  const optional = /\{\{[<%]\s*optional\s*[>%]\}\}/.test(text);
  text = stripShortcodes(text);

  const one = (phrase: string): Schema | undefined => {
    const p = phrase.trim();
    const array = /^(?:Array|List) of\s+(.*)$/i.exec(p);
    if (array) {
      const items = one(array[1]!);
      return { type: "array", items: items ?? {} };
    }
    const link = /^\[([^\]]+)\]\(([^)]*)\)/.exec(p);
    if (link) {
      const label = link[1]!;
      const target = link[2]!;
      const name = resolveLink(ctx, page, label, target);
      if (name) return ref(name);
      if (/^(Date|Datetime)$/i.test(label)) return { type: "string" };
      ctx.warnings.push(`${where}: unknown entity link ${label} (${target})`);
      return {};
    }
    const bareLink = /^\[([A-Za-z0-9_:]+)\]/.exec(p);
    if (bareLink) {
      const name = schemaName(bareLink[1]!);
      if (ctx.names.has(name)) return ref(name);
    }
    const word = /^([A-Za-z]+)/.exec(p)?.[1]?.toLowerCase();
    if (word === "null") return undefined;
    const scalar = word ? SCALARS[word] : undefined;
    if (!scalar) return undefined;
    const schema: Schema = { ...scalar };
    if (schema.type === "string") {
      const paren = /^String\s*\((.*)\)/i.exec(p)?.[1] ?? "";
      if (/enumerable/i.test(paren)) {
        const fromParen = [...paren.matchAll(/`([^`]+)`/g)].map((m) => m[1]!);
        const fromLines = enumLines
          .map((l) => /^`([^`]+)`\s*=/.exec(l.trim())?.[1])
          .filter((v): v is string => v !== undefined);
        const values = fromParen.length > 0 ? fromParen : fromLines;
        if (values.length > 0) schema.enum = [...new Set(values)];
      }
    }
    return schema;
  };

  // The type is the phrase before the first sentence break (`String. The
  // ...`, `[Account], or null if ...`), read outside any parentheses.
  const held: string[] = [];
  const masked = text.replace(/\((?:[^()]|\([^()]*\))*\)/g, (m) => {
    held.push(m);
    return `%%${held.length - 1}%%`;
  });
  const restore = (s: string) => s.replace(/%%(\d+)%%/g, (_, i: string) => held[+i]!);
  const phrase = masked.split(/\.(?:\s|$)|,\s+(?!or\b)(?=[a-z])|\s+(?:if|when|but)\s/)[0]!.trim();
  const alternatives = phrase
    .split(/,?\s+or\s+|,\s+(?=\[)/i)
    .map((alt) => one(restore(alt)))
    .filter((s): s is Schema => s !== undefined);
  const unique = alternatives.filter(
    (s, i) => alternatives.findIndex((t) => JSON.stringify(t) === JSON.stringify(s)) === i,
  );
  if (unique.length === 0) {
    // `{{<nullable>}} Null`: a value the page does not describe further.
    const onlyNull = /^null$/i.test(phrase.trim());
    return { schema: onlyNull ? {} : undefined, nullable: nullable || onlyNull, optional };
  }
  if (unique.length === 1) return { schema: unique[0], nullable, optional };
  return { schema: { oneOf: unique }, nullable, optional };
};

// ---------------------------------------------------------------------------
// Entity attributes
// ---------------------------------------------------------------------------

interface Attribute {
  readonly name: string;
  readonly optional: boolean;
  /** `### \`account\` {{%nullable%}}`: the mark is on the heading. */
  readonly nullable: boolean;
  /** The version its history says it was added in (`4.5.0`), if it says. */
  readonly added: string | undefined;
  readonly description: string;
  readonly typeText: string;
  readonly enumLines: readonly string[];
}

const readAttributes = (section: Section): Attribute[] => {
  const out: Attribute[] = [];
  const lines = section.lines;
  for (let i = 0; i < lines.length; i++) {
    const h = /^#{3,6}\s+`([^`]+)`(.*)$/.exec(lines[i]!);
    if (!h) continue;
    let description = "";
    let typeText: string | undefined;
    let added: string | undefined;
    const enumLines: string[] = [];
    let j = i + 1;
    let inType = false;
    for (; j < lines.length && !/^#{2,6}\s/.test(lines[j]!); j++) {
      const line = lines[j]!.trim();
      const d = /^\*\*Description:\*\*\s*(.*)$/.exec(line);
      const t = /^\*\*Type:\*\*\s*(.*)$/.exec(line);
      if (d) {
        description = cleanLine(d[1]!);
        inType = false;
      } else if (t) {
        typeText = cleanLine(t[1]!);
        inType = true;
      } else if (line.startsWith("**")) {
        inType = false;
      } else if (inType && line.startsWith("`")) {
        enumLines.push(cleanLine(line));
      } else {
        added ??= /^(\d+\.\d+\.\d+)\S*(?:\s*\([^)]*\))?\s*-\s*added\b/.exec(line)?.[1];
      }
    }
    // `### \`text_url\` {{%removed%}}`: no longer sent.
    if (typeText !== undefined && !/\{\{%\s*removed\s*%\}\}/.test(h[2]!)) {
      out.push({
        name: h[1]!.trim(),
        optional: /optional/i.test(h[2]!) || /\{\{[<%]\s*optional/.test(typeText),
        nullable: /\{\{[<%]\s*nullable\s*[>%]\}\}/.test(h[2]!),
        added,
        description,
        typeText,
        enumLines,
      });
    }
    i = j - 1;
  }
  return out;
};

/**
 * `schema` over what an earlier heading already put at the same place: a
 * child heading may come before its parent (`configuration[vapid][...]`
 * with no `configuration[vapid]`), and its members stay.
 */
const merge = (existing: Schema | undefined, schema: Schema): Schema => {
  if (existing?.properties && (schema.type === "object" || schema.type === undefined)) {
    const { additionalProperties: _, ...rest } = schema;
    return {
      ...rest,
      type: "object",
      properties: existing.properties,
      ...(existing.required ? { required: existing.required } : {}),
    };
  }
  if (existing?.items?.properties && schema.type === "array") {
    return { ...schema, items: existing.items };
  }
  return { ...schema };
};

/** The object `node` names its members in, turning a loose `Hash` into one with members. */
const membersOf = (node: Schema): Schema => {
  let target = node;
  if (target.type === "array") target = target.items ??= { type: "object" };
  if (!target.properties) {
    target.type = "object";
    target.properties = {};
    delete target.additionalProperties;
  }
  return target;
};

/**
 * Put `schema` at `tokens` inside `root` (an object schema), creating the
 * objects and arrays on the way. `required` applies to the last named
 * member (`media_ids` for `media_ids[]`), inside its parent only: a parent
 * (`poll` for `poll[options][]`) stays optional.
 */
const place = (
  root: Schema,
  tokens: readonly string[],
  schema: Schema,
  required: boolean,
  description: string | undefined,
): void => {
  const lastNamed = tokens.findLastIndex((t) => t !== "[]");
  let node = root;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    const last = i === tokens.length - 1;
    if (token === "[]") {
      node.type = "array";
      delete node.properties;
      delete node.additionalProperties;
      if (last) {
        node.items = merge(node.items, schema);
        return;
      }
      node = node.items ??= { type: "object", properties: {} };
      continue;
    }
    const parent = membersOf(node);
    if (last) {
      parent.properties[token] = merge(parent.properties[token], schema);
    } else {
      parent.properties[token] ??= { type: "object", properties: {} };
    }
    if (i === lastNamed) {
      if (description) parent.properties[token].description = description;
      if (required && !(parent.required ??= []).includes(token)) parent.required.push(token);
    }
    node = parent.properties[token];
  }
};

/** For a name that ends in `[]` (`media_ids[]`), the type of one item. */
const itemOf = (name: string, schema: Schema): Schema =>
  name.endsWith("[]") && schema.type === "array" ? (schema.items ?? {}) : schema;

/** `schema`, also allowing `null`. */
const asNullable = (schema: Schema, nullable: boolean): Schema =>
  nullable
    ? schema.$ref
      ? { allOf: [schema], nullable: true }
      : { ...schema, nullable: true }
    : schema;

/**
 * Servers run different Mastodon versions, and one older than an attribute
 * does not send it. An attribute added after this version (`quote`, 4.5.0)
 * is optional; one added in it or before (`id`, 0.1.0) is required, unless
 * its page marks it optional.
 */
const BASELINE = "4.0.0";

const newerThan = (a: string, b: string): boolean => {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  return false;
};

const buildEntity = (ctx: Ctx, def: EntityDef): Schema => {
  const root: Schema = { type: "object", properties: {} };
  for (const attr of readAttributes(def.section)) {
    const tokens = pathTokens(attr.name);
    if (tokens.length === 0) continue;
    const where = `${def.page.file} ${def.name}.${attr.name}`;
    const t = readType(ctx, def.page, attr.typeText, where, attr.enumLines);
    if (!t.schema) ctx.warnings.push(`${where}: unread type "${attr.typeText}"`);
    const schema = asNullable(itemOf(attr.name, t.schema ?? {}), t.nullable || attr.nullable);
    const required = !(
      attr.optional ||
      t.optional ||
      (attr.added && newerThan(attr.added, BASELINE))
    );
    place(root, tokens, schema, required, absoluteLinks(attr.description));
  }
  return root;
};

// ---------------------------------------------------------------------------
// Methods
// ---------------------------------------------------------------------------

interface Param {
  readonly name: string;
  readonly text: string;
}

/** A `name` line followed by `: text` lines (a Markdown definition list). */
const readDefinitions = (lines: readonly string[]): Param[] => {
  const out: Param[] = [];
  for (let i = 0; i < lines.length - 1; i++) {
    const name = lines[i]!.trim();
    if (!name || name.startsWith(":") || name.startsWith("{{") || name.startsWith("#")) continue;
    if (!lines[i + 1]!.startsWith(": ")) continue;
    const body = [lines[i + 1]!.slice(2)];
    let j = i + 2;
    for (; j < lines.length && lines[j]!.trim() !== "" && !lines[j + 1]?.startsWith(": "); j++) {
      body.push(lines[j]!);
    }
    out.push({ name, text: body.map(cleanLine).join("\n") });
    i = j - 1;
  }
  return out;
};

interface Subsections {
  readonly path: Param[];
  readonly query: Param[];
  readonly body: Param[];
  readonly headers: Param[];
  readonly statuses: string[];
}

const readSubsections = (lines: readonly string[], where: string, ctx: Ctx): Subsections => {
  const out: Subsections = { path: [], query: [], body: [], headers: [], statuses: [] };
  let bucket: Param[] | undefined;
  let chunk: string[] = [];
  let fence = false;
  const flush = () => {
    if (bucket) bucket.push(...readDefinitions(chunk));
    chunk = [];
  };
  for (const line of lines) {
    if (line.startsWith("```")) fence = !fence;
    if (fence) continue;
    const h = /^#####\s+(.*)$/.exec(line);
    if (h || /^####\s/.test(line)) {
      flush();
      bucket = undefined;
      if (!h) continue;
      const title = h[1]!.trim();
      const status = /^(?:.*–\s*)?(\d{3})\b/.exec(title)?.[1];
      if (status) out.statuses.push(status);
      else if (/^path parameters$/i.test(title)) bucket = out.path;
      else if (/^query parameters$/i.test(title)) bucket = out.query;
      else if (/^(form data|body|json body) parameters$|^parameters$/i.test(title))
        bucket = out.body;
      else if (/^headers$/i.test(title)) bucket = out.headers;
      else if (!title.startsWith("`")) ctx.warnings.push(`${where}: unread subsection "${title}"`);
      continue;
    }
    if (bucket) chunk.push(line);
  }
  flush();
  return out;
};

const STOP_WORDS = new Set(["a", "an", "the", "your", "this"]);

/** `Get account's statuses` → `getAccountStatuses`; `View accounts (v2)` → `viewAccountsV2`. */
const operationIdOf = (title: string): string => {
  const words = title
    .replace(/['’]s\b/g, "")
    .replace(/['’]/g, "")
    .split(/[^A-Za-z0-9]+/)
    .filter((w) => w && !STOP_WORDS.has(w.toLowerCase()));
  return words
    .map((w, i) =>
      i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
    )
    .join("");
};

/** A parameter's schema, requiredness and whether it is a file. */
const readParam = (
  ctx: Ctx,
  page: Page,
  p: Param,
  where: string,
): { schema: Schema; required: boolean; file: boolean; description: string } => {
  const text = p.text;
  const required = /\{\{<\s*required\s*>\}\}/.test(text);
  const file = /multipart/i.test(text);
  // The text after the type phrase (`String. The text content ...`).
  const description = absoluteLinks(
    stripShortcodes(text)
      .replace(/^\*\*Internal parameter\.\*\*\s*/, "")
      .replace(
        /^(?:String|Integer|Number|Float|Boolean|Hash|Object|Array|\[)[^.\n]*\.(?:\s+|$)/,
        "",
      ),
  );
  if (file) {
    return { schema: { type: "string", format: "binary" }, required, file, description };
  }
  if (/\*\*Internal parameter/.test(text)) {
    return { schema: { type: "string" }, required, file, description };
  }
  const enumLines = text.split("\n").slice(1);
  const t = readType(ctx, page, text, `${where} ${p.name}`, enumLines);
  let schema = t.schema;
  if (!schema) {
    ctx.warnings.push(`${where} ${p.name}: unread type "${text.split("\n")[0]}"`);
    schema = { type: "string" };
  }
  if (p.name.endsWith("[]") && schema.type !== "array") schema = { type: "array", items: schema };
  return { schema, required, file, description };
};

interface MethodOut {
  readonly path: string;
  readonly method: string;
  readonly operation: Schema;
}

const readMethod = (
  ctx: Ctx,
  page: Page,
  group: string,
  section: Section,
  ids: Map<string, string>,
): MethodOut | undefined => {
  const where = `${page.file} #${section.anchor ?? section.heading}`;
  const lines = section.lines;
  const httpAt = lines.findIndex((l) => l.trim() === "```http");
  if (httpAt < 0) return undefined;
  const request = /^(GET|POST|PUT|PATCH|DELETE)\s+(\S+)/.exec(lines[httpAt + 1]?.trim() ?? "");
  if (!request) return undefined;
  if (section.removed) return undefined;
  const method = request[1]!.toLowerCase();
  const [rawPath] = request[2]!.split("?");
  const urlPath = rawPath!.replace(/:([A-Za-z_]+)/g, "{$1}");

  const returnsLine = lines.find((l) => l.startsWith("**Returns:**"));
  const returns = returnsLine ? cleanLine(returnsLine.replace("**Returns:**", "")) : "";
  // The streaming API answers with events, not one response.
  if (/^Stream of\b|^`/.test(returns)) return undefined;
  const oauth = lines.find((l) => l.startsWith("**OAuth:**"));

  // The prose between the request line and the `**Returns:**` line.
  const httpEnd = lines.findIndex((l, i) => i > httpAt && l.trim() === "```");
  const returnsAt = lines.findIndex((l) => l.startsWith("**Returns:**"));
  const prose = lines
    .slice(httpEnd + 1, returnsAt < 0 ? undefined : returnsAt)
    .join("\n")
    .trim();

  const subs = readSubsections(lines, where, ctx);
  const parameters: Schema[] = [];
  const labels = new Set([...urlPath.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]!));
  for (const p of subs.path) {
    const name = p.name.replace(/^:/, "");
    if (!labels.has(name)) {
      ctx.warnings.push(`${where}: path parameter ${name} is not in ${urlPath}`);
      continue;
    }
    labels.delete(name);
    const r = readParam(ctx, page, p, where);
    parameters.push({
      name,
      in: "path",
      required: true,
      schema: r.schema,
      description: r.description,
    });
  }
  for (const name of labels) {
    parameters.push({ name, in: "path", required: true, schema: { type: "string" } });
  }
  for (const p of subs.query) {
    const r = readParam(ctx, page, p, where);
    parameters.push({
      name: p.name,
      in: "query",
      ...(r.required ? { required: true } : {}),
      schema: r.schema,
      description: r.description,
    });
  }
  for (const p of subs.headers) {
    // The protocol sends `Authorization` from the credentials.
    if (/^authorization$/i.test(p.name)) continue;
    const r = readParam(
      ctx,
      page,
      { ...p, text: p.text.replace(/^(\{\{<[^}]*>\}\}\s*)*/, "$&String. ") },
      where,
    );
    parameters.push({
      name: p.name,
      in: "header",
      ...(r.required ? { required: true } : {}),
      schema: r.schema,
      description: r.description,
    });
  }

  // GET and DELETE send their parameters in the query string when the page
  // files them as form data (`DELETE /api/v1/lists/:id/accounts`).
  let requestBody: Schema | undefined;
  if (subs.body.length > 0) {
    const read = subs.body.map((p) => ({ p, r: readParam(ctx, page, p, where) }));
    const multipart = read.some(({ r }) => r.file);
    const body: Schema = { type: "object", properties: {} };
    for (const { p, r } of read) {
      const schema = { ...r.schema, ...(r.description ? { description: r.description } : {}) };
      if (multipart) {
        body.properties[p.name] = schema;
        if (r.required) (body.required ??= []).push(p.name);
      } else {
        place(body, pathTokens(p.name), itemOf(p.name, r.schema), r.required, r.description);
      }
    }
    if (method === "get") {
      for (const { p, r } of read) {
        parameters.push({
          name: p.name,
          in: "query",
          schema: r.schema,
          description: r.description,
        });
      }
    } else {
      requestBody = {
        content: { [multipart ? "multipart/form-data" : "application/json"]: { schema: body } },
      };
    }
  }

  // Response.
  const success = subs.statuses.find((s) => s.startsWith("2")) ?? "200";
  const result = /^empty\b/i.test(returns)
    ? { schema: undefined }
    : readType(ctx, page, returns, `${where} returns`);
  let responseSchema = result.schema;
  if (!responseSchema && !/^empty\b/i.test(returns)) {
    // Prose (`Hash with a single key of \`count\``, `OEmbed metadata`): any JSON.
    responseSchema = /^(String|HTML)\b/.test(returns) ? { type: "string" } : {};
  }
  const responses: Schema = {
    [success]: {
      description: absoluteLinks(returns) || "OK",
      ...(responseSchema ? { content: { "application/json": { schema: responseSchema } } } : {}),
    },
  };

  // The admin API's pages (`methods/admin/*`) name their methods like the
  // rest (`Delete an account`); `admin` keeps them apart.
  const title = operationIdOf(section.heading);
  let id = group.startsWith("admin/")
    ? `admin${title.charAt(0).toUpperCase()}${title.slice(1)}`
    : title;
  const taken = ids.get(id);
  if (taken !== undefined) {
    // A deprecated method yields its name; another version of the same
    // method (`/api/v2/notifications/unread_count`) takes its version.
    const version = /^\/api\/(v\d+)/.exec(urlPath)?.[1];
    const suffix = section.deprecated
      ? "Deprecated"
      : version && version !== "v1"
        ? version.toUpperCase()
        : schemaName(group);
    if (!section.deprecated) {
      ctx.warnings.push(`${where}: operation name ${id} is also ${taken}; named ${id}${suffix}`);
    }
    id = `${id}${suffix}`;
  }
  ids.set(id, where);

  const docsUrl = `${DOCS_ORIGIN}/methods/${group}/${section.anchor ? `#${section.anchor}` : ""}`;
  const description = [
    `${section.heading}.`,
    absoluteLinks(prose),
    oauth ? `OAuth: ${absoluteLinks(cleanLine(oauth.replace("**OAuth:**", "")))}` : "",
    `Docs: ${docsUrl}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return {
    path: urlPath,
    method,
    operation: {
      operationId: id,
      description,
      tags: [group],
      ...(section.deprecated ? { deprecated: true } : {}),
      ...(parameters.length > 0 ? { parameters } : {}),
      ...(requestBody ? { requestBody } : {}),
      responses,
    },
  };
};

// ---------------------------------------------------------------------------
// Document
// ---------------------------------------------------------------------------

export const docsToOpenApi = (dir: string): DocsSpec => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(dir, "_manifest.json"), "utf8"),
  ) as Manifest;
  const warnings: string[] = [];
  const entityPages = manifest.entities.map((f) => readPage(dir, f));
  const methodPages = manifest.methods.map((f) => readPage(dir, f));

  // 1. Name every entity. A sub-entity name two pages share (`Field` on
  //    Account and Profile) takes its page's name as a prefix; a method page
  //    that repeats an entity an entity page (or an earlier method page)
  //    already defines reuses it.
  const defs: EntityDef[] = [];
  const links = new Map<string, string>();
  const ctx: Ctx = { links, names: new Set(), warnings };
  const candidates: Array<{ page: Page; section: Section; raw: string; main: boolean }> = [];
  for (const page of [...entityPages, ...methodPages]) {
    for (const section of page.sections) {
      const raw = entitySectionName(page, section);
      if (raw === undefined) continue;
      candidates.push({ page, section, raw, main: /^attributes$/i.test(section.heading) });
    }
  }
  const count = new Map<string, number>();
  for (const c of candidates) {
    if (c.page.key.startsWith("entities/")) {
      count.set(schemaName(c.raw), (count.get(schemaName(c.raw)) ?? 0) + 1);
    }
  }
  for (const c of candidates) {
    let name = schemaName(c.raw);
    // A section with no anchor (`## Data attributes`) is only named for its page.
    if (!c.main && ((count.get(name) ?? 0) > 1 || c.section.anchor === undefined)) {
      name = schemaName(`${c.page.title} ${c.raw}`);
    }
    const key = c.main ? c.page.key : `${c.page.key}#${(c.section.anchor ?? "").toLowerCase()}`;
    if (ctx.names.has(name)) {
      links.set(key, name);
      continue;
    }
    ctx.names.add(name);
    links.set(key, name);
    defs.push({ name, page: c.page, section: c.section });
  }

  // 2. Build the entity schemas.
  const schemas: Record<string, Schema> = {};
  for (const def of defs) schemas[def.name] = buildEntity(ctx, def);

  // 3. A sub-entity that extends its page's entity lists only what it adds:
  //    `CredentialAccount` / `MutedAccount` on the Account page, `Admin::Tag`
  //    on the Tag page (its name ends in the entity's), and `Trends::Link`
  //    ("identical to a `Link` type `PreviewCard`, with added usage history").
  //    It gets the entity's attributes too.
  for (const def of defs) {
    if (!def.page.key.startsWith("entities/") || /^attributes$/i.test(def.section.heading))
      continue;
    const base = schemaName(def.page.title);
    if (def.name === base || !schemas[base]) continue;
    const intro = def.section.lines.slice(
      0,
      def.section.lines.findIndex((l) => /^#{3,6}\s/.test(l)),
    );
    const says = new RegExp(`\\b(identical to|all)\\b[^\\n]*\\b${base}\\b`, "i");
    if (!def.name.endsWith(base) && !intro.some((l) => says.test(l))) continue;
    const own = schemas[def.name]!;
    schemas[def.name] = {
      type: "object",
      properties: { ...schemas[base]!.properties, ...own.properties },
      required: [...new Set([...(schemas[base]!.required ?? []), ...(own.required ?? [])])],
    };
  }

  // 4. Every method.
  const paths: Record<string, Record<string, Schema>> = {};
  const groups: string[] = [];
  const ids = new Map<string, string>();
  for (const page of methodPages) {
    const group = page.key.replace(/^methods\//, "");
    // A deprecated method that shares its title with the current one
    // (`pin`, `endorse`) yields the name.
    const sections = [
      ...page.sections.filter((s) => !s.deprecated),
      ...page.sections.filter((s) => s.deprecated),
    ];
    let any = false;
    for (const section of sections) {
      const m = readMethod(ctx, page, group, section, ids);
      if (!m) continue;
      const item = (paths[m.path] ??= {});
      if (item[m.method]) {
        // The same request documented twice: keep the one that is not deprecated.
        if (m.operation.deprecated) continue;
        if (!item[m.method]!.deprecated) {
          warnings.push(`${page.file}: ${m.method.toUpperCase()} ${m.path} is documented twice`);
          continue;
        }
      }
      item[m.method] = m.operation;
      any = true;
    }
    if (any) groups.push(group);
  }

  return {
    spec: {
      openapi: "3.0.3",
      info: {
        title: "Mastodon API",
        version: "1.0.0",
        description: `Generated from the Mastodon API reference (${manifest.source}).`,
      },
      paths,
      components: { schemas },
    },
    groups,
    warnings,
  };
};
