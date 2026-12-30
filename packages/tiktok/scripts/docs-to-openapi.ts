/**
 * docs-to-openapi -- the TikTok Open API v2 documentation pages -> one
 * OpenAPI 3.0.3 document.
 *
 * The spec mirror saves the structured HTML content of every Open API v2
 * reference page from `developers.tiktok.com` (see
 * `stacks/distilled-submodules/spec-repos/tiktok/fetch-specs.ts`).
 *
 * Each page is parsed generically from its HTML headings, tables, and code
 * blocks:
 *
 *   endpoints   every 2-column table containing `HTTP URL` and `HTTP method`
 *               whose URL starts with `https://open.tiktokapis.com/v2/`.
 *               Multi-endpoint pages (such as Batch Compliance APIs) are split
 *               at each Endpoint table. Pages with dynamic upload URLs
 *               (`send-video-file`) are handled by `src/upload.ts`.
 *   parameters  `Headers` tables are skipped (Authorization and Content-Type
 *               are sent by the protocol). `Query parameters` tables supply
 *               query parameters; if a page omits that table but its curl
 *               example passes query params (like `/v2/video/list/?fields=...`),
 *               those query params are extracted from the example URL.
 *   bodies      `Request body` / `Body` / `Body Parameters` tables supply the
 *               JSON or `application/x-www-form-urlencoded` / `multipart/form-data`
 *               body schema, resolving local and shared sub-object tables
 *               (`PostInfo`, `SourceInfo`, `RequestFilters`, `Video Object`,
 *               etc.) and falling back to example JSON when a sub-type has no
 *               dedicated table on the page.
 *   responses   `Response` / `Response body` tables supply the 200 JSON schema
 *               (or `application/octet-stream` for binary download endpoints).
 *               Where Display API docs type `data` as `map<string, T>`, the
 *               response example disambiguates whether `data` is `T` directly
 *               or wraps `T` under a single key (`{ user: User }`).
 *   merging     Multiple doc pages for the same `(method, path)` (the three
 *               OAuth grant pages on `POST /v2/oauth/token/`) are merged into
 *               one OpenAPI operation whose fields union all grant types.
 */

import * as fs from "node:fs";
import * as path from "node:path";

type Schema = Record<string, any>;

const API_ORIGIN = "https://open.tiktokapis.com";
const API_PREFIX = `${API_ORIGIN}/v2/`;

interface ManifestEntry {
  readonly section: string;
  readonly slug: string;
  readonly file: string;
  readonly title: string;
}

interface Manifest {
  readonly source: string;
  readonly pages: readonly ManifestEntry[];
}

interface MirroredDoc {
  readonly slug: string;
  readonly section: string;
  readonly title: string;
  readonly url: string;
  readonly content: string;
}

export interface DocsToOpenApiResult {
  readonly spec: Schema;
  readonly warnings: readonly string[];
}

// ---------------------------------------------------------------------------
// HTML parsing helpers
// ---------------------------------------------------------------------------

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

const decodeHtml = (text: string): string =>
  text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (whole, entity: string) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      return String.fromCodePoint(parseInt(entity.slice(2), 16));
    }
    if (entity.startsWith("#")) return String.fromCodePoint(parseInt(entity.slice(1), 10));
    return ENTITIES[entity.toLowerCase()] ?? whole;
  });

const stripHtml = (html: string): string =>
  decodeHtml(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n")
      .replace(/<\/li>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const stripInline = (html: string): string => stripHtml(html).replace(/\n+/g, " ").trim();

type Token =
  | { readonly kind: "heading"; readonly level: number; readonly text: string }
  | {
      readonly kind: "table";
      readonly headers: readonly string[];
      readonly rows: ReadonlyArray<readonly string[]>;
    }
  | { readonly kind: "code"; readonly text: string };

const tokenize = (html: string): Token[] => {
  const tokens: Token[] = [];
  const pattern =
    /<(h[1-6])[^>]*>([\s\S]*?)<\/\1>|<table[\s\S]*?<\/table>|<pre[^>]*>([\s\S]*?)<\/pre>/gi;
  for (const match of html.matchAll(pattern)) {
    if (match[1] !== undefined) {
      const level = Number(match[1].slice(1));
      const text = stripInline(match[2] ?? "");
      if (text !== "") tokens.push({ kind: "heading", level, text });
    } else if (match[3] !== undefined) {
      const text = decodeHtml(match[3].replace(/<[^>]+>/g, "")).trim();
      if (text !== "") tokens.push({ kind: "code", text });
    } else {
      const rows = [...match[0].matchAll(/<tr[\s\S]*?<\/tr>/gi)].map((tr) =>
        [...tr[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) => stripHtml(cell[1]!)),
      );
      const nonEmpty = rows.filter((r) => r.some((c) => c !== ""));
      if (nonEmpty.length >= 2) {
        tokens.push({
          kind: "table",
          headers: nonEmpty[0]!.map((h) => h.replace(/\n+/g, " ").trim()),
          rows: nonEmpty.slice(1),
        });
      }
    }
  }
  return tokens;
};

// ---------------------------------------------------------------------------
// Table classifiers
// ---------------------------------------------------------------------------

interface EndpointMeta {
  readonly url: string;
  readonly path: string;
  readonly method: string;
  readonly contentType: string;
  readonly noAuth: boolean;
}

const isEndpointTable = (
  headers: readonly string[],
  rows: ReadonlyArray<readonly string[]>,
): boolean => {
  const all = [headers, ...rows];
  return all.some((r) => r.length >= 2 && /^http\s*url$/i.test(r[0]!.trim()));
};

const parseEndpointTable = (
  headers: readonly string[],
  rows: ReadonlyArray<readonly string[]>,
): EndpointMeta | undefined => {
  const map = new Map<string, string>();
  for (const row of [headers, ...rows]) {
    if (row.length >= 2) {
      map.set(
        row[0]!.toLowerCase().replace(/\s+/g, " ").trim(),
        row[1]!.replace(/\n+/g, " ").trim(),
      );
    }
  }
  const rawUrl = map.get("http url") ?? "";
  const method = (map.get("http method") ?? "").toUpperCase();
  if (!rawUrl.startsWith(API_PREFIX) || !/^(GET|POST|PUT|PATCH|DELETE)$/.test(method)) {
    return undefined;
  }
  const url = rawUrl.split(/\s+/)[0]!;
  const parsed = new URL(url);
  const contentType = map.get("content type") ?? "";
  const scopes = (map.get("scopes") ?? map.get("scope") ?? "").toLowerCase();
  const noAuth = scopes === "none" || parsed.pathname.startsWith("/v2/oauth/");
  return {
    url: `${parsed.origin}${parsed.pathname}`,
    path: parsed.pathname,
    method,
    contentType,
    noAuth,
  };
};

interface FieldRow {
  readonly name: string;
  readonly type: string;
  readonly description: string;
  readonly required: boolean;
  readonly example: string;
}

const isFieldTable = (headers: readonly string[]): boolean => {
  if (headers.length < 2) return false;
  const h0 = headers[0]!.toLowerCase();
  const h1 = headers[1]!.toLowerCase();
  const nameCol = /^(field|field name|key|name|parameter|param)$/.test(h0);
  const typeCol = /^type$/.test(h1);
  return nameCol && typeCol;
};

const cleanFieldName = (raw: string): string =>
  raw
    .replace(/\n+/g, " ")
    .replace(/^["'`]+|["'`]+$/g, "")
    .replace(/\s+/g, "")
    .trim();

const parseRequired = (raw: string | undefined): boolean => {
  if (raw === undefined) return false;
  const v = raw.toLowerCase().trim();
  return v === "yes" || v === "true" || v === "required";
};

const parseFieldTable = (
  headers: readonly string[],
  rows: ReadonlyArray<readonly string[]>,
): FieldRow[] => {
  const lower = headers.map((h) => h.toLowerCase().trim());
  const descIdx = lower.findIndex((h) => h.startsWith("description"));
  const reqIdx = lower.findIndex((h) => h.startsWith("required"));
  const exIdx = lower.findIndex((h) => h.startsWith("example"));
  const out: FieldRow[] = [];
  for (const row of rows) {
    const name = cleanFieldName(row[0] ?? "");
    const type = (row[1] ?? "").replace(/\n+/g, " ").trim();
    if (name === "" || !/^[a-zA-Z0-9_.-]+$/.test(name)) continue;
    out.push({
      name,
      type,
      description: descIdx !== -1 ? (row[descIdx] ?? "").trim() : "",
      required: reqIdx !== -1 ? parseRequired(row[reqIdx]) : false,
      example: exIdx !== -1 ? (row[exIdx] ?? "").trim() : "",
    });
  }
  return out;
};

// ---------------------------------------------------------------------------
// Type normalization and schema construction
// ---------------------------------------------------------------------------

const normalizeTypeKey = (name: string): string =>
  name
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toLowerCase();

const tryParseJson = (text: string): unknown => {
  // Strip JS-style trailing commas that occasionally appear in TikTok doc examples.
  const cleaned = text.replace(/,\s*([}\]])/g, "$1").trim();
  if (cleaned === "" || (!cleaned.startsWith("{") && !cleaned.startsWith("["))) return undefined;
  try {
    return JSON.parse(cleaned);
  } catch {
    return undefined;
  }
};

const inferSchemaFromJson = (value: unknown): Schema => {
  if (value === null || value === undefined) return { type: "string" };
  if (typeof value === "boolean") return { type: "boolean" };
  if (typeof value === "number") {
    return Number.isInteger(value) ? { type: "integer" } : { type: "number" };
  }
  if (typeof value === "string") return { type: "string" };
  if (Array.isArray(value)) {
    return {
      type: "array",
      items: value.length > 0 ? inferSchemaFromJson(value[0]) : { type: "string" },
    };
  }
  if (typeof value === "object") {
    const properties: Record<string, Schema> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      properties[k] = inferSchemaFromJson(v);
    }
    return { type: "object", properties };
  }
  return { type: "string" };
};

/** Extract JSON body passed via `--data`, `--data-raw`, or `-d` in a curl snippet. */
const extractCurlJson = (codeBlocks: readonly string[]): Record<string, unknown> | undefined => {
  for (const code of codeBlocks) {
    const match = /(?:--data-raw|--data|-d)\s+'([\s\S]*?)'/.exec(code);
    if (match === null) continue;
    const parsed = tryParseJson(match[1]!);
    if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  }
  return undefined;
};

/** Extract query param names from curl URLs in Request code blocks. */
const extractCurlQueryParams = (codeBlocks: readonly string[]): string[] => {
  const names = new Set<string>();
  for (const code of codeBlocks) {
    const match = /https:\/\/open\.tiktokapis\.com\/v2\/[^\s'"`\\]+/.exec(code);
    if (match === null) continue;
    try {
      const parsed = new URL(match[0]!);
      for (const key of parsed.searchParams.keys()) {
        if (key !== "") names.add(key);
      }
    } catch {
      // ignore malformed URLs in prose snippets
    }
  }
  return [...names];
};

/** Extract the first success response JSON example (one with `"data"` or `"access_token"`). */
const extractSuccessResponseJson = (
  codeBlocks: readonly string[],
): Record<string, unknown> | undefined => {
  for (const code of codeBlocks) {
    const parsed = tryParseJson(code);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) continue;
    const obj = parsed as Record<string, unknown>;
    // Ignore error examples (e.g. `DownloadUserData` failure example with `error.code: "invalid_params"`).
    if (
      typeof obj.error === "object" &&
      obj.error !== null &&
      typeof (obj.error as Record<string, unknown>).code === "string" &&
      (obj.error as Record<string, unknown>).code !== "ok"
    ) {
      continue;
    }
    if (typeof obj.error === "string" && obj.error !== "") {
      continue;
    }
    if (
      "data" in obj ||
      "access_token" in obj ||
      (typeof obj.error === "object" &&
        obj.error !== null &&
        (obj.error as Record<string, unknown>).code === "ok")
    ) {
      return obj;
    }
  }
  return undefined;
};

/** Resolve a type string (`string`, `int64`, `list<Track>`, `map<string, list<DateCount>>`, `PostInfo`) into an OpenAPI schema. */
const resolveType = (
  rawType: string,
  lookup: (typeName: string) => Schema | undefined,
  visiting: Set<string>,
  exampleFallback?: unknown,
): Schema => {
  const t = rawType.replace(/\s+/g, " ").trim();
  const lower = t.toLowerCase();

  if (lower === "string" || lower === "text" || lower === "str") return { type: "string" };
  if (lower === "boolean" || lower === "bool") return { type: "boolean" };
  if (lower === "int" || lower === "int32" || lower === "i32" || lower === "integer") {
    return { type: "integer", format: "int32" };
  }
  if (lower === "int64" || lower === "i64" || lower === "long") {
    return { type: "integer", format: "int64" };
  }
  if (lower === "float" || lower === "double" || lower === "number") {
    return { type: "number" };
  }
  if (lower === "file") {
    return { type: "string", format: "binary" };
  }
  if (lower === "object" || lower === "struct" || lower === "json" || lower === "any") {
    if (exampleFallback !== undefined && typeof exampleFallback === "object") {
      return inferSchemaFromJson(exampleFallback);
    }
    return { type: "object", additionalProperties: true };
  }

  // list<T> / array<T> / List<T> / Array<T> / list [T]
  const listMatch = /^(?:list|array)\s*[<[](.+)[>\]]$/i.exec(t);
  if (listMatch !== null) {
    const itemFallback = Array.isArray(exampleFallback) ? exampleFallback[0] : undefined;
    return {
      type: "array",
      items: resolveType(listMatch[1]!, lookup, visiting, itemFallback),
    };
  }
  if (/^(?:list|array)$/i.test(lower)) {
    if (Array.isArray(exampleFallback)) return inferSchemaFromJson(exampleFallback);
    return { type: "array", items: { type: "string" } };
  }

  // map<K, V>
  const mapMatch = /^map\s*<\s*[^,]+\s*,\s*(.+)\s*>$/i.exec(t);
  if (mapMatch !== null) {
    const valueType = mapMatch[1]!.trim();
    const resolvedValue = resolveType(valueType, lookup, visiting);
    return {
      type: "object",
      additionalProperties: resolvedValue,
    };
  }

  // Named struct reference
  const key = normalizeTypeKey(t);
  if (key !== "" && !visiting.has(key)) {
    visiting.add(key);
    const found = lookup(t);
    visiting.delete(key);
    if (found !== undefined) return found;
  }

  // Fallback to example JSON if present (e.g. `VideoFilters` has no sub-table on `video/query`).
  if (exampleFallback !== undefined) {
    return inferSchemaFromJson(exampleFallback);
  }
  if (lower.includes("list") || lower.includes("array")) {
    return { type: "array", items: { type: "string" } };
  }
  return { type: "object", additionalProperties: true };
};

/** Extract referenced custom type names from a field's type string (ignoring primitives). */
const referencedTypes = (rawType: string): string[] => {
  const t = rawType.replace(/\s+/g, " ").trim();
  const listMatch = /^(?:list|array)\s*[<[](.+)[>\]]$/i.exec(t);
  if (listMatch !== null) return referencedTypes(listMatch[1]!);
  const mapMatch = /^map\s*<\s*[^,]+\s*,\s*(.+)\s*>$/i.exec(t);
  if (mapMatch !== null) return referencedTypes(mapMatch[1]!);
  const lower = t.toLowerCase();
  if (
    /^(string|text|str|boolean|bool|int|int32|i32|int64|i64|integer|long|float|double|number|file|object|struct|json|any|list|array)$/.test(
      lower,
    )
  ) {
    return [];
  }
  return [t];
};

const buildObjectSchema = (
  rows: readonly FieldRow[],
  lookup: (typeName: string) => Schema | undefined,
  visiting: Set<string>,
  options: {
    readonly includeRequired: boolean;
    readonly exampleObj?: Record<string, unknown>;
  },
): Schema => {
  const properties: Record<string, Schema> = {};
  const required: string[] = [];
  for (const row of rows) {
    const cellExample = tryParseJson(row.example);
    const exFallback =
      cellExample !== undefined
        ? cellExample
        : options.exampleObj !== undefined
          ? options.exampleObj[row.name]
          : undefined;
    const prop = resolveType(row.type, lookup, visiting, exFallback);
    const schema: Schema = {
      ...prop,
      ...(row.description !== "" ? { description: row.description } : {}),
    };
    properties[row.name] = schema;
    if (options.includeRequired && row.required) {
      required.push(row.name);
    }
  }
  return {
    type: "object",
    properties,
    ...(required.length > 0 ? { required } : {}),
  };
};

// ---------------------------------------------------------------------------
// Operation naming
// ---------------------------------------------------------------------------

const pascal = (segment: string): string =>
  segment
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

/**
 * Derive a deterministic camelCase operationId from the `/v2/...` path and
 * HTTP method:
 *   POST /v2/oauth/token/                      -> createOAuthToken
 *   POST /v2/oauth/revoke/                     -> revokeOAuthToken
 *   POST /v2/post/publish/creator_info/query/  -> queryCreatorInfo
 *   POST /v2/post/publish/video/init/          -> initVideoPublish
 *   POST /v2/post/publish/inbox/video/init/    -> initInboxVideoPublish
 *   POST /v2/post/publish/content/init/        -> initContentPublish
 *   POST /v2/post/publish/status/fetch/        -> fetchPublishStatus
 *   POST /v2/post/publish/cancel/              -> cancelPublish
 *   GET  /v2/post/publish/collab/post_list/    -> listCollabPosts
 *   GET  /v2/discovery/cml/trending_list/      -> getTrendingMusicList
 *   GET  /v2/user/info/                        -> getUserInfo
 *   POST /v2/video/list/                       -> listVideos
 *   POST /v2/video/query/                      -> queryVideos
 *   POST /v2/user/data/add/                    -> addUserDataRequest
 *   POST /v2/research/video/query/             -> queryResearchVideos
 *   POST /v2/research/adlib/ad/query/          -> queryCommercialAds
 */
const operationIdFor = (method: string, urlPath: string): string => {
  const segs = urlPath
    .replace(/^\/v2\/|\/$/g, "")
    .split("/")
    .filter(Boolean);
  const key = segs.join("/");

  // OAuth endpoints
  if (key === "oauth/token") return "createOAuthToken";
  if (key === "oauth/revoke") return "revokeOAuthToken";

  // Collab endpoints, named after their documentation pages
  if (key === "post/publish/collab/initiation_eligibility") return "checkCollabEligibility";
  if (key === "post/publish/check_username") return "checkInviteeUsername";
  if (key === "collab/invitation/status/get") return "getCollabInvitationStatus";
  if (key === "post/publish/collab/post_list") return "listCollabPosts";
  if (key === "post/publish/collab/post_list/leave") return "leaveCollaboration";
  if (key === "post/publish/collab/invitation") return "listPendingCollabInvitations";
  if (key === "post/publish/collab/invitation/respond") return "respondToCollabInvitation";

  // Content Posting endpoints
  if (segs[0] === "post" && segs[1] === "publish") {
    const rest = segs.slice(2);
    const last = rest.at(-1)!;
    const noun = rest.slice(0, -1).map(pascal).join("");
    if (last === "init") return `init${noun}Publish`;
    if (last === "fetch") return `fetchPublish${noun}`;
    if (last === "cancel") return "cancelPublish";
    if (last === "query") return `query${noun}`;
    return `${last}${noun}`;
  }

  // Commercial Music Library discovery
  if (key === "discovery/cml/trending_list") return "getTrendingMusicList";

  // Display API
  if (key === "user/info") return "getUserInfo";
  if (key === "video/list") return "listVideos";
  if (key === "video/query") return "queryVideos";

  // Data Portability API
  if (segs[0] === "user" && segs[1] === "data" && segs.length === 3) {
    const action = segs[2]!;
    return `${action}UserData`;
  }

  // Commercial Content API (under /v2/research/adlib/...)
  if (segs[0] === "research" && segs[1] === "adlib") {
    const rest = segs.slice(2);
    const last = rest.at(-1)!;
    const resource = rest.slice(0, -1).map(pascal).join("");
    if (last === "query") {
      const plural =
        resource.endsWith("s") || resource === "CommercialContent" ? resource : `${resource}s`;
      return `query${plural.startsWith("Commercial") ? plural : `Commercial${plural}`}`;
    }
    return `getCommercial${resource}${pascal(last)}`;
  }

  // Research API (/v2/research/...)
  if (segs[0] === "research") {
    const rest = segs.slice(1);
    const last = rest.at(-1)!;
    if (rest[0] === "tts") {
      const entity = pascal(rest[1]!);
      return `queryResearchShop${entity === "Shop" ? "Info" : `${entity}s`}`;
    }
    if (
      last === "query" ||
      last === "list" ||
      last === "create" ||
      last === "get" ||
      last === "download"
    ) {
      const middle = rest.slice(0, -1).map(pascal).join("");
      const plural =
        (last === "query" || last === "list") && !middle.endsWith("s") ? `${middle}s` : middle;
      return `${last}Research${plural}`;
    }
    if (last === "info") {
      return `queryResearch${rest.map(pascal).join("")}`;
    }
    return `listResearch${rest.map(pascal).join("")}`;
  }

  const verb = method === "GET" ? "get" : method === "DELETE" ? "delete" : "post";
  return `${verb}${segs.map(pascal).join("")}`;
};

// ---------------------------------------------------------------------------
// Endpoint block parsing
// ---------------------------------------------------------------------------

interface ParsedEndpoint {
  readonly meta: EndpointMeta;
  readonly summary: string;
  readonly docsUrl: string;
  readonly queryParams: Map<string, FieldRow>;
  readonly bodyRows: FieldRow[];
  readonly bodySchema: Schema | undefined;
  readonly bodyMediaType:
    | "application/json"
    | "application/x-www-form-urlencoded"
    | "multipart/form-data"
    | undefined;
  readonly responseSchema: Schema | undefined;
  readonly binaryResponse: boolean;
}

const splitEndpointBlocks = (
  doc: MirroredDoc,
  tokens: readonly Token[],
): Array<{ readonly title: string; readonly meta: EndpointMeta; readonly tokens: Token[] }> => {
  const endpointIndices: Array<{ index: number; meta: EndpointMeta; title: string }> = [];
  let lastHeading = doc.title;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]!;
    if (tok.kind === "heading") {
      if (!/^(endpoint|overview|request)$/i.test(tok.text)) {
        lastHeading = tok.text;
      }
      continue;
    }
    if (tok.kind === "table" && isEndpointTable(tok.headers, tok.rows)) {
      const meta = parseEndpointTable(tok.headers, tok.rows);
      if (meta !== undefined) {
        endpointIndices.push({
          index: i,
          meta,
          title: endpointIndices.length === 0 ? doc.title : lastHeading,
        });
      }
    }
  }
  return endpointIndices.map((ep, idx) => {
    const end = idx + 1 < endpointIndices.length ? endpointIndices[idx + 1]!.index : tokens.length;
    return {
      title: ep.title,
      meta: ep.meta,
      tokens: tokens.slice(ep.index + 1, end),
    };
  });
};

const parseEndpointBlock = (
  block: { readonly title: string; readonly meta: EndpointMeta; readonly tokens: readonly Token[] },
  docsUrl: string,
  globalTables: Map<string, readonly FieldRow[]>,
  warnings: string[],
): ParsedEndpoint => {
  const { meta, tokens } = block;

  // Split tokens into request phase and response phase.
  let responseStart = tokens.length;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]!;
    if (tok.kind === "heading" && /^response$/i.test(tok.text)) {
      responseStart = i + 1;
      break;
    }
  }
  let responseEnd = tokens.length;
  for (let i = responseStart; i < tokens.length; i++) {
    const tok = tokens[i]!;
    if (tok.kind === "heading" && tok.level <= 2 && /^(error codes?|related)$/i.test(tok.text)) {
      responseEnd = i;
      break;
    }
  }

  const reqTokens = tokens.slice(0, responseStart);
  const resTokens = tokens.slice(responseStart, responseEnd);

  // ---- Request phase ----
  const reqCode = reqTokens.filter((t) => t.kind === "code").map((t) => t.text);
  const curlJson = extractCurlJson(reqCode);
  const queryParams = new Map<string, FieldRow>();
  let bodyRows: FieldRow[] = [];
  const reqNamedTables = new Map<string, readonly FieldRow[]>();
  const reqUnnamedTables: Array<readonly FieldRow[]> = [];

  let currentHeading = "";
  let seenBodyTable = false;
  for (const tok of reqTokens) {
    if (tok.kind === "heading") {
      currentHeading = tok.text;
      continue;
    }
    if (tok.kind !== "table" || !isFieldTable(tok.headers)) continue;
    const rows = parseFieldTable(tok.headers, tok.rows);
    if (rows.length === 0) continue;

    if (/^headers?$/i.test(currentHeading)) {
      continue;
    }
    if (/^query\s*parameters?$/i.test(currentHeading)) {
      for (const row of rows) queryParams.set(row.name, row);
      continue;
    }
    if (/^(request\s*)?body(\s*parameters)?$/i.test(currentHeading)) {
      if (!seenBodyTable) {
        bodyRows = rows;
        seenBodyTable = true;
      } else {
        // Unnamed nested struct tables directly below Body (e.g. research/video/query).
        reqUnnamedTables.push(rows);
      }
      continue;
    }
    // Named sub-structure table (e.g. PostInfo, SourceInfo, RequestFilters, DateRange)
    const key = normalizeTypeKey(currentHeading);
    if (key !== "") reqNamedTables.set(key, rows);
  }

  // Bind any unnamed request sub-tables to referenced types in breadth-first order.
  if (reqUnnamedTables.length > 0) {
    const queue = bodyRows.flatMap((r) => referencedTypes(r.type));
    const bound = new Set<string>(reqNamedTables.keys());
    for (const unnamed of reqUnnamedTables) {
      let target: string | undefined;
      while (queue.length > 0) {
        const cand = queue.shift()!;
        const key = normalizeTypeKey(cand);
        if (key !== "" && !bound.has(key) && !globalTables.has(key)) {
          target = key;
          break;
        }
      }
      if (target !== undefined) {
        reqNamedTables.set(target, unnamed);
        bound.add(target);
        queue.push(...unnamed.flatMap((r) => referencedTypes(r.type)));
      }
    }
  }

  // Recover query parameters shown in curl examples when a page omits the Query Parameters table
  // (e.g. `/v2/video/list/?fields=...`).
  for (const paramName of extractCurlQueryParams(reqCode)) {
    if (!queryParams.has(paramName)) {
      queryParams.set(paramName, {
        name: paramName,
        type: "string",
        description: `Query parameter \`${paramName}\`.`,
        required: paramName === "fields",
        example: "",
      });
    }
  }

  const findReqTable = (typeName: string): readonly FieldRow[] | undefined => {
    const key = normalizeTypeKey(typeName);
    if (reqNamedTables.has(key)) return reqNamedTables.get(key);
    for (const [k, v] of reqNamedTables) {
      if (k === `${key}object` || `${k}object` === key) return v;
      if (k.endsWith(key) || key.endsWith(k)) return v;
    }
    return globalTables.get(key);
  };

  const lookupReq = (typeName: string): Schema | undefined => {
    const key = normalizeTypeKey(typeName);
    const rows = findReqTable(typeName);
    if (rows === undefined) return undefined;
    return buildObjectSchema(rows, lookupReq, new Set([key]), {
      includeRequired: true,
    });
  };

  let bodyMediaType: ParsedEndpoint["bodyMediaType"];
  let bodySchema: Schema | undefined;
  if (bodyRows.length > 0) {
    const hasFileField = bodyRows.some((r) => r.type.toLowerCase() === "file");
    bodyMediaType = hasFileField
      ? "multipart/form-data"
      : /x-www-form-urlencoded/i.test(meta.contentType)
        ? "application/x-www-form-urlencoded"
        : "application/json";
    bodySchema = buildObjectSchema(bodyRows, lookupReq, new Set<string>(), {
      includeRequired: true,
      exampleObj: curlJson,
    });
  }

  // ---- Response phase ----
  const resCode = resTokens.filter((t) => t.kind === "code").map((t) => t.text);
  const responseExample = extractSuccessResponseJson(resCode);
  let resRootRows: FieldRow[] = [];
  const resNamedTables = new Map<string, readonly FieldRow[]>();
  const resUnnamedTables: Array<readonly FieldRow[]> = [];

  let resHeading = "";
  let seenResRoot = false;
  for (const tok of resTokens) {
    if (tok.kind === "heading") {
      resHeading = tok.text;
      continue;
    }
    if (tok.kind !== "table" || !isFieldTable(tok.headers)) continue;
    const rows = parseFieldTable(tok.headers, tok.rows);
    if (rows.length === 0) continue;

    if (!seenResRoot && (resHeading === "" || /^(response\s*)?body$/i.test(resHeading))) {
      resRootRows = rows;
      seenResRoot = true;
      continue;
    }
    const key = normalizeTypeKey(resHeading);
    if (
      key !== "" &&
      !resNamedTables.has(key) &&
      !/^(response\s*)?body|data structures$/i.test(resHeading)
    ) {
      resNamedTables.set(key, rows);
    } else {
      resUnnamedTables.push(rows);
    }
  }

  // Bind unnamed response sub-tables to referenced types in breadth-first order.
  if (resUnnamedTables.length > 0) {
    const queue = [
      ...resRootRows.flatMap((r) => referencedTypes(r.type)),
      ...[...resNamedTables.values()].flatMap((rows) =>
        rows.flatMap((r) => referencedTypes(r.type)),
      ),
    ];
    const bound = new Set<string>(resNamedTables.keys());
    for (const unnamed of resUnnamedTables) {
      let target: string | undefined;
      while (queue.length > 0) {
        const cand = queue.shift()!;
        const key = normalizeTypeKey(cand);
        if (key !== "" && !bound.has(key)) {
          target = key;
          break;
        }
      }
      if (target !== undefined) {
        resNamedTables.set(target, unnamed);
        bound.add(target);
        queue.push(...unnamed.flatMap((r) => referencedTypes(r.type)));
      }
    }
  }

  // Fuzzy alias match for minor doc naming mismatches (e.g. `AdDetailData` vs `GetAdDetailData`,
  // `Review Info Object` vs `Product Info Object` typo on `research/tts/review`, `Video` vs `Video Object`,
  // `UserInfo` vs `User Info Object`, `ErrorStruct` / `ErrorStructV2` / `Error Object`).
  const findResTable = (typeName: string): readonly FieldRow[] | undefined => {
    const key = normalizeTypeKey(typeName);
    if (resNamedTables.has(key)) return resNamedTables.get(key);
    for (const [k, v] of resNamedTables) {
      if (k === `${key}object` || `${k}object` === key) return v;
      if (k.endsWith(key) || key.endsWith(k)) return v;
    }
    if (globalTables.has(key)) return globalTables.get(key);
    for (const [k, v] of globalTables) {
      if (k === `${key}object` || `${k}object` === key) return v;
    }
    if (key.includes("error")) return globalTables.get("errorstruct");
    // If the page has exactly one named non-error response table and this is `data`'s type, use it.
    if (resNamedTables.size === 1) {
      const [onlyKey, onlyVal] = [...resNamedTables.entries()][0]!;
      if (!onlyKey.includes("error")) return onlyVal;
    }
    return undefined;
  };

  const lookupRes = (typeName: string): Schema | undefined => {
    const key = normalizeTypeKey(typeName);
    const rows = findResTable(typeName);
    if (rows === undefined) return undefined;
    return buildObjectSchema(rows, lookupRes, new Set([key]), {
      includeRequired: false,
    });
  };

  let binaryResponse = false;
  let responseSchema: Schema | undefined;

  if (resRootRows.length > 0) {
    // Handle Display API quirk where `data` is documented as `map<string, T>` while the
    // wire response is either `{ data: T }` or `{ data: { user: T } }`.
    const adjustedRows = resRootRows.map((row) => {
      if (row.name !== "data") return row;
      const mapMatch = /^map\s*<\s*string\s*,\s*(.+)\s*>$/i.exec(row.type);
      if (mapMatch === null) return row;
      return { ...row, type: mapMatch[1]!.trim(), _wasMap: true };
    });

    const properties: Record<string, Schema> = {};
    for (const row of adjustedRows) {
      const exData = responseExample?.[row.name];
      let prop: Schema;
      if ("_wasMap" in row && row._wasMap) {
        const inner = resolveType(row.type, lookupRes, new Set<string>());
        const innerProps = Object.keys(inner.properties ?? {});
        if (exData !== null && typeof exData === "object" && !Array.isArray(exData)) {
          const exKeys = Object.keys(exData as Record<string, unknown>);
          // e.g. `/v2/user/info/`: `data` is `{ user: UserObject }`
          if (
            exKeys.length === 1 &&
            !innerProps.includes(exKeys[0]!) &&
            typeof (exData as Record<string, unknown>)[exKeys[0]!] === "object"
          ) {
            prop = {
              type: "object",
              properties: { [exKeys[0]!]: inner },
            };
          } else {
            prop = inner;
          }
        } else {
          prop = inner;
        }
      } else {
        prop = resolveType(row.type, lookupRes, new Set<string>(), exData);
      }
      properties[row.name] = {
        ...prop,
        ...(row.description !== "" ? { description: row.description } : {}),
      };
    }
    responseSchema = { type: "object", properties };
  } else if (responseExample !== undefined) {
    responseSchema = inferSchemaFromJson(responseExample);
  } else if (meta.path.endsWith("/download/")) {
    binaryResponse = true;
  } else if (meta.path === "/v2/oauth/revoke/") {
    responseSchema = { type: "object", properties: {} };
  } else {
    warnings.push(`${meta.method} ${meta.path}: no response table or JSON example found`);
    responseSchema = { type: "object", properties: {} };
  }

  return {
    meta,
    summary: block.title,
    docsUrl,
    queryParams,
    bodyRows,
    bodySchema,
    bodyMediaType,
    responseSchema,
    binaryResponse,
  };
};

// ---------------------------------------------------------------------------
// Merge multiple pages sharing (method, path), e.g. POST /v2/oauth/token/
// ---------------------------------------------------------------------------

const mergeObjectSchemas = (a: Schema, b: Schema): Schema => {
  const properties: Record<string, Schema> = { ...a.properties };
  for (const [key, value] of Object.entries<Schema>(b.properties ?? {})) {
    if (!(key in properties)) properties[key] = value;
  }
  const reqA = new Set<string>(a.required ?? []);
  const reqB = new Set<string>(b.required ?? []);
  const required = [...reqA].filter((k) => reqB.has(k));
  return {
    type: "object",
    properties,
    ...(required.length > 0 ? { required } : {}),
  };
};

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

export const docsToOpenApi = (specsDir: string): DocsToOpenApiResult => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(specsDir, "_manifest.json"), "utf8"),
  ) as Manifest;

  const docs = manifest.pages.map(
    (entry) => JSON.parse(fs.readFileSync(path.join(specsDir, entry.file), "utf8")) as MirroredDoc,
  );

  // Pass 1: collect shared global entity tables from non-endpoint reference pages
  // (`Video Object`, `Error Handling`, etc.).
  const globalTables = new Map<string, readonly FieldRow[]>();
  const tokenizedDocs = docs.map((doc) => ({ doc, tokens: tokenize(doc.content) }));

  for (const { doc, tokens } of tokenizedDocs) {
    // OAuth error handling documents `{ error, error_description, log_id }`,
    // whereas every v2 API endpoint uses `{ code, message, log_id }`.
    if (doc.slug === "oauth-error-handling") continue;
    const blocks = splitEndpointBlocks(doc, tokens);
    if (blocks.length > 0) continue;
    let heading = doc.title;
    for (const tok of tokens) {
      if (tok.kind === "heading") {
        heading = tok.text;
        continue;
      }
      if (tok.kind === "table" && isFieldTable(tok.headers)) {
        const rows = parseFieldTable(tok.headers, tok.rows);
        if (rows.length > 0) {
          const key = normalizeTypeKey(heading);
          if (key !== "" && !globalTables.has(key)) globalTables.set(key, rows);
        }
      }
    }
  }
  // Ensure `ErrorObject` and `ErrorStructV2` resolve to `ErrorStruct`.
  const errorStruct = globalTables.get("errorstruct");
  if (errorStruct !== undefined) {
    globalTables.set("errorobject", errorStruct);
    globalTables.set("errorstructv2", errorStruct);
  }
  const videoObject = globalTables.get("videoobject");
  if (videoObject !== undefined) {
    globalTables.set("video", videoObject);
  }

  // Pass 2: parse every endpoint block and merge any duplicate (method, path) pages.
  const warnings: string[] = [];
  const merged = new Map<string, ParsedEndpoint>();

  for (const { doc, tokens } of tokenizedDocs) {
    // OAuth error handling documents `{ error, error_description, log_id }`,
    // whereas every v2 API endpoint uses `{ code, message, log_id }`.
    if (doc.slug === "oauth-error-handling") continue;
    const blocks = splitEndpointBlocks(doc, tokens);
    for (const block of blocks) {
      const parsed = parseEndpointBlock(block, doc.url, globalTables, warnings);
      const key = `${parsed.meta.method} ${parsed.meta.path}`;
      const existing = merged.get(key);
      if (existing === undefined) {
        merged.set(key, parsed);
      } else {
        for (const [qName, qRow] of parsed.queryParams) {
          if (!existing.queryParams.has(qName)) existing.queryParams.set(qName, qRow);
        }
        const mergedBody =
          existing.bodySchema && parsed.bodySchema
            ? mergeObjectSchemas(existing.bodySchema, parsed.bodySchema)
            : (existing.bodySchema ?? parsed.bodySchema);
        const mergedRes =
          existing.responseSchema && parsed.responseSchema
            ? mergeObjectSchemas(existing.responseSchema, parsed.responseSchema)
            : (existing.responseSchema ?? parsed.responseSchema);
        merged.set(key, {
          ...existing,
          summary:
            parsed.meta.path === "/v2/oauth/token/"
              ? "Obtain or refresh an OAuth 2.0 access token"
              : existing.summary,
          bodySchema: mergedBody,
          responseSchema: mergedRes,
        });
      }
    }
  }

  // Pass 3: emit OpenAPI 3.0.3 document.
  const paths: Record<string, Record<string, Schema>> = {};
  const usedIds = new Set<string>();

  for (const ep of [...merged.values()].sort((a, b) => a.meta.path.localeCompare(b.meta.path))) {
    const operationId = operationIdFor(ep.meta.method, ep.meta.path);
    if (usedIds.has(operationId)) {
      throw new Error(
        `docs-to-openapi: duplicate operationId "${operationId}" for ${ep.meta.path}`,
      );
    }
    usedIds.add(operationId);

    const parameters = [...ep.queryParams.values()].map((q) => ({
      name: q.name,
      in: "query",
      required: q.required,
      ...(q.description !== "" ? { description: q.description } : {}),
      schema: resolveType(q.type, () => undefined, new Set<string>()),
    }));

    const requestBody =
      ep.bodySchema !== undefined && ep.bodyMediaType !== undefined
        ? {
            required: true,
            content: {
              [ep.bodyMediaType]: {
                schema: ep.bodySchema,
              },
            },
          }
        : undefined;

    const responses: Record<string, Schema> = ep.binaryResponse
      ? {
          "200": {
            description: "Binary file download",
            content: {
              "application/octet-stream": {
                schema: { type: "string", format: "binary" },
              },
            },
          },
        }
      : {
          "200": {
            description: "Successful response",
            content: {
              "application/json": {
                schema: ep.responseSchema ?? { type: "object", properties: {} },
              },
            },
          },
        };

    const operation: Schema = {
      operationId,
      summary: ep.summary,
      externalDocs: { url: ep.docsUrl },
      ...(ep.meta.noAuth ? { security: [] } : {}),
      ...(parameters.length > 0 ? { parameters } : {}),
      ...(requestBody !== undefined ? { requestBody } : {}),
      responses,
    };

    (paths[ep.meta.path] ??= {})[ep.meta.method.toLowerCase()] = operation;
  }

  return {
    spec: {
      openapi: "3.0.3",
      info: {
        title: "TikTok Open API v2",
        version: "2.0",
        description: `Generated from the TikTok Open API v2 documentation at ${manifest.source}`,
      },
      servers: [{ url: API_ORIGIN }],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: "http",
            scheme: "bearer",
          },
        },
      },
      security: [{ bearerAuth: [] }],
      paths,
    },
    warnings,
  };
};
