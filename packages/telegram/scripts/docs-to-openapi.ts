/**
 * docs-to-openapi -- the Telegram Bot API reference pages → one OpenAPI
 * document.
 *
 * The spec mirror saves the Markdown twin of every reference page (see
 * stacks/distilled-submodules/spec-repos/telegram/fetch-specs.ts). Each page
 * is read like this:
 *
 *   method page  `# sendMessage`, a description, then a
 *                `|Parameter|Type|Required|Description|` table (no table:
 *                no parameters). Every method is `POST /<method>`; a method
 *                with a parameter that can hold a file (see `InputFile`
 *                below) takes multipart/form-data, every other one JSON. The result type is only in the
 *                description's prose ("Returns an Array of [Update] objects",
 *                "On success, the sent [Message] is returned; otherwise,
 *                *True* is returned"), so it is read from the sentences that
 *                say what the method returns.
 *   type page    a `|Field|Type|Description|` table, where a description
 *                that starts with `*Optional*.` marks an optional field; or
 *                a bullet list of types the type can be (a union such as
 *                `ChatMember`); or neither ("Currently holds no
 *                information"): an object with no fields.
 *
 * Type cells read: `String`, `Integer`, `Float`, `Boolean`, `True`, a link to
 * a type page, `Array of <type>`, and alternatives joined by `or`, `,` and
 * `and` (`Integer or String`, `Array of [A], [B] and [C]`).
 *
 * A union member's tag is only in its description ("always “member”",
 * "must be *photo*"); such a field becomes a one-value enum, so the union's
 * cases can be told apart by type.
 *
 * `InputFile` is a file upload: a top-level parameter of that type takes
 * bytes (a multipart part). Inside a type, a file is a String field whose
 * description offers "attach://<file_attach_name>" (`InputMedia*.media`,
 * `thumbnail`, `InputSticker.sticker`, ...): such a field takes bytes too,
 * which the protocol sends as a part and names in the field as
 * `attach://<name>`. A method with a parameter that can hold a file, at any
 * depth, takes multipart/form-data.
 */

import * as fs from "node:fs";
import * as path from "node:path";

const DOCS_ORIGIN = "https://core.telegram.org";

type Schema = Record<string, any>;

interface Manifest {
  readonly source: string;
  readonly methods: readonly string[];
  readonly types: readonly string[];
}

interface Page {
  readonly name: string;
  readonly description: string;
  readonly table?: { readonly columns: readonly string[]; readonly rows: readonly string[][] };
  readonly bullets: readonly string[];
}

const TYPE_LINK = /\[([A-Za-z0-9]+)\]\(\/bots\/api\/types\/([a-z0-9_]+)\.md(?:#[^)]*)?\)/g;

/**
 * Links to the Markdown pages become absolute links to the HTML reference, so
 * they work in the SDK's doc comments: a method or type page is its anchor on
 * `/bots/api`, any other page loses its `.md`.
 */
const absoluteLinks = (text: string): string =>
  text.replace(/\]\((\/[^)]*)\)/g, (_, href: string) => {
    const page = /^\/bots\/api\/(?:methods|types)\/([a-z0-9_]+)\.md(?:#.*)?$/.exec(href);
    return `](${DOCS_ORIGIN}${page ? `/bots/api#${page[1]}` : href.replace(/\.md(?=#|$)/, "")})`;
  });

const splitRow = (line: string): string[] =>
  line
    .slice(1, line.endsWith("|") ? -1 : undefined)
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replace(/\\\|/g, "|").trim());

const readPage = (file: string): Page => {
  const lines = fs.readFileSync(file, "utf8").split("\n");
  const name = /^# (\S+)/.exec(lines[0] ?? "")?.[1];
  if (name === undefined) throw new Error(`${file}: no "# <name>" heading`);
  const description: string[] = [];
  const bullets: string[] = [];
  let table: { columns: string[]; rows: string[][] } | undefined;
  for (const line of lines.slice(1)) {
    if (line.startsWith("> Part of the [Telegram Bot API]")) continue;
    if (line.startsWith("|")) {
      if (/^\|-+\|?$/.test(line)) continue;
      const cells = splitRow(line);
      if (table === undefined) table = { columns: cells, rows: [] };
      else table.rows.push(cells);
      continue;
    }
    if (table !== undefined) continue;
    const bullet = /^\* (.*)$/.exec(line);
    if (bullet) bullets.push(bullet[1]!);
    else if (line.trim() !== "") description.push(line.trim());
  }
  return { name, description: description.join("\n"), table, bullets };
};

export interface DocsToOpenApiResult {
  readonly spec: Schema;
  /** Every method's name, as the reference spells it (`getMe`, `sendMessage`). */
  readonly methods: readonly string[];
  readonly warnings: readonly string[];
}

export const docsToOpenApi = (specsDir: string): DocsToOpenApiResult => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(specsDir, "_manifest.json"), "utf8"),
  ) as Manifest;
  const warnings: string[] = [];

  const typePages = new Map<string, Page>();
  for (const file of manifest.types) {
    const page = readPage(path.join(specsDir, "types", `${file}.md`));
    typePages.set(file, page);
  }
  /** Type name by page file name (`chatmember` → `ChatMember`). */
  const typeName = (file: string): string => {
    const page = typePages.get(file);
    if (page === undefined) throw new Error(`docs: a link names the missing type page ${file}.md`);
    return page.name;
  };

  const SCALARS: Record<string, Schema> = {
    String: { type: "string" },
    Integer: { type: "integer" },
    Int: { type: "integer" },
    Float: { type: "number" },
    "Float number": { type: "number" },
    Boolean: { type: "boolean" },
    True: { type: "boolean" },
  };

  /** One alternative of a type cell: a scalar or a link to a type page. */
  const atom = (text: string, upload: boolean, where: string): Schema => {
    const scalar = SCALARS[text];
    if (scalar !== undefined) return { ...scalar };
    const link = /^\[([A-Za-z0-9]+)\]\(\/bots\/api\/types\/([a-z0-9_]+)\.md(?:#[^)]*)?\)$/.exec(
      text,
    );
    if (link !== null) {
      const name = typeName(link[2]!);
      if (name === "InputFile") {
        return upload ? { type: "string", format: "binary" } : { type: "string" };
      }
      return { $ref: `#/components/schemas/${name}` };
    }
    throw new Error(`docs: ${where}: cannot read the type "${text}"`);
  };

  /** A type cell (`Array of [A] or String`, `Integer or String`, ...). */
  const typeOf = (text: string, upload: boolean, where: string): Schema => {
    const array = /^Array of (.*)$/i.exec(text);
    if (array !== null) return { type: "array", items: typeOf(array[1]!, false, where) };
    const alternatives = text.split(/,\s*|\s+or\s+|\s+and\s+/).filter((t) => t !== "");
    const schemas = alternatives.map((t) => atom(t, upload, where));
    return schemas.length === 1 ? schemas[0]! : { oneOf: schemas };
  };

  /** A field that is always one value (a union member's tag) as a one-value enum. */
  const withTag = (schema: Schema, description: string): Schema => {
    if (schema.type !== "string") return schema;
    const tag = /(?:^|[,;] )(?:always|must be) (?:"([^"]+)"|“([^”]+)”|\*([a-z0-9_]+)\*)\.?$/.exec(
      description.replace(/^\*Optional\*\. /, ""),
    );
    const value = tag?.[1] ?? tag?.[2] ?? tag?.[3];
    return value === undefined ? schema : { ...schema, enum: [value] };
  };

  /**
   * A String field of a type that the reference says takes
   * "attach://<file_attach_name>" (https://core.telegram.org/bots/api#sending-files):
   * a file_id, a URL, or a new file, which the protocol uploads as a part.
   */
  const withUpload = (schema: Schema, description: string): Schema =>
    schema.type === "string" && schema.enum === undefined && description.includes("attach://")
      ? { oneOf: [{ type: "string" }, { type: "string", format: "binary" }] }
      : schema;

  // ---- Types ----

  const schemas: Record<string, Schema> = {};
  for (const [file, page] of typePages) {
    if (page.name === "InputFile") continue;
    const description = absoluteLinks(page.description);
    if (page.table !== undefined) {
      const [first, second, third] = page.table.columns;
      if (first !== "Field" || second !== "Type" || third !== "Description") {
        throw new Error(
          `docs: types/${file}.md: unexpected columns ${page.table.columns.join("|")}`,
        );
      }
      const properties: Record<string, Schema> = {};
      const required: string[] = [];
      for (const [field, type, fieldDescription = ""] of page.table.rows) {
        if (field === undefined || type === undefined) continue;
        const optional = fieldDescription.startsWith("*Optional*.");
        properties[field] = {
          ...withUpload(
            withTag(typeOf(type, false, `${page.name}.${field}`), fieldDescription),
            fieldDescription,
          ),
          description: absoluteLinks(fieldDescription),
        };
        if (!optional) required.push(field);
      }
      schemas[page.name] = {
        type: "object",
        description,
        properties,
        ...(required.length > 0 ? { required } : {}),
      };
      continue;
    }
    if (page.bullets.length > 0) {
      const cases: Schema[] = [];
      // "it can be either a String for plain text, an Array of [RichText], or
      // any of the following types" -- cases the prose names before the list.
      if (/\bcan be either a String\b/.test(page.description)) cases.push({ type: "string" });
      for (const [, , target] of page.description.matchAll(
        new RegExp(`an Array of ${TYPE_LINK.source}`, "g"),
      )) {
        cases.push({ type: "array", items: { $ref: `#/components/schemas/${typeName(target!)}` } });
      }
      for (const bullet of page.bullets) {
        const link = /^\[([A-Za-z0-9]+)\]\(\/bots\/api\/types\/([a-z0-9_]+)\.md\)/.exec(bullet);
        if (link === null) throw new Error(`docs: types/${file}.md: unreadable case "${bullet}"`);
        cases.push({ $ref: `#/components/schemas/${typeName(link[2]!)}` });
      }
      schemas[page.name] = { description, oneOf: cases };
      continue;
    }
    // "Currently holds no information" / "A placeholder".
    schemas[page.name] = { type: "object", description, properties: {} };
  }

  /** The types that can hold a file, directly or through the types they name. */
  const BINARY = '"format":"binary"';
  const holdsFile = new Set<string>();
  for (let grew = true; grew;) {
    grew = false;
    for (const [name, schema] of Object.entries(schemas)) {
      if (holdsFile.has(name)) continue;
      const text = JSON.stringify(schema);
      const refs = [...text.matchAll(/"#\/components\/schemas\/([A-Za-z0-9]+)"/g)].map(
        (m) => m[1]!,
      );
      if (text.includes(BINARY) || refs.some((ref) => holdsFile.has(ref))) {
        holdsFile.add(name);
        grew = true;
      }
    }
  }
  /** A parameter that can hold a file: the method takes multipart/form-data. */
  const takesFile = (schema: Schema): boolean => {
    const text = JSON.stringify(schema);
    return (
      text.includes(BINARY) ||
      [...text.matchAll(/"#\/components\/schemas\/([A-Za-z0-9]+)"/g)].some((m) =>
        holdsFile.has(m[1]!),
      )
    );
  };

  // ---- Methods ----

  /** What a method returns, read from the sentences of its description that say so. */
  const resultOf = (page: Page): Schema | undefined => {
    // Links become `{Name}` first, so a sentence never splits on the `.md` in a URL.
    const text = page.description
      .replace(TYPE_LINK, (_, __, file: string) => `{${typeName(file)}}`)
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
    const sentences = text
      .split(/(?<=\.)\s+/)
      .filter(
        (s) =>
          /\b(Returns|returns|is returned)\b/.test(s) &&
          !/\b(Returns an error|return error|optionally returned)\b/.test(s),
      );
    const found: Schema[] = [];
    for (const sentence of sentences) {
      for (const m of sentence.matchAll(
        /(\b[Aa]rray of\s+)?\{([A-Za-z0-9]+)\}|\*(True|String|Integer)\*/g,
      )) {
        const schema: Schema =
          m[2] !== undefined ? { $ref: `#/components/schemas/${m[2]}` } : { ...SCALARS[m[3]!]! };
        found.push(m[1] !== undefined ? { type: "array", items: schema } : schema);
      }
    }
    const unique = [...new Map(found.map((s) => [JSON.stringify(s), s])).values()];
    if (unique.length === 0) return undefined;
    return unique.length === 1 ? unique[0] : { oneOf: unique };
  };

  const paths: Record<string, Schema> = {};
  const methods: string[] = [];
  for (const file of manifest.methods) {
    const page = readPage(path.join(specsDir, "methods", `${file}.md`));
    methods.push(page.name);
    const properties: Record<string, Schema> = {};
    const required: string[] = [];
    let upload = false;
    if (page.table !== undefined) {
      const columns = page.table.columns.join("|");
      if (columns !== "Parameter|Type|Required|Description") {
        throw new Error(`docs: methods/${file}.md: unexpected columns ${columns}`);
      }
      for (const [parameter, type, isRequired, parameterDescription = ""] of page.table.rows) {
        if (parameter === undefined || type === undefined) continue;
        const schema = typeOf(type, true, `${page.name}.${parameter}`);
        if (takesFile(schema)) upload = true;
        properties[parameter] = {
          ...withTag(schema, parameterDescription),
          description: absoluteLinks(parameterDescription),
        };
        if (isRequired === "Yes") required.push(parameter);
        else if (isRequired !== "Optional") {
          throw new Error(`docs: ${page.name}.${parameter}: Required is "${isRequired}"`);
        }
      }
    }
    const result = resultOf(page);
    if (result === undefined) warnings.push(`${page.name}: no result type in its description`);
    const description = absoluteLinks(page.description);
    paths[`/${page.name}`] = {
      post: {
        operationId: page.name,
        summary: description.split(/(?<=\.)\s/)[0],
        description,
        externalDocs: { url: `${DOCS_ORIGIN}/bots/api#${page.name.toLowerCase()}` },
        ...(Object.keys(properties).length > 0
          ? {
              requestBody: {
                required: required.length > 0,
                content: {
                  [upload ? "multipart/form-data" : "application/json"]: {
                    schema: {
                      type: "object",
                      properties,
                      ...(required.length > 0 ? { required } : {}),
                    },
                  },
                },
              },
            }
          : {}),
        responses: {
          "200": {
            description: "The `result` of the response envelope.",
            content: { "application/json": { schema: result ?? {} } },
          },
        },
      },
    };
  }

  return {
    spec: {
      openapi: "3.0.3",
      info: {
        title: "Telegram Bot API",
        version: "1",
        description: `Generated from the Telegram Bot API reference at ${manifest.source}`,
      },
      servers: [{ url: "https://api.telegram.org" }],
      paths,
      components: { schemas },
    },
    methods,
    warnings,
  };
};
