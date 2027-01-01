/**
 * OpenAPI → Smithy 2.0 JSON converter (dev-time only, provider-agnostic).
 *
 * Turns a Swagger 2.0 / OAS 3.0 / OAS 3.1 document into the same Smithy JSON
 * model shape the other spec converters produce (`{ smithy: "2.0", metadata,
 * shapes }`), so every OpenAPI-sourced provider flows through the one shared
 * `generateService` compiler. Conversion fidelity follows distilled v0's
 * `generate-openapi.ts` feature matrix:
 *
 *   • one operation per (path × get/post/put/patch/delete — plus head/options
 *     when a provider opts in via `extraHttpMethods`), deprecated skipped by
 *     default; op shape name = PascalCase(operationId), or verbNoun
 *     (`Apps_list` → `ListApps`) when {@link OpenApiConvertOptions.operationNaming}
 *     is `"verbNoun"`
 *   • input `<Op>Request`: path params → `smithy.api#httpLabel` (+required),
 *     query params → `smithy.api#httpQuery`, header params →
 *     `smithy.api#httpHeader` when `headerParams` is on, and always for an
 *     idempotency-key header (`Idempotency-Key`, `X-Idempotency-Key`, …) so
 *     core fills it once per call (other headers are dropped, as cookie
 *     params always are),
 *     body properties flattened alongside
 *     (labels win, then query, then headers, then body);
 *     non-object bodies become a sole `body` member with `smithy.api#httpPayload`
 *   • `$ref`s become NAMED shapes (`components/schemas/X` → `<ns>#X`), reused
 *     across operations; anonymous nested objects synthesize names from the
 *     parent + member path
 *   • responses: 200 → 201 → 204 precedence (`successStatuses` overrides),
 *     JSON or opt-in binary (`format: binary`, any media type); object
 *     results become `<Op>Response` structures (a sole `$ref` reuses the named
 *     shape); bare array/scalar results wrap in a structure whose single
 *     member carries `com.distilled.openapi#rawResponse` (the SdkSpec maps it
 *     to a root pipe); no schema → `smithy.api#Unit`; `head` is always
 *     `smithy.api#Unit`, whatever content the spec declares
 *   • nullability (3.0 `nullable`, 3.1 `type: [..., "null"]`, 2.0
 *     `x-nullable`, `oneOf`/`anyOf` null branches) → member-level
 *     `com.distilled.openapi#nullable` trait
 *   • sensitive string members (x-sensitive or name-pattern match) →
 *     `smithy.api#sensitive` on the member (direction-agnostic; the SdkSpec
 *     decides the input/output treatment)
 *   • per-op non-2xx statuses (outside `defaultErrorStatuses`) → typed error
 *     shapes with `smithy.api#error`/`smithy.api#httpError` and
 *     `com.distilled.openapi#errorMatchers` status matchers
 *   • v0 pagination detection (`pagination.cursor` / `.next` / `.next_page`,
 *     `next_token`/`NextToken`/`nextToken`, `next_page` + input alias lists +
 *     first top-level array property) → `smithy.api#paginated` on the op
 *     (with the non-standard `mode` member the core runtime dispatches on)
 *   • discriminated hierarchies (a base with a `discriminator` and `allOf`
 *     subtypes) → unions of the subtypes, see `unionizeDiscriminators`
 */

import { unionizeDiscriminators } from "./discriminators.ts";
import {
  COMMA_DELIMITED_TRAIT,
  DEEP_OBJECT_TRAIT,
  ERROR_BODIES_TRAIT,
  JSON_HEADER_TRAIT,
  QUERY_PARAMS_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "./generator.ts";
import { isIdempotencyKeyHeader } from "./idempotency.ts";
import {
  ADDITIONAL_PROPERTIES_TRAIT,
  OPEN_ENUM_TRAIT,
  SERVER_STREAMING_TRAIT,
  STREAM_WHEN_TRAIT,
} from "./members.ts";
import {
  isMechanicalOperationId,
  isVerbatimRouteId,
  pathToVerbNoun,
  RENAME_METADATA_KEY,
  renameShapes,
  resolveOperationName,
  toVerbNoun,
  type OperationIdRewrite,
} from "./rewrite-operation-ids.ts";
import { UNSTABLE_TRAIT } from "./stability.ts";

// ============================================================================
// Trait ids (the `com.distilled.openapi` vocabulary)
// ============================================================================

/** Member-level nullability (`S.NullOr` + `| null` via `SdkSpec.nullableTrait`). */
export const NULLABLE_TRAIT = "com.distilled.openapi#nullable";
/** Defined next to the generator, which emits binary bodies from it. */
export { COMMA_DELIMITED_TRAIT, DEEP_OBJECT_TRAIT, QUERY_PARAMS_TRAIT, RAW_RESPONSE_TRAIT };
/**
 * Wire-matching rules for a generated error class (see
 * `SdkSpec.errorMatchersTrait` + `applyErrorMatchers`). The converter stamps
 * `[{ status }]` from the response status the class was mapped from.
 */
export const ERROR_MATCHERS_TRAIT = "com.distilled.openapi#errorMatchers";
/**
 * Non-JSON request body encoding chosen by the v0 content-type precedence
 * (json > form-urlencoded > multipart). Value: `"form-urlencoded"` |
 * `"multipart"`. `"multipart"` is also merged into the `smithy.api#http`
 * trait's `contentType` (which core's `buildRequest` understands);
 * form-urlencoded is left to provider SdkSpecs/protocols.
 */
export const CONTENT_TYPE_TRAIT = "com.distilled.openapi#contentType";
/**
 * Smithy's auth trait. Convert writes it empty (`[]`, the operation takes no
 * credentials) when every security requirement in effect for the operation
 * is empty: `security: []` or `security: [{}]`. An optional scheme
 * (`[{}, { bearer: [] }]`) keeps the credentials.
 */
export const AUTH_TRAIT = "smithy.api#auth";

const needsNoAuth = (security: unknown): boolean =>
  Array.isArray(security) &&
  security.every(
    (requirement) =>
      requirement !== null &&
      typeof requirement === "object" &&
      Object.keys(requirement).length === 0,
  );
/**
 * The `apiVersion` recorded on every operation when
 * {@link OpenApiConvertOptions.apiVersion} is set (Azure ARM style). The
 * matching `api-version` query parameter is dropped from inputs; the
 * provider's protocol injects it at request time.
 */
export const API_VERSION_TRAIT = "com.distilled.openapi#apiVersion";

// ============================================================================
// Sensitive-field name patterns (distilled v0's SENSITIVE_FIELD_PATTERNS)
// ============================================================================

export const SENSITIVE_FIELD_PATTERNS: readonly RegExp[] = [
  /password/i,
  /^secret$/i,
  /secret[-_]?key/i,
  /[-_]secret$/i,
  /^client[-_]?secret$/i,
  /^access[-_]?token$/i,
  /^refresh[-_]?token$/i,
  /^api[-_]?key$/i,
  /^api[-_]?key[-_]?secret$/i,
  /^api[-_]?token$/i,
  /^private[-_]?key$/i,
  /^secret[-_]?access[-_]?key$/i,
  /^session[-_]?token$/i,
  /^access[-_]?key[-_]?id$/i,
  /^one[-_]?time[-_]?password$/i,
  /^connection[-_]?string$/i,
  /^connection[-_]?uri$/i,
  /^plain[-_]?text$/i,
  /^plain[-_]?text[-_]?refresh[-_]?token$/i,
];

// ============================================================================
// Sensitive names by head noun
// ============================================================================

/** `X-Api-Key` → x api key; `primaryConnectionString` → primary connection string. */
export const nameWords = (name: string): string[] =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase());

/** Words that only say how a value is carried; the word before them is the noun. */
const CARRIER_WORDS = new Set([
  "value",
  "string",
  "data",
  "text",
  "plaintext",
  "raw",
  "b64",
  "base64",
  "encoded",
  "json",
  "content",
]);
/** Words that say how a key is encoded; a bare `pem` is as often a certificate. */
const ENCODING_WORDS = new Set(["pem"]);
/** One-word nouns that name a secret. */
const SECRET_NOUNS = new Set([
  "password",
  "passwd",
  "passphrase",
  "secret",
  "token",
  "credential",
  "credentials",
  "kubeconfig",
  "otp",
  "jwt",
  "cvc",
  "cvv",
]);
/** Nouns that name a secret only with the words before them. */
const SECRET_PHRASES = [
  "api key",
  "apikey",
  "private key",
  "private ssh key",
  "private pem",
  "secret key",
  "signing key",
  "encryption key",
  "master key",
  "account key",
  "storage key",
  "shared key",
  "auth key",
  "license key",
  "connection string",
  "connection uri",
  "connection url",
  "account access key",
  "storage access key",
  "secret access key",
  "recovery code",
  "recovery codes",
  "backup code",
  "backup codes",
].map((p) => p.split(" "));
/** A `token` after one of these is a cursor, a version or a request id. */
const NOT_SECRET_TOKEN = new Set([
  "next",
  "page",
  "pagination",
  "continuation",
  "idempotency",
  "client",
  "sync",
  "cursor",
  "resume",
  "start",
  "end",
  "marker",
  "request",
  "prev",
  "previous",
  "last",
  "skip",
  "take",
  "change",
  "batch",
  "result",
  "results",
  "commit",
  "conflict",
  "poll",
  "creation",
  "operation",
  "lock",
  "version",
  "state",
  "etag",
  "color",
  "from",
  "to",
  "scroll",
  "continue",
  // LLM usage counts and limits: `MaxOutputToken`, `TotalToken`.
  "max",
  "total",
  "input",
  "output",
  "cache",
]);

/** Forms of a secret that are safe to show: `masked_api_key`, `hashed_token`, `publicKey`. */
const NOT_SECRET_FORMS = new Set([
  "masked",
  "hashed",
  "redacted",
  "obfuscated",
  "public",
  "publishable",
]);

const endsWithPhrase = (ws: readonly string[], end: number): boolean =>
  SECRET_PHRASES.some(
    (p) => p.length <= end + 1 && p.every((w, k) => ws[end - p.length + 1 + k] === w),
  );

/**
 * Whether `name` names a secret by its head noun: the last word, after
 * carrier words such as `value` or `string`. `primaryConnectionString`,
 * `webhookSecret`, `X-Api-Key` and `secretValue` match; `tokenType`,
 * `secretName`, `nextToken` and `passwordPolicy` do not. A name made only
 * of carrier words (`value`, `data`) matches nothing here: see
 * {@link isSecretParentName}. Header names also match `auth`,
 * `authorization` and `cookie`.
 */
export const isSecretName = (
  name: string,
  where: "body" | "query" | "header" | "path" = "body",
  notSecret: ReadonlySet<string> = new Set(),
): boolean => {
  const ws = nameWords(name);
  // `connection string` is a phrase before `string` is a carrier word.
  if (endsWithPhrase(ws, ws.length - 1) && !ws.some((w) => NOT_SECRET_FORMS.has(w))) return true;
  let end = ws.length - 1;
  while (end >= 0 && (CARRIER_WORDS.has(ws[end]!) || ENCODING_WORDS.has(ws[end]!))) end--;
  if (end < 0) return false;
  const noun = ws[end]!;
  if (notSecret.has(noun)) return false;
  if (noun === "token" && end > 0 && NOT_SECRET_TOKEN.has(ws[end - 1]!)) return false;
  if (ws.slice(0, end).some((w) => NOT_SECRET_FORMS.has(w))) return false;
  if (SECRET_NOUNS.has(noun) || endsWithPhrase(ws, end)) return true;
  return where === "header" && (noun === "auth" || noun === "authorization" || noun === "cookie");
};

/** Words a generated or component shape name carries besides its noun. */
const PARENT_NOISE_WORDS = new Set([
  "response",
  "request",
  "item",
  "items",
  "body",
  "input",
  "output",
  "model",
  "dto",
  "result",
  "entry",
  "data",
  "info",
  "details",
  "object",
  "resource",
  "list",
  "properties",
  "props",
  "spec",
  "payload",
  "attributes",
  "created",
]);

/**
 * Whether an object named `parent` is itself a secret, so its bare
 * `value` / `data` member holds it: `Secret`, `StorageAccountKey`,
 * `CreateSecretRequest`, Kubernetes `IoK8sApiCoreV1Secret`.
 */
export const isSecretParentName = (
  parent: string,
  notSecret: ReadonlySet<string> = new Set(),
): boolean => {
  const ws = parentWords(parent);
  const last = ws.length - 1;
  if (last < 0) return false;
  const noun = ws[last]!.replace(/s$/, "");
  if (notSecret.has(noun)) return false;
  return (
    noun === "secret" ||
    noun === "token" ||
    noun === "password" ||
    noun === "credential" ||
    endsWithPhrase(ws, last)
  );
};

const parentWords = (parent: string): string[] =>
  nameWords(parent).filter((w) => !PARENT_NOISE_WORDS.has(w) && !/^v?\d+$/.test(w));

/**
 * Whether an object named `parent` is a token or an API key, so its bare
 * `key` member holds it: `ApiKey`, `FullPersonalAccessTokenAttributes`.
 * In a `Secret`, `key` is the secret's name.
 */
export const isKeyParentName = (
  parent: string,
  notSecret: ReadonlySet<string> = new Set(),
): boolean => {
  const ws = parentWords(parent);
  const last = ws.length - 1;
  if (last < 0 || ws.some((w) => NOT_SECRET_FORMS.has(w))) return false;
  const noun = ws[last]!.replace(/s$/, "");
  if (notSecret.has(noun)) return false;
  return (
    noun === "token" || noun === "apikey" || (noun === "key" && last > 0 && ws[last - 1] === "api")
  );
};

/**
 * The converter's whole name rule for one string member: a
 * {@link SENSITIVE_FIELD_PATTERNS} match, a secret head noun
 * ({@link isSecretName}), or a bare `value` / `data` body member inside an
 * object named as a secret ({@link isSecretParentName}). Converters that do
 * not read OpenAPI (TencentCloud, Proxmox) call it so every SDK marks the
 * same names.
 */
export const isSensitiveMemberName = (
  name: string,
  options: {
    readonly where?: "body" | "query" | "header" | "path";
    /** The name of the structure that holds the member. */
    readonly parent?: string;
    readonly patterns?: readonly RegExp[];
    readonly notSecret?: ReadonlySet<string>;
  } = {},
): boolean => {
  const where = options.where ?? "body";
  const notSecret = options.notSecret ?? new Set<string>();
  return (
    (options.patterns ?? SENSITIVE_FIELD_PATTERNS).some((p) => p.test(name)) ||
    isSecretName(name, where, notSecret) ||
    (where === "body" &&
      options.parent !== undefined &&
      (nameWords(name).every((w) => CARRIER_WORDS.has(w))
        ? isSecretParentName(options.parent, notSecret)
        : /^key$/i.test(name) && isKeyParentName(options.parent, notSecret)))
  );
};

// ============================================================================
// Options
// ============================================================================

export interface OpenApiConvertOptions {
  /** Shape namespace, e.g. `"com.neon.api"`. */
  readonly namespace: string;
  /** Service shape name (PascalCased), e.g. `"Neon"`. */
  readonly serviceName: string;
  /** Service shape `version`. Default: the spec's `info.version`, else "1.0". */
  readonly serviceVersion?: string;
  /**
   * Non-2xx response status → error class name. Statuses in
   * {@link defaultErrorStatuses} never produce per-op errors. Default:
   * `{400: BadRequest, 403: Forbidden, 404: NotFound, 409: Conflict,
   * 422: UnprocessableEntity}` (the v0 default).
   */
  readonly statusToErrorClass?: Readonly<Record<string, string>>;
  /**
   * Statuses covered by the SDK's common errors, excluded from per-op error
   * lists. Default: `{"401","429","500","503"}` (the v0 default).
   */
  readonly defaultErrorStatuses?: Iterable<string>;
  /** Skip operations marked `deprecated: true`. Default true. */
  readonly skipDeprecated?: boolean;
  /**
   * Whether the provider's spec calls this operation not generally
   * available (a beta badge, an `x-stability` extension, a `/beta/` path).
   * A `true` marks the operation `smithy.api#unstable` (see
   * `./stability.ts`), so generate writes it to the package's `unstable/`
   * module. Read the provider's own field; never name an operation here.
   */
  readonly unstableOperation?: (
    op: Record<string, any>,
    ctx: { readonly path: string; readonly method: string },
  ) => boolean;
  /**
   * HTTP methods to convert IN ADDITION to get/post/put/patch/delete —
   * currently `"head"` and `"options"`. Opt-in, so a provider that models
   * them (Vercel probes cache artifacts and sandbox files with HEAD) gets
   * them without every other provider silently gaining operations.
   *
   * `head` operations always output `smithy.api#Unit` — see the output-shape
   * comment in {@link convertOpenApiToSmithy} for why a declared response
   * body on a HEAD can never arrive.
   */
  readonly extraHttpMethods?: readonly ("head" | "options")[];
  /**
   * Emit `in: header` parameters as `smithy.api#httpHeader` members instead
   * of dropping them. Opt-in for the same reason as
   * {@link extraHttpMethods}: turning it on adds input members to every
   * operation whose spec declares a header parameter, and most providers
   * declare ones the protocol already sends itself (Accept, Authorization,
   * an API-version pin). Providers whose headers are real per-call inputs
   * — Vercel's `x-Artifact-*` remote-cache metadata, `x-Vercel-Digest` —
   * ask for them. An idempotency-key header (`Idempotency-Key`,
   * `X-Idempotency-Key`, `X-Neon-Idempotency-Key`) is always emitted even
   * when this is off: core fills it once per call and reuses it on every
   * retry, so a retried create stays idempotent.
   */
  readonly headerParams?: boolean;
  /**
   * Convert `format: binary` strings to blobs and include binary
   * responses of any media type. Opt in only when the provider's
   * generator and protocol support binary inputs and outputs. Default false.
   */
  readonly binaryTypes?: boolean;
  /**
   * Response statuses to read the operation's output shape from, most
   * preferred first. Default `["200", "201", "204"]`. Extend it for an API
   * that answers asynchronous work with a body under another status — Vercel
   * returns `202 Accepted` with a payload from nine endpoints (artifact
   * upload, account deletion, VCR blob/manifest writes), which would
   * otherwise generate as a `void` output.
   */
  readonly successStatuses?: readonly string[];
  /**
   * Read a success response whose only content is a stream of messages
   * (`text/event-stream`, `application/x-ndjson`) as a server-streaming
   * operation. Its schema describes one message; the output is
   * `{ items }` and the operation carries the server-streaming trait, so
   * the generator emits it as `API.makeStreaming` (the SdkSpec names the
   * framing, and generation fails for an operation it names none for).
   * Default false: such a response is left without a body.
   */
  readonly serverStreaming?: boolean;
  /**
   * Schemas of `components.schemas` to convert even when no operation uses
   * them, each with every schema it references. A package's patch files
   * list them (`schemas` in a patch file, read with `patchSchemas`), for a
   * patch that targets a spec schema no operation reaches. A name the spec
   * lacks fails the convert; a name an operation already reaches warns, so
   * the patch can drop it.
   */
  readonly extraSchemas?: readonly string[];
  /**
   * The inputs that ask this API for a stream, for a success response that
   * documents both a body and a stream of messages: `[{ stream: true }]`
   * for an API that answers JSON, or Server-Sent Events when the request
   * sets `stream`. Such an operation takes the first entry whose members
   * its input has, keeps its body as the output, and carries the
   * `streamWhen` trait with the schema of one message, so the generator
   * emits it as `API.makeStreamable`. An operation with none of them keeps
   * its body alone, with a warning. Default: the stream is ignored.
   */
  readonly streamWhen?: ReadonlyArray<Readonly<Record<string, string | boolean>>>;
  /**
   * Keep a request body `{ properties, oneOf: [A, B] }` a union of A and B,
   * each with the properties, sent as the whole body. Default false: the body
   * becomes one object with every arm's members optional.
   */
  readonly unionInputs?: boolean;
  /**
   * Names for the hosts an OpenAPI 3 operation (or its path item) declares
   * in its own `servers`, keyed by that URL. An operation on a named host
   * carries the name as `smithy.api#http.server` (`T.Http({ server })`), and
   * the protocol maps the name to a base URL from its credentials. The spec
   * URL only identifies the host; requests never go to it directly, so a
   * configured base URL always wins and a spec change cannot send the
   * credentials to a new host.
   *
   * DigitalOcean serves Serverless Inference from
   * `https://inference.do-ai.run` next to `https://api.digitalocean.com`:
   * `{ "https://inference.do-ai.run": "inference" }`.
   *
   * `null` keeps an operation on the document's host, for a server the
   * caller has to supply (`https://{agent_url}`). Once set, a server that is
   * neither the document's first server nor in the map fails the
   * conversion. Default: operation `servers` are ignored.
   */
  readonly servers?: Readonly<Record<string, string | null>>;
  /**
   * Response headers (matched case-insensitively) to add to an operation's
   * output as optional `smithy.api#httpHeader` members wherever one of its
   * 2xx responses declares them -- bodiless ones such as `202 Accepted`
   * included. An allowlist for the same reason as {@link headerParams}:
   * specs declare noise headers (request ids, ETags) on most responses.
   * Azure lists its long-running-operation status monitor
   * (`Azure-AsyncOperation`, `Location`, `Retry-After`), which callers need
   * to follow the operation themselves.
   *
   * An operation whose output reuses a named component gets its own output
   * structure (the component's members plus the headers), so the headers
   * never leak into other operations sharing that component. A header whose
   * member name a body member already uses is suffixed `Header`
   * (`Location` → `locationHeader` next to ARM's `location` region).
   */
  readonly responseHeaders?: readonly string[];
  /**
   * Azure-style fixed `api-version`: drops `api-version` query params and
   * stamps {@link API_VERSION_TRAIT} on every operation.
   */
  readonly apiVersion?: string;
  /**
   * Name patterns marking string members sensitive. Default
   * {@link SENSITIVE_FIELD_PATTERNS}. Pass `[]` to disable name-based
   * detection (explicit `x-sensitive: true` still applies).
   */
  readonly sensitivePatterns?: readonly RegExp[];
  /**
   * Head nouns this API uses for things that are not secrets, so
   * {@link isSecretName} skips them. Coinbase's `token` is a crypto asset:
   * `["token"]`.
   */
  readonly notSecretNouns?: readonly string[];
  /**
   * Optional full shape-definition overrides for emitted error classes
   * (keyed by class name) — e.g. custom members. The converter's default is
   * an empty structure with `smithy.api#error` + `smithy.api#httpError` +
   * {@link ERROR_MATCHERS_TRAIT} traits; overrides are merged over it.
   */
  readonly errorShapes?: Readonly<Record<string, any>>;
  /**
   * Property that names an error variant in a non-2xx JSON body, such as
   * `_tag` for an Effect `HttpApi` (`{ _tag: "AppNotFound", message }`).
   * Each response schema branch (a `$ref`, or each member of an
   * `anyOf`/`oneOf`) whose object fixes this property to one string
   * (`enum` of one, or `const`) becomes its own error class named after
   * that value, matched by status and the property's value. A status
   * with an untyped branch also keeps its {@link statusToErrorClass}
   * class. Statuses in {@link defaultErrorStatuses} are still skipped.
   */
  readonly errorDiscriminator?: string;
  /**
   * How an {@link errorDiscriminator} value becomes its class name.
   *
   * - `"value"` (default): the value is the class name, so it must already
   *   be a free shape name (`AppNotFound`); the convert fails otherwise.
   * - `"pascal"`: the class is the PascalCase of the value (`route-taken` →
   *   `RouteTaken`) and the matcher still reads the value as sent. A value
   *   whose PascalCase is one of {@link statusToErrorClass}'s classes
   *   (`forbidden` → `Forbidden`) gets no class of its own: that branch
   *   is handled like one with no discriminator, so it keeps the class of
   *   the status it is returned with (a `conflict` value in a 400 is
   *   `BadRequest`).
   */
  readonly errorClassNames?: "value" | "pascal";
  /**
   * How to turn an OpenAPI `operationId` into the Smithy/SDK operation name.
   * This is a convert policy, not a spec patch — the OpenAPI document is
   * left alone.
   *
   * - `"verbNoun"` (default): `Apps_list` / `ConfigsList` / `showContact` →
   *   `listApps` / `listConfigs` / `getApp`. Already verb-first ids stay.
   *   An operation with no `operationId`, or a mechanical one that only
   *   restates the method and path (`get-api-card`, `post_v1_users`), is
   *   named from the route instead: `GET /users` → `listUsers`,
   *   `GET /users/{id}` → `getUser`, `POST /users/{id}/reset` →
   *   `resetUser`.
   * - `"as-is"`: `PascalCase(operationId)` (`Apps_list` → `AppsList`).
   *
   * {@link operationNames} overrides win (lookup by `"METHOD path"`, then
   * operationId).
   */
  readonly operationNaming?: "as-is" | "verbNoun";
  /**
   * Per-operation name overrides for {@link operationNaming}. Use
   * `"METHOD path"` keys when two methods share an `operationId`.
   */
  readonly operationNames?: OperationIdRewrite;
  /**
   * Name shapes from the spec (`PascalCase(operationId)`, no overrides) and
   * record the {@link operationNaming} names in
   * `metadata[RENAME_METADATA_KEY]`; `finalizeConvert` renames after the
   * Smithy patches, so patches target upstream names.
   */
  readonly deferNaming?: boolean;
}

export interface SmithyModel {
  smithy: "2.0";
  metadata: any;
  shapes: Record<string, any>;
}

// ============================================================================
// String helpers (same conventions as cloudflare's spec-to-smithy)
// ============================================================================

const PRELUDE = {
  Unit: "smithy.api#Unit",
  String: "smithy.api#String",
  Blob: "smithy.api#Blob",
  Boolean: "smithy.api#Boolean",
  Double: "smithy.api#Double",
  Integer: "smithy.api#Integer",
  Document: "smithy.api#Document",
} as const;

/** snake/kebab/space/camel → PascalCase identifier (inner caps preserved). */
const pascal = (s: string): string => {
  const parts = s.split(/[^A-Za-z0-9]+/).filter(Boolean);
  let out = parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join("");
  if (out === "") out = "Shape";
  if (/^[0-9]/.test(out)) out = `_${out}`;
  return out;
};

/** Keep a JSON field name if it's a valid Smithy member identifier, else sanitize. */
const memberIdent = (name: string): string => {
  let out = name.replace(/[^A-Za-z0-9_]/g, "_");
  if (/^[0-9]/.test(out)) out = `_${out}`;
  return out || "_";
};

/**
 * Header name → member identifier (`x-Artifact-Tag` → `xArtifactTag`). The
 * wire name is carried by the `smithy.api#httpHeader` trait, so the member
 * can read like the rest of the input rather than like a header.
 */
const headerMemberName = (name: string): string => {
  const parts = name.split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (parts.length === 0) return "_";
  const out = parts
    .map((p, i) =>
      i === 0 ? p.charAt(0).toLowerCase() + p.slice(1) : p.charAt(0).toUpperCase() + p.slice(1),
    )
    .join("");
  return /^[0-9]/.test(out) ? `_${out}` : out;
};

const enumMemberName = (value: string): string => {
  let out = value
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (out === "") out = "VALUE";
  if (/^[0-9]/.test(out)) out = `_${out}`;
  return out;
};

// ============================================================================
// Conversion context
// ============================================================================

const MAX_SCHEMA_DEPTH = 40;

/**
 * Conversion direction: `"in"` for request-position schemas (drop
 * `readOnly: true` members), `"out"` for response-position schemas (drop
 * `writeOnly: true` members).
 */
type Dir = "in" | "out";

interface Ctx {
  readonly spec: any;
  readonly version: "2.0" | "3.0" | "3.1";
  readonly ns: string;
  readonly shapes: Record<string, any>;
  readonly names: Set<string>;
  /**
   * Variant-keyed `$ref` cache (`"*:<ref>"` for direction-agnostic schemas,
   * `"in:<ref>"`/`"out:<ref>"` for direction-sensitive ones) → converted
   * result (cycle-safe; mutated in place).
   */
  readonly refs: Map<string, { target: string; nullable: boolean }>;
  /**
   * Per-direction set of `$ref` pointers whose reachable schema graph
   * contains the direction's excluded flag (see {@link dirSensitive}).
   * Built lazily, once per direction, by {@link buildDirSensitiveRefs}.
   */
  readonly dirSensitiveRefs: Map<Dir, ReadonlySet<string>>;
  readonly sensitivePatterns: readonly RegExp[];
  readonly notSecretNouns: ReadonlySet<string>;
  readonly binaryTypes: boolean;
  readonly unionInputs: boolean;
  /**
   * The operation being converted, by its final and its upstream name. Shapes
   * inline in the operation are named from the final one, which
   * `deferNaming` changes, so the sensitive check reads the upstream one.
   */
  opNames?: { final: string; upstream: string };
  /** How many component `$ref`s deep the conversion is (0: inline in an operation). */
  refDepth: number;
}

interface Converted {
  target: string;
  nullable: boolean;
}

const uniqueName = (ctx: Ctx, base: string): string => {
  const want = pascal(base);
  let name = want;
  let n = 2;
  while (ctx.names.has(name)) name = `${want}${n++}`;
  ctx.names.add(name);
  return name;
};

const addShape = (ctx: Ctx, base: string, def: any): string => {
  const id = `${ctx.ns}#${uniqueName(ctx, base)}`;
  ctx.shapes[id] = def;
  return id;
};

const detectVersion = (spec: any): "2.0" | "3.0" | "3.1" => {
  if (spec?.swagger === "2.0") return "2.0";
  const v = spec?.openapi;
  if (typeof v === "string" && v.startsWith("3.1")) return "3.1";
  if (typeof v === "string" && v.startsWith("3.0")) return "3.0";
  throw new Error(
    `Unsupported OpenAPI version (swagger=${spec?.swagger}, openapi=${spec?.openapi})`,
  );
};

/** Resolve a local `#/...` JSON pointer against the spec document. */
const resolvePointer = (spec: any, ref: string): any => {
  if (typeof ref !== "string" || !ref.startsWith("#/")) return undefined;
  let cur = spec;
  for (const raw of ref.slice(2).split("/")) {
    const seg = raw.replace(/~1/g, "/").replace(/~0/g, "~");
    if (cur === null || typeof cur !== "object") return undefined;
    cur = cur[seg];
  }
  return cur;
};

/** Follow `$ref` chains (bounded) to the underlying schema object. */
const deref = (ctx: Ctx, def: any): any => {
  let cur = def;
  for (let i = 0; i < 16 && cur && typeof cur === "object" && cur.$ref; i++) {
    cur = resolvePointer(ctx.spec, cur.$ref);
  }
  return cur;
};

// ============================================================================
// allOf flattening + nullability
// ============================================================================

interface FlatObject {
  properties: Record<string, any>;
  required: Set<string>;
  isObject: boolean;
  /** First `additionalProperties` schema seen (allOf-merged map bodies). */
  additionalProperties?: any;
}

/**
 * Flatten a schema into a property bag: `$ref`s resolved, `allOf` merged
 * (properties + required unioned across resolved subschemas). A
 * `oneOf`/`anyOf` encountered INSIDE an `allOf` merges its branches'
 * properties as OPTIONAL members — the loosest satisfiable reading of the
 * intersection — rather than dropping them; a top-level union is left to
 * the union conversion path, unless `baseUnion` is set (see below). A
 * property declared by several branches gets their merge
 * (`mergePropertySchemas`); `merge: false` keeps the first.
 */
const flattenObject = (
  ctx: Ctx,
  def: any,
  depth = 0,
  merge = true,
  baseUnion = false,
): FlatObject => {
  const out: FlatObject = {
    properties: {},
    required: new Set(),
    isObject: false,
  };
  // Revisiting a `$ref` under the same flags merges nothing new — dedupe so
  // shared/cyclic allOf bases are walked once per flag combination instead
  // of exponentially (MongoDB Atlas's polymorphic allOf/oneOf graph never
  // finished under the bare depth cap).
  const seen = new Set<string>();
  // Properties whose stored schema came only from a union branch.
  const fromUnion = new Set<string>();
  const visit = (d: any, dep: number, inAllOf: boolean, inUnion: boolean): void => {
    if (dep > MAX_SCHEMA_DEPTH) return;
    if (d && typeof d === "object" && typeof d.$ref === "string") {
      const key = `${d.$ref}|${inAllOf}|${inUnion}`;
      if (seen.has(key)) return;
      seen.add(key);
    }
    const r = deref(ctx, d);
    if (!r || typeof r !== "object") return;
    if (Array.isArray(r.allOf)) {
      for (const sub of r.allOf) visit(sub, dep + 1, true, inUnion);
    }
    if (inAllOf) {
      const branches = r.oneOf ?? r.anyOf;
      if (Array.isArray(branches)) {
        for (const b of branches) {
          if (!isNullBranch(ctx, b)) visit(b, dep + 1, inAllOf, true);
        }
      }
    }
    if (r.properties && typeof r.properties === "object") {
      out.isObject = true;
      for (const [k, v] of Object.entries(r.properties)) {
        if (!(k in out.properties)) {
          out.properties[k] = v;
          if (inUnion) fromUnion.add(k);
          continue;
        }
        if (!merge) continue;
        // A union branch only contributes optional members, nested ones
        // included — one variant's required fields must not bind the others.
        out.properties[k] = mergePropertySchemas(
          ctx,
          out.properties[k],
          v,
          fromUnion.has(k),
          inUnion,
        );
        if (!inUnion) fromUnion.delete(k);
      }
    }
    if (r.type === "object") out.isObject = true;
    if (
      out.additionalProperties === undefined &&
      r.additionalProperties !== undefined &&
      r.additionalProperties !== false
    ) {
      out.additionalProperties = r.additionalProperties;
    }
    if (!inUnion && Array.isArray(r.required)) {
      for (const k of r.required) out.required.add(k);
    }
    // `baseUnion`: a top-level union beside its own base `properties`
    // (MongoDB Atlas's `CloudProviderAccessRoleRequestUpdate`: `providerName`
    // plus a `oneOf` of the AWS/Azure/GCP roles) adds the members only its
    // branches declare, as optional members. The base members stay as the
    // base declares them. Without it the branch-only members are dropped.
    if (baseUnion && dep === depth && r.properties && typeof r.properties === "object") {
      const branches = r.oneOf ?? r.anyOf;
      if (!Array.isArray(branches)) return;
      const base = new Set(Object.keys(out.properties));
      for (const b of branches) {
        if (isNullBranch(ctx, b)) continue;
        const fb = flattenObject(ctx, b, dep + 1, merge);
        for (const [k, v] of Object.entries(fb.properties)) {
          if (base.has(k)) continue;
          out.properties[k] =
            k in out.properties && merge
              ? mergePropertySchemas(ctx, out.properties[k], v, true, true)
              : (out.properties[k] ?? v);
        }
      }
    }
  };
  visit(def, depth, false, false);
  return out;
};

/** Whether a schema is a plain object (properties/allOf/`type: object`, no union). */
const isMergeableObject = (r: any): boolean =>
  !!r &&
  typeof r === "object" &&
  !r.oneOf &&
  !r.anyOf &&
  !Array.isArray(r.enum) &&
  (typeOf(r) === "object" || !!r.properties || Array.isArray(r.allOf));

/**
 * Whether two property schemas are the same: one node, `$ref`s to one
 * schema, or equal schemas apart from their description (Azure specs
 * re-declare an inline copy of `systemData` next to the base resource's
 * `$ref`).
 */
const sameSchema = (ctx: Ctx, a: any, b: any): boolean => {
  if (a === b || (a?.$ref !== undefined && a.$ref === b?.$ref)) return true;
  const ra = deref(ctx, a);
  const rb = deref(ctx, b);
  if (ra === rb) return true;
  if (!ra || !rb || typeof ra !== "object" || typeof rb !== "object") return false;
  const { description: _da, ...restA } = ra;
  const { description: _db, ...restB } = rb;
  return JSON.stringify(restA) === JSON.stringify(restB);
};

/**
 * Whether object schema `a` already declares every property and
 * requirement of `b`, so merging them adds nothing (Okta's
 * `HrefObjectSelfLink` is `allOf: [HrefObject]`).
 */
const coversObject = (ctx: Ctx, a: any, b: any): boolean => {
  const fa = flattenObject(ctx, a, 0, false);
  const fb = flattenObject(ctx, b, 0, false);
  for (const [k, v] of Object.entries(fb.properties)) {
    if (!(k in fa.properties) || !sameSchema(ctx, fa.properties[k], v)) return false;
  }
  for (const k of fb.required) if (!fa.required.has(k)) return false;
  return fb.additionalProperties === undefined || fa.additionalProperties !== undefined;
};

/**
 * Combine two schemas for the same property seen in different `allOf`
 * branches. Branches commonly extend a shared nested object (`data`) or an
 * array's item object with extra fields, so objects merge as an `allOf` of
 * both and arrays merge their `items` recursively. Anything else (scalars,
 * unions, conflicting types) keeps the first schema. A side flagged loose
 * came from a union branch: where it differs from the other side, its
 * object's `required` is dropped before merging.
 */
const mergePropertySchemas = (ctx: Ctx, a: any, b: any, aLoose = false, bLoose = false): any => {
  if (sameSchema(ctx, a, b)) return a;
  const ra = deref(ctx, a);
  const rb = deref(ctx, b);
  if (!ra || !rb || typeof ra !== "object" || typeof rb !== "object") return a;
  // The intersection is only nullable when both sides allow null.
  const nullable = ownNullable(ctx, ra) && ownNullable(ctx, rb) ? { nullable: true } : {};
  const description =
    typeof ra.description === "string"
      ? { description: ra.description }
      : typeof rb.description === "string"
        ? { description: rb.description }
        : {};
  // dirExcluded reads these off the member node, so the merged node keeps
  // the first declaration's (Azure's base `systemData` is `readOnly`).
  const access = {
    ...(a?.readOnly === true || ra.readOnly === true ? { readOnly: true } : {}),
    ...(a?.writeOnly === true || ra.writeOnly === true ? { writeOnly: true } : {}),
  };
  if (typeOf(ra) === "array" && typeOf(rb) === "array" && ra.items && rb.items) {
    const items = mergePropertySchemas(ctx, ra.items, rb.items, aLoose, bLoose);
    // Same items: keep the declared (possibly named) list.
    if (items === ra.items) return keepWith(ctx, a, {}, description);
    if (items === rb.items && !bLoose) return keepWith(ctx, b, access, description);
    return { type: "array", items, ...description, ...nullable, ...access };
  }
  if (isMergeableObject(ra) && isMergeableObject(rb)) {
    // One side already has everything: keep it, and its named shape. A
    // union-branch side never covers, since its `required` must not bind.
    if (!aLoose && coversObject(ctx, a, b)) return keepWith(ctx, a, {}, description);
    if (!bLoose && coversObject(ctx, b, a)) return keepWith(ctx, b, access, description);
    // Extend an earlier merge in place: nesting one `allOf` level per
    // declaration would pass MAX_SCHEMA_DEPTH, and flattenObject would drop
    // the deepest declarations (WorkOS declares `EventSchema.context` 129 times).
    const left = mergedNodes.has(a) && !aLoose ? a.allOf : [aLoose ? optionalize(ctx, a) : a];
    const node = {
      type: "object",
      allOf: [...left, bLoose ? optionalize(ctx, b) : b],
      ...description,
      ...nullable,
      ...access,
    };
    mergedNodes.add(node);
    return node;
  }
  return a;
};

/** Object nodes mergePropertySchemas built (as opposed to spec nodes). */
const mergedNodes = new WeakSet<object>();

/**
 * `def` kept in place of a merge, with the merge's `readOnly`/`writeOnly`
 * and, when it has none, description added as siblings (a `$ref` keeps its
 * named shape).
 */
const keepWith = (
  ctx: Ctx,
  def: any,
  access: { readOnly?: boolean; writeOnly?: boolean },
  description: { description?: string },
): any => {
  const r = deref(ctx, def);
  const needsDoc =
    description.description !== undefined &&
    typeof def?.description !== "string" &&
    typeof r?.description !== "string";
  if (Object.keys(access).length === 0 && !needsDoc) return def;
  return { ...def, ...access, ...(needsDoc ? description : {}) };
};

/**
 * Drop the top-level `required` of an object schema, keeping its
 * properties. Used for object schemas contributed by a union branch before
 * they merge with another branch's.
 */
const optionalize = (ctx: Ctx, def: any): any => {
  const r = deref(ctx, def);
  if (!r || typeof r !== "object") return def;
  if (!isMergeableObject(r)) return def;
  const description = typeof r.description === "string" ? { description: r.description } : {};
  const nullable = ownNullable(ctx, r) ? { nullable: true } : {};
  const flat = flattenObject(ctx, r);
  return {
    type: "object",
    properties: flat.properties,
    ...(flat.additionalProperties !== undefined
      ? { additionalProperties: flat.additionalProperties }
      : {}),
    ...description,
    ...nullable,
  };
};

/** Whether a `oneOf`/`anyOf` branch represents JSON null. */
const isNullBranch = (ctx: Ctx, branch: any): boolean => {
  const r = deref(ctx, branch);
  if (!r || typeof r !== "object") return false;
  if (r.type === "null") return true;
  if (Array.isArray(r.type) && r.type.every((t: unknown) => t === "null")) {
    return true;
  }
  if (Array.isArray(r.enum) && r.enum.length > 0 && r.enum.every((v: unknown) => v === null)) {
    return true;
  }
  return false;
};

/** Intrinsic nullability flags on a schema node (not union null branches). */
const ownNullable = (ctx: Ctx, def: any): boolean => {
  if (!def || typeof def !== "object") return false;
  // `nullable: true` is 3.0 vocabulary but appears in real 3.1 (and even
  // 2.0) documents — honor it everywhere rather than silently dropping the
  // null arm.
  if (def.nullable === true) return true;
  if (def["x-nullable"] === true) return true;
  if (Array.isArray(def.type) && def.type.includes("null")) return true;
  return false;
};

/**
 * Whether a property schema is excluded from the given direction:
 * `readOnly: true` properties never appear in requests, `writeOnly: true`
 * properties never appear in responses. Checks the property node itself and
 * its `$ref` resolution.
 */
const dirExcluded = (ctx: Ctx, prop: any, dir: Dir): boolean => {
  const flag = dir === "in" ? "readOnly" : "writeOnly";
  if (prop && typeof prop === "object" && prop[flag] === true) return true;
  const r = deref(ctx, prop);
  return !!r && typeof r === "object" && r[flag] === true;
};

/** Child schema slots the direction-sensitivity walk descends through. */
const schemaChildren = (d: any): any[] => [
  ...(Array.isArray(d.allOf) ? d.allOf : []),
  ...(Array.isArray(d.oneOf) ? d.oneOf : []),
  ...(Array.isArray(d.anyOf) ? d.anyOf : []),
  ...(d.properties && typeof d.properties === "object" ? Object.values(d.properties) : []),
  ...(d.items ? [d.items] : []),
  ...(d.additionalProperties && typeof d.additionalProperties === "object"
    ? [d.additionalProperties]
    : []),
];

/**
 * Walk an INLINE schema subtree (stopping at `$ref` nodes, which are
 * appended to `refs` instead of followed). Returns whether the flag
 * appears inline. Inline subtrees are JSON trees — no cycles.
 */
const scanInlineForFlag = (d: any, flag: string, refs: string[]): boolean => {
  if (!d || typeof d !== "object") return false;
  if (typeof d.$ref === "string") {
    refs.push(d.$ref);
    return false;
  }
  if (d[flag] === true) return true;
  for (const sub of schemaChildren(d)) {
    if (scanInlineForFlag(sub, flag, refs)) return true;
  }
  return false;
};

/**
 * Compute, for the WHOLE document at once, the set of `$ref` pointers that
 * are direction-sensitive: the flag appears somewhere in the schema graph
 * reachable from the ref's target. One inline scan per distinct ref target
 * (local flag + outgoing ref edges), then reverse propagation from the
 * locally-flagged nodes — linear in spec size, and cycles / diamond-shared
 * refs cost nothing. (This replaces a per-call DFS whose memoization was
 * disabled by ANY re-encountered ref; on large specs where every schema
 * shares refs — e.g. MongoDB Atlas's ubiquitous `links` — that re-walked
 * the graph for each of thousands of `$ref` sites and never finished.)
 */
const buildDirSensitiveRefs = (ctx: Ctx, dir: Dir): ReadonlySet<string> => {
  const flag = dir === "in" ? "readOnly" : "writeOnly";

  // Every distinct `$ref` pointer in the document.
  const allRefs = new Set<string>();
  const collect = (d: any): void => {
    if (Array.isArray(d)) {
      for (const v of d) collect(v);
      return;
    }
    if (!d || typeof d !== "object") return;
    if (typeof d.$ref === "string") allRefs.add(d.$ref);
    for (const v of Object.values(d)) collect(v);
  };
  collect(ctx.spec);

  // ref → refs reachable in one hop; refs whose target carries the flag inline.
  const reverse = new Map<string, string[]>();
  const flagged: string[] = [];
  for (const ref of allRefs) {
    const outgoing: string[] = [];
    if (scanInlineForFlag(resolvePointer(ctx.spec, ref), flag, outgoing)) {
      flagged.push(ref);
      continue; // already sensitive; its edges can't add anything
    }
    for (const to of outgoing) {
      let from = reverse.get(to);
      if (!from) reverse.set(to, (from = []));
      from.push(ref);
    }
  }

  // Sensitivity propagates from flagged targets to every ref that reaches them.
  const sensitive = new Set<string>(flagged);
  const queue = [...flagged];
  while (queue.length > 0) {
    const next = queue.pop()!;
    for (const from of reverse.get(next) ?? []) {
      if (!sensitive.has(from)) {
        sensitive.add(from);
        queue.push(from);
      }
    }
  }
  return sensitive;
};

/**
 * Whether a schema subtree is direction-sensitive — contains
 * `readOnly: true` (request direction) or `writeOnly: true` (response
 * direction) anywhere, following local `$ref`s. Direction-sensitive named
 * components convert to separate request/response shape variants
 * (`<Name>Input`/`<Name>Output`); everything else is shared.
 */
const dirSensitive = (ctx: Ctx, def: any, dir: Dir): boolean => {
  let sensitiveRefs = ctx.dirSensitiveRefs.get(dir);
  if (sensitiveRefs === undefined) {
    sensitiveRefs = buildDirSensitiveRefs(ctx, dir);
    ctx.dirSensitiveRefs.set(dir, sensitiveRefs);
  }
  const refs: string[] = [];
  if (scanInlineForFlag(def, dir === "in" ? "readOnly" : "writeOnly", refs)) {
    return true;
  }
  return refs.some((ref) => sensitiveRefs.has(ref));
};

/** Single non-array type from a possibly 3.1-style `type` value. */
const typeOf = (def: any): string | undefined => {
  const t = def?.type;
  if (typeof t === "string") return t;
  if (Array.isArray(t)) {
    const real = t.filter((x: unknown) => x !== "null");
    if (real.length === 1 && typeof real[0] === "string") return real[0];
  }
  return undefined;
};

const stringEnumMembers = (values: readonly string[]): Record<string, any> => {
  const members: Record<string, any> = {};
  for (const lit of values) {
    let mn = enumMemberName(lit);
    let k = 2;
    while (mn in members) mn = `${enumMemberName(lit)}_${k++}`;
    members[mn] = {
      target: PRELUDE.Unit,
      traits: { "smithy.api#enumValue": lit },
    };
  }
  return members;
};

/** Whether a union arm can carry an object's members: an object, or only constraints on one. */
const isObjectBranch = (ctx: Ctx, branch: any, depth = 0): boolean => {
  const r = deref(ctx, branch);
  if (!r || typeof r !== "object" || depth > MAX_SCHEMA_DEPTH) return false;
  if (r.const !== undefined || r.enum !== undefined) return false;
  const branches = r.oneOf ?? r.anyOf;
  if (Array.isArray(branches)) return branches.every((b) => isObjectBranch(ctx, b, depth + 1));
  return r.type === undefined || typeOf(r) === "object";
};

/** A schema without its `oneOf`/`anyOf`, or those of the schemas it extends. */
const withoutUnions = (ctx: Ctx, def: any, depth = 0): any => {
  const { description: _description, oneOf: _oneOf, anyOf: _anyOf, ...own } = deref(ctx, def) ?? {};
  if (!Array.isArray(own.allOf) || depth > MAX_SCHEMA_DEPTH) return own;
  return { ...own, allOf: own.allOf.map((sub: any) => withoutUnions(ctx, sub, depth + 1)) };
};

/**
 * What a schema declares beside its `oneOf`/`anyOf`, as an object every arm
 * extends; `undefined` when it declares no members, or an arm is no object.
 */
const unionBase = (ctx: Ctx, def: any): any => {
  const resolved = deref(ctx, def);
  const branches = resolved?.oneOf ?? resolved?.anyOf;
  if (!Array.isArray(branches)) return undefined;
  const base = withoutUnions(ctx, resolved);
  if (Object.keys(flattenObject(ctx, base).properties).length === 0) return undefined;
  return branches.every((b) => isNullBranch(ctx, b) || isObjectBranch(ctx, b)) ? base : undefined;
};

/** Whether no arm declares a member: the arms only say which members go together. */
const onlyConstrains = (ctx: Ctx, branches: readonly any[]): boolean =>
  branches.every((b) => {
    const r = deref(ctx, b);
    const nested = r?.oneOf ?? r?.anyOf;
    return (
      Object.keys(flattenObject(ctx, b).properties).length === 0 &&
      (!Array.isArray(nested) || onlyConstrains(ctx, nested))
    );
  });

/** Whether an arm already has every member of `base`, as one that extends its parent does. */
const hasBase = (ctx: Ctx, branch: any, base: any, depth = 0): boolean => {
  const own = flattenObject(ctx, branch);
  const shared = flattenObject(ctx, base);
  if (
    Object.keys(shared.properties).every((k) => k in own.properties) &&
    [...shared.required].every((k) => own.required.has(k))
  ) {
    return true;
  }
  const r = deref(ctx, branch);
  const nested = r?.oneOf ?? r?.anyOf;
  return (
    depth < MAX_SCHEMA_DEPTH &&
    Array.isArray(nested) &&
    nested.every((b) => hasBase(ctx, b, base, depth + 1))
  );
};

const stringBranchLiterals = (ctx: Ctx, branch: any): readonly string[] | undefined => {
  const r = deref(ctx, branch);
  if (!r || typeof r !== "object") return undefined;
  if (typeof r.const === "string") return [r.const];
  if (Array.isArray(r.enum)) {
    return r.enum.length > 0 && r.enum.every((v: unknown) => typeof v === "string")
      ? r.enum
      : undefined;
  }
  if (r.const !== undefined || r.oneOf || r.anyOf || r.allOf) return undefined;
  return typeOf(r) === "string" && !(ctx.binaryTypes && r.format === "binary") ? [] : undefined;
};

// ============================================================================
// Schema conversion
// ============================================================================

/**
 * Whether a schema definition warrants a NAMED shape (vs an inline prelude
 * target). Named shapes can participate in reference cycles, so `$ref`s to
 * nameable schemas reserve their name before converting.
 */
const isNameable = (ctx: Ctx, def: any): boolean => {
  if (!def || typeof def !== "object") return false;
  if (def.$ref) return isNameable(ctx, deref(ctx, def));
  if (Array.isArray(def.enum)) {
    const values = def.enum.filter((v: unknown) => v !== null);
    return (
      values.length > 0 &&
      (values.every((v: unknown) => typeof v === "string") ||
        values.every((v: unknown) => typeof v === "number"))
    );
  }
  if (Array.isArray(def.allOf)) return true;
  const branches = def.oneOf ?? def.anyOf;
  if (Array.isArray(branches)) {
    return branches.filter((b: any) => !isNullBranch(ctx, b)).length >= 2;
  }
  const t = typeOf(def);
  if (t === "object" || def.properties || def.additionalProperties) return true;
  if (t === "array") return true;
  return false;
};

/**
 * Convert one schema to a shape target. `dir` is the conversion direction
 * (request vs response position — readOnly/writeOnly members are dropped
 * accordingly). `reservedId` names the top-level shape when the caller
 * pre-registered it (named `$ref` targets); otherwise anonymous shapes
 * synthesize names from `hint`.
 */
const convertSchema = (
  ctx: Ctx,
  def: any,
  hint: string,
  depth: number,
  dir: Dir,
  reservedId?: string,
): Converted => {
  const emit = (shapeDef: any, base: string): string => {
    if (reservedId !== undefined) {
      ctx.shapes[reservedId] = shapeDef;
      return reservedId;
    }
    return addShape(ctx, base, shapeDef);
  };
  const inline = (target: string, nullable: boolean): Converted => {
    // A reserved placeholder that turned out to be inline (scalar/alias):
    // drop the placeholder; the burned name is harmless.
    if (reservedId !== undefined) delete ctx.shapes[reservedId];
    return { target, nullable };
  };

  if (depth > MAX_SCHEMA_DEPTH) return inline(PRELUDE.Document, false);
  if (def === true || def === undefined || def === null) {
    return inline(PRELUDE.Document, false);
  }
  if (typeof def !== "object") return inline(PRELUDE.Document, false);

  // --- $ref → named (or cached inline) shape --------------------------------
  if (def.$ref) {
    // Sibling nullability next to the $ref (common tool output even where
    // the spec says siblings are ignored) survives onto the member.
    const siteNullable = ownNullable(ctx, def);
    // Direction-sensitive components (readOnly members in request position,
    // writeOnly in response position) get per-direction variants; the rest
    // share one shape across both directions.
    const sensitive = dirSensitive(ctx, def, dir);
    const cacheKey = sensitive ? `${dir}:${def.$ref}` : `*:${def.$ref}`;
    const cached = ctx.refs.get(cacheKey);
    if (cached) return inline(cached.target, cached.nullable || siteNullable);
    const resolved = resolvePointer(ctx.spec, def.$ref);
    if (resolved === undefined) return inline(PRELUDE.Document, siteNullable);
    const refName =
      (String(def.$ref).split("/").pop() ?? "Shape") +
      (sensitive ? (dir === "in" ? "Input" : "Output") : "");
    if (!isNameable(ctx, resolved)) {
      // Scalars and aliases can't cycle — convert inline and cache.
      const entry: Converted = { target: PRELUDE.Document, nullable: false };
      ctx.refs.set(cacheKey, entry);
      const r = inRef(ctx, () => convertSchema(ctx, resolved, pascal(refName), depth + 1, dir));
      entry.target = r.target;
      entry.nullable = r.nullable;
      return inline(r.target, r.nullable || siteNullable);
    }
    if (resolved.$ref) {
      // An alias of another component has no shape of its own: it becomes
      // the target's shape. Reserving a placeholder for it would leave a
      // dangling reference when a cycle re-enters the alias before its
      // target finishes, so cache it only once resolved. The name is still
      // taken, as it always was, so the names of other shapes do not move.
      uniqueName(ctx, refName);
      const r = inRef(ctx, () => convertSchema(ctx, resolved, pascal(refName), depth + 1, dir));
      ctx.refs.set(cacheKey, { target: r.target, nullable: r.nullable });
      return inline(r.target, r.nullable || siteNullable);
    }
    // Reserve the component name before converting so cycles resolve.
    const id = `${ctx.ns}#${uniqueName(ctx, refName)}`;
    const entry: Converted = { target: id, nullable: false };
    ctx.refs.set(cacheKey, entry);
    ctx.shapes[id] = { type: "structure", members: {} }; // placeholder
    // The depth limit counts inline nesting inside one component. The cache
    // entry above already breaks cycles, and the result is cached for every
    // later use, so a component first reached deep must not become a Document.
    const r = inRef(ctx, () => convertSchema(ctx, resolved, pascal(refName), 0, dir, id));
    entry.target = r.target;
    entry.nullable = r.nullable;
    return inline(r.target, r.nullable || siteNullable);
  }

  let nullable = ownNullable(ctx, def);
  const doc = typeof def.description === "string" ? def.description : undefined;
  const docTraits = doc ? { "smithy.api#documentation": doc } : {};

  // --- oneOf / anyOf --------------------------------------------------------
  const branches = def.oneOf ?? def.anyOf;
  if (Array.isArray(branches)) {
    const real: any[] = [];
    for (const b of branches) {
      if (isNullBranch(ctx, b)) nullable = true;
      else real.push(b);
    }
    if (real.length === 0) return inline(PRELUDE.Document, nullable);
    const base = unionBase(ctx, def);
    if (base !== undefined && onlyConstrains(ctx, real)) {
      const r = convertSchema(
        ctx,
        { ...base, description: def.description },
        hint,
        depth + 1,
        dir,
        reservedId,
      );
      return { target: r.target, nullable: nullable || r.nullable };
    }
    // The arm goes first: of a member both declare, its own is the narrower.
    const withBase = (b: any): any => {
      if (base === undefined || hasBase(ctx, b, base)) return b;
      const { description, oneOf, anyOf, ...own } = deref(ctx, b);
      const arms = oneOf ?? anyOf;
      return { description, ...(arms ? { oneOf: arms } : {}), allOf: [own, base] };
    };
    if (real.length === 1) {
      const r = convertSchema(ctx, withBase(real[0]), hint, depth + 1, dir, reservedId);
      return { target: r.target, nullable: nullable || r.nullable };
    }
    // A list of string constants (`oneOf: [{ const: "a" }, { const: "b" }]`) is one enum.
    if (real.every((b) => typeof deref(ctx, b)?.const === "string")) {
      const values = [...new Set(real.map((b): string => deref(ctx, b).const))];
      return {
        target: emit({ type: "enum", members: stringEnumMembers(values), traits: docTraits }, hint),
        nullable,
      };
    }
    // Distinct branches → a union shape. Members are synthesized case names;
    // duplicate targets are deduped.
    const members: Record<string, any> = {};
    const seenTargets = new Set<string>();
    real.forEach((b, i) => {
      const branchName =
        typeof b?.$ref === "string"
          ? pascal(String(b.$ref).split("/").pop() ?? `Case${i}`)
          : `Case${i}`;
      const armHint = branchName.startsWith(hint) ? branchName : `${hint}${branchName}`;
      const r = convertSchema(ctx, withBase(b), armHint, depth + 1, dir);
      if (seenTargets.has(r.target)) return;
      seenTargets.add(r.target);
      let mn = memberIdent(branchName);
      let k = 2;
      while (mn in members) mn = `${memberIdent(branchName)}_${k++}`;
      members[mn] = { target: r.target };
    });
    const literals = real.map((b) => stringBranchLiterals(ctx, b));
    if (
      literals.every((l) => l !== undefined) &&
      literals.some((l) => l.length === 0) &&
      literals.some((l) => l.length > 0)
    ) {
      return {
        target: emit(
          {
            type: "enum",
            members: stringEnumMembers([...new Set(literals.flat())]),
            traits: { ...docTraits, [OPEN_ENUM_TRAIT]: {} },
          },
          hint,
        ),
        nullable,
      };
    }
    const targets = Object.values(members);
    if (targets.length === 1) {
      return inline((targets[0] as any).target, nullable);
    }
    return {
      target: emit({ type: "union", members, traits: docTraits }, hint),
      nullable,
    };
  }

  // --- allOf ----------------------------------------------------------------
  if (Array.isArray(def.allOf)) {
    // Single-entry allOf over a $ref: passthrough (v0 semantics), carrying
    // the parent's nullability/description.
    if (def.allOf.length === 1 && !def.properties) {
      const r = convertSchema(ctx, def.allOf[0], hint, depth + 1, dir, reservedId);
      return { target: r.target, nullable: nullable || r.nullable };
    }
    const flat = flattenObject(ctx, def, depth);
    if (Object.keys(flat.properties).length === 0) {
      // A property-less intersection of map schemas is a map, not an empty
      // struct.
      if (flat.additionalProperties !== undefined) {
        const r = convertSchema(
          ctx,
          { type: "object", additionalProperties: flat.additionalProperties },
          hint,
          depth + 1,
          dir,
          reservedId,
        );
        return { target: r.target, nullable: nullable || r.nullable };
      }
      if (!flat.isObject) return inline(PRELUDE.Document, nullable);
    }
    const members = buildMembers(ctx, flat.properties, flat.required, hint, depth + 1, dir);
    return {
      target: emit(
        { type: "structure", members, traits: structTraits(docTraits, flat.additionalProperties) },
        hint,
      ),
      nullable,
    };
  }

  // --- enum -----------------------------------------------------------------
  if (Array.isArray(def.enum) && def.enum.length > 0) {
    const values = def.enum.filter((v: unknown) => v !== null);
    if (values.some((v: unknown) => v === null)) nullable = true;
    if (values.length === 0) return inline(PRELUDE.Document, true);
    if (values.every((v: unknown) => typeof v === "string")) {
      return {
        target: emit({ type: "enum", members: stringEnumMembers(values), traits: docTraits }, hint),
        nullable,
      };
    }
    // Numeric enums → intEnum shapes (closed numeric literal unions in the
    // generated TS; the schema stays a plain number).
    if (values.every((v: unknown) => typeof v === "number")) {
      const members: Record<string, any> = {};
      const used = new Set<string>();
      for (const lit of values as number[]) {
        let mn = enumMemberName(String(lit));
        let k = 2;
        while (used.has(mn)) mn = `${enumMemberName(String(lit))}_${k++}`;
        used.add(mn);
        members[mn] = {
          target: PRELUDE.Unit,
          traits: { "smithy.api#enumValue": lit },
        };
      }
      return {
        target: emit({ type: "intEnum", members, traits: docTraits }, hint),
        nullable,
      };
    }
    if (values.every((v: unknown) => typeof v === "boolean")) {
      return inline(PRELUDE.Boolean, nullable);
    }
    return inline(PRELUDE.Document, nullable);
  }

  const t = typeOf(def);

  // --- array ----------------------------------------------------------------
  if (t === "array") {
    const item = convertSchema(ctx, def.items, `${hint}Item`, depth + 1, dir);
    return {
      target: emit(
        {
          type: "list",
          member: {
            target: item.target,
            ...(item.nullable ? { traits: { [NULLABLE_TRAIT]: {} } } : {}),
          },
          traits: docTraits,
        },
        reservedId !== undefined ? hint : `${hint}List`,
      ),
      nullable,
    };
  }

  // --- object ---------------------------------------------------------------
  if (t === "object" || def.properties || def.additionalProperties) {
    if (def.properties && Object.keys(def.properties).length > 0) {
      const required = new Set<string>(Array.isArray(def.required) ? def.required : []);
      const members = buildMembers(ctx, def.properties, required, hint, depth + 1, dir);
      return {
        target: emit(
          {
            type: "structure",
            members,
            traits: structTraits(docTraits, def.additionalProperties),
          },
          hint,
        ),
        nullable,
      };
    }
    const ap = def.additionalProperties;
    if (ap !== undefined && ap !== false) {
      const value =
        ap === true || (typeof ap === "object" && Object.keys(ap).length === 0)
          ? { target: PRELUDE.Document, nullable: false }
          : convertSchema(ctx, ap, `${hint}Value`, depth + 1, dir);
      return {
        target: emit(
          {
            type: "map",
            key: { target: PRELUDE.String },
            value: {
              target: value.target,
              ...(value.nullable ? { traits: { [NULLABLE_TRAIT]: {} } } : {}),
            },
            traits: docTraits,
          },
          reservedId !== undefined ? hint : `${hint}Map`,
        ),
        nullable,
      };
    }
    return inline(PRELUDE.Document, nullable);
  }

  // --- scalars --------------------------------------------------------------
  switch (t) {
    case "string":
      return inline(
        ctx.binaryTypes && def.format === "binary" ? PRELUDE.Blob : PRELUDE.String,
        nullable,
      );
    case "boolean":
      return inline(PRELUDE.Boolean, nullable);
    case "integer":
      return inline(PRELUDE.Integer, nullable);
    case "number":
      return inline(PRELUDE.Double, nullable);
    case "null":
      return inline(PRELUDE.Document, true);
    default:
      return inline(PRELUDE.Document, nullable);
  }
};

/**
 * A structure's traits: its docs, plus the open-object marker when the spec
 * explicitly allows keys beyond `properties` (`additionalProperties: true`
 * or a schema). An absent `additionalProperties` stays closed: most specs
 * omit it without meaning "any key".
 */
const structTraits = (docTraits: Record<string, unknown>, ap: unknown): Record<string, unknown> =>
  ap !== undefined && ap !== false
    ? { ...docTraits, [ADDITIONAL_PROPERTIES_TRAIT]: {} }
    : docTraits;

/** Run `f` one component `$ref` deeper (see `Ctx.refDepth`). */
const inRef = <A>(ctx: Ctx, f: () => A): A => {
  ctx.refDepth++;
  try {
    return f();
  } finally {
    ctx.refDepth--;
  }
};

/**
 * Whether the spec itself marks `def` secret (`x-sensitive`, Azure's
 * `x-ms-secret`, `format: password`), through `$ref` and single-schema
 * `allOf` / `anyOf` / `oneOf` wrappers.
 */
const specMarksSecret = (ctx: Ctx, def: any, depth = 0): boolean => {
  if (!def || typeof def !== "object" || depth > 8) return false;
  if (def["x-sensitive"] === true || def["x-ms-secret"] === true || def.format === "password") {
    return true;
  }
  if (typeof def.$ref === "string") {
    return specMarksSecret(ctx, resolvePointer(ctx.spec, def.$ref), depth + 1);
  }
  if (def.type === "array" && specMarksSecret(ctx, def.items, depth + 1)) return true;
  return ["allOf", "anyOf", "oneOf"].some(
    (k) => Array.isArray(def[k]) && def[k].some((s: any) => specMarksSecret(ctx, s, depth + 1)),
  );
};

/**
 * What a converted member target holds that a sensitive mark can cover: a
 * string, or a map of strings (the mark goes on the map's value).
 */
const secretCarrier = (
  ctx: Ctx,
  target: string,
  def?: any,
): "string" | "map" | "list" | "union" | undefined => {
  if (target === PRELUDE.String) return "string";
  // A `type: string` schema the converter could not narrow (`allOf` of
  // patterns) becomes a Document; it still holds a string.
  if (target === PRELUDE.Document) {
    const r = deref(ctx, def);
    return r && typeOf(r) === "string" && !Array.isArray(r.enum) ? "string" : undefined;
  }
  const shape = ctx.shapes[target];
  if (shape?.type === "string") return "string";
  if (shape?.type === "map" && secretCarrier(ctx, shape.value?.target) === "string") return "map";
  if (shape?.type === "list" && secretCarrier(ctx, shape.member?.target) === "string")
    return "list";
  if (shape?.type === "union" && Object.values<any>(shape.members ?? {}).some(isStringArm(ctx)))
    return "union";
  return undefined;
};

const isStringArm =
  (ctx: Ctx) =>
  (arm: { target: string }): boolean =>
    arm.target === PRELUDE.String || ctx.shapes[arm.target]?.type === "string";

/** Whether `{label}` follows the collection it is named after: `/secrets/{secret}`, `/api_keys/{api_key}`. */
const labelNamesItsCollection = (uri: string, label: string): boolean => {
  const segments = uri.split("/");
  const collection = segments[segments.indexOf(`{${label}}`) - 1] ?? "";
  const noun = nameWords(label).join(" ");
  return nameWords(collection).join(" ").replace(/s$/, "") === noun;
};

/**
 * Mark a member sensitive when the spec says so or its name names a secret
 * (see {@link isSecretName}; a bare `value` / `data` member counts inside an
 * object {@link isSecretParentName} names a secret). A string member gets
 * `smithy.api#sensitive`; a map or a list of strings gets it on its value,
 * and a union (a secret or a reference to one) on its string arms.
 */
const markIfSensitive = (
  ctx: Ctx,
  traits: Record<string, any>,
  member: {
    name: string;
    def: any;
    target: string;
    parent: string;
    where: "body" | "query" | "header" | "path";
    /** `false` when the name says nothing: `{secret}` in `/secrets/{secret}` is an id. */
    named?: boolean;
  },
): void => {
  const carrier = secretCarrier(ctx, member.target, member.def);
  if (carrier === undefined) return;
  // Inline shapes carry the operation's final name; read its upstream one,
  // so both `deferNaming` runs decide alike.
  const ops = ctx.opNames;
  const parent =
    ctx.refDepth === 0 && ops !== undefined && member.parent.startsWith(ops.final)
      ? ops.upstream + member.parent.slice(ops.final.length)
      : member.parent;
  const byName =
    member.named !== false &&
    ctx.sensitivePatterns.length > 0 &&
    isSensitiveMemberName(member.name, {
      where: member.where,
      parent,
      patterns: member.where === "path" ? [] : ctx.sensitivePatterns,
      notSecret: ctx.notSecretNouns,
    });
  if (!byName && !specMarksSecret(ctx, member.def)) return;
  if (carrier === "string") {
    traits["smithy.api#sensitive"] = {};
  } else if (carrier === "union") {
    const arms = ctx.shapes[member.target].members;
    for (const [name, arm] of Object.entries<any>(arms)) {
      if (isStringArm(ctx)(arm)) {
        arms[name] = { ...arm, traits: { ...arm.traits, "smithy.api#sensitive": {} } };
      }
    }
  } else {
    const shape = ctx.shapes[member.target];
    const key = carrier === "map" ? "value" : "member";
    shape[key] = { ...shape[key], traits: { ...shape[key].traits, "smithy.api#sensitive": {} } };
  }
};

/**
 * Build a structure's members from an OpenAPI property map. Direction-
 * excluded properties (`readOnly` in requests, `writeOnly` in responses)
 * are dropped — along with any response-side `required` they carried.
 */
const buildMembers = (
  ctx: Ctx,
  properties: Record<string, any>,
  required: ReadonlySet<string>,
  hint: string,
  depth: number,
  dir: Dir,
): Record<string, any> => {
  const members: Record<string, any> = {};
  for (const [name, prop] of Object.entries(properties)) {
    if (dirExcluded(ctx, prop, dir)) continue;
    let mn = memberIdent(name);
    let k = 2;
    while (mn in members) mn = `${memberIdent(name)}_${k++}`;
    const conv = convertSchema(ctx, prop, `${hint}${pascal(name)}`, depth, dir);
    const traits: Record<string, any> = {};
    const doc =
      prop && typeof prop === "object" && typeof prop.description === "string"
        ? prop.description
        : undefined;
    if (doc) traits["smithy.api#documentation"] = doc;
    if (required.has(name)) traits["smithy.api#required"] = {};
    if (mn !== name) traits["smithy.api#jsonName"] = name;
    if (conv.nullable) traits[NULLABLE_TRAIT] = {};
    markIfSensitive(ctx, traits, {
      name,
      def: prop,
      target: conv.target,
      parent: hint,
      where: "body",
    });
    members[mn] = {
      target: conv.target,
      ...(Object.keys(traits).length ? { traits } : {}),
    };
  }
  return members;
};

// ============================================================================
// Parameters
// ============================================================================

interface Param {
  in: string;
  name: string;
  required: boolean;
  description?: string;
  /** OpenAPI 3 `style` / `explode`, as written (defaults applied by {@link queryStyleTrait}). */
  style?: string;
  explode?: boolean;
  /** Swagger 2.0 `collectionFormat`, as written. */
  collectionFormat?: string;
  schema: any;
  /** The schema came from `content: { "application/json" }`: the value travels as JSON text. */
  json?: boolean;
}

/**
 * The schema of an OpenAPI 3 header (a header parameter or a response
 * header) that declares `content: { "application/json": { schema } }`
 * instead of `schema`.
 */
const jsonContentSchema = (def: any): any =>
  def.schema === undefined ? def.content?.["application/json"]?.schema : undefined;

/** Normalize a (possibly `$ref`'d) parameter; Swagger 2.0 carries the schema inline. */
const normalizeParam = (ctx: Ctx, raw: any): Param | undefined => {
  const p = raw?.$ref ? resolvePointer(ctx.spec, raw.$ref) : raw;
  if (!p || typeof p !== "object" || typeof p.name !== "string") {
    return undefined;
  }
  // Swagger 2.0: `in: body` parameters carry their (usually `$ref`'d)
  // schema under `schema`; all other locations describe the type inline on
  // the parameter itself.
  const json = ctx.version !== "2.0" && p.in === "header" ? jsonContentSchema(p) : undefined;
  const schema =
    ctx.version === "2.0"
      ? p.in === "body"
        ? (p.schema ?? {})
        : {
            type: p.type,
            enum: p.enum,
            items: p.items,
            format: p.format,
            "x-nullable": p["x-nullable"],
          }
      : (p.schema ?? json ?? { type: "string" });
  return {
    in: p.in,
    name: p.name,
    required: p.required === true || p.in === "path",
    description: typeof p.description === "string" ? p.description : undefined,
    ...(typeof p.style === "string" ? { style: p.style } : {}),
    ...(typeof p.explode === "boolean" ? { explode: p.explode } : {}),
    ...(typeof p.collectionFormat === "string" ? { collectionFormat: p.collectionFormat } : {}),
    ...(json !== undefined ? { json: true } : {}),
    schema,
  };
};

/**
 * The serialization trait a query parameter needs beyond core's default (an
 * object's keys dotted, a list's key repeated), from the shape it converted
 * to:
 *
 * - a list with `style: form, explode: false`, or Swagger 2.0
 *   `collectionFormat: csv`, is one comma-separated value. An absent
 *   `collectionFormat` stays repeated: Azure Translator documents
 *   `to=de&to=fr` for its unmarked arrays;
 * - an object with `style: deepObject` goes in brackets;
 * - an object with `style: form` and `explode` (the 3.x default for a query
 *   parameter) sends its entries as their own parameters.
 */
const queryStyleTrait = (ctx: Ctx, p: Param, target: string): string | undefined => {
  const type = ctx.shapes[target]?.type;
  const list = type === "list";
  const object = type === "structure" || type === "map";
  if (ctx.version === "2.0") {
    return list && p.collectionFormat === "csv" ? COMMA_DELIMITED_TRAIT : undefined;
  }
  const style = p.style ?? "form";
  const explode = p.explode ?? style === "form";
  if (list && style === "form" && !explode) return COMMA_DELIMITED_TRAIT;
  if (object && style === "deepObject") return DEEP_OBJECT_TRAIT;
  if (object && style === "form" && explode) return QUERY_PARAMS_TRAIT;
  return undefined;
};

/**
 * Path-level parameters merged before operation-level ones; an op-level
 * parameter overrides a path-level one with the same (in, name). Header and
 * cookie parameters are dropped (v0 parity); `in: body` (2.0) is handled by
 * the request-body path.
 */
const collectParams = (ctx: Ctx, pathItem: any, op: any): Param[] => {
  const byKey = new Map<string, Param>();
  for (const raw of [
    ...(Array.isArray(pathItem?.parameters) ? pathItem.parameters : []),
    ...(Array.isArray(op?.parameters) ? op.parameters : []),
  ]) {
    const p = normalizeParam(ctx, raw);
    if (!p) continue;
    byKey.set(`${p.in} ${p.name}`, p);
  }
  return [...byKey.values()].filter(
    (p) => p.in === "path" || p.in === "query" || p.in === "body" || p.in === "header",
  );
};

/**
 * Simple-type coercion for path labels (Smithy restricts label targets):
 * enum → enum shape, integer → Integer, number → Double, boolean → Boolean,
 * everything else → String.
 */
const labelTarget = (ctx: Ctx, schema: any, hint: string): string => {
  const r = deref(ctx, schema);
  if (
    Array.isArray(r?.enum) &&
    r.enum.length > 0 &&
    r.enum.every((v: unknown) => typeof v === "string")
  ) {
    return convertSchema(ctx, r, hint, 0, "in").target;
  }
  switch (typeOf(r)) {
    case "integer":
      return PRELUDE.Integer;
    case "number":
      return PRELUDE.Double;
    case "boolean":
      return PRELUDE.Boolean;
    default:
      return PRELUDE.String;
  }
};

// ============================================================================
// Docs
// ============================================================================

/**
 * v0 trimming rules: stop at a `### Authorization` heading, strip markdown
 * table rows (lines starting with `|`).
 */
const trimDescription = (desc: unknown): string | undefined => {
  if (typeof desc !== "string" || !desc) return undefined;
  const lines: string[] = [];
  for (const line of desc.split(/\r?\n/)) {
    if (line.trim().startsWith("### Authorization")) break;
    if (line.trim().startsWith("|")) continue;
    lines.push(line);
  }
  const out = lines.join("\n").trim();
  return out || undefined;
};

const opDoc = (op: any): string | undefined => {
  const summary = typeof op.summary === "string" ? op.summary.trim() : undefined;
  const desc = trimDescription(op.description);
  const parts = [summary, desc].filter((s): s is string => s !== undefined && s !== "");
  return parts.length ? parts.join("\n\n") : undefined;
};

// ============================================================================
// Responses
// ============================================================================

/**
 * The allowed headers any 2xx response declares, in status order; the first
 * declaration of a header (case-insensitively) wins. Swagger 2.0 headers are
 * schemas themselves; OpenAPI 3 headers carry a `schema`.
 */
const successHeaders = (
  ctx: Ctx,
  responses: any,
  allowed: ReadonlySet<string>,
): Array<{ name: string; schema: any; json: boolean; description?: string }> => {
  const out: Array<{ name: string; schema: any; json: boolean; description?: string }> = [];
  const seen = new Set<string>();
  for (const code of Object.keys(responses ?? {}).sort()) {
    if (!/^2\d\d$/.test(code)) continue;
    const raw = responses[code];
    const resp = raw?.$ref ? resolvePointer(ctx.spec, raw.$ref) : raw;
    for (const [name, rawHeader] of Object.entries<any>(resp?.headers ?? {})) {
      const lower = name.toLowerCase();
      if (!allowed.has(lower) || seen.has(lower)) continue;
      seen.add(lower);
      const header = rawHeader?.$ref ? resolvePointer(ctx.spec, rawHeader.$ref) : rawHeader;
      if (!header || typeof header !== "object") continue;
      const json = ctx.version === "2.0" ? undefined : jsonContentSchema(header);
      out.push({
        name,
        schema: ctx.version === "2.0" ? header : (header.schema ?? json ?? {}),
        json: json !== undefined,
        ...(typeof header.description === "string" ? { description: header.description } : {}),
      });
    }
  }
  return out;
};

/** How many times each shape id is the `target` of a member or op input/output. */
const targetCounts = (shapes: Record<string, any>): Map<string, number> => {
  const counts = new Map<string, number>();
  const visit = (node: any): void => {
    if (node === null || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    if (typeof node.target === "string") {
      counts.set(node.target, (counts.get(node.target) ?? 0) + 1);
    }
    for (const [key, value] of Object.entries(node)) {
      if (key !== "traits") visit(value);
    }
  };
  for (const shape of Object.values(shapes)) visit(shape);
  return counts;
};

/**
 * The JSON schema an error response documents, or `undefined` for none (an
 * empty, non-JSON or schema-less response). Any `*json` media type counts,
 * e.g. `application/problem+json`.
 */
const errorBodySchema = (ctx: Ctx, raw: any): any | undefined => {
  const resp = raw?.$ref ? resolvePointer(ctx.spec, raw.$ref) : raw;
  if (!resp || typeof resp !== "object") return undefined;
  if (ctx.version === "2.0") return resp.schema ?? undefined;
  for (const [type, media] of Object.entries<any>(resp.content ?? {})) {
    if (/json/i.test(type) && media?.schema && typeof media.schema === "object") {
      return media.schema;
    }
  }
  return undefined;
};

/** Media types of a response that is a stream of messages, not one body. */
const STREAM_MEDIA_TYPES: ReadonlySet<string> = new Set([
  "text/event-stream",
  "application/x-ndjson",
]);

/** The fields of one Server-Sent Event, as a spec names them. */
const SSE_EVENT_FIELDS: ReadonlySet<string> = new Set(["event", "data", "id", "retry"]);

/**
 * An SSE event schema whose `data` is a JSON string with a `contentSchema`
 * (OpenAPI 3.1, as Effect's `HttpApi` writes it), with `data` set to that
 * schema: the framing parses `data` as JSON before it decodes the event.
 */
const sseEventSchema = (ctx: Ctx, schema: any): any => {
  const resolved = deref(ctx, schema);
  const data = deref(ctx, resolved?.properties?.data);
  if (
    data?.type !== "string" ||
    typeof data.contentMediaType !== "string" ||
    !/json/i.test(data.contentMediaType) ||
    data.contentSchema === undefined
  ) {
    return schema;
  }
  return { ...resolved, properties: { ...resolved.properties, data: data.contentSchema } };
};

/**
 * Whether an SSE message schema describes the whole event, `{ event, data,
 * id? }` (or a union of such events), rather than its `data` alone.
 */
const isSseEvent = (ctx: Ctx, schema: any): boolean => {
  const resolved = deref(ctx, schema);
  const members = [...(resolved?.oneOf ?? []), ...(resolved?.anyOf ?? [])];
  if (members.length > 0) return members.every((m: any) => isSseEvent(ctx, m));
  const props = Object.keys(resolved?.properties ?? {});
  return props.includes("data") && props.every((p) => SSE_EVENT_FIELDS.has(p));
};

/** One message of a streaming response: see {@link streamItemSchema}. */
interface StreamItem {
  readonly schema: any;
  readonly mediaType: string;
  readonly envelope: boolean;
}

const mediaTypeOf = (type: string): string => type.split(";")[0]!.trim().toLowerCase();

/**
 * The schema of one message of a streaming response and the media type it is
 * streamed as, or `undefined` when the success response is not one. A
 * response is a stream when its only content is a streaming media type
 * ({@link STREAM_MEDIA_TYPES}), or with `mixed` when it documents a body
 * beside one; its schema then describes one message, the usual reading of an
 * event stream. A schema that is a bare string says nothing about a message,
 * so it is no stream.
 *
 * An SSE schema that describes the whole event (`{ event, data, id? }`) sets
 * `envelope`: each message is the event with its `data` parsed, and the SDK
 * frames it with `Sse.make({ envelope: true })`.
 */
const streamItemSchema = (
  ctx: Ctx,
  responses: any,
  order: readonly string[],
  mixed = false,
): StreamItem | undefined => {
  if (ctx.version === "2.0") return undefined;
  for (const code of order) {
    const raw = responses?.[code];
    if (!raw) continue;
    const resp = deref(ctx, raw);
    const content = resp?.content;
    if (!content || typeof content !== "object") return undefined;
    const types = Object.keys(content);
    const streamed = types.filter((t) => STREAM_MEDIA_TYPES.has(mediaTypeOf(t)));
    if (streamed.length === 0 || streamed.length < types.length !== mixed) return undefined;
    for (const type of streamed) {
      const schema = content[type]?.schema;
      if (schema === undefined || typeof schema !== "object") continue;
      if (deref(ctx, schema)?.type === "string") continue;
      const mediaType = mediaTypeOf(type);
      if (mediaType !== "text/event-stream" || !isSseEvent(ctx, schema)) {
        return { schema, mediaType, envelope: false };
      }
      const { oneOf, anyOf, ...rest } = deref(ctx, schema);
      const members: any[] = [...(oneOf ?? []), ...(anyOf ?? [])];
      const parsed = members.map((m) => sseEventSchema(ctx, m));
      return {
        schema:
          members.length === 0
            ? sseEventSchema(ctx, schema)
            : parsed.every((m, i) => m === members[i])
              ? schema
              : { ...rest, oneOf: parsed },
        mediaType,
        envelope: true,
      };
    }
    return undefined;
  }
  return undefined;
};

/** First declared status wins; resolve response refs and preserve JSON or binary bodies. */
const successSchema = (
  ctx: Ctx,
  responses: any,
  order: readonly string[],
): { schema: any | undefined } => {
  for (const code of order) {
    const raw = responses?.[code];
    if (!raw) continue;
    const resp = raw.$ref ? resolvePointer(ctx.spec, raw.$ref) : raw;
    if (!resp || typeof resp !== "object") return { schema: undefined };
    if (ctx.version === "2.0") {
      return { schema: resp.schema };
    }
    const json = resp.content?.["application/json"]?.schema;
    if (json !== undefined || !ctx.binaryTypes) return { schema: json };
    // A binary body of any media type (`application/octet-stream`,
    // `image/jpeg`, `application/pdf`, ...): the caller gets the bytes and
    // the response's `Content-Type`.
    const binary = Object.values<any>(resp.content ?? {})
      .map((media) => media?.schema)
      .find((schema) => deref(ctx, schema)?.format === "binary");
    return { schema: binary };
  }
  return { schema: undefined };
};

/**
 * Whether the success body is a collection: an array, or an object whose
 * array members outnumber its scalar ones (envelopes like `{ data: [] }`,
 * `{ items: [], total }`). `undefined` when there is no body to judge.
 */
const responseIsCollection = (
  ctx: Ctx,
  responses: any,
  order: readonly string[],
): boolean | undefined => {
  const { schema } = successSchema(ctx, responses, order);
  if (!schema) return undefined;
  const s = deref(ctx, schema);
  if (!s || typeof s !== "object") return undefined;
  if (s.type === "array" || s.items) return true;
  const props = s.properties;
  if (!props || typeof props !== "object") {
    return s.allOf || s.oneOf || s.anyOf ? undefined : false;
  }
  let arrays = 0;
  let others = 0;
  for (const prop of Object.values(props)) {
    const p = deref(ctx, prop);
    if (p?.type === "array" || p?.items) arrays++;
    else others++;
  }
  if (arrays === 0) return false;
  // `{ data: [...] }`, `{ items, next_cursor }`, `{ results, count, page }`
  return arrays >= 1 && others <= 3;
};

// ============================================================================
// Pagination detection (v0 detectPagination)
// ============================================================================

interface DetectedPagination {
  mode: "cursor" | "page" | "token";
  inputToken: string;
  outputToken: string;
  items: string;
}

const PAGINATION_INPUT_ALIASES: Record<string, readonly string[]> = {
  cursor: ["cursor", "page_token", "pageToken"],
  token: ["next_token", "NextToken", "nextToken"],
  page: ["page"],
};

const detectPagination = (
  ctx: Ctx,
  params: readonly Param[],
  responseSchema: any,
): DetectedPagination | undefined => {
  if (!responseSchema) return undefined;
  const bag = flattenObject(ctx, responseSchema).properties;
  if (Object.keys(bag).length === 0) return undefined;

  let mode: DetectedPagination["mode"] | undefined;
  let outputToken: string | undefined;
  const pag = bag["pagination"] ? flattenObject(ctx, bag["pagination"]).properties : undefined;
  if (pag?.["cursor"]) {
    mode = "cursor";
    outputToken = "pagination.cursor";
  } else if (pag?.["next"]) {
    mode = "cursor";
    outputToken = "pagination.next";
  } else if (pag?.["next_page"]) {
    mode = "page";
    outputToken = "pagination.next_page";
  } else if (bag["next_token"]) {
    mode = "token";
    outputToken = "next_token";
  } else if (bag["NextToken"]) {
    mode = "token";
    outputToken = "NextToken";
  } else if (bag["nextToken"]) {
    mode = "token";
    outputToken = "nextToken";
  } else if (bag["next_page"]) {
    mode = "page";
    outputToken = "next_page";
  }
  if (!mode || !outputToken) return undefined;

  const aliases = PAGINATION_INPUT_ALIASES[mode]!;
  const inputToken = params.find((p) => p.in === "query" && aliases.includes(p.name))?.name;
  if (!inputToken) return undefined;

  let items: string | undefined;
  for (const [k, v] of Object.entries(bag)) {
    if (k === "pagination" || k === "next_token" || k === "NextToken") continue;
    if (typeOf(deref(ctx, v)) === "array") {
      items = k;
      break;
    }
  }
  if (!items) return undefined;

  return { mode, inputToken, outputToken, items };
};

// ============================================================================
// Main conversion
// ============================================================================

const HTTP_METHODS = ["get", "post", "put", "patch", "delete"] as const;

/**
 * Methods a spec may declare beyond {@link HTTP_METHODS}, opt-in via
 * {@link OpenApiConvertOptions.extraHttpMethods} — a provider that models
 * `head` (Vercel's cache-artifact and file existence probes) asks for it
 * rather than every provider silently gaining operations on regeneration.
 */
const OPTIONAL_HTTP_METHODS = ["head", "options"] as const;

const DEFAULT_STATUS_TO_ERROR_CLASS: Readonly<Record<string, string>> = {
  "400": "BadRequest",
  "403": "Forbidden",
  "404": "NotFound",
  "409": "Conflict",
  "422": "UnprocessableEntity",
};

const DEFAULT_ERROR_STATUSES = ["401", "429", "500", "503"];

const DEFAULT_SUCCESS_STATUSES = ["200", "201", "204"];

interface TaggedError {
  readonly tag: string;
  readonly description: string | undefined;
  readonly retryable: boolean;
}

/**
 * The discriminated error variants a non-2xx response declares, and whether
 * any branch (or a missing schema) leaves part of the status untyped.
 */
const taggedErrorsOf = (
  ctx: Ctx,
  response: unknown,
  discriminator: string,
): { readonly tags: readonly TaggedError[]; readonly untyped: boolean } => {
  const resolved = deref(ctx, response);
  const schema =
    ctx.version === "2.0" ? resolved?.schema : resolved?.content?.["application/json"]?.schema;
  if (schema === undefined) return { tags: [], untyped: true };
  const root = deref(ctx, schema);
  const union = root?.anyOf ?? root?.oneOf;
  const branches: unknown[] = Array.isArray(union) ? union : [schema];
  const tags: TaggedError[] = [];
  let untyped = false;
  for (const branch of branches) {
    const object = deref(ctx, branch);
    const property = deref(ctx, object?.properties?.[discriminator]);
    const tag =
      typeof property?.const === "string"
        ? property.const
        : Array.isArray(property?.enum) &&
            property.enum.length === 1 &&
            typeof property.enum[0] === "string"
          ? property.enum[0]
          : undefined;
    if (tag === undefined) untyped = true;
    else
      tags.push({
        tag,
        description: trimDescription(object?.description),
        retryable: object?.["x-retryable"] === true,
      });
  }
  return { tags, untyped };
};

const jsonPointerToken = (key: string): string => key.replace(/~/g, "~0").replace(/\//g, "~1");

export { RENAME_METADATA_KEY };

/** `node` with every string `const` also given as an `enum` of one. */
const constsToEnums = (node: any): any => {
  if (Array.isArray(node)) return node.map(constsToEnums);
  if (node === null || typeof node !== "object") return node;
  const out = Object.fromEntries(
    Object.entries(node).map(([key, value]) => [key, constsToEnums(value)]),
  );
  return typeof out.const === "string" && out.enum === undefined
    ? { ...out, type: "string", enum: [out.const] }
    : out;
};

export const convertOpenApiToSmithy = (
  input: unknown,
  options: OpenApiConvertOptions,
): SmithyModel => {
  const { spec, stats } = unionizeDiscriminators(constsToEnums(input));
  for (const conflict of stats.conflicts) {
    console.warn(`   ⚠️  ${options.namespace}: discriminator keys disagree for ${conflict}`);
  }
  const named = convertOnce(spec, options);
  if (!options.deferNaming) return named;
  const upstream = convertOnce(spec, {
    ...options,
    operationNaming: "as-is",
    operationNames: undefined,
  });
  // Names never steer the conversion (only uniqueness suffixes and the
  // `By<Param>` rule read them), so both runs create the same shapes in the
  // same order: the i-th shape of one is the i-th of the other.
  const from = Object.keys(upstream.shapes);
  const to = Object.keys(named.shapes);
  if (from.length !== to.length) {
    throw new Error(
      `deferNaming (${options.namespace}): ${from.length} shapes with upstream names, ${to.length} with final names`,
    );
  }
  const rename: Record<string, string> = {};
  for (let i = 0; i < from.length; i++) if (from[i] !== to[i]) rename[from[i]!] = to[i]!;
  const check = structuredClone(upstream);
  renameShapes(check, new Map(Object.entries(rename)));
  if (JSON.stringify(check) !== JSON.stringify(named)) {
    const differs = to.find(
      (id) => JSON.stringify(check.shapes[id]) !== JSON.stringify(named.shapes[id]),
    );
    throw new Error(
      `deferNaming (${options.namespace}): the upstream-named model does not rename to the final one (first difference: ${differs ?? "metadata"})`,
    );
  }
  if (Object.keys(rename).length > 0) {
    upstream.metadata = { ...upstream.metadata, [RENAME_METADATA_KEY]: rename };
  }
  return upstream;
};

const convertOnce = (spec: unknown, options: OpenApiConvertOptions): SmithyModel => {
  const doc = spec as any;
  const version = detectVersion(doc);
  const ctx: Ctx = {
    spec: doc,
    version,
    ns: options.namespace,
    shapes: {},
    names: new Set(),
    refs: new Map(),
    dirSensitiveRefs: new Map(),
    sensitivePatterns: options.sensitivePatterns ?? SENSITIVE_FIELD_PATTERNS,
    notSecretNouns: new Set(options.notSecretNouns ?? []),
    binaryTypes: options.binaryTypes ?? false,
    unionInputs: options.unionInputs ?? false,
    refDepth: 0,
  };
  const statusToErrorClass = options.statusToErrorClass ?? DEFAULT_STATUS_TO_ERROR_CLASS;
  const defaultErrorStatuses = new Set(options.defaultErrorStatuses ?? DEFAULT_ERROR_STATUSES);
  const skipDeprecated = options.skipDeprecated ?? true;
  const successStatuses = options.successStatuses ?? DEFAULT_SUCCESS_STATUSES;
  const httpMethods = [
    ...HTTP_METHODS,
    ...OPTIONAL_HTTP_METHODS.filter((m) => options.extraHttpMethods?.includes(m)),
  ];

  // Error class names and the service name are reserved up front so schema
  // components can never steal them. A discriminated error's class name is
  // its wire value (or its PascalCase, with `errorClassNames: "pascal"`),
  // so it is reserved first and must come out as that name.
  const discriminator = options.errorDiscriminator;
  const pascalNames = options.errorClassNames === "pascal";
  // The status classes (`statusToErrorClass`): in `pascal` mode a value that
  // names one of them has no class of its own, so its branch counts as untyped.
  const statusClasses = new Set(Object.values(statusToErrorClass));
  const taggedOf = (response: unknown) => {
    const found = taggedErrorsOf(ctx, response, discriminator!);
    const tags = found.tags.filter((t) => !(pascalNames && statusClasses.has(pascal(t.tag))));
    return { tags, untyped: found.untyped || tags.length !== found.tags.length };
  };
  const tagIds = new Map<string, string>(); // discriminator value → shape id
  if (discriminator !== undefined) {
    for (const pathItem of Object.values<any>(doc.paths ?? {})) {
      if (!pathItem || typeof pathItem !== "object") continue;
      for (const method of httpMethods) {
        const op = pathItem[method];
        if (!op || typeof op !== "object") continue;
        if (skipDeprecated && op.deprecated === true) continue;
        for (const [status, response] of Object.entries(op.responses ?? {})) {
          if (!/^[45]\d\d$/.test(status) || defaultErrorStatuses.has(status)) continue;
          for (const { tag } of taggedOf(response).tags) {
            if (tagIds.has(tag)) continue;
            const name = uniqueName(ctx, tag);
            if (name !== (pascalNames ? pascal(tag) : tag)) {
              throw new Error(
                `Error ${discriminator} "${tag}" is not a free shape name (it would be "${name}")`,
              );
            }
            tagIds.set(tag, `${ctx.ns}#${name}`);
          }
        }
      }
    }
  }
  const errorIds = new Map<string, string>(); // class name → shape id
  for (const cls of new Set(Object.values(statusToErrorClass))) {
    errorIds.set(cls, `${ctx.ns}#${uniqueName(ctx, cls)}`);
  }
  const serviceName = uniqueName(ctx, options.serviceName);

  const usedErrors = new Map<string, number>(); // class name → first status
  const usedTags = new Map<
    string,
    { statuses: number[]; description: string | undefined; retryable: boolean }
  >();
  // A documented error-body schema → its shape (undefined: untyped), so a
  // schema repeated inline across operations becomes one shape.
  const errorBodyShapes = new Map<string, string | undefined>();
  const errorBodyShape = (status: string, schema: any): string | undefined => {
    const key = typeof schema.$ref === "string" ? schema.$ref : JSON.stringify(schema);
    if (!errorBodyShapes.has(key)) {
      const { target } = convertSchema(ctx, schema, `Error${status}Body`, 0, "out");
      errorBodyShapes.set(
        key,
        target === PRELUDE.Document || target === PRELUDE.Unit ? undefined : target,
      );
    }
    return errorBodyShapes.get(key);
  };
  const serviceOps: Array<{ target: string }> = [];
  const componentHeaders: Array<{
    readonly opId: string;
    readonly opName: string;
    readonly members: Record<string, any>;
  }> = [];
  const allowedResponseHeaders = new Set(
    (options.responseHeaders ?? []).map((name) => name.toLowerCase()),
  );

  // ---- Operation hosts (`servers` option) ----
  const trimUrl = (url: unknown): string =>
    typeof url === "string" ? url.replace(/\/+$/, "") : "";
  const documentServer = trimUrl(doc.servers?.[0]?.url);
  const serverNames = new Map(
    Object.entries(options.servers ?? {}).map(([url, name]) => [trimUrl(url), name] as const),
  );
  const unnamedServers = new Set<string>();
  /** The `servers` option's name for an operation's own server, if any. */
  const serverName = (servers: unknown): string | undefined => {
    if (options.servers === undefined || !Array.isArray(servers)) return undefined;
    if (servers.length === 0) return undefined;
    const url = trimUrl(servers[0]?.url);
    if (url === documentServer) return undefined;
    const name = serverNames.get(url);
    if (name === undefined) unnamedServers.add(url);
    return name ?? undefined;
  };

  for (const [rawPath, pathItem] of Object.entries(doc.paths ?? {})) {
    if (!pathItem || typeof pathItem !== "object") continue;
    for (const method of httpMethods) {
      const op = (pathItem as any)[method];
      if (!op || typeof op !== "object") continue;
      if (skipDeprecated && op.deprecated === true) continue;

      const rawOperationId =
        typeof op.operationId === "string" && op.operationId
          ? op.operationId
          : `${method}_${rawPath}`;
      const idCtx = { path: rawPath, method };
      const naming = options.operationNaming ?? "verbNoun";
      let named =
        options.operationNames !== undefined
          ? resolveOperationName(options.operationNames, rawOperationId, idCtx)
          : undefined;
      if (named === undefined && naming === "verbNoun") {
        // A mechanical id (`get-api-card`, or none at all) is named from
        // the route. A hand-chosen one that merely starts with the method
        // and reads the route in order (`get-feeds` on /feeds) keeps its
        // own nouns; only the HTTP-method verb is normalised.
        if (typeof op.operationId !== "string" || !op.operationId) {
          // No id: everything comes from the route, including whether a
          // GET on a collection route is `list` or `get`.
          named = pathToVerbNoun(idCtx, {
            returnsCollection: responseIsCollection(ctx, op.responses, successStatuses),
          });
        } else if (isMechanicalOperationId(op.operationId, idCtx)) {
          // Method-prefixed and reading the route (`get-feeds`,
          // `postV1AppsByAppIdPromote`, `deleteProjectJWKS`): keep the
          // author's tokens and casing; normalise `post`/`patch`, drop
          // parameter clauses (`ByAppId`, `ById`) and api/version roots.
          named = pathToVerbNoun(idCtx, {
            nouns: op.operationId,
            verbatim: isVerbatimRouteId(op.operationId, idCtx),
          });
        } else {
          named = toVerbNoun(rawOperationId);
        }
      }
      let resolved: string = named ?? rawOperationId;
      // Two routes can derive the same name (`/collections/{slug}` and
      // `/collections/{slug}-{id}`); suffix the trailing parameter rather
      // than a counter.
      if (
        naming === "verbNoun" &&
        ctx.names.has(pascal(resolved)) &&
        isMechanicalOperationId(
          typeof op.operationId === "string" ? op.operationId : undefined,
          idCtx,
        )
      ) {
        const lastParam = /\{([^}]+)\}[^/]*$/.exec(rawPath)?.[1];
        if (lastParam) resolved = `${resolved}By${pascal(lastParam)}`;
      }
      const opName = pascal(resolved);
      ctx.opNames = { final: opName, upstream: pascal(rawOperationId) };

      const params = collectParams(ctx, pathItem, op);

      // ---- URI + labels (sanitize placeholder names to member idents) ----
      let uri = rawPath.split(/[?#]/)[0]!;
      const rawLabels = Array.from(uri.matchAll(/\{([^}]+)\}/g)).map((m) => m[1]!);
      const members: Record<string, any> = {};
      const addMember = (name: string, member: any): boolean => {
        if (name in members) return false;
        members[name] = member;
        return true;
      };

      for (const raw of rawLabels) {
        const san = memberIdent(raw);
        if (san !== raw) uri = uri.split(`{${raw}}`).join(`{${san}}`);
        const p = params.find((x) => x.in === "path" && x.name === raw);
        const target = labelTarget(ctx, p?.schema, `${opName}Request${pascal(san)}`);
        const traits: Record<string, any> = {
          "smithy.api#httpLabel": {},
          "smithy.api#required": {},
          ...(p?.description ? { "smithy.api#documentation": p.description } : {}),
        };
        markIfSensitive(ctx, traits, {
          name: raw,
          def: p?.schema,
          target,
          parent: `${opName}Request`,
          where: "path",
          named: !labelNamesItsCollection(uri, san),
        });
        addMember(san, { target, traits });
      }

      // ---- Query params ----
      for (const p of params) {
        if (p.in !== "query") continue;
        if (options.apiVersion !== undefined && p.name === "api-version") {
          continue;
        }
        const san = memberIdent(p.name);
        const conv = convertSchema(ctx, p.schema, `${opName}Request${pascal(p.name)}`, 0, "in");
        const traits: Record<string, any> = {
          "smithy.api#httpQuery": p.name,
          ...(p.required ? { "smithy.api#required": {} } : {}),
          ...(p.description ? { "smithy.api#documentation": p.description } : {}),
        };
        const style = queryStyleTrait(ctx, p, conv.target);
        if (style !== undefined) traits[style] = {};
        markIfSensitive(ctx, traits, {
          name: p.name,
          def: p.schema,
          target: conv.target,
          parent: `${opName}Request`,
          where: "query",
        });
        addMember(san, { target: conv.target, traits });
      }

      // ---- Header params ----
      // `headerParams` opts in to every declared header; an idempotency key
      // is always kept, because core fills it once per call and reuses it on
      // every retry (`markIdempotencyKeyHeaders` marks it in finalizeConvert).
      for (const p of params) {
        if (p.in !== "header") continue;
        if (!options.headerParams && !isIdempotencyKeyHeader(p.name)) continue;
        const conv = convertSchema(ctx, p.schema, `${opName}Request${pascal(p.name)}`, 0, "in");
        const traits: Record<string, any> = {
          // The wire name rides on the trait, so the member is free to be
          // a normal identifier.
          "smithy.api#httpHeader": p.name,
          ...(p.json ? { [JSON_HEADER_TRAIT]: {} } : {}),
          ...(p.required ? { "smithy.api#required": {} } : {}),
          ...(p.description ? { "smithy.api#documentation": p.description } : {}),
        };
        markIfSensitive(ctx, traits, {
          name: p.name,
          def: p.schema,
          target: conv.target,
          parent: `${opName}Request`,
          where: "header",
        });
        addMember(headerMemberName(p.name), { target: conv.target, traits });
      }

      // ---- Request body (json > form-urlencoded > multipart) ----
      let contentType: "form-urlencoded" | "multipart" | undefined;
      let binaryBodyType: string | undefined;
      let bodySchema: any;
      let bodyRequired = false;
      if (version === "2.0") {
        const bodyParam = params.find((p) => p.in === "body");
        bodySchema = bodyParam?.schema;
        bodyRequired = bodyParam?.required === true;
      } else if (op.requestBody) {
        // A components/requestBodies entry can itself be a $ref to another
        // (1Password Events: AuditEventsRequest → CursorRequest).
        const rb = deref(ctx, op.requestBody);
        bodyRequired = rb?.required === true;
        const content = rb?.content ?? {};
        if (content["application/json"]) {
          bodySchema = content["application/json"].schema;
        } else if (content["application/x-www-form-urlencoded"]) {
          bodySchema = content["application/x-www-form-urlencoded"].schema;
          contentType = "form-urlencoded";
        } else if (content["multipart/form-data"]) {
          bodySchema = content["multipart/form-data"].schema;
          contentType = "multipart";
        } else if (ctx.binaryTypes) {
          for (const [type, media] of Object.entries<any>(content)) {
            if (deref(ctx, media?.schema)?.format !== "binary") continue;
            bodySchema = media.schema;
            binaryBodyType = type.includes("*") ? "application/octet-stream" : type;
            break;
          }
        }
      }
      if (bodySchema !== undefined) {
        const flat = flattenObject(ctx, bodySchema, 0, true, true);
        const unionInput = ctx.unionInputs && unionBase(ctx, bodySchema) !== undefined;
        if (!unionInput && Object.keys(flat.properties).length > 0) {
          const bodyMembers = buildMembers(
            ctx,
            flat.properties,
            flat.required,
            `${opName}Request`,
            0,
            "in",
          );
          for (const [mn, m] of Object.entries(bodyMembers)) {
            addMember(mn, m); // labels win, then query, then body
          }
        } else {
          // Non-flattenable body (bare array/scalar/map/union) → sole TYPED
          // `body` member sent as the entire request body
          // (`smithy.api#httpPayload`). A schema-less JSON body (empty or
          // bare-object schema → Document) gets NO body member at all — the
          // runtime's unknown-key passthrough is the escape hatch, and an
          // opaque `body: unknown` payload member would swallow the typed
          // surface.
          const conv = convertSchema(ctx, bodySchema, `${opName}RequestBody`, 0, "in");
          if (conv.target !== PRELUDE.Document) {
            const bodyDoc =
              binaryBodyType === undefined
                ? undefined
                : trimDescription(deref(ctx, bodySchema)?.description);
            addMember("body", {
              target: conv.target,
              traits: {
                "smithy.api#httpPayload": {},
                ...(bodyDoc ? { "smithy.api#documentation": bodyDoc } : {}),
                ...(bodyRequired ? { "smithy.api#required": {} } : {}),
                ...(conv.nullable ? { [NULLABLE_TRAIT]: {} } : {}),
              },
            });
          }
        }
      }

      // ---- Input shape ----
      const inputTarget =
        Object.keys(members).length > 0
          ? addShape(ctx, `${opName}Request`, {
              type: "structure",
              members,
              traits: { "smithy.api#input": {} },
            })
          : PRELUDE.Unit;

      // ---- Output shape ----
      // A HEAD response carries no content, and not merely by convention:
      // HTTP/1.1 framing terminates it at the end of the header section
      // "regardless of the header fields present in the message" (RFC 9112
      // §6.3), so a declared `Content-Length` describes what a GET *would*
      // return and no body can reach the client. Specs declare one anyway —
      // Vercel mirrors the GET's schema onto two of its HEAD probes and
      // gives the other two a bare `{"nullable": true}` — and honouring it
      // generates an output struct with required members that then fails to
      // decode against the empty body on every successful call.
      const stream =
        options.serverStreaming === true && method !== "head"
          ? streamItemSchema(ctx, op.responses, successStatuses)
          : undefined;
      const streamItem = stream?.schema;
      const { schema: respSchema } =
        method === "head" || streamItem !== undefined
          ? { schema: undefined }
          : successSchema(ctx, op.responses, successStatuses);
      let outputTarget: string = PRELUDE.Unit;
      if (streamItem !== undefined) {
        // A stream collects as `{ items }`: each message of the stream is
        // one element, and `.stream()` emits them as they arrive.
        const items = convertSchema(
          ctx,
          { type: "array", items: streamItem },
          `${opName}ResponseItems`,
          0,
          "out",
        ).target;
        outputTarget = addShape(ctx, `${opName}Response`, {
          type: "structure",
          members: {
            items: {
              target: items,
              traits: {
                "smithy.api#required": {},
                "smithy.api#documentation":
                  "Every message of the stream, in order, as the server wrote them.",
              },
            },
          },
          traits: { "smithy.api#output": {} },
        });
      } else if (respSchema !== undefined) {
        const flat = flattenObject(ctx, respSchema);
        const resolved = deref(ctx, respSchema);
        const isPlainRef =
          typeof respSchema.$ref === "string" &&
          !Array.isArray(resolved?.allOf) &&
          isNameable(ctx, resolved);
        const isUnion =
          unionBase(ctx, respSchema) !== undefined &&
          !onlyConstrains(ctx, resolved.oneOf ?? resolved.anyOf);
        if ((isPlainRef || !isUnion) && Object.keys(flat.properties).length > 0) {
          if (isPlainRef) {
            // Reuse the named component shape as the output directly.
            outputTarget = convertSchema(ctx, respSchema, opName, 0, "out").target;
          } else {
            outputTarget = addShape(ctx, `${opName}Response`, {
              type: "structure",
              members: buildMembers(
                ctx,
                flat.properties,
                flat.required,
                `${opName}Response`,
                0,
                "out",
              ),
              traits: { "smithy.api#output": {} },
            });
          }
        } else {
          // Non-flattenable response (bare array/scalar/map/union, or an
          // opaque object) → wrapper whose sole TYPED member IS the payload;
          // the SdkSpec's rootPipe collapses the wrapper.
          const conv = convertSchema(ctx, respSchema, `${opName}ResponseBody`, 0, "out");
          if (conv.target !== PRELUDE.Document || deref(ctx, respSchema)) {
            outputTarget = addShape(ctx, `${opName}Response`, {
              type: "structure",
              members: {
                body: {
                  target: conv.target,
                  traits: {
                    [RAW_RESPONSE_TRAIT]: {},
                    "smithy.api#required": {},
                    ...(conv.nullable ? { [NULLABLE_TRAIT]: {} } : {}),
                  },
                },
              },
              traits: { "smithy.api#output": {} },
            });
          }
        }
      }

      // ---- Stream the input asks for (opt-in) ----
      const conditional =
        options.streamWhen !== undefined && method !== "head"
          ? streamItemSchema(ctx, op.responses, successStatuses, true)
          : undefined;
      let streamWhen: Record<string, unknown> | undefined;
      if (conditional !== undefined) {
        const input = options.streamWhen!.find((entry) =>
          Object.keys(entry).every((name) => name in members),
        );
        if (input === undefined) {
          console.warn(
            `   ⚠️  ${method.toUpperCase()} ${rawPath}: documents a stream, but its input has no member of \`streamWhen\``,
          );
        } else {
          streamWhen = {
            input,
            items: convertSchema(ctx, conditional.schema, `${opName}StreamItem`, 0, "out").target,
            mediaType: conditional.mediaType,
            ...(conditional.envelope ? { envelope: true } : {}),
          };
        }
      }

      // ---- Response headers (opt-in) ----
      let pendingHeaders: Record<string, any> | undefined;
      if (allowedResponseHeaders.size > 0 && method !== "head") {
        const headers = successHeaders(ctx, op.responses, allowedResponseHeaders);
        const current = outputTarget === PRELUDE.Unit ? undefined : ctx.shapes[outputTarget];
        // A raw-root wrapper collapses to its payload, so it has nowhere to
        // carry headers. A binary body does not: core streams it into its
        // member and fills the headers around it.
        const rawRoot = Object.values<any>(current?.members ?? {}).some(
          (m) => m?.traits?.[RAW_RESPONSE_TRAIT] !== undefined && m.target !== "smithy.api#Blob",
        );
        if (
          headers.length > 0 &&
          (current === undefined || current.type === "structure") &&
          !rawRoot
        ) {
          const taken = new Set(Object.keys(current?.members ?? {}));
          const members: Record<string, any> = {};
          for (const header of headers) {
            let name = headerMemberName(header.name);
            if (taken.has(name)) name = `${name}Header`;
            if (taken.has(name)) continue;
            taken.add(name);
            members[name] = {
              target: convertSchema(
                ctx,
                header.schema,
                `${opName}Response${pascal(header.name)}`,
                0,
                "out",
              ).target,
              traits: {
                "smithy.api#httpHeader": header.name,
                ...(header.json ? { [JSON_HEADER_TRAIT]: {} } : {}),
                ...(header.description ? { "smithy.api#documentation": header.description } : {}),
              },
            };
          }
          if (current === undefined) {
            outputTarget = addShape(ctx, `${opName}Response`, {
              type: "structure",
              members,
              traits: { "smithy.api#output": {} },
            });
          } else if (current.traits?.["smithy.api#output"] !== undefined) {
            current.members = { ...current.members, ...members };
          } else {
            // A named component: whether it can take the headers itself
            // depends on what else uses it, known once every op is converted.
            pendingHeaders = members;
          }
        }
      }

      // ---- Errors ----
      const errors: Array<{ target: string }> = [];
      const errorBodies: Array<{ status: number; target: string }> = [];
      for (const status of Object.keys(op.responses ?? {})) {
        if (!/^[45]\d\d$/.test(status)) continue;
        const schema = errorBodySchema(ctx, op.responses[status]);
        const body = schema === undefined ? undefined : errorBodyShape(status, schema);
        if (body !== undefined) errorBodies.push({ status: Number(status), target: body });
        if (defaultErrorStatuses.has(status)) continue;
        if (discriminator !== undefined) {
          const tagged = taggedOf(op.responses[status]);
          for (const { tag, description, retryable } of tagged.tags) {
            const id = tagIds.get(tag)!;
            const used = usedTags.get(tag) ?? { statuses: [], description, retryable };
            if (!used.statuses.includes(Number(status))) used.statuses.push(Number(status));
            used.description ??= description;
            usedTags.set(tag, used);
            if (!errors.some((e) => e.target === id)) errors.push({ target: id });
          }
          if (!tagged.untyped) continue;
        }
        const cls = statusToErrorClass[status];
        if (!cls) continue;
        const id = errorIds.get(cls)!;
        if (!usedErrors.has(cls)) usedErrors.set(cls, Number(status));
        if (!errors.some((e) => e.target === id)) errors.push({ target: id });
      }

      // ---- Pagination ----
      const pagination = detectPagination(ctx, params, respSchema);

      // ---- Operation shape ----
      const httpTrait: Record<string, any> = {
        method: method.toUpperCase(),
        uri,
        code: 200,
      };
      if (contentType === "multipart") httpTrait.contentType = "multipart";
      if (binaryBodyType !== undefined) httpTrait.bodyMediaType = binaryBodyType;
      const server = serverName(op.servers ?? (pathItem as any).servers);
      if (server !== undefined) httpTrait.server = server;
      const traits: Record<string, any> = { "smithy.api#http": httpTrait };
      if (needsNoAuth(op.security ?? doc.security)) traits[AUTH_TRAIT] = [];
      const documentation = opDoc(op);
      if (documentation) traits["smithy.api#documentation"] = documentation;
      if (pagination) traits["smithy.api#paginated"] = pagination;
      if (stream !== undefined) {
        traits[SERVER_STREAMING_TRAIT] = stream.envelope
          ? { mediaType: stream.mediaType, envelope: true }
          : { mediaType: stream.mediaType };
      }
      if (streamWhen !== undefined) traits[STREAM_WHEN_TRAIT] = streamWhen;
      if (errorBodies.length > 0) traits[ERROR_BODIES_TRAIT] = errorBodies;
      if (contentType) traits[CONTENT_TYPE_TRAIT] = contentType;
      if (options.apiVersion !== undefined) {
        traits[API_VERSION_TRAIT] = options.apiVersion;
      }
      if (options.unstableOperation?.(op, { path: rawPath, method })) {
        traits[UNSTABLE_TRAIT] = {};
      }

      const opId = addShape(ctx, opName, {
        type: "operation",
        input: { target: inputTarget },
        output: { target: outputTarget },
        ...(errors.length ? { errors } : {}),
        traits,
      });
      serviceOps.push({ target: opId });
      if (pendingHeaders !== undefined) {
        componentHeaders.push({ opId, opName, members: pendingHeaders });
      }
    }
  }

  if (unnamedServers.size > 0) {
    throw new Error(
      `${options.namespace}: operations declare servers the \`servers\` option does not name: ${[...unnamedServers].join(", ")}. Name each one, or map it to null to keep its operations on ${documentServer || "the document's host"}.`,
    );
  }

  // ---- Response headers on named components ----
  // A component returned only by ops that declare headers takes them itself
  // (all optional) and keeps its name. A component that other shapes, or ops
  // without those headers, also use is copied into an op-specific output, so
  // the headers never leak into them.
  if (componentHeaders.length > 0) {
    const uses = targetCounts(ctx.shapes);
    const outputs = new Map<string, number>();
    for (const { opId } of componentHeaders) {
      const id: string = ctx.shapes[opId].output.target;
      outputs.set(id, (outputs.get(id) ?? 0) + 1);
    }
    for (const { opId, opName, members } of componentHeaders) {
      const opShape = ctx.shapes[opId];
      const componentId: string = opShape.output.target;
      const component = ctx.shapes[componentId];
      if (uses.get(componentId) === outputs.get(componentId)) {
        component.members = { ...component.members, ...members };
      } else {
        opShape.output.target = addShape(ctx, `${opName}Response`, {
          type: "structure",
          members: { ...component.members, ...members },
          traits: {
            ...(component.traits?.["smithy.api#documentation"]
              ? {
                  "smithy.api#documentation": component.traits["smithy.api#documentation"],
                }
              : {}),
            "smithy.api#output": {},
          },
        });
      }
    }
  }

  // ---- Schemas no operation reaches, which a patch names ----
  for (const name of options.extraSchemas ?? []) {
    const ref = `#/components/schemas/${jsonPointerToken(name)}`;
    if (resolvePointer(ctx.spec, ref) === undefined) {
      throw new Error(`${options.namespace}: extraSchemas names ${name}, which the spec lacks`);
    }
    if ([...ctx.refs.keys()].some((key) => key.endsWith(`:${ref}`))) {
      console.warn(
        `   ⚠️  ${options.namespace}: an operation already uses ${name}; drop it from the patch's \`schemas\``,
      );
      continue;
    }
    convertSchema(ctx, { $ref: ref }, pascal(name), 0, "out");
  }

  // ---- Error shapes (one per used class) ----
  for (const [cls, status] of usedErrors) {
    const id = errorIds.get(cls)!;
    const base = {
      type: "structure",
      members: {},
      traits: {
        "smithy.api#error": status < 500 ? "client" : "server",
        "smithy.api#httpError": status,
        [ERROR_MATCHERS_TRAIT]: [{ status }],
      },
    };
    const override = options.errorShapes?.[cls];
    ctx.shapes[id] = override
      ? {
          ...base,
          ...override,
          traits: { ...base.traits, ...override.traits },
        }
      : base;
  }

  // ---- Discriminated error shapes (one per used value) ----
  const tagPointer = discriminator === undefined ? "" : `/${jsonPointerToken(discriminator)}`;
  for (const [tag, { statuses, description, retryable }] of usedTags) {
    const status = statuses[0]!;
    ctx.shapes[tagIds.get(tag)!] = {
      type: "structure",
      members: { message: { target: PRELUDE.String } },
      traits: {
        "smithy.api#error": status < 500 ? "client" : "server",
        "smithy.api#httpError": status,
        ...(retryable ? { "smithy.api#retryable": {} } : {}),
        ...(description ? { "smithy.api#documentation": description } : {}),
        [ERROR_MATCHERS_TRAIT]: statuses.map((s) => ({
          status: s,
          body: { [tagPointer]: tag },
        })),
      },
    };
  }

  // ---- Service shape ----
  ctx.shapes[`${ctx.ns}#${serviceName}`] = {
    type: "service",
    version:
      options.serviceVersion ?? (typeof doc.info?.version === "string" ? doc.info.version : "1.0"),
    operations: serviceOps,
    traits: {
      "smithy.api#title":
        typeof doc.info?.title === "string" ? doc.info.title : options.serviceName,
      ...(typeof doc.info?.description === "string"
        ? {
            "smithy.api#documentation": trimDescription(doc.info.description),
          }
        : {}),
    },
  };

  return {
    smithy: "2.0",
    metadata: {
      suppressions: [
        { id: "HttpUriConflict", namespace: "*" },
        { id: "HttpMethodSemantics", namespace: "*" },
        { id: "UnreferencedShape", namespace: "*" },
      ],
    },
    shapes: ctx.shapes,
  };
};
