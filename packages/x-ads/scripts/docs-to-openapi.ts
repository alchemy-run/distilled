/**
 * docs-to-openapi -- the X Ads API v12 documentation pages -> one OpenAPI 3.1
 * document.
 *
 * The spec mirror saves the Markdown twin of every Mintlify page listed in
 * https://docs.x.com/x-ads-api/llms.txt (see
 * stacks/distilled-submodules/spec-repos/x-ads/fetch-specs.ts).
 *
 * This converter reads every documented endpoint across:
 *   - campaign-management/reference.md
 *   - creatives/reference.md
 *   - audiences/reference.md
 *   - catalog-management/reference.md
 *   - lead-generation/reference.md
 *   - analytics.md (synchronous, reach, active entities, and async jobs)
 *   - measurement/app-conversions.md
 *   - measurement/mobile-conversions.md
 *   - measurement/web-conversions.md
 *
 * Parameters in X Ads API v12 travel on the query string by default (for GET,
 * POST, PUT and DELETE), except endpoints that explicitly take a JSON body
 * (`application/json`, e.g. batch endpoints, custom audience user uploads,
 * cards, lead forms, ad exports, product catalog items, and conversion events).
 * Comma-separated list query parameters are modeled as string arrays so
 * `scripts/convert.ts` stamps `CommaDelimited` on them.
 */

import * as fs from "node:fs";
import * as path from "node:path";

type Schema = Record<string, any>;
type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

export interface DocsToOpenApiResult {
  readonly spec: Schema;
  readonly warnings: readonly string[];
}

interface ParsedParam {
  readonly name: string;
  readonly rawType: string;
  readonly required: boolean;
  readonly description: string;
  readonly enumValues?: readonly string[];
  readonly commaSeparated: boolean;
}

interface RawEndpoint {
  readonly source: string;
  readonly method: HttpMethod;
  readonly path: string;
  readonly sandboxOnly: boolean;
  readonly summary: string;
  readonly description: string;
  readonly lines: readonly string[];
}

const ENDPOINT_PAGES = [
  "campaign-management/reference",
  "creatives/reference",
  "audiences/reference",
  "catalog-management/reference",
  "lead-generation/reference",
  "analytics",
  "measurement/app-conversions",
  "measurement/mobile-conversions",
  "measurement/web-conversions",
] as const;

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

const decodeHtml = (text: string): string =>
  text
    .replace(/\u00a0/g, " ")
    .replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (whole, entity: string) => {
      if (entity.startsWith("#x") || entity.startsWith("#X")) {
        return String.fromCodePoint(parseInt(entity.slice(2), 16));
      }
      if (entity.startsWith("#")) return String.fromCodePoint(parseInt(entity.slice(1), 10));
      return ENTITIES[entity.toLowerCase()] ?? whole;
    });

const unescapeMd = (text: string): string =>
  decodeHtml(text)
    .replace(/\\([_*[\]()\\])/g, "$1")
    .trim();

const stripPermalink = (heading: string): string =>
  heading.replace(/\[\]\(#[^)]*\)\s*$/, "").trim();

const isResourceUrlLine = (line: string): boolean =>
  /^(?:#{2,6}\s+|\*\*)Resource URL/i.test(line.trim());

const isExampleRequestLine = (line: string): boolean =>
  /^(?:#{2,6}\s+|\*\*)Example [Rr]equest/i.test(line.trim());

const isExampleResponseLine = (line: string): boolean =>
  /^(?:#{2,6}\s+|\*\*)Example [Rr]esponse/i.test(line.trim());

const extractAdsApiUrl = (
  line: string,
): { readonly path: string; readonly sandbox: boolean } | undefined => {
  const m = line.match(/https:\/\/(ads-api(?:-sandbox)?)\.x\.com(?:\/\d+)?(\/[^\s`"<>?)]+)/);
  if (!m) return undefined;
  return {
    sandbox: m[1] === "ads-api-sandbox",
    path: normalizePath(m[2]!),
  };
};

const normalizePath = (raw: string): string => {
  let p = unescapeMd(raw)
    .replace(/^https?:\/\/ads-api(?:-sandbox)?\.x\.com(?:\/\d+)?/i, "")
    .replace(/^version\//i, "/")
    .split("?")[0]!
    .replace(/\/+$/, "");
  if (!p.startsWith("/")) p = `/${p}`;
  // Convert :param_name to {param_name}
  p = p.replace(/:([a-zA-Z0-9_]+)/g, "{$1}");
  // Normalize literal example numeric card id in creatives/reference.md
  p = p.replace(/\/cards\/\d+$/, "/cards/{card_id}");
  return p;
};

const pathParamsOf = (normalizedPath: string): string[] =>
  [...normalizedPath.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]!);

// ---------------------------------------------------------------------------
// Tolerant JSON parsing for Mintlify doc examples
// ---------------------------------------------------------------------------

const cleanExampleJson = (raw: string): string => {
  let text = raw.replace(/\u00a0/g, " ").trim();
  // Strip /* ... */ comments
  text = text.replace(/\/\*[\s\S]*?\*\//g, "");
  // Strip // line comments outside of strings
  text = text
    .split("\n")
    .map((line) => {
      let inStr = false;
      let escaped = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i]!;
        if (escaped) {
          escaped = false;
          continue;
        }
        if (ch === "\\" && inStr) {
          escaped = true;
          continue;
        }
        if (ch === '"') {
          inStr = !inStr;
          continue;
        }
        if (!inStr && ch === "/" && line[i + 1] === "/") {
          return line.slice(0, i);
        }
      }
      return line;
    })
    .join("\n");
  // Fix missing comma between adjacent JSON properties (e.g. mobile-conversions.md)
  text = text.replace(/(["\d\]}]|true|false|null)[ \t]*\n([ \t]*"[^"]+"\s*:)/g, "$1,\n$2");
  // Remove trailing commas before } or ]
  text = text.replace(/,(\s*[}\]])/g, "$1");
  return text.trim();
};

const tryParseJson = (raw: string): unknown => {
  const cleaned = cleanExampleJson(raw);
  if (!cleaned.startsWith("{") && !cleaned.startsWith("[")) return undefined;
  if (cleaned.includes("...")) return undefined;
  try {
    return JSON.parse(cleaned);
  } catch {
    return undefined;
  }
};

// ---------------------------------------------------------------------------
// Schema inference from JSON examples
// ---------------------------------------------------------------------------

const inferNullableTypeByName = (key: string): Schema => {
  if (
    /(?:_micro|_count|_days|_cap|_length|_impressions|_clicks|_views|_likes|_replies|_retweets|_follows|_engagements|_reach|_frequency|_seconds|_epoch|_timestamp|_size|_width|_height|_duration|_version)$/.test(
      key,
    )
  ) {
    return { type: "number", nullable: true };
  }
  if (
    /^(?:name|description|url|color|size|brand|gender|gtin|mpn|country|platform|segment|currency|timezone|locale|title|subtitle|text|message|status|code|type|category|label)$/.test(
      key,
    ) ||
    /(?:_at|_time|_url|_id|_ids|_str|_name|_key|_uri|_code|_type|_status|_link|_number|_cursor|_currency|_description|_date|_label_\d+|_handle|_email|_phone|_address|_reason|_format)$/.test(
      key,
    )
  ) {
    return { type: "string", nullable: true };
  }
  if (
    /^(?:is_|has_|with_|can_|deleted|servable|paused|optional|enabled|active|standard_delivery)/.test(
      key,
    )
  ) {
    return { type: "boolean", nullable: true };
  }
  return { nullable: true };
};

const mergeSchemas = (a: Schema, b: Schema): Schema => {
  if (a === b) return a;
  const nullable = a.nullable === true || b.nullable === true;
  if (a.type === undefined && b.type !== undefined) {
    return nullable ? { ...b, nullable: true } : b;
  }
  if (b.type === undefined && a.type !== undefined) {
    return nullable ? { ...a, nullable: true } : a;
  }
  if (a.type === "integer" && b.type === "number") {
    return nullable ? { type: "number", nullable: true } : { type: "number" };
  }
  if (a.type === "number" && b.type === "integer") {
    return nullable ? { type: "number", nullable: true } : { type: "number" };
  }
  if (a.type !== b.type) {
    return nullable ? { nullable: true } : {};
  }
  if (a.type === "object" && b.type === "object") {
    if (a.additionalProperties === true || b.additionalProperties === true) {
      return nullable
        ? { type: "object", additionalProperties: true, nullable: true }
        : { type: "object", additionalProperties: true };
    }
    const props: Record<string, Schema> = { ...a.properties };
    for (const [k, v] of Object.entries<Schema>(b.properties ?? {})) {
      props[k] = k in props ? mergeSchemas(props[k]!, v) : v;
    }
    return nullable
      ? { type: "object", properties: props, nullable: true }
      : { type: "object", properties: props };
  }
  if (a.type === "array" && b.type === "array") {
    const items = mergeSchemas(a.items ?? {}, b.items ?? {});
    return nullable ? { type: "array", items, nullable: true } : { type: "array", items };
  }
  return nullable ? { ...a, nullable: true } : a;
};

const inferSchemaFromValue = (value: unknown, key = "", depth = 0): Schema => {
  if (value === null) return inferNullableTypeByName(key);
  if (typeof value === "string") return { type: "string" };
  if (typeof value === "boolean") return { type: "boolean" };
  if (typeof value === "number") {
    return Number.isInteger(value) ? { type: "integer" } : { type: "number" };
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return { type: "array", items: {} };
    let itemSchema = inferSchemaFromValue(value[0], key, depth + 1);
    for (let i = 1; i < value.length; i++) {
      itemSchema = mergeSchemas(itemSchema, inferSchemaFromValue(value[i], key, depth + 1));
    }
    return { type: "array", items: itemSchema };
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return { type: "object", additionalProperties: true };
    // Top-level `request` echoes arbitrary caller params whose types vary per request.
    if (depth === 1 && key === "request") {
      return { type: "object", additionalProperties: true };
    }
    // Analytics `metrics` maps dynamic metric names to `number[] | null` (or nested objects for conversions).
    if (key === "metrics") {
      return { type: "object", additionalProperties: true };
    }
    const properties: Record<string, Schema> = {};
    for (const [k, v] of entries) {
      properties[k] = inferSchemaFromValue(v, k, depth + 1);
    }
    return { type: "object", properties };
  }
  return {};
};

// ---------------------------------------------------------------------------
// Endpoint extraction from Markdown
// ---------------------------------------------------------------------------

const inferMethodFromLines = (lines: readonly string[], description: string): HttpMethod => {
  for (let i = 0; i < lines.length; i++) {
    if (!isExampleRequestLine(lines[i]!)) continue;
    for (let j = i + 1; j < Math.min(i + 16, lines.length); j++) {
      const l = lines[j]!;
      if (isExampleResponseLine(l)) break;
      const m = l.match(/\b(GET|POST|PUT|DELETE|PATCH)\s+(?:['"][^'"]+['"]\s+)?https?:\/\//);
      if (m) return m[1] as HttpMethod;
      const curl = l.match(/(?:curl|twurl)\s+.*?-X\s+(GET|POST|PUT|DELETE|PATCH)\b/);
      if (curl) return curl[1] as HttpMethod;
    }
  }
  if (/^delete\b/i.test(description)) return "DELETE";
  if (/^update\b/i.test(description)) return "PUT";
  if (/^(create|add|send|submit|record)\b/i.test(description)) return "POST";
  return "GET";
};

const extractEndpointsFromStandardPage = (page: string, markdown: string): RawEndpoint[] => {
  const lines = markdown.split("\n");
  const endpoints: RawEndpoint[] = [];

  interface Draft {
    method?: HttpMethod;
    headingPath?: string;
    resourcePath?: string;
    sandboxOnly: boolean;
    lines: string[];
  }

  let current: Draft | undefined;
  let inFence = false;
  let pendingProse: string[] = [];

  const flush = () => {
    if (!current) return;
    const rawPath = current.resourcePath ?? current.headingPath;
    if (rawPath) {
      const summaryLines = current.lines
        .map((l) => l.trim())
        .filter(
          (l) =>
            l !== "" &&
            !l.startsWith("#") &&
            !l.startsWith("```") &&
            !l.startsWith(">") &&
            !l.startsWith("Run in Postman") &&
            !l.startsWith("[Run in Postman") &&
            !isResourceUrlLine(l) &&
            !l.startsWith("`https://"),
        );
      const summary = unescapeMd(summaryLines[0] ?? "").slice(0, 240);
      const method = current.method ?? inferMethodFromLines(current.lines, summary);
      endpoints.push({
        source: page,
        method,
        path: normalizePath(rawPath),
        sandboxOnly: current.sandboxOnly,
        summary,
        description: summary,
        lines: current.lines,
      });
    }
    current = undefined;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.trim().startsWith("```")) {
      inFence = !inFence;
      if (current) current.lines.push(line);
      else pendingProse = [];
      continue;
    }
    if (inFence) {
      if (current) current.lines.push(line);
      continue;
    }

    // Explicit endpoint heading: ### or #### METHOD path
    const headingMatch = /^#{3,4}\s+(GET|POST|PUT|DELETE|PATCH)\s+(.+)$/.exec(line.trim());
    if (headingMatch) {
      flush();
      pendingProse = [];
      const rawPath = unescapeMd(stripPermalink(headingMatch[2]!));
      current = {
        method: headingMatch[1] as HttpMethod,
        headingPath: rawPath,
        sandboxOnly: false,
        lines: [],
      };
      continue;
    }

    // Section group heading (## or ###) that is NOT "Resource URL", "Parameters", "Example Request", "Example Response"
    if (
      /^#{2,3}\s+/.test(line.trim()) &&
      !isResourceUrlLine(line) &&
      !isExampleRequestLine(line) &&
      !isExampleResponseLine(line) &&
      !/^#{2,3}\s+Parameters\b/i.test(line.trim())
    ) {
      flush();
      pendingProse = [];
      continue;
    }

    // Resource URL marker
    if (isResourceUrlLine(line)) {
      // Look ahead for the actual URL
      let found: { path: string; sandbox: boolean } | undefined;
      for (let j = i + 1; j < Math.min(i + 6, lines.length); j++) {
        found = extractAdsApiUrl(lines[j]!);
        if (found) break;
      }
      if (!found) {
        if (current) current.lines.push(line);
        continue;
      }

      // If there is already a current endpoint with a resource URL, split a new implicit endpoint!
      if (!current || current.resourcePath !== undefined) {
        // Pull trailing prose lines from the end of `current.lines` (after last code fence) into the new endpoint
        let intro: string[] = [];
        if (current) {
          let lastFence = -1;
          for (let k = current.lines.length - 1; k >= 0; k--) {
            if (current.lines[k]!.trim().startsWith("```")) {
              lastFence = k;
              break;
            }
          }
          if (lastFence !== -1) {
            intro = current.lines.slice(lastFence + 1);
            current.lines = current.lines.slice(0, lastFence + 1);
          }
          flush();
        } else {
          intro = pendingProse;
          pendingProse = [];
        }
        current = {
          resourcePath: found.path,
          sandboxOnly: found.sandbox,
          lines: [...intro, line],
        };
      } else {
        current.resourcePath = found.path;
        current.sandboxOnly = found.sandbox;
        current.lines.push(line);
      }
      continue;
    }

    if (current) {
      current.lines.push(line);
    } else {
      pendingProse.push(line);
      if (pendingProse.length > 20) pendingProse.shift();
    }
  }
  flush();
  return endpoints;
};

/**
 * Extract the Asynchronous Analytics job endpoints (`POST` and `GET`
 * `/stats/jobs/accounts/{account_id}`) from the `### Asynchronous Analytics`
 * section of `analytics.md`.
 */
const extractAsyncAnalyticsEndpoints = (markdown: string): RawEndpoint[] => {
  const start = markdown.indexOf("### Asynchronous Analytics");
  if (start === -1) return [];
  const nextSection = markdown.indexOf("\n### Reach and Average Frequency", start);
  const section = nextSection === -1 ? markdown.slice(start) : markdown.slice(start, nextSection);

  // Extract JSON code blocks in order:
  //   block 0: POST stats/jobs/accounts/:account_id response
  //   block 1: GET stats/jobs/accounts/:account_id response
  const jsonBlocks: string[] = [];
  const fenceRe = /```json[^\n]*\n([\s\S]*?)```/g;
  for (const m of section.matchAll(fenceRe)) {
    jsonBlocks.push(m[1]!);
  }
  if (jsonBlocks.length < 2) return [];

  const postLines = [
    "Create an asynchronous analytics job for the current account. Supports date ranges up to 90 days (45 days when segmented) and segmentation.",
    "**Resource URL**",
    "`https://ads-api.x.com/12/stats/jobs/accounts/:account_id`",
    "**account\\_id** `string` *required*",
    "The identifier for the leveraged account.",
    "**entity** `enum` *required*",
    "The entity type to retrieve data for. Possible values: `ACCOUNT`, `CAMPAIGN`, `FUNDING_INSTRUMENT`, `LINE_ITEM`, `PROMOTED_ACCOUNT`, `PROMOTED_TWEET`, `MEDIA_CREATIVE`",
    "**entity\\_ids** `string` *required*",
    "Specify a comma-separated list of up to 20 entity IDs to retrieve data for.",
    "**start\\_time** `string` *required*",
    "Start time in ISO 8601 format (whole hours).",
    "**end\\_time** `string` *required*",
    "Exclusive end time in ISO 8601 format (whole hours).",
    "**granularity** `enum` *required*",
    "Level of aggregation. Possible values: `DAY`, `HOUR`, `TOTAL`",
    "**metric\\_groups** `enum` *required*",
    "Specify a comma-separated list of metric groups. Possible values: `BILLING`, `ENGAGEMENT`, `LIFE_TIME_VALUE_MOBILE_CONVERSION`, `MOBILE_CONVERSION`, `VIDEO`, `WEB_CONVERSION`",
    "**placement** `enum` *required*",
    "Placement scope. Possible values: `ALL_ON_TWITTER`, `PUBLISHER_NETWORK`, `SPOTLIGHT`, `TREND`",
    "**segmentation\\_type** `enum`",
    "Optional segmentation dimension for async analytics.",
    "**country** `string`",
    "Optional ISO country code filter when segmenting by location.",
    "**platform** `string`",
    "Optional platform filter when segmenting by platform.",
    "**Example Request**",
    "`POST https://ads-api.x.com/12/stats/jobs/accounts/18ce54d4x5t?entity=LINE_ITEM&entity_ids=el32n&start_time=2026-03-12T00:00:00Z&end_time=2026-03-20T00:00:00Z&granularity=TOTAL&placement=ALL_ON_TWITTER&metric_groups=ENGAGEMENT`",
    "**Example Response**",
    "```json",
    jsonBlocks[0]!,
    "```",
  ];

  const getLines = [
    "Retrieve status and download URLs for asynchronous analytics jobs belonging to the current account.",
    "**Resource URL**",
    "`https://ads-api.x.com/12/stats/jobs/accounts/:account_id`",
    "**account\\_id** `string` *required*",
    "The identifier for the leveraged account.",
    "**job\\_ids** `string`",
    "Specify a comma-separated list of up to 200 job IDs to check.",
    "**count** `int` (default: 200)",
    "Number of records to return per page.",
    "**cursor** `string`",
    "Specifies a cursor to get the next page of results.",
    "**Example Request**",
    "`GET https://ads-api.x.com/12/stats/jobs/accounts/18ce54d4x5t?job_ids=1120829647711653888`",
    "**Example Response**",
    "```json",
    jsonBlocks[1]!,
    "```",
  ];

  return [
    {
      source: "analytics",
      method: "POST",
      path: "/stats/jobs/accounts/{account_id}",
      sandboxOnly: false,
      summary: "Create an asynchronous analytics job for the current account.",
      description:
        "Create an asynchronous analytics job for the current account. Supports up to 90-day windows and segmentation.",
      lines: postLines,
    },
    {
      source: "analytics",
      method: "GET",
      path: "/stats/jobs/accounts/{account_id}",
      sandboxOnly: false,
      summary: "Retrieve status and download URLs for asynchronous analytics jobs.",
      description:
        "Retrieve status and download URLs for asynchronous analytics jobs belonging to the current account.",
      lines: getLines,
    },
  ];
};

/**
 * Extract `POST /measurement/conversions/{pixel_id}` from
 * `measurement/web-conversions.md`.
 */
const extractWebConversionsEndpoint = (markdown: string): RawEndpoint[] => {
  if (!markdown.includes("POST: version/measurement/conversions/:pixel_id")) return [];
  const dataMatch = markdown.match(/--data\s+'([\s\S]*?)'\s+--header/);
  const respMatch = markdown.match(/### Example Response[\s\S]*?```json[^\n]*\n([\s\S]*?)```/);
  if (!dataMatch || !respMatch) return [];
  const lines = [
    "Send web conversion events for a pixel.",
    "**Resource URL**",
    "`https://ads-api.x.com/12/measurement/conversions/:pixel_id`",
    "**pixel\\_id** `string` *required*",
    "The conversion pixel identifier.",
    "**conversions** `array` *required*",
    "Array of web conversion event objects to record.",
    "**Example Request**",
    "`POST 'Content-Type: application/json' https://ads-api.x.com/12/measurement/conversions/oka17`",
    "```json",
    dataMatch[1]!.trim(),
    "```",
    "**Example Response**",
    "```json",
    respMatch[1]!.trim(),
    "```",
  ];
  return [
    {
      source: "measurement/web-conversions",
      method: "POST",
      path: "/measurement/conversions/{pixel_id}",
      sandboxOnly: false,
      summary: "Send web conversion events for a pixel.",
      description: "Send web conversion events for a conversion pixel.",
      lines,
    },
  ];
};

// ---------------------------------------------------------------------------
// Parameter & Body parsing per endpoint
// ---------------------------------------------------------------------------

const extractEnumValues = (text: string): string[] | undefined => {
  const m = text.match(/Possible values:\s*([^\n]+)/i);
  if (!m) return undefined;
  const vals = [...m[1]!.matchAll(/`([^`]+)`/g)]
    .map((x) => x[1]!.trim())
    .filter((v) => v.length > 0);
  if (vals.length < 2 || vals.length > 35) return undefined;
  // Only accept clean enum tokens (not prose, booleans, or numeric examples)
  if (!vals.every((v) => /^[A-Za-z][A-Za-z0-9_.-]*$/.test(v))) return undefined;
  if (vals.every((v) => v === "true" || v === "false")) return undefined;
  return [...new Set(vals)];
};

const parseEndpointParameters = (lines: readonly string[]): ParsedParam[] => {
  const params: ParsedParam[] = [];
  const seen = new Set<string>();
  let inFence = false;

  // Limit parsing to the section BEFORE Example Request / Example Response / Nested objects / Components
  const stopIdx = lines.findIndex(
    (l, idx) =>
      idx > 0 &&
      (isExampleRequestLine(l) ||
        isExampleResponseLine(l) ||
        /^#{3,5}\s+(?:Nested objects|Components|Conversion object|Identifiers|Response)\b/i.test(
          l.trim(),
        ) ||
        /^\*\*(?:Website Destination|App Destination|Lead Form Destination|Label|Destination)\*\*$/i.test(
          l.trim(),
        )),
  );
  const scope = stopIdx === -1 ? lines : lines.slice(0, stopIdx);

  // 1. Try bold-line parameter format: **param_name** `type` *required*
  for (let i = 0; i < scope.length; i++) {
    const rawLine = scope[i]!;
    if (rawLine.trim().startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const boldMatch = /^\*\*([a-zA-Z0-9_\\-]+)\*\*\s+`([^`]+)`(.*)$/.exec(rawLine.trim());
    if (boldMatch) {
      const name = unescapeMd(boldMatch[1]!);
      if (seen.has(name)) continue;
      const rawType = boldMatch[2]!.trim().toLowerCase();
      const tail = boldMatch[3] ?? "";
      const required = /\*required\*/i.test(tail);

      const descLines: string[] = [];
      let j = i + 1;
      let innerFence = false;
      for (; j < scope.length; j++) {
        const next = scope[j]!;
        if (next.trim().startsWith("```")) {
          innerFence = !innerFence;
          continue;
        }
        if (innerFence) continue;
        if (/^\*\*[a-zA-Z0-9_\\-]+\*\*\s+`[^`]+`/.test(next.trim())) break;
        if (/^#{2,6}\s+/.test(next.trim())) break;
        const t = next.trim();
        if (t === "\\" || t === "\\\\") continue;
        if (t !== "") descLines.push(t);
      }
      const descText = unescapeMd(descLines.join(" "));
      const commaSeparated = /comma-separated/i.test(descText);
      const enumValues = extractEnumValues(descText);
      seen.add(name);
      params.push({ name, rawType, required, description: descText, enumValues, commaSeparated });
      i = j - 1;
      continue;
    }

    // 3. Escaped-pipe parameter rows (broken Mintlify table blocks like `\| curated_category_id \`)
    const escapedPipe = /^\\\|\s*([a-zA-Z0-9_\\-]+)\s*\\?$/.exec(rawLine.trim());
    if (escapedPipe) {
      const name = unescapeMd(escapedPipe[1]!);
      if (!seen.has(name)) {
        const blockLines: string[] = [];
        let j = i + 1;
        for (; j < scope.length; j++) {
          const next = scope[j]!.trim();
          if (next.startsWith("\\|") || /^\*\*[a-zA-Z0-9_\\-]+\*\*\s+`[^`]+`/.test(next)) break;
          if (/^#{2,6}\s+/.test(next)) break;
          blockLines.push(next);
        }
        const blockText = unescapeMd(blockLines.join(" "));
        const required = /\brequired\b/i.test(blockText) && !/`optional`/i.test(blockText);
        const typeMatch = /Type:\s*([a-zA-Z0-9_]+)/i.exec(blockText);
        const rawType = (typeMatch?.[1] ?? "string").toLowerCase();
        seen.add(name);
        params.push({
          name,
          rawType,
          required,
          description: blockText,
          commaSeparated: /comma-separated/i.test(blockText),
        });
        i = j - 1;
      }
      continue;
    }

    // 2. Try table parameter format: | Name | Description |
    if (rawLine.trim().startsWith("|")) {
      const cells = rawLine
        .trim()
        .slice(1, rawLine.trim().endsWith("|") ? -1 : undefined)
        .split(/(?<!\\)\|/)
        .map((c) => c.trim());
      if (cells.length >= 2 && cells[0]!.toLowerCase() === "name") {
        // Parse rows of this parameter table
        for (let r = i + 1; r < scope.length; r++) {
          const row = scope[r]!.trim();
          if (!row.startsWith("|")) {
            i = r - 1;
            break;
          }
          if (/^\|\s*[:-]+/.test(row)) continue;
          const rCells = row
            .slice(1, row.endsWith("|") ? -1 : undefined)
            .split(/(?<!\\)\|/)
            .map((c) => c.trim());
          if (rCells.length < 2) continue;
          const rawNameCell = rCells[0]!;
          const rawDescCell = rCells[1]!;
          const nameMatch = /^([a-zA-Z0-9_\\-]+)/.exec(rawNameCell.replace(/`/g, ""));
          if (!nameMatch) continue;
          const name = unescapeMd(nameMatch[1]!);
          if (seen.has(name)) continue;
          const required = /\*required\*/i.test(rawNameCell);
          const typeMatch = /Type:\s*([a-zA-Z0-9_,\s]+)/i.exec(rawDescCell);
          let rawType = (typeMatch?.[1] ?? "string").trim().toLowerCase();
          if (rawType.includes("string")) rawType = "string";
          else if (rawType.startsWith("enum")) rawType = "enum";
          else if (rawType.startsWith("bool")) rawType = "boolean";
          else if (rawType.startsWith("int") || rawType.startsWith("long")) rawType = "int";
          const descText = unescapeMd(rawDescCell);
          const commaSeparated = /comma-separated/i.test(descText);
          const enumValues = extractEnumValues(descText);
          seen.add(name);
          params.push({
            name,
            rawType,
            required,
            description: descText,
            enumValues,
            commaSeparated,
          });
          i = r;
        }
      }
    }
  }

  return params;
};

const extractExampleBlocks = (
  lines: readonly string[],
): {
  readonly requestLine?: string;
  readonly requestJson?: unknown;
  readonly responseJson?: unknown;
  readonly hasJsonContentType: boolean;
} => {
  let mode: "none" | "req" | "resp" = "none";
  let inFence = false;
  let fenceLang = "";
  let fenceLines: string[] = [];
  let requestLine: string | undefined;
  let requestJson: unknown;
  let responseJson: unknown;
  let hasJsonContentType = false;

  for (const raw of lines) {
    const t = raw.trim();
    if (!inFence) {
      if (isExampleRequestLine(t)) {
        mode = "req";
        continue;
      }
      if (isExampleResponseLine(t)) {
        mode = "resp";
        continue;
      }
      if (/Content-Type['":\s]+application\/json/i.test(t) || /JSON POST bod/i.test(t)) {
        hasJsonContentType = true;
      }
      if (mode === "req" && !requestLine && /https?:\/\/ads-api/.test(t)) {
        requestLine = t.replace(/^`|`$/g, "");
      }
      const open = /^```(\w*)/.exec(t);
      if (open) {
        inFence = true;
        fenceLang = open[1]!.toLowerCase();
        fenceLines = [];
      }
      continue;
    }

    if (/^```\s*$/.test(t)) {
      const content = fenceLines.join("\n");
      if (mode === "req") {
        if (!requestLine && /https?:\/\/ads-api/.test(content)) {
          requestLine = content.trim();
        }
        if (/Content-Type.*application\/json/i.test(content)) hasJsonContentType = true;
        if (requestJson === undefined) {
          // Handle curl -d '{...}' or raw json block
          const curlData = content.match(/-d\s+'([\s\S]*?)'/);
          const candidate = curlData ? curlData[1]! : content;
          const parsed = tryParseJson(candidate);
          if (parsed !== undefined) requestJson = parsed;
        }
      } else if (mode === "resp") {
        if (responseJson === undefined && (fenceLang === "json" || fenceLang === "")) {
          const parsed = tryParseJson(content);
          if (parsed !== undefined) responseJson = parsed;
        }
      }
      inFence = false;
      fenceLang = "";
      fenceLines = [];
      continue;
    }
    fenceLines.push(raw);
  }

  return { requestLine, requestJson, responseJson, hasJsonContentType };
};

const paramSchemaOf = (param: ParsedParam, inQuery: boolean): Schema => {
  const base: Schema = {};
  if (inQuery && param.commaSeparated) {
    const itemSchema: Schema = { type: "string" };
    if (param.enumValues) itemSchema.enum = [...param.enumValues];
    base.type = "array";
    base.items = itemSchema;
  } else {
    switch (param.rawType) {
      case "int":
      case "long":
        base.type = "integer";
        break;
      case "boolean":
      case "bool":
        base.type = "boolean";
        break;
      case "array":
      case "object[]":
        base.type = "array";
        base.items = { type: "object", additionalProperties: true };
        break;
      case "object":
        base.type = "object";
        base.additionalProperties = true;
        break;
      default:
        base.type = "string";
        if (param.enumValues) base.enum = [...param.enumValues];
        break;
    }
  }
  if (param.description) base.description = param.description;
  return base;
};

// ---------------------------------------------------------------------------
// Operation naming (`verbNoun`)
// ---------------------------------------------------------------------------

const pascal = (segment: string): string =>
  segment
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .split("_")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join("");

const singularizeWord = (word: string): string => {
  if (word.endsWith("Criteria")) return `${word.slice(0, -"Criteria".length)}Criterion`;
  if (word.endsWith("criteria")) return `${word.slice(0, -"criteria".length)}criterion`;
  if (word.endsWith("Categories")) return `${word.slice(0, -"Categories".length)}Category`;
  if (word.endsWith("Entities")) return `${word.slice(0, -"Entities".length)}Entity`;
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith("Statuses")) return `${word.slice(0, -2)}`;
  if (
    word.endsWith("esses") ||
    word.endsWith("xes") ||
    word.endsWith("ches") ||
    word.endsWith("shes")
  ) {
    return word.slice(0, -2);
  }
  if (
    word.endsWith("s") &&
    !word.endsWith("ss") &&
    !word.endsWith("us") &&
    !word.endsWith("Access") &&
    !word.endsWith("Settings")
  ) {
    return word.slice(0, -1);
  }
  return word;
};

const operationIdFor = (method: HttpMethod, normalizedPath: string): string => {
  // Special well-known routes for crisp, idiomatic names
  const exact: Record<string, string> = {
    "GET /accounts": "listAccounts",
    "GET /accounts/{account_id}": "getAccount",
    "POST /accounts": "createAccount",
    "PUT /accounts/{account_id}": "updateAccount",
    "DELETE /accounts/{account_id}": "deleteAccount",
    "GET /stats/accounts/{account_id}": "getStats",
    "GET /stats/accounts/{account_id}/active_entities": "listActiveEntities",
    "GET /stats/accounts/{account_id}/reach/campaigns": "getCampaignReach",
    "GET /stats/accounts/{account_id}/reach/funding_instruments": "getFundingInstrumentReach",
    "POST /stats/jobs/accounts/{account_id}": "createStatsJob",
    "GET /stats/jobs/accounts/{account_id}": "listStatsJobs",
    "POST /accounts/{account_id}/ad-export/api/v1/exports": "createLeadExport",
    "GET /accounts/{account_id}/ad-export/api/v1/exports/{export_id}": "getLeadExport",
    "GET /accounts/{account_id}/ad-export/api/v1/exports/{export_id}/download":
      "downloadLeadExport",
    "DELETE /accounts/{account_id}/ad-export/api/v1/exports/{export_id}": "deleteLeadExport",
    "GET /accounts/{account_id}/cards/all": "listAllCards",
    "GET /accounts/{account_id}/cards/all/{card_id}": "getAnyCard",
    "POST /accounts/{account_id}/draft_tweets/preview/{draft_tweet_id}": "previewDraftTweet",
    "PUT /accounts/{account_id}/tweets/{tweet_id}/name": "updateTweetName",
    "GET /accounts/{account_id}/custom_audiences/{custom_audience_id}/targeted":
      "listCustomAudienceTargeted",
    "POST /accounts/{account_id}/custom_audiences/{custom_audience_id}/users":
      "updateCustomAudienceUsers",
    "GET /accounts/{account_id}/tax_settings": "getTaxSettings",
    "PUT /accounts/{account_id}/tax_settings": "updateTaxSettings",
    "GET /accounts/{account_id}/user_settings/{user_id}": "getUserSettings",
    "PUT /accounts/{account_id}/user_settings/{user_id}": "updateUserSettings",
    "GET /accounts/{account_id}/authenticated_user_access": "getAuthenticatedUserAccess",
    "POST /accounts/{account_id}/audience_estimate": "getAudienceEstimate",
    "GET /insights/keywords/search": "searchKeywordInsights",
    "POST /accounts/{account_id}/measurement/app_conversions": "sendAppConversions",
    "POST /measurement/conversions/{pixel_id}": "sendWebConversions",
    "POST /conversion_event": "recordConversionEvent",
  };
  const key = `${method} ${normalizedPath}`;
  if (exact[key]) return exact[key]!;

  // Strip /accounts/{account_id} prefix for account-scoped resources
  let trimmed = normalizedPath;
  let isBatch = false;
  if (trimmed.startsWith("/batch/accounts/{account_id}/")) {
    isBatch = true;
    trimmed = trimmed.slice("/batch/accounts/{account_id}/".length);
  } else if (trimmed.startsWith("/accounts/{account_id}/")) {
    trimmed = trimmed.slice("/accounts/{account_id}/".length);
  } else {
    trimmed = trimmed.replace(/^\//, "");
  }

  const segments = trimmed.split("/").filter(Boolean);
  const endsWithParam = segments.length > 0 && segments[segments.length - 1]!.startsWith("{");
  const staticSegments = segments.filter((s) => !s.startsWith("{"));

  if (isBatch) {
    const noun = staticSegments
      .map((s, idx) => (idx < staticSegments.length - 1 ? singularizeWord(pascal(s)) : pascal(s)))
      .join("");
    return `batch${noun}`;
  }

  const buildNoun = (singularLast: boolean): string =>
    staticSegments
      .map((s, idx) => {
        const p = pascal(s);
        if (idx < staticSegments.length - 1) return singularizeWord(p);
        return singularLast ? singularizeWord(p) : p;
      })
      .join("");

  switch (method) {
    case "GET": {
      if (endsWithParam) return `get${buildNoun(true)}`;
      return `list${buildNoun(false)}`;
    }
    case "POST":
      return `create${buildNoun(true)}`;
    case "PUT":
    case "PATCH":
      return `update${buildNoun(endsWithParam)}`;
    case "DELETE":
      return `delete${buildNoun(endsWithParam)}`;
  }
};

// ---------------------------------------------------------------------------
// Main conversion
// ---------------------------------------------------------------------------

export const docsToOpenApi = (specsDir: string): DocsToOpenApiResult => {
  const warnings: string[] = [];
  const rawEndpoints: RawEndpoint[] = [];

  for (const page of ENDPOINT_PAGES) {
    const filePath = path.join(specsDir, `${page}.md`);
    if (!fs.existsSync(filePath)) {
      warnings.push(`missing expected doc page: ${page}.md`);
      continue;
    }
    const markdown = fs.readFileSync(filePath, "utf8");
    if (page === "measurement/web-conversions") {
      rawEndpoints.push(...extractWebConversionsEndpoint(markdown));
      continue;
    }
    rawEndpoints.push(...extractEndpointsFromStandardPage(page, markdown));
    if (page === "analytics") {
      rawEndpoints.push(...extractAsyncAnalyticsEndpoints(markdown));
    }
  }

  // Deduplicate by METHOD + path (first seen wins unless later has more detail)
  const deduped = new Map<string, RawEndpoint>();
  for (const ep of rawEndpoints) {
    const k = `${ep.method} ${ep.path}`;
    const existing = deduped.get(k);
    if (!existing || ep.lines.length > existing.lines.length) {
      deduped.set(k, ep);
    }
  }

  const paths: Record<string, Record<string, Schema>> = {};
  const usedIds = new Set<string>();

  for (const ep of deduped.values()) {
    const pathParams = pathParamsOf(ep.path);
    const pathParamSet = new Set(pathParams);
    const parsedParams = parseEndpointParameters(ep.lines);
    const examples = extractExampleBlocks(ep.lines);

    const isBatch = ep.path.startsWith("/batch/");
    const isArrayBody = isBatch || Array.isArray(examples.requestJson);
    const usesJsonBody =
      (ep.method === "POST" || ep.method === "PUT" || ep.method === "DELETE") &&
      (isBatch ||
        examples.requestJson !== undefined ||
        examples.hasJsonContentType ||
        ep.path.endsWith("/custom_audiences/{custom_audience_id}/users"));

    // Extract query parameter names explicitly present in Example Request URL
    const urlQueryNames = new Set<string>();
    if (examples.requestLine) {
      const qIdx = examples.requestLine.indexOf("?");
      if (qIdx !== -1) {
        const qStr = examples.requestLine.slice(qIdx + 1).split(/[\s`'"]/)[0] ?? "";
        for (const pair of qStr.split("&")) {
          const name = pair.split("=")[0]?.trim();
          if (name) urlQueryNames.add(name);
        }
      }
    }

    const parameters: Schema[] = [];
    const paramByName = new Map(parsedParams.map((p) => [p.name, p]));

    // 1. Path parameters
    for (const pName of pathParams) {
      const docParam =
        paramByName.get(pName) ??
        // Catalog management docs name `:product_catalog_id` as `id` in param prose
        (pName.endsWith("_id") && !pathParamSet.has("id") ? paramByName.get("id") : undefined);
      parameters.push({
        name: pName,
        in: "path",
        required: true,
        schema: { type: "string" },
        ...(docParam?.description ? { description: docParam.description } : {}),
      });
    }

    // 2. Header / Query / Body parameters
    const bodyProps: Record<string, Schema> = {};
    const bodyRequired: string[] = [];

    for (const param of parsedParams) {
      if (pathParamSet.has(param.name)) continue;
      // Skip `id` alias when the path ends with `/{..._id}` and the URL doesn't put `id` in query
      if (
        param.name === "id" &&
        pathParams.some((p) => p.endsWith("_id")) &&
        !urlQueryNames.has("id") &&
        !usesJsonBody
      ) {
        continue;
      }
      // Content-Type is managed by the protocol
      if (param.name.toLowerCase() === "content-type") continue;
      // X-App-Conversion-Token is an HTTP header secret
      if (param.name === "X-App-Conversion-Token") {
        parameters.push({
          name: param.name,
          in: "header",
          required: param.required,
          schema: {
            type: "string",
            "x-sensitive": true,
            ...(param.description ? { description: param.description } : {}),
          },
          ...(param.description ? { description: param.description } : {}),
        });
        continue;
      }

      if (usesJsonBody && !urlQueryNames.has(param.name)) {
        if (!isArrayBody) {
          bodyProps[param.name] = paramSchemaOf(param, false);
          if (param.required) bodyRequired.push(param.name);
        }
      } else {
        parameters.push({
          name: param.name,
          in: "query",
          required: param.required,
          schema: paramSchemaOf(param, true),
          ...(param.description ? { description: param.description } : {}),
        });
      }
    }

    // Build requestBody for JSON-body endpoints
    let requestBody: Schema | undefined;
    if (usesJsonBody) {
      let bodySchema: Schema;
      if (isArrayBody) {
        bodySchema =
          examples.requestJson !== undefined
            ? inferSchemaFromValue(examples.requestJson)
            : {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    operation_type: { type: "string" },
                    params: { type: "object", additionalProperties: true },
                  },
                  required: ["operation_type", "params"],
                },
              };
      } else {
        const exampleObjSchema =
          examples.requestJson !== undefined &&
          typeof examples.requestJson === "object" &&
          examples.requestJson !== null &&
          !Array.isArray(examples.requestJson)
            ? inferSchemaFromValue(examples.requestJson)
            : undefined;
        const mergedProps: Record<string, Schema> = { ...exampleObjSchema?.properties };
        // Detect wrapper bodies like `{ products: [ { id, title, ... } ] }` where
        // the doc lists the item fields at the top level instead of wrapper keys.
        const exampleKeys = Object.keys(mergedProps);
        const wrapperArrayKey =
          exampleKeys.length === 1 &&
          mergedProps[exampleKeys[0]!]?.type === "array" &&
          mergedProps[exampleKeys[0]!]?.items?.type === "object"
            ? exampleKeys[0]!
            : undefined;
        const wrapperItemProps: Record<string, Schema> | undefined =
          wrapperArrayKey !== undefined
            ? mergedProps[wrapperArrayKey]!.items?.properties
            : undefined;

        const filteredRequired: string[] = [];
        for (const [k, v] of Object.entries(bodyProps)) {
          // If this parameter is actually a field of the wrapper array's items,
          // merge it into the item schema instead of hoisting it to top level.
          if (wrapperItemProps && k !== wrapperArrayKey && k in wrapperItemProps) {
            if (v.description && !wrapperItemProps[k]!.description) {
              wrapperItemProps[k] = { ...wrapperItemProps[k]!, description: v.description };
            }
            continue;
          }
          // Skip other item-level attributes when the example body is strictly a wrapper array
          // and at least 3 documented params matched the wrapper's item properties.
          if (
            wrapperItemProps &&
            k !== wrapperArrayKey &&
            Object.keys(bodyProps).filter((bk) => bk in wrapperItemProps).length >= 3
          ) {
            if (!(k in wrapperItemProps)) {
              wrapperItemProps[k] = v;
            }
            continue;
          }
          // Prefer example's deeper nested object/array structure if doc only says `object` / `array`
          const ex = mergedProps[k];
          if (
            ex &&
            ((v.type === "object" && v.additionalProperties === true && ex.properties) ||
              (v.type === "array" &&
                v.items?.additionalProperties === true &&
                ex.type === "array" &&
                ex.items?.properties))
          ) {
            mergedProps[k] = v.description ? { ...ex, description: v.description } : ex;
          } else {
            mergedProps[k] = v;
          }
          if (bodyRequired.includes(k)) filteredRequired.push(k);
        }
        if (wrapperArrayKey && filteredRequired.length === 0) {
          filteredRequired.push(wrapperArrayKey);
        }
        bodySchema =
          Object.keys(mergedProps).length > 0
            ? {
                type: "object",
                properties: mergedProps,
                ...(filteredRequired.length > 0 ? { required: filteredRequired } : {}),
              }
            : { type: "object", additionalProperties: true };
      }
      requestBody = {
        required: true,
        content: {
          "application/json": { schema: bodySchema },
        },
      };
    }

    // Build response schema
    const isBinaryDownload = ep.path.endsWith("/ad-export/api/v1/exports/{export_id}/download");
    let responses: Schema;
    if (isBinaryDownload) {
      responses = {
        "200": {
          description: "Exported leads file stream.",
          content: {
            "application/octet-stream": {
              schema: { type: "string", format: "binary" },
            },
          },
        },
      };
    } else {
      let responseSchema: Schema =
        examples.responseJson !== undefined
          ? inferSchemaFromValue(examples.responseJson, "", 0)
          : { type: "object", additionalProperties: true };

      // Ensure cursor-paginated endpoints expose `next_cursor` and `total_count` when applicable
      if (responseSchema.type === "object" && responseSchema.properties) {
        const hasCursorParam = parameters.some((p) => p.in === "query" && p.name === "cursor");
        const hasTotalCountParam = parameters.some(
          (p) => p.in === "query" && p.name === "with_total_count",
        );
        if (hasCursorParam && !("next_cursor" in responseSchema.properties)) {
          responseSchema.properties.next_cursor = { type: "string", nullable: true };
        }
        if (hasTotalCountParam && !("total_count" in responseSchema.properties)) {
          responseSchema.properties.total_count = { type: "integer", nullable: true };
        }
      }

      responses = {
        "200": {
          description: "Success",
          content: {
            "application/json": {
              schema: responseSchema,
            },
          },
        },
      };
    }

    let opId = operationIdFor(ep.method, ep.path);
    if (usedIds.has(opId)) {
      let suffix = 2;
      while (usedIds.has(`${opId}${suffix}`)) suffix++;
      warnings.push(
        `operationId collision for ${ep.method} ${ep.path}: renamed ${opId} -> ${opId}${suffix}`,
      );
      opId = `${opId}${suffix}`;
    }
    usedIds.add(opId);

    const summary = ep.sandboxOnly
      ? `[SANDBOX ONLY] ${ep.summary || `${ep.method} ${ep.path}`}`
      : ep.summary || `${ep.method} ${ep.path}`;

    paths[ep.path] ??= {};
    paths[ep.path]![ep.method.toLowerCase()] = {
      operationId: opId,
      summary,
      description: summary,
      ...(parameters.length > 0 ? { parameters } : {}),
      ...(requestBody ? { requestBody } : {}),
      responses,
    };
  }

  // Sort paths deterministically
  const sortedPaths: Record<string, Record<string, Schema>> = {};
  for (const p of Object.keys(paths).sort()) {
    sortedPaths[p] = paths[p]!;
  }

  const spec: Schema = {
    openapi: "3.1.0",
    info: {
      title: "X Ads API",
      version: "12",
      description:
        "X Ads API v12 generated from official Mintlify documentation at https://docs.x.com/x-ads-api.",
    },
    servers: [{ url: "https://ads-api.x.com/12" }],
    paths: sortedPaths,
  };

  return { spec, warnings };
};
