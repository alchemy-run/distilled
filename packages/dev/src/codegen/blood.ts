/**
 * The smithy→Blood service generator (dev-time only).
 *
 * Compiles the same patched Smithy model `generator.ts` compiles into an
 * Effect SDK, into a Blood one (https://blood-lang.org). An operation is a
 * function whose `needs` row is what its Effect twin requires and whose
 * `fails` row is that twin's error union. Provider quirks arrive as model
 * traits, read by their local name (`com.x#nullable`, `com.y#nullable`), so
 * one emitter serves every provider.
 *
 * An operation this target can't express is left out and reported with its
 * reason ({@link Omission}). It is never emitted to fail at call time.
 */

import type { ProtoDescriptors } from "@distilled.cloud/core/protobuf";
import type { ErrorMatcher } from "@distilled.cloud/core/trait";
import { type CompiledRules, compileRules, ruleParamName } from "./blood-rules.ts";
import { errorCategories } from "./generator.ts";
import { reachableFrom, shapeDeps, type ShapeMap } from "./graph.ts";
import { memberBases, smithyWireName } from "./members.ts";
import { local, oneLine, q as json, upperFirst } from "./naming.ts";
import { collectOperations, ensureNamedIo, modelNamespace, type OpEntry } from "./operations.ts";

/** An error matcher, or the code an AWS or Tencent error is known by. */
export type BloodMatcher = ErrorMatcher & {
  readonly codeName?: string;
  /** The exact code, as text. */
  readonly codeIs?: string;
  /** The code of one of the body's `error.details`. */
  readonly detail?: string;
  /** Its place among matchers of the same rank, the lowest first. */
  readonly order?: number;
  /** A header that must not be there. */
  readonly lacks?: string;
  /** It has no code at all, and only its status tells it. */
  readonly codeless?: boolean;
  /** Its place among the matchers, over the number of its constraints. */
  readonly rank?: number;
};

/** An error any operation can return, read from the SDK's TypeScript class. */
export interface BloodServiceError {
  readonly name: string;
  readonly matchers: readonly BloodMatcher[];
  /** Core's category names (`ThrottlingError`), and whether the retry policy retries it. */
  readonly categories: readonly string[];
  readonly transient: boolean;
  readonly throttling: boolean;
  /** Its message, around the answer's own: `The engine did not answer (${message})`. */
  readonly says?: string;
  /** Its number, when core knows it by one. */
  readonly id?: number;
  /** The status AWS documents for it. */
  readonly status?: number;
  /** What its class declares besides a message and a code, as the wire names and Blood types it. */
  readonly fields?: ReadonlyArray<{ readonly wire: string; readonly type: string }>;
}

export interface BloodTarget {
  /** The package's namespace, which holds `ApiError` and `endpoint`: `neon`. */
  readonly root: string;
  /** The service's namespace: `neon`, or `cloudflare.r2`. */
  readonly namespace: string;
  /** `rpc.system.name`, when the model does not say. */
  readonly system: string;
  readonly serviceErrors: readonly BloodServiceError[];
  /**
   * The next cursor after a page is the last item's `id` while the
   * `hasNextPage` member is true (Resend, Stripe).
   */
  readonly lastItemCursor?: boolean;
  /** The function that walks an operation's pages, when it is not core's own. */
  readonly strategyOf?: (name: string) => string | undefined;
  /** Whether the service is called without the package's credentials. */
  readonly anonymous?: boolean;
  /** Whether an operation's own errors come before the service's, however exact those are. */
  readonly ownFirst?: boolean;
  /** How the package's streams are framed, as its `traits.ts` says. */
  readonly sse?: BloodSse | undefined;
  readonly wire?: BloodWire | undefined;
  /** Whether a POST without a body sends `{}`. */
  readonly emptyJsonBody?: (operation: string) => boolean;
  /** What stands for a path label that a call leaves out, by member. */
  readonly labelDefaults?: Readonly<Record<string, string>>;
  /** By header: what gives one that a call leaves out, from the body's member of that name. */
  readonly headerDefaults?: Readonly<
    Record<string, { readonly fn: string; readonly from: string }>
  >;
  /** The query member an operation has when it is sent with the client's token. */
  readonly tokenMember?: string;
  /** Whether a sign-in trades for a token, which a public operation must not wait for. */
  readonly signsIn?: boolean;
  /** The protobuf schema of an API that speaks only gRPC. */
  readonly grpc?: BloodGrpc;
  /** The file of the service's own `endpoint()`, when it has a host or headers of its own. */
  readonly endpoint?: string | undefined;
  /** The hand-written endpoint of an operation that does not go to the package's. */
  readonly endpointOf?: (name: string, uri: string, server?: string) => BloodEndpoint | undefined;
  /** Types to emit though no operation has them. */
  readonly roots?: readonly string[];
  /** Whether an operation reads the envelope that the others are read from inside of. */
  readonly wholeBody?: (operation: string) => boolean;
  /** The package's own way to send a call, when it does more than core's `execute`: `acme.send`. */
  readonly send?: string | undefined;
  /** What the package's own `endpoint()` can fail with. */
  readonly endpointFails?: readonly string[];
  /** Why an operation can't be called with the service's client, though the others can. */
  readonly blockedOperation?: (name: string) => string | undefined;
  /** The constants of the package that say how a failure is worded, by name. */
  readonly words?: ReadonlySet<string>;
  /** Why no operation of the service can be called with the package's client. */
  readonly blocked?: string | undefined;
  /** Runs a set of AWS's endpoint rules for a region: undefined where they refuse it. */
  readonly awsRegions?: (ruleSet: any) => BloodRegions;
  /** Also make up a call of each operation, for `scripts/compare-blood.ts`. */
  readonly samples?: { readonly memberName: (name: string) => string; readonly least?: boolean };
}

/** Where a set of AWS's endpoint rules says each region is. */
export interface BloodRegions {
  (region: string): { readonly url: string; readonly properties?: any } | undefined;
  readonly regions: readonly string[];
}

/** How a provider spells values, where it differs from the other REST APIs. */
export interface BloodWire {
  /** Lists in a query, and nested values in a form: joined with commas, or JSON. */
  readonly flat?: boolean;
  /** Lists and objects in a query are JSON. */
  readonly jsonQuery?: boolean;
  /** Lists in a query are indexed: `expand[0]=a`. */
  readonly brackets?: boolean;
  /** A boolean member is `1` or `0`. */
  readonly digits?: boolean;
}

/** The options of core's `sse` framing. */
export interface BloodSse {
  readonly done?: string;
  readonly last?: readonly string[];
  readonly ignore?: readonly string[];
  readonly error?: readonly string[];
  readonly envelope?: boolean;
}

/** A function that says where some of a package's operations are sent, as its signature reads. */
export interface BloodEndpoint {
  readonly fn: string;
  /** Members of the call that pick the place, and are not sent. `place` is the operation's host. */
  readonly params: readonly string[];
  readonly needs: readonly string[];
  readonly fails: readonly string[];
}

/** A gRPC API: its messages by number, and its methods by path. */
export interface BloodGrpc {
  readonly schema: string;
  readonly messages: ReadonlyMap<string, number>;
  readonly methods: ProtoDescriptors["methods"];
}

const PROTO_KINDS: Record<string, string> = {
  "google.protobuf.Timestamp": "Timestamp",
  "google.protobuf.Empty": "Empty",
  "google.protobuf.Struct": "Struct",
  "google.protobuf.Value": "Value",
  "google.protobuf.StringValue": "StringValue",
  "google.protobuf.Any": "Any",
};

/** The Blood tables of a package's protobuf descriptors: `distilled.grpc.Schema`. */
export const generateGrpc = (root: string, d: ProtoDescriptors): BloodGrpc => {
  // The empty message is the first, for a method that takes or returns `Empty`.
  const names = ["google.protobuf.Empty", ...Object.keys(d.messages)];
  const messages = new Map(names.map((name, i) => [name, i]));
  const enums = Object.keys(d.enums);
  const enumAt = new Map(enums.map((name, i) => [name, i]));
  const kindOf = (kind: string, ref: unknown): [string, number] => {
    if (kind === "enum") return ["Enum", enumAt.get(String(ref))!];
    if (kind === "message") {
      const known = PROTO_KINDS[String(ref)];
      if (known) return [known, 0];
      if (!messages.has(String(ref))) throw new Error(`no descriptor for ${String(ref)}`);
      return ["Message", messages.get(String(ref))!];
    }
    if (!/^(double|float|u?int(32|64)|bool|string|bytes)$/.test(kind))
      throw new Error(`the protobuf kind ${kind}`);
    return [upperFirst(kind), 0];
  };
  const fields: string[] = [];
  const spans: string[] = [];
  for (const name of names) {
    const start = fields.length;
    for (const [number, json, kind, ref, repeated, presence] of d.messages[name] ?? []) {
      const map = kind === "map" ? (ref as readonly [string, string, string?]) : undefined;
      if (map && map[0] !== "string") throw new Error(`a map with ${map[0]} keys`);
      const [is, of] = map ? ["Map", kindOf(map[1], map[2])[1]] : kindOf(kind, ref);
      const value = map ? kindOf(map[1], map[2])[0] : "String";
      // A message always knows whether it was sent.
      const known = presence ?? (kind === "message" ? 1 : 0);
      fields.push(
        `    (${number}, ${str(json)}, .${is}, ${of}, ${repeated === 1}, ${known}, .${value}),`,
      );
    }
    spans.push(`(${start}, ${fields.length})`);
  }
  const values: string[] = [];
  const valueSpans: string[] = [];
  for (const name of enums) {
    const start = values.length;
    for (const [value, number] of Object.entries(d.enums[name]))
      values.push(`    (${str(value)}, ${number}),`);
    valueSpans.push(`(${start}, ${values.length})`);
  }
  const wrap = (items: string[]): string[] => {
    const out: string[] = [];
    for (let i = 0; i < items.length; i += 8) out.push(`    ${items.slice(i, i + 8).join(", ")},`);
    return out;
  };
  return {
    messages,
    methods: d.methods,
    schema: file(root, [
      "priv const FIELDS: Vec<(u32, str, distilled.grpc.Kind, u32, bool, u32, distilled.grpc.Kind)> = [",
      ...fields,
      "]",
      "priv const MESSAGES: Vec<(u64, u64)> = [",
      ...wrap(spans),
      "]",
      "priv const VALUES: Vec<(str, i32)> = [",
      ...values,
      "]",
      "priv const ENUMS: Vec<(u64, u64)> = [",
      ...wrap(valueSpans),
      "]",
      "",
      "/// The API's protobuf schema.",
      "pub struct Schema {}",
      "",
      "impl distilled.grpc.Schema for Schema {",
      "    fn fields(message: u32) -> (u64, u64) { MESSAGES[message.to_u64()] }",
      "    fn field(at: u64) -> distilled.grpc.Field {",
      "        let f = FIELDS[at]",
      "        distilled.grpc.Field { number: proto.FieldNumber(f.0), name: f.1.clone(), kind: f.2, of: f.3, repeated: f.4, presence: f.5, value: f.6 }",
      "    }",
      "    fn values(of: u32) -> (u64, u64) { ENUMS[of.to_u64()] }",
      "    fn value(at: u64) -> (str, i32) { (VALUES[at].0.clone(), VALUES[at].1) }",
      "}",
    ]),
  };
};

/** One call, as both SDKs take it. */
export interface BloodSample {
  readonly operation: string;
  /** The Blood expression that makes the call. */
  readonly call: string;
  /** The Effect operation's input. A {@link SampleSecret} stands for a `Redacted`. */
  readonly input: Record<string, unknown>;
  /** The function that walks its pages, when it has one. */
  readonly pages?: string;
  /** A body it could answer with, when its answer is JSON. */
  readonly output?: unknown;
  /** The operation's own typed errors, by their full names. */
  readonly errors: readonly string[];
  /** Whether it can fail with more than its errors, the API's and the client's. */
  readonly fails: boolean;
  /** Whether what arrives goes to a function: a stream, or a download. */
  readonly streams: boolean;
  /** What the call exercises: operations that share it are encoded alike. */
  readonly signature: string;
}
export class SampleSecret {
  readonly value: string;
  constructor(value: string) {
    this.value = value;
  }
}

/** How a GraphQL root field is asked for: the `distilled#graphql` operation trait. */
export interface BloodGraphQL {
  /** `query issues($first: Int)`: the document up to its first brace. */
  readonly head: string;
  /** `issues(first: $first)`. */
  readonly root: string;
  readonly name: string;
  readonly field: string;
  readonly mutation: boolean;
  /** The Blood type of the field; the caller's `T` when `generic`. */
  readonly result: string;
  readonly generic: boolean;
  readonly pages: boolean;
  /** The fields a selection of it can reach that hold a secret. */
  readonly secrets: readonly string[];
}

/** What the target could not express, and why. */
export interface Omission {
  readonly operation: string;
  /** `operation`, or the part of it left out: `pages`, `matcher`. */
  readonly part: "operation" | "pages" | "matcher";
  readonly reason: string;
}

export interface BloodService {
  readonly types: string;
  readonly errors: string;
  readonly operations: string;
  /** The service's own `endpoint()`, when it does not share the package's. */
  readonly endpoint: string | undefined;
  readonly emitted: number;
  readonly samples: readonly BloodSample[];
  readonly omitted: readonly Omission[];
}

class Unsupported extends Error {}
const refuse = (why: string): never => {
  throw new Unsupported(why);
};

// ---- Traits, by local name --------------------------------------------------

type Traits = Record<string, any>;
const traitOf = (traits: Traits | undefined, name: string): any => {
  for (const key in traits) if (key.slice(key.indexOf("#") + 1) === name) return traits[key];
  return undefined;
};
const has = (traits: Traits | undefined, ...names: string[]): boolean =>
  names.some((n) => traitOf(traits, n) !== undefined);

/** Member traits that change nothing this target emits. */
const INERT = new Set(
  (
    "documentation jsonName attributes enumValue required deprecated examples title tags since pattern " +
    "length range uniqueItems clientOptional addedDefault internal private mediaType externalDocumentation " +
    "default keyDictionary recommended references openEnum input output unionCases sparse notProperty " +
    "unstable cfnMutability identifierName rawName format resourceIdentifier contextParam nestedProperties " +
    "cfnExcludeProperty conditionKeyValue property data suppress redactedOutput cfnReadOnly mergePatch " +
    "cfnName cfnAdditionalIdentifier sdkValue notResourceIdentifier xmlNamespace console iamActionValue"
  ).split(" "),
);
const HANDLED = new Set(
  (
    "eventPayload eventHeader xmlAttribute nullable sensitive httpLabel httpQuery httpHeader httpPayload idempotencyToken commaDelimited " +
    "deepObject deepQuery queryParams jsonHeader rawResponse envelopePayload binaryResponseBody " +
    "formDataFile spread stringEncoded labelEncoding timestampFormat xmlName xmlFlattened ec2QueryName " +
    "hostLabel httpResponseCode httpPrefixHeaders httpQueryParams xmlText xmlItemName family media mediaContentType"
  ).split(" "),
);

/** What an operation's HTTP binding may say. Anything else is refused: ignoring it would send a wrong request. */
const HTTP_KEYS = new Set(
  (
    "method uri code contentType bodyMediaType accept server apiVersion nextLink baseUrl " +
    "host hostRaw hostDefaults apiVersionHeader query headers emptyBody storage xmlRoot " +
    "jsonContentType authScheme audience audienceByHost tokenExchange rawDownload media"
  ).split(" "),
);

/** Operation traits that are handled, or change nothing on the wire. */
const OPERATION_TRAITS = new Set(
  (
    "operation documentation http bodies paginated action apiVersion readonly unstable idempotent examples " +
    "host unsignedPayload s3UnwrappedXmlOutput policy contentType endpoint access upstreamName tags smokeTests deprecated auth waitable suppress " +
    "optionalAuth serverStreaming jurisdiction httpChecksumRequired externalDocumentation private streamWhen " +
    "requestCompression verbatimPayload baseUrl iamAction conditionKeys staticContextParams " +
    "actionPermissionDescription controlPlane dataPlane clientDiscoveredEndpoint requiredActions httpChecksum " +
    "clientEndpointDiscovery presignable operationContextParams supportsStreaming graphql restliMethod mediaUpload execFrames"
  ).split(" "),
);

// ---- Names ------------------------------------------------------------------

// Spelled in `compiler/syntax/parse/token/kinds.blood`, Blood 0.0.19.
const KEYWORDS = new Set(
  (
    "namespace priv fn struct enum const test requires ensures view mut move let if else match loop " +
    "for recur continue while return break region true false assert fail try provide scope fork " +
    "all race quote race_ok with_timeout dyn buf simd is as in where from needs fails catch extern " +
    "service layer bundle default trait impl type linear defer copy errdefer shareable pub prop"
  ).split(" "),
);

/** Type names generated code writes bare, or that the package's own files declare. */
const TAKEN = new Set(
  (
    "Vec Option Map Set Result Box Ordering Shared Mutex Atomic NotFound Eq Ord Hash Show Copy Clone " +
    "Substring Storable Default Discard Portable Shareable Self ApiError Config Credentials String Iterator Rc"
  ).split(" "),
);

export const snake = (s: string): string =>
  s
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/_+/g, "_")
    .toLowerCase();

/** `name` as an identifier for a value: `r#` for a keyword, a letter first. */
export const ident = (name: string): string => {
  let out = snake(name);
  if (out.length > 1) out = out.replace(/^_/, "");
  if (out === "" || out === "_") out = "value";
  if (/^\d/.test(out)) out = `n${out}`;
  if (out === "self") return "self_";
  return KEYWORDS.has(out) ? `r#${out}` : out;
};

/** The namespace segment of a package or a service. */
export const segment = (name: string): string => {
  const out = ident(name).replace(/^r#/, "");
  return KEYWORDS.has(out) || out === "std" || out === "test" ? `${out}_api` : out;
};

const pascal = (s: string): string => {
  const out = s
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => upperFirst(w.length > 1 && w === w.toUpperCase() ? w.toLowerCase() : w))
    .join("");
  if (out === "") return "Empty";
  return /^[A-Za-z]/.test(out) ? out : `V${out}`;
};

/** Hands out names, numbering a repeat. */
class Names {
  private readonly used = new Set<string>();
  constructor(taken: Iterable<string> = []) {
    for (const t of taken) this.used.add(t);
  }
  take(name: string): string {
    let out = name;
    for (let n = 2; this.used.has(out); n++) out = `${name}${/\d$/.test(name) ? "_" : ""}${n}`;
    this.used.add(out);
    return out;
  }
}

/** A Blood string literal: `$` interpolates, so it is doubled. */
export const str = (s: string): string =>
  json(s)
    // Whole escapes, so that a regular expression's `\\\\b` is not read as `\\b`.
    .replace(/\\(?:u00([01][0-9a-f])|(.))/g, (escape, hex?: string, char?: string) =>
      hex ? `\\x${hex}` : char === "b" ? "\\x08" : char === "f" ? "\\x0c" : escape,
    )
    .replaceAll("$", "$$$$");

const doc = (text: string | undefined, indent = ""): string[] => {
  const line = oneLine(text)?.replaceAll("[[", "[ [");
  if (!line) return [];
  const width = 96 - indent.length;
  const out: string[] = [];
  let current = "";
  for (const word of line.split(" ")) {
    if (current && current.length + word.length + 1 > width) {
      out.push(current);
      current = word;
    } else current = current ? `${current} ${word}` : word;
  }
  out.push(current);
  return out.map((l) => `${indent}/// ${l}`);
};

/** The cases of a name the JSON derive can write for every member of a type. */
const CASES = ["camelCase", "PascalCase", "kebab-case"] as const;
const inCase = (form: string, name: string): string => {
  const words = name.split("_").filter(Boolean);
  if (form === "kebab-case") return words.join("-");
  return words.map((w, i) => (i === 0 && form === "camelCase" ? w : upperFirst(w))).join("");
};
/** The case that spells the most of a type's names, when stating it is shorter than each name. */
const sharedCase = (fields: ReadonlyArray<{ name: string; wire: string }>): string | undefined => {
  const cost = (form?: string): number =>
    fields.reduce(
      (n, f) => n + ((form ? inCase(form, f.name) : f.name) === f.wire ? 0 : 30 + f.wire.length),
      form ? 40 : 0,
    );
  const best = CASES.map((form) => ({ form, cost: cost(form) })).sort((a, b) => a.cost - b.cost)[0];
  return best.cost < cost() ? best.form : undefined;
};

const jsonImpl = (name: string, to: string[], from: string[]): string[] => [
  `impl std.Json for ${name} {`,
  "    fn to_json(x: Self, mut out: [u8], mut at: u64) {",
  ...to.map((l) => `        ${l}`),
  "    }",
  "    fn from_json_at(bytes: [u8], mut at: u64, depth: u64) -> Self fails { std.json.Bad } {",
  ...from.map((l) => `        ${l}`),
  "    }",
  "    fn from_json(bytes: [u8], mut at: u64) -> Self fails { std.json.Bad } {",
  `        std.Json.from_json_at<${name}>(bytes, mut at, 0)?`,
  "    }",
  `    fn absent() -> Self fails { std.json.Bad } { fail distilled.missing(${str(name)}) }`,
  "}",
  "",
];

// ---- Errors -----------------------------------------------------------------

const categoryOf = (name: string): string => name.replace(/Error$/, "");
const isOneOf = (categories: readonly string[]): string =>
  categories.length === 0
    ? "false"
    : `category is ${categories.map((c) => `.${categoryOf(c)}`).join(" | ")}`;
const categorized = (type: string, body: string): string[] => [
  `impl distilled.Categorized for ${type} {`,
  `    fn has(x: Self, category: distilled.Category) -> bool { ${body} }`,
  "}",
  "",
];

const specificity = (m: BloodMatcher): number =>
  m.rank ?? // A code names one error: nothing is more specific.
  (m.codeName !== undefined ? 5 : 0) +
    (m.code !== undefined ? 1 : 0) +
    (m.status !== undefined ? 1 : 0) +
    (m.message !== undefined ? 1 : 0) +
    Object.keys(m.body ?? {}).length +
    Object.keys(m.headers ?? {}).length;

/** What a matcher asks, each a `distilled.Test`. */
const testsOf = (m: BloodMatcher): string[] => {
  const text = (
    want: Exclude<ErrorMatcher["message"], undefined>,
    is: (s: string) => string,
    contains: (s: string) => string,
    matches: (s: string) => string,
  ): string[] =>
    typeof want === "string"
      ? [is(str(want))]
      : [
          ...(want.includes !== undefined ? [contains(str(want.includes))] : []),
          ...(want.matches !== undefined ? [matches(str(want.matches))] : []),
        ];
  const parts: string[] = [];
  if (m.codeName !== undefined) parts.push(`.CodeName(${str(m.codeName)})`);
  if (m.codeIs !== undefined) parts.push(`.CodeText(${str(m.codeIs)})`);
  if (m.detail !== undefined) parts.push(`.Detail(${str(m.detail)})`);
  if (m.codeless) parts.push(".NoCode");
  if (m.lacks !== undefined) parts.push(`.Lacks(${str(m.lacks)})`);
  if (m.code !== undefined) parts.push(`.CodeIs(${m.code})`);
  if (m.status !== undefined) parts.push(`.Status(${m.status})`);
  for (const [pointer, want] of Object.entries(m.body ?? {})) {
    const at = str(pointer);
    if (typeof want === "string" || (want !== null && typeof want === "object")) {
      parts.push(
        ...text(
          want,
          (s) => `.BodyIs { at: ${at}, is: ${s} }`,
          (s) => `.BodyHas { at: ${at}, part: ${s} }`,
          (s) => `.BodyMatches { at: ${at}, pattern: ${s} }`,
        ),
      );
    } else parts.push(`.ScalarIs { at: ${at}, is: ${str(String(want))} }`);
  }
  for (const [name, want] of Object.entries(m.headers ?? {})) {
    const at = str(name);
    parts.push(
      ...text(
        want,
        (s) => `.HeaderIs { name: ${at}, is: ${s} }`,
        (s) => `.HeaderHas { name: ${at}, part: ${s} }`,
        (s) => `.HeaderMatches { name: ${at}, pattern: ${s} }`,
      ),
    );
  }
  if (m.message !== undefined) {
    parts.push(
      ...text(
        m.message,
        (s) => `.MessageIs(${s})`,
        (s) => `.MessageHas(${s})`,
        (s) => `.MessageMatches(${s})`,
      ),
    );
  }
  if (parts.length === 0) refuse("a matcher with no constraint");
  return parts;
};

interface Rule {
  readonly tests: readonly string[];
  readonly tier: number;
  readonly order: number;
  readonly id: number;
  readonly name: string;
  readonly transient: boolean;
  readonly throttling: boolean;
}
const rulesOf = (
  e: Pick<BloodServiceError, "name" | "matchers" | "transient" | "throttling">,
  id: number,
): Rule[] =>
  e.matchers.map((m) => ({
    tests: testsOf(m),
    tier: specificity(m),
    order: m.order ?? 0,
    id,
    name: e.name,
    transient: e.transient === true,
    throttling: e.throttling === true,
  }));

/** Rules by rank, as a list of `distilled.Rule`. */
const emitRules = (rules: readonly Rule[]): string[] => {
  const sorted = rules.toSorted((a, b) => b.tier - a.tier || a.order - b.order);
  const codes = new Set<string>();
  return sorted.flatMap((r) => {
    if (!Number.isInteger(r.tier)) throw new Error(`Error: a rule of rank ${r.tier}`);
    // `X` is what `XException` already takes.
    const code = r.tests.length === 1 ? /^\.CodeName\("(.*)"\)$/.exec(r.tests[0])?.[1] : undefined;
    if (code !== undefined) {
      if ([`${code}Exception`, `${code}Error`].some((c) => codes.has(`${r.id} ${c}`))) return [];
      codes.add(`${r.id} ${code}`);
    }
    return [
      `    .{ id: ${r.id}, name: ${str(r.name)}, rank: ${r.tier}, when: [${r.tests.join(", ")}]${r.transient ? ", transient: true" : ""}${r.throttling ? ", throttling: true" : ""} }`,
    ];
  });
};

// Ids: 0 is Unknown, the service's errors count from 1, an operation's own from 1000.
const file = (namespace: string, lines: readonly string[]): string =>
  `${[
    "// AUTO-GENERATED by pnpm generate:blood. Do not edit.",
    `namespace ${namespace}`,
    "",
    ...lines,
  ]
    .join("\n")
    .trimEnd()}\n`;

/** The package's `ApiError`, and which of its errors a failure is. */
export const generateApiErrors = (
  root: string,
  serviceErrors: readonly BloodServiceError[],
  /** What only looks like one of them. */
  unknown: readonly BloodMatcher[] = [],
  /** What telemetry calls an error that is none of them: the TypeScript class's name. */
  unknownName = "Unknown",
): string => {
  const none = {
    name: "Unknown",
    matchers: unknown,
    categories: [],
    transient: false,
    throttling: false,
  };
  const rules = [...rulesOf(none, 0), ...serviceErrors.flatMap((e, i) => rulesOf(e, i + 1))];
  const internal = serviceErrors.findIndex((e) => e.name === "InternalServerError") + 1;
  // AWS's own name for a front end that answers for a service: a 5xx without a code.
  const codeless =
    root === "aws" ? serviceErrors.findIndex((e) => e.name === "InternalError") + 1 : 0;
  const names = [...serviceErrors.map((e) => e.name), "Unknown"];
  const fieldsOf = (i: number): Array<{ name: string; type: string; wire: string }> =>
    (serviceErrors[i]?.fields ?? []).map((f) => ({ ...f, name: ident(f.wire) }));
  const arms = [
    ...serviceErrors.map((e) => `        .${e.name} { .. } => ${isOneOf(e.categories)}`),
    `        .Unknown { response, .. } => category == .Server && response.status >= 500`,
  ];
  return file(root, [
    "/// Errors any operation can return.",
    "pub enum ApiError {",
    ...names.map(
      (name, i) =>
        `    ${name} { message: str, code: Option<str>, ${fieldsOf(i)
          .map((f) => `${f.name}: Option<${f.type}>, `)
          .join("")}response: distilled.Response }`,
    ),
    "}",
    "",
    "/// What the server said, or the status it answered with.",
    "pub fn ApiError.message(e: ApiError) -> str { match e {",
    ...names.map((name) => `    .${name} { message, .. } => message.clone()`),
    "} }",
    "",
    "/// The answer as it came.",
    "pub fn ApiError.response(e: ApiError) -> distilled.Response { match e {",
    ...names.map((name) => `    .${name} { response, .. } => response.clone()`),
    "} }",
    "",
    "impl distilled.Categorized for ApiError {",
    "    fn has(x: Self, category: distilled.Category) -> bool { match x {",
    ...arms,
    "    } }",
    "}",
    "",
    "/// The errors any operation can return, by rank.",
    "pub const API_RULES: Vec<distilled.Rule> = [",
    ...emitRules(rules),
    ...(codeless > 0
      ? [
          `    .{ id: ${codeless}, name: "InternalError", when: [.StatusFrom(500), .NoCode], transient: true }`,
        ]
      : [
          // Any other 5xx is the server's, and worth another try. 501 and 505 say it never can be.
          `    .{ id: 0, name: ${str(unknownName)}, when: [.Status(501)] }`,
          `    .{ id: 0, name: ${str(unknownName)}, when: [.Status(505)] }`,
          internal > 0
            ? `    .{ id: ${internal}, name: "InternalServerError", when: [.StatusFrom(500)], transient: ${serviceErrors[internal - 1].transient === true} }`
            : '    .{ id: 0, name: "InternalServerError", when: [.StatusFrom(500)], transient: true }',
        ]),
    `    .{ id: 0, name: ${str(unknownName)} }`,
    "]",
    "",
    "/// The error numbered `id` in [[API_RULES]].",
    "pub fn api_error(id: u64, f: distilled.Failure) -> ApiError {",
    "    let message = f.message.clone()",
    "    let code = f.code.clone()",
    "    let response = f.response.clone()",
    "    match id {",
    ...serviceErrors.map(
      (e, i) =>
        `        ${e.id ?? i + 1} => .${e.name} { message${e.says ? `: "${e.says}"` : ""}, code, ${fieldsOf(
          i,
        )
          .map((x) => `${x.name}: f.field<${x.type}>(${str(x.wire)}), `)
          .join("")}response }`,
    ),
    "        _ => .Unknown { message, code, response }",
    "    }",
    "}",
  ]);
};

// ---- Services ---------------------------------------------------------------

type Binding =
  | "label"
  | "query"
  | "header"
  | "payload"
  | "file"
  | "body"
  | "host"
  | "code"
  | "prefix"
  | "params"
  | "media"
  | "mediaType";

interface Field {
  /** Smithy member name. */
  readonly member: string;
  readonly name: string;
  readonly wire: string;
  readonly target: string;
  readonly traits: Traits;
  readonly required: boolean;
  /** The type inside `Option` or `FieldPatch`. */
  readonly inner: string;
  readonly kind: "plain" | "option" | "patch";
  readonly binding: Binding;
  readonly doc: string | undefined;
}

/** How a body that is text is read, by the type it is read as. */
const TEXT_BODIES: Readonly<Record<string, string>> = {
  str: "text",
  "Option<str>": "optional_text",
  "distilled.Secret": "secret_text",
};

const typeOf = (f: Field): string =>
  f.kind === "plain"
    ? f.inner
    : f.kind === "option"
      ? `Option<${f.inner}>`
      : `std.FieldPatch<${f.inner}>`;

type AwsProtocol =
  | "rpcv2Cbor"
  | "restJson1"
  | "awsJson1_0"
  | "awsJson1_1"
  | "awsQuery"
  | "ec2Query"
  | "restXml";

interface AwsService {
  readonly protocol: AwsProtocol;
  readonly signing: string;
  readonly auth: "sigv4" | "sigv2" | "bearer";
  readonly sdkId: string;
  /** Its endpoint rules, when they depend on more of a call than its region. */
  readonly rules: CompiledRules | undefined;
  readonly version: string;
  readonly name: string;
  readonly xmlns: string;
  /** Whether it was an awsQuery service, whose error codes it still reports when asked. */
  readonly queryCompatible: boolean;
}

/** Services that check the signature by the body, streamed or not. */
const SIGNS_STREAMS = new Set([
  "Bedrock AgentCore",
  "Glacier",
  "SageMaker Runtime",
  "AppConfig",
  "ApiGatewayManagementApi",
  "Bedrock Runtime",
  "IoT Data Plane",
  "IoT Wireless",
  "Lambda",
]);

const awsService = (shapes: ShapeMap): AwsService | undefined => {
  const found = Object.entries<any>(shapes).find(([, s]) => s?.type === "service");
  const traits: Traits = found?.[1].traits ?? {};
  if (!("aws.api#service" in traits)) return undefined;
  const protocol = (
    [
      "restJson1",
      "awsJson1_0",
      "awsJson1_1",
      "awsQuery",
      "ec2Query",
      "restXml",
      "rpcv2Cbor",
    ] as const
  ).find((p) => `aws.protocols#${p}` in traits || `smithy.protocols#${p}` in traits);
  return {
    protocol: protocol ?? refuse("the service speaks no protocol this knows"),
    signing: traits["aws.auth#sigv4"]?.name ?? traits["aws.auth#sigv2"]?.name ?? local(found![0]),
    auth: traits["aws.auth#sigv4"]
      ? "sigv4"
      : traits["aws.auth#sigv2"]
        ? "sigv2"
        : traits["smithy.api#httpBearerAuth"]
          ? "bearer"
          : refuse("the service is signed in a way this does not know"),
    sdkId: traits["aws.api#service"].sdkId,
    rules: rulesFor(shapes, traits),
    version: found![1].version,
    name: local(found![0]),
    xmlns: traits["smithy.api#xmlNamespace"]?.uri ?? "",
    queryCompatible: "aws.protocols#awsQueryCompatible" in traits,
  };
};

/** How the service words a failure, by its protocol. */
const awsWords = (aws: AwsService): string =>
  `aws.${
    {
      restJson1: "JSON",
      awsJson1_0: "JSON_RPC",
      awsJson1_1: "JSON_RPC",
      awsQuery: "QUERY",
      ec2Query: "EC2",
      restXml: "REST_XML",
      rpcv2Cbor: "CBOR",
    }[aws.protocol]
  }`;

/** An endpoint as the service signs. */
const wrapped = (aws: AwsService, place: string): string => {
  if (aws.auth !== "sigv4") return `aws.${aws.auth}(${place})${aws.auth === "bearer" ? "?" : ""}`;
  // These two check the signature by a hash they are sent.
  if (aws.sdkId === "Glacier") return `aws.glacier(${place}, ${str(aws.version)})`;
  if (aws.sdkId === "S3 Control") return `aws.hashed(${place})`;
  if (aws.sdkId === "API Gateway") return `aws.plain_json(${place})`;
  return place;
};
/** A service's endpoint rules, when its operations tell them more than a region. */
const rulesFor = (shapes: ShapeMap, traits: Traits): CompiledRules | undefined => {
  const set = traits["smithy.rules#endpointRuleSet"];
  if (!set) return undefined;
  const said = new Map<string, "str" | "bool">();
  for (const s of Object.values<any>(shapes)) {
    for (const [name, { value }] of Object.entries<any>(
      traitOf(s?.traits, "staticContextParams") ?? {},
    ))
      said.set(name, typeof value === "boolean" ? "bool" : "str");
    for (const m of Object.values<any>(s?.members ?? {})) {
      const name = traitOf(m.traits, "contextParam")?.name;
      if (name === undefined) continue;
      const type = m.target === "smithy.api#Boolean" ? "boolean" : shapes[m.target]?.type;
      said.set(name, type === "boolean" ? "bool" : "str");
    }
  }
  const provided = new Map(
    Object.keys(set.parameters).flatMap((p) => (said.has(p) ? [[p, said.get(p)!] as const] : [])),
  );
  if (!provided.size) return undefined;
  const compiled = compileRules(set, provided, str);
  return compiled.params.length ? compiled : undefined;
};

/**
 * How the regions of each partition start, its global region, and a region AWS has not opened yet,
 * for what the ones the rules do not name resolve to. The first is the partition of a region
 * nothing else matches.
 */
const PARTITIONS = [
  { start: "", global: "aws-global", probe: "us-probe-9" },
  { start: "us-gov-", global: "aws-us-gov-global", probe: "us-gov-probe-9" },
  { start: "cn-", global: "aws-cn-global", probe: "cn-probe-9" },
  { start: "us-iso-", global: "aws-iso-global", probe: "us-iso-probe-9" },
  { start: "us-isob-", global: "aws-iso-b-global", probe: "us-isob-probe-9" },
  { start: "us-isof-", global: "aws-iso-f-global", probe: "us-isof-probe-9" },
  { start: "eu-isoe-", global: "aws-iso-e-global", probe: "eu-isoe-probe-9" },
  { start: "eusc-", global: "aws-eusc-global", probe: "eusc-de-probe-9" },
] as const;

/** Where a service is, by region: its own endpoint rules, run for each when this is generated. */
const awsEndpoint = (
  namespace: string,
  shapes: ShapeMap,
  aws: AwsService,
  regions: BloodTarget["awsRegions"],
): string => {
  const traits: Traits = Object.values<any>(shapes).find((s) => s?.type === "service").traits;
  const prefix = traits["aws.api#service"].endpointPrefix ?? aws.signing;
  const usual = JSON.stringify([
    `https://${prefix}.{region}.amazonaws.com`,
    "{region}",
    aws.signing,
  ]);
  const set = traits["smithy.rules#endpointRuleSet"];
  const places = set && regions ? regions(set) : undefined;
  const keyOf = (region: string): string | undefined => {
    const at = places?.(region);
    if (!at) return undefined;
    const scheme = at.properties?.authSchemes?.[0];
    const signing: string = scheme?.signingRegion ?? region;
    return JSON.stringify([
      at.url.replaceAll(region, "{region}").replace(/\/$/, ""),
      // A global address says where it is signed for, though that is also the region asked for.
      signing === region && (at.url.includes(region) || scheme?.signingRegion === undefined)
        ? "{region}"
        : signing,
      scheme?.signingName ?? aws.signing,
    ]);
  };
  const call = (key: string): string => {
    const [url, signing, name] = JSON.parse(key) as [string, string, string];
    const text = (t: string) => str(t).replaceAll("{region}", "${at}");
    return wrapped(
      aws,
      `aws.endpoint_of(move config, ${str(name)}, .{ url: ${text(url)}${signing === "{region}" ? "" : `, signing_region: .Some(${text(signing)})`} })`,
    );
  };
  const partitionOf = (region: string): string =>
    PARTITIONS.slice(1).find((p) => region.startsWith(p.start) || region === p.global)?.start ?? "";
  const main = keyOf(PARTITIONS[0].probe) ?? keyOf("us-east-1") ?? usual;
  const templates = new Map(PARTITIONS.map((p) => [p.start as string, keyOf(p.probe) ?? main]));
  const own = new Map<string, string[]>();
  for (const region of places?.regions ?? []) {
    const key = keyOf(region);
    if (!key || key === templates.get(partitionOf(region))) continue;
    // The same place, said of its region by name.
    const [url, signing, name] = JSON.parse(templates.get(partitionOf(region))!) as string[];
    if (
      key.replaceAll("{region}", region) ===
      JSON.stringify([url, signing, name]).replaceAll("{region}", region)
    )
      continue;
    own.set(key, [...(own.get(key) ?? []), region]);
  }
  const lines: string[] = [
    ...[...own].map(
      ([key, list]) =>
        `    if [${list.map(str).join(", ")}].contains_text(at) { return ${call(key)} }`,
    ),
    ...[...templates]
      .filter(([, key]) => key !== main)
      .map(
        ([p, key]) =>
          `    if at.starts_with(${str(p)}) || at == ${str(PARTITIONS.find((x) => x.start === p)!.global)} { return ${call(key)} }`,
      ),
    `    ${call(main)}`,
  ];
  const { rules } = aws;
  const text = lines.map((l) =>
    l.replace(/\[([^\]]*)\]\.contains_text\(at\)/, (_, list: string) =>
      list
        .split(", ")
        .map((r) => `at == ${r}`)
        .join(" || "),
    ),
  );
  return file(namespace, [
    "/// Where the service is in the caller's region.",
    "pub fn endpoint() -> distilled.Endpoint needs { aws.Credentials } fails { distilled.CredentialsError } {",
    "    let config = aws.Credentials.resolve()?",
    "    let at = config.aws_region.clone()",
    ...text,
    "}",
    ...(rules
      ? [
          "",
          "/// Where a call goes, by what it names: the service's own rules.",
          `pub fn endpoint_for(${rules.params.map((p) => `${ruleParamName(p.name)}: Option<${p.type}>`).join(", ")}) -> distilled.Endpoint needs { aws.Credentials } fails { distilled.InvalidInput, distilled.CredentialsError } {`,
          "    let config = aws.Credentials.resolve()?",
          `    if config.endpoint_url is .Some(_) { return ${wrapped(aws, `aws.endpoint_of(move config, ${str(aws.signing)}, aws.rules.Place { url: "" })`)} }`,
          `    let place = place_of(${["config.aws_region", ...rules.params.map((p) => ruleParamName(p.name))].join(", ")})?`,
          `    ${wrapped(aws, `aws.endpoint_of(move config, ${str(aws.signing)}, move place)`)}`,
          "}",
          "",
          "/// AWS's rules for this service's endpoints.",
          ...rules.lines,
        ]
      : []),
  ]);
};

/** What every error has of its own, or holds in its response. */
export const OWN_ERROR_FIELDS = new Set([
  "message",
  "code",
  "errors",
  "body",
  "headers",
  "response",
  "retryafter",
  "cause",
]);

/** The registry token scopes an operation of Container Registry needs, as Blood. */
const registryScopes = (http: any, fields: readonly Field[], link: boolean): string => {
  const uri = String(http.uri);
  const name = fields.find((f) => f.member === "name");
  const read = http.method === "GET" || http.method === "HEAD";
  const scope = (action: string): string => `["repository:\${req.${name!.name}}:${action}"]`;
  if (link)
    return "azure.upload_scopes(req." + fields.find((f) => f.binding === "label")!.name + ")";
  if (uri.startsWith("/acr/v1/_catalog")) return '["registry:catalog:*"]';
  if (uri.startsWith("/acr/v1/") && name)
    return scope(read ? "metadata_read" : http.method === "DELETE" ? "delete" : "metadata_write");
  if (uri.startsWith("/v2/") && name)
    return scope(read ? "pull" : http.method === "DELETE" ? "delete" : "pull,push");
  return "[]";
};

/** The compiler gives up deriving `Eq` for an enum of about a thousand variants. */
const DERIVE_LIMIT = 400;

/** The cases of a union one function reads. Blood 0.0.19 can't build one that reads 500. */
const READ_LIMIT = 200;

/** More types than this that all hold each other are a knot. */
const KNOT_LIMIT = 8;

/** The knot each shape is in: Tarjan's components, those with more than `limit` named types. */
const knotsOf = (shapes: ShapeMap, limit: number): Map<string, number> => {
  const index = new Map<string, number>();
  const low = new Map<string, number>();
  const stack: string[] = [];
  const on = new Set<string>();
  const out = new Map<string, number>();
  for (const root of Object.keys(shapes)) {
    if (index.has(root)) continue;
    const work: Array<{ id: string; deps: string[]; at: number }> = [];
    const enter = (id: string): void => {
      index.set(id, index.size);
      low.set(id, index.get(id)!);
      stack.push(id);
      on.add(id);
      work.push({ id, deps: shapeDeps(shapes[id]).filter((d) => shapes[d]), at: 0 });
    };
    enter(root);
    while (work.length) {
      const top = work[work.length - 1];
      if (top.at < top.deps.length) {
        const next = top.deps[top.at++];
        if (!index.has(next)) enter(next);
        else if (on.has(next)) low.set(top.id, Math.min(low.get(top.id)!, index.get(next)!));
        continue;
      }
      work.pop();
      const above = work[work.length - 1];
      if (above) low.set(above.id, Math.min(low.get(above.id)!, low.get(top.id)!));
      if (low.get(top.id) !== index.get(top.id)) continue;
      const component = stack.splice(stack.indexOf(top.id));
      for (const id of component) on.delete(id);
      const types = component.filter((id) => ["structure", "union"].includes(shapes[id].type));
      if (types.length > limit) for (const id of component) out.set(id, index.get(top.id)!);
    }
  }
  return out;
};

/** Compile one patched Smithy model into the Blood sources of its service. */
export const generateBlood = (model: any, target: BloodTarget): BloodService => {
  const shapes: ShapeMap = model.shapes;
  const omitted: Omission[] = [];
  const q = (name: string): string => `${target.root}.${name}`;
  const serviceTraits: Traits =
    (Object.values(shapes) as any[]).find((s) => s?.type === "service")?.traits ?? {};
  let aws: AwsService | undefined;
  /** Why no operation of the service can be generated, if there is a reason. */
  let blocked: string | undefined = target.blocked;
  try {
    aws = awsService(shapes);
  } catch (e) {
    if (!(e instanceof Unsupported)) throw e;
    blocked = e.message;
  }
  const xml =
    aws?.protocol === "awsQuery" || aws?.protocol === "ec2Query" || aws?.protocol === "restXml";
  /** Proto3 JSON leaves out a member that holds its default. */
  const proto3 = has(model.metadata, "proto3Json");
  const ownEndpoint: string | undefined = blocked
    ? undefined
    : aws
      ? awsEndpoint(target.namespace, shapes, aws, target.awsRegions)
      : target.endpoint;

  // A stream's exceptions arrive as failures, not as events.
  for (const s of Object.values<any>(shapes)) {
    if (!aws || s?.type !== "union" || !has(s.traits, "streaming")) continue;
    s.members = Object.fromEntries(
      Object.entries<any>(s.members).filter(([, m]) => !has(shapes[m.target]?.traits, "error")),
    );
  }

  const all = collectOperations(shapes);
  // A path label the model gives no member is one of the operation's inputs all the same.
  for (const op of all) {
    const uri = String(op.def.traits?.["smithy.api#http"]?.uri ?? "").split("?")[0];
    const input = shapes[op.def.input?.target];
    if (input?.type !== "structure") continue;
    const given = Object.entries<any>(input.members ?? {}).flatMap(([name, m]) => [
      name,
      smithyWireName(m.traits ?? {}, name, "label"),
    ]);
    const spread = Object.values<any>(input.members ?? {}).some((m) => has(m.traits, "spread"));
    for (const [, label] of uri.matchAll(/\{\+?([^}+]+)\+?\}/g)) {
      if (given.includes(label) || spread || op.def.traits["smithy.api#http"].host) continue;
      input.members = {
        ...input.members,
        [label]: {
          target: "smithy.api#String",
          traits: { "smithy.api#httpLabel": {}, "smithy.api#required": {} },
        },
      };
    }
  }
  // An answer of any shape at all is the body as it is.
  for (const op of all) {
    if (op.def.output?.target !== "smithy.api#Document") continue;
    const id = `com.distilled.any#${local(op.id)}Response`;
    shapes[id] = {
      type: "structure",
      members: {
        body: {
          target: "smithy.api#Document",
          traits: { "com.distilled.openapi#rawResponse": {} },
        },
      },
    };
    op.def.output = { target: id };
  }
  /** Inputs sent as a form of parts, whose bytes are files. JSON has none: there they are text. */
  const inParts = new Set(
    all
      .filter((op) => op.def.traits?.["smithy.api#http"]?.contentType === "multipart")
      .map((op) => op.def.input?.target),
  );
  const ns = modelNamespace(all, shapes, target.namespace);
  const io = new Map(all.map((op) => [op.id, ensureNamedIo(shapes, op, ns)] as const));

  // A list can be walked by page number where the spec types `page` as a cursor object alone. It
  // takes both, as the lists beside it say.
  for (const op of all) {
    const paged = op.def.traits?.["smithy.api#paginated"];
    if (aws || paged?.mode !== "page" || typeof paged.inputToken !== "string") continue;
    const input = shapes[io.get(op.id)!.input];
    const page = input?.members?.[paged.inputToken];
    if (shapes[page?.target]?.type !== "structure") continue;
    const both = `${page.target}Number`;
    shapes[both] = {
      type: "union",
      members: { number: { target: "smithy.api#Integer" }, cursor: { target: page.target } },
      traits: {},
    };
    input.members = { ...input.members, [paged.inputToken]: { ...page, target: both } };
  }

  // ---- Names of shapes ----
  const typeNames = new Names(TAKEN);
  const typeNameOf = new Map<string, string>();
  const typeName = (id: string): string => {
    let name = typeNameOf.get(id);
    if (name === undefined) {
      const base = local(id).replace(
        /[^A-Za-z0-9]+(.)?/g,
        (_, c?: string) => c?.toUpperCase() ?? "",
      );
      const upper = upperFirst(base);
      const full = /^[A-Za-z]/.test(upper) ? upper : `T${upper}`;
      // Blood takes 128 bytes. The end of a nested name says more than its middle.
      const legal = full.length > 100 ? `${full.slice(0, 40)}${full.slice(-55)}` : full;
      name = typeNames.take(TAKEN.has(legal) ? `${legal}Shape` : legal);
      typeNameOf.set(id, name);
    }
    return name;
  };
  // Operations' inputs, outputs and errors first, so they keep their plain names.
  for (const op of all) {
    const { input, output } = io.get(op.id)!;
    for (const id of [input, output, ...(op.def.errors ?? []).map((e: any) => e.target)]) {
      if (shapes[id]) typeName(id);
    }
  }

  // ---- Recursion: a type that holds itself directly goes through a box ----
  const held = (id: string): string[] => {
    const def = shapes[id];
    return def?.type === "structure" || def?.type === "union"
      ? Object.values<any>(def.members ?? {}).map((m) => m.target)
      : [];
  };
  const reachesCache = new Map<string, Set<string>>();
  const reaches = (from: string): Set<string> => {
    let seen = reachesCache.get(from);
    if (seen === undefined) {
      seen = new Set<string>();
      const stack = held(from);
      while (stack.length) {
        const id = stack.pop()!;
        if (seen.has(id) || !shapes[id]) continue;
        seen.add(id);
        stack.push(...held(id));
      }
      reachesCache.set(from, seen);
    }
    return seen;
  };
  const boxed = (owner: string, id: string): boolean =>
    (shapes[id]?.type === "structure" || shapes[id]?.type === "union") && reaches(id).has(owner);

  // Blood's checker walks every path through a knot of types that hold each
  // other, which never ends for a few dozen (a GraphQL filter). Inside a big
  // knot one type holds another as its JSON.
  const knots = knotsOf(shapes, KNOT_LIMIT);
  const knotted = (owner: string, id: string): boolean =>
    (shapes[id]?.type === "structure" || shapes[id]?.type === "union") &&
    knots.has(id) &&
    knots.get(id) === knots.get(owner);
  /** `type`, which is `id`, as `owner` holds it. */
  const holding = (owner: string, id: string, type: string): string =>
    knotted(owner, id)
      ? `distilled.Encoded<${type}>`
      : boxed(owner, id)
        ? `distilled.Boxed<${type}>`
        : type;

  // ---- Types ----
  /** Whether a member of this type is a stream of events. */
  const isEvents = (id: string): boolean =>
    aws !== undefined && shapes[id]?.type === "union" && has(shapes[id].traits, "streaming");
  const typeRef = (id: string): string => {
    switch (id) {
      case "smithy.api#String":
        return "str";
      case "smithy.api#Integer":
      case "smithy.api#Long":
      case "smithy.api#Short":
      case "smithy.api#Byte":
      case "smithy.api#PrimitiveInteger":
      case "smithy.api#PrimitiveLong":
        return "i64";
      case "smithy.api#Double":
      case "smithy.api#Float":
        return "f64";
      case "smithy.api#Boolean":
      case "smithy.api#PrimitiveBoolean":
        return "bool";
      case "smithy.api#BigInteger":
      case "smithy.api#BigDecimal":
        return "std.json.Number";
      case "smithy.api#Document":
      case "smithy.api#Unit":
        return "std.json.Value";
      case "smithy.api#Timestamp":
        return aws && !xml ? "f64" : "str";
      case "smithy.api#Blob":
        return aws || proto3 || target.grpc ? "distilled.Blob" : "Vec<u8>";
    }
    const def = shapes[id];
    if (def === undefined && local(id) === "Document") return "std.json.Value";
    if (local(id) === "MultipartFile") return "distilled.File";
    if (isEvents(id)) return `Vec<${typeName(id)}>`;
    if (def && has(def.traits, "sensitive") && def.type === "string") return "distilled.Secret";
    const element = (m: any): string => {
      const type =
        has(m.traits, "sensitive") && typeRef(m.target) === "str"
          ? "distilled.Secret"
          : holding(id, m.target, typeRef(m.target));
      return has(m.traits, "nullable") ? `Option<${type}>` : type;
    };
    switch (def?.type) {
      case "structure":
      case "enum":
      case "union":
        return typeName(id);
      case "list":
      case "set":
        return `Vec<${element(def.member)}>`;
      case "map":
        return `Map<str, ${element(def.value)}>`;
      case "string":
        return "str";
      case "timestamp":
        return aws && !xml && def.traits?.["smithy.api#timestampFormat"] === undefined
          ? "f64"
          : "str";
      case "integer":
      case "long":
      case "short":
      case "byte":
      case "intEnum":
        return "i64";
      case "double":
      case "float":
        return "f64";
      case "boolean":
        return "bool";
      case "document":
        return "std.json.Value";
      case "blob":
        return aws ? "distilled.Blob" : "Vec<u8>";
      case "bigInteger":
      case "bigDecimal":
        return "std.json.Number";
    }
    return refuse(`no type for ${local(id)} (${def?.type ?? "missing shape"})`);
  };

  const inputs = new Set([...io.values()].map((x) => x.input));
  const fromInputs = reachableFrom(shapes, inputs);
  /** What the errors of a JSON service say is read as its answers are. */
  const errorTypes = xml
    ? [...(target.roots ?? [])]
    : all.flatMap((op) =>
        ((op.def.errors ?? []) as any[]).flatMap((e) =>
          Object.entries<any>(shapes[e.target]?.members ?? {})
            .filter(([member]) => !OWN_ERROR_FIELDS.has(member.toLowerCase()))
            .map(([, m]) => m.target as string),
        ),
      );
  if (!xml) errorTypes.push(...(target.roots ?? []));
  const fromOutputs = reachableFrom(shapes, [
    ...[...io.values()].map((x) => x.output),
    ...errorTypes,
  ]);

  /** Inputs that other shapes also hold, which need a JSON form of their own. */
  const nested = new Set<string>();
  for (const { output } of io.values()) nested.add(output);
  for (const id of errorTypes) nested.add(id);
  for (const id of reachableFrom(shapes, [
    ...[...io.values()].flatMap((x) => [x.input, x.output]),
    ...errorTypes,
  ])) {
    const def = shapes[id];
    for (const m of [
      ...Object.values<any>(def.members ?? {}),
      ...[def.member, def.key, def.value].filter(Boolean),
    ]) {
      if (!has(m.traits, "spread")) nested.add(m.target);
    }
  }

  const fieldCache = new Map<string, Field[]>();
  const fieldsOf = (id: string): Field[] => {
    const cached = fieldCache.get(id);
    if (cached) return cached;
    const names = new Names();
    const out: Field[] = [];
    const add = (owner: string, member: string, m: any): void => {
      const traits: Traits = m.traits ?? {};
      for (const key of Object.keys(traits)) {
        const name = key.slice(key.indexOf("#") + 1);
        if (!INERT.has(name) && !HANDLED.has(name)) refuse(`the member trait ${key}`);
      }
      if (has(traits, "spread")) {
        const taken = new Set(Object.keys(shapes[owner].members));
        for (const [inner, im] of Object.entries<any>(shapes[m.target]?.members ?? {})) {
          if (!taken.has(inner)) add(m.target, inner, im);
        }
        return;
      }
      const required = has(traits, "required");
      const nullable = has(traits, "nullable");
      const isOutput = !fromInputs.has(owner);
      const binding: Binding =
        nested.has(owner) && !inputs.has(owner) && has(traits, "httpQuery")
          ? // What an output says of a query says nothing.
            "body"
          : // An RPC protocol of AWS's sends every member in the body.
            aws && !aws.protocol.startsWith("rest")
            ? "body"
            : has(traits, "httpLabel")
              ? "label"
              : has(traits, "httpQuery", "deepQuery")
                ? "query"
                : has(traits, "httpPrefixHeaders")
                  ? "prefix"
                  : has(traits, "httpQueryParams")
                    ? "params"
                    : has(traits, "httpResponseCode")
                      ? "code"
                      : has(traits, "hostLabel") && !aws
                        ? "host"
                        : has(traits, "httpHeader", "jsonHeader")
                          ? "header"
                          : has(
                                traits,
                                "httpPayload",
                                "rawResponse",
                                "envelopePayload",
                                "binaryResponseBody",
                              )
                            ? "payload"
                            : has(traits, "formDataFile")
                              ? "file"
                              : has(traits, "media")
                                ? "media"
                                : has(traits, "mediaContentType")
                                  ? "mediaType"
                                  : "body";
      const format = traits["smithy.api#timestampFormat"];
      const isTime = m.target === "smithy.api#Timestamp" || shapes[m.target]?.type === "timestamp";
      const natural = typeRef(m.target);
      const base =
        isTime && (binding !== "body" || (format !== undefined && format !== "epoch-seconds"))
          ? "str"
          : aws && binding === "payload" && natural === "distilled.Blob"
            ? "Vec<u8>"
            : binding === "body" && natural.includes("Vec<u8>") && !inParts.has(owner) && !aws
              ? natural.replace("Vec<u8>", "str")
              : binding === "media"
                ? "Vec<u8>"
                : natural;
      const type = has(traits, "console")
        ? `${target.root}.ConsoleLocation`
        : has(traits, "sensitive") && base === "str"
          ? "distilled.Secret"
          : binding === "file"
            ? "distilled.File"
            : holding(owner, m.target, base);
      const deep = traitOf(traits, "deepQuery");
      // Members numbered without an end, `net0`, `net1`: one map of them, by their full names.
      const family = has(traits, "family");
      out.push({
        member,
        name: names.take(ident(family ? member.replace("[n]", "") : member)),
        wire:
          xml && binding === "body"
            ? aws!.protocol === "ec2Query" && fromInputs.has(owner)
              ? (traitOf(traits, "ec2QueryName") ??
                upperFirst(traitOf(traits, "xmlName") ?? member))
              : `${has(traits, "xmlAttribute") ? "@_" : ""}${traitOf(traits, "xmlName") ?? member}`
            : typeof deep === "string" && deep
              ? deep
              : typeof traitOf(traits, "jsonHeader") === "string"
                ? traitOf(traits, "jsonHeader")
                : smithyWireName(
                    traits,
                    member,
                    binding === "label" || binding === "query" || binding === "header"
                      ? binding
                      : "other",
                  ),
        target: m.target,
        traits,
        required,
        inner: family ? `Map<str, ${type}>` : type,
        // Left out, null and a value differ only in what a caller sends; a
        // reader gets `.None` for both of the first two. A response header can
        // always be missing.
        kind:
          required && !nullable && !(isOutput && (binding === "header" || binding === "code"))
            ? "plain"
            : !required && nullable && !isOutput && binding === "body"
              ? "patch"
              : "option",
        binding,
        doc: traits["smithy.api#documentation"],
      });
    };
    if (!shapes[id]) refuse(`the shape ${local(id)} is missing`);
    for (const [member, m] of Object.entries<any>(shapes[id].members ?? {})) add(id, member, m);
    // Two members of one wire name are one field: the first keeps it.
    const wires = new Set<string>();
    const kept = out.filter((f) => {
      if (f.binding !== "body") return true;
      if (wires.has(f.wire)) return false;
      wires.add(f.wire);
      return true;
    });
    fieldCache.set(id, kept);
    return kept;
  };

  const writeField = (f: Field, value: string): string =>
    f.kind === "patch"
      ? `w.field_patch(${str(f.wire)}, ${value})`
      : f.kind === "option" && !f.required
        ? `w.field_opt(${str(f.wire)}, ${value})`
        : // Text is written straight into the body, and anything else by way of its type.
          `w.field${f.inner === "str" && f.kind === "plain" ? "_str" : ""}(${str(f.wire)}, ${value})`;

  /** Whether a value of the shape can hold a number that is not whole, which JSON spells its way. */
  const fractional = (id: string): boolean =>
    // Smithy's own types are not among the shapes, but the shapes name them.
    [
      id,
      ...[...reachableFrom(shapes, [id])].flatMap((x) => [
        x,
        ...Object.values<any>({
          ...shapes[x]?.members,
          member: shapes[x]?.member,
          value: shapes[x]?.value,
        }).flatMap((m) => m?.target ?? []),
      ]),
    ].some((x) => {
      const type = shapes[x]?.type ?? local(x).toLowerCase();
      return (
        /^(float|double|bigdecimal|document|number|any)$/.test(type) || /f64|Value/.test(typeRef(x))
      );
    });
  const finish = (fields: readonly Field[]): string =>
    fields.some((f) => fractional(f.target))
      ? "distilled.finish(move w)"
      : "std.json.Writer.finish(move w)";

  const hasBytes = (type: string): boolean => type.includes("Vec<u8>") || type === "distilled.File";

  /** The default proto3 leaves out of JSON, as a field initializer. */
  const zeroOf = (f: Field): string => {
    if (!has(f.traits, "default")) return "";
    const zero = traitOf(f.traits, "default");
    if (f.inner === "str") return ` = ${str(String(zero ?? ""))}`;
    if (f.inner === "i64") return ` = ${Number(zero ?? 0)}`;
    if (f.inner === "f64") return ` = ${Number(zero ?? 0).toFixed(1)}`;
    if (f.inner === "bool") return ` = ${zero === true}`;
    if (f.inner.startsWith("Vec<")) return " = []";
    if (f.inner.startsWith("Map<")) return " = Map.new()";
    if (shapes[f.target]?.type === "enum")
      return ` = ${f.inner}.from_str(${str(String(zero ?? ""))})`;
    return "";
  };

  // ---- XML and form encodings (AWS) ----

  /** How a list or map member is spelled: its item, or its entry, key and value names. */
  const spelling = (
    f: Field,
  ):
    | { item: string; element: string }
    | { entry: string; key: string; value: string; element: string }
    | undefined => {
    const def = shapes[f.target];
    const flat = has(f.traits, "xmlFlattened");
    if (def?.type === "list" || def?.type === "set") {
      const inner = shapes[def.member.target];
      if (inner?.type === "list" || inner?.type === "map") refuse("a list of lists in XML");
      return {
        item: flat ? "" : (traitOf(def.member.traits, "xmlName") ?? "member"),
        element: f.inner.replace(/^Vec<(.*)>$/, "$1"),
      };
    }
    if (def?.type === "map") {
      const inner = shapes[def.value.target];
      if (inner?.type === "list" || inner?.type === "map") refuse("a map of lists in XML");
      return {
        entry: flat ? "" : "entry",
        key: traitOf(def.key.traits, "xmlName") ?? "key",
        value: traitOf(def.value.traits, "xmlName") ?? "value",
        element: f.inner.replace(/^Map<str, (.*)>$/, "$1"),
      };
    }
    return undefined;
  };
  const readXml = (f: Field): string => {
    const w = str(f.wire);
    const s = spelling(f);
    if (s === undefined) {
      return f.kind === "plain"
        ? `aws.read_need<${f.inner}>(d, at, mut near, ${w})?`
        : `aws.read_opt<${f.inner}>(d, at, mut near, ${w})?`;
    }
    const read =
      "item" in s
        ? `aws.read_list<${s.element}>(d, at, mut near, ${w}, ${str(s.item)})?`
        : `aws.read_map<${s.element}>(d, at, mut near, ${w}, ${str(s.entry)}, ${str(s.key)}, ${str(s.value)})?`;
    return f.kind === "plain" ? `${read} ?? ${"item" in s ? "[]" : "Map.new()"}` : read;
  };
  /** Statements that write `value` with `each`. */
  const given = (f: Field, base: string, each: (value: string) => string): string =>
    f.kind === "plain"
      ? each(`${base}.${f.name}`)
      : `if ${base}.${f.name} is .Some(v) { ${each("v")} }`;
  const writeXml = (f: Field, base: string): string =>
    given(f, base, (value) => writeValue(f, value));
  const writeValue = (f: Field, value: string): string => {
    const s = spelling(f);
    const w = str(f.wire);
    if (s === undefined) return `aws.write<${f.inner}>(mut out, ${w}, ${value})`;
    return "item" in s
      ? `aws.write_list<${s.element}>(mut out, ${w}, ${str(s.item)}, ${value})`
      : `aws.write_map<${s.element}>(mut out, ${w}, ${str(s.entry)}, ${str(s.key)}, ${str(s.value)}, ${value})`;
  };
  const pushQuery = (f: Field, base: string, prefix: string): string =>
    given(f, base, (value) => pushValue(f, value, prefix));
  const pushValue = (f: Field, value: string, prefix: string): string => {
    const s = spelling(f);
    const name = prefix === "" ? str(f.wire) : `aws.under(${prefix}, ${str(f.wire)})`;
    if (s === undefined) return `aws.Query.push<${f.inner}>(${value}, ${name}, mut out)`;
    const ec2 = aws!.protocol === "ec2Query";
    return "item" in s
      ? `aws.push_list<${s.element}>(${value}, ${name}, ${str(ec2 ? "" : s.item)}, ${!ec2}, mut out)`
      : `aws.push_map<${s.element}>(${value}, ${name}, ${str(s.entry)}, ${str(s.key)}, ${str(s.value)}, mut out)`;
  };
  /** A type's traits for the service's encoding, in place of JSON. */
  const xmlImpls = (id: string, fields: readonly Field[]): string[] => {
    const name = typeName(id);
    const out: string[] = [];
    const inBody = fields.filter((f) => f.binding === "body");
    if (fromInputs.has(id) && nested.has(id)) {
      out.push(
        ...(aws!.protocol === "restXml"
          ? [
              `impl aws.ToXml for ${name} {`,
              "    fn write(x: Self, mut out: str) {",
              // Attributes go in the tag, which whoever writes this type opens.
              ...inBody
                .filter((f) => has(f.traits, "xmlAttribute"))
                .map((f) =>
                  given(
                    f,
                    "x",
                    (v) => `aws.write_attribute(mut out, ${str(f.wire.slice(2))}, ${text(f, v)})`,
                  ),
                )
                .map((l) => `        ${l}`),
              ...inBody
                .filter((f) => !has(f.traits, "xmlAttribute"))
                .map((f) => `        ${writeXml(f, "x")}`),
            ]
          : [
              `impl aws.Query for ${name} {`,
              "    fn push(x: Self, name: str, mut out: str) {",
              ...inBody.map((f) => `        ${pushQuery(f, "x", "name")}`),
            ]),
        "    }",
        "}",
        "",
      );
    }
    // A type whose body is one member is read as that member.
    if (fromOutputs.has(id) && !fields.some((f) => f.binding === "payload")) {
      out.push(
        `impl aws.FromXml for ${name} {`,
        "    fn read(d: distilled.Xml, at: u64) -> Self fails { aws.BadXml } {",
        ...(inBody.length ? ["        let near: u64 = 0"] : []),
        `        ${name} {`,
        ...inBody.map((f) => `            ${f.name}: ${readXml(f)},`),
        "        }",
        "    }",
        "}",
        "",
      );
    }
    return out;
  };
  const xmlText = (name: string, write: string, read: string, id: string): string[] => [
    ...(fromInputs.has(id)
      ? aws!.protocol === "restXml"
        ? [`impl aws.ToXml for ${name} { fn write(x: Self, mut out: str) { ${write} } }`, ""]
        : [
            `impl aws.Query for ${name} { fn push(x: Self, name: str, mut out: str) { aws.put_field(mut out, name, x.to_str()) } }`,
            "",
          ]
      : []),
    ...(fromOutputs.has(id)
      ? [
          `impl aws.FromXml for ${name} { fn read(d: distilled.Xml, at: u64) -> Self fails { aws.BadXml } { ${read} } }`,
          "",
        ]
      : []),
  ];

  const emitStruct = (id: string): string[] => {
    const name = typeName(id);
    const def = shapes[id];
    const fields = fieldsOf(id);
    const plainInput = inputs.has(id) && !nested.has(id);
    const open = has(def.traits, "additionalProperties");
    const extraName = fields.some((f) => f.name === "extra") ? "additional_properties" : "extra";
    // Blood's JSON derive runs out of compile-time steps on a wide struct.
    const manual =
      !plainInput &&
      (open ||
        fields.length > 40 ||
        fields.some((f) => f.kind === "patch" || f.wire === "" || has(f.traits, "family")));
    const lines = [...doc(def.traits?.["smithy.api#documentation"])];
    const derive = plainInput || xml ? undefined : manual ? "distilled.Object" : "std.Json";
    // A header is not in the body, but the JSON names of a type must differ.
    const keys = fields.map((f) =>
      derive === "std.Json" &&
      f.binding !== "body" &&
      fields.some((x) => x !== f && x.binding === "body" && x.wire === f.wire)
        ? `header:${f.wire}`
        : f.wire,
    );
    const all =
      derive === "std.Json"
        ? sharedCase(fields.map((f, i) => ({ name: f.name.replace(/^r#/, ""), wire: keys[i] })))
        : undefined;
    if (derive) lines.push(`@derive(${derive})`);
    if (all) lines.push(`@std.Json(rename_all: ${str(all)})`);
    lines.push(`pub struct ${name} {`);
    fields.forEach((f, i) => {
      lines.push(...doc(f.doc, "    "));
      const attrs: string[] = [];
      const numbered = has(f.traits, "family");
      const key = numbered ? keys[i].replace("[n]", "") : keys[i];
      const plain = f.name.replace(/^r#/, "");
      if ((all ? inCase(all, plain) : plain) !== key) attrs.push(`rename: ${str(key)}`);
      if (derive === "std.Json" && f.kind !== "plain" && !(f.required && f.binding === "body"))
        attrs.push("omit_empty: true");
      if (derive === "distilled.Object" && numbered) attrs.push("numbered: true");
      if (derive && attrs.length) lines.push(`    @${derive}(${attrs.join(", ")})`);
      const initial =
        proto3 && f.kind === "plain"
          ? zeroOf(f)
          : f.kind === "patch"
            ? " = .Unchanged"
            : f.kind === "option" && !(f.required && f.binding === "body")
              ? " = .None"
              : "";
      lines.push(`    pub ${f.name}: ${typeOf(f)}${initial}`);
    });
    if (open) {
      lines.push(
        "    /// The keys the API sends that this type does not declare.",
        ...(derive ? ["    @distilled.Object(rest: true)"] : []),
        `    pub ${extraName}: Map<str, std.json.Value> = Map.new()`,
      );
    }
    lines.push("}", "");
    return xml ? [...lines, ...xmlImpls(id, fields)] : lines;
  };

  const enumValues = (id: string): string[] => [
    ...new Set(
      Object.entries<any>(shapes[id].members).map(([n, m]) =>
        String(m.traits?.["smithy.api#enumValue"] ?? n),
      ),
    ),
  ];

  /** An open enum: a value the spec does not list reads as the last variant. */
  const emitEnum = (id: string): string[] => {
    const name = typeName(id);
    const values = enumValues(id);
    const names = new Names(["Self"]);
    const variants = values.map((v) => names.take(pascal(v)));
    const other = names.take(variants.includes("Other") ? "Unlisted" : "Other");
    return [
      ...doc(shapes[id].traits?.["smithy.api#documentation"]),
      `@derive(${values.length > DERIVE_LIMIT ? "" : "std.Eq, "}distilled.Open)`,
      `pub enum ${name} {`,
      ...variants.map((v, i) =>
        v === values[i] ? `    ${v}` : `    @distilled.Open(is: ${str(values[i])}) ${v}`,
      ),
      "    /// A value this SDK does not know.",
      `    ${other}(str)`,
      "}",
      "",
      ...(values.length > DERIVE_LIMIT
        ? [
            `impl std.Eq for ${name} {`,
            `    fn eq(a: Self, b: Self) -> bool { ${name}.to_str(a) == ${name}.to_str(b) }`,
            "}",
            "",
          ]
        : []),
      ...(xml
        ? xmlText(
            name,
            "out.push(distilled.escape_xml(x.to_str()))",
            `${name}.from_str(aws.FromXml.read<str>(d, at)?)`,
            id,
          )
        : []),
    ];
  };

  /** Constant members (`type: "delay"`) that tell a union's structures apart. */
  const discriminators = (id: string): Array<[wire: string, value: string]> =>
    shapes[id]?.type !== "structure"
      ? []
      : fieldsOf(id).flatMap((f) => {
          if (!f.required || shapes[f.target]?.type !== "enum") return [];
          const values = enumValues(f.target);
          return values.length === 1 ? [[f.wire, values[0]] as [string, string]] : [];
        });

  /** An AWS union: an object with one key, the member it holds. */
  const emitTagged = (id: string): string[] => {
    const name = typeName(id);
    const names = new Names(["Self"]);
    const cases = Object.entries<any>(shapes[id].members ?? {}).map(([member, m]) => {
      const base = typeRef(m.target);
      return {
        wire: String(traitOf(m.traits, "jsonName") ?? member),
        variant: names.take(pascal(member)),
        type: holding(id, m.target, base),
      };
    });
    const other = names.take(cases.some((c) => c.variant === "Other") ? "Unlisted" : "Other");
    return [
      ...doc(shapes[id].traits?.["smithy.api#documentation"]),
      "@derive(distilled.Keyed)",
      `pub enum ${name} {`,
      ...cases.map(
        (c) =>
          `    ${c.wire === c.variant ? "" : `@distilled.Keyed(is: ${str(c.wire)}) `}${c.variant}(${c.type})`,
      ),
      "    /// A case this SDK does not know.",
      `    ${other}(std.json.Value)`,
      "}",
      "",
    ];
  };

  /** A union of an XML service: an element that holds one child, its case. */
  const emitXmlUnion = (id: string): string[] => {
    const name = typeName(id);
    const names = new Names(["Self"]);
    const cases = Object.entries<any>(shapes[id].members ?? {}).map(([member, m]) => {
      const inner = holding(id, m.target, typeRef(m.target));
      const field: Field = {
        member,
        name: "",
        wire: String(traitOf(m.traits, "xmlName") ?? member),
        target: m.target,
        traits: m.traits ?? {},
        required: false,
        inner,
        kind: "option",
        binding: "body",
        doc: undefined,
      };
      return { variant: names.take(pascal(member)), field };
    });
    const other = names.take(cases.some((c) => c.variant === "Other") ? "Unlisted" : "Other");
    const rest = aws!.protocol === "restXml";
    return [
      ...doc(shapes[id].traits?.["smithy.api#documentation"]),
      `pub enum ${name} {`,
      ...cases.map((c) => `    ${c.variant}(${c.field.inner})`),
      "    /// A case this SDK does not know.",
      `    ${other}(std.json.Value)`,
      "}",
      "",
      ...(fromInputs.has(id)
        ? [
            rest ? `impl aws.ToXml for ${name} {` : `impl aws.Query for ${name} {`,
            rest
              ? "    fn write(x: Self, mut out: str) { match x {"
              : "    fn push(x: Self, name: str, mut out: str) { match x {",
            ...cases.map(
              (c) =>
                `        .${c.variant}(v) => ${rest ? writeValue(c.field, "v") : pushValue(c.field, "v", "name")}`,
            ),
            `        .${other}(_) => {}`,
            "    } }",
            "}",
            "",
          ]
        : []),
      ...(fromOutputs.has(id)
        ? [
            `impl aws.FromXml for ${name} {`,
            "    fn read(d: distilled.Xml, at: u64) -> Self fails { aws.BadXml } {",
            "        let near: u64 = 0",
            ...cases.map(
              (c) => `        if ${readXml(c.field)} is .Some(x) { return .${c.variant}(x) }`,
            ),
            `        .${other}(d.value(at))`,
            "    }",
            "}",
            "",
          ]
        : []),
    ];
  };

  /** What each event of a stream carries in place of a JSON object: headers, or a whole payload. */
  const eventParts = (
    target: string,
  ): { fields: Field[]; headers: Field[]; payload: Field | undefined } => {
    const fields = fieldsOf(target);
    return {
      fields,
      headers: fields.filter((f) => has(f.traits, "eventHeader")),
      payload: fields.find((f) => has(f.traits, "eventPayload")),
    };
  };
  const payloadKind = (f: Field): "Bytes" | "Text" | "Json" =>
    f.inner === "distilled.Blob"
      ? "Bytes"
      : f.inner === "str" || f.inner === "distilled.Secret"
        ? "Text"
        : "Json";

  /** The message an event of a request's stream is sent as. */
  const eventMessage = (id: string): string[] => {
    if (!isEvents(id) || !fromInputs.has(id)) return [];
    const name = typeName(id);
    const names = new Names(["Self"]);
    const cases = Object.entries<any>(shapes[id].members ?? {}).map(([member, m]) => {
      const { headers, payload } = eventParts(m.target);
      const variant = names.take(pascal(member));
      const lines = ["        let headers: Vec<(str, distilled.EventHeader)> = []"];
      for (const h of headers) {
        const as = (v: string): string =>
          h.inner === "bool"
            ? `.Bool(${v})`
            : h.inner === "i64"
              ? `if ${v} >= -2_147_483_648 && ${v} <= 2_147_483_647 { .Int(${v}) } else { .Long(${v}) }`
              : h.inner === "f64"
                ? `.Time((${v} * 1000.0).to_i64())`
                : h.inner === "distilled.Blob"
                  ? `.Bytes(${v}.bytes.clone())`
                  : `.Text(${text(h, v)}${h.inner === "str" ? ".clone()" : ""})`;
        lines.push(`        ${given(h, "v", (v) => `headers.push((${str(h.member)}, ${as(v)}))`)}`);
      }
      const kind = payload ? payloadKind(payload) : "Json";
      const type = {
        Bytes: "application/octet-stream",
        Text: "text/plain",
        Json: "application/json",
      }[kind];
      if (payload) {
        lines.push(
          "        let payload: Vec<u8> = []",
          `        ${given(payload, "v", (v) =>
            kind === "Bytes"
              ? `payload = ${v}.bytes.clone()`
              : `payload = std.bytes.of_str(${kind === "Text" ? text(payload, v) : `distilled.encode(${v})`})`,
          )}`,
        );
      } else {
        lines.push(
          `        let payload = std.bytes.of_str(${headers.length ? `distilled.without_members(distilled.encode(v), [${headers.map((h) => str(h.wire)).join(", ")}])` : "distilled.encode(v)"})`,
        );
      }
      return [
        `    .${variant}(v) => {`,
        ...lines,
        `        distilled.event_message(${str(member)}, ${str(type)}, headers, move payload)`,
        "    }",
      ];
    });
    return [
      "/// The event as the message it is sent as.",
      `pub fn ${name}.message(x: ${name}) -> distilled.EventMessage { match x {`,
      ...cases.flat(),
      `    _ => distilled.event_message("", "application/json", [], [])`,
      "} }",
      "",
    ];
  };

  /** An untagged union. Decoding tries the narrowest case first. */
  const emitUnion = (id: string): string[] => {
    if (xml) return emitXmlUnion(id);
    if (aws) return [...emitTagged(id), ...eventMessage(id)];

    const name = typeName(id);
    const names = new Names(["Self"]);
    const seen = new Set<string>();
    const cases = Object.values<any>(shapes[id].members ?? {}).flatMap((m) => {
      const base = typeRef(m.target);
      // Two cases of one type can't be told apart, and need not be.
      if (seen.has(base)) return [];
      seen.add(base);
      const def = shapes[m.target];
      const tags = discriminators(m.target);
      const scalar: Record<string, string> = {
        str: "Str",
        bool: "Bool",
        i64: "Int",
        f64: "Number",
        "std.json.Number": "Decimal",
        "Vec<u8>": "Bytes",
      };
      const [variant, rank]: [string, number] =
        base === "std.json.Value"
          ? ["Json", 9]
          : base in scalar
            ? // A string takes any text, so it comes after the enums.
              [scalar[base], base === "f64" ? 4.5 : 4]
            : def?.type === "map"
              ? ["Map", 8]
              : def?.type === "list" || def?.type === "set"
                ? ["List", 5]
                : def?.type === "structure"
                  ? [base, tags.length ? 6 : 7]
                  : [base, 3];
      return [
        {
          type: holding(id, m.target, base),
          // The union's own name says nothing in its cases.
          variant: names.take(
            /^[A-Z]/.test(variant.slice(name.length)) && variant.startsWith(name)
              ? variant.slice(name.length)
              : variant,
          ),
          rank,
          tags,
          // An enum takes any string: only its own values count here.
          values: def?.type === "enum" ? enumValues(m.target) : undefined,
        },
      ];
    });
    if (cases.length === 0) refuse(`the union ${local(id)} has no cases`);
    const ordered = [...cases].sort((a, b) => a.rank - b.rank);
    const lastText = ordered.filter((c) => c.values || c.type === "str").at(-1);
    const derived =
      ordered.length <= READ_LIMIT &&
      ordered.every((c) => c.tags.every(([k, v]) => !/[=&]/.test(k) && !v.includes("&")));
    if (derived)
      return [
        ...doc(shapes[id].traits?.["smithy.api#documentation"]),
        "@derive(distilled.OneOf)",
        `pub enum ${name} {`,
        ...ordered.map((c) => {
          const told = [
            ...(c.tags.length
              ? [`has: ${str(c.tags.map(([k, v]) => `${k}=${v}`).join("&"))}`]
              : []),
            ...(c.values && c !== lastText ? ["known: true"] : []),
          ];
          return `    ${told.length ? `@distilled.OneOf(${told.join(", ")}) ` : ""}${c.variant}(${c.type})`;
        }),
        "}",
        "",
      ];
    const reads = (some: typeof ordered, found: (value: string) => string): string[] =>
      some.flatMap((c) => {
        const read = `try { return ${found(`.${c.variant}(std.Json.from_json_at<${c.type}>(bytes, mut at, depth)?)`)} } catch { std.json.Bad { .. } => { at = start } }`;
        const guards = [
          ...c.tags.map(([k, v]) => `distilled.field_is(bytes, start, ${str(k)}, ${str(v)})`),
          ...(c.values && c !== lastText
            ? [`distilled.text_is(bytes, start, [${c.values.map(str).join(", ")}])`]
            : []),
        ];
        return guards.length ? [`if ${guards.join(" && ")} {`, `    ${read}`, "}"] : [read];
      });
    const chunks =
      ordered.length > READ_LIMIT
        ? Array.from({ length: Math.ceil(ordered.length / READ_LIMIT) }, (_, i) =>
            ordered.slice(i * READ_LIMIT, (i + 1) * READ_LIMIT),
          )
        : [];
    return [
      ...doc(shapes[id].traits?.["smithy.api#documentation"]),
      `pub enum ${name} {`,
      ...cases.map((c) => `    ${c.variant}(${c.type})`),
      "}",
      "",
      ...chunks.flatMap((some, i) => [
        `priv fn ${name}.read_${i + 1}(bytes: [u8], mut at: u64, depth: u64) -> Option<${name}> {`,
        "    let start = at",
        ...reads(some, (value) => `.Some(${value})`).map((l) => `    ${l}`),
        "    .None",
        "}",
        "",
      ]),
      ...jsonImpl(
        name,
        [
          "match x {",
          ...cases.map(
            (c) => `    .${c.variant}(v) => std.Json.to_json<${c.type}>(v, mut out, mut at)`,
          ),
          "}",
        ],
        [
          "let start = at",
          ...(chunks.length
            ? chunks.map(
                (_, i) => `if ${name}.read_${i + 1}(bytes, mut at, depth) is .Some(v) { return v }`,
              )
            : reads(ordered, (value) => value)),
          `fail std.json.Bad { at: start, field: .None, expected: ${str(name)}, found: .Other }`,
        ],
      ),
    ];
  };

  const emitted = new Map<string, string[] | Unsupported>();
  const emitType = (id: string): string[] | Unsupported => {
    let lines = emitted.get(id);
    if (lines === undefined) {
      try {
        const type = shapes[id].type;
        lines =
          type === "structure"
            ? emitStruct(id)
            : type === "enum"
              ? emitEnum(id)
              : type === "union"
                ? emitUnion(id)
                : (typeRef(id), []);
      } catch (e) {
        if (!(e instanceof Unsupported)) throw e;
        lines = e;
      }
      emitted.set(id, lines);
    }
    return lines;
  };

  // ---- Operations' own errors ----
  interface ErrorField {
    readonly member: string;
    readonly name: string;
    readonly wire: string;
    readonly type: string;
    readonly header: boolean;
    readonly doc: string | undefined;
  }
  const errorFieldCache = new Map<string, ErrorField[]>();
  /** What an error says besides its message and its code. */
  const errorFields = (id: string): ErrorField[] => {
    const cached = errorFieldCache.get(id);
    if (cached) return cached;
    const names = new Names();
    for (const taken of ["message", "code", "response"]) names.take(taken);
    const out: ErrorField[] = [];
    for (const [member, m] of Object.entries<any>(shapes[id]?.members ?? {})) {
      if (OWN_ERROR_FIELDS.has(member.toLowerCase())) continue;
      const traits: Traits = m.traits ?? {};
      const header = has(traits, "httpHeader");
      try {
        const type =
          shapes[m.target]?.type === "enum" && (xml || header) ? "str" : typeRef(m.target);
        const plain = ["str", "i64", "f64", "bool", "distilled.Secret"].includes(type);
        // An XML error is read as text, and a header is.
        if (!plain && (xml || header || type.includes("Vec<u8>"))) continue;
        if (!plain)
          for (const inner of reachableFrom(shapes, [m.target]))
            if (emitType(inner) instanceof Unsupported) refuse("a type of an error's");
        out.push({
          member,
          name: names.take(ident(member)),
          wire: header
            ? String(traits["smithy.api#httpHeader"])
            : ((xml ? traitOf(traits, "xmlName") : undefined) ??
              smithyWireName(traits, member, "other")),
          type,
          header,
          doc: traits["smithy.api#documentation"],
        });
      } catch (e) {
        if (!(e instanceof Unsupported)) throw e;
      }
    }
    errorFieldCache.set(id, out);
    return out;
  };
  /** Whether what an error says is not to be shown. */
  const hidden = (id: string): boolean =>
    Object.entries<any>(shapes[id]?.members ?? {}).some(
      ([member, m]) =>
        member.toLowerCase() === "message" &&
        (has(m.traits, "sensitive") || has(shapes[m.target]?.traits, "sensitive")),
    );
  const opErrors = new Map<string, BloodServiceError>();
  const opError = (id: string): BloodServiceError | undefined => {
    const cached = opErrors.get(id);
    if (cached) return cached;
    const traits: Traits = shapes[id]?.traits ?? {};
    const status = traits["smithy.api#httpError"];
    /** An error carved out of another by what its message says. */
    const synthetic = traitOf(traits, "synthetic") as
      | { from: string; message: NonNullable<ErrorMatcher["message"]> }
      | undefined;
    const matchers: BloodMatcher[] =
      aws !== undefined
        ? synthetic
          ? [
              {
                codeName: synthetic.from,
                message: synthetic.message,
                rank: typeof synthetic.message === "string" ? 8 : 7,
              },
            ]
          : [
              { codeName: local(id) },
              ...[traitOf(traits, "awsQueryError")?.code, traitOf(traits, "error")?.code]
                .filter((c): c is string => typeof c === "string" && c !== local(id))
                .map((codeName) => ({ codeName })),
            ]
        : (traitOf(traits, "errorMatchers") ?? (typeof status === "number" ? [{ status }] : []));
    if (matchers.length === 0) return undefined;
    const categories = errorCategories(traits);
    const throttling = categories.includes("ThrottlingError");
    const error: BloodServiceError = {
      name: typeName(id),
      matchers,
      categories,
      throttling,
      transient:
        throttling || categories.some((c) => c === "RetryableError" || c === "NetworkError"),
    };
    opErrors.set(id, error);
    return error;
  };

  // ---- Operations ----

  const isScalar = (type: string): boolean =>
    type === "i64" || type === "f64" || type === "bool" || type === "std.json.Number";

  /** A value as text, for a label, a header or a form part. */
  const text = (f: { readonly target: string; readonly inner: string }, value: string): string => {
    if (f.inner === "str") return value;
    if (f.inner === "distilled.Secret") return `"\${${value}.expose()}"`;
    if (shapes[f.target]?.type === "enum") return `${value}.to_str()`;
    if (f.inner === "std.json.Number") return `distilled.encode(${value})`;
    if (target.wire?.digits && f.inner === "bool") return `"\${distilled.digit(${value})}"`;
    if (f.inner === "f64") return `distilled.num_text(${value})`;
    if (isScalar(f.inner)) return `"\${${value}}"`;
    return refuse(`${local(f.target)} has no text form`);
  };

  /** `use` on the member's value, when it has one. */
  const present = (f: Field, use: (value: string) => string[]): string[] =>
    f.kind === "plain"
      ? use(`req.${f.name}`)
      : [
          `    if req.${f.name} is .${f.kind === "patch" ? "Set" : "Some"}(v) {`,
          ...use("v").map((l) => `    ${l}`),
          "    }",
        ];

  // ---- Storage's XML (Azure), as the table `azure.xml_document` reads ----
  const xmlTable: Record<string, { m: string[][]; open?: true }> = {};
  const xmlKind = (id: string): string => {
    const def = shapes[id];
    if (def?.type === "list" || def?.type === "set") return `[]${xmlKind(def.member.target)}`;
    if (def?.type === "structure") return xmlShape(id);
    if (def?.type === "map" || def?.type === "union" || def?.type === "document") return "{}";
    const type = typeRef(id);
    return type === "i64" || type === "f64" ? "n" : type === "bool" ? "b" : "s";
  };
  /** Adds a type to the table, and returns its name there. */
  const xmlShape = (id: string): string => {
    const name = typeName(id);
    if (xmlTable[name]) return name;
    const m: string[][] = [];
    xmlTable[name] = {
      m,
      ...(has(shapes[id].traits, "additionalProperties") ? { open: true as const } : {}),
    };
    for (const f of fieldsOf(id)) {
      if (f.binding !== "body") continue;
      const kind = xmlKind(f.target);
      const how = has(f.traits, "xmlAttribute")
        ? "a"
        : has(f.traits, "xmlText")
          ? "t"
          : kind.startsWith("[]")
            ? has(f.traits, "xmlFlattened")
              ? "f"
              : "w"
            : "e";
      const item = traitOf(f.traits, "xmlItemName");
      m.push([
        f.wire,
        String(traitOf(f.traits, "xmlName") ?? f.wire),
        how,
        kind,
        ...(item ? [String(item)] : []),
      ]);
    }
    return name;
  };

  /** Statements that fill the labels of a second path, a file's. */
  const mediaLabels = (path: string, labels: readonly Field[]): string[] => {
    const out: string[] = [];
    const parts = path.split(/\{([^}]+)\}/);
    for (let i = 1; i < parts.length; i += 2) {
      const label = parts[i].replace(/^\+|\+$/g, "");
      const f =
        labels.find((l) => l.member === label || l.wire === label) ??
        refuse(`no member for the label ${label}`);
      out.push(
        ...present(f, (v) => [
          `    distilled.push_${/^\+|\+$/.test(parts[i]) ? "greedy_" : ""}label(mut media_target, ${str(f.member)}, ${text(f, v)})?`,
        ]),
      );
      if (parts[i + 1]) out.push(`    media_target.push(${str(parts[i + 1])})`);
    }
    return out;
  };

  const functions = new Names();
  /** The constants of a service, whose names its types share. */
  const specNames = new Names(["API", "XML", "RULES"]);
  /** The function that walks each operation's pages. */
  const walks = new Map<string, string>();
  /** Operations that can fail for reasons of their own, before they are sent. */
  const unsure = new Set<string>();
  /** Operations that hand what arrives to a function. */
  const callbacks = new Set<string>();
  /** Those whose callback takes bytes, which are borrowed. */
  const downloads = new Set<string>();
  const functionNames = new Map(
    all.map((op) => {
      const full = snake(local(op.id));
      // Blood takes 128 bytes, and `_pages` or `_match` can follow.
      const raw = full.length > 100 ? `${full.slice(0, 60)}${full.slice(-40)}` : full;
      return [op.id, functions.take(KEYWORDS.has(raw) ? `${raw}_op` : raw)] as const;
    }),
  );

  /** Where a type holds times and bytes, which CBOR tells from numbers and text. */
  const marked = (id: string): { times: string[]; blobs: string[] } => {
    const times: string[] = [];
    const blobs: string[] = [];
    const walk = (at: string, path: string[], inside: readonly string[]): void => {
      const def = shapes[at];
      if (at === "smithy.api#Timestamp" || def?.type === "timestamp") times.push(path.join("/"));
      else if (at === "smithy.api#Blob" || def?.type === "blob") blobs.push(path.join("/"));
      // A type that holds itself is marked two levels deep.
      else if (def && inside.filter((x) => x === at).length < 2) {
        const next = [...inside, at];
        if (def.type === "structure" || def.type === "union")
          for (const [name, m] of Object.entries<any>(def.members ?? {}))
            walk(m.target, [...path, traitOf(m.traits, "jsonName") ?? name], next);
        else if (def.member) walk(def.member.target, [...path, "*"], next);
        else if (def.value) walk(def.value.target, [...path, "*"], next);
      }
    };
    walk(id, [], []);
    return { times, blobs };
  };

  /** The service's facts, once an operation has shown them. */
  let described: any;
  /** The constants that say what the service's operations share, by how their failures are worded. */
  const apis = new Map<string, string>();
  const apiFor = (place: string): string => {
    // `slack.public_endpoint()` answers in `slack.PUBLIC_WORDS`.
    const [, fn] = /[a-z_0-9]+\.([a-z_0-9]*?)_?endpoint(?:_[a-z_]+)?\(/.exec(place) ?? [];
    const own = fn ? `${fn.toUpperCase()}_WORDS` : undefined;
    const words = aws ? awsWords(aws) : own && target.words?.has(own) ? q(own) : q("WORDS");
    let name = apis.get(words);
    if (name === undefined) {
      name = apis.size === 0 ? "API" : `${own ? own.replace(/_WORDS$/, "") : "OTHER"}_API`;
      apis.set(words, name);
    }
    return name;
  };
  /** What every operation of the service records and sends, whatever is called. */
  const describe = (): string[] => {
    const pairs = (of: Record<string, unknown> | undefined): string =>
      Object.entries(of ?? {})
        .map(([from, to]) => `(${str(from)}, ${str(String(to))})`)
        .join(", ");
    const seen = new Set<string>();
    const headers = ((described?.responseHeaders ?? []) as any[]).filter(
      (h) => !seen.has(h.header) && seen.add(h.header),
    );
    return [...apis].flatMap(([words, name]) => [
      "/// What the operations share: how their spans are sent on, the errors any of them can return,",
      "/// and how a failure is worded.",
      `priv const ${name}: Vec<distilled.Api> = [.{`,
      `    system: ${str(described?.system ?? target.system)}`,
      ...(described === undefined || described.propagation === "w3c"
        ? []
        : [`    propagation: .${described.propagation === "xray" ? "Xray" : "Off"}`]),
      ...(headers.length
        ? [
            `    response_headers: [${headers.map((h) => `(${str(h.header)}, ${str(h.name)})`).join(", ")}]`,
          ]
        : []),
      ...(described?.hosts?.length
        ? [
            `    hosts: [${(described.hosts as any[])
              .map(
                (h) =>
                  `distilled.HostRule { suffix: ${str(h.suffix)}${h.hostLabel ? `, host_label: .Some(${str(h.hostLabel)})` : ""}${h.copy ? `, copies: [${pairs(h.copy)}]` : ""}${
                    h.attributes
                      ? `, attributes: [${Object.entries(h.attributes)
                          .map(([k, v]) => `(${str(k)}, .Str(${str(String(v))}))`)
                          .join(", ")}]`
                      : ""
                  } }`,
              )
              .join(", ")}]`,
          ]
        : []),
      `    rules: ${q("API_RULES")}`,
      `    dialect: ${words}`,
      "}]",
      "",
    ]);
  };

  /** Whether what a member holds is a secret, whatever its type. */
  const isHidden = (m: any): boolean =>
    has(m?.traits, "sensitive") || has(shapes[m?.target]?.traits, "sensitive");
  /**
   * The names, as they are sent, of the members that hold a secret in a value of this type. A list
   * or a map of secrets is hidden whole.
   */
  const hiddenIn = (root: string): string[] => {
    const names = new Set<string>();
    const seen = new Set<string>();
    const visit = (id: string): void => {
      const def = shapes[id];
      if (def === undefined || seen.has(id)) return;
      seen.add(id);
      if (def.type === "structure") {
        for (const f of fieldsOf(id)) {
          const held = shapes[f.target];
          const each = held?.member ?? held?.value;
          if (
            f.inner.includes("distilled.Secret") ||
            isHidden({ traits: f.traits, target: f.target }) ||
            (each && isHidden(each))
          )
            names.add(f.binding === "payload" ? "*" : f.wire);
          else visit(f.target);
        }
      } else if (def.type === "union") {
        for (const [member, m] of Object.entries<any>(def.members ?? {})) {
          if (isHidden(m)) names.add(String(traitOf(m.traits, "jsonName") ?? member));
          else visit(m.target);
        }
      } else for (const part of [def.member, def.value]) if (part) visit(part.target);
    };
    visit(root);
    return names.has("*") ? ["*"] : [...names].sort();
  };
  const hiddenOf = new Map<string, string[]>();
  const hiddenNames = (id: string): string[] => {
    let names = hiddenOf.get(id);
    if (names === undefined) {
      try {
        names = hiddenIn(id);
      } catch (e) {
        if (!(e instanceof Unsupported)) throw e;
        names = ["*"];
      }
      hiddenOf.set(id, names);
    }
    return names;
  };
  /** What a debug log can show of a call that its body doesn't say, and what it must not. */
  const tellOf = (
    op: OpEntry,
    fields: readonly Field[],
    output: string,
    /** Whether the body won't have said a member: it is sent elsewhere, later, or not at all. */
    unsaid: (f: Field) => boolean,
  ): { told: string[]; facts: string[] } => {
    const beside = new Set<Binding>(["label", "query", "header", "host", "prefix", "params"]);
    const told = fields
      .filter((f) => beside.has(f.binding) || unsaid(f))
      .map((f) => {
        const at = `req.${f.name}`;
        const given = f.kind === "plain" ? "true" : `${at} is .Some(_)`;
        if (
          f.inner.includes("distilled.Secret") ||
          isHidden({ traits: f.traits, target: f.target })
        )
          return `(${str(f.wire)}, distilled.told_secret(${given}))`;
        // An XML service's types have no JSON, and bytes are not worth reading.
        const nested = reachableFrom(shapes, [f.target]);
        const json =
          !/Vec<u8>|distilled\./.test(f.inner) &&
          !f.inner.includes(`${target.root}.`) &&
          !(xml && [...nested].some((id) => /structure|union/.test(shapes[id].type)));
        if (!json || f.kind === "patch") return undefined;
        return `(${str(f.wire)}, ${f.kind === "plain" ? "distilled.to_value" : "distilled.told"}(${at}))`;
      })
      .filter((x) => x !== undefined);
    const headers = fieldsOf(output)
      .filter((f) => f.binding === "header")
      .map((f) => `(${str(f.wire)}, ${str(f.wire.toLowerCase())})`);
    const sent = hiddenNames(io.get(op.id)!.input);
    const graphql: BloodGraphQL | undefined = traitOf(op.def.traits ?? {}, "graphql");
    const answered = graphql?.secrets ?? hiddenNames(output);
    return {
      told,
      facts: [
        `hidden_in: [${sent.map(str).join(", ")}]`,
        `hidden_out: [${answered.map(str).join(", ")}]`,
        ...(headers.length ? [`headers_out: [${headers.join(", ")}]`] : []),
      ],
    };
  };

  const emitOperation = (op: OpEntry): string[] => {
    const { input, output } = io.get(op.id)!;
    const name = functionNames.get(op.id)!;
    const traits: Traits = op.def.traits ?? {};
    for (const key of Object.keys(traits)) {
      const known = key.slice(key.indexOf("#") + 1);
      if (!OPERATION_TRAITS.has(known)) refuse(`the operation trait ${key}`);
    }
    const action = traitOf(traits, "action") as
      | { service: string; version: string; action: string }
      | undefined;
    const rpc =
      action !== undefined ||
      (aws !== undefined && !["restJson1", "restXml"].includes(aws.protocol));
    const http: any = rpc
      ? {
          method: "POST",
          uri:
            aws?.protocol === "rpcv2Cbor" ? `/service/${aws.name}/operation/${local(op.id)}` : "/",
        }
      : (traits["smithy.api#http"] ?? refuse("no HTTP binding"));
    for (const key of Object.keys(http))
      if (!HTTP_KEYS.has(key)) refuse(`an HTTP binding with ${key}`);
    const auth = traits["smithy.api#auth"];
    const anonymous =
      target.endpointOf?.(local(op.id), String(http.uri), http.server) === undefined &&
      (target.anonymous === true || (Array.isArray(auth) && auth.length === 0));
    const special = target.endpointOf?.(local(op.id), String(http.uri), http.server);
    const at: string | undefined =
      traitOf(traits, "baseUrl") ?? http.baseUrl ?? model.metadata?.baseUrl;
    /** What a plain call of an operation that also streams must not ask for. */
    const streamWhen = traitOf(traits, "streamWhen") as
      | { input: Record<string, unknown>; items: string }
      | undefined;
    const fields = fieldsOf(input);
    const paginated = traits["smithy.api#paginated"] && {
      ...serviceTraits["smithy.api#paginated"],
      ...traits["smithy.api#paginated"],
    };
    /** The member that holds the URL of the page to ask for. It is never sent. */
    const nextLink = fields.find(
      (f) => f.member === (http.nextLink ?? "nextLink") && f.member === paginated?.inputToken,
    );
    const plainName = (f: Field): string => f.name.replace(/^r#/, "");
    const by = (b: Binding): Field[] =>
      fields.filter(
        (f) => f.binding === b && f !== nextLink && !special?.params.includes(plainName(f)),
      );
    const labels = by("label");
    const payload = by("payload")[0];
    const bodyFields = [...by("body"), ...by("file")];
    // The payload stands in for the members when it is given (a Kubernetes JSON patch).
    if (payload && bodyFields.length && payload.kind !== "option")
      refuse("a required payload beside body members");
    const contentType: string | undefined = http.contentType;
    const multipart = contentType === "multipart" || by("file").length > 0;
    const form = contentType === "form-urlencoded";

    // ---- Path ----
    const body: string[] = [];
    // Google's paths come without their first slash.
    const [path, fixedQuery] = String(http.uri)
      .replace(/^(?!\/)/, "/")
      .split("?");
    const parts = path.split(/\{([^}]+)\}/);
    let linkQuery = false;
    body.push(`    let target: str = ${str(parts[0])}`);
    for (let i = 1; i < parts.length; i += 2) {
      // Smithy's `{key+}` and a URI template's `{+name}` both keep the slashes.
      const greedy = /^\+|\+$/.test(parts[i]);
      const label = parts[i].replace(/^\+|\+$/g, "");
      const f =
        labels.find((l) => l.member === label || l.wire === label) ??
        refuse(`no member for the label ${label}`);
      if (greedy && http.tokenExchange === "acr") {
        body.push(
          `    let (link, link_query) = azure.upload_link(req.${f.name})`,
          `    distilled.push_greedy_label(mut target, ${str(f.member)}, link)?`,
        );
        linkQuery = true;
        if (parts[i + 1]) body.push(`    target.push(${str(parts[i + 1])})`);
        continue;
      }
      if (target.root === "azure" && !f.required && f.member === "subscriptionId") {
        body.push(
          `    distilled.push_label(mut target, "subscriptionId", req.${f.name} ?? azure.subscription())?`,
        );
        if (parts[i + 1]) body.push(`    target.push(${str(parts[i + 1])})`);
        continue;
      }
      const usual = target.labelDefaults?.[f.member];
      if (usual && !f.required) {
        body.push(
          `    let named_${label}: str = if req.${f.name} is .Some(v) { "\${${text(f, "v")}}" } else { ${usual} }`,
          `    distilled.push_label(mut target, ${str(f.member)}, named_${label})?`,
        );
        if (parts[i + 1]) body.push(`    target.push(${str(parts[i + 1])})`);
        continue;
      }
      const push = (value: string): string =>
        `    distilled.push_${greedy ? "greedy_" : ""}label(mut target, ${str(f.member)}, ${text(f, value)}${f.required ? "" : ", true"})?`;
      body.push(...present(f, (v) => [push(v)]));
      if (parts[i + 1]) body.push(`    target.push(${str(parts[i + 1])})`);
    }
    if (fixedQuery) body.push(`    target.push(${str(`?${fixedQuery}`)})`);

    // ---- Query ----
    const restli = has(shapes[op.id]?.traits, "restliMethod") || target.root === "linkedin";
    for (const f of by("query")) {
      if (restli) {
        body.push(
          ...present(f, (v) => [
            `    linkedin.push_query(mut target, ${str(f.wire)}, distilled.to_value(${v}))`,
          ]),
        );
        continue;
      }
      const def = shapes[f.target];
      const element = def?.type === "list" || def?.type === "set" ? def.member.target : undefined;
      const wire = str(f.wire);
      const push = (value: string): string =>
        `    distilled.push_query(mut target, ${wire}, ${value})`;
      const simple = (id: string): boolean => {
        const type = typeRef(id);
        if (type === "distilled.Secret") return true;
        return type === "str" || isScalar(type) || shapes[id]?.type === "enum";
      };
      body.push(
        ...present(f, (value) => {
          if (element === undefined && (f.inner === "distilled.Secret" || simple(f.target))) {
            return [push(text(f, value))];
          }
          if (target.wire?.jsonQuery && !has(f.traits, "commaDelimited")) {
            return [push(`distilled.encode(${value})`)];
          }
          if (target.wire?.brackets) {
            return [
              `    distilled.push_query_value(mut target, ${wire}, distilled.to_value(${value}), .Brackets)`,
            ];
          }
          if (element !== undefined && simple(element)) {
            // An item that can be null is sent only when it is not.
            const maybe = has(def.member.traits, "nullable");
            const each = (use: (item: string) => string): string =>
              maybe
                ? `    for item in ${value} { if item is .Some(i) { ${use("i")} } }`
                : `    for item in ${value} { ${use("item")} }`;
            const as = (item: string): string =>
              text({ target: element, inner: typeRef(element) }, item);
            return has(f.traits, "commaDelimited") || target.wire?.flat
              ? [
                  "    let parts: Vec<str> = []",
                  each(
                    (item) =>
                      `parts.push(${as(item)}${typeRef(element) === "str" ? ".clone()" : ""})`,
                  ),
                  `    if parts.len() > 0 { distilled.push_query(mut target, ${wire}, std.text.join(parts, ",")) }`,
                ]
              : [each((item) => push(as(item)).trim())];
          }
          if (target.wire?.flat) return [push(`distilled.flat_text(distilled.to_value(${value}))`)];
          const base = has(f.traits, "queryParams") && !has(f.traits, "deepQuery") ? '""' : wire;
          const style = has(f.traits, "deepObject") ? ".Brackets" : ".Dotted";
          return [
            `    distilled.push_query_value(mut target, ${base}, distilled.to_value(${value}), ${style})`,
          ];
        }),
      );
    }

    // Constants of the operation: `restype=container`, or a bare `acl`.
    const constants = Object.entries<string>(http.query ?? {}).map(([k, v]) =>
      v === "" ? encodeURIComponent(k) : `${k}=${encodeURIComponent(v)}`,
    );
    if (constants.length) {
      body.push(
        `    target.push(if target.contains("?") { "&" } else { "?" })`,
        `    target.push(${str(constants.join("&"))})`,
      );
    }
    if (http.rawDownload === true) body.push('    distilled.push_query(mut target, "dl", "1")');
    if (http.apiVersion !== undefined && http.apiVersionHeader === undefined) {
      body.push(
        `    distilled.push_query(mut target, "api-version", ${str(String(http.apiVersion))})`,
      );
    }
    for (const f of by("params")) {
      if (f.inner === "Map<str, Vec<str>>") {
        body.push(
          ...present(f, (v) => [
            `    for key in ${v}.keys_view() {`,
            `        if ${v}.get_view(key) is .Some(values) { for i in 0..values.len() { distilled.push_query(mut target, key, values[i]) } }`,
            "    }",
          ]),
        );
        continue;
      }
      if (f.inner !== "Map<str, str>") refuse(`query parameters of type ${f.inner}`);
      body.push(
        ...present(f, (v) => [
          `    for key in ${v}.keys_view() {`,
          `        if ${v}.get_view(key) is .Some(value) { distilled.push_query(mut target, key, value) }`,
          "    }",
        ]),
      );
    }

    // ---- Host ----
    const hostLines: string[] = [];
    const prefix: string | undefined = traits["smithy.api#endpoint"]?.hostPrefix;
    if (prefix) {
      const pieces = prefix.split(/\{([^}]+)\}/);
      hostLines.push(`    let prefix: str = ${str(pieces[0])}`);
      for (let i = 1; i < pieces.length; i += 2) {
        const f =
          fields.find((x) => x.member === pieces[i]) ??
          refuse(`no member for the host label ${pieces[i]}`);
        hostLines.push(
          ...present(f, (v) => [
            `    distilled.check_host_label(${str(f.member)}, ${v})?`,
            `    prefix.push(${v})`,
          ]),
        );
        if (pieces[i + 1]) hostLines.push(`    prefix.push(${str(pieces[i + 1])})`);
      }
      hostLines.push("    distilled.prefix_host(mut to, prefix)");
    }

    // Azure's data planes: `{vaultBaseUrl}`, `https://{name}.example.net/{part}`.
    /** Statements that fill the host, before the endpoint is known. */
    const planeLines: string[] = [];
    let plane: string | undefined;
    if (typeof http.host === "string") {
      const pieces = http.host.split(/\{([^}]+)\}/);
      planeLines.push(`    let base: str = ${str(pieces[0])}`);
      for (let i = 1; i < pieces.length; i += 2) {
        const f =
          fields.find((x) => x.member === pieces[i]) ??
          refuse(`no member for the host label ${pieces[i]}`);
        const usual: string = str(String(http.hostDefaults?.[pieces[i]] ?? ""));
        const value =
          f.kind === "plain"
            ? text(f, `req.${f.name}`)
            : f.inner === "str"
              ? `req.${f.name} ?? ${usual}`
              : `if req.${f.name} is .Some(v) { ${text(f, "v")} } else { ${usual} }`;
        planeLines.push(
          `    azure.push_host(mut base, ${str(f.member)}, ${value}, ${http.hostRaw?.includes(pieces[i]) === true})?`,
        );
        if (pieces[i + 1]) planeLines.push(`    base.push(${str(pieces[i + 1])})`);
      }
      const sas = http.apiVersionHeader === "x-ms-version" && http.hostRaw !== undefined;
      if (sas) {
        planeLines.push("    let sas = azure.take_sas(mut base)");
        body.push("    azure.push_raw_query(mut target, sas)");
      }
      if (linkQuery) body.push("    azure.push_raw_query(mut target, link_query)");
      const audience = anonymous ? "" : (http.audience ?? refuse("no token audience is known"));
      if (http.tokenExchange === "acr" && !String(http.uri).startsWith("/oauth2/")) {
        plane = `azure.registry_endpoint(base, ${registryScopes(http, fields, linkQuery)})?`;
        const from = fields.find((f) => f.member === "from" && f.inner === "str");
        if (from && String(http.uri).startsWith("/v2/")) {
          planeLines.push(
            `    let scopes: Vec<str> = ${registryScopes(http, fields, linkQuery)}`,
            ...present(from, (v) => [`    scopes.push("repository:\${${v}}:pull")`]),
          );
          plane = "azure.registry_endpoint(base, scopes)?";
        }
      } else {
        const options = [
          `audience: ${str(String(audience))}`,
          ...(http.audienceByHost
            ? [
                `by_host: [${Object.entries(http.audienceByHost)
                  .map(([k, v]) => `(${str(k)}, ${str(String(v))})`)
                  .join(", ")}]`,
              ]
            : []),
          ...(http.authScheme === "cosmos-aad" ? ["cosmos: true"] : []),
          ...(http.apiVersionHeader === "x-ms-version" ? ["dated: true"] : []),
          ...(sas ? ['presigned: sas != ""'] : []),
        ];
        plane = `azure.plane_endpoint(base, azure.Plane { ${options.join(", ")} })?`;
      }
    }

    // The whole base URL of an operation served elsewhere, `https://{stream_id}.example.com`.
    const host: unknown = traitOf(traits, "host");
    if (typeof host === "string") {
      const pieces = host.split(/\{([^}]+)\}/);
      hostLines.push(`    let base: str = ${str(pieces[0])}`);
      for (let i = 1; i < pieces.length; i += 2) {
        const f = labels.find((l) => l.wire === pieces[i] || l.member === pieces[i]);
        if (!f?.required) return refuse(`no required member for the host label ${pieces[i]}`);
        hostLines.push(
          `    distilled.check_host_label(${str(f.member)}, req.${f.name})?`,
          `    base.push(req.${f.name})`,
          `    base.push(${str(pieces[i + 1])})`,
        );
      }
      hostLines.push("    to.base_url = move base");
    } else if (host !== undefined) refuse("a host that is not a URL");

    // ---- Headers ----
    const headerLines: string[] = [];
    for (const [name, value] of Object.entries<string>(http.headers ?? {}))
      headerLines.push(`    headers.push((${str(name)}, ${str(value)}))`);
    if (http.apiVersionHeader !== undefined)
      headerLines.push(
        `    headers.push((${str(http.apiVersionHeader)}, ${str(String(http.apiVersion))}))`,
      );
    if (action) {
      headerLines.push(
        `    headers.push(("X-TC-Action", ${str(action.action)}))`,
        `    headers.push(("X-TC-Version", ${str(action.version)}))`,
      );
    }
    if (aws?.protocol.startsWith("awsJson")) {
      headerLines.push(`    headers.push(("X-Amz-Target", ${str(`${aws.name}.${local(op.id)}`)}))`);
      if (aws.queryCompatible) headerLines.push('    headers.push(("x-amzn-query-mode", "true"))');
    }
    if (has(traits, "restliMethod")) {
      headerLines.push(
        `    headers.push(("X-RestLi-Method", ${str(String(traitOf(traits, "restliMethod")))}))`,
      );
    }
    for (const f of by("prefix")) {
      if (f.inner !== "Map<str, str>") refuse(`prefixed headers of type ${f.inner}`);
      const start = str(String(traitOf(f.traits, "httpPrefixHeaders")));
      headerLines.push(
        ...present(f, (v) => [
          `    for key in ${v}.keys_view() {`,
          `        if ${v}.get_view(key) is .Some(value) { headers.push(("\${${start.length > 2 ? start : '""'}}$key", "$value")) }`,
          "    }",
        ]),
      );
    }
    let random = false;
    let ownContentType = false;
    for (const f of by("header")) {
      const wire = str(f.wire);
      if (f.wire.toLowerCase() === "content-type") ownContentType = true;
      const def = shapes[f.target];
      if (has(f.traits, "idempotencyToken") && f.kind !== "plain" && f.inner === "str") {
        random = true;
        headerLines.push(`    headers.push((${wire}, distilled.idempotency_key(req.${f.name})?))`);
        continue;
      }
      const usual = target.headerDefaults?.[f.wire.toLowerCase()];
      if (usual && f.kind === "option") {
        const from = fields.find((x) => x.wire === usual.from);
        const named =
          from === undefined
            ? ".None"
            : from.kind === "patch"
              ? `match req.${from.name} { .Set { value } => .Some(value.clone()), _ => .None }`
              : from.kind === "option"
                ? `req.${from.name}.clone()`
                : `.Some(req.${from.name}.clone())`;
        headerLines.push(
          `    let named: Option<str> = ${named}`,
          `    let picked: Option<str> = if req.${f.name} is .Some(_) { req.${f.name}.clone() } else { ${usual.fn}(named)? }`,
          `    if picked is .Some(v) { headers.push((${wire}, v.clone())) }`,
        );
        continue;
      }
      headerLines.push(
        ...present(f, (v) => {
          if (has(f.traits, "jsonHeader"))
            return [`    headers.push((${wire}, distilled.encode(${v})))`];
          // A header of a media type of its own is sent as base64.
          if (
            aws &&
            f.inner === "str" &&
            (has(f.traits, "mediaType") || has(def?.traits, "mediaType"))
          )
            return [
              `    headers.push((${wire}, std.enc.base64_str(std.bytes.of_str(${v}), .Standard)))`,
            ];
          if (def?.type === "list" || def?.type === "set") {
            const inner = typeRef(def.member.target);
            const item = text({ target: def.member.target, inner }, "item");
            return [
              "    let parts: Vec<str> = []",
              `    for item in ${v} { parts.push(${item}${inner === "str" ? ".clone()" : ""}) }`,
              `    headers.push((${wire}, std.text.join(parts, "${aws ? ", " : ","}")))`,
            ];
          }
          const own =
            f.inner === "str" ? ".clone()" : f.inner === "distilled.Secret" ? ".clone()" : "";
          return [`    headers.push((${wire}, ${text(f, v)}${own}))`];
        }),
      );
    }

    // ---- Body ----
    const bodyless = ["GET", "HEAD"].includes(http.method);
    const bodyLines: string[] = [];
    let bodyExpr = "";
    const mediaType: string | undefined =
      http.jsonContentType ??
      http.bodyMediaType ??
      (contentType && !multipart && !form ? contentType : undefined);
    const say = (type: string): void => {
      if (!ownContentType) headerLines.push(`    headers.push(("Content-Type", ${type}))`);
    };
    if (aws?.protocol === "awsQuery" || aws?.protocol === "ec2Query") {
      say('"application/x-www-form-urlencoded"');
      bodyLines.push(
        `    let out: str = ${str(`Action=${local(op.id)}&Version=${aws.version}`)}`,
        ...bodyFields.map((f) => `    ${pushQuery(f, "req", "")}`),
      );
      bodyExpr = "http.ClientBody.Text { data: out }";
    } else if (
      aws?.protocol === "restXml" &&
      (bodyFields.length || (payload && payload.inner !== "Vec<u8>" && payload.inner !== "str"))
    ) {
      say('"application/xml"');
      const ns = aws.xmlns ? ` xmlns="${aws.xmlns}"` : "";
      if (payload) {
        const root =
          traitOf(payload.traits, "xmlName") ??
          traitOf(shapes[payload.target].traits, "xmlName") ??
          local(payload.target);
        bodyLines.push(
          '    let out: str = ""',
          ...present(payload, (v) => [
            `    out.push(${str(`<${root}${ns}>`)})`,
            `    aws.ToXml.write<${payload.inner}>(${v}, mut out)`,
            `    out.push(${str(`</${root}>`)})`,
          ]),
        );
      } else {
        const root = traitOf(shapes[input].traits, "xmlName") ?? local(input);
        bodyLines.push(
          `    let out: str = ${str(`<${root}${ns}>`)}`,
          ...bodyFields.map((f) => `    ${writeXml(f, "req")}`),
          `    out.push(${str(`</${root}>`)})`,
        );
      }
      bodyExpr = "http.ClientBody.Text { data: out }";
    } else if (http.xmlRoot !== undefined) {
      say('"application/xml"');
      const kind = payload ? xmlKind(payload.target) : typeName(input);
      if (!payload) xmlShape(input);
      const item = payload ? traitOf(payload.traits, "xmlItemName") : undefined;
      if (payload) {
        bodyLines.push(
          '    let data: str = "null"',
          ...present(payload, (v) => [`    data = distilled.encode(${v})`]),
        );
      } else {
        bodyLines.push(
          "    let w = std.json.Writer.new()",
          "    w.begin_object()",
          ...bodyFields.map((f) => `    ${writeField(f, `req.${f.name}`)}`),
          "    w.end_object()",
          `    let data = ${finish(bodyFields)}`,
        );
      }
      bodyExpr = `azure.xml_document(${str(http.xmlRoot)}, ${str(kind)}, data, XML${item ? `, ${str(String(item))}` : ""})`;
    } else if (
      (http.storage === true || http.emptyBody === true) &&
      ["PUT", "POST", "PATCH"].includes(http.method) &&
      !payload
    ) {
      // A write without a payload says so: these services answer 411 without a length.
      bodyExpr = "http.ClientBody.Bytes { data: [] }";
    } else if (multipart) {
      random = true;
      bodyLines.push("    let form = distilled.Multipart.new()?");
      if (payload) {
        const kind = payload.inner;
        bodyLines.push(
          ...present(payload, (v) => [
            kind === "Vec<u8>"
              ? `    form.push_file("file", distilled.File { name: "file", data: ${v}.clone() })`
              : kind === "Vec<distilled.File>"
                ? `    for item in ${v} { form.push_file("file", item) }`
                : kind.startsWith("Map<")
                  ? `    distilled.push_parts(mut form, distilled.to_value(${v}))`
                  : refuse("a multipart payload"),
          ]),
        );
      }
      for (const f of payload ? [] : bodyFields) {
        const def = shapes[f.target];
        bodyLines.push(
          ...present(f, (v) => {
            if (f.inner === "distilled.File") return [`    form.push_file(${str(f.wire)}, ${v})`];
            if (f.inner === "Vec<u8>") {
              return [
                `    form.push_file(${str(f.wire)}, distilled.File { name: ${str(f.wire)}, data: ${v}.clone() })`,
              ];
            }
            if (f.inner === "Vec<Vec<u8>>") {
              return [
                `    for item in ${v} { form.push_file(${str(f.wire)}, distilled.File { name: ${str(f.wire)}, data: item.clone() }) }`,
              ];
            }
            const simple =
              f.inner === "str" ||
              f.inner === "distilled.Secret" ||
              isScalar(f.inner) ||
              def?.type === "enum";
            return [
              `    form.push(${str(f.wire)}, ${simple ? text(f, v) : `distilled.encode(${v})`})`,
            ];
          }),
        );
      }
      bodyLines.push("    let content_type = form.content_type()");
      headerLines.push('    headers.push(("Content-Type", content_type))');
      bodyExpr = "distilled.Multipart.finish(move form)";
    } else if (payload && !bodyFields.length) {
      const bytes = payload.inner === "Vec<u8>";
      if (isEvents(payload.target)) {
        say('"application/vnd.amazon.eventstream"');
        bodyLines.push(
          "    let data: Vec<u8> = []",
          ...present(payload, (v) => [
            `    for event in ${v} { data.push_bytes(distilled.write_message(event.message())) }`,
          ]),
        );
        bodyExpr = "http.ClientBody.Bytes { data }";
      } else {
        if (!bytes && hasBytes(payload.inner)) refuse("bytes inside a JSON payload");
        if (form) {
          say('"application/x-www-form-urlencoded"');
          bodyLines.push(
            '    let data: str = ""',
            ...present(payload, (v) => [`    data = distilled.form_body(distilled.encode(${v}))`]),
          );
          bodyExpr = "http.ClientBody.Text { data }";
        } else if (bytes) {
          if (mediaType) say(str(mediaType));
          bodyLines.push(
            "    let data: Vec<u8> = []",
            ...present(payload, (v) => [`    data = ${v}.clone()`]),
          );
          bodyExpr = "http.ClientBody.Bytes { data }";
        } else {
          // Text of a declared media type is the body as it is.
          const verbatim =
            payload.inner === "str" && (aws !== undefined || http.bodyMediaType !== undefined);
          const textType =
            aws && verbatim
              ? String(
                  traitOf(payload.traits, "mediaType") ??
                    traitOf(shapes[payload.target]?.traits ?? {}, "mediaType") ??
                    "text/plain",
                )
              : mediaType;
          if (textType) say(str(textType));
          bodyLines.push(
            '    let data: str = ""',
            ...present(payload, (v) => [
              `    data = ${verbatim ? `${v}.clone()` : `distilled.encode(${v})`}`,
            ]),
          );
          const empty =
            bodyless || verbatim || http.method === "DELETE" || target.root === "google"
              ? "http.ClientBody.Empty"
              : 'http.ClientBody.Json { data: "{}" }';
          bodyExpr = `if data.len() == 0 { ${empty} } else { http.ClientBody.${verbatim ? "Text" : "Json"} { data } }`;
        }
      }
    } else if (bodyFields.length) {
      if (bodyFields.some((f) => hasBytes(f.inner))) refuse("bytes inside a JSON body");
      const tokens = bodyFields
        .filter(
          (f) => has(f.traits, "idempotencyToken") && f.kind === "option" && f.inner === "str",
        )
        .slice(0, 1);
      if (tokens.length) {
        random = true;
        bodyLines.push(`    let token = distilled.idempotency_key(req.${tokens[0].name})?`);
      }
      bodyLines.push(
        "    let w = std.json.Writer.new()",
        "    w.begin_object()",
        ...bodyFields.flatMap((f) =>
          has(f.traits, "family")
            ? present(f, (v) => [
                `    for key in ${v}.keys_view() { if ${v}.get_view(key) is .Some(value) { w.field(key, value) } }`,
              ])
            : tokens.includes(f)
              ? [`    w.field_str(${str(f.wire)}, token)`]
              : target.wire?.digits && f.inner === "bool"
                ? present(f, (v) => [`    w.field(${str(f.wire)}, distilled.digit(${v}))`])
                : [`    ${writeField(f, `req.${f.name}`)}`],
        ),
        "    w.end_object()",
        `    let data = ${finish(bodyFields)}`,
        ...(payload ? present(payload, (v) => [`    data = distilled.encode(${v})`]) : []),
      );
      if (form) {
        say('"application/x-www-form-urlencoded"');
        bodyExpr = `http.ClientBody.Text { data: distilled.${target.wire?.flat ? "flat_" : ""}form_body(data) }`;
      } else {
        if (mediaType) say(str(mediaType));
        bodyExpr =
          bodyless || http.method === "DELETE" || target.root === "google"
            ? 'if data == "{}" { http.ClientBody.Empty } else { http.ClientBody.Json { data } }'
            : "http.ClientBody.Json { data }";
      }
    }
    // A member that picks the host is still one of the body's to core, which then sends `{}`.
    const picks = fields.some(
      (f) =>
        f.binding === "host" || (f.binding === "body" && special?.params.includes(plainName(f))),
    );
    if (
      (picks || target.emptyJsonBody?.(local(op.id))) &&
      bodyExpr === "" &&
      !bodyless &&
      http.method !== "DELETE"
    )
      bodyExpr = 'http.ClientBody.Json { data: "{}" }';
    if (aws?.protocol === "rpcv2Cbor") {
      const unit = [undefined, "smithy.api#Unit"].includes(op.def.input?.target);
      if (!unit) {
        const { times, blobs } = marked(input);
        const types = `distilled.CborTypes { times: [${times.map(str).join(", ")}], blobs: [${blobs.map(str).join(", ")}] }`;
        bodyExpr = `distilled.cbor_body(${bodyExpr ? "data" : '"{}"'}, ${types})`;
        headerLines.push('    headers.push(("Content-Type", "application/cbor"))');
      }
      headerLines.push('    headers.push(("Smithy-Protocol", "rpc-v2-cbor"))');
      if (aws.queryCompatible) headerLines.push('    headers.push(("x-amzn-query-mode", "true"))');
    } else if (rpc && !xml && bodyExpr === "") bodyExpr = 'http.ClientBody.Json { data: "{}" }';
    if (action)
      headerLines.push('    headers.push(("Content-Type", "application/json; charset=utf-8"))');
    if (aws?.protocol.startsWith("awsJson")) {
      headerLines.push(
        `    headers.push(("Content-Type", "application/x-amz-json-${aws.protocol === "awsJson1_0" ? "1.0" : "1.1"}"))`,
      );
    }
    const zipped =
      bodyExpr !== "" &&
      aws !== undefined &&
      (traitOf(traits, "requestCompression")?.encodings ?? []).includes("gzip");
    const checksum = traitOf(traits, "httpChecksum");
    if ((checksum || has(traits, "httpChecksumRequired")) && bodyExpr !== "") {
      const always =
        has(traits, "httpChecksumRequired") || checksum?.requestChecksumRequired === true;
      headerLines.push(`    distilled.push_checksum(mut headers, content, ${always})`);
    }
    if (typeof http.accept === "string")
      headerLines.push(`    headers.push(("Accept", ${str(http.accept)}))`);
    // Blood's client has no MERGE. Table services take it on a POST that says so.
    if (http.method === "MERGE") headerLines.push('    headers.push(("X-HTTP-Method", "MERGE"))');
    const method = http.method === "MERGE" ? "Post" : upperFirst(String(http.method).toLowerCase());
    if (!["Get", "Head", "Post", "Put", "Patch", "Delete", "Options"].includes(method))
      refuse(`the method ${http.method}`);

    // ---- Output ----
    const out = fieldsOf(output);
    const outBody = out.filter((f) => !["header", "code", "prefix"].includes(f.binding));
    const outHeaders = out.filter((f) => ["header", "code", "prefix"].includes(f.binding));
    const outPayload =
      outBody.length === 1 && outBody[0].binding === "payload" ? outBody[0] : undefined;
    if (!outPayload && outBody.some((f) => f.binding !== "body"))
      if (!out.some((f) => isEvents(f.target))) refuse("a payload beside response members");
    const streaming = traitOf(traits, "serverStreaming") ?? traitOf(traits, "execFrames");
    const events = out.find((f) => isEvents(f.target));
    const download = outPayload?.inner === "Vec<u8>";
    if (!download && !events && outBody.some((f) => hasBytes(f.inner)))
      refuse("bytes inside a JSON response");
    const reader: string[] = [];
    let outType: string;
    const manyHeaders = outHeaders.filter((f) => f.binding === "header").length > 3;
    const readHeaders = (into: string): string[] => [
      ...(manyHeaders ? ["    let lengths = distilled.header_lengths(got.response)"] : []),
      ...outHeaders.map((f) => {
        if (f.binding === "code")
          return `    ${into}.${f.name} = .Some(got.response.status.to_i64())`;
        if (f.binding === "prefix") {
          if (f.inner !== "Map<str, str>") refuse(`prefixed headers of type ${f.inner}`);
          const all = `distilled.prefixed_headers(got.response, ${str(String(traitOf(f.traits, "httpPrefixHeaders")))})`;
          return `    ${into}.${f.name} = ${f.kind === "plain" ? all : `.Some(${all})`}`;
        }
        const value = manyHeaders
          ? `distilled.header_in(got.response, lengths, ${str(f.wire)})`
          : `got.response.header(${str(f.wire)})`;
        if (f.inner === "str") return `    ${into}.${f.name} = ${value}`;
        if (f.inner === "i64") return `    ${into}.${f.name} = distilled.header_int(${value})`;
        if (f.inner === "bool")
          return `    ${into}.${f.name} = if ${value} is .Some(h) { .Some(h == "true") } else { .None }`;
        if (shapes[f.target]?.type === "enum") {
          return `    ${into}.${f.name} = if ${value} is .Some(h) { .Some(${f.inner}.from_str(h)) } else { .None }`;
        }
        if (has(f.traits, "jsonHeader"))
          return `    ${into}.${f.name} = if ${value} is .Some(h) { (try std.json.decode<${f.inner}>(h)).ok() } else { .None }`;
        if (f.inner === "f64") return `    ${into}.${f.name} = distilled.header_float(${value})`;
        if (f.inner === "distilled.Secret")
          return `    ${into}.${f.name} = if ${value} is .Some(h) { .Some(distilled.Secret.new(h)) } else { .None }`;
        if (f.inner === "std.json.Value" || shapes[f.target]?.type === "structure")
          return `    ${into}.${f.name} = if ${value} is .Some(h) { (try std.json.decode<${f.inner}>(h)).ok() } else { .None }`;
        return refuse(`a response header of type ${f.inner}`);
      }),
    ];
    const steps = aws?.protocol === "awsQuery" ? [`${local(op.id)}Result`] : [];
    const response = "got.response";
    /** What reads the answer as a `type`, or fails. */
    const bodyOf = (type: string): string =>
      xml && type !== "str"
        ? has(traits, "s3UnwrappedXmlOutput")
          ? `aws.xml_unwrapped<${type}>(${response})`
          : `aws.xml_body<${type}>(${response}, [${steps.map(str).join(", ")}])`
        : type === "str" && target.root === "daytona_v2"
          ? `${response}.text()`
          : TEXT_BODIES[type]
            ? `got.${TEXT_BODIES[type]}()`
            : http.storage === true
              ? `distilled.Got.of(azure.from_xml(${response}, ${str(
                  xmlKind(outPayload ? outPayload.target : output),
                )}, XML)).read<${type}>()`
              : `got.read<${type}>()`;
    /** What a success is read with. It fails with `http.ClientError`, or is empty for no answer. */
    let read = "";
    if (download || events) {
      outType = "http.ClientHeaders";
    } else if (out.length === 0) {
      outType = "()";
    } else if (outPayload && outHeaders.length === 0) {
      outType = typeOf(outPayload);
      read = bodyOf(outType);
    } else if (outHeaders.length === 0) {
      outType = typeName(output);
      read = bodyOf(outType);
    } else {
      outType = typeName(output);
      const fn = functions.take(`${name}_read`);
      reader.push(
        `priv fn ${fn}(got: distilled.Got) -> ${outType} needs { distilled.Validation } fails { http.ClientError } {`,
        `    let value = ${
          outPayload
            ? `${outType} { ${outPayload.name}: ${bodyOf(typeOf(outPayload))}? }`
            : outBody.length
              ? `${bodyOf(outType)}?`
              : `${outType} {}`
        }`,
        ...readHeaders("value"),
        "    value",
        "}",
        "",
      );
      read = `${fn}(got)`;
    }

    // ---- Which error a failure is, decided once ----
    const errorIds: string[] = [];
    const own: Rule[] = [];
    for (const { target: id } of (op.def.errors ?? []) as Array<{ target: string }>) {
      const e = opError(id);
      if (e === undefined || errorIds.includes(id)) continue;
      own.push(
        ...rulesOf(e, 1000 + errorIds.length)
          .map((r) => (target.ownFirst ? { ...r, tier: r.tier + 10 } : r))
          // An error of one GraphQL root is that root's only.
          .map((r) =>
            traitOf(traits, "graphql")
              ? {
                  ...r,
                  tests: [
                    `.BodyIs { at: "/errors/0/path/0", is: ${str(traitOf(traits, "graphql").field)} }`,
                    ...r.tests,
                  ],
                }
              : r,
          ),
      );
      errorIds.push(id);
    }
    if (aws?.protocol === "restJson1") {
      // AWS sends some failures without a code. The status tells them, when one error has it.
      const byStatus = new Map<number, Rule[]>();
      const say = (e: BloodServiceError, id: number, status: unknown): void => {
        if (typeof status !== "number") return;
        const [rule] = rulesOf({ ...e, matchers: [{ status, codeless: true, rank: 1 }] }, id);
        byStatus.set(status, [...(byStatus.get(status) ?? []), rule]);
      };
      for (const [i, id] of errorIds.entries())
        say(opError(id)!, 1000 + i, shapes[id].traits?.["smithy.api#httpError"]);
      for (const [i, e] of target.serviceErrors.entries()) say(e, i + 1, e.status);
      own.push(...[...byStatus.values()].flatMap((rules) => (rules.length === 1 ? rules : [])));
    }
    // ---- The call ----
    const telemetry = traitOf(traits, "operation") ?? {};
    const service =
      serviceTraits["com.distilled.telemetry#service"] ??
      model.metadata?.["com.distilled.telemetry#service"];
    /** An attribute with a value the model states. */
    const attr = (value: unknown): string =>
      typeof value === "boolean"
        ? `.Bool(${value})`
        : typeof value === "number"
          ? Number.isInteger(value)
            ? `.Int(${value})`
            : `.Float(${value})`
          : `.Str(${str(String(value))})`;
    const stated = Object.entries({
      ...service?.attributes,
      ...(telemetry.name === undefined ? { "url.template": path } : {}),
      ...telemetry.attributes,
    })
      .filter(([, value]) => value !== null)
      .map(([name, value]) => `(${str(name)}, ${attr(value)})`);
    /** The lines that record what a member says of a call, from its value `v`. */
    const factLines = (f: Field, rule: any, v: string, into = "about.facts"): string[] => {
      if (f.inner === "distilled.Secret" || f.inner.includes("Vec<u8>")) return [];
      const set = (value: string): string[] => [
        `    distilled.set_fact(mut ${into}, ${str(rule.name)}, ${value})`,
      ];
      const isEnum = shapes[f.target]?.type === "enum";
      const words = f.inner === "str" ? `${v}.clone()` : isEnum ? `${v}.to_str()` : undefined;
      if (rule.field === undefined) {
        if (rule.transform === undefined && words) return set(`.Str(${words})`);
        if (rule.transform === undefined && f.inner === "i64") return set(`.Int(${v})`);
        if (rule.transform === undefined && f.inner === "bool") return set(`.Bool(${v})`);
        if (rule.transform === "list" && words) return set(`.Strs([${words}])`);
        if (rule.transform === "count" && f.inner.startsWith("Vec<"))
          return set(`.Int(${v}.len().to_i64())`);
        if (rule.transform === "lastPathSegment" && words)
          return set(`.Str(distilled.after_last(${v}, "/"))`);
        if (rule.transform === "arnResource" && words)
          return set(`.Str(distilled.after_last(${v}, ":"))`);
      }
      const at = rule.field ? `/${String(rule.field).replaceAll(".", "/")}` : "";
      return [
        `    distilled.push_fact(mut ${into}, ${str(rule.name)}, distilled.to_value(${v}), ${str(at)}, .${upperFirst(rule.transform ?? "plain")})`,
      ];
    };
    const factRules = (f: Field): any[] => traitOf(f.traits, "attributes") ?? [];
    // Plain text is told where the operation is. The rest takes statements.
    const simple = (f: Field, rule: any): boolean =>
      f.kind === "plain" && f.inner === "str" && !rule.transform && !rule.field;
    const known = new Set(Object.keys({ ...service?.attributes, ...telemetry.attributes }));
    const inline = fields.flatMap((f) =>
      factRules(f)
        .filter((rule) => simple(f, rule) && !known.has(rule.name))
        .map((rule) => `(${str(rule.name)}, .Str(req.${f.name}.clone()))`),
    );
    const told = fields.flatMap((f) =>
      factRules(f)
        .filter((rule) => !simple(f, rule) || known.has(rule.name))
        .flatMap((rule) => {
          const lines = factLines(f, rule, f.kind === "plain" ? `req.${f.name}` : "v");
          return lines.length ? present(f, () => lines) : [];
        }),
    );
    if (service) described = service;
    const policy = traitOf(traits, "policy");
    const override = policy
      ? `, retry: distilled.RetryOverride { ${Object.entries(policy)
          .map(([k, v]) => `${snake(k)}: .Some(${k === "factor" ? Number(v).toFixed(2) : v})`)
          .join(", ")} }`
      : "";
    const streamed = telemetry.stream;
    const graphql: BloodGraphQL | undefined = traitOf(traits, "graphql");
    if (graphql) {
      outType = graphql.result;
      read = `got.read<${outType}>()`;
    }
    const carrying = telemetry.inject !== undefined || telemetry.extract !== undefined;
    const { told: shown, facts: secrets } = tellOf(
      op,
      fields,
      output,
      (f) => carrying || f === nextLink || special?.params.includes(plainName(f)) === true,
    );
    const limits = { ...policy, ...(graphql?.mutation ? { maxAttempts: 1 } : {}) };
    /** What is known of the operation before it is called. */
    const SPEC = specNames.take(plainName({ name } as Field).toUpperCase());
    const constant = [
      `priv const ${SPEC}: Vec<distilled.Spec> = [.{`,
      "    api: @API@",
      `    name: ${str(telemetry.name ?? `${upperFirst(target.root)}.${local(op.id)}`)}`,
      `    method: ${str(telemetry.method ?? `${upperFirst(target.root)}/${local(op.id)}`)}`,
      ...(telemetry.nameTemplate ? [`    name_template: ${str(telemetry.nameTemplate)}`] : []),
      ...(telemetry.kind && telemetry.kind !== "client"
        ? [`    kind: .${upperFirst(telemetry.kind)}`]
        : []),
      ...(stated.length ? [`    attributes: [${stated.join(", ")}]`] : []),
      ...(telemetry.copy
        ? [
            `    copies: [${Object.entries(telemetry.copy)
              .map(([from, to]) => `(${str(from)}, ${str(String(to))})`)
              .join(", ")}]`,
          ]
        : []),
      ...(own.length ? ["    rules: [", ...emitRules(own).map((l) => `    ${l}`), "    ]"] : []),
      ...(Object.keys(limits).length
        ? [
            `    retry: distilled.RetryOverride { ${Object.entries(limits)
              .map(([k, v]) => `${snake(k)}: .Some(${k === "factor" ? Number(v).toFixed(2) : v})`)
              .join(", ")} }`,
          ]
        : []),
      ...(target.wholeBody?.(local(op.id))
        ? ['    result_at: .Some("")']
        : graphql
          ? [`    result_at: .Some(${str(`/data/${graphql.field}`)})`]
          : []),
      ...(streamed
        ? [
            "    until_read: true",
            ...(streamed.member ? [`    stream_member: ${str(streamed.member)}`] : []),
            ...(streamed.firstChunk ? [`    first_item: .Some(${str(streamed.firstChunk)})`] : []),
            `    item_facts: [${Object.entries<any[]>(streamed.events ?? {})
              .flatMap(([event, rules]) =>
                rules.map(
                  (rule) =>
                    `distilled.ItemFact { at: ${str(`/${event}${rule.field ? `/${rule.field.replaceAll(".", "/")}` : ""}`)}, name: ${str(rule.name)}, how: .${upperFirst(rule.transform ?? "plain")} }`,
                ),
              )
              .join(", ")}]`,
          ]
        : []),
      ...secrets.map((l) => `    ${l}`),
      "}]",
      "",
    ];
    /** What only the call knows of itself, put together when someone records it. */
    const tells: string[] = [
      ...(inline.length ? [`    about.facts = [${inline.join(", ")}]`] : []),
      ...told,
      ...(shown.length
        ? [`    if distilled.Telemetry.verbose() { about.told = [${shown.join(", ")}] }`]
        : []),
    ];
    const about = [
      "    let about = distilled.About {}",
      ...(tells.length
        ? ["    if distilled.Telemetry.records() {", ...tells.map((l) => `    ${l}`), "    }"]
        : []),
    ];
    // ---- Messages that carry the span ----
    const carried = telemetry.inject ?? telemetry.extract;
    const carrier = carried
      ? (fields.find((f) => f.member === (carried.list ?? carried.member)) ??
        (telemetry.extract ? fields[0] : undefined))
      : undefined;
    const injected: string[] = [];
    if (carrier && telemetry.inject) {
      const { format, list, member } = telemetry.inject;
      const holder = list ? "entry" : "req";
      const put = (() => {
        if (format === "lambdaClientContext")
          return [
            `req.${carrier.name} = .Some(distilled.client_context(req.${carrier.name} ?? "", trace))`,
          ];
        const inner = list
          ? fieldsOf(shapes[carrier.target].member.target).find((f) => f.member === member)!
          : carrier;
        if (format === "xrayTraceHeader")
          return [
            `if ${holder}.${inner.name} is .None && trace.header(.Xray) is .Some(h) { ${holder}.${inner.name} = .Some(h.1) }`,
          ];
        const of = typeRef(shapes[inner.target].value.target);
        return [
          `let held: Map<str, ${of}> = match ${holder}.${inner.name} { .Some(m) => m.clone(), .None => Map.new() }`,
          "let names: Vec<str> = []",
          "for key in held.keys_view() { names.push(key.clone()) }",
          `if distilled.takes_traceparent(names) && trace.traceparent() is .Some(v) {`,
          `    held.insert("traceparent", ${of} { data_type: "String", string_value: .Some(v) })`,
          `    ${holder}.${inner.name} = .Some(held)`,
          "}",
        ];
      })();
      const into =
        list && carrier.kind === "plain"
          ? [`for entry in mut req.${carrier.name} {`, ...put.map((l) => `    ${l}`), "}"]
          : list
            ? [
                `if req.${carrier.name} is .Some(given) {`,
                "    let all = given.clone()",
                "    for entry in mut all {",
                ...put.map((l) => `        ${l}`),
                "    }",
                `    req.${carrier.name} = .Some(all)`,
                "}",
              ]
            : put;
      injected.push(...into);
    }
    if (telemetry.extract) {
      const { request, systemRequest } = telemetry.extract;
      const names = fields.find((f) => f.member === request)!;
      const system = fields.find((f) => f.member === systemRequest)!;
      const kind = typeRef(shapes[system.target].member.target);
      injected.push(
        `req.${names.name} = .Some(distilled.asked_for(req.${names.name}, "traceparent"))`,
        `let kinds: Vec<${kind}> = req.${system.name} ?? []`,
        "let asked = false",
        'for k in kinds { if k.to_str() == "All" || k.to_str() == "AWSTraceHeader" { asked = true } }',
        `if !asked { kinds.push(${kind}.from_str("AWSTraceHeader")) }`,
        `req.${system.name} = .Some(kinds)`,
      );
    }
    /** Where the call's messages carry its span, that begins before they are made. */
    const begins = injected.length
      ? [
          "    if about.begun is .None && distilled.Telemetry.records() {",
          ...tells.map((l) => `    ${l}`),
          `        let trace = distilled.begin_span(${SPEC}, mut about)`,
          "        let req = req.clone()",
          "        if trace.id != 0 {",
          ...injected.map((l) => `            ${l}`),
          "        }",
        ]
      : [];
    // ---- What the result says ----
    const noted = fieldsOf(output).flatMap((f) =>
      factRules(f).flatMap((rule) => {
        const plain = f.kind === "plain";
        const lines = factLines(f, rule, plain ? `value.${f.name}` : "v", "facts");
        if (lines.length === 0) return [];
        return plain
          ? lines
          : [`    if value.${f.name} is .Some(v) {`, ...lines.map((l) => `    ${l}`), "    }"];
      }),
    );
    if (telemetry.extract) {
      const { list, member, envelope, system, messageId } = telemetry.extract;
      const all = fieldsOf(output).find((f) => f.member === list)!;
      const message = fieldsOf(shapes[all.target].member.target);
      const at = (name: string): string => `m.${message.find((f) => f.member === name)!.name}`;
      noted.push(
        `    if value.${all.name} is .Some(all) {`,
        "        for m in all {",
        "            let carried: Option<str> = .None",
        `            if ${at(member)} is .Some(held) && held.get_cloned("traceparent") is .Some(a) { carried = a.string_value.clone() }`,
        "            let xray: Option<str> = .None",
        `            if ${at(system)} is .Some(held) { xray = held.get_cloned("AWSTraceHeader") }`,
        `            distilled.link_message(trace, carried, ${at(envelope)}, xray, ${at(messageId)})`,
        "        }",
        "    }",
      );
    }
    const noting = noted.length > 0 && !target.send ? noted : undefined;
    // AWS and Tencent name none; a download or text can be of any type.
    const accept: string =
      aws?.protocol === "rpcv2Cbor"
        ? "application/cbor"
        : aws || action || http.storage === true
          ? ""
          : target.root === "azure"
            ? (http.accept ?? "application/json")
            : (http.accept ?? (download || outType in TEXT_BODIES ? "*/*" : "application/json"));
    const labelled =
      labels.length > 0 ||
      plane !== undefined ||
      hostLines.some((l) => l.includes("check_host_label"));
    /** The service's own endpoint function, or the package's. */
    const to = (fn: string): string =>
      ownEndpoint === undefined ? q(fn) : `${target.namespace}.${fn}`;
    const hostOf = String(http.server ?? at ?? "").replace(/\/$/, "");
    /** What the call says of where it goes, for a service with rules of its own. */
    const statics = traitOf(traits, "staticContextParams") ?? {};
    const says = (aws?.rules?.params ?? []).map((p) => {
      const f = fields.find((f) => traitOf(f.traits, "contextParam")?.name === p.name);
      if (!f)
        return p.name in statics ? `.Some(${JSON.stringify(statics[p.name].value)})` : ".None";
      const value = `req.${f.name}`;
      if (f.kind === "patch" || !["str", "bool"].includes(f.inner))
        refuse(`a ${f.inner} that says where a call goes`);
      return f.kind === "option" ? value : `.Some(${value}${f.inner === "str" ? ".clone()" : ""})`;
    });
    const routed = says.some((x) => x !== ".None");
    const place = plane
      ? plane
      : routed
        ? `${target.namespace}.endpoint_for(${says.join(", ")})?`
        : special
          ? `${special.fn}(${special.params
              .map((p) =>
                p === "place"
                  ? str(hostOf)
                  : `req.${(fields.find((f) => plainName(f) === p) ?? refuse(`no member ${p} to pick its host`)).name}.clone()`,
              )
              .join(", ")})${special.fails.length ? "?" : ""}`
          : aws
            ? `${target.namespace}.endpoint()?`
            : http.server !== undefined
              ? `${to("endpoint_at")}(${str(http.server)})${target.endpointFails?.length ? "?" : ""}`
              : action
                ? `${to("endpoint_at")}(${str(action.service)})`
                : at !== undefined
                  ? `${to("endpoint_at")}(${str(String(at).replace(/\/$/, ""))})${target.endpointFails?.length ? "?" : ""}`
                  : `${to("endpoint")}()${target.endpointFails?.length ? "?" : ""}`;
    // Its API is known by the endpoint it is sent to.
    constant[1] = `    api: ${apiFor(target.grpc && anonymous ? `${q("public_endpoint")}()` : place)}`;
    /** Whether the body is streamed, so that its signature leaves it out. */
    const unsigned =
      aws !== undefined &&
      payload !== undefined &&
      has(shapes[payload.target]?.traits, "streaming") &&
      !SIGNS_STREAMS.has(aws.sdkId)
        ? payload
        : undefined;
    const placedLabels = labels.filter((f) => has(f.traits, "contextParam") && f.inner === "str");
    const file = by("media")[0];
    const upload =
      file && http.media
        ? [
            `    let media_target: str = ${str(String(http.media.path).split("{")[0])}`,
            ...mediaLabels(String(http.media.path), labels),
            ...present(file, (v) => [
              `    call = distilled.media_call(mut to, call, media_target, distilled.Media { root: ${str(String(http.media.root))}, resumable: ${http.media.resumable === true}, data: ${v}.clone(), content_type: req.${by("mediaType")[0]?.name ?? refuse("a file without a type")}.clone() })?`,
            ]),
          ]
        : undefined;
    if (file && !upload) refuse("a file without a place to upload it");
    const ownToken = fields.find((f) => f.wire === target.tokenMember && f.kind === "option");
    // The headers every call of the operation sends are its constant's, up to one that is not.
    const fixed = headerLines.map(
      (l) => /^ {4}headers\.push\((\("(?:[^"\\]|\\.)*", "(?:[^"\\$]|\\.)*"\))\)$/.exec(l)?.[1],
    );
    const always = fixed.includes(undefined) ? fixed.slice(0, fixed.indexOf(undefined)) : fixed;
    headerLines.splice(0, always.length);
    if (always.length) constant.splice(4, 0, `    headers: [${always.join(", ")}]`);
    const hasHeaders = headerLines.length > 0;
    const call = [
      `method: http.Method.${method}`,
      "target",
      ...(hasHeaders || zipped ? ["headers"] : []),
      ...(bodyExpr ? ["body: content"] : []),
      ...(accept === "application/json" ? [] : [`accept: ${str(accept)}`]),
    ].join(", ");
    const setup = [
      ...planeLines,
      `    let to = ${anonymous && !plane ? `distilled.anonymous(${target.signsIn ? place.replace(/\b(endpoint(?:_at)?)\((.*)\)\?$/, "$1_unsigned($2)") : place})` : ownToken ? place.replace("endpoint()", `endpoint_with(req.${ownToken.name})`) : place}`,
      ...(target.tokenMember && !fields.some((f) => f.wire === target.tokenMember)
        ? ["    to.query = []"]
        : []),
      ...(unsigned
        ? [
            unsigned.kind === "plain"
              ? "    distilled.leave_body_unsigned(mut to)"
              : `    if req.${unsigned.name} is .Some(_) { distilled.leave_body_unsigned(mut to) }`,
          ]
        : []),
      ...hostLines,
      ...body,
      ...(routed && placedLabels.length
        ? [
            `    let _ = ${placedLabels.map((f) => `aws.rules.drop_label(mut target, to.base_url, req.${f.name})`).join(" || ")}`,
          ]
        : []),
      ...bodyLines,
      ...(bodyExpr && !graphql ? [`    let content = ${bodyExpr}`] : []),
      ...(hasHeaders ? ["    let headers: Vec<(str, str)> = []", ...headerLines] : []),
      ...(zipped
        ? [
            ...(hasHeaders ? [] : ["    let headers: Vec<(str, str)> = []"]),
            "    content = distilled.gzipped(content, mut headers)",
          ]
        : []),
      graphql
        ? `    let call = distilled.graphql.request<${graphql.result}>(${str(graphql.head)}, ${str(graphql.root)}, ${str(graphql.name)}, target, ${bodyExpr ? "data" : '"{}"'})`
        : `    let call = distilled.Call { ${call} }`,
      ...(upload ? upload : []),
      ...(nextLink
        ? [
            `    if req.${nextLink.name} is .Some(url) { call = distilled.follow_link(mut to, call, url, ${http.apiVersion === undefined || http.apiVersionHeader !== undefined ? '""' : str(`api-version=${http.apiVersion}`)})? }`,
          ]
        : []),
    ];
    const raise = own.length
      ? [
          "        .Failed { failure, found } => match found.id {",
          ...errorIds.map((id, i) => `            ${1000 + i} => fail ${typeName(id)}.of(failure)`),
          `            _ => fail ${q("api_error")}(found.id, failure)`,
          "        }",
        ]
      : [`        .Failed { failure, found } => fail ${q("api_error")}(found.id, failure)`];

    const fails = [
      ...errorIds.map(typeName),
      q("ApiError"),
      ...(labelled || nextLink || says.length ? ["distilled.InvalidInput"] : []),
      "http.ClientError",
      ...(random || upload ? ["std.os.Errno"] : []),
      ...(special?.fails ?? target.endpointFails ?? []).filter(
        (f) => f !== "distilled.InvalidInput" || !(labelled || nextLink || says.length),
      ),
    ];
    if (fails.length > errorIds.length + 2) unsure.add(op.id);
    const credentials = special ? special.needs.join(", ") : q("Credentials");
    const effects = (extra: string[] = []): string[] => [
      `    needs { distilled.Runtime${credentials && `, ${credentials}`} }`,
      `    fails { ${[...fails, ...extra].join(", ")} } {`,
    ];
    const reqType = typeName(input);
    const about_ = doc(traits["smithy.api#documentation"]);
    /** The last lines of a function that sends the call. */
    const settle = (type: string, value: string, pre: string[] = []): string[] =>
      type === "()"
        ? ["        .Got(got) => got.nothing()"]
        : noting && pre.length === 0
          ? [
              "        .Got(got) => {",
              `            let value = try ${value}`,
              "            let facts: Vec<(str, distilled.Attr)> = []",
              "            if distilled.Telemetry.records() && value is .Ok(value) {",
              ...(noting.some((l) => l.includes("(trace,"))
                ? ["                let trace = got.trace()"]
                : []),
              ...noting.map((l) => `            ${l}`),
              "            }",
              `            got.noted<${type}>(move value, facts)?`,
              "        }",
            ]
          : [`        .Got(got) => ${asJson(type, value)}`];
    const asJson = (type: string, value: string): string =>
      value === `got.read<${type}>()`
        ? `got.json<${type}>()?`
        : `got.ended<${type}>(try ${value})?`;
    /** A function that sends the call. One whose messages carry a span is in two parts: what it is
     * called with, and then what is sent. */
    const sends = (
      fnName: string,
      vis: string,
      generics: string,
      type: string,
      notes: readonly string[],
      lines: readonly string[],
    ): string[] => {
      if (!begins.length)
        return [
          ...notes,
          `${vis} fn ${fnName}${generics}(req: ${reqType}) -> ${type}`,
          ...effects(),
          ...about,
          ...lines,
          "}",
          "",
        ];
      const inner = functions.take(`${fnName}_carrying`);
      return [
        ...notes,
        `${vis} fn ${fnName}${generics}(req: ${reqType}) -> ${type}`,
        ...effects(),
        "    let about = distilled.About {}",
        ...begins,
        `        return ${inner}(req, move about)?`,
        "    }",
        `    ${inner}(req, move about)?`,
        "}",
        "",
        `priv fn ${inner}${generics}(req: ${reqType}, move about: distilled.About) -> ${type}`,
        ...effects(),
        ...lines,
        "}",
        "",
      ];
    };
    /** The same for a function that calls the caller's: it cannot be handed on, so it is in one. */
    const carried_in_place = begins.length
      ? [
          "    let about = distilled.About {}",
          "    let req = req.clone()",
          "    if distilled.Telemetry.records() {",
          ...tells.map((l) => `    ${l}`),
          `        let trace = distilled.begin_span(${SPEC}, mut about)`,
          "        if trace.id != 0 {",
          ...injected.map((l) => `            ${l}`),
          "        }",
          "    }",
        ]
      : about;

    /** How the frames of a stream become its items. */
    const framingOf = (mediaType: string | undefined): string => {
      if (has(traits, "execFrames")) return ".Exec";
      if (mediaType?.includes("ndjson") || (mediaType === undefined && !target.sse))
        return ".Ndjson";
      if (mediaType !== undefined && !mediaType.includes("event-stream"))
        return refuse(`a stream framed as ${mediaType}`);
      const { done = "[DONE]", last, ignore, error, envelope } = target.sse ?? {};
      const names = (name: string, list?: readonly string[]): string[] =>
        list?.length ? [`${name}: [${list.map(str).join(", ")}]`] : [];
      return `.Sse(distilled.SseOptions { ${[
        `done: .Some(${str(done)})`,
        ...names("last", last),
        ...names("ignore", ignore),
        ...names("error", error),
        ...(envelope ? ["envelope: true"] : []),
      ].join(", ")} })`;
    };

    if (target.grpc) {
      const method = target.grpc.methods[http.uri] ?? refuse(`no gRPC method at ${http.uri}`);
      const ids = [method[0], method[1]].map((m) => target.grpc!.messages.get(m)!);
      const items = method[2] ? out.find((f) => f.member === "items") : undefined;
      const type = method[2]
        ? typeRef(
            (items && shapes[items.target]?.member?.target) ?? refuse("a stream without items"),
          )
        : outType;
      if (method[2]) callbacks.add(op.id);
      // An empty message still reads as an object.
      const decoded = type === "()" ? "std.json.Value" : type;
      const call = `${SPEC}, to, target, ${bodyExpr ? "data" : '"{}"'}, ${ids.join(", ")}, ${q("options")}(), move about`;
      return [
        ...constant,
        ...about_,
        ...(method[2]
          ? [
              "/// Calls `f` with each message as it arrives.",
              `pub fn ${name}(req: ${reqType}, f: (move ${type}) -> ())`,
            ]
          : [`pub fn ${name}(req: ${reqType}) -> ${type}`]),
        `    needs { distilled.grpc.Runtime${credentials && `, ${credentials}`} }`,
        `    fails { ${[...fails.filter((f) => f !== "http.ClientError" && f !== "distilled.InvalidInput"), "distilled.InvalidInput"].join(", ")} } {`,
        ...about,
        `    let to = ${anonymous ? `${q("public_endpoint")}()${target.endpointFails?.length ? "?" : ""}` : place}`,
        ...body,
        ...bodyLines,
        method[2]
          ? `    match move distilled.grpc.json_stream<${q("Schema")}, ${decoded}>(${call}, { move item => f(move item) })? {`
          : `    match move distilled.grpc.json_call<${q("Schema")}, ${decoded}>(${call})? {`,
        method[2] || type === "()" ? "        .Done(_) => ()" : "        .Done(value) => value",
        ...raise,
        "    }",
        "}",
        "",
      ];
    }
    if (events) {
      callbacks.add(op.id);
      const union = shapes[events.target];
      const type = typeName(events.target);
      const payloads = Object.entries<any>(union.members).flatMap(([event, m]) => {
        const p = eventParts(m.target).payload;
        if (!p) return [];
        const kind = xml && payloadKind(p) === "Json" ? "Xml" : payloadKind(p);
        return [
          `distilled.EventPayload { event: ${str(event)}, member: ${str(p.wire)}, kind: .${kind} }`,
        ];
      });
      const framing = `.EventStream(distilled.EventStreamOptions { payloads: [${payloads.join(", ")}] })`;
      const each = xml
        ? `{ move v => f(aws.from_event<${type}>(v)?)? }`
        : "{ move item => f(move item)? }";
      return [
        ...constant,
        ...about_,
        "/// Calls `f` with each event as it arrives, and returns the response's headers. `f` stops the",
        "/// stream by failing.",
        `pub fn ${name}(req: ${reqType}, f: (move ${type}) -> () fails E) -> http.ClientHeaders`,
        ...effects(["distilled.StreamFailed", "E"]),
        ...carried_in_place,
        ...setup,
        `    match move distilled.stream<${xml ? "std.json.Value" : type}>(${SPEC}, to, move call, move about, ${framing}, ${each})? {`,
        "        .Done(headers) => headers",
        ...raise,
        "    }",
        "}",
        "",
      ];
    }
    if (streaming !== undefined) {
      const items = out.find((f) => f.member === "items") ?? refuse("a stream without items");
      const def = shapes[items.target];
      if (def?.type !== "list") refuse("a stream whose items are not a list");
      const item = typeRef(def.member.target);
      callbacks.add(op.id);
      const framing = framingOf(streaming.mediaType);
      return [
        ...constant,
        ...about_,
        "/// Calls `f` with each item as it arrives. `f` stops the stream by failing.",
        `pub fn ${name}(req: ${reqType}, f: (move ${item}) -> () fails E)`,
        ...effects(["distilled.StreamFailed", "E"]),
        ...carried_in_place,
        ...setup,
        `    match move distilled.stream<${item}>(${SPEC}, to, move call, move about, ${framing}, { move item => f(move item)? })? {`,
        "        .Done(_) => {}",
        ...raise,
        "    }",
        "}",
        "",
      ];
    }
    if (download) {
      callbacks.add(op.id);
      downloads.add(op.id);
      return [
        ...constant,
        ...about_,
        "/// Calls `f` with each chunk of the body as it arrives, and returns the response's headers.",
        `pub fn ${name}(req: ${reqType}, f: ([u8]) -> () fails E) -> http.ClientHeaders`,
        ...effects(["E"]),
        ...carried_in_place,
        ...setup,
        `    match move distilled.download(${SPEC}, to, move call, move about, { chunk => f(chunk)? })? {`,
        "        .Done(headers) => headers",
        ...raise,
        "    }",
        "}",
        "",
      ];
    }

    const info =
      typeof paginated?.outputToken === "string" && paginated.outputToken.startsWith("resultInfo.");
    const strategy = target.strategyOf?.(local(op.id));
    const about_page = strategy === "cloudflarePaginate" && paginated?.mode === "page";
    const linked = paginated?.mode === "link" || info || about_page;
    const generics = graphql?.generic ? "<T: distilled.graphql.Selection + std.Json>" : "";
    const sent = `    match move ${target.send ?? "distilled.call"}(${SPEC}, to, move call, move about)? {`;
    const lines = [...constant, ...reader];
    let fetch = name;
    if (linked) {
      fetch = functions.take(`${name}_linked`);
      const pair = `(${outType}, Option<str>)`;
      lines.push(
        ...sends(
          fetch,
          "priv",
          generics,
          pair,
          [],
          [
            ...setup,
            sent,
            "        .Got(got) => {",
            `            let link = got.response.header(${str(info || about_page ? "x-distilled-result-info" : "link")})`,
            `            (${asJson(outType, read)}, link)`,
            "        }",
            ...raise,
            "    }",
          ],
        ),
        ...about_,
        `pub fn ${name}(req: ${reqType}) -> ${outType}`,
        ...effects(),
        `    ${fetch}(req)?.0`,
        "}",
        "",
      );
    } else
      lines.push(
        ...sends(name, "pub", generics, outType, about_, [
          ...setup,
          sent,
          ...settle(outType, read),
          ...raise,
          "    }",
        ]),
      );
    if (file && http.media?.resumable === true) {
      // The setup of the call, with the session's request in place of the file's.
      const from = setup.findIndex((l) => l.includes("distilled.media_call("));
      const opens = setup.map((l, i) =>
        i === from
          ? `    call = distilled.open_session_call(mut to, call, media_target, ${str(String(http.media.root))}, file)`
          : l,
      );
      if (file.kind !== "plain") {
        opens.splice(from + 1, 1);
        opens.splice(from - 1, 1);
      }
      lines.push(
        `/// Opens a session to upload the file of \`${name}\` in chunks, and returns its URL. The file in`,
        "/// `req` is not read.",
        `pub fn ${functions.take(`${name}_open`)}(req: ${reqType}, file: distilled.SessionFile) -> distilled.Secret`,
        ...effects(),
        ...about,
        ...opens,
        `    match move distilled.call(${SPEC}, to, move call, move about)? {`,
        "        .Got(got) => got.ended<distilled.Secret>(distilled.opened_session(got.response))?",
        ...raise,
        "    }",
        "}",
        "",
        `/// Sends a chunk to a session \`${name}_open\` opened, or with no bytes asks what it has.`,
        `pub fn ${functions.take(`${name}_send`)}(session: distilled.Secret, chunk: distilled.Chunk) -> distilled.Progress<${outType}>`,
        `    needs { distilled.Runtime${credentials && `, ${credentials}`} }`,
        `    fails { ${fails.filter((f) => f !== "distilled.InvalidInput" && f !== "std.os.Errno").join(", ")} } {`,
        `    let to = ${place}`,
        `    match move distilled.send_chunk(${SPEC}, to, session, chunk)? {`,
        "        .Incomplete { next } => .Incomplete { next }",
        ...(outType === "()"
          ? ["        .Whole { .. } => .Complete(())"]
          : [
              "        .Whole { response } => {",
              "            let got = distilled.Got.of(move response)",
              `            .Complete(${read}?)`,
              "        }",
            ]),
        ...raise,
        "    }",
        "}",
        "",
      );
    }
    if (streamWhen) {
      const item = typeRef(streamWhen.items);
      const ask = Object.entries(streamWhen.input).map(([member, value]) => {
        const f =
          fields.find((x) => x.member === member) ?? refuse(`no member ${member} to stream with`);
        return `    req.${f.name} = ${f.kind === "patch" ? ".Set" : ".Some"}(${JSON.stringify(value)})`;
      });
      const at = lines.findIndex((l) => l.startsWith(`    let to = `));
      // A plain call never asks for the stream its answer can't be read from.
      lines.splice(
        at,
        0,
        "    let req = req.clone()",
        ...ask.map((l) => l.replace(/= .*/, l.includes(".Set(") ? "= .Unchanged" : "= .None")),
      );
      lines.push(
        `/// \`${name}\`, streamed: calls \`f\` with each item as it arrives. \`f\` stops the stream by failing.`,
        `pub fn ${functions.take(`${name}_stream`)}(req: ${reqType}, f: (move ${item}) -> () fails E)`,
        ...effects(["distilled.StreamFailed", "E"]),
        "    let req = req.clone()",
        ...ask,
        ...about,
        ...setup,
        `    match move distilled.stream<${item}>(${SPEC}, to, move call, move about, ${framingOf(undefined)}, { move item => f(move item)? })? {`,
        "        .Done(_) => {}",
        ...raise,
        "    }",
        "}",
        "",
      );
    }
    if (graphql?.pages) {
      const cursor = fields.find((f) => f.wire === "after");
      if (cursor?.kind === "option" && cursor.inner === "str") {
        lines.push(
          `/// Calls \`f\` with every node \`${name}\` lists. \`f\` stops the walk by failing.`,
          `pub fn ${functions.take(`${name}_nodes`)}<T: distilled.graphql.Selection + std.Json>(req: ${reqType}, f: (move T) -> () fails E)`,
          ...effects(["distilled.graphql.PaginationError", "E"]),
          "    let next = req.clone()",
          "    let seen = distilled.Cursors.new()",
          `    let _ = seen.follow(req.${cursor.name})`,
          "    loop {",
          `        let page = ${name}<T>(next)?`,
          "        let after = page.next(mut seen)?",
          "        for node in move page.nodes { f(move node)? }",
          "        if after is .None { break }",
          `        next.${cursor.name} = move after`,
          "    }",
          "}",
          "",
        );
      }
    }

    if (!paginated || paginated.mode === "single") return lines;
    try {
      lines.push(
        ...emitPages(op, paginated, {
          strategy,
          name,
          fetch,
          linked,
          input,
          output,
          outType,
          outPayload,
          fields,
          effects,
        }),
      );
      const walk = lines.findLast((l) => l.startsWith("/// Calls `f` with every page of"));
      if (walk) walks.set(op.id, /pub fn (\w+)\(/.exec(lines[lines.lastIndexOf(walk) + 1])![1]);
    } catch (e) {
      if (!(e instanceof Unsupported)) throw e;
      omitted.push({ operation: local(op.id), part: "pages", reason: e.message });
    }
    return lines;
  };

  // ---- Pagination ----

  interface PageOf {
    readonly strategy: string | undefined;
    readonly name: string;
    readonly fetch: string;
    readonly linked: boolean;
    readonly input: string;
    readonly output: string;
    readonly outType: string;
    readonly outPayload: Field | undefined;
    readonly fields: readonly Field[];
    readonly effects: (extra?: string[]) => string[];
  }

  /** A dotted path into a value of shape `id`, as an `Option` of what is there. */
  const readPath = (
    id: string,
    base: string,
    at: string,
    depth = 0,
  ): { expr: string; target: string; type: string } => {
    const [head, ...rest] = at.split(".");
    if (shapes[id]?.type !== "structure") refuse(`${local(id)} has no ${head}`);
    const f = fieldsOf(id).find((x) => x.member === head) ?? refuse(`${local(id)} has no ${head}`);
    if (f.inner.startsWith("distilled.")) refuse(`${head} is ${f.inner}`);
    const here = `${base}.${f.name}`;
    if (rest.length === 0) {
      return {
        expr: f.kind === "plain" ? `.Some(${here}.clone())` : `${here}.clone()`,
        target: f.target,
        type: f.inner,
      };
    }
    const bound = `o${depth}`;
    const inner = readPath(f.target, f.kind === "plain" ? here : bound, rest.join("."), depth + 1);
    return f.kind === "plain"
      ? inner
      : { ...inner, expr: `if ${here} is .Some(${bound}) { ${inner.expr} } else { .None }` };
  };

  /** The page's JSON pointer to a dotted path of members. */
  const pointerTo = (id: string, path: string): string => {
    const [head, ...rest] = path.split(".");
    if (shapes[id]?.type !== "structure") return refuse(`${local(id)} has no ${head}`);
    const f = fieldsOf(id).find((x) => x.member === head) ?? refuse(`${local(id)} has no ${head}`);
    const here = `/${f.wire.replaceAll("~", "~0").replaceAll("/", "~1")}`;
    return rest.length ? here + pointerTo(f.target, rest.join(".")) : here;
  };

  /** A walk that core's `Pager` steers by the JSON of each page. */
  const pagedBy = (
    p: Record<string, any>,
    at: PageOf,
  ): { how: string; next?: string; more?: string; limit?: string } => {
    const mode: string = p.mode ?? "token";
    const more = (path: string): string => p.hasNextPage ?? path;
    switch (at.strategy) {
      case "paginateNextPage":
      case "paginateNextUrl":
        return { how: ".NextUrl", next: p.outputToken };
      case "paginateStartAt":
        return { how: ".Offset", next: p.outputToken, more: "isLast" };
      case "paginateOffset":
        return target.root === "auth0"
          ? { how: ".ShortPage { usual: 50 }", limit: p.pageSize }
          : {
              how: ".Offset",
              next: p.outputToken,
              limit: p.pageSize ?? (target.root === "mailchimp" ? "count" : "limit"),
            };
      case "paginateAfterLastItem":
        return { how: ".LastItem", next: p.outputToken, limit: p.pageSize };
      case "paginateStartAfter":
        return { how: ".LastItem", next: p.outputToken, more: more("has_more") };
      case "paginateResend":
        return { how: ".LastItem", next: "id", more: more("has_more") };
      case "paginateRender":
        return { how: ".LastItem", next: "cursor" };
      case "paginateGraph": {
        const parts = String(p.outputToken).split(".");
        const cut = parts.lastIndexOf("cursors");
        return {
          how: ".Graph",
          next: p.outputToken,
          more: more([...parts.slice(0, cut === -1 ? -1 : cut), "next"].join(".")),
        };
      }
      case "paginateTiktok":
        return { how: ".Relay", next: p.outputToken, more: more("data.has_more") };
      case "paginatePage":
        return { how: ".UntilEmpty" };
      case "paginatePolar":
      case "paginateByTotalPages":
        return { how: ".TotalPages", next: p.outputToken };
      case "paginateByTotalCount":
        return { how: ".TotalItems", next: p.outputToken };
      case "cloudflarePaginate":
        if (mode === "page") return { how: ".ResultInfo", limit: p.pageSize };
        break;
      case "stripeSearchPaginate":
        if (mode === "page") return { how: ".Token", next: p.outputToken };
        break;
    }
    switch (mode) {
      case "page":
        return String(p.outputToken).startsWith("resultInfo.")
          ? { how: ".ResultInfo", limit: p.pageSize }
          : { how: ".Number", next: p.outputToken };
      case "keyset":
        return { how: ".LastItem", next: p.outputToken, limit: p.pageSize };
      case "link":
        return { how: ".Link" };
      case "relay":
        return {
          how: ".Relay",
          next: p.outputToken,
          more: more([...String(p.outputToken).split(".").slice(0, -1), "hasNextPage"].join(".")),
        };
    }
    return { how: ".Token", next: p.outputToken };
  };

  /** The member a pagination trait names, which it may do as Effect code spells it: `pageToken`. */
  const memberNamed = (fields: readonly Field[], name: string | undefined): Field | undefined =>
    fields.find((f) => f.member === name) ??
    (name === undefined ? undefined : fields.find((f) => snake(f.member) === snake(name)));

  const emitPager = (_op: OpEntry, p: Record<string, any>, at: PageOf): string[] => {
    if (xml) refuse("its pages have no JSON to read a cursor from");
    const cursor =
      memberNamed(at.fields, p.inputToken) ?? refuse(`it does not take ${p.inputToken}`);
    const by = pagedBy(p, at);
    const itemsPath: string | undefined =
      p.items ?? (at.strategy === "paginateRender" ? "body" : undefined);
    const whole = at.outPayload && at.outType !== typeName(at.output) ? at.outPayload : undefined;
    const pointer = (path: string | undefined): string => {
      if (path === undefined) return "-";
      if (path.startsWith("resultInfo."))
        return `@/${path.slice("resultInfo.".length).split(".").map(snake).join("/")}`;
      if (!whole) return pointerTo(at.output, path);
      if (path === whole.member) return "";
      return pointerTo(whole.target, path.replace(`${whole.member}.`, ""));
    };
    /** What a pointer names, or nowhere when the page declares no such member. */
    const declared = (path: string | undefined): string => {
      try {
        return pointer(path);
      } catch (e) {
        if (!(e instanceof Unsupported)) throw e;
        return "-";
      }
    };
    // The cursor of the last item is one of the item's members.
    const itemOf = (): string => {
      const steps = itemsPath!.split(".");
      let id = whole ? whole.target : at.output;
      for (const step of whole && steps[0] === whole.member ? steps.slice(1) : steps)
        id = fieldsOf(id).find((f) => f.member === step)!.target;
      const def = shapes[id];
      return def?.type === "list" ? def.member.target : refuse("its items are not a list");
    };
    const next = by.how === ".LastItem" ? pointerTo(itemOf(), by.next!) : pointer(by.next);
    const sized = memberNamed(at.fields, by.limit);
    const limit = sized?.inner === "i64" ? sized : undefined;
    const json = (f: Field, base: string): string =>
      f.kind === "plain"
        ? `distilled.to_value(${base}.${f.name})`
        : `if ${base}.${f.name} is .${f.kind === "patch" ? "Set" : "Some"}(v) { distilled.to_value(v) } else { .Null }`;
    const set = (value: string): string =>
      `if distilled.cursor_as<${cursor.inner}>(${value}) is .Some(c) { next.${cursor.name} = ${cursor.kind === "plain" ? "c.clone()" : cursor.kind === "patch" ? ".Set(c.clone())" : ".Some(c.clone())"} }`;
    const walk = (suffix: string, summary: string, item: string, each: string[]): string[] => [
      `/// ${summary} \`f\` stops the walk by failing.`,
      `pub fn ${functions.take(`${at.name}_${suffix}`)}(req: ${typeName(at.input)}, f: (move ${item}) -> () fails E)`,
      ...at.effects(["E"]),
      "    let next = req.clone()",
      `    let pager = distilled.Pager.new(${by.how}, ${str(cursor.wire)}, ${str(next)}, ${str(declared(itemsPath))}, ${str(declared(by.more))}, ${limit ? (limit.kind === "plain" ? `.Some(req.${limit.name})` : `req.${limit.name}`) : ".None"}, ${json(cursor, "req")})`,
      `    if pager.start() is .Some(first) { ${set("first")} }`,
      "    loop {",
      at.linked
        ? `        let (page, about) = ${at.fetch}(next)?`
        : `        let page = ${at.fetch}(next)?`,
      `        let step = pager.step(distilled.to_value(page), ${at.linked ? "about" : ".None"})`,
      "        if step is .Drop { break }",
      ...each,
      `        match step { .Next(at) => { ${set("at")} else { break } }, _ => break }`,
      "    }",
      "}",
      "",
    ];
    const lines = walk("pages", `Calls \`f\` with every page of \`${at.name}\`.`, at.outType, [
      "        f(move page)?",
    ]);
    const list = ((): { expr: string; type: string } | undefined => {
      if (!itemsPath) return undefined;
      try {
        const found =
          whole && itemsPath === whole.member
            ? {
                expr: whole.kind === "plain" ? ".Some(page.clone())" : "page.clone()",
                target: whole.target,
                type: whole.inner,
              }
            : whole
              ? readPath(whole.target, "page", itemsPath.replace(`${whole.member}.`, ""))
              : readPath(at.output, "page", itemsPath);
        const def = shapes[found.target];
        if (def?.type === "list") return found;
        // A list, or an object that has it when the caller asks for totals.
        const lists = Object.values<any>(def?.type === "union" ? def.members : {}).filter(
          (m) => shapes[m.target]?.type === "list",
        );
        if (lists.length !== 1) return undefined;
        const type = typeRef(lists[0].target);
        return {
          type,
          expr: `if ${found.expr.startsWith(".Some(") ? found.expr.slice(6, -1) : `(${found.expr})`} is .List(v) { .Some(v.clone()) } else { .None }`,
        };
      } catch (e) {
        if (!(e instanceof Unsupported)) throw e;
        return undefined;
      }
    })();
    if (list) {
      lines.push(
        ...walk(
          "items",
          `Calls \`f\` with every item \`${at.name}\` lists.`,
          list.type.replace(/^Vec<(.*)>$/, "$1"),
          [
            `        let found: Option<${list.type}> = ${list.expr}`,
            `        let listed: ${list.type} = found ?? []`,
            "        for item in move listed { f(move item)? }",
          ],
        ),
      );
    }
    return lines;
  };

  const emitPages = (op: OpEntry, p: Record<string, any>, at: PageOf): string[] =>
    // An XML page has no JSON for the pager to read, so its cursor is read from its type.
    xml ? emitTypedPages(op, p, at) : emitPager(op, p, at);

  const emitTypedPages = (op: OpEntry, p: Record<string, any>, at: PageOf): string[] => {
    const cursor =
      memberNamed(at.fields, p.inputToken) ?? refuse(`it does not take ${p.inputToken}`);
    if (cursor.kind !== "option") refuse(`${p.inputToken} is not optional`);
    const mode: string = p.mode ?? "token";
    const page = "page";
    const inPayload = (path: string): { expr: string; target: string; type: string } => {
      const { target: id, kind } = at.outPayload!;
      if (kind === "plain") return readPath(id, page, path);
      const found = readPath(id, "whole", path);
      return { ...found, expr: `if ${page} is .Some(whole) { ${found.expr} } else { .None }` };
    };
    const read = (path: string): { expr: string; target: string; type: string } =>
      path.startsWith("resultInfo.")
        ? {
            expr: `distilled.${mode === "page" ? "info_int" : "info_text"}(link, ${str(
              `/${path.slice("resultInfo.".length).split(".").map(snake).join("/")}`,
            )})`,
            target: "smithy.api#String",
            type: mode === "page" ? "i64" : "str",
          }
        : at.outPayload &&
            at.outType !== typeName(at.output) &&
            !path.includes(".") &&
            path === at.outPayload.member
          ? {
              expr: at.outPayload.kind === "plain" ? `.Some(${page}.clone())` : `${page}.clone()`,
              target: at.outPayload.target,
              type: at.outPayload.inner,
            }
          : at.outPayload && at.outType !== typeName(at.output)
            ? inPayload(path.replace(`${at.outPayload.member}.`, ""))
            : readPath(at.output, page, path);
    const items = p.items
      ? (() => {
          try {
            return read(p.items);
          } catch (e) {
            if (e instanceof Unsupported) return undefined;
            throw e;
          }
        })()
      : undefined;
    const itemList = items && shapes[items.target]?.type === "list" ? items : undefined;
    const count = itemList ? "listed.len()" : undefined;
    /** The page's items, typed: what `count` and the item walk read. */
    const listed: string[] = itemList
      ? itemList.expr.startsWith(".Some(")
        ? [`        let listed: ${itemList.type} = ${itemList.expr.slice(6, -1)}`]
        : [
            `        let found: Option<${itemList.type}> = ${itemList.expr}`,
            `        let listed: ${itemList.type} = found ?? []`,
          ]
      : [];
    const needCount = (): string => count ?? refuse("its items can't be counted");

    /** Follow cursors until one is absent, empty or repeated. */
    const follow = (next: string, type: string): { setup: string[]; after: string[] } => {
      if (type !== cursor.inner || !(type === "str" || type === "i64"))
        refuse(`its cursor is ${type}, and it takes ${cursor.inner}`);
      const seen = (value: string): string =>
        type === "str" ? value : `if ${value} is .Some(n) { .Some("\${n}") } else { .None }`;
      return {
        setup: [
          "    let seen = distilled.Cursors.new()",
          `    let _ = seen.follow(${seen(`req.${cursor.name}`)})`,
        ],
        after: [
          `        let cursor: Option<${type}> = ${next}`,
          `        let more = seen.follow(${seen("cursor")})`,
        ],
      };
    };
    const hasMore = (path: string): string => {
      const found = read(path);
      if (found.type !== "bool") refuse(`${path} is not a boolean`);
      return found.expr;
    };

    const plan = ((): { setup: string[]; after: string[] } => {
      if (target.lastItemCursor && !p.outputToken && p.hasNextPage) {
        const list = itemList ?? refuse("it has no items");
        const id = readPath(shapes[list.target].member.target, "last", "id");
        const f = follow("next_id", id.type);
        return {
          setup: f.setup,
          after: [
            `        let next_id: Option<${id.type}> = if listed.len() == 0 { .None } else { let last = listed[listed.len() - 1].clone(); ${id.expr} }`,
            `        let has_more: Option<bool> = ${hasMore(p.hasNextPage)}`,
            f.after[0],
            f.after[1].replace("let more = ", "let more = has_more == .Some(true) && "),
          ],
        };
      }
      switch (mode) {
        case "page": {
          if (cursor.inner !== "i64" && cursor.inner !== "f64")
            refuse(`it pages by a ${cursor.inner}`);
          const whole = (e: { expr: string; type: string }): string =>
            e.type === "i64"
              ? e.expr
              : e.type === "f64"
                ? `(${e.expr.startsWith(".Some(") ? e.expr.slice(6, -1) : `(${e.expr} ?? -1.0)`}).to_i64()`
                : refuse(`its page is a ${e.type}`);
          const reported = p.outputToken ? read(p.outputToken) : undefined;
          const start =
            cursor.inner === "i64"
              ? `next.${cursor.name} ?? 1`
              : `(next.${cursor.name} ?? 1.0).to_i64()`;
          const n =
            reported === undefined
              ? ".None"
              : reported.type === "i64"
                ? whole(reported)
                : reported.type === "str"
                  ? // Text there (a URL) only says that there is a next page.
                    "said"
                  : `.Some(${whole(reported)})`;
          return {
            // An endpoint can ignore the page it is asked for and repeat one forever.
            setup: !reported && itemList ? ['    let before: str = ""'] : [],
            after: [
              ...(!reported && itemList
                ? ["        if distilled.repeats(mut before, listed) { break }"]
                : []),
              ...(reported?.type === "str"
                ? [
                    `        let text: Option<str> = ${reported.expr}`,
                    "        let said: Option<i64> = if text is .Some(_) { .Some(-1) } else { .None }",
                  ]
                : []),
              `        let reported: Option<i64> = ${n}`,
              `        let number = distilled.next_page(${start}, reported)`,
              `        let cursor: Option<${cursor.inner}> = .Some(number${cursor.inner === "f64" ? ".to_f64()" : ""})`,
              `        let more = ${count ? `${count} > 0` : reported ? "true" : needCount()}${reported ? " && !(reported is .None)" : ""}`,
            ],
          };
        }
        case "link": {
          const token = `distilled.next_link_token(link, ${str(cursor.wire)})`;
          if (cursor.inner === "str") return follow(token, "str");
          if (cursor.inner === "i64") return follow(`distilled.header_int(${token})`, "i64");
          return refuse(`it pages by a ${cursor.inner}`);
        }
        case "keyset": {
          const list = itemList ?? refuse("it has no items");
          const key = readPath(shapes[list.target].member.target, "last", p.outputToken);
          const f = follow("next_key", key.type);
          return {
            setup: f.setup,
            after: [
              `        let next_key: Option<${key.type}> = if listed.len() == 0 { .None } else { let last = listed[listed.len() - 1].clone(); ${key.expr} }`,
              ...f.after,
            ],
          };
        }
        case "token":
        case "cursor":
        case "relay": {
          const token = read(p.outputToken ?? refuse("it has no output token"));
          const f = follow(token.expr, token.type);
          if (mode !== "relay") return f;
          const path =
            p.hasNextPage ?? [...p.outputToken.split(".").slice(0, -1), "hasNextPage"].join(".");
          return {
            setup: f.setup,
            after: [
              f.after[0],
              `        let has_next: Option<bool> = ${hasMore(path)}`,
              f.after[1].replace(
                "let more = ",
                `let more = has_next == .Some(true) && ${count ? `${count} > 0 && ` : ""}`,
              ),
            ],
          };
        }
      }
      return refuse(`it pages in the mode ${mode}`);
    })();

    const walk = (suffix: string, summary: string, item: string, each: string[]): string[] => [
      `/// ${summary} \`f\` stops the walk by failing.`,
      `pub fn ${functions.take(`${at.name}_${suffix}`)}(req: ${typeName(at.input)}, f: (move ${item}) -> () fails E)`,
      ...at.effects(["E"]),
      "    let next = req.clone()",
      ...plan.setup,
      "    loop {",
      at.linked
        ? `        let (page, link) = ${at.fetch}(next)?`
        : `        let page = ${at.fetch}(next)?`,
      ...listed,
      ...plan.after,
      ...each,
      "        if !more { break }",
      `        next.${cursor.name} = move cursor`,
      "    }",
      "}",
      "",
    ];
    const lines = walk("pages", `Calls \`f\` with every page of \`${at.name}\`.`, at.outType, [
      "        f(move page)?",
    ]);
    if (itemList) {
      const type = itemList.type.replace(/^Vec<(.*)>$/, "$1");
      lines.push(
        ...walk("items", `Calls \`f\` with every item \`${at.name}\` lists.`, type, [
          "        for item in move listed { f(move item)? }",
        ]),
      );
    }
    return lines;
  };

  // ---- Samples ----
  /** A value of a shape: as Effect code takes it, and as its JSON. */
  const sampleOf = (id: string, member: string, depth = 0): { ts: unknown; wire: unknown } => {
    const same = (v: unknown) => ({ ts: v, wire: v });
    const def = shapes[id];
    if (depth > 3) refuse("too deep");
    if (def?.type === "enum") return same(enumValues(id)[0]);
    switch (typeRef(id)) {
      case "str":
        return same(`${member} a/b&c`);
      case "distilled.Secret":
        return { ts: new SampleSecret(`${member}+s`), wire: `${member}+s` };
      case "i64":
        return same(7);
      case "f64":
        // Whole and not: they are written differently.
        return same(member.length % 2 ? 1.5 : 2);
      case "bool":
        return same(true);
      case "std.json.Value":
        return same({ any: ["thing", 1] });
    }
    if (def?.type === "list" || def?.type === "set") {
      const one = sampleOf(def.member.target, member, depth + 1);
      return { ts: [one.ts, one.ts], wire: [one.wire, one.wire] };
    }
    if (def?.type === "map") {
      const one = sampleOf(def.value.target, member, depth + 1);
      return { ts: { "k 1": one.ts }, wire: { "k 1": one.wire } };
    }
    if (def?.type === "structure") return sampleStruct(id, depth);
    return refuse("no sample");
  };
  /** A value for a member that picks a host, which made-up text can't. */
  const placed = (
    f: Field,
    http: any,
    params: readonly string[],
  ): { ts: string; wire: string } | undefined => {
    if (f.inner === "str" && params.includes(f.name.replace(/^r#/, "")))
      return { ts: "my-thing", wire: "my-thing" };
    if (typeof http?.host === "string" && f.binding === "host" && f.inner === "str") {
      // A whole URL, unless the template has its scheme.
      const url = http.hostRaw?.includes(f.member) && http.host.startsWith("{");
      const text = url
        ? `https://my-thing.example.com/${http.storage ? "" : "sub/"}`
        : http.hostRaw?.includes(f.member)
          ? "my-thing.example.com/"
          : "my-thing";
      return { ts: text, wire: text };
    }
    const role: unknown = traitOf(f.traits, "contextParam")?.name;
    if (f.inner !== "str" || (typeof role !== "string" && !has(f.traits, "hostLabel")))
      return undefined;
    const text = /arn/i.test(String(role))
      ? `arn:aws:${aws?.signing}:eu-west-1:123456789012:stream/thing`
      : /AccountId/.test(f.member)
        ? "123456789012"
        : "my-thing";
    return { ts: text, wire: text };
  };
  /** The names Effect code gives a shape's members, and those a member spreads into it. */
  const tsNames = (id: string): Map<string, string> =>
    new Map([
      ...Object.values<any>(shapes[id].members ?? {}).flatMap((m) =>
        has(m.traits, "spread") && shapes[m.target] ? [...tsNames(m.target)] : [],
      ),
      ...memberBases(shapes[id], target.samples!.memberName).map(
        (m) => [m.name, m.tsName] as [string, string],
      ),
    ]);
  const sampleStruct = (id: string, depth: number): { ts: any; wire: any } => {
    const ts: Record<string, unknown> = {};
    const wire: Record<string, unknown> = {};
    const names = tsNames(id);
    for (const f of fieldsOf(id)) {
      try {
        const v = sampleField(f, depth);
        ts[names.get(f.member)!] = v.ts;
        wire[f.wire] = v.wire;
      } catch (e) {
        if (!(e instanceof Unsupported) || f.required) throw e;
      }
    }
    return { ts, wire };
  };
  const sampleField = (f: Field, depth: number): { ts: unknown; wire: unknown } => {
    if (/Vec<u8>|distilled\.(File|Blob|Boxed|Encoded)/.test(f.inner)) refuse("no sample");
    if (f.target === "smithy.api#Timestamp" || shapes[f.target]?.type === "timestamp")
      refuse("no sample");
    const v = sampleOf(f.target, f.member, depth + 1);
    // A name of a header can't have a space.
    if (f.binding === "prefix") return { ts: { k1: "one two" }, wire: { k1: "one two" } };
    return f.inner === "distilled.Secret" && !(v.ts instanceof SampleSecret)
      ? { ts: new SampleSecret(String(v.ts)), wire: v.wire }
      : v;
  };
  /** A sampled value as Blood source, for the types that have no JSON to decode. */
  const literalOf = (id: string, wire: any): string => {
    const def = shapes[id];
    if (def?.type === "structure") {
      const parts = fieldsOf(id)
        .filter((f) => f.wire in wire)
        .map((f) => {
          const value =
            f.inner === "distilled.Secret"
              ? `distilled.Secret.new(${str(String(wire[f.wire]))})`
              : literalOf(f.target, wire[f.wire]);
          return `${f.name}: ${f.kind === "plain" ? value : `.Some(${value})`}`;
        });
      return `${target.namespace}.${typeName(id)} { ${parts.join(", ")} }`;
    }
    if (def?.type === "enum")
      return `${target.namespace}.${typeName(id)}.from_str(${str(String(wire))})`;
    if (def?.type === "list" || def?.type === "set")
      return `[${(wire as unknown[]).map((v) => literalOf(def.member.target, v)).join(", ")}]`;
    if (def?.type === "map") return refuse("no sample");
    if (typeRef(id) === "distilled.Secret") return `distilled.Secret.new(${str(String(wire))})`;
    if (typeRef(id) === "f64") return String(wire);
    return typeof wire === "string" ? str(wire) : String(wire);
  };
  const sampleCall = (op: OpEntry): BloodSample => {
    const { input } = io.get(op.id)!;
    const names = tsNames(input);
    const values: Record<string, unknown> = {};
    const literals: string[] = [];
    const kinds = new Set<string>();
    const token = op.def.traits?.["smithy.api#paginated"]?.inputToken;
    const fields = fieldsOf(input);
    const http = op.def.traits?.["smithy.api#http"];
    const params = target.endpointOf?.(local(op.id), String(http?.uri), http?.server)?.params ?? [];
    for (const f of fields) {
      if (f.binding === "payload" && !f.required && fields.some((x) => x.binding === "body"))
        continue;
      if (f.member === "nextLink" && token === "nextLink") continue;
      // Without what can be left out, a call shows the defaults.
      if (target.samples?.least && (!f.required || f.kind === "patch")) continue;
      try {
        if (has(f.traits, "console")) {
          literals.push(`${f.name}: .Some(${f.inner}.Remote { console_id: "cd:2" })`);
          values[names.get(f.member)!] = { _tag: "Remote", consoleId: "cd:2" };
          continue;
        }
        const v = placed(f, http, params) ?? sampleField(f, 0);
        const made = xml ? literalOf(f.target, v.wire) : undefined;
        values[names.get(f.member)!] = v.ts;
        const literal =
          made !== undefined && f.inner !== "str" && f.inner !== "distilled.Secret"
            ? made
            : f.inner === "str"
              ? str(String(v.wire))
              : f.inner === "distilled.Secret"
                ? `distilled.Secret.new(${str(String(v.wire))})`
                : `std.json.decode<${f.inner.replace(/\b(?<![.\w])([A-Z]\w*)\b/g, (n) => (/^(Vec|Map|Option|Set)$/.test(n) ? n : `${target.namespace}.${n}`))}>(${str(JSON.stringify(v.wire))})?`;
        literals.push(
          `${f.name}: ${f.kind === "plain" ? literal : f.kind === "patch" ? `.Set(${literal})` : `.Some(${literal})`}`,
        );
        kinds.add(`${f.binding}:${f.binding === "body" ? "" : f.inner.replace(/<.*/, "")}`);
      } catch (e) {
        if (!(e instanceof Unsupported) || f.required) throw e;
      }
    }
    const callback = callbacks.has(op.id)
      ? `, { ${downloads.has(op.id) ? "" : "move "}_ => () }`
      : "";
    const answer = ((): unknown => {
      const id = io.get(op.id)!.output;
      const kept = fieldsOf(id).filter((f) => !["header", "code", "prefix"].includes(f.binding));
      if (xml || target.grpc || callbacks.has(op.id) || kept.length === 0) return undefined;
      if (http?.storage === true || op.def.traits?.["distilled#graphql"]) return undefined;
      try {
        if (shapes[id].type === "union" && !aws) {
          const [first] = Object.values<any>(shapes[id].members);
          return {
            ...(sampleOf(first.target, "case").wire as object),
            ...Object.fromEntries(discriminators(first.target)),
          };
        }
        if (kept.length === 1 && kept[0].binding === "payload")
          return kept[0].inner === "str"
            ? undefined
            : sampleOf(kept[0].target, kept[0].member).wire;
        return Object.fromEntries(
          kept.flatMap((f) => {
            try {
              return [[f.wire, sampleField(f, 0).wire]];
            } catch (e) {
              if (!(e instanceof Unsupported) || f.required) throw e;
              return [];
            }
          }),
        );
      } catch (e) {
        if (!(e instanceof Unsupported)) throw e;
        return undefined;
      }
    })();
    const walk = walks.get(op.id);
    return {
      ...(answer === undefined ? {} : { output: answer }),
      ...(walk ? { pages: `${target.namespace}.${walk}` } : {}),
      operation: local(op.id),
      call: `${target.namespace}.${functionNames.get(op.id)}(${target.namespace}.${typeName(input)} { ${literals.join(", ")} }${callback})?`,
      input: values,
      errors: ((op.def.errors ?? []) as Array<{ target: string }>)
        .filter(({ target: id }) => opError(id) !== undefined)
        .map(({ target: id }) => `${target.namespace}.${typeName(id)}`),
      fails: unsure.has(op.id),
      streams: callbacks.has(op.id),
      signature: [http?.method, http?.contentType, http?.server, ...[...kinds].sort()].join(" "),
    };
  };

  // ---- Assemble ----
  const operations: string[] = [];
  const kept: OpEntry[] = [];
  for (const op of all) {
    try {
      const uri = String(op.def.traits?.["smithy.api#http"]?.uri ?? "");
      const why = target.endpointOf?.(local(op.id), uri, op.def.traits?.["smithy.api#http"]?.server)
        ? undefined
        : (blocked ?? target.blockedOperation?.(local(op.id)));
      if (why !== undefined) refuse(why);
      const { input, output } = io.get(op.id)!;
      const items = traitOf(op.def.traits ?? {}, "streamWhen")?.items;
      for (const id of reachableFrom(shapes, [input, output, ...(items ? [items] : [])])) {
        const lines = emitType(id);
        if (lines instanceof Unsupported) throw lines;
      }
      operations.push(...emitOperation(op));
      kept.push(op);
    } catch (e) {
      if (!(e instanceof Unsupported)) throw e;
      omitted.push({ operation: local(op.id), part: "operation", reason: e.message });
    }
  }
  const used = [
    ...reachableFrom(
      shapes,
      kept.flatMap((op) => [
        io.get(op.id)!.input,
        io.get(op.id)!.output,
        ...[traitOf(op.def.traits ?? {}, "streamWhen")?.items].filter((x) => typeof x === "string"),
      ]),
    ),
  ];
  for (const id of target.roots ?? [])
    for (const inner of reachableFrom(shapes, [id])) {
      const lines = emitType(inner);
      if (lines instanceof Unsupported) throw new Error(`${local(id)}: ${lines.message}`);
    }
  for (const id of reachableFrom(shapes, [
    ...(target.roots ?? []),
    ...kept.flatMap((op) =>
      ((op.def.errors ?? []) as any[])
        .filter((e) => opErrors.has(e.target))
        .flatMap((e) =>
          Object.entries<any>(shapes[e.target].members ?? {})
            .filter(([member]) => errorFields(e.target).some((f) => f.member === member))
            .map(([, m]) => m.target as string),
        ),
    ),
  ]))
    if (!used.includes(id)) used.push(id);
  const types = used
    .filter((id) => ["structure", "enum", "union"].includes(shapes[id].type))
    .sort((a, b) => typeName(a).localeCompare(typeName(b)))
    .flatMap((id) => emitType(id) as string[]);
  const errorIds = [
    ...new Set(
      kept.flatMap((op) => ((op.def.errors ?? []) as any[]).map((e) => e.target as string)),
    ),
  ]
    .filter((id) => opErrors.has(id))
    .sort((a, b) => typeName(a).localeCompare(typeName(b)));
  const errors = errorIds
    .filter((id) => !used.includes(id))
    .flatMap((id) => [
      ...doc(shapes[id].traits?.["smithy.api#documentation"]),
      `pub struct ${typeName(id)} {`,
      ...(hidden(id)
        ? [
            "    /// `<redacted>`: the API marks what it says here as sensitive. See `secret_message`.",
          ]
        : []),
      "    pub message: str",
      ...(hidden(id) ? ["    pub secret_message: distilled.Secret"] : []),
      "    pub code: Option<str>",
      ...errorFields(id).flatMap((f) => [
        ...doc(f.doc).map((l) => `    ${l}`),
        `    pub ${f.name}: Option<${f.type}>`,
      ]),
      "    pub response: distilled.Response",
      "}",
      "",
      `pub fn ${typeName(id)}.of(f: distilled.Failure) -> ${typeName(id)} {`,
      `    ${typeName(id)} { message: ${hidden(id) ? '"<redacted>", secret_message: distilled.Secret.new(f.message.clone())' : "f.message.clone()"}, code: f.code.clone(), ${errorFields(
        id,
      )
        .map(
          (f) => `${f.name}: f.${f.header ? "header_field" : "field"}<${f.type}>(${str(f.wire)}), `,
        )
        .join("")}response: f.response.clone() }`,
      "}",
      "",
      ...categorized(typeName(id), isOneOf(opErrors.get(id)!.categories)),
    ]);
  const samples: BloodSample[] = [];
  if (target.samples) {
    for (const op of kept) {
      try {
        samples.push(sampleCall(op));
      } catch (e) {
        if (!(e instanceof Unsupported)) throw e;
      }
    }
  }
  return {
    samples,
    types: file(target.namespace, types),
    errors: file(target.namespace, errors),
    operations: file(target.namespace, [
      ...describe(),
      ...(Object.keys(xmlTable).length
        ? [
            "/// How the types of this service's XML bodies are spelled: see `azure.xml_document`.",
            `priv const XML: str = ${str(JSON.stringify(xmlTable))}`,
            "",
          ]
        : []),
      ...operations,
    ]),
    endpoint: ownEndpoint,
    emitted: kept.length,
    omitted,
  };
};
