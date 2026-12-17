#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Slack Web API reference (the spec mirror) → Smithy JSON
 * models in .generated-specs, one per method family.
 *
 * Slack has no OpenAPI document (slack-api-specs froze in 2020), but every
 * docs.slack.dev method page has a structured JSON twin (snapshotted daily
 * by the spec mirror, `specs/spec-mirror-slack`): `{ desc, http_method, scope, rate_limits,
 * json_input_supported, args, output, errors }` where `args`/`output` are
 * JSON-Schema-ish. This script translates each method into an OpenAPI 3.0
 * operation, buckets methods by their index family (`chat`, `conversations`,
 * `admin`, …), and runs each bucket through the shared
 * `convertOpenApiToSmithy` — so all the hard shape work (naming, dedup,
 * nullability, enums) stays in core.
 *
 * Web API shape notes, and how they map:
 *   • Every method is a single URL — `POST/GET https://slack.com/api/<name>`
 *     — so the OpenAPI path is the literal `/<name>` with no path params.
 *   • `token` args are dropped everywhere: authentication is the protocol's
 *     `Authorization: Bearer` header, never a per-call member.
 *   • GET methods take their args as query parameters. POST methods post a
 *     JSON body when the page declares `json_input_supported: true`, and
 *     `application/x-www-form-urlencoded` otherwise — form-encoding is the
 *     one input encoding EVERY method accepts, and JSON is only honored when
 *     the request carries an Authorization header (verified live against
 *     api.test), which the tokenless OAuth exchange methods never send.
 *   • Docs schemas reference named types as `{ "schema": "channel" }`, but
 *     the object reference pages have no JSON twins to resolve them against.
 *     The ID-like names (mined from the corpus — `channel` is always the
 *     C-prefixed ID string, never the object) inline as `string`; everything
 *     else (message, conversation, user, …) inlines as a loose object the
 *     converter turns into `Document`/unknown. Enriching those is patch
 *     territory, not converter territory.
 *   • Every response rides Slack's envelope: `{ "ok": true, …payload }` at
 *     the SAME level as the payload, so the response schema is the documented
 *     output plus a required `ok: boolean`, and failures (`ok: false`) are
 *     the protocol's job (src/protocol.ts). Each documented error slug
 *     becomes a typed error class on the operations that list it, matched
 *     on the envelope's `/error` member.
 *   • `admin.analytics.getFile` answers with a gzipped NDJSON FILE, not
 *     JSON — its output converts as a bare Document and the protocol hands
 *     back the raw bytes.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import { convertOpenApiToSmithy, ERROR_MATCHERS_TRAIT } from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";

const rootDir = path.resolve(import.meta.dirname, "..");
const specsDir = resolveSpecPath(rootDir, "specs/spec-mirror-slack/specs");
const methodsDir = path.join(specsDir, "methods");
// Methods Slack serves but does not document, hand-authored in the docs'
// own page format (see "Undocumented methods" below).
const manualDir = path.join(rootDir, "manual-specs");
const manualMethodsDir = path.join(manualDir, "methods");
const outDir = path.join(rootDir, ".generated-specs");

// ============================================================================
// The docs' named-schema vocabulary
// ============================================================================

/**
 * `{ "schema": "<name>" }` refs that are ID/token STRINGS on the wire.
 * Mined from every ref site in the corpus: `channel` (63 sites) is always
 * the encoded channel ID (`C123ABC456`), `ts` the message timestamp string,
 * and so on. A ref NOT listed here converts as a loose object (Document) —
 * safe in both directions for the docs' un-twinned object types.
 */
const STRING_REFS = new Set([
  "app_id",
  "app_request_id",
  "barrier_id",
  "bot_id",
  "canvas_id",
  "channel",
  "channel_id",
  "date",
  "dm_id",
  "enterprise_id",
  "enterprise_name",
  "enterprise_user_id",
  "entity_id",
  "error",
  "file_access_level",
  "file_id",
  "function_id",
  "function_trigger_type_id",
  "group_id",
  "invite_id",
  "list_export_format",
  "list_record_id",
  "role_id",
  "subteam_id",
  "team_id",
  "ts",
  "user_id",
  "workflow_id",
  "workspace_id",
  "xoxe_access_token",
  "xoxe_refresh_token",
]);

// ============================================================================
// Docs-schema → OpenAPI-schema
// ============================================================================

/** The docs' schema keywords that survive into the OpenAPI document. */
const KEPT_KEYWORDS = [
  "enum",
  "default",
  "minimum",
  "maximum",
  "minLength",
  "maxLength",
  "minItems",
  "maxItems",
  "uniqueItems",
] as const;

interface DocsSchema {
  readonly [key: string]: unknown;
}

/**
 * Translate one docs schema node. The docs dialect is JSON Schema with
 * Slack-isms: `desc` for description, `subtype` decoration, `{ "schema": x }`
 * named refs, and `anyOf` unions whose null branch means nullability (which
 * the shared converter already understands, so unions pass through with
 * their branches translated).
 */
const toOpenApiSchema = (node: DocsSchema | undefined): Record<string, any> => {
  if (node === undefined || typeof node !== "object") return {};
  const out: Record<string, any> = {};
  if (typeof node.desc === "string" && node.desc.length > 0) {
    out.description = node.desc;
  }

  // Named ref: ID-like → string; otherwise a loose object (Document).
  if (typeof node.schema === "string") {
    if (STRING_REFS.has(node.schema)) out.type = "string";
    return out;
  }

  if (Array.isArray(node.anyOf)) {
    out.anyOf = node.anyOf.map((b) => toOpenApiSchema(b as DocsSchema));
    return out;
  }
  if (Array.isArray(node.allOf)) {
    out.allOf = node.allOf.map((b) => toOpenApiSchema(b as DocsSchema));
    return out;
  }

  const type = node.type;
  if (type === "array") {
    out.type = "array";
    out.items = toOpenApiSchema(node.items as DocsSchema | undefined);
  } else if (type === "object" || (type === undefined && node.properties)) {
    out.type = "object";
    const props = node.properties as Record<string, DocsSchema> | undefined;
    if (props && Object.keys(props).length > 0) {
      out.properties = Object.fromEntries(
        Object.entries(props).map(([k, v]) => [k, toOpenApiSchema(v)]),
      );
      const required = Array.isArray(node.required)
        ? (node.required as string[]).filter((r) => r in props)
        : [];
      if (required.length > 0) out.required = required;
      if (node.additionalProperties !== undefined) {
        out.additionalProperties = node.additionalProperties;
      }
    } else {
      // Bare object — loose; the converter maps it to Document.
      out.additionalProperties = true;
    }
  } else if (typeof type === "string") {
    // string | boolean | integer | number (occasionally "null" alone).
    out.type = type;
  }
  // No type, no schema, no composition (3 sites: Block Kit args) → Document.

  for (const k of KEPT_KEYWORDS) {
    if (node[k] !== undefined) out[k] = node[k];
  }
  // Manual pages mark the tokens a method returns, which no name pattern
  // catches (`api_access_tokens.bot`).
  if (node.sensitive === true) out["x-sensitive"] = true;
  return out;
};

// ============================================================================
// Cursor pagination
// ============================================================================

/**
 * Items path for the two cursor methods whose outputs carry SEVERAL array
 * members (`messages` plus bookkeeping lists like `deleted` /
 * `unchanged_messages`) — the sole-array rule below can't pick for them.
 */
const ITEMS_OVERRIDE: Readonly<Record<string, string>> = {
  "conversations.history": "messages",
  "conversations.replies": "messages",
};

/**
 * The `smithy.api#paginated` trait for a cursor method, or undefined for a
 * plain operation.
 *
 * Slack's cursor convention: pass `cursor` (from the previous response's
 * `response_metadata.next_cursor`), an empty next_cursor means done. A
 * method paginates when it takes a `cursor` arg AND its documented output
 * has an identifiable items list (exactly one top-level array member, or an
 * {@link ITEMS_OVERRIDE} entry). Cursor methods whose docs model no list
 * (`admin.emoji.list`'s map, `admin.conversations.getTeams`'s missing
 * member) stay plain rather than guessing — enriching them is patch
 * territory.
 */
const buildPagination = (name: string, page: MethodPage): Record<string, string> | undefined => {
  const args = page.args?.properties ?? {};
  if (!("cursor" in args)) return undefined;
  const props = page.output?.properties ?? {};
  const arrays = Object.entries(props).filter(
    ([k, p]) => (p as DocsSchema)?.type === "array" && k !== "response_metadata",
  );
  const items = ITEMS_OVERRIDE[name] ?? (arrays.length === 1 ? arrays[0]![0] : undefined);
  if (items === undefined) return undefined;
  return {
    mode: "cursor",
    inputToken: "cursor",
    outputToken: "response_metadata.next_cursor",
    items,
    ...("limit" in args ? { pageSize: "limit" } : {}),
  };
};

// ============================================================================
// Method page → OpenAPI operation
// ============================================================================

interface MethodPage {
  readonly desc?: string;
  readonly http_method?: string;
  readonly scope?: Record<string, readonly string[]>;
  readonly rate_limits?: string;
  readonly json_input_supported?: boolean;
  readonly deprecated?: boolean;
  readonly args?: {
    readonly required?: readonly string[];
    readonly properties?: Record<string, DocsSchema>;
  };
  readonly output?: {
    readonly required?: readonly string[];
    readonly properties?: Record<string, DocsSchema>;
  } | null;
  readonly errors?: Record<string, { readonly desc?: string }>;
  /**
   * Manual pages only: where the method's shape was read from, in place of
   * the docs.slack.dev reference link.
   */
  readonly source?: string;
  /**
   * Manual pages only: the operation's name, where the one derived from the
   * method name reads badly (`apps.developerInstall` → `installDeveloper`).
   */
  readonly operation_id?: string;
  /** Manual pages only: request headers the method reads, as inputs. */
  readonly headers?: {
    readonly required?: readonly string[];
    readonly properties?: Record<string, DocsSchema>;
  };
}

/** `lists` → `Lists` — model/service naming. */
const toPascal = (slug: string): string =>
  slug
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join("");

/** The operation's doc comment: description + scopes + rate tier + error slugs. */
const buildDescription = (name: string, page: MethodPage): string => {
  const parts: string[] = [];
  parts.push(page.deprecated ? `(Deprecated) ${page.desc ?? ""}` : (page.desc ?? ""));

  const scopeLines: string[] = [];
  for (const [kind, scopes] of Object.entries(page.scope ?? {})) {
    if (Array.isArray(scopes) && scopes.length > 0) {
      scopeLines.push(`${kind}: \`${scopes.join("`, `")}\``);
    }
  }
  if (scopeLines.length > 0) {
    parts.push(`Required scopes — ${scopeLines.join("; ")}`);
  }
  if (page.rate_limits && /^t\d$/.test(page.rate_limits)) {
    parts.push(`Rate limit tier: ${page.rate_limits.slice(1)}`);
  }

  const errors = Object.entries(page.errors ?? {});
  if (errors.length > 0) {
    parts.push(
      `Method-specific errors (each a typed error named after its slug):\n` +
        errors.map(([slug, e]) => `  - \`${slug}\`${e?.desc ? ` — ${e.desc}` : ""}`).join("\n"),
    );
  }
  parts.push(
    page.source
      ? `Undocumented by Slack: this is the method the Slack CLI calls. See ${page.source}`
      : `See https://docs.slack.dev/reference/methods/${name}`,
  );
  return parts.filter((p) => p.length > 0).join("\n\n");
};

const buildOperation = (
  name: string,
  page: MethodPage,
): { method: "get" | "post"; operation: Record<string, any> } => {
  const httpMethod = page.http_method === "GET" ? "get" : "post";
  // Slack's last dotted segment is the action. A camelCase action already
  // names its object (`chat.postMessage` → postMessage) and is used as-is.
  // A bare action is handed to the converter as go-swagger `Object_action`
  // so its verbNoun policy orders it: `admin.apps.permissions.add` →
  // addAppsPermissions, `conversations.archive` → archiveConversation,
  // while a non-verb (`conversations.history`) stays `conversationsHistory`.
  const segments = name.split(".");
  const action = segments.at(-1)!;
  const object = segments.length > 2 ? segments.slice(1, -1) : [segments[0]!];
  const operationId =
    page.operation_id ?? (/[A-Z]/.test(action) ? action : [...object, action].join("_"));

  const argEntries = Object.entries(page.args?.properties ?? {})
    .filter(
      // Auth is the protocol's Authorization header; `hidden` args are
      // internal-only fields the docs pipeline leaks (4 sites).
      ([argName, schema]) => argName !== "token" && schema?.hidden !== true,
    )
    .map(([argName, schema]): [string, DocsSchema] => {
      // The docs type Block Kit args as "a JSON array presented as a
      // URL-encoded string" — a form-post-era description. JSON input takes
      // the real array, and that's what every Slack SDK types, so accept
      // both spellings.
      if (
        (argName === "blocks" || argName === "attachments") &&
        JSON.stringify(schema).includes('"string"')
      ) {
        return [
          argName,
          {
            desc: (schema as { desc?: string }).desc,
            anyOf: [{ type: "string" }, { type: "array", items: { type: "object" } }],
          },
        ];
      }
      return [argName, schema];
    });
  const requiredArgs = (page.args?.required ?? []).filter(
    (r) => r !== "token" && argEntries.some(([n]) => n === r),
  );

  const operation: Record<string, any> = {
    operationId,
    description: buildDescription(name, page),
    responses: {
      "200": {
        description: "Slack envelope response",
        content: {
          "application/json": { schema: buildOutputSchema(name, page) },
        },
      },
    },
  };

  const headerParameters = Object.entries(page.headers?.properties ?? {}).map(
    ([headerName, schema]) => {
      const converted = toOpenApiSchema(schema);
      const description = converted.description;
      delete converted.description;
      return {
        name: headerName,
        in: "header",
        required: (page.headers?.required ?? []).includes(headerName),
        ...(description ? { description } : {}),
        schema: converted,
      };
    },
  );
  if (headerParameters.length > 0) operation.parameters = headerParameters;

  if (httpMethod === "get") {
    if (argEntries.length > 0) {
      operation.parameters = [
        ...headerParameters,
        ...argEntries.map(([argName, schema]) => {
          const converted = toOpenApiSchema(schema);
          const description = converted.description;
          delete converted.description;
          return {
            name: argName,
            in: "query",
            required: requiredArgs.includes(argName),
            ...(description ? { description } : {}),
            schema: converted,
          };
        }),
      ];
    }
  } else if (argEntries.length > 0) {
    // Form-encoding is Slack's universal input encoding; JSON is the opt-in
    // (`json_input_supported: true`) — and JSON bodies are only honored WHEN
    // the request carries an Authorization header (verified live against
    // api.test), which the tokenless OAuth exchange methods never send. So a
    // page without the flag converts as form-urlencoded, the encoding every
    // method accepts; SlackProtocol serializes the members Slack-style
    // (ID arrays comma-joined, objects JSON-encoded).
    const contentType =
      page.json_input_supported === true ? "application/json" : "application/x-www-form-urlencoded";
    operation.requestBody = {
      required: requiredArgs.length > 0,
      content: {
        [contentType]: {
          schema: {
            type: "object",
            properties: Object.fromEntries(
              argEntries.map(([argName, schema]) => [argName, toOpenApiSchema(schema)]),
            ),
            ...(requiredArgs.length > 0 ? { required: requiredArgs } : {}),
          },
        },
      },
    };
  }

  return { method: httpMethod, operation };
};

/**
 * The 200 schema: the documented output plus the envelope's `ok`. The docs'
 * `output.required` occasionally names properties that don't exist
 * (auth.teams.list requires "team", the property is "teams") — those filter
 * out rather than fail.
 */
const buildOutputSchema = (name: string, page: MethodPage): Record<string, any> => {
  // Non-JSON response: the analytics export answers with a gzipped NDJSON
  // file. A bare Document output; the protocol returns the raw bytes.
  if (name === "admin.analytics.getFile") return {};

  const props = page.output?.properties ?? {};
  const required = (page.output?.required ?? []).filter((r) => r in props);
  const converted = Object.fromEntries(
    Object.entries(props).map(([k, v]) => [k, toOpenApiSchema(v)]),
  );

  // Every cursor method answers with `response_metadata.next_cursor` on the
  // wire (empty string = no more pages), but the docs model it on only ~⅔ of
  // them — and a few of those as an opaque named ref. Model the typed struct
  // uniformly so `.pages()` can follow the cursor and callers can read it.
  if ("cursor" in (page.args?.properties ?? {})) {
    converted.response_metadata = {
      type: "object",
      description: "Pagination metadata. An empty `next_cursor` means the last page.",
      properties: {
        next_cursor: {
          type: "string",
          description: "Cursor for the next page — pass as `cursor` on the next call.",
        },
      },
    };
  }

  return {
    type: "object",
    properties: {
      ok: {
        type: "boolean",
        description: "Always `true` (a failed call raises a typed error instead).",
      },
      ...converted,
    },
    required: ["ok", ...required.filter((r) => r !== "response_metadata")],
  };
};

// ============================================================================
// Documented error slugs → typed error classes
// ============================================================================

/**
 * Slugs the protocol already maps onto shared classes (src/protocol.ts):
 * credential failures become `Unauthorized`, Slack-side hiccups the
 * retryable server errors, and throttling `SlackRateLimited`. A per-operation
 * class for one of these would win the match and lose that mapping, so they
 * stay untyped here.
 */
const PROTOCOL_SLUGS = new Set([
  "not_authed",
  "invalid_auth",
  "account_inactive",
  "token_revoked",
  "token_expired",
  "internal_error",
  "fatal_error",
  "service_unavailable",
  "request_timeout",
  "rate_limited",
  "ratelimited",
]);

/** `channel_not_found` → `ChannelNotFound`; a leading digit gets a `Slack` prefix. */
const errorClassName = (slug: string): string => {
  const name = toPascal(slug);
  return /^[0-9]/.test(name) ? `Slack${name}` : name;
};

/**
 * Categories a slug's wording states: `*_not_found` is a missing resource,
 * `already_*` / `*_taken` a conflict with one that exists.
 */
const slugCategories = (slug: string): string[] =>
  /(^|_)not_found$/.test(slug)
    ? ["NotFoundError"]
    : /^already_|_taken$|_exists$/.test(slug)
      ? ["AlreadyExistsError"]
      : [];

/**
 * Every method page documents the `error` slugs it can answer with
 * (`{ "ok": false, "error": "channel_not_found" }`, usually at HTTP 200).
 * Each slug becomes one error structure per family — shared by every
 * operation that lists it — matched on the envelope's `/error` member, so
 * callers branch with `Effect.catchTag("ChannelNotFound", ...)` instead of
 * reading a string off `SlackError`. Slugs a page doesn't list still arrive
 * as `SlackError`; live findings add them with a patch.
 */
const addDocumentedErrors = (
  model: { shapes: Record<string, any> },
  family: string,
  errorsByUri: ReadonlyMap<string, Record<string, { readonly desc?: string }>>,
): number => {
  const namespace = `com.slack.${family.toLowerCase()}`;
  const shapeId = (name: string) => `${namespace}#${name}`;
  const slugByClass = new Map<string, string>();
  let added = 0;
  for (const shape of Object.values<any>(model.shapes)) {
    if (shape?.type !== "operation") continue;
    const uri = shape.traits?.["smithy.api#http"]?.uri as string | undefined;
    const errors = uri === undefined ? undefined : errorsByUri.get(uri);
    if (errors === undefined) continue;
    const targets: Array<{ target: string }> = [];
    for (const [slug, entry] of Object.entries(errors).sort(([a], [b]) => a.localeCompare(b))) {
      if (PROTOCOL_SLUGS.has(slug)) continue;
      let name = errorClassName(slug);
      const owner = slugByClass.get(name);
      if (owner !== undefined && owner !== slug) {
        throw new Error(`family "${family}": slugs "${owner}" and "${slug}" both name ${name}`);
      }
      if (owner === undefined && model.shapes[shapeId(name)] !== undefined) {
        // The name is taken by a payload shape; keep the error distinct.
        name = `${name}Error`;
        if (model.shapes[shapeId(name)] !== undefined) {
          throw new Error(`family "${family}": no free shape name for error slug "${slug}"`);
        }
      }
      if (owner === undefined) {
        slugByClass.set(name, slug);
        const categories = slugCategories(slug);
        model.shapes[shapeId(name)] = {
          type: "structure",
          members: {
            message: { target: "smithy.api#String" },
            needed: { target: "smithy.api#String" },
            provided: { target: "smithy.api#String" },
          },
          traits: {
            "smithy.api#error": "client",
            "smithy.api#documentation": `\`${slug}\`${entry?.desc ? ` — ${entry.desc}` : ""}`,
            [ERROR_MATCHERS_TRAIT]: [{ body: { "/error": slug } }],
            ...(categories.length > 0 ? { "distilled.errors#categories": categories } : {}),
          },
        };
        added++;
      }
      targets.push({ target: shapeId(name) });
    }
    if (targets.length > 0) {
      const existing = (shape.errors ?? []) as Array<{ target: string }>;
      shape.errors = [
        ...existing,
        ...targets.filter((t) => !existing.some((e) => e.target === t.target)),
      ];
    }
  }
  return added;
};

// ============================================================================
// 1. Read the index and bucket methods by family
// ============================================================================

const indexPath = path.join(specsDir, "methods.json");
if (!fs.existsSync(indexPath)) {
  throw new Error(
    `${indexPath} not found — run \`pnpm --filter @distilled.cloud/slack run specs:fetch\``,
  );
}
interface IndexEntry {
  readonly name: string;
  readonly family?: readonly string[];
}
const docsIndex = JSON.parse(fs.readFileSync(indexPath, "utf-8")) as ReadonlyArray<IndexEntry>;

// Undocumented methods. Slack's own CLI installs apps, logs in and manages
// developer sandboxes through methods the reference never lists. Their pages
// are written by hand from the CLI's source (`source` on each page), in the
// docs' page format, so they convert exactly like a documented method. A
// method the docs later pick up fails the convert here, so the manual page
// is deleted rather than silently shadowing the documented one.
const manualIndexPath = path.join(manualDir, "methods.json");
const manualIndex = fs.existsSync(manualIndexPath)
  ? (JSON.parse(fs.readFileSync(manualIndexPath, "utf-8")) as ReadonlyArray<IndexEntry>)
  : [];
const documented = new Set(docsIndex.map((entry) => entry.name));
for (const entry of manualIndex) {
  if (documented.has(entry.name)) {
    throw new Error(
      `manual-specs/methods/${entry.name}.json: Slack now documents this method. Delete the manual page.`,
    );
  }
}
const manual = new Set(manualIndex.map((entry) => entry.name));
const index = [...docsIndex, ...manualIndex];

const families = new Map<string, Array<{ name: string; page: MethodPage }>>();
let missingPages = 0;
for (const entry of index) {
  const pagePath = path.join(
    manual.has(entry.name) ? manualMethodsDir : methodsDir,
    `${entry.name}.json`,
  );
  if (!fs.existsSync(pagePath)) {
    console.warn(`   ⚠️  no downloaded page for ${entry.name} — skipping`);
    missingPages++;
    continue;
  }
  const page = JSON.parse(fs.readFileSync(pagePath, "utf-8")) as MethodPage;
  // The index family is authoritative (`slackLists.items.create` files under
  // `lists`); the method-name prefix is not.
  const family = entry.family?.[0] ?? entry.name.split(".")[0]!;
  if (!families.has(family)) families.set(family, []);
  families.get(family)!.push({ name: entry.name, page });
}
if (missingPages > 0) {
  console.warn(`   ⚠️  ${missingPages} method page(s) missing from specs/methods`);
}

// ============================================================================
// 2. Build one OpenAPI document per family and convert it
// ============================================================================

clearModels(outDir);

let written = 0;
let totalOps = 0;
let totalPaginated = 0;
let totalErrorClasses = 0;
for (const family of [...families.keys()].sort()) {
  const methods = families.get(family)!;

  const paths: Record<string, Record<string, unknown>> = {};
  const seenOpIds = new Map<string, string>();
  const paginationByUri = new Map<string, Record<string, string>>();
  for (const { name, page } of methods) {
    const { method, operation } = buildOperation(name, page);
    const prior = seenOpIds.get(operation.operationId as string);
    if (prior !== undefined) {
      throw new Error(
        `operationId collision in family "${family}": ${prior} and ${name} both map to ${operation.operationId}`,
      );
    }
    seenOpIds.set(operation.operationId as string, name);
    paths[`/${name}`] = { [method]: operation };
    const pagination = buildPagination(name, page);
    if (pagination) paginationByUri.set(`/${name}`, pagination);
  }

  const doc = {
    openapi: "3.0.3",
    info: { title: `Slack Web API — ${family}`, version: "1.0" },
    paths,
  };

  const model = convertOpenApiToSmithy(doc, {
    deferNaming: true,
    namespace: `com.slack.${family.toLowerCase()}`,
    serviceName: toPascal(family),
    // Slack failures are `ok: false` envelopes at HTTP 200 — there is
    // nothing per-status to type; the protocol dispatches the error slug.
    statusToErrorClass: {},
    // Only manual pages declare header inputs (the CLI login methods read
    // the `User-Agent`); the docs' pages declare none.
    headerParams: true,
    // stars.list is marked deprecated upstream but still answers; its doc
    // comment carries the notice instead of the operation disappearing.
    skipDeprecated: false,
  });
  // Stamp `smithy.api#paginated` on the cursor operations (matched by URI —
  // the one thing the converter carries through verbatim). The generator
  // validates the trait against the emitted shapes and compiles these ops
  // with the paginated surface (`.pages()` / `.items()`).
  let paginatedCount = 0;
  for (const shape of Object.values<any>(model.shapes)) {
    if (shape?.type !== "operation") continue;
    const uri = shape.traits?.["smithy.api#http"]?.uri;
    const pagination = uri && paginationByUri.get(uri);
    if (pagination) {
      shape.traits["smithy.api#paginated"] = pagination;
      paginatedCount++;
    }
  }
  if (paginatedCount !== paginationByUri.size) {
    throw new Error(
      `family "${family}": stamped ${paginatedCount} paginated traits but expected ${paginationByUri.size}`,
    );
  }
  totalPaginated += paginatedCount;

  // One typed error class per documented `error` slug, attached to every
  // operation whose page lists it (see `addDocumentedErrors`).
  const errorsByUri = new Map(
    methods.map(({ name, page }) => [`/${name}`, page.errors ?? {}] as const),
  );
  totalErrorClasses += addDocumentedErrors(model, family, errorsByUri);

  const opCount = Object.values(model.shapes).filter((s: any) => s.type === "operation").length;
  if (opCount === 0) continue;
  writeModel(path.join(outDir, `${family.toLowerCase()}.json`), model);
  written++;
  totalOps += opCount;
}

console.log(
  `✅ ${written} Smithy models (${totalOps} operations, ${totalPaginated} cursor-paginated, ${totalErrorClasses} typed errors) → ${outDir}`,
);

await finalizeConvert({ root: rootDir });
