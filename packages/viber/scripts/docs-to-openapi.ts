/**
 * docs-to-openapi -- the Viber API reference pages → one OpenAPI document.
 *
 * Viber publishes no machine-readable API description. The spec mirror
 * (`stacks/distilled-submodules/spec-repos/viber`) transcribes each reference
 * page (the REST Bot API and the Channels Post API) into JSON blocks
 * (headings, paragraphs, tables, code samples, in page order), and this
 * module reads them the way a person reading the pages would:
 *
 *   • Operations. A code sample that is only a Resource URL,
 *     `https://chatapi.viber.com/pa/<method>`, starts the section of that
 *     method; every JSON sample and table up to the next Resource URL
 *     belongs to it. A method that more than one section or page documents
 *     (`set_webhook` and `get_account_info` are on both pages, `send_message`
 *     has its keyboards section) is one operation with what every section
 *     says. Every method is `POST /<method>` with a JSON body. Its
 *     description is the paragraphs under the `##` heading the URL sits in,
 *     the first time the method appears; in-page links become links to the
 *     page.
 *   • Samples. A JSON sample with an `event` member is a callback (what
 *     Viber POSTs to the webhook, see below); one with a `status` member is
 *     a response; any other is a request. Samples give the shape: which
 *     members exist, which are objects or lists, and the JSON type of each
 *     value (a whole number is an integer, unless another sample of the same
 *     member has a fraction). The samples of one method merge.
 *   • Tables. A `Name | Description | …` table describes members. One with
 *     an `event` row describes the callbacks that row's values name; a table
 *     that follows it with no heading between continues it. Otherwise a
 *     table under a heading or paragraph that says "Response" describes the
 *     current method's response, and any other its request. A row's name is
 *     a path (`sender.name`, `user[x].id`); its cells become the member's
 *     description. A table most of whose rows name members of one nested
 *     object (the message of a `message` callback, a rich media button)
 *     describes that object. A row that names no sampled member adds one when
 *     its name is a plain name: a boolean when its cells list `true` and
 *     `false`, an integer when it is a size or a duration "in bytes",
 *     "seconds" or "milliseconds", a string otherwise. A row whose path
 *     leads nowhere is reported and left out.
 *   • Required. A request member is required when a table says
 *     "required" in its row and every request sample of the method that has
 *     its parent has it: the per-message-type tables mark `text` or `media`
 *     required for their type only, and the samples of the other types
 *     leave them out. Response members are all optional (a failed call
 *     answers only `status` and `status_message`). A method no page shows
 *     a response of (the Channels `post`) answers the envelope every
 *     documented response shares: the members all of them have.
 *   • `auth_token`. The Channels Post API's samples carry the token in the
 *     body; the REST Bot API says every request sends it in the
 *     `X-Viber-Auth-Token` header, which the credentials do. The member is
 *     left out of every request.
 *   • Callbacks. Each `event` value is a callback type,
 *     `<Event>Callback` (`subscribed` → `SubscribedCallback`), with every
 *     sample and table that names it, `event` its one required member, typed
 *     as that one value. They have no operation: each becomes a
 *     `POST /callbacks/<event>` whose request body is the callback, which
 *     generate.ts turns back into a type (see there).
 *
 * Nothing here names a Viber method, member or shape: where the pages are
 * wrong or incomplete (a member only prose describes, a type a sample gets
 * wrong), the fix is an RFC-6902 patch in `patches/`.
 */
import * as fs from "node:fs";
import * as path from "node:path";

// ---------------------------------------------------------------------------
// Mirror format (written by spec-repos/viber/fetch-specs.ts)
// ---------------------------------------------------------------------------

type Block =
  | {
      readonly type: "heading";
      readonly level: number;
      readonly id?: string;
      readonly text: string;
    }
  | { readonly type: "paragraph"; readonly text: string }
  | { readonly type: "listItem"; readonly text: string }
  | {
      readonly type: "table";
      readonly columns: readonly string[];
      readonly rows: readonly (readonly string[])[];
    }
  | { readonly type: "code"; readonly language?: string; readonly text: string };

interface Page {
  readonly url: string;
  readonly title: string;
  readonly blocks: readonly Block[];
}

interface Manifest {
  readonly source: string;
  readonly pages: readonly { readonly path: string; readonly file: string }[];
}

type Schema = Record<string, any>;

export interface DocsToOpenApiResult {
  readonly spec: Schema;
  /** Every method, as Viber spells it (`set_webhook`, `send_message`). */
  readonly methods: readonly string[];
  /** Every callback event (`message`, `subscribed`, ...). */
  readonly events: readonly string[];
  readonly warnings: readonly string[];
}

const RESOURCE_URL = /^https:\/\/chatapi\.viber\.com\/pa\/([a-z_]+)$/;
const SERVER = "https://chatapi.viber.com/pa";

/** The member the credentials send as the `X-Viber-Auth-Token` header. */
const TOKEN_MEMBER = "auth_token";

// ---------------------------------------------------------------------------
// Schemas from samples
// ---------------------------------------------------------------------------

const isRecord = (u: unknown): u is Record<string, unknown> =>
  typeof u === "object" && u !== null && !Array.isArray(u);

/** The schema of one sample value. */
const fromSample = (value: unknown): Schema => {
  if (typeof value === "string") return { type: "string" };
  if (typeof value === "boolean") return { type: "boolean" };
  if (typeof value === "number") return { type: Number.isInteger(value) ? "integer" : "number" };
  if (Array.isArray(value)) {
    return {
      type: "array",
      items: value
        .map(fromSample)
        .reduce<Schema | undefined>(
          (merged, item) => (merged === undefined ? item : merge(merged, item, [])),
          undefined,
        ) ?? { type: "string" },
    };
  }
  if (isRecord(value)) {
    const properties: Record<string, Schema> = {};
    for (const [key, member] of Object.entries(value)) properties[key] = fromSample(member);
    return { type: "object", properties };
  }
  return {};
};

/** Two schemas of the same member, merged. */
const merge = (a: Schema, b: Schema, warnings: string[], where = ""): Schema => {
  if (a.type === "object" && b.type === "object") {
    const properties: Record<string, Schema> = { ...a.properties };
    for (const [key, schema] of Object.entries<Schema>(b.properties ?? {})) {
      properties[key] =
        properties[key] === undefined
          ? schema
          : merge(properties[key]!, schema, warnings, `${where}.${key}`);
    }
    return { ...a, properties };
  }
  if (a.type === "array" && b.type === "array") {
    return { ...a, items: merge(a.items, b.items, warnings, `${where}[]`) };
  }
  const numeric = new Set(["integer", "number"]);
  if (numeric.has(a.type) && numeric.has(b.type)) {
    return a.type === b.type ? a : { ...a, type: "number" };
  }
  if (a.type !== b.type && a.type !== undefined && b.type !== undefined) {
    warnings.push(`${where}: samples disagree (${a.type} and ${b.type}); kept ${a.type}`);
  }
  return a.type === undefined ? b : a;
};

// ---------------------------------------------------------------------------
// Table rows onto schemas
// ---------------------------------------------------------------------------

/** `user[x]. online_status` → `["user", "[]", "online_status"]`. */
const rowPath = (name: string): string[] =>
  name
    .replace(/\s+/g, "")
    .replace(/\[[a-z]*\]/g, ".[]")
    .split(".")
    .filter((segment) => segment !== "");

/** The schema at `segments` below `root`, or undefined. */
const resolve = (root: Schema, segments: readonly string[]): Schema | undefined => {
  let node: Schema | undefined = root;
  for (const segment of segments) {
    if (node === undefined) return undefined;
    node = segment === "[]" ? node.items : node.properties?.[segment];
  }
  return node;
};

/** Every object schema in `root`'s tree (lists' items included), root first. */
const objectsIn = (root: Schema): Schema[] => {
  const out: Schema[] = [];
  const walk = (node: Schema | undefined) => {
    if (node === undefined) return;
    if (node.type === "object") {
      out.push(node);
      for (const child of Object.values<Schema>(node.properties ?? {})) walk(child);
    } else if (node.type === "array") walk(node.items);
  };
  walk(root);
  return out;
};

/** The cells of a row after its name, joined into one description. */
const rowDescription = (row: readonly string[]): string =>
  row
    .slice(1)
    .map((cell) => cell.trim())
    .filter((cell) => cell !== "")
    .map((cell) => (/[.!?)`]$/.test(cell) ? cell : `${cell}.`))
    .join(" ");

/** Whether a row says its member is required ("required. Max 28 characters"). */
const saysRequired = (row: readonly string[]): boolean =>
  row.slice(1).some((cell) => /^required\b/i.test(cell.trim()));

/** The type of a member only a table row describes. */
const typeOfRow = (row: readonly string[]): Schema => {
  const text = row.slice(1).join(" ");
  if (/`true`/.test(text) && /`false`/.test(text)) return { type: "boolean" };
  if (/\bin (bytes|seconds|milliseconds)\b/i.test(text)) return { type: "integer" };
  return { type: "string" };
};

interface Applied {
  /** Paths (joined with `.`) the table marks required, from the table's root. */
  readonly required: string[];
}

/**
 * Apply a `Name | Description | …` table to `root`: describe each member it
 * names, add plain-named members no sample has. Rows are read from the
 * object most of them name (the root, or one nested object).
 */
const applyTable = (
  root: Schema,
  rows: readonly (readonly string[])[],
  warnings: string[],
  where: string,
): Applied => {
  const paths = rows.map((row) => rowPath(row[0] ?? ""));
  const hits = (base: Schema) => paths.filter((p) => resolve(base, p) !== undefined).length;
  let base = root;
  let best = hits(root);
  if (best * 2 < rows.length) {
    for (const candidate of objectsIn(root)) {
      const count = hits(candidate);
      if (count > best) {
        base = candidate;
        best = count;
      }
    }
  }
  const required: string[] = [];
  rows.forEach((row, i) => {
    const segments = paths[i]!;
    if (segments.length === 0) return;
    let member = resolve(base, segments);
    if (member === undefined) {
      if (segments.length !== 1 || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(segments[0]!)) {
        warnings.push(`${where}: the row "${row[0]}" names no member of the samples; left out`);
        return;
      }
      member = typeOfRow(row);
      base.properties = { ...base.properties, [segments[0]!]: member };
    }
    const description = rowDescription(row);
    if (description !== "" && member.description === undefined) member.description = description;
    if (base === root && saysRequired(row)) required.push(segments.join("."));
  });
  return { required };
};

/**
 * Mark `required` on the objects of `root`: a path is required when every
 * sample that has its parent has it.
 */
const markRequired = (
  root: Schema,
  required: readonly string[],
  samples: readonly unknown[],
): void => {
  for (const joined of required) {
    const segments = joined.split(".");
    if (segments.includes("[]")) continue;
    const parentPath = segments.slice(0, -1);
    const name = segments.at(-1)!;
    const parent = resolve(root, parentPath);
    if (parent?.type !== "object") continue;
    const parents = samples
      .map((sample) =>
        parentPath.reduce<unknown>((node, key) => (isRecord(node) ? node[key] : undefined), sample),
      )
      .filter(isRecord);
    if (parents.length === 0 || !parents.every((p) => name in p)) continue;
    parent.required = [...new Set([...(parent.required ?? []), name])];
  }
};

// ---------------------------------------------------------------------------
// Reading the pages
// ---------------------------------------------------------------------------

interface Method {
  readonly name: string;
  readonly summary: string;
  readonly description: string;
  readonly docs: string;
  readonly requestSamples: unknown[];
  readonly responseSamples: unknown[];
  readonly requestTables: (readonly (readonly string[])[])[];
  readonly responseTables: (readonly (readonly string[])[])[];
}

interface Callback {
  readonly event: string;
  readonly docs: string;
  readonly samples: unknown[];
  readonly tables: (readonly (readonly string[])[])[];
}

/** The page with its in-page links (`[error codes](#errorCodes)`) made absolute. */
const withAbsoluteLinks = (page: Page): Page => {
  const absolute = (text: string) => text.replace(/\]\(#/g, `](${page.url}#`);
  return {
    ...page,
    blocks: page.blocks.map((block) =>
      block.type === "table"
        ? { ...block, rows: block.rows.map((row) => row.map(absolute)) }
        : block.type === "code"
          ? block
          : { ...block, text: absolute(block.text) },
    ),
  };
};

const pascal = (snake: string): string =>
  snake.replace(/(^|_)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());

const camel = (snake: string): string => {
  const p = pascal(snake);
  return p[0]!.toLowerCase() + p.slice(1);
};

export const docsToOpenApi = (specsDir: string): DocsToOpenApiResult => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(specsDir, "_manifest.json"), "utf8"),
  ) as Manifest;
  const warnings: string[] = [];
  const methods = new Map<string, Method>();
  const callbacks = new Map<string, Callback>();

  for (const entry of manifest.pages) {
    const page = withAbsoluteLinks(
      JSON.parse(fs.readFileSync(path.join(specsDir, entry.file), "utf8")) as Page,
    );
    let method: Method | undefined;
    /** The `##` section: its heading's anchor and its paragraphs. */
    let section: { id?: string; text: string; paragraphs: string[] } | undefined;
    /** The last heading or paragraph, which labels the next table. */
    let label = "";
    /** The callbacks the last table described, while no heading follows it. */
    let tableEvents: string[] | undefined;

    for (const block of page.blocks) {
      if (block.type === "heading") {
        label = block.text;
        tableEvents = undefined;
        if (block.level <= 2) section = { id: block.id, text: block.text, paragraphs: [] };
        continue;
      }
      if (block.type === "paragraph") {
        label = block.text;
        if (section !== undefined && section.paragraphs.length < 8) {
          section.paragraphs.push(block.text);
        }
        continue;
      }
      if (block.type === "listItem") continue;
      if (block.type === "code") {
        const text = block.text.trim();
        const url = RESOURCE_URL.exec(text);
        if (url !== null) {
          const name = url[1]!;
          method = methods.get(name);
          if (method === undefined) {
            const paragraphs = section?.paragraphs ?? [];
            method = {
              name,
              summary: section?.text ?? name,
              description: paragraphs.join("\n\n"),
              docs: `${page.url}${section?.id ? `#${section.id}` : ""}`,
              requestSamples: [],
              responseSamples: [],
              requestTables: [],
              responseTables: [],
            };
            methods.set(name, method);
          }
          continue;
        }
        if (block.language !== "json") continue;
        let sample: unknown;
        try {
          sample = JSON.parse(text);
        } catch {
          warnings.push(`${page.url}: a JSON sample does not parse ("${text.slice(0, 40)}…")`);
          continue;
        }
        if (!isRecord(sample)) continue;
        if (typeof sample.event === "string") {
          const event = sample.event;
          let callback = callbacks.get(event);
          if (callback === undefined) {
            callback = {
              event,
              docs: `${page.url}${section?.id ? `#${section.id}` : ""}`,
              samples: [],
              tables: [],
            };
            callbacks.set(event, callback);
          }
          callback.samples.push(sample);
        } else if (method === undefined) {
          warnings.push(`${page.url}: a JSON sample before any Resource URL; left out`);
        } else if ("status" in sample) {
          method.responseSamples.push(sample);
        } else {
          method.requestSamples.push(sample);
        }
        continue;
      }
      // A table.
      if (block.columns[0] !== "Name") continue;
      const eventRow = block.rows.find((row) => row[0] === "event");
      if (eventRow !== undefined) {
        const named = new Set(
          eventRow
            .slice(1)
            .join(" ")
            .match(/[a-z_]+/g) ?? [],
        );
        tableEvents = [...callbacks.keys()].filter((event) => named.has(event));
        if (tableEvents.length === 0) {
          warnings.push(`${page.url}: a callback table names no sampled event; left out`);
        }
      }
      if (tableEvents !== undefined) {
        for (const event of tableEvents) callbacks.get(event)!.tables.push(block.rows);
        continue;
      }
      if (method === undefined) {
        warnings.push(`${page.url}: a table before any Resource URL; left out`);
        continue;
      }
      if (/\bresponse\b/i.test(label)) method.responseTables.push(block.rows);
      else method.requestTables.push(block.rows);
    }
  }

  // ---- Operations ----

  const paths: Record<string, Schema> = {};
  const responses = new Map<string, Schema>();
  for (const method of methods.values()) {
    const samples = method.requestSamples.map((sample) => {
      const { [TOKEN_MEMBER]: _token, ...rest } = sample as Record<string, unknown>;
      return rest;
    });
    let request: Schema = { type: "object", properties: {} };
    for (const sample of samples)
      request = merge(request, fromSample(sample), warnings, method.name);
    const required: string[] = [];
    for (const rows of method.requestTables) {
      const kept = rows.filter((row) => row[0] !== TOKEN_MEMBER);
      required.push(...applyTable(request, kept, warnings, `${method.name} request`).required);
    }
    markRequired(request, required, samples);

    let response: Schema = { type: "object", properties: {} };
    for (const sample of method.responseSamples) {
      response = merge(response, fromSample(sample), warnings, method.name);
    }
    for (const rows of method.responseTables) {
      applyTable(response, rows, warnings, `${method.name} response`);
    }
    if (method.responseSamples.length > 0 || method.responseTables.length > 0) {
      responses.set(method.name, response);
    }

    const hasBody = Object.keys(request.properties ?? {}).length > 0;
    paths[`/${method.name}`] = {
      post: {
        operationId: method.name,
        description: method.description !== "" ? method.description : method.summary,
        externalDocs: { url: method.docs },
        ...(hasBody
          ? {
              requestBody: {
                required: (request.required ?? []).length > 0,
                content: { "application/json": { schema: request } },
              },
            }
          : {}),
        responses: {
          "200": {
            description: "The response: `status` 0 and the method's members.",
            content: { "application/json": { schema: response } },
          },
        },
      },
    };
  }

  // A method no page shows a response of answers the envelope every
  // response shares: the members each documented response has.
  const documented = [...responses.values()];
  const shared = Object.keys(documented[0]?.properties ?? {}).filter((key) =>
    documented.every((response) => response.properties?.[key] !== undefined),
  );
  for (const method of methods.values()) {
    if (responses.has(method.name)) continue;
    warnings.push(`${method.name}: no response sample or table; answers ${shared.join(", ")}`);
    const properties = Object.fromEntries(
      shared.map((key) => [key, structuredClone(documented[0]!.properties[key])]),
    );
    paths[`/${method.name}`].post.responses["200"].content["application/json"].schema = {
      type: "object",
      properties,
    };
  }

  // ---- Callbacks ----

  for (const callback of callbacks.values()) {
    let schema: Schema = { type: "object", properties: {} };
    for (const sample of callback.samples) {
      schema = merge(schema, fromSample(sample), warnings, `${callback.event} callback`);
    }
    for (const rows of callback.tables) {
      applyTable(schema, rows, warnings, `${callback.event} callback`);
    }
    schema.properties.event = {
      ...schema.properties.event,
      type: "string",
      enum: [callback.event],
    };
    schema.required = ["event"];
    paths[`/callbacks/${callback.event}`] = {
      post: {
        operationId: `${callback.event}_callback`,
        description: `The \`${callback.event}\` callback Viber POSTs to the webhook.`,
        externalDocs: { url: callback.docs },
        requestBody: {
          required: true,
          content: { "application/json": { schema } },
        },
        responses: { "200": { description: "Received." } },
      },
    };
  }

  return {
    spec: {
      openapi: "3.0.3",
      info: {
        title: "Viber API",
        version: "1",
        description: `Generated from the Viber API reference at ${manifest.source}`,
      },
      servers: [{ url: SERVER }],
      paths,
    },
    methods: [...methods.keys()],
    events: [...callbacks.keys()],
    warnings,
  };
};

/** The SDK's name for a method (`send_message` → `sendMessage`). */
export const operationName = camel;
/** The SDK's name for a callback type (`conversation_started` → `ConversationStartedCallback`). */
export const callbackName = (event: string): string => `${pascal(event)}Callback`;
