/**
 * The generic smithy→SDK service generator (dev-time only).
 *
 * One driver compiles a Smithy JSON model into an Effect SDK service module.
 * Everything provider-specific arrives through {@link SdkSpec}: import
 * header, trait vocabulary (which trait ids mean payload/file/nullable/…),
 * the `T.*` pipe expressions to emit for each binding, how operations are
 * declared (protocol/retry/error names), and naming policies. The driver
 * owns the pipeline: operation discovery, reachability, topological order,
 * schema/interface emission, error classes, pagination validation, and
 * operation consts.
 *
 * A provider's `scripts/generate.ts` reduces to: load models (its own
 * pipeline — docs-derived specs, patches, …), define its {@link SdkSpec},
 * call {@link generateService} per model, write files.
 */

import type { PaginatedTrait } from "@distilled.cloud/core/pagination";
import { booleanStringEnums, STRING_ENCODED_TRAIT } from "./boolean-string-enums.ts";
import {
  enumDecl,
  errorClass,
  errorUnionAlias,
  interfaceDecl,
  interfaceField,
  operationConst,
  PURE,
  suspendConst,
} from "./emit.ts";
import { SPREAD_TRAIT } from "./flatten-payload.ts";
import { orderIndex, reachableFrom, shapeDeps, topoOrder, type ShapeMap } from "./graph.ts";
import {
  ADDITIONAL_PROPERTIES_TRAIT,
  DEFAULT_TRAIT,
  OPEN_ENUM_TRAIT,
  memberBases,
  PROTO3_JSON_METADATA,
  smithyWireName,
  STREAM_WHEN_TRAIT,
  streamMediaTypeOf,
  streamsSseEvents,
  streamsOutput,
} from "./members.ts";
import { MESSAGE_TRAIT } from "./message-trait.ts";
import {
  camel as _camel,
  identifierOrThrow,
  isPrelude,
  local,
  lowerFirst,
  oneLine,
  q,
  tsKey,
  upperFirst,
} from "./naming.ts";
import {
  collectOperations,
  collectOpErrorIds,
  ensureNamedIo,
  inheritServiceErrors,
  modelNamespace,
  type OpEntry,
} from "./operations.ts";
import {
  assertPaginationFields,
  defaultStrategyFields,
  strategyFields,
  type PaginationField,
  validatePaginated,
} from "./pagination.ts";
import { JSON_PRELUDE, makeSchemaRef, makeTsRef, TS_JSON_PRELUDE } from "./prelude.ts";
import {
  ATTRIBUTES_TRAIT as TELEMETRY_ATTRIBUTES_TRAIT,
  OPERATION_TRAIT as TELEMETRY_OPERATION_TRAIT,
  SERVICE_TRAIT as TELEMETRY_SERVICE_TRAIT,
  snakeCase as telemetrySnakeCase,
} from "./telemetry.ts";
import {
  UPGRADE_TRAIT,
  type UpgradeFraming,
  upgradeModules,
  type UpgradeOperation,
  type UpgradeTrait,
} from "./upgrades.ts";

const PAGINATED_TRAIT = "smithy.api#paginated";
const SENSITIVE_TRAIT = "smithy.api#sensitive";

/**
 * Error categories, derived from the STANDARD Smithy error traits.
 *
 * `smithy.api#httpError` and `smithy.api#retryable` are how every Smithy
 * model — AWS's included — says what kind of failure an error is. The
 * categories the runtime acts on (`core/category.ts`, and `isTransientError`
 * in `core/retry.ts`) are a reading of those two traits, so the reading
 * belongs here, once, for every provider.
 *
 * A model that wants its errors classified states the status the API
 * actually returns:
 *
 *   "traits": { "smithy.api#error": "client", "smithy.api#httpError": 404 }
 *
 * and the error class is emitted with `.pipe(C.withNotFoundError)`. A model
 * with no `httpError` gets no categories — the same as today.
 *
 * A category the status can't say (an AWS 400 that means "not found", a
 * conflict that means "already exists") goes in {@link ERROR_CATEGORIES_TRAIT}:
 *
 *   "traits": { "distilled.errors#categories": ["AlreadyExistsError"] }
 */
export const errorCategories = (
  traits: Record<string, any> | undefined,
  /** Categories a provider derives that the traits don't say (AWS's name rules). */
  extra: readonly string[] = [],
): string[] => {
  const categories: string[] = [];
  const add = (name: string) => {
    if (!categories.includes(name)) categories.push(name);
  };
  const status = traits?.["smithy.api#httpError"] as number | undefined;
  if (typeof status === "number") {
    if (status === 401 || status === 403) add("AuthError");
    else if (status === 402) add("QuotaError");
    else if (status === 404 || status === 410) add("NotFoundError");
    else if (
      status === 400 ||
      status === 405 ||
      status === 406 ||
      status === 413 ||
      status === 415 ||
      status === 422
    ) {
      add("BadRequestError");
    } else if (status === 408 || status === 504) add("TimeoutError");
    else if (status === 409) add("ConflictError");
    else if (status === 429) add("ThrottlingError");
    else if (status >= 500 && status < 600) add("ServerError");
  }
  const retryable = traits?.["smithy.api#retryable"];
  if (retryable !== undefined) {
    add("RetryableError");
    if (retryable?.throttling) add("ThrottlingError");
  }
  const declared = traits?.[ERROR_CATEGORIES_TRAIT];
  if (declared !== undefined) {
    if (!Array.isArray(declared) || declared.some((name) => !ERROR_CATEGORY_NAMES.has(name))) {
      throw new Error(
        `${ERROR_CATEGORIES_TRAIT} must list categories from core category.ts (${[...ERROR_CATEGORY_NAMES].join(", ")}), got ${JSON.stringify(declared)}`,
      );
    }
    for (const name of declared) add(name);
  }
  for (const name of extra) add(name);
  return categories;
};

/**
 * Operation trait listing the JSON bodies the spec documents for the
 * operation's error responses, `[{ status, target }]`, as the OpenAPI
 * converter writes it. An error class's `body` is typed with the bodies its
 * operations document for the statuses it matches, or the raw text of a
 * non-JSON response.
 */
export const ERROR_BODIES_TRAIT = "distilled.errors#bodies";

/**
 * Marks the member of a synthesized response wrapper that receives the whole
 * response body (bare array/scalar bodies, binary downloads). SdkSpecs bind
 * it with a `rootPipe` (`T.RawResponseRoot()` from `core/protocol-rest`), so
 * a sole such member makes the emitted response type the payload type. A
 * `Blob` one is a binary download: see {@link binaryBody}.
 */
export const RAW_RESPONSE_TRAIT = "com.distilled.openapi#rawResponse";

/**
 * How a query member is serialized, from OpenAPI's `style` and `explode`
 * (or Swagger 2.0's `collectionFormat`). Each maps to the core annotation of
 * the same name, which the SDK's traits module re-exports:
 *
 * - `commaDelimited`: a list as one value, `?state=a,b` (`explode: false`);
 * - `deepObject`: an object in brackets, `?amount[value]=10`;
 * - `queryParams`: an object's entries as their own params, `?start=1&end=2`
 *   (`style: form` with the default `explode: true`).
 */
export const COMMA_DELIMITED_TRAIT = "com.distilled.openapi#commaDelimited";
export const DEEP_OBJECT_TRAIT = "com.distilled.openapi#deepObject";
export const QUERY_PARAMS_TRAIT = "com.distilled.openapi#queryParams";
/**
 * A header member whose value travels as JSON text: OpenAPI's
 * `content: { "application/json": { schema } }` on a header parameter or a
 * response header, in place of `schema`. Emitted as
 * `T.Header(name, { json: true })`.
 */
export const JSON_HEADER_TRAIT = "com.distilled.openapi#jsonHeader";
/**
 * A body member that JSON carries as a 64-bit integer past 2^53, set by a
 * patch to `"signed"` or `"unsigned"`. Emitted as a `bigint`
 * (`T.BigInt(kind)`), whatever the member's target.
 */
export const BIG_INT_TRAIT = "com.distilled.openapi#bigInt";
const QUERY_STYLE_PIPES: ReadonlyArray<readonly [string, string]> = [
  [COMMA_DELIMITED_TRAIT, "T.CommaDelimited()"],
  [DEEP_OBJECT_TRAIT, "T.DeepObject()"],
  [QUERY_PARAMS_TRAIT, "T.QueryParams()"],
];

/** The HTTP statuses an error class stands for: its `httpError`, then its matchers' statuses. */
const errorStatuses = (
  traits: Record<string, any> | undefined,
  matchersTrait?: string,
): number[] => {
  const out: number[] = [];
  const add = (s: unknown) => {
    if (typeof s === "number" && !out.includes(s)) out.push(s);
  };
  add(traits?.["smithy.api#httpError"]);
  if (matchersTrait) for (const m of traits?.[matchersTrait] ?? []) add(m?.status);
  return out;
};

/** Error categories a model states that its error traits can't (see {@link errorCategories}). */
export const ERROR_CATEGORIES_TRAIT = "distilled.errors#categories";

/** The categories core `category.ts` has a `with<Name>` for. */
const ERROR_CATEGORY_NAMES = new Set([
  "AuthError",
  "BadRequestError",
  "ConflictError",
  "NotFoundError",
  "QuotaError",
  "ServerError",
  "ThrottlingError",
  "NetworkError",
  "ParseError",
  "ConfigurationError",
  "TimeoutError",
  "RetryableError",
  "LockedError",
  "AbortedError",
  "AlreadyExistsError",
  "DependencyViolationError",
]);

/** Categories whose errors the retry policy may retry, so they carry the server's hint. */
const RETRY_HINT_CATEGORIES = new Set(["RetryableError", "ThrottlingError", "ServerError"]);

/**
 * The response fields core fills on an error (`body`, `headers`, and the
 * `retryAfter` hint on errors the retry policy may retry) that `fields` does
 * not already declare.
 */
const responseFieldLines = (
  fields: readonly string[],
  categories: readonly string[],
  body: string = "S.Unknown",
): string[] => {
  const declared = new Set(fields.map((line) => parseFieldLine(line)?.name));
  const out: string[] = [];
  if (!declared.has("body")) out.push(`  body: ${PURE}S.optional(${body}),`);
  if (!declared.has("headers")) {
    out.push(`  headers: ${PURE}S.optional(${PURE}S.Record(S.String, S.String)),`);
  }
  if (!declared.has("retryAfter") && categories.some((c) => RETRY_HINT_CATEGORIES.has(c))) {
    out.push(`  retryAfter: ${PURE}S.optional(S.Duration),`);
  }
  return out;
};

const stripPure = (expr: string): string => expr.replaceAll(PURE, "").trim();

const splitTopLevel = (raw: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | undefined;
  let start = 0;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]!;
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = undefined;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
    } else if (ch === "(" || ch === "[" || ch === "{" || ch === "<") {
      depth++;
    } else if (ch === ")" || ch === "]" || ch === "}" || ch === ">") {
      depth--;
    } else if (ch === "," && depth === 0) {
      const part = raw.slice(start, i).trim();
      if (part) parts.push(part);
      start = i + 1;
    }
  }
  const tail = raw.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
};

const parseFieldLine = (
  line: string,
): { readonly name: string; readonly expr: string } | undefined => {
  const trimmed = line.trim();
  let name: string;
  let rest: string;
  if (trimmed.startsWith('"')) {
    const qm = trimmed.match(/^("(?:\\.|[^"\\])*")\s*:\s*([\s\S]+?),?\s*$/);
    if (!qm) return undefined;
    try {
      const parsed = JSON.parse(qm[1]!);
      if (typeof parsed !== "string") return undefined;
      name = parsed;
    } catch {
      return undefined;
    }
    rest = qm[2]!;
  } else {
    const im = trimmed.match(/^([A-Za-z_$][\w$]*)\s*:\s*([\s\S]+?),?\s*$/);
    if (!im) return undefined;
    name = im[1]!;
    rest = im[2]!;
  }
  return { name, expr: stripPure(rest) };
};

const isSimpleTypeAtom = (type: string): boolean => /^[A-Za-z_][\w.]*$/.test(type);

const schemaExprToTsType = (
  raw: string,
  emittedNames: ReadonlySet<string>,
): { readonly type: string; readonly usesDuration: boolean } | undefined => {
  const expr = stripPure(raw);
  const cast = expr.match(/^S\.Unknown\s+as\s+any\s+as\s+S\.Schema<(.+)>$/);
  if (cast) return { type: cast[1]!, usesDuration: false };
  switch (expr) {
    case "S.String":
      return { type: "string", usesDuration: false };
    case "S.Number":
    case "S.Int":
      return { type: "number", usesDuration: false };
    case "S.Boolean":
      return { type: "boolean", usesDuration: false };
    case "S.Unknown":
      return { type: "unknown", usesDuration: false };
    case "S.Null":
      return { type: "null", usesDuration: false };
    case "S.Undefined":
      return { type: "undefined", usesDuration: false };
    case "S.Void":
      return { type: "void", usesDuration: false };
    case "S.Date":
      return { type: "Date", usesDuration: false };
    case "S.Duration":
      return { type: "Duration.Duration", usesDuration: true };
  }
  const lit = expr.match(/^S\.Literal\(([\s\S]+)\)$/);
  if (lit) {
    const v = lit[1]!.trim();
    if (/^(?:"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?|true|false)$/.test(v)) {
      return { type: v, usesDuration: false };
    }
  }
  const lits = expr.match(/^S\.Literals\(\[([\s\S]+)\]\)$/);
  if (lits) {
    const items = splitTopLevel(lits[1]!);
    if (
      items.length > 0 &&
      items.every((v) => /^(?:"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?|true|false)$/.test(v))
    ) {
      return { type: items.join(" | "), usesDuration: false };
    }
  }
  const nullOr = expr.match(/^S\.NullOr\(([\s\S]+)\)$/);
  if (nullOr) {
    const inner = schemaExprToTsType(nullOr[1]!, emittedNames);
    if (inner) return { type: `${inner.type} | null`, usesDuration: inner.usesDuration };
  }
  const susp = expr.match(/^S\.suspend\(\(\)\s*=>\s*([\s\S]+)\)$/);
  if (susp) {
    return schemaExprToTsType(susp[1]!, emittedNames);
  }
  const union = expr.match(/^S\.Union\(\[([\s\S]+)\]\)$/);
  if (union) {
    const items = splitTopLevel(union[1]!);
    const mapped = items.map((item) => schemaExprToTsType(item, emittedNames));
    if (mapped.length > 0 && mapped.every((m) => m !== undefined)) {
      return {
        type: mapped.map((m) => m!.type).join(" | "),
        usesDuration: mapped.some((m) => m!.usesDuration),
      };
    }
  }
  const arr = expr.match(/^S\.Array\(([\s\S]+)\)$/);
  if (arr) {
    const inner = schemaExprToTsType(arr[1]!, emittedNames);
    if (inner) {
      const elem = isSimpleTypeAtom(inner.type) ? inner.type : `(${inner.type})`;
      return { type: `readonly ${elem}[]`, usesDuration: inner.usesDuration };
    }
  }
  const rec = expr.match(/^S\.Record\(([\s\S]+)\)$/);
  if (rec) {
    const args = splitTopLevel(rec[1]!);
    if (args.length === 2) {
      const k = schemaExprToTsType(args[0]!, emittedNames);
      const v = schemaExprToTsType(args[1]!, emittedNames);
      if (k && v) {
        const type =
          k.type === "string" || k.type === "number" || k.type === "symbol"
            ? `{ readonly [key: ${k.type}]: ${v.type} }`
            : `{ readonly [K in ${k.type}]: ${v.type} }`;
        return {
          type,
          usesDuration: k.usesDuration || v.usesDuration,
        };
      }
    }
  }
  if (emittedNames.has(expr)) {
    return { type: expr, usesDuration: false };
  }
  return undefined;
};

/**
 * Derive a class-body `declare readonly` line from an emitted error field line.
 * Generated service files import untyped `@distilled.cloud/core/schema-lite`
 * builders (`S.String: any`, `S.optional: AnyFn`, …), so without explicit
 * member declarations every field on a generated `S.TaggedError` subclass leaks
 * `any`. Deriving from the emitted field expression ensures overrides (such as
 * `errors.field` emitting `S.Literal(...)` for an error-only Smithy shape) stay
 * sound and never reference unemitted type declarations.
 */
const errorFieldMember = (
  line: string,
  opts: {
    readonly bodyType?: string;
    readonly emittedNames: ReadonlySet<string>;
  },
): { readonly line: string; readonly usesDuration: boolean } | undefined => {
  const parsed = parseFieldLine(line);
  if (!parsed) return undefined;
  const { name } = parsed;
  // Classes may not declare a field named `constructor` (TS18006, even quoted).
  if (name === "constructor") return undefined;
  let { expr } = parsed;
  let optional = false;
  const opt = expr.match(/^S\.optional\(([\s\S]+)\)$/);
  if (opt) {
    optional = true;
    expr = stripPure(opt[1]!);
  }
  if (name === "body" && opts.bodyType !== undefined) {
    return {
      line: `  declare readonly ${tsKey(name)}${optional ? "?" : ""}: ${opts.bodyType};`,
      usesDuration: false,
    };
  }
  const resolved = schemaExprToTsType(expr, opts.emittedNames) ?? {
    type: "unknown",
    usesDuration: false,
  };
  return {
    line: `  declare readonly ${tsKey(name)}${optional ? "?" : ""}: ${resolved.type};`,
    usesDuration: resolved.usesDuration,
  };
};

/** A member's resolved binding. The four generic kinds plus provider extras. */
export type MemberBinding = "label" | "query" | "header" | "body" | (string & {});

export interface EmittedMember {
  readonly name: string;
  readonly tsName: string;
  readonly wire: string;
  readonly target: string;
  readonly binding: MemberBinding;
  readonly required: boolean;
  readonly nullable: boolean;
  readonly doc: string | undefined;
  readonly traits: Record<string, any>;
  /** A binary upload's body: see {@link rawUploadBody}. */
  readonly rawUpload?: boolean;
  /** The value the member decodes to when a response leaves it out. */
  readonly decodingDefault?: { readonly value: unknown };
}

/**
 * A binary download's body: a `Blob` member receiving the whole response
 * ({@link RAW_RESPONSE_TRAIT}). It decodes as a stream of the response's
 * bytes (`T.BinaryResponse()`, core `protocol-rest`), whatever the SDK's `Blob`
 * prelude is for requests. `finalizeConvert` gives its output a
 * `contentType` header member (`./binary-response.ts`).
 */
/** Core `protocol-rest` schemas (and types) a generated module imports when it names them. */
const CORE_BODY_SCHEMAS = ["BinaryStream", "RawBody"] as const;

/**
 * A binary upload's body: a `Blob` member sent as the whole request body
 * (`smithy.api#httpPayload`) of an operation that is not multipart. It takes
 * what core `buildRequest` sends verbatim, a stream included (core
 * `RawBody`), whatever the SDK's `Blob` prelude is.
 */
export const rawUploadBody = (m: Pick<EmittedMember, "rawUpload">): boolean => m.rawUpload === true;

export const binaryBody = (m: Pick<EmittedMember, "target" | "traits">): boolean =>
  m.target === "smithy.api#Blob" && RAW_RESPONSE_TRAIT in m.traits;

export interface PaginationProfile {
  /** Protocol const for paginated ops. Defaults to operationDecl.protocol. */
  readonly protocol?: string;
  /** Strategy expression passed as makePaginated's second argument. */
  readonly strategy?: string;
  /**
   * The trait fields {@link strategy} reads. Core strategies (and no
   * strategy, i.e. `paginateWithDefaults`) have them built in; a provider
   * strategy must declare them, or generation fails.
   */
  readonly requires?: (trait: PaginatedTrait) => readonly PaginationField[];
  /** Items path fallback when the trait omits `items`. */
  readonly itemsFallback: string;
  /**
   * Keep the items member as optional as the model has it. By default a
   * paginated output's items member is required; an API that leaves it out
   * of an empty page (X omits `data` when `meta.result_count` is 0) sets
   * this, so an empty page decodes. Core's strategies read absent items as
   * none.
   */
  readonly itemsMayBeAbsent?: boolean;
  /** Output names accepted even when not modeled (delivered by the protocol). */
  readonly syntheticOutputs?: readonly string[];
  /**
   * Extra interface field + struct member appended to paginated outputs
   * that don't already model them (what the protocol delivers beyond the
   * modeled shape — e.g. cloudflare's `resultInfo` from the envelope's
   * `result_info`). `imports` are pulled from the pagination module in the
   * header.
   */
  readonly injectOutputMember?: {
    readonly tsName: string;
    readonly interfaceLines: readonly string[];
    readonly structLine: string;
    readonly imports?: readonly string[];
  };
}

export interface OperationEmit {
  readonly op: OpEntry;
  readonly opName: string;
  readonly exportName: string;
  readonly inputName: string;
  readonly outputName: string;
  /**
   * The output as a TS type and as a schema expression. These differ from
   * {@link outputName} when the operation's output IS a prelude shape
   * (e.g. stripe's freeform `smithy.api#Document` responses): the bare
   * local name isn't declared in the module, so it must resolve through
   * the prelude maps (`unknown` / `S.Unknown`) instead.
   */
  readonly outputTsType: string;
  readonly outputSchema: string;
  /** Declared error class names present in the model. */
  readonly errorNames: readonly string[];
  /** No member of the input is required, so a caller may leave the input out. */
  readonly inputOptional: boolean;
  /** The output shape's members, by their model names. */
  readonly outputMembers: Readonly<Record<string, unknown>> | undefined;
  readonly doc: string | undefined;
  /** The validated pagination trait, when the op paginates. */
  readonly pagination: unknown | undefined;
  /**
   * Op config lines for the telemetry traits (`telemetry: TELEMETRY` and
   * `span: {…}`, see ./telemetry.ts); empty when the model has none. A
   * spec's own `operation` emitter must include them.
   */
  readonly telemetry: readonly string[];
  /**
   * The op config line for `distilled.retry#policy` (`retryPolicy: {…}`,
   * the service's trait with the operation's on top); undefined when
   * neither sets one. A spec's own `operation` emitter must include it.
   */
  readonly retryPolicy?: string;
}

/** Retry numbers for a service or an operation (see core `RetryOverride`). */
export const RETRY_POLICY_TRAIT = "distilled.retry#policy";
const RETRY_POLICY_KEYS = [
  "maxAttempts",
  "baseMs",
  "throttlingBaseMs",
  "capMs",
  "factor",
  "longPoll",
] as const;

/** The trait's value, checked: known keys, whole numbers, `factor` ≥ 1, `longPoll` a boolean. */
const retryPolicyOf = (value: unknown, where: string): Record<string, number | boolean> => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${where}: ${RETRY_POLICY_TRAIT} must be an object`);
  }
  for (const [key, n] of Object.entries(value)) {
    if (!(RETRY_POLICY_KEYS as readonly string[]).includes(key)) {
      throw new Error(`${where}: ${RETRY_POLICY_TRAIT} has unknown key ${key}`);
    }
    if (key === "longPoll") {
      if (typeof n !== "boolean") {
        throw new Error(`${where}: ${RETRY_POLICY_TRAIT}.longPoll must be a boolean`);
      }
      continue;
    }
    if (key === "factor") {
      if (typeof n !== "number" || !(n >= 1)) {
        throw new Error(`${where}: ${RETRY_POLICY_TRAIT}.factor must be a number of at least 1`);
      }
      continue;
    }
    if (!Number.isInteger(n) || (n as number) < (key === "maxAttempts" ? 1 : 0)) {
      throw new Error(`${where}: ${RETRY_POLICY_TRAIT}.${key} must be a whole number`);
    }
  }
  return value as Record<string, number | boolean>;
};

export interface SdkSpec {
  /** Namespace fallback for models with no operations. Default `"smithy.unknown"`. */
  readonly namespaceFallback?: string;
  /** PURE marker before schema consts. Default: the shared single marker. */
  readonly pure?: string;
  /** Prelude scalar → schema expression map. Default {@link JSON_PRELUDE}. */
  readonly prelude?: Record<string, string>;
  /** Prelude scalar → TS type map. Default {@link TS_JSON_PRELUDE}. */
  readonly tsPrelude?: Record<string, string>;
  /** Wire member name → TS-facing name. Default: identity. */
  readonly memberName?: (name: string) => string;
  /** Operation shape name → exported const name. Default: lowerFirst. */
  readonly opExportName?: (name: string) => string;
  /**
   * Emit the one-line smithy doc comment above shapes and error classes.
   * Default true. AWS turns this off — its models carry multi-kilobyte HTML
   * docs per shape and the SDK only surfaces operation-level docs.
   */
  readonly shapeDocs?: boolean;
  /**
   * Extra reachability roots beyond the operations' I/O shapes. AWS seeds
   * the error shapes here so their member targets are emitted (error class
   * fields reference schema consts); the error shapes themselves are still
   * emitted as error classes, not schemas.
   */
  readonly extraRoots?: (selected: readonly OpEntry[], shapes: ShapeMap) => Iterable<string>;

  /**
   * Provider member bindings as data, checked in order between the generic
   * header binding and `smithy.api#httpPayload`. The driver's cascade:
   * label → query → header → extraBindings → rawBody (httpPayload) → body.
   *
   * `pipe` is emitted for the member; `tsType` overrides its interface
   * type (e.g. file uploads → `(File | Blob)[]`).
   */
  readonly extraBindings?: ReadonlyArray<{
    readonly trait: string;
    readonly binding: MemberBinding;
    readonly pipe: string;
    readonly tsType?: string;
    /**
     * Bare-payload form: when this binding is the sole member of a
     * (non-paginated) output structure, the whole response IS that
     * member's value — the driver emits the member's type directly and
     * pipes the schema through this root marker for the protocol.
     */
    readonly rootPipe?: string;
  }>;
  /**
   * Which wire-name rule a binding follows. Defaults: the three generic
   * kinds map to themselves, everything else to `"other"` (jsonName).
   */
  readonly wireKind?: (binding: MemberBinding) => "label" | "query" | "header" | "other";
  /** Trait id marking a member nullable (`S.NullOr` + `| null`). */
  readonly nullableTrait?: string;
  /**
   * Blanket-nullable optionals: every optional body member types and
   * decodes as `X | null` in addition to being omittable (`?: X | null`,
   * `S.optional(S.NullOr(X))`). The cloudflare docs pipeline sets this —
   * the v4 API freely returns explicit nulls for absent optional fields,
   * and the v0 SDK surface modeled every optional that way.
   */
  readonly optionalsNullable?: boolean;
  /**
   * Member traits emitted as pipes when present: trait id → pipe builder
   * name in the SDK's traits module. The trait's value is JSON-inlined as
   * the argument (e.g. `"…#keyDictionary": "T.KeyDictionary"` →
   * `T.KeyDictionary({…})`).
   */
  readonly memberTraitPipes?: Readonly<Record<string, string>>;
  /**
   * Extra schema pipes appended after the generic ones, for anything the
   * data tables can't express. The driver emits `T.Label/T.Query/T.Header`
   * (wire-aware), `T.HttpBody()` for rawBody, and `T.Body(wire)` renames —
   * the SDK's traits module must export those core builders under these
   * names.
   */
  readonly memberExtraPipes?: (m: EmittedMember) => string[];
  /** Full override of member pipe emission (rarely needed). */
  readonly memberPipes?: (m: EmittedMember) => string[];
  /** Override the value schema before nullability, bindings and optionality. */
  readonly memberSchema?: (m: EmittedMember, ref: (target: string) => string) => string | undefined;
  /** Function override for member TS types beyond the binding table. */
  readonly memberTsType?: (
    m: EmittedMember,
    tsRef: (target: string) => string,
  ) => string | undefined;

  /**
   * Struct-level pipes for a shape (after the member struct): the http
   * trait on op inputs, service-wide key-dictionary stamping, etc.
   */
  readonly structPipes?: (ctx: {
    readonly id: string;
    readonly isOpIo: boolean;
    readonly httpTrait: unknown | undefined;
    /** Traits of the operation whose INPUT this shape is (undefined otherwise). */
    readonly opTraits: Readonly<Record<string, unknown>> | undefined;
  }) => string[];

  /**
   * Pagination profiles. A profile is the codegen-side description of one
   * paginated wire variant: the Protocol const that decodes it, the
   * strategy passed to makePaginated, the trait-validation rules, and any
   * output member the protocol delivers beyond the modeled shape. SDKs
   * with several pagination styles declare several profiles and select
   * per-op via {@link SdkSpec.paginationProfileFor}.
   */
  readonly paginationProfiles?: Readonly<Record<string, PaginationProfile>>;
  /**
   * Select the profile for a paginated op (from its `smithy.api#paginated`
   * trait / shape). Default: the sole declared profile; with several
   * profiles this becomes required for ops to paginate.
   */
  readonly paginationProfileFor?: (trait: any, op: OpEntry) => string | undefined;

  /**
   * The operations' protocol implements `stream` (core's gRPC protocol
   * does), so server-streaming operations may be emitted as
   * `API.makeStreaming`. Without it, generation fails on one: its
   * `.stream()` would die on every call.
   */
  readonly streams?: boolean;

  /**
   * Service-wide fallback key dictionary stamped on op I/O roots (emitted
   * as a `KEY_DICTIONARY` header const + `T.KeyDictionary(KEY_DICTIONARY)`
   * root pipe). `doc` is the const's doc comment. An entry may list several
   * wire spellings (first = canonical encode name; decode accepts all).
   */
  readonly rootKeyDictionary?: {
    readonly dict: Record<string, string | ReadonlyArray<string>>;
    readonly doc: string;
  };

  /** How operations marked `com.distilled.duplex#upgrade` read their bytes (see `./upgrades.ts`). */
  readonly upgrade?: UpgradeFraming;

  /** Banner suffix: `AUTO-GENERATED by scripts/generate.ts from <note>`. */
  readonly sourceNote?: string;

  /**
   * Operation aliases: re-export the canonical op (and its
   * Request/Response/Error types) under each alias name. Skipped when the
   * target wasn't emitted or the alias name is taken.
   */
  readonly opAliases?: ReadonlyArray<{
    readonly alias: string;
    readonly target: string;
  }>;

  /**
   * Full shape-emission override, checked before the driver's own shape
   * handling. Return the emitted lines to own a shape (e.g. AWS's
   * newtypes, structural unions, event streams), or undefined to let the
   * driver emit it. `selfIdx` is the shape's position in emission order
   * for forward-ref decisions.
   */
  readonly shapeOverride?: (ctx: {
    readonly id: string;
    readonly def: any;
    readonly name: string;
    readonly selfIdx: number;
    readonly ref: (target: string, selfIdx: number) => string;
    readonly tsRef: (target: string) => string;
    readonly members: (d: any) => EmittedMember[];
  }) => string[] | undefined;

  /**
   * Union emission style. `"opaque-cases"`: the TS type is the case union
   * and the schema is `S.Unknown.pipe(T.UnionCases([...case key sets]))` —
   * the protocol discriminates by key-set at decode time (for APIs that
   * return every case's keys with nulls, like Cloudflare's).
   * `"untagged"`: validate the value directly against the case schemas.
   * `"primitive"`: emit unwrapped unions of primitive or enum values.
   */
  readonly unionStyle?: "opaque-cases" | "untagged" | "primitive";
  /**
   * Member trait whose value is the member's own key dictionary (also listed
   * in `memberTraitPipes`). An opaque-cases union cannot carry member pipes,
   * so each case's dictionaries go on `T.UnionCases` instead.
   */
  readonly memberKeyDictionaryTrait?: string;
  /** Full override of union emission. */
  readonly union?: (ctx: {
    readonly name: string;
    readonly caseTargets: readonly string[];
    readonly caseKeys: readonly (readonly string[])[];
    readonly tsRef: (target: string) => string;
  }) => string[];

  /**
   * Trait id carrying error matchers: when present on an error shape, the
   * class is wrapped in `T.applyErrorMatchers(<cls>, <trait value>)`.
   */
  readonly errorMatchersTrait?: string;
  /** Error-class emission details. All optional. */
  readonly errors?: {
    /**
     * Full override of one error class's emission (mirrors shapeOverride):
     * return the emitted lines to own the error, or undefined to fall back
     * to the driver's field/wrap-based emission.
     */
    readonly override?: (ctx: {
      readonly id: string;
      readonly def: any;
      readonly name: string;
    }) => string[] | undefined;
    /**
     * Field lines used when the error shape declares no members.
     * Default: `code` (integer) + `message` (string) — the common REST
     * error envelope.
     */
    readonly defaultFields?: (prelude: Record<string, string>) => string[];
    /** Field line for a declared member. Default: prelude-mapped schema. */
    readonly field?: (name: string, target: string) => string;
    /** Optional wrapper (e.g. matcher application) from the shape's traits. */
    readonly wrap?: (traits: Record<string, any>) => ((cls: string) => string) | undefined;
    /**
     * Declare the fields core fills on every error built from a response:
     * `body`, `headers`, and `retryAfter` on retryable, throttling and
     * server errors (see `responseErrorFields` in core `protocol-http`).
     * Default `true`. Set `false` only for a protocol that builds its errors
     * without core's `matchTypedError`, so the fields would stay empty.
     */
    readonly responseFields?: boolean;
  };

  /**
   * Declarative operation emission — the names the op consts are built
   * from. `operation` overrides this entirely when a provider needs full
   * control of the emitted shape.
   */
  readonly operationDecl?: {
    /** Requirements type in the OperationMethod annotation. */
    readonly contextType: string;
    /** Base of the per-op error union alias (e.g. `CloudflareOpError`). */
    readonly commonErrorType: string;
    /**
     * Error classes appended to every op's `errors: [...]` list. Leave it
     * out: a service's errors go in `serviceErrors`, and a protocol's errors
     * reach every operation through its type.
     */
    readonly commonErrorClasses?: readonly string[];
    /**
     * The errors declared on the service: the name of a list of error
     * classes that `../errors.ts` exports. Every operation gets it as its
     * `serviceErrors`, next to its own `errors`.
     */
    readonly serviceErrors?: string;
    readonly protocol: string;
    /** The retry tag expression (e.g. `Retry.Retry`). Omit to disable retries. */
    readonly retry?: string;
    /**
     * A type intersected with every operation's input: optional members the
     * protocol reads and never sends, e.g. `maxMessageBytes` from
     * `MaxMessageBytesInput` in `@distilled.cloud/core/max-message-bytes`.
     * An input that models a member of the same name keeps its own.
     */
    readonly callInput?: {
      readonly type: string;
      readonly from: string;
      readonly member: string;
    };
    /**
     * Extra config lines inserted before the pagination entry (e.g. AWS's
     * `operationName` and `endpointHostPrefix`).
     */
    readonly extraConfig?: (ctx: OperationEmit) => string[];
    /**
     * The protocol and context of an operation that takes no credentials:
     * its `smithy.api#auth` trait is empty (`[]`), from the spec's
     * `security` or a patch. The protocol sends no credentials, and the
     * context leaves out the credentials service. Without `noAuth`, such an
     * operation uses the default protocol and sends the credentials.
     */
    readonly noAuth?: { readonly protocol: string; readonly contextType: string };
    /**
     * Per-operation `protocol` / `contextType` replacing the declared
     * defaults, e.g. an unauthenticated login endpoint on a public protocol
     * whose context has no credentials. Return `undefined` for the defaults.
     * The header only imports the defaults; a spec that overrides must add
     * the extra imports itself (see {@link SdkSpec.postProcess}).
     */
    readonly overrides?: (ctx: OperationEmit) =>
      | {
          readonly protocol?: string;
          readonly contextType?: string;
          /**
           * The const's whole type annotation, e.g. an intersection of two
           * `API.OperationMethod`s so a call's result type follows its input
           * (GitHub's `Accept` media types). Replaces the default
           * `API.OperationMethod<Input, Output, Error, Context>`.
           */
          readonly typeAnnotation?: string;
        }
      | undefined;
  };
  /** Full override of operation const emission. */
  readonly operation?: (ctx: OperationEmit) => string;

  /**
   * Module header override. The default builds the banner + imports from
   * {@link SdkSpec.operationDecl} names and the conventional module layout
   * (`../traits.ts`, `../protocol.ts`, `../pagination.ts`, `../errors.ts`,
   * `../retry.ts`), re-exports the op error/context types, and emits the
   * `KEY_DICTIONARY` const when {@link SdkSpec.rootKeyDictionary} is set.
   */
  readonly header?: (ctx: { readonly hasPaginated: boolean; readonly model: any }) => string;

  /**
   * Path from a generated module to the package's `src/`, for the default
   * header's imports. Default `..` (`src/services/<name>.ts`); `../..` for
   * modules in a subdirectory (`src/services/graph/<name>.ts`).
   */
  readonly srcPath?: string;

  /** Final pass over the assembled module (e.g. pruning unused imports). */
  readonly postProcess?: (code: string) => string;

  /**
   * Trailing sections after operations (e.g. route-alias re-exports).
   * Receives the set of emitted op export names (mutable — additions are
   * visible to subsequent alias checks).
   */
  readonly footer?: (ctx: { readonly emittedOps: Set<string> }) => string[];
}

export interface GeneratedService {
  code: string;
  operations: number;
  /** The modules of the connections its operations open, by the name of the module it is in. */
  connections: (resource: string) => ReturnType<typeof upgradeModules>;
}

/** The core type of each kind of generated operation. */
const OPERATION_TYPE = {
  plain: "OperationMethod",
  paginated: "PaginatedOperationMethod",
  stream: "StreamingOperationMethod",
  streamable: "StreamableOperationMethod",
} as const;

/** The core function that makes each kind of generated operation. */
const OPERATION_FACTORY = {
  plain: "API.make",
  paginated: "API.makePaginated",
  stream: "API.makeStreaming",
  streamable: "API.makeStreamable",
} as const;

/** Compile one Smithy model into a service module. */
export const generateService = (model: any, spec: SdkSpec): GeneratedService => {
  // `"true" | "false"` request members become real booleans that travel as
  // their string spelling (see boolean-string-enums.ts).
  booleanStringEnums(model);
  const shapes: ShapeMap = model.shapes;
  inheritServiceErrors(shapes);
  const pure = spec.pure ?? PURE;
  const prelude = spec.prelude ?? JSON_PRELUDE;
  const tsPrelude = spec.tsPrelude ?? TS_JSON_PRELUDE;
  const memberName = spec.memberName ?? ((n: string) => n);
  const opExportName = spec.opExportName ?? lowerFirst;

  // 1. Operations — synthesize named Request/Response for Unit I/O so every
  //    operation has an input shape that can carry operation-level traits.
  const operations = collectOperations(shapes);
  const httpFor: Record<string, any> = {}; // input shape id → http trait
  const opTraitsFor: Record<string, Record<string, unknown>> = {}; // input shape id → op traits
  const ns = modelNamespace(operations, shapes, spec.namespaceFallback ?? "smithy.unknown");

  const selected: OpEntry[] = [];
  for (const op of operations) {
    selected.push(op);

    const { input, output } = ensureNamedIo(shapes, op, ns);
    op.def.__input = input;
    op.def.__output = output;

    const http = op.def.traits?.["smithy.api#http"];
    if (http) httpFor[input] = http;
    if (op.def.traits) opTraitsFor[input] = op.def.traits;
  }

  // A model with no operations still emits when the provider roots shapes
  // of its own: GitHub's webhook payloads are types with no operation.
  const extraRoots = [...(spec.extraRoots?.(selected, shapes) ?? [])];
  if (selected.length === 0 && extraRoots.length === 0)
    return { code: "", operations: 0, connections: () => [] };

  // 2. Reachability + dependencies-first order (cycles suspend at refs).
  // An operation that streams only when its input asks also roots its frame.
  const streamWhenOf = (
    op: OpEntry,
  ): { input: Record<string, unknown>; items: string } | undefined =>
    op.def.traits?.[STREAM_WHEN_TRAIT];
  // Each error's documented body shapes: what the operations that list it
  // document for the statuses it matches.
  const errorBodies = new Map<string, string[]>();
  for (const op of selected) {
    const documented = (op.def.traits?.[ERROR_BODIES_TRAIT] ?? []) as Array<{
      status: number;
      target: string;
    }>;
    if (documented.length === 0) continue;
    for (const e of op.def.errors ?? []) {
      const statuses = errorStatuses(shapes[e.target]?.traits, spec.errorMatchersTrait);
      for (const { status, target } of documented) {
        if (!statuses.includes(status) || !shapes[target]) continue;
        const list = errorBodies.get(e.target) ?? [];
        if (!list.includes(target)) list.push(target);
        errorBodies.set(e.target, list);
      }
    }
  }
  const errorBodyTargets = (id: string): string[] => errorBodies.get(id) ?? [];
  const roots = [
    ...selected.flatMap((op) => [
      op.def.__input,
      op.def.__output,
      ...(streamWhenOf(op) ? [streamWhenOf(op)!.items] : []),
    ]),
    ...collectOpErrorIds(selected, shapes).flatMap(errorBodyTargets),
    ...extraRoots,
  ];
  const reachable = reachableFrom(shapes, roots, shapeDeps);
  const order = topoOrder(shapes, reachable, shapeDeps);
  const indexOf = orderIndex(order);
  const resolvedOrThrow = (owner: string, target: unknown): void => {
    if (typeof target === "string" && (isPrelude(target) || Object.hasOwn(shapes, target))) return;
    throw new Error(`${owner}: target ${q(String(target))} is not a shape of the model`);
  };
  for (const op of selected) {
    resolvedOrThrow(op.id, op.def.__input);
    resolvedOrThrow(op.id, op.def.__output);
  }
  for (const id of new Set([...collectOpErrorIds(selected, shapes), ...order]))
    for (const dep of shapeDeps(shapes[id])) resolvedOrThrow(id, dep);

  /**
   * Shape id → the id whose emitted body it shares.
   *
   * Structural aliasing (see the struct emission below) has to cascade: a
   * parent only matches another parent if their MEMBERS render identically,
   * and a member renders as its target's name. So every reference resolves
   * through this map first — once `…ItemGroupRuleGroup` is aliased onto a
   * canonical shape, the parents referencing it start rendering the same
   * text and collapse in turn.
   *
   * Filled in topological order, so a canonical target is always a shape
   * that was already emitted — a back-reference, never a forward one.
   */
  const canonicalId = new Map<string, string>();
  const canon = (target: string): string => canonicalId.get(target) ?? target;

  const rawRef = makeSchemaRef(prelude, indexOf);
  const rawTsRef = makeTsRef(tsPrelude);
  const ref = (target: string, selfIdx: number) => rawRef(canon(target), selfIdx);
  const tsRef = (target: string) => rawTsRef(canon(target));

  // Direction classification for enum openness. Enum ALIASES are emitted
  // CLOSED (exhaustively matchable on reads); request-reachable shapes
  // re-open enum references inline (`X | (string & {})`) so consumers can
  // send tomorrow's values without an SDK update.
  const requestReachable = reachableFrom(
    shapes,
    selected.map((op) => op.def.__input),
    shapeDeps,
  );
  // An event is its operation's input, but the peer sends it.
  const sentReachable = reachableFrom(
    shapes,
    selected
      .filter((op) => op.def.traits?.[MESSAGE_TRAIT]?.kind !== "event")
      .map((op) => op.def.__input),
    shapeDeps,
  );
  const isOpenAlias = (id: string): boolean => OPEN_ENUM_TRAIT in (shapes[id]?.traits ?? {});
  // Discriminant enums: single-value enums required by a union-arm
  // structure (e.g. the worker binding `type: "ai"` literals). These stay
  // CLOSED even on the request side — consumers and the union's TS
  // narrowing rely on the exact literal (v0 parity). An enum its source
  // marks open takes other values, so it is not one.
  const discriminantEnums = new Set<string>();
  for (const d of Object.values(shapes) as any[]) {
    if (d?.type !== "union") continue;
    for (const um of Object.values(d.members ?? {}) as any[]) {
      const arm = shapes[um.target];
      if (arm?.type !== "structure") continue;
      for (const am of Object.values(arm.members ?? {}) as any[]) {
        const t = shapes[am.target];
        if (
          (t?.type === "enum" || t?.type === "intEnum") &&
          Object.keys(t.members ?? {}).length === 1 &&
          !isOpenAlias(am.target) &&
          am.traits?.["smithy.api#required"] !== undefined
        ) {
          discriminantEnums.add(am.target);
        }
      }
    }
  }
  /**
   * TS reference with direction-aware enum openness. Any reference inside a
   * request-reachable shape re-opens the enum inline — including shapes
   * shared with responses (a value you can SEND must accept undocumented
   * members, and response runtime is open regardless). References inside
   * pure response/error shapes stay the plain alias, and so do union-arm
   * discriminant literals and enums whose alias is already open.
   */
  const tsRefAt = (rawTarget: string, ownerId: string): string => {
    const target = canon(rawTarget);
    const base = tsRef(target);
    if (!requestReachable.has(ownerId)) return base;
    if (discriminantEnums.has(target) || isOpenAlias(target)) return base;
    const d = shapes[target];
    if (d?.type === "enum") return `${base} | (string & {})`;
    if (d?.type === "intEnum") return `${base} | (number & {})`;
    return base;
  };

  const wireKind =
    spec.wireKind ??
    ((b: MemberBinding): "label" | "query" | "header" | "other" =>
      b === "label" ? "label" : b === "query" ? "query" : b === "header" ? "header" : "other");

  // The generic binding cascade; provider bindings slot in after headers.
  const extraBindingOf = (traits: Record<string, any>): MemberBinding | undefined => {
    for (const b of spec.extraBindings ?? []) {
      if (b.trait in traits) return b.binding;
    }
    return undefined;
  };
  const bindingOf = (traits: Record<string, any>): MemberBinding =>
    "smithy.api#httpLabel" in traits
      ? "label"
      : "smithy.api#httpQuery" in traits
        ? "query"
        : "smithy.api#httpHeader" in traits
          ? "header"
          : (extraBindingOf(traits) ?? ("smithy.api#httpPayload" in traits ? "rawBody" : "body"));

  // Proto3 JSON leaves out a member that holds its default, so each such
  // member of a response carries the default for the decode to fill in.
  const proto3Json = model.metadata?.[PROTO3_JSON_METADATA] === true;

  // Shapes reachable from any response/error root — used to scope the
  // blanket-nullable-optionals rule to reads (the wire returns explicit
  // nulls; requests only accept null where a nullable trait says so), and
  // the proto3 defaults.
  const responseReachable =
    spec.optionalsNullable === true || proto3Json
      ? reachableFrom(
          shapes,
          [...selected.map((op) => op.def.__output), ...collectOpErrorIds(selected, shapes)],
          shapeDeps,
        )
      : undefined;

  const opInputIds = new Set(selected.map((op) => op.def.__input));
  const memberInfos = (d: any, ownerId?: string): EmittedMember[] =>
    memberBases(d, memberName).map((base) => {
      const traits = base.traits;
      const binding = bindingOf(traits);
      return {
        ...base,
        // A member with a default (Smithy 2.0 `@default`) is always present
        // in a response, so response-only shapes require it. Shapes a
        // request also reaches keep it optional: the sender may omit it.
        // An operation input's idempotency token is optional even when the
        // spec requires it: core fills a missing one on every call.
        required:
          (base.required &&
            !(
              "smithy.api#idempotencyToken" in traits &&
              ownerId !== undefined &&
              opInputIds.has(ownerId)
            )) ||
          (DEFAULT_TRAIT in traits && ownerId !== undefined && !sentReachable.has(ownerId)),
        binding,
        decodingDefault:
          proto3Json &&
          DEFAULT_TRAIT in traits &&
          ownerId !== undefined &&
          responseReachable?.has(ownerId)
            ? { value: traits[DEFAULT_TRAIT] }
            : undefined,
        rawUpload:
          binding === "rawBody" &&
          base.target === "smithy.api#Blob" &&
          ownerId !== undefined &&
          httpFor[ownerId] !== undefined &&
          httpFor[ownerId].contentType !== "multipart",
        wire: smithyWireName(traits, base.name, wireKind(binding)),
        nullable:
          (spec.nullableTrait ? spec.nullableTrait in traits : false) ||
          // Blanket-nullable optionals (v0 surface): every optional BODY
          // member of a response-reachable shape accepts/announces null
          // in addition to being omittable.
          (spec.optionalsNullable === true &&
            ownerId !== undefined &&
            responseReachable?.has(ownerId) === true &&
            !base.required &&
            binding === "body"),
      };
    });

  /** The single value a one-value enum shape fixes, if `target` is one. */
  const soleEnumValue = (target: string): string | undefined => {
    const d = shapes[target];
    if (d?.type !== "enum" || isOpenAlias(target)) return undefined;
    const values = Object.values(d.members ?? {}).map(
      (m: any) => m.traits?.["smithy.api#enumValue"],
    );
    return values.length === 1 && typeof values[0] === "string" ? values[0] : undefined;
  };

  /**
   * The member every case of a union pins to a different literal — the tag
   * the API itself discriminates by (`type: "zone"`, `id: "browser_check"`).
   * Undefined unless every case is a structure carrying that member and no
   * two cases claim the same value.
   */
  const unionDiscriminator = (
    caseTargets: readonly string[],
  ): { key: string; values: string[] } | undefined => {
    if (caseTargets.length < 2) return undefined;
    const perCase = caseTargets.map((t) => {
      const cd = shapes[t];
      if (cd?.type !== "structure") return undefined;
      const tags = new Map<string, string>();
      for (const mi of memberInfos(cd)) {
        const value = soleEnumValue(mi.target);
        if (value !== undefined) tags.set(mi.tsName, value);
      }
      return tags;
    });
    if (perCase.some((tags) => tags === undefined || tags.size === 0)) {
      return undefined;
    }
    for (const key of perCase[0]!.keys()) {
      const values = perCase.map((tags) => tags!.get(key));
      if (values.some((v) => v === undefined)) continue;
      if (new Set(values).size !== values.length) continue;
      return { key, values: values as string[] };
    }
    return undefined;
  };

  // Generic pipes for the smithy bindings (the SDK's traits module exports
  // core's Label/Query/Header/HttpBody/Body builders under these names);
  // provider bindings and member traits append theirs via memberExtraPipes.
  const genericPipes = (info: EmittedMember): string[] => {
    switch (info.binding) {
      case "label":
        return [info.wire === info.tsName ? "T.Label()" : `T.Label(${q(info.wire)})`];
      case "query":
        return [info.wire === info.tsName ? "T.Query()" : `T.Query(${q(info.wire)})`];
      case "header":
        return [
          JSON_HEADER_TRAIT in info.traits
            ? `T.Header(${q(info.wire)}, { json: true })`
            : info.wire === info.tsName
              ? "T.Header()"
              : `T.Header(${q(info.wire)})`,
        ];
      case "rawBody":
        return ["T.HttpBody()"];
      case "body":
        return info.wire !== info.tsName ? [`T.Body(${q(info.wire)})`] : [];
      default:
        return [];
    }
  };

  /** Trait-table pipes: trait value JSON-inlined as the argument. */
  const traitTablePipes = (info: EmittedMember): string[] =>
    Object.entries(spec.memberTraitPipes ?? {})
      .filter(([trait]) => info.traits[trait] !== undefined)
      .map(([trait, builder]) => `${builder}(${JSON.stringify(info.traits[trait])})`);

  const memberPipes =
    spec.memberPipes ??
    ((info: EmittedMember) => [
      ...genericPipes(info),
      // The binding table's pipe (envelope payloads, file uploads, …).
      ...(spec.extraBindings ?? [])
        .filter((b) => b.binding === info.binding && b.trait in info.traits)
        .map((b) => b.pipe),
      ...traitTablePipes(info),
      ...(info.binding === "query"
        ? QUERY_STYLE_PIPES.filter(([trait]) => trait in info.traits).map(([, pipe]) => pipe)
        : []),
      ...(STRING_ENCODED_TRAIT in info.traits ? ["T.StringEncoded()"] : []),
      // Core fills a missing token once per call, before the retry.
      ...("smithy.api#idempotencyToken" in info.traits
        ? [
            info.traits["distilled.idempotency#format"] === "uuidv7"
              ? `T.IdempotencyToken("uuidv7")`
              : "T.IdempotencyToken()",
          ]
        : []),
      ...(spec.memberExtraPipes?.(info) ?? []),
    ]);

  const memberTsTypeOf = (
    info: EmittedMember,
    tsRefFn: (target: string) => string,
  ): string | undefined =>
    (binaryBody(info) ? "BinaryStream" : rawUploadBody(info) ? "RawBody" : undefined) ??
    (BIG_INT_TRAIT in info.traits ? `bigint${info.nullable ? " | null" : ""}` : undefined) ??
    secretTsType(info, tsRefFn) ??
    spec.memberTsType?.(info, tsRefFn) ??
    (spec.extraBindings ?? []).find((b) => b.binding === info.binding && b.tsType !== undefined)
      ?.tsType;

  /**
   * A secret is `Redacted`, in a request and in a response alike: the caller
   * wraps what it sends (the protocol unwraps it for the wire), and the
   * protocol wraps what it decodes (core `sensitive.ts`). That covers the
   * values core redacts: strings, enums and untyped values. A secret whose
   * shape is a structure, a list or a number keeps its own type.
   */
  const secretTsType = (
    info: EmittedMember,
    tsRefFn: (target: string) => string,
  ): string | undefined =>
    SENSITIVE_TRAIT in info.traits && redactable(info.target)
      ? `Redacted.Redacted<${tsRefFn(info.target)}>${info.nullable ? " | null" : ""}`
      : undefined;

  /** A value core's `sensitive.ts` wraps in `Redacted`. */
  const redactable = (rawTarget: string): boolean => {
    const target = canon(rawTarget);
    if (target === "smithy.api#String" || target === "smithy.api#Document") return true;
    if (target === "smithy.api#Blob") return rawTsRef(target) === "string";
    const type = (shapes[target] as { type?: string } | undefined)?.type;
    return type === "string" || type === "enum" || type === "document";
  };

  const memberExpr = (info: EmittedMember, selfIdx: number): string => {
    const binary = binaryBody(info);
    let expr = binary
      ? "BinaryStream"
      : rawUploadBody(info)
        ? "RawBody"
        : BIG_INT_TRAIT in info.traits
          ? `S.BigInt.pipe(T.BigInt(${q(info.traits[BIG_INT_TRAIT])}))`
          : (spec.memberSchema?.(info, (target) => ref(target, selfIdx)) ??
            ref(info.target, selfIdx));
    if (info.nullable) expr = `S.NullOr(${expr})`;
    const pipes = [...memberPipes(info), ...(binary ? ["T.BinaryResponse()"] : [])];
    if (pipes.length) expr = `${expr}.pipe(${pipes.join(", ")})`;
    return expr;
  };

  const emitMember = (info: EmittedMember, selfIdx: number): string => {
    const expr = memberExpr(info, selfIdx);
    const member = info.required ? expr : `S.optional(${expr})`;
    const fill =
      info.decodingDefault === undefined
        ? ""
        : `.pipe(S.withDecodingDefaultKey(${JSON.stringify(info.decodingDefault.value)}))`;
    return `  ${q(info.tsName)}: ${member}${fill},`;
  };

  const opIoShapes = new Set<string>();
  for (const op of selected) {
    opIoShapes.add(op.def.__input);
    opIoShapes.add(op.def.__output);
  }

  // 3. Validate pagination traits: a paginated op must actually carry its
  //    token on the input and its items member on the output, else it
  //    degrades to a plain operation.
  const paginatedOutputs = new Set<string>();
  /** Paginated outputs whose `items` is their sole member (bare-array responses). */
  const rootItemsOutputs = new Set<string>();
  const paginatedItemsRoot = new Map<string, string>();
  /** Op id → its full (possibly dotted) items path, `""` when it has none. */
  const paginatedItemsPath = new Map<string, string>();
  /** Output shape id → the pagination profile that decodes it. */
  const outputProfile = new Map<string, PaginationProfile>();
  /** Op id → its pagination profile (drives protocol/strategy emission). */
  const opProfile = new Map<string, PaginationProfile>();
  const usedProfiles = new Set<PaginationProfile>();
  const profileNames = Object.keys(spec.paginationProfiles ?? {});
  if (profileNames.length > 0) {
    for (const op of selected) {
      const pg = op.def.traits?.[PAGINATED_TRAIT];
      if (!pg) continue;
      // Which profile decodes this op's pages: the selector's answer, or
      // the sole declared profile.
      const profileName =
        spec.paginationProfileFor?.(pg, op) ??
        (profileNames.length === 1 ? profileNames[0] : undefined);
      const profile = profileName ? spec.paginationProfiles![profileName] : undefined;
      if (!profile) continue;
      // An inlined request body's fields are input members too (a POST
      // list method takes its page token in the body).
      const inNames = new Set(
        memberInfos(shapes[op.def.__input] ?? {}).flatMap((m) =>
          SPREAD_TRAIT in m.traits
            ? memberInfos(shapes[m.target] ?? {}).map((b) => b.tsName)
            : [m.tsName],
        ),
      );
      const outNames = new Set(memberInfos(shapes[op.def.__output] ?? {}).map((m) => m.tsName));
      const { ok, itemsRoot } = validatePaginated({
        trait: pg,
        inputNames: inNames,
        outputNames: outNames,
        itemsFallback: profile.itemsFallback,
        syntheticOutputs: new Set(profile.syntheticOutputs ?? []),
        operation: op.id,
      });
      if (ok) {
        const strategy = profile.strategy ?? "paginateWithDefaults";
        const fields =
          profile.requires?.(pg) ??
          (profile.strategy === undefined
            ? defaultStrategyFields(pg)
            : strategyFields(profile.strategy, pg));
        if (fields === undefined) {
          throw new Error(
            `pagination profile "${profileName}": ${strategy} is not a core strategy; ` +
              `declare the trait fields it reads in \`requires\``,
          );
        }
        assertPaginationFields(op.id, strategy, fields, pg);
        op.def.__pagination = pg;
        paginatedOutputs.add(op.def.__output);
        // A profile that injects a page member (Cloudflare's `resultInfo`)
        // needs the struct form to carry it, so its items stay addressable.
        if (outNames.size === 1 && outNames.has(pg.items) && !profile.injectOutputMember)
          rootItemsOutputs.add(op.def.__output);
        paginatedItemsRoot.set(op.def.__output, itemsRoot);
        paginatedItemsPath.set(op.id, String(pg.items ?? profile.itemsFallback ?? ""));
        outputProfile.set(op.def.__output, profile);
        opProfile.set(op.id, profile);
        usedProfiles.add(profile);
      }
    }
  }

  // 4. Error classes from the operations' errors lists.
  const out: string[] = [];
  // Emitted struct body → the name that owns it, for structural aliasing.
  // Keyed on the emitted TEXT, so two shapes collapse only when what they
  // would emit is byte-identical — including member names, targets, docs and
  // pipes. References are already resolved to names at this point, so a
  // difference anywhere in the tree shows up as different text.
  const structBodies = new Map<string, { id: string; name: string }>();
  // Set when any error carries CATEGORY_TRAIT, so the header only imports
  // the category module when something actually uses it.
  let usesCategories = false;
  let usesDuration = false;
  const errorIds = collectOpErrorIds(selected, shapes);
  for (const id of [...errorIds, ...order]) identifierOrThrow(local(id), "shape name");
  for (const op of selected) {
    identifierOrThrow(local(op.id), "operation name");
    identifierOrThrow(opExportName(local(op.id)), "operation export name");
  }
  const errorIdSet = new Set(errorIds);
  const errorNames = new Set(errorIds.map(local));
  const emittedNames = new Set(order.filter((id) => !errorIdSet.has(id)).map(local));

  const shapeDocs = spec.shapeDocs ?? true;

  for (const id of errorIds) {
    const d = shapes[id];
    const name = local(id);
    const doc = oneLine(d.traits?.["smithy.api#documentation"]);
    if (doc && shapeDocs) out.push(`/** ${doc} */`);
    const overridden = spec.errors?.override?.({ id, def: d, name });
    if (overridden) {
      out.push(...overridden);
      continue;
    }
    const errorField =
      spec.errors?.field ??
      ((mn: string, target: string) => `  ${tsKey(mn)}: ${prelude[local(target)] ?? "S.Unknown"},`);
    const fields =
      d.members && Object.keys(d.members).length
        ? Object.entries(d.members).map(([mn, m]: [string, any]) => errorField(mn, m.target))
        : (spec.errors?.defaultFields?.(prelude) ?? [
            errorField("code", "smithy.api#Integer"),
            errorField("message", "smithy.api#String"),
          ]);
    const categoryNames = errorCategories(d.traits);
    const members: string[] = [];
    let bodyType: string | undefined;
    if (spec.errors?.responseFields ?? true) {
      // A documented body is typed, with the raw text of a non-JSON response
      // (an HTML error page from a proxy) as the other case. The schema is
      // for the runtime (core maps the body's keys by it); the class body
      // states the type, since generated schemas are typed `any`.
      const bodies = errorBodyTargets(id);
      const body = bodies.length
        ? `${PURE}S.Union([${bodies
            .map((t) => `S.suspend(() => ${ref(t, Number.MAX_SAFE_INTEGER)})`)
            .join(", ")}, S.String])`
        : undefined;
      const hadBody = fields.some((line) => parseFieldLine(line)?.name === "body");
      fields.push(...responseFieldLines(fields, categoryNames, body));
      if (body !== undefined && !hadBody) {
        bodyType = `${bodies.map(tsRef).join(" | ")} | string`;
      }
    }
    for (const fieldLine of fields) {
      const member = errorFieldMember(fieldLine, { bodyType, emittedNames });
      if (!member) continue;
      if (member.usesDuration) usesDuration = true;
      members.push(member.line);
    }
    const matchers = spec.errorMatchersTrait ? d.traits?.[spec.errorMatchersTrait] : undefined;
    const categories = categoryNames.map((n) => `C.with${n}`);
    if (categories.length) usesCategories = true;
    out.push(
      errorClass({
        name,
        fields,
        members,
        pipes: categories.length ? `.pipe(${categories.join(", ")})` : undefined,
        wrap:
          spec.errors?.wrap?.(d.traits ?? {}) ??
          (matchers
            ? (cls) => `T.applyErrorMatchers(\n${cls},\n${JSON.stringify(matchers)},\n)`
            : undefined),
      }),
    );
  }

  // 5. Every reachable shape in dependency order: explicit TS type next to
  //    a schema const cast to `S.Schema<T>` (the compile-perf pattern).
  order.forEach((id, i) => {
    if (errorIdSet.has(id)) return; // emitted as an error class above
    const d = shapes[id];
    const name = local(id);
    const doc = oneLine(d.traits?.["smithy.api#documentation"]);
    if (doc && shapeDocs) out.push(`/** ${doc} */`);

    const override = spec.shapeOverride?.({
      id,
      def: d,
      name,
      selfIdx: i,
      ref,
      tsRef,
      members: memberInfos,
    });
    if (override) {
      out.push(...override);
      return;
    }

    if (d.type === "structure") {
      // Bare-payload response: single trait-marked member — the response IS
      // that member's value; emit its type + a root marker for the protocol.
      const memberEntriesAll = Object.entries(d.members ?? {});
      const soleMemberRoot =
        // A paginated output keeps its member form so `items` can address
        // it -- unless `items` is that sole member, whose value is then the
        // whole response (core reads the items from the page itself).
        (!paginatedOutputs.has(id) || rootItemsOutputs.has(id)) && memberEntriesAll.length === 1
          ? (spec.extraBindings ?? []).find(
              (b) =>
                b.rootPipe !== undefined &&
                b.trait in ((memberEntriesAll[0]![1] as any).traits ?? {}),
            )
          : undefined;
      if (soleMemberRoot) {
        const [, m] = memberEntriesAll[0]! as [string, any];
        // Alias responses are op roots too — they must carry the service
        // key dictionary so opaque content (union cases, freeform maps)
        // nested in the payload decodes with the same wire mapping as
        // struct-form roots.
        const nullable = spec.nullableTrait !== undefined && spec.nullableTrait in (m.traits ?? {});
        // The member's trait-table pipes (a sensitive mark) move to the
        // root with its payload, and so does the TS type they imply.
        const rootMember: EmittedMember = { ...memberInfos(d, id)[0]!, nullable };
        const traitPipes = traitTablePipes(rootMember);
        const rootPipes = [
          soleMemberRoot.rootPipe,
          ...traitPipes,
          ...(spec.rootKeyDictionary && opIoShapes.has(id)
            ? [`T.KeyDictionary(KEY_DICTIONARY)`]
            : []),
        ];
        const rootType =
          (traitPipes.length ? memberTsTypeOf(rootMember, tsRef) : undefined) ??
          `${tsRef(m.target)}${nullable ? " | null" : ""}`;
        out.push(`export type ${name} = ${rootType};`);
        out.push(
          suspendConst({
            name,
            pure,
            multiline: true,
            annotateIdentifier: true,
            castTo: `S.Schema<${name}>`,
            expr: `${nullable ? `S.NullOr(${ref(m.target, i)})` : ref(m.target, i)}.pipe(${rootPipes.join(", ")})`,
          }),
        );
        return;
      }

      // Paginated outputs deliver their items member — required, unless
      // the profile says an empty page leaves it out.
      const itemsRoot = outputProfile.get(id)?.itemsMayBeAbsent
        ? undefined
        : paginatedItemsRoot.get(id);
      const allInfos = memberInfos(d, id).map((info) =>
        info.tsName === itemsRoot ? { ...info, required: true } : info,
      );
      // An inlined request body (see ./flatten-payload.ts): the shape
      // extends the body's struct and interface instead of copying them.
      const spread = allInfos.find((info) => SPREAD_TRAIT in info.traits);
      const infos = spread ? allInfos.filter((info) => info !== spread) : allInfos;
      const fields = infos.flatMap((info) =>
        interfaceField({
          name: info.tsName,
          optional: !info.required,
          doc: info.doc,
          type:
            memberTsTypeOf(info, tsRef) ??
            `${tsRefAt(info.target, id)}${info.nullable ? " | null" : ""}`,
        }),
      );
      const members = infos.map((info) => emitMember(info, i));
      const inject = outputProfile.get(id)?.injectOutputMember;
      if (inject && !infos.some((m) => m.tsName === inject.tsName)) {
        fields.push(...inject.interfaceLines);
        members.push(inject.structLine);
      }
      const closed = members.length ? `S.Struct({\n${members.join("\n")}\n})` : `S.Struct({})`;
      // Open object: keys beyond the declared members are typed `unknown`.
      // A typed value (OpenAPI `additionalProperties: {schema}`) would have
      // to accept every declared member's type too, so it stays `unknown`.
      const open = ADDITIONAL_PROPERTIES_TRAIT in (d.traits ?? {});
      if (open) fields.push(`  [key: string]: unknown;`);
      const struct = spread
        ? `S.Extend(${ref(spread.target, i)}, ${closed})`
        : open
          ? `S.StructWithRest(${closed}, [S.Record(S.String, S.Unknown)])`
          : closed;
      const structCtx = {
        id,
        isOpIo: opIoShapes.has(id),
        httpTrait: httpFor[id],
        opTraits: opTraitsFor[id],
      };
      const pipes = spec.structPipes?.(structCtx) ?? [
        ...(structCtx.httpTrait ? [`T.Http(${JSON.stringify(structCtx.httpTrait)})`] : []),
        ...(spec.rootKeyDictionary && structCtx.isOpIo ? [`T.KeyDictionary(KEY_DICTIONARY)`] : []),
      ];
      const tail = pipes.map((p) => `.pipe(${p})`).join("");

      // Shapes whose emitted body is byte-identical are one shape wearing
      // many names. The docs pipelines generate a fresh copy of every nested
      // shape per operation, so cloudflare's zero_trust carries 374 copies of
      // `{ group?: unknown }` — one per operation x application type x
      // include/exclude/require — and 72% of its 16,800 structures are
      // redundant that way.
      //
      // Emit the body once and alias the rest to it. The public name is kept,
      // so nothing about the surface changes; only the duplicate bodies go.
      // Operation I/O is excluded: those carry the operation's Http trait and
      // must never be merged onto one another.
      const bodyKey = `${JSON.stringify(fields)}|${struct}${tail}`;
      const canonical = structCtx.isOpIo ? undefined : structBodies.get(bodyKey);
      if (canonical !== undefined) {
        out.push(`export type ${name} = ${canonical.name};`);
        out.push(`export const ${name} = ${canonical.name};\n`);
        // Later shapes referencing this one now render the canonical name,
        // which is what lets their bodies collapse too.
        canonicalId.set(id, canonical.id);
      } else {
        if (!structCtx.isOpIo) {
          structBodies.set(bodyKey, { id, name });
        }
        if (spread) {
          // Body fields a path or query member shadows are left out.
          const own = new Set(infos.map((info) => info.tsName));
          const shadowed = memberInfos(shapes[spread.target] ?? {})
            .map((m) => m.tsName)
            .filter((n) => own.has(n));
          const base = tsRefAt(spread.target, id);
          const parent = shadowed.length
            ? `Omit<${base}, ${shadowed.map((n) => JSON.stringify(n)).join(" | ")}>`
            : base;
          out.push(
            fields.length
              ? `export interface ${name} extends ${parent} {\n${fields.join("\n")}\n}`
              : `export interface ${name} extends ${parent} {}`,
          );
        } else {
          out.push(interfaceDecl(name, fields));
        }
        out.push(
          suspendConst({
            name,
            pure,
            multiline: true,
            annotateIdentifier: true,
            castTo: `S.Schema<${name}>`,
            expr: `${struct}${tail}`,
          }),
        );
      }
    } else if (d.type === "list" || d.type === "map") {
      // The element takes a structure member's traits, so a sensitive one
      // types and decodes as Redacted.
      const [elemName, elem] = d.type === "list" ? ["member", d.member] : ["value", d.value];
      const traits = elem.traits ?? {};
      const member: EmittedMember = {
        name: elemName,
        tsName: elemName,
        wire: elemName,
        target: elem.target,
        binding: "body",
        required: true,
        nullable: spec.nullableTrait !== undefined && spec.nullableTrait in traits,
        doc: undefined,
        traits,
      };
      const elemType =
        memberTsTypeOf(member, tsRef) ??
        `${tsRefAt(member.target, id)}${member.nullable ? " | null" : ""}`;
      const elemExpr = memberExpr(member, i);
      out.push(
        d.type === "list"
          ? `export type ${name} = Array<${elemType}>;`
          : `export type ${name} = { [key: string]: ${elemType} | undefined };`,
      );
      out.push(
        `export const ${name} = ${pure}${d.type === "list" ? `S.Array(${elemExpr})` : `S.Record(S.String, ${elemExpr})`} as any as S.Schema<${name}>;\n`,
      );
    } else if (d.type === "union") {
      // A union arm targeting the union itself carries no information
      // (`type X = X | A | B` ≡ `A | B`) and is an illegal circular type
      // alias. Specs produce them: atlas's OnlineArchiveSchedule is a
      // discriminated oneOf whose DEFAULT arm is `allOf: [$ref <the union
      // itself>]`, so the arm resolves back to its own parent.
      const caseTargets = Object.values(d.members ?? {})
        .map((m: any) => m.target)
        .filter((t: string) => t !== id);
      const caseKeys = caseTargets.map((t: string) => {
        const cd = shapes[t];
        return cd?.type === "structure" ? memberInfos(cd).map((mi) => mi.tsName) : [];
      });
      if (spec.union) {
        out.push(...spec.union({ name, caseTargets, caseKeys, tsRef }));
      } else if (spec.unionStyle === "untagged") {
        const sensitivePipe = spec.memberTraitPipes?.[SENSITIVE_TRAIT];
        const arms = Object.values<any>(d.members ?? {})
          .filter((m) => m.target !== id)
          .map((m) => ({
            target: m.target as string,
            secret:
              sensitivePipe !== undefined &&
              SENSITIVE_TRAIT in (m.traits ?? {}) &&
              redactable(m.target),
          }));
        const armType = (a: (typeof arms)[number]) =>
          a.secret ? `Redacted.Redacted<${tsRefAt(a.target, id)}>` : tsRefAt(a.target, id);
        const armSchema = (a: (typeof arms)[number]) =>
          a.secret ? `${ref(a.target, i)}.pipe(${sensitivePipe}({}))` : ref(a.target, i);
        out.push(
          `export type ${name} = ${arms.map(armType).join(" | ") || "never"};`,
          `export const ${name} = ${pure}S.Union([${arms.map(armSchema).join(", ")}]) as any as S.Schema<${name}>;\n`,
        );
      } else if (
        spec.unionStyle === "primitive" &&
        caseTargets.length > 0 &&
        caseTargets.every(
          (target) =>
            ["string", "number", "boolean"].includes(tsRef(target)) ||
            shapes[target]?.type === "enum" ||
            shapes[target]?.type === "intEnum",
        )
      ) {
        // Primitive unions keep response enums open to match S.String/S.Number.
        const primitiveType = (target: string) => {
          const type = tsRef(target);
          if (isOpenAlias(target)) return type;
          if (shapes[target]?.type === "enum") return `${type} | (string & {})`;
          if (shapes[target]?.type === "intEnum") return `${type} | (number & {})`;
          return type;
        };
        out.push(
          `export type ${name} = ${caseTargets.map(primitiveType).join(" | ")};`,
          `export const ${name}: S.Schema<${name}> = ${pure}S.Union([${caseTargets.map((t) => ref(t, i)).join(", ")}]);\n`,
        );
      } else if (spec.unionStyle === "opaque-cases") {
        const disc = unionDiscriminator(caseTargets);
        const dictTrait = spec.memberKeyDictionaryTrait;
        const dictionaries = caseTargets.map((t: string) => {
          const cd = shapes[t];
          return dictTrait && cd?.type === "structure"
            ? Object.fromEntries(
                memberInfos(cd)
                  .filter((mi) => mi.traits[dictTrait] !== undefined)
                  .map((mi) => [mi.tsName, mi.traits[dictTrait]]),
              )
            : {};
        });
        const hasDictionaries = dictionaries.some((d) => Object.keys(d).length > 0);
        const args = [
          JSON.stringify(caseKeys),
          ...(disc ? [JSON.stringify(disc)] : hasDictionaries ? ["undefined"] : []),
          ...(hasDictionaries ? [JSON.stringify(dictionaries)] : []),
        ];
        out.push(
          `export type ${name} = ${caseTargets.map((t) => tsRefAt(t, id)).join(" | ") || "unknown"};`,
          `export const ${name} = ${pure}S.Unknown.pipe(T.UnionCases(${args.join(", ")}));\n`,
        );
      } else {
        throw new Error(`no union emission configured for shape ${id} — set unionStyle or union`);
      }
    } else if (d.type === "enum") {
      const values = Object.values(d.members ?? {})
        .map((m: any) => m.traits?.["smithy.api#enumValue"])
        .filter((v: unknown): v is string => typeof v === "string");
      out.push(...enumDecl({ name, values, pure, open: isOpenAlias(id) }));
    } else if (d.type === "intEnum") {
      // CLOSED numeric literal union alias (`type Y = 1 | 30`); INPUT
      // references re-open it inline (`Y | (number & {})`). Schema stays
      // S.Number (protocols never validate enum membership).
      const values = Object.values(d.members ?? {})
        .map((m: any) => m.traits?.["smithy.api#enumValue"])
        .filter((v: unknown): v is number => typeof v === "number");
      const union = values.length
        ? [...values, ...(isOpenAlias(id) ? ["(number & {})"] : [])].join(" | ")
        : "number";
      out.push(`export type ${name} = ${union};`, `export const ${name} = S.Number;\n`);
    }
  });

  // 6. Operations — declarative emission from the names in operationDecl,
  //    unless the provider overrides the whole shape.
  /**
   * The element type `.items()` yields, resolved from the pagination
   * trait's items PATH against the response shape.
   *
   * `makePaginated` can't infer this — the path is a runtime string — and
   * the structural `API.PaginatedItem` fallback only recognizes bare arrays
   * and `{ result: […] }` envelopes, so every other envelope degrades to
   * `unknown` (distilled #302). Resolving it here and passing it as an
   * explicit type argument is what makes `.items()` typed.
   *
   * Returns undefined when the path doesn't lead to a list, which leaves
   * the annotation on the structural fallback rather than asserting a type
   * the shape doesn't support.
   */
  const paginatedItemTsType = (outputId: string, itemsPath: string): string | undefined => {
    // No items path: `.items()` is a page passthrough at runtime, so an
    // item IS a whole response.
    if (!itemsPath) return tsRef(outputId);
    let id: string = outputId;
    // Whether the path crossed a list on the way down (`"edges.node"` on a
    // Relay connection). When it did, the path itself is what fans out, so
    // the value it lands on IS one item — it needn't be a list again.
    let fannedOut = false;
    for (const segment of itemsPath.split(".")) {
      let def: any = shapes[id];
      if (def?.type === "list") {
        id = def.member.target as string;
        def = shapes[id];
        fannedOut = true;
      }
      if (def?.type !== "structure") return undefined;
      const info = memberInfos(def).find((m) => m.tsName === segment);
      if (!info) return undefined;
      id = info.target;
    }
    const last: any = shapes[id];
    if (last?.type === "list") return tsRef(last.member.target);
    return fannedOut ? tsRef(id) : undefined;
  };

  /** Members a trait sets on every call, under the names callers see. */
  const fixedInput = (op: OpEntry, trait: string, input: Readonly<Record<string, unknown>>) => {
    const members = memberInfos(shapes[op.def.__input] ?? {});
    return Object.fromEntries(
      Object.entries(input).map(([name, value]) => {
        const member = members.find((m) => m.name === name);
        if (member === undefined) {
          throw new Error(`${op.id}: ${trait} input member ${name} is not in the input`);
        }
        return [member.tsName, value];
      }),
    );
  };

  const upgrades: UpgradeOperation[] = [];
  const usedProtocols = new Set<string>();
  let usedNoAuth = false;
  const emitOperation =
    spec.operation ??
    ((ctx: OperationEmit): string => {
      const decl = spec.operationDecl;
      if (!decl) {
        throw new Error("SdkSpec needs either operationDecl or operation");
      }
      const errList = [...ctx.errorNames, ...(decl.commonErrorClasses ?? [])];
      const auth = ctx.op.def.traits?.["smithy.api#auth"];
      const noAuth = decl.noAuth !== undefined && Array.isArray(auth) && auth.length === 0;
      if (noAuth) usedNoAuth = true;
      const overrides: ReturnType<NonNullable<typeof decl.overrides>> =
        decl.overrides?.(ctx) ?? (noAuth ? decl.noAuth : undefined);
      const contextType = overrides?.contextType ?? decl.contextType;
      const paginated = ctx.pagination !== undefined;
      const streamWhen = paginated ? undefined : streamWhenOf(ctx.op);
      // `stream`: every response is a stream, so the call returns it.
      // `streamable`: a normal call; `.stream()` sends the input that asks
      // for a stream (`streamWhen`).
      const kind: "plain" | "paginated" | "stream" | "streamable" = paginated
        ? "paginated"
        : streamWhen !== undefined
          ? "streamable"
          : streamsOutput(ctx.op.def.traits)
            ? "stream"
            : "plain";
      if ((kind === "stream" || kind === "streamable") && !spec.streams) {
        throw new Error(
          `${ctx.op.id}: a server-streaming operation needs a protocol that streams; ` +
            "set `streams: true` on the SdkSpec only if its protocol implements `stream`",
        );
      }
      const extraConfig = decl.extraConfig?.(ctx) ?? [];
      const streamMediaType =
        kind === "stream" || kind === "streamable"
          ? streamMediaTypeOf(ctx.op.def.traits)
          : undefined;
      if (streamMediaType !== undefined && !extraConfig.some((l) => /^framing\s*:/.test(l))) {
        throw new Error(
          `${ctx.op.id}: streams as ${streamMediaType} but the SdkSpec sets no \`framing\` for it: ` +
            "return one from `operationDecl.extraConfig`, or `.stream()` would fail on every call" +
            (streamsSseEvents(ctx.op.def.traits)
              ? "; its messages are whole SSE events, so frame them with `Sse.make({ envelope: true })`"
              : ""),
        );
      }
      const streamLines: string[] = [];
      let streamInputNames: string[] = [];
      if (streamWhen !== undefined) {
        if (shapes[streamWhen.items] === undefined) {
          throw new Error(
            `${ctx.op.id}: ${STREAM_WHEN_TRAIT} items ${streamWhen.items} is not a shape`,
          );
        }
        const fixed = fixedInput(ctx.op, STREAM_WHEN_TRAIT, streamWhen.input);
        streamInputNames = Object.keys(fixed);
        streamLines.push(
          `items: ${ref(streamWhen.items, indexOf.size)}`,
          `streamInput: ${JSON.stringify(fixed)}`,
        );
      }
      const itemTsType = paginated
        ? paginatedItemTsType(ctx.op.def.__output, paginatedItemsPath.get(ctx.op.id) ?? "")
        : streamWhen !== undefined
          ? tsRef(streamWhen.items)
          : undefined;
      const callInput =
        decl.callInput !== undefined &&
        !memberInfos(shapes[ctx.op.def.__input] ?? {}).some(
          (m) => m.tsName === decl.callInput!.member,
        )
          ? ` & ${decl.callInput.type}`
          : "";
      const inputType =
        streamInputNames.length === 0
          ? ctx.inputName
          : `Omit<${ctx.inputName}, ${streamInputNames.map((n) => JSON.stringify(n)).join(" | ")}>`;
      const typeAnnotation =
        overrides?.typeAnnotation ??
        `API.${OPERATION_TYPE[kind]}<\n` +
          `  ${inputType}${callInput},\n` +
          `  ${ctx.outputTsType},\n` +
          `  ${ctx.opName}Error,\n` +
          `  ${contextType}` +
          (itemTsType ? `,\n  ${itemTsType}\n` : `\n`) +
          `>`;
      const protocol =
        (paginated && opProfile.get(ctx.op.id)?.protocol) || overrides?.protocol || decl.protocol;
      usedProtocols.add(protocol);
      const config =
        `{\n` +
        `  input: ${ctx.inputName},\n` +
        `  output: ${ctx.outputSchema},\n` +
        `  errors: [${errList.join(", ")}],\n` +
        (decl.serviceErrors ? `  serviceErrors: ${decl.serviceErrors},\n` : "") +
        `  protocol: ${protocol},\n` +
        (decl.retry ? `  retry: ${decl.retry},\n` : "") +
        extraConfig.map((l) => `  ${l},\n`).join("") +
        streamLines.map((l) => `  ${l},\n`).join("") +
        ctx.telemetry.map((l) => `  ${l},\n`).join("") +
        (ctx.retryPolicy !== undefined ? `  ${ctx.retryPolicy},\n` : "") +
        (paginated ? `  pagination: ${JSON.stringify(ctx.pagination)} as const,\n` : "") +
        `}`;
      return [
        errorUnionAlias(ctx.opName, ctx.errorNames, decl.commonErrorType),
        ...(ctx.doc ? [`/** ${ctx.doc} */`] : []),
        operationConst({
          exportName: ctx.exportName,
          typeAnnotation,
          factory: OPERATION_FACTORY[kind],
          pure,
          extraArg: paginated ? opProfile.get(ctx.op.id)?.strategy : undefined,
          config,
          // `makePaginated` infers the items element from the structural
          // fallback; an explicit item type needs the same `as any as`
          // idiom the schema consts use.
          // An overridden annotation (overloads) is narrower than what
          // `API.make` infers from the schemas, by construction.
          castToAnnotation: itemTsType !== undefined || overrides?.typeAnnotation !== undefined,
        }),
      ].join("\n");
    });

  // Telemetry traits → the TELEMETRY module const and each op's `span`.
  // Telemetry extension modules this file uses: namespace -> module.
  const telemetryImports = new Map<string, string>();
  const TX_NAME = ["TxName", "@distilled.cloud/core/telemetry-name-template"] as const;
  const TX_MESSAGE = ["TxMessage", "@distilled.cloud/core/telemetry-message-context"] as const;
  const TX_HOST = ["TxHost", "@distilled.cloud/core/telemetry-host-rules"] as const;
  const TX_XRAY = ["TxXray", "@distilled.cloud/core/telemetry-xray"] as const;
  const TX_LAMBDA = ["TxLambda", "@distilled.cloud/core/telemetry-lambda-context"] as const;
  const TX_STREAM = ["TxStream", "@distilled.cloud/core/telemetry-stream"] as const;
  /** Message trace context: format and direction -> module and function. */
  const MESSAGE_FORMATS: Record<string, readonly [readonly [string, string], string]> = {
    "awsMessageAttributes/inject": [TX_MESSAGE, "injectAwsMessageAttributes"],
    "awsMessageAttributes/extract": [TX_MESSAGE, "extractAwsMessageAttributes"],
    "xrayTraceHeader/inject": [TX_XRAY, "injectTraceHeader"],
    "lambdaClientContext/inject": [TX_LAMBDA, "injectLambdaClientContext"],
  };
  const use = ([ns, mod]: readonly [string, string]): string => {
    telemetryImports.set(ns, mod);
    return ns;
  };
  const serviceTelemetry = (() => {
    const svc = Object.values(shapes).find((d: any) => d?.type === "service") as any;
    return svc?.traits?.[TELEMETRY_SERVICE_TRAIT] ?? model?.metadata?.[TELEMETRY_SERVICE_TRAIT];
  })();
  // The rules most operations of this module follow (see core
  // `Telemetry.operationInfo`): each op's `span` then holds only what
  // differs. Inferred from the traits, so any model works.
  const telemetryRules = (() => {
    const mostCommon = (values: string[]) => {
      const counts = new Map<string, number>();
      for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
      return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
    };
    let withTemplate = 0;
    let traced = 0;
    // Operation attributes most operations share, hoisted to TELEMETRY.
    const shared = new Map<string, number>();
    const prefixes: string[] = [];
    const services: string[] = [];
    const namespaces: string[] = [];
    // Path-label property -> single-rule attribute name -> count, to hoist
    // a label most operations name the same non-default way.
    const labelUses = new Map<string, Map<string, number>>();
    for (const op of selected) {
      const trait = op.def.traits?.[TELEMETRY_OPERATION_TRAIT];
      if (trait === undefined) continue;
      const x = local(op.id);
      traced++;
      if (trait.attributes?.["url.template"] !== undefined) withTemplate++;
      for (const [key, value] of Object.entries(trait.attributes ?? {})) {
        if (key === "url.template") continue;
        const pair = JSON.stringify([key, value]);
        shared.set(pair, (shared.get(pair) ?? 0) + 1);
      }
      if (typeof trait.name === "string" && trait.name.endsWith(`.${x}`)) {
        prefixes.push(trait.name.slice(0, -(x.length + 1)));
      }
      if (typeof trait.method === "string" && trait.method.endsWith(`/${x}`)) {
        services.push(trait.method.slice(0, -(x.length + 1)));
      }
      for (const m of memberInfos(shapes[op.def.__input] ?? {})) {
        if (!("smithy.api#httpLabel" in m.traits)) continue;
        const rules = m.traits[TELEMETRY_ATTRIBUTES_TRAIT] as any[] | undefined;
        const tail = `.${telemetrySnakeCase(m.tsName)}`;
        if (rules?.length === 1 && !rules[0].transform && rules[0].name.endsWith(tail)) {
          namespaces.push(rules[0].name.slice(0, -tail.length));
        }
        const uses = labelUses.get(m.tsName) ?? new Map<string, number>();
        const key = rules?.length === 1 && !rules[0].transform ? rules[0].name : "";
        uses.set(key, (uses.get(key) ?? 0) + 1);
        labelUses.set(m.tsName, uses);
      }
    }
    const hoisted: Record<string, unknown> = {};
    for (const [pair, count] of shared) {
      const [key, value] = JSON.parse(pair) as [string, unknown];
      if (count * 2 > traced && !(key in hoisted)) hoisted[key] = value;
    }
    const labels = mostCommon(namespaces);
    const labelNames: Record<string, string> = {};
    // Only modules that derive labels (a `labels` rule) can rename them.
    for (const [property, uses] of labels === undefined ? [] : labelUses) {
      const total = [...uses.values()].reduce((a, b) => a + b, 0);
      const [name, count] = [...uses].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]!;
      const fallback =
        labels === undefined ? undefined : `${labels}.${telemetrySnakeCase(property)}`;
      if (name !== "" && name !== fallback && count * 2 > total) labelNames[property] = name;
    }
    return {
      prefix: mostCommon(prefixes),
      service: mostCommon(services),
      labels,
      labelNames,
      hoisted,
      // Most operations of RPC protocols have no url.template.
      templates: withTemplate * 2 >= traced,
    };
  })();
  const sameRules = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  /** An object literal: `data` as JSON plus `key: code` entries (no spread, so it stays compact). */
  const objectCode = (data: Record<string, unknown>, extra: readonly string[]): string => {
    const json = JSON.stringify(data);
    if (extra.length === 0) return json;
    return `${json.slice(0, -1)}${json === "{}" ? "" : ", "}${extra.join(", ")}}`;
  };
  const telemetryLines = (op: OpEntry): string[] => {
    const trait = op.def.traits?.[TELEMETRY_OPERATION_TRAIT];
    if (trait === undefined) return [];
    const x = local(op.id);
    const members = memberInfos(shapes[op.def.__input] ?? {});
    // Member rules keyed by the input property the caller passes, and by
    // the output property the call returns.
    const input: Record<string, unknown> = {};
    for (const m of members) {
      const rules = m.traits[TELEMETRY_ATTRIBUTES_TRAIT] as readonly unknown[] | undefined;
      if (rules?.length) input[m.tsName] = rules;
    }
    const output: Record<string, unknown> = {};
    for (const m of memberInfos(shapes[op.def.__output] ?? {})) {
      const rules = m.traits[TELEMETRY_ATTRIBUTES_TRAIT] as readonly unknown[] | undefined;
      if (rules?.length) output[m.tsName] = rules;
    }
    const uri = (op.def.traits?.["smithy.api#http"] as { uri?: string } | undefined)?.uri;
    // What the runtime derives from the input's T.Http, when the module
    // derives templates; anything else is stated on the op.
    const derivedTemplate = telemetryRules.templates ? uri?.split("?")[0] : undefined;
    // Message context names Smithy members; the runtime reads TS properties.
    const tsName = (shapeId: string | undefined, member: string | undefined) =>
      member === undefined
        ? undefined
        : (memberInfos(shapes[shapeId ?? ""] ?? {}).find((m) => m.name === member)?.tsName ??
          member);
    const itemOf = (shapeId: string, list: string | undefined): string | undefined => {
      if (list === undefined) return shapeId;
      const target = (shapes[shapeId]?.members ?? {})[list]?.target;
      const listShape = target ? shapes[target] : undefined;
      return listShape?.type === "list" ? listShape.member?.target : undefined;
    };
    const message = (ctx: any, shapeId: string) => {
      if (ctx === undefined) return undefined;
      const item = itemOf(shapeId, ctx.list);
      const out: Record<string, unknown> = { ...ctx };
      if (ctx.list !== undefined) out.list = tsName(shapeId, ctx.list);
      for (const key of ["member", "envelope", "system", "messageId"]) {
        if (ctx[key] !== undefined) out[key] = tsName(item, ctx[key]);
      }
      for (const key of ["request", "systemRequest"]) {
        if (ctx[key] !== undefined) out[key] = tsName(op.def.__input, ctx[key]);
      }
      return out;
    };
    const { nameTemplate, inject, extract, stream, ...data } = trait;
    let span: Record<string, unknown>;
    {
      const { name, method, attributes, ...rest } = data;
      const { "url.template": template, ...ownAttributes } = attributes ?? {};
      // The trait's url.template: derived, stated, or switched off.
      let templateFlag: false | undefined;
      if (template === undefined) {
        // The input may still carry a default T.Http (AWS RPC protocols).
        if (telemetryRules.templates) templateFlag = false;
      } else if (template !== derivedTemplate) {
        ownAttributes["url.template"] = template;
      }
      // Hoisted attributes: drop the shared value, null out a missing one.
      for (const [key, value] of Object.entries(telemetryRules.hoisted)) {
        if (!(key in ownAttributes)) ownAttributes[key] = null;
        else if (sameRules(ownAttributes[key], value)) delete ownAttributes[key];
      }
      // Labels the runtime derives; an entry here replaces the derived one.
      const overrides: Record<string, unknown> = {};
      const derived = new Set<string>();
      if (telemetryRules.labels !== undefined) {
        for (const m of members) {
          if (!("smithy.api#httpLabel" in m.traits)) continue;
          derived.add(m.tsName);
          const want = [
            {
              name:
                telemetryRules.labelNames[m.tsName] ??
                `${telemetryRules.labels}.${telemetrySnakeCase(m.tsName)}`,
            },
          ];
          if (!sameRules(input[m.tsName], want)) overrides[m.tsName] = input[m.tsName] ?? [];
        }
      }
      for (const [property, rules] of Object.entries(input)) {
        if (!derived.has(property)) overrides[property] = rules;
      }
      span = {
        op: x,
        ...(templateFlag === false ? { template: false } : {}),
        ...(name !== `${telemetryRules.prefix}.${x}` ? { name } : {}),
        ...(method !== `${telemetryRules.service}/${x}` ? { method } : {}),
        ...rest,
        ...(Object.keys(ownAttributes).length > 0 ? { attributes: ownAttributes } : {}),
        ...(Object.keys(overrides).length > 0 ? { input: overrides } : {}),
        ...(Object.keys(output).length > 0 ? { output } : {}),
      };
    }
    // Features few operations use are functions from their own core
    // modules, imported only by the generated modules that need them.
    const extensions: string[] = [];
    if (nameTemplate !== undefined) {
      extensions.push(`rename: ${use(TX_NAME)}.nameTemplate(${JSON.stringify(nameTemplate)})`);
    }
    for (const [key, ctx, shapeId] of [
      ["inject", inject, op.def.__input],
      ["extract", extract, op.def.__output],
    ] as const) {
      if (ctx === undefined) continue;
      const target = MESSAGE_FORMATS[`${ctx.format}/${key}`];
      if (target === undefined) {
        throw new Error(`${op.id}: no telemetry ${key} for message format ${ctx.format}`);
      }
      const { format: _format, ...place } = message(ctx, shapeId)!;
      extensions.push(`${key}: ${use(target[0])}.${target[1]}(${JSON.stringify(place)})`);
    }
    if (stream !== undefined) {
      const rule: Record<string, unknown> = {
        ...stream,
        member: tsName(op.def.__output, stream.member),
      };
      if (stream.events !== undefined) {
        // Event rules are keyed by the stream union's members.
        const union = (shapes[op.def.__output]?.members ?? {})[stream.member]?.target;
        rule.events = Object.fromEntries(
          Object.entries(stream.events).map(([event, rules]) => [tsName(union, event), rules]),
        );
      }
      extensions.push(`hold: ${use(TX_STREAM)}.holdForStream(${JSON.stringify(rule)})`);
    }
    const spanCode =
      extensions.length > 0
        ? objectCode(span, extensions)
        : Object.keys(span).length === 1 && span.op !== undefined
          ? JSON.stringify(span.op)
          : JSON.stringify(span);
    return [
      ...(serviceTelemetry !== undefined ? ["telemetry: TELEMETRY"] : []),
      `span: ${spanCode}`,
    ];
  };

  const serviceRetryPolicy = (() => {
    const svc = Object.values(shapes).find((d: any) => d?.type === "service") as any;
    const trait = svc?.traits?.[RETRY_POLICY_TRAIT];
    return trait === undefined ? undefined : retryPolicyOf(trait, "service");
  })();
  const retryPolicyLine = (op: { id: string; def: any }): string | undefined => {
    const own = op.def.traits?.[RETRY_POLICY_TRAIT];
    const merged = {
      ...serviceRetryPolicy,
      ...(own === undefined ? {} : retryPolicyOf(own, op.id)),
    };
    return Object.keys(merged).length === 0 ? undefined : `retryPolicy: ${JSON.stringify(merged)}`;
  };

  for (const op of selected) {
    const opName = local(op.id);
    const errNames = ((op.def.errors ?? []) as Array<{ target: string }>)
      .map((e) => local(e.target))
      .filter((n) => errorNames.has(n));
    out.push(
      emitOperation({
        op,
        opName,
        exportName: opExportName(opName),
        inputName: local(op.def.__input),
        outputName: local(op.def.__output),
        outputTsType: tsRef(op.def.__output),
        outputSchema: ref(op.def.__output, indexOf.size),
        errorNames: errNames,
        inputOptional:
          shapes[op.def.__input]?.type !== "union" &&
          memberInfos(shapes[op.def.__input] ?? {}, op.def.__input).every((m) => !m.required),
        outputMembers: shapes[op.def.__output]?.members,
        doc: oneLine(op.def.traits?.["smithy.api#documentation"]),
        pagination: op.def.__pagination,
        telemetry: telemetryLines(op),
        retryPolicy: retryPolicyLine(op),
      }),
    );
    const upgrade = op.def.traits?.[UPGRADE_TRAIT] as UpgradeTrait | undefined;
    if (upgrade !== undefined) {
      upgrades.push({
        ...upgrade,
        input: fixedInput(op, UPGRADE_TRAIT, upgrade.input ?? {}),
        operation: opExportName(opName),
        inputName: local(op.def.__input),
        errorName: `${opName}Error`,
        doc: oneLine(op.def.traits?.["smithy.api#documentation"]),
      });
    }
  }

  // 7. Alias re-exports, then provider trailing sections.
  const emittedOps = new Set(selected.map((op) => opExportName(local(op.id))));
  for (const { alias, target } of spec.opAliases ?? []) {
    if (!emittedOps.has(target) || emittedOps.has(alias)) continue;
    emittedOps.add(alias);
    const A = upperFirst(alias);
    const T2 = upperFirst(target);
    out.push(
      `// Alias of ${target} (same route, alternate export name upstream).\n` +
        `export const ${alias} = ${target};\n` +
        `export type ${A}Request = ${T2}Request;\n` +
        `export type ${A}Response = ${T2}Response;\n` +
        `export type ${A}Error = ${T2}Error;\n`,
    );
  }
  if (spec.footer) {
    out.push(...spec.footer({ emittedOps }));
  }

  // Default header: banner + imports derived from operationDecl names and
  // the conventional SDK module layout, op error/context type re-exports,
  // and the KEY_DICTIONARY const when configured.
  const defaultHeader = (ctx: { hasPaginated: boolean }): string => {
    const decl = spec.operationDecl;
    if (!decl) {
      throw new Error("the default header needs operationDecl — or pass header");
    }
    const retryNs = decl.retry?.split(".")[0];
    const srcPath = spec.srcPath ?? "..";
    // Imports the used pagination profiles pull in: their protocol consts
    // (from the protocol module) and strategy/injected-member names (from
    // the pagination module).
    const profileProtocols = [
      ...new Set(
        [...usedProfiles]
          .map((p) => p.protocol)
          .filter((p): p is string => p !== undefined && p !== decl.protocol),
      ),
    ];
    const pagImports = [
      ...new Set(
        [...usedProfiles].flatMap((p) => [
          ...(p.strategy ? [p.strategy] : []),
          ...(p.injectOutputMember?.imports ?? []),
        ]),
      ),
    ];
    // The service's error list is a value only operations read: like the
    // protocol, a module without operations (GitHub's webhook payloads) does
    // not import it.
    const errorImports = [
      ...(decl.commonErrorClasses ?? []),
      ...(decl.serviceErrors && (spec.operation || usedProtocols.size > 0)
        ? [decl.serviceErrors]
        : []),
    ].sort();
    return (
      `// AUTO-GENERATED by scripts/generate.ts${
        spec.sourceNote ? ` from ${spec.sourceNote}` : ""
      }. Do not edit.\n` +
      // Lite schemas: Effect Schema is bundled only with ResponseValidation.strict.
      `import * as S from "@distilled.cloud/core/schema-lite";\n` +
      `import * as API from "@distilled.cloud/core/api";\n` +
      (usesCategories ? `import * as C from "@distilled.cloud/core/category";\n` : "") +
      `import * as T from "${srcPath}/traits.ts";\n` +
      `import {\n` +
      (spec.operation || usedProtocols.has(decl.protocol) ? `  ${decl.protocol},\n` : "") +
      profileProtocols.map((p) => `  ${p},\n`).join("") +
      (usedNoAuth && decl.noAuth && usedProtocols.has(decl.noAuth.protocol)
        ? `  ${decl.noAuth.protocol},\n  type ${decl.noAuth.contextType},\n`
        : "") +
      `  type ${decl.commonErrorType},\n` +
      `  type ${decl.contextType},\n` +
      `} from "${srcPath}/protocol.ts";\n` +
      (ctx.hasPaginated && pagImports.length
        ? `import { ${pagImports.join(", ")} } from "${srcPath}/pagination.ts";\n`
        : "") +
      (errorImports.length
        ? `import { ${errorImports.join(", ")} } from "${srcPath}/errors.ts";\n`
        : "") +
      (decl.callInput
        ? `import type { ${decl.callInput.type} } from "${decl.callInput.from}";\n`
        : "") +
      (retryNs ? `import * as ${retryNs} from "${srcPath}/retry.ts";\n\n` : "\n") +
      // Re-exported so inferred provider types downstream can always name them.
      `export type { ${decl.commonErrorType}, ${decl.contextType} };\n\n` +
      (spec.rootKeyDictionary
        ? `/** ${spec.rootKeyDictionary.doc} */\n` +
          `const KEY_DICTIONARY: Record<string, string | ReadonlyArray<string>> = ${JSON.stringify(spec.rootKeyDictionary.dict)};\n\n`
        : "")
    );
  };

  const header = (spec.header ?? defaultHeader)({
    hasPaginated: paginatedOutputs.size > 0,
    model,
  });
  const telemetryConst = (() => {
    if (serviceTelemetry === undefined || selected.length === 0) return "";
    const { hosts, propagation, ...trait } = serviceTelemetry;
    const hoisted = telemetryRules.hoisted;
    const data = {
      ...trait,
      ...(Object.keys(hoisted).length > 0
        ? { attributes: { ...trait.attributes, ...hoisted } }
        : {}),
      ...(telemetryRules.prefix !== undefined ? { prefix: telemetryRules.prefix } : {}),
      ...(telemetryRules.service !== undefined ? { service: telemetryRules.service } : {}),
      ...(telemetryRules.labels !== undefined ? { labels: telemetryRules.labels } : {}),
      ...(Object.keys(telemetryRules.labelNames).length > 0
        ? { labelNames: telemetryRules.labelNames }
        : {}),
      ...(telemetryRules.templates ? {} : { templates: false }),
    };
    const extra: string[] = [];
    if (hosts !== undefined) {
      extra.push(`onRequest: ${use(TX_HOST)}.hostRules(${JSON.stringify(hosts)})`);
    }
    if (propagation === "xray") extra.push(`propagate: ${use(TX_XRAY)}.propagate`);
    else if (propagation === "w3c") extra.push(`propagate: "w3c"`);
    else if (propagation !== undefined)
      throw new Error(`unknown telemetry propagation ${propagation}`);
    const value = objectCode(data, extra);
    return (
      `/** Span facts shared by every operation (com.distilled.telemetry#service). */\n` +
      `const TELEMETRY = ${value} as const;\n\n`
    );
  })();
  // After the header's last import (imports are hoisted either way).
  const withImport = (text: string): string => {
    // Core's body schemas: `BinaryStream` for a binary download, `RawBody`
    // for a binary upload.
    const streamTypes = CORE_BODY_SCHEMAS.filter((name) => new RegExp(`\\b${name}\\b`).test(text));
    const needsDuration = usesDuration && !text.includes('from "effect/Duration"');
    if (telemetryImports.size === 0 && streamTypes.length === 0 && !needsDuration) return text;
    const line =
      (needsDuration ? `import type * as Duration from "effect/Duration";\n` : "") +
      [...telemetryImports]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([ns, mod]) => `import * as ${ns} from "${mod}";\n`)
        .join("") +
      (streamTypes.length > 0
        ? `import { ${streamTypes.join(", ")} } from "@distilled.cloud/core/protocol-rest";\n`
        : "");
    const last = [...text.matchAll(/^import [^;]*;\n/gm)].pop();
    if (last === undefined) return line + text;
    const at = last.index! + last[0].length;
    return text.slice(0, at) + line + text.slice(at);
  };
  const code = withImport(header + telemetryConst + out.join("\n") + "\n");
  return {
    code: withRedactedImport(spec.postProcess?.(code) ?? code),
    operations: selected.length,
    connections: (resource) => {
      if (upgrades.length === 0) return [];
      if (spec.upgrade === undefined || spec.operationDecl === undefined) {
        throw new Error(`${selected[0]!.id}: ${UPGRADE_TRAIT} needs \`upgrade\` on the SdkSpec`);
      }
      return upgradeModules(upgrades, {
        ...spec.upgrade,
        namespace: ns,
        contextType: spec.operationDecl.contextType,
        resource,
      });
    },
  };
};

/**
 * A module that names `Redacted` (a secret, see `secretTsType`) imports it, whether or not the SDK's own
 * `postProcess` adds the import.
 */
const withRedactedImport = (code: string): string => {
  if (!code.includes("Redacted.Redacted<") || /from "effect\/Redacted";/.test(code)) return code;
  const last = [...code.matchAll(/^import [^;]*;\n/gm)].pop();
  const line = `import type * as Redacted from "effect/Redacted";\n`;
  if (last === undefined) return line + code;
  const at = last.index! + last[0].length;
  return code.slice(0, at) + line + code.slice(at);
};

// Re-exported so provider specs can be written against the same helpers the
// driver uses, without importing every codegen module individually.
export { errorUnionAlias, operationConst, upperFirst, tsKey, q, local };
