#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON models in .generated-specs into an Effect SDK.
 *
 * Input:  .generated-specs/<resource>.json  (Smithy 2.0 models, one per resource)
 * Output: src/services/<resource>.ts  +  services/index.ts
 *
 * The smithy→SDK compiler and CLI pipeline live in
 * `@distilled.cloud/dev/codegen`; this script is Cloudflare's provider
 * spec: the envelope / form-data / nullable / key-dictionary trait
 * vocabulary and pipes, opaque union-cases, error matchers, resultInfo
 * injection, protocol/retry names, the import header, and route aliases.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { memberBases, smithyWireName } from "@distilled.cloud/dev/codegen/members";
import { camel, lowerFirst } from "@distilled.cloud/dev/codegen/naming";
import { defaultStrategyFields } from "@distilled.cloud/dev/codegen/pagination";

const ENVELOPE_PAYLOAD_TRAIT = "com.cloudflare.protocols#envelopePayload";
const NULLABLE_TRAIT = "com.cloudflare.protocols#nullable";
const ERROR_MATCHERS_TRAIT = "com.cloudflare.protocols#errorMatchers";
const FORM_DATA_FILE_TRAIT = "com.cloudflare.protocols#formDataFile";
const BINARY_RESPONSE_BODY_TRAIT = "com.cloudflare.protocols#binaryResponseBody";
const KEY_DICTIONARY_TRAIT = "com.cloudflare.protocols#keyDictionary";
const DEEP_QUERY_TRAIT = "com.cloudflare.protocols#deepQuery";
const HOST_TRAIT = "com.cloudflare.protocols#host";
const JURISDICTION_TRAIT = "com.cloudflare.protocols#jurisdiction";
const VERBATIM_PAYLOAD_TRAIT = "com.cloudflare.protocols#verbatimPayload";
const SENSITIVE_TRAIT = "smithy.api#sensitive";

type KeyDictionary = Record<string, string | ReadonlyArray<string>>;

// Docs wire names are snake_case; the TS surface is camelCase.
// Verbatim (emitted quoted) when camelizing would mangle the v0 surface:
// dashed keys ("cve-2021-44228"), digit segments ("lan_1", "tls_1_3"),
// and $-prefixed keys ("$metadata"). Leading underscores strip before
// camelizing ("_metadata" → "metadata", the converter's digit-prefix
// "_600" → "600"), and the first letter lowercases ("Host" → "host").
const memberName = (n: string) => {
  if (n.includes("-") || n.startsWith("$")) return n;
  const stripped = n.replace(/^_+/, "");
  if (/_\d/.test(stripped)) return stripped;
  return lowerFirst(camel(stripped));
};

const unionMemberWireNames = (
  shapes: Record<string, any>,
  unionId: string,
): Map<string, Set<string>> => {
  const wireNames = new Map<string, Set<string>>();
  const visited = new Set<string>();
  const pending = [unionId];
  for (let id = pending.pop(); id !== undefined; id = pending.pop()) {
    if (visited.has(id)) continue;
    visited.add(id);
    const shape = shapes[id];
    if (shape?.type === "union") {
      pending.push(...Object.values<{ target: string }>(shape.members ?? {}).map((m) => m.target));
    } else if (shape?.type === "list") {
      pending.push(shape.member.target);
    } else if (shape?.type === "map") {
      pending.push(shape.value.target);
    } else if (shape?.type === "structure") {
      for (const member of memberBases(shape, memberName)) {
        const spellings = wireNames.get(member.tsName) ?? new Set<string>();
        spellings.add(smithyWireName(member.traits, member.name, "other"));
        wireNames.set(member.tsName, spellings);
        pending.push(member.target);
      }
    }
  }
  return wireNames;
};

const wireSpellings = (entry: string | ReadonlyArray<string>): ReadonlyArray<string> =>
  typeof entry === "string" ? [entry] : entry;

const unionKeyDictionary = (
  shapes: Record<string, any>,
  unionId: string,
  curated: KeyDictionary,
): { dictionary: KeyDictionary; ambiguous: string[]; contested: string[] } => {
  const reachable = unionMemberWireNames(shapes, unionId);
  const derived: Array<[string, string]> = [];
  const wireOwners = new Map<string, string>();
  const ambiguous: string[] = [];
  for (const [tsName, spellings] of reachable) {
    const [wireName] = spellings;
    if (wireName === undefined) continue;
    if (spellings.size > 1) {
      if (!(tsName in curated)) ambiguous.push(`${tsName} (${[...spellings].join(", ")})`);
      continue;
    }
    const owner = wireOwners.get(wireName);
    if (owner !== undefined && owner !== tsName) {
      ambiguous.push(`${wireName} (${owner}, ${tsName})`);
      continue;
    }
    wireOwners.set(wireName, tsName);
    if (!(tsName in curated) && wireName !== tsName) derived.push([tsName, wireName]);
  }
  const contested: string[] = [];
  const kept = Object.entries(curated).filter(([tsName, entry]) => {
    const owners = wireSpellings(entry).flatMap((wireName) => {
      const owner = wireOwners.get(wireName);
      return owner !== undefined && owner !== tsName ? [`${wireName} -> ${owner}`] : [];
    });
    if (owners.length === 0) return true;
    if (reachable.has(tsName)) contested.push(`${tsName} (${owners.join(", ")})`);
    return false;
  });
  derived.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return { dictionary: Object.fromEntries([...kept, ...derived]), ambiguous, contested };
};

const unionKeyDictionaries = (model: any): Map<string, KeyDictionary> => {
  const shapes: Record<string, any> = model.shapes ?? {};
  const curated: KeyDictionary = model.metadata?.keyDictionary ?? {};
  const dictionaries = new Map<string, KeyDictionary>();
  const ambiguous: string[] = [];
  const contested: string[] = [];
  for (const id of Object.keys(shapes).filter((id) => shapes[id].type === "union")) {
    const union = unionKeyDictionary(shapes, id, curated);
    ambiguous.push(...union.ambiguous.map((problem) => `${id}: ${problem}`));
    contested.push(...union.contested.map((problem) => `${id}: ${problem}`));
    if (JSON.stringify(union.dictionary) !== JSON.stringify(curated)) {
      dictionaries.set(id, union.dictionary);
    }
  }
  if (ambiguous.length > 0) {
    throw new Error(
      `union members share a TS name across wire names, or a wire name across TS names; settle each in the model's /metadata/keyDictionary: ${ambiguous.join("; ")}`,
    );
  }
  if (contested.length > 0) {
    throw new Error(
      `curated key dictionary entries claim wire names that spec union members own, and their TS names are members of the same union; settle each in the model's /metadata/keyDictionary: ${contested.join("; ")}`,
    );
  }
  return dictionaries;
};

/** Cloudflare's provider spec for the shared smithy→SDK compiler. */
const makeCfSpec = (
  keyDictionary?: KeyDictionary,
  opAliases?: Array<{ alias: string; target: string }>,
  unionDictionaries?: ReadonlyMap<string, KeyDictionary>,
): SdkSpec => ({
  memberName,
  nullableTrait: NULLABLE_TRAIT,
  // v0 surface: every optional body member is `?: X | null` — the v4 API
  // freely returns explicit nulls for absent optional fields.
  optionalsNullable: true,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  extraBindings: [
    {
      // A member holding the whole envelope `result`; as a response's sole
      // member, the response IS the payload (bare arrays/scalars).
      trait: ENVELOPE_PAYLOAD_TRAIT,
      binding: "payload",
      pipe: "T.EnvelopePayload()",
      rootPipe: "T.EnvelopePayloadRoot()",
    },
    {
      trait: FORM_DATA_FILE_TRAIT,
      binding: "file",
      pipe: "T.FormDataFile()",
      // The protocol appends one part per file and accepts a bare file
      // (v0 surface: single-module snippet/worker uploads pass one File).
      tsType: "File | Blob | (File | Blob)[]",
    },
    {
      // Raw object GET body — delivered by the protocol as a lazy byte
      // stream instead of a decoded JSON payload.
      trait: BINARY_RESPONSE_BODY_TRAIT,
      binding: "binaryBody",
      pipe: "T.BinaryResponseBody()",
      tsType: "T.BinaryResponseBody",
    },
  ],

  memberTraitPipes: {
    [KEY_DICTIONARY_TRAIT]: "T.KeyDictionary",
    // Struct-valued query member expanded into dotted query params
    // (`account.id=…`) by core's buildRequest; value = wire base name.
    [DEEP_QUERY_TRAIT]: "T.DeepQuery",
    // Sensitive strings (tokens, credentials): the schema member carries
    // T.SensitiveValue; the protocol delivers Redacted values and accepts
    // string | Redacted on input.
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },

  // A body-bound Blob is a binary form part (e.g. the KV value). A whole-body
  // Blob (a raw object upload) is core's `RawBody`, set by the generator.
  memberTsType: (m) =>
    SENSITIVE_TRAIT in m.traits
      ? `string | Redacted.Redacted<string>${m.nullable ? " | null" : ""}`
      : m.target === "smithy.api#Blob"
        ? "string | File | Blob"
        : undefined,

  // Sensitive member types reference Redacted; pull the import in when used.
  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code,

  sourceNote: ".generated-specs",

  // The generic struct pipes (http trait, key dictionary), plus the
  // per-operation origin for inputs whose operation carries
  // `com.cloudflare.protocols#host` (K2's per-stream data plane).
  structPipes: ({ isOpIo, httpTrait, opTraits }) => [
    ...(httpTrait ? [`T.Http(${JSON.stringify(httpTrait)})`] : []),
    ...(typeof opTraits?.[HOST_TRAIT] === "string"
      ? [`T.Host(${JSON.stringify(opTraits[HOST_TRAIT])})`]
      : []),
    // Sends the Jurisdiction layer as `cf-r2-jurisdiction` when the call
    // has no `jurisdiction` (see scripts/jurisdiction-layer.ts).
    ...(opTraits?.[JURISDICTION_TRAIT] !== undefined ? ["T.Jurisdiction()"] : []),
    // An operation whose request body is user data (Pipelines ingest
    // records) must not have its opaque content renamed through the
    // service key dictionary.
    ...(keyDictionary && isOpIo && opTraits?.[VERBATIM_PAYLOAD_TRAIT] === undefined
      ? [`T.KeyDictionary(KEY_DICTIONARY)`]
      : []),
  ],

  // Op I/O roots carry the service key dictionary (inside the suspend, so it
  // survives core's Suspend resolution): the protocol reads it off the root
  // AST as the fallback wire mapping for opaque content.
  ...(keyDictionary
    ? {
        rootKeyDictionary: {
          dict: keyDictionary,
          doc: "Fallback camelCase→wire mapping for opaque content (mined from the distilled SDK).",
        },
      }
    : {}),

  // One pagination profile: the v4 envelope. Its protocol keeps the
  // envelope's `result_info` on the response (delivered as the injected
  // `resultInfo` member) so `.pages()`/`.items()` can advance.
  paginationProfiles: {
    envelope: {
      protocol: "CloudflarePaginatedProtocol",
      strategy: "cloudflarePaginate",
      // Page mode stops on an empty page or `result_info`; it needs no outputToken.
      requires: (t) => (t.mode === "page" ? ["inputToken"] : defaultStrategyFields(t)),
      itemsFallback: "result",
      syntheticOutputs: ["resultInfo"],
      injectOutputMember: {
        tsName: "resultInfo",
        interfaceLines: [
          `  /** Pagination info from the envelope's \`result_info\`. */`,
          `  resultInfo?: ResultInfo | null | undefined;`,
        ],
        structLine: `  "resultInfo": S.optional(S.NullOr(ResultInfo).pipe(T.ResultInfo())),`,
        imports: ["ResultInfo"],
      },
    },
  },

  // Cloudflare returns every union case's keys (null for the inactive
  // ones), so the protocol discriminates by key-set at decode time.
  unionStyle: "opaque-cases",
  // A union case's member-level dictionary (`{}` on a Worker binding's
  // `json` or `props`) travels on `T.UnionCases`.
  memberKeyDictionaryTrait: KEY_DICTIONARY_TRAIT,
  unionKeyDictionary: (id) => unionDictionaries?.get(id),

  operationDecl: {
    contextType: "CloudflareOpContext",
    commonErrorType: "CloudflareOpError",
    serviceErrors: "CloudflareServiceErrors",
    protocol: "CloudflareProtocol",
    retry: "Retry.Retry",
  },

  // Some routes exist under several distilled export names upstream.
  opAliases,
});

runGeneratorCli({
  description: "Generate the Cloudflare Effect SDK from the Smithy models",
  convert: ({ resource }) =>
    import("./spec-to-smithy.ts").then(({ convert }) => convert({ resource })),
  root: `${import.meta.dirname}/..`,
  excludeModel: (f) => f === "cloudflare.protocols.json",
  manualSpecsDir: "manual-specs",
  unstableOutDir: "src/unstable-services",
  // Per-service fallback key dictionary and route aliases arrive via the
  // model's metadata (baked into .generated-specs by spec-to-smithy).
  spec: (model) =>
    makeCfSpec(
      model.metadata?.keyDictionary,
      model.metadata?.opAliases,
      unionKeyDictionaries(model),
    ),
  // R2's S3 API, under the R2 import path; the layer is hand-written.
  append: (resource) =>
    resource === "r2" ? 'export { layerS3, S3CredentialsError } from "../layer-s3.ts";' : undefined,
});
