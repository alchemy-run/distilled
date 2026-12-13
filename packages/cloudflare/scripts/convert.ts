#!/usr/bin/env -S node --conditions=bun
/**
 * convert — Cloudflare's official OpenAPI description → one Smithy JSON model
 * per top-level resource in .generated-specs.
 *
 * Input:  specs/spec-mirror-cloudflare/specs/openapi.json
 *         (https://github.com/cloudflare/api-schemas, downloaded by the
 *         mirror's fetch-specs.ts)
 *         operation-names.json  (frozen module + name of every operation the
 *         SDK had when it was generated from the docs Markdown)
 *         patches/<resource>/*.json  (RFC-6902 ops on the converted models)
 * Output: .generated-specs/<resource>.json
 *
 * The pipeline:
 *
 *   0. Spec shapes the shared converter would misread: a read-only scalar
 *      wrapped in `allOf` becomes one scalar; a request body that is a
 *      union of objects becomes one object (enum values merged); an
 *      `allOf` with one union branch is distributed over that union.
 *   1. The v4 envelope. Every Cloudflare JSON response is
 *      `{ success, errors, messages, result, result_info }`; the protocol
 *      (src/protocol.ts) unwraps it, so an operation's output describes
 *      `result` only. A success response whose schema has a `result`
 *      property is replaced by that property's schema before conversion.
 *   2. Modules and names. An operation whose route is in
 *      operation-names.json keeps its module and name. Any other operation
 *      goes to the module most of its Cloudflare SDK group
 *      (`x-forge-group-name`) already lives in, and is named verbNoun from
 *      that group and its `x-forge-method-name`.
 *   3. Each module converts through the shared `convertOpenApiToSmithy`,
 *      with only the components its operations reach.
 *   4. The converter's generic traits are renamed to the
 *      `com.cloudflare.protocols` vocabulary `scripts/generate.ts` and the
 *      patches use, and list operations get their pagination trait from
 *      their `page` / `cursor` query parameters and `result_info`.
 *   5. finalizeConvert applies the patches.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import {
  convertOpenApiToSmithy,
  ERROR_MATCHERS_TRAIT as OPENAPI_ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT as OPENAPI_NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { pathToVerbNoun, toVerbNoun } from "@distilled.cloud/dev/codegen/rewrite-operation-ids";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { markJurisdictionOperations } from "./jurisdiction-layer.ts";

const root = path.resolve(import.meta.dirname, "..");
const SPEC_PATH = "specs/spec-mirror-cloudflare/specs/openapi.json";
const NAMES_PATH = path.join(root, "operation-names.json");
const OUT_DIR = path.join(root, ".generated-specs");

const NULLABLE_TRAIT = "com.cloudflare.protocols#nullable";
const ERROR_MATCHERS_TRAIT = "com.cloudflare.protocols#errorMatchers";
const ENVELOPE_PAYLOAD_TRAIT = "com.cloudflare.protocols#envelopePayload";
const BINARY_RESPONSE_BODY_TRAIT = "com.cloudflare.protocols#binaryResponseBody";
const FORM_DATA_FILE_TRAIT = "com.cloudflare.protocols#formDataFile";

const HTTP_METHODS = ["get", "post", "put", "patch", "delete", "head"] as const;

/**
 * One entry of operation-names.json: the one module and name of a route.
 * A route has one export; Cloudflare publishes no route under two names.
 */
interface NamedOperation {
  readonly resource: string;
  /** PascalCase operation shape name. */
  readonly name: string;
  readonly unstable?: boolean;
}

/** An operation picked for a module. */
interface Placed {
  readonly path: string;
  readonly method: (typeof HTTP_METHODS)[number];
  readonly name: string;
  readonly unstable: boolean;
}

const pascal = (s: string): string =>
  s
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");

const snake = (s: string): string => s.replace(/[^A-Za-z0-9]+/g, "_").toLowerCase();

// ---------------------------------------------------------------------------
// JSON pointer helpers
// ---------------------------------------------------------------------------

const resolveRef = (spec: any, ref: string): any => {
  let cur = spec;
  for (const raw of ref.slice(2).split("/")) {
    cur = cur?.[raw.replace(/~1/g, "/").replace(/~0/g, "~")];
  }
  return cur;
};

const deref = (spec: any, schema: any): any => {
  let cur = schema;
  for (let i = 0; i < 32 && cur && typeof cur.$ref === "string"; i++)
    cur = resolveRef(spec, cur.$ref);
  return cur;
};

/**
 * A property's schema through `$ref`s and `allOf`. An operation's response
 * is `allOf: [{ properties: { result: <its type> } }, <shared envelope>]`,
 * and the shared envelope declares `result` too, as a placeholder
 * (`anyOf: [object, array, string]`). A placeholder loses to any other
 * declaration; otherwise the declaration nearest the schema wins, and a
 * later branch wins a tie.
 */
const findProperty = (spec: any, schema: any, name: string): any => {
  const found: Array<{ schema: any; depth: number }> = [];
  collectPropertyAt(spec, schema, name, 0, found);
  const typed = found.filter((f) => !isPlaceholder(spec, f.schema));
  const pool = typed.length > 0 ? typed : found;
  let best: { schema: any; depth: number } | undefined;
  for (const f of pool) if (best === undefined || f.depth <= best.depth) best = f;
  return best?.schema;
};

const collectPropertyAt = (
  spec: any,
  schema: any,
  name: string,
  depth: number,
  out: Array<{ schema: any; depth: number }>,
): void => {
  const s = deref(spec, schema);
  if (!s || typeof s !== "object" || depth > 16) return;
  if (s.properties?.[name] !== undefined) out.push({ schema: s.properties[name], depth });
  for (const sub of s.allOf ?? []) collectPropertyAt(spec, sub, name, depth + 1, out);
};

/**
 * A schema that says nothing about its value's shape: an object without
 * properties, an array of such, or a union of those and bare scalars.
 */
const isPlaceholder = (spec: any, schema: any, depth = 0): boolean => {
  const s = deref(spec, schema);
  if (!s || typeof s !== "object" || depth > 8) return true;
  const arms = s.oneOf ?? s.anyOf;
  if (Array.isArray(arms)) {
    return arms.every((a: any) => {
      const d = deref(spec, a);
      return SCALAR_TYPES.has(d?.type) && !d.enum ? true : isPlaceholder(spec, d, depth + 1);
    });
  }
  if (s.type === "array") return s.items === undefined || isPlaceholder(spec, s.items, depth + 1);
  if (s.properties || s.allOf || s.additionalProperties || s.enum) return false;
  return s.type === undefined || s.type === "object";
};

/** Property names of an object schema through `$ref`s and `allOf`. */
const propertyNames = (spec: any, schema: any, depth = 0): Set<string> => {
  const s = deref(spec, schema);
  const out = new Set<string>();
  if (!s || typeof s !== "object" || depth > 16) return out;
  for (const k of Object.keys(s.properties ?? {})) out.add(k);
  for (const sub of [...(s.allOf ?? []), ...(s.oneOf ?? []), ...(s.anyOf ?? [])]) {
    for (const k of propertyNames(spec, sub, depth + 1)) out.add(k);
  }
  return out;
};

const isArraySchema = (spec: any, schema: any): boolean => {
  const s = deref(spec, schema);
  if (!s || typeof s !== "object") return false;
  if (s.type === "array") return true;
  return (s.allOf ?? []).some((sub: any) => isArraySchema(spec, sub));
};

/** Whether a schema converts to a structure (properties, no top-level union). */
const isObjectSchema = (spec: any, schema: any): boolean => {
  const s = deref(spec, schema);
  if (!s || typeof s !== "object" || s.oneOf || s.anyOf || s.type === "array") return false;
  return propertyNames(spec, s).size > 0;
};

// ---------------------------------------------------------------------------
// 0. Scalar allOf
// ---------------------------------------------------------------------------

const SCALAR_TYPES = new Set(["string", "number", "integer", "boolean"]);

/** Whether a schema is a plain scalar or only annotations (`readOnly`, `description`). */
const isScalarBranch = (spec: any, schema: any): boolean => {
  const s = deref(spec, schema);
  if (!s || typeof s !== "object") return false;
  if (s.properties || s.items || s.oneOf || s.anyOf || s.additionalProperties) return false;
  if (s.type !== undefined && !SCALAR_TYPES.has(s.type)) return false;
  return (s.allOf ?? []).every((b: any) => isScalarBranch(spec, b));
};

/**
 * Cloudflare marks a reused scalar read-only by wrapping it:
 * `allOf: [{ $ref: timestamp }, { type: string, readOnly: true }]`. The
 * shared converter reads an `allOf` as an object merge, so such a member
 * would come out `unknown`; merge the branches into one scalar schema.
 */
const mergeScalarAllOf = (spec: any): number => {
  let merged = 0;
  const flatten = (spec2: any, schema: any): Record<string, unknown> => {
    const s = deref(spec2, schema);
    const { allOf, ...own } = s;
    return Object.assign({}, ...(allOf ?? []).map((b: any) => flatten(spec2, b)), own);
  };
  const seen = new Set<unknown>();
  const walk = (node: any): void => {
    if (node === null || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const n of node) walk(n);
      return;
    }
    if (Array.isArray(node.allOf) && node.allOf.length > 0 && isScalarBranch(spec, node)) {
      const flat = flatten(spec, node);
      delete node.allOf;
      Object.assign(node, flat);
      merged++;
    }
    for (const v of Object.values(node)) walk(v);
  };
  walk(spec.paths);
  walk(spec.components);
  return merged;
};

/** Keywords that give a schema a shape; a schema without any has no type. */
const SHAPE_KEYWORDS = [
  "type",
  "properties",
  "items",
  "allOf",
  "oneOf",
  "anyOf",
  "additionalProperties",
  "enum",
  "$ref",
  "not",
  "const",
] as const;

/**
 * A schema with no type and a string `example` is a string (the IAM
 * resource-group `scope.key`, `"com.cloudflare.api.account.<id>"`); the
 * shared converter would make it `unknown`.
 */
const typeFromExamples = (spec: any): number => {
  let typed = 0;
  const seen = new Set<unknown>();
  const walk = (node: any): void => {
    if (node === null || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const n of node) walk(n);
      return;
    }
    // Media and response objects carry `example` too; only a schema counts.
    const isSchema = !("schema" in node) && !("content" in node);
    if (isSchema && typeof node.example === "string" && !SHAPE_KEYWORDS.some((k) => k in node)) {
      node.type = "string";
      typed++;
    }
    for (const [k, v] of Object.entries(node)) if (k !== "example" && k !== "examples") walk(v);
  };
  walk(spec.components?.schemas);
  for (const item of Object.values<any>(spec.paths)) {
    for (const method of HTTP_METHODS) {
      const op = item?.[method];
      walk(op?.requestBody);
      walk(op?.responses);
    }
  }
  return typed;
};

// ---------------------------------------------------------------------------
// 0b. Unions inside allOf
// ---------------------------------------------------------------------------

/** A schema that is only a `oneOf` / `anyOf` (a `type: object` beside it is allowed). */
const isPureUnion = (s: any): boolean =>
  !!s &&
  typeof s === "object" &&
  Array.isArray(s.oneOf ?? s.anyOf) &&
  !s.properties &&
  !s.allOf &&
  (s.type === undefined || s.type === "object");

/** The non-union arms of a union, nested unions flattened. */
const unionLeaves = (spec: any, schema: any, depth = 0): any[] | undefined => {
  const s = deref(spec, schema);
  if (depth > 8) return undefined;
  const out: any[] = [];
  for (const arm of s.oneOf ?? s.anyOf) {
    const a = deref(spec, arm);
    if (a?.type === "null") continue;
    if (isPureUnion(a)) {
      const inner = unionLeaves(spec, a, depth + 1);
      if (!inner) return undefined;
      out.push(...inner);
    } else if (a && typeof a === "object" && (a.properties || a.allOf || a.type === "object")) {
      out.push(arm);
    } else {
      return undefined;
    }
  }
  return out.length > 0 ? out : undefined;
};

/**
 * `allOf: [<union of objects>, <object>…]` is one of several objects that
 * all carry the other branches' fields (a DNS record is an A, CNAME, …
 * record plus `id`, `created_on`, …). The shared converter merges such a
 * union into one structure and keeps the first branch's scalar, so every
 * DNS record would decode as `type: "A"`. Distribute the intersection over
 * the union instead: `oneOf: [allOf: [<arm>, <object>…], …]`.
 */
const distributeAllOfUnions = (spec: any): number => {
  let distributed = 0;
  const seen = new Set<unknown>();
  // `owner`: the component the node sits in, which prefixes the arms' titles.
  const walk = (node: any, owner: string | undefined): void => {
    if (node === null || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const n of node) walk(n, owner);
      return;
    }
    if (Array.isArray(node.allOf) && !node.properties && !node.oneOf && !node.anyOf) {
      const unions = node.allOf.filter((b: any) => isPureUnion(deref(spec, b)));
      if (unions.length === 1) {
        const rest = node.allOf.filter((b: any) => b !== unions[0]);
        const leaves = unionLeaves(spec, unions[0]);
        if (leaves && rest.every((b: any) => isObjectSchema(spec, b))) {
          delete node.allOf;
          // Each arm is named after its owner and its record's title
          // (`dns-records_dns-record-response` + "A Record").
          node.oneOf = leaves.map((leaf) => {
            const title = deref(spec, leaf)?.title;
            const named = typeof title === "string" && owner !== undefined;
            return { ...(named ? { title: `${owner} ${title}` } : {}), allOf: [leaf, ...rest] };
          });
          distributed++;
        }
      }
    }
    for (const v of Object.values(node)) walk(v, owner);
  };
  for (const [key, schema] of Object.entries<any>(spec.components?.schemas ?? {}))
    walk(schema, key);
  walk(spec.components, undefined);
  walk(spec.paths, undefined);
  return distributed;
};

/**
 * `allOf: [<base>, <override>]` where the base declares a property as a
 * union (`zones_base.value`: string, number, boolean, object or array) and
 * the override narrows it (`always_online.value`: "on" | "off"). Every value
 * meets both, so the property's type is the narrower one, but the shared
 * converter keeps the first declaration of a property. Put the last
 * non-union declaration in a leading branch so it is the first.
 */
const narrowAllOfProperties = (spec: any): number => {
  let narrowed = 0;
  const declarations = (schema: any, out: Map<string, any[]>, depth = 0): void => {
    const s = deref(spec, schema);
    if (!s || typeof s !== "object" || depth > 16) return;
    for (const sub of s.allOf ?? []) declarations(sub, out, depth + 1);
    for (const [k, v] of Object.entries<any>(s.properties ?? {})) {
      if (!out.has(k)) out.set(k, []);
      out.get(k)!.push(v);
    }
  };
  const isUnion = (x: any) => {
    const d = deref(spec, x);
    return Array.isArray(d?.oneOf ?? d?.anyOf);
  };
  const seen = new Set<unknown>();
  const walk = (node: any): void => {
    if (node === null || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const n of node) walk(n);
      return;
    }
    if (Array.isArray(node.allOf) && node.allOf.length > 1) {
      const decls = new Map<string, any[]>();
      declarations({ allOf: node.allOf }, decls);
      const lead: Record<string, any> = {};
      for (const [k, list] of decls) {
        if (list.length < 2 || !isUnion(list[0])) continue;
        const narrow = list.filter((x) => !isUnion(x) && !isPlaceholder(spec, x)).at(-1);
        if (narrow !== undefined) lead[k] = narrow;
      }
      if (Object.keys(lead).length > 0) {
        node.allOf = [{ type: "object", properties: lead }, ...node.allOf];
        narrowed++;
      }
    }
    for (const v of Object.values(node)) walk(v);
  };
  walk(spec.components);
  walk(spec.paths);
  return narrowed;
};

/**
 * The shared converter names a union arm after its `$ref` and an inline arm
 * `Case<i>`. Cloudflare titles most of its object arms ("Self Hosted
 * Application"); move each titled inline arm into a component named after
 * the component it sits in and its title (`access_app_response` + "SaaS
 * Application" → `AccessAppResponseSaaSApplication`), so the arm and its
 * shape take that name.
 */
const nameUnionArmsByTitle = (spec: any): number => {
  const schemas: Record<string, any> = (spec.components.schemas ??= {});
  const taken = new Set(Object.keys(schemas).map(pascal));
  const byTitle = new Map<string, Map<unknown, string>>();
  let named = 0;
  const componentFor = (arm: any, owner: string | undefined): string => {
    const base = pascal(owner === undefined ? arm.title : `${owner} ${arm.title}`);
    const forTitle = byTitle.get(base) ?? new Map<unknown, string>();
    byTitle.set(base, forTitle);
    const known = forTitle.get(arm);
    if (known !== undefined) return known;
    let key = base;
    for (let n = 2; taken.has(key); n++) key = `${base}${n}`;
    taken.add(key);
    schemas[key] = arm;
    forTitle.set(arm, key);
    return key;
  };
  const seen = new Set<unknown>();
  const walk = (node: any, owner: string | undefined): void => {
    if (node === null || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const n of node) walk(n, owner);
      return;
    }
    for (const v of Object.values(node)) walk(v, owner);
    for (const key of ["oneOf", "anyOf"] as const) {
      const arms = node[key];
      if (!Array.isArray(arms)) continue;
      for (const [i, arm] of arms.entries()) {
        if (!arm || typeof arm !== "object" || arm.$ref || typeof arm.title !== "string") continue;
        if (!arm.properties && !arm.allOf) continue;
        if (pascal(arm.title) === "") continue;
        arms[i] = { $ref: `#/components/schemas/${componentFor(arm, owner)}` };
        named++;
      }
    }
  };
  for (const [key, schema] of Object.entries<any>({ ...schemas })) walk(schema, key);
  walk(spec.paths, undefined);
  return named;
};

// ---------------------------------------------------------------------------
// 1. The v4 envelope
// ---------------------------------------------------------------------------

/** What the envelope of one operation's success response says. */
interface Envelope {
  readonly resultIsArray: boolean;
  /** `result_info` property names (pagination fields). */
  readonly resultInfo: ReadonlySet<string>;
}

/**
 * Replace each JSON success response that carries a `result` with the
 * schema of `result`. An object result is wrapped in a one-branch `allOf`,
 * so every operation gets its own `<Op>Response` structure, as the
 * docs-based models had.
 */
const unwrapEnvelopes = (spec: any): Map<string, Envelope> => {
  const envelopes = new Map<string, Envelope>();
  for (const [route, item] of Object.entries<any>(spec.paths)) {
    for (const method of HTTP_METHODS) {
      const op = item?.[method];
      if (!op?.responses) continue;
      for (const [status, raw] of Object.entries<any>(op.responses)) {
        if (!/^2\d\d$/.test(status)) continue;
        const response = deref(spec, raw);
        const json = response?.content?.["application/json"];
        if (!json?.schema) continue;
        const result = findProperty(spec, json.schema, "result");
        if (result === undefined) continue;
        const info = findProperty(spec, json.schema, "result_info");
        envelopes.set(`${method.toUpperCase()} ${route}`, {
          resultIsArray: isArraySchema(spec, result),
          resultInfo: info === undefined ? new Set() : propertyNames(spec, info),
        });
        const schema = isObjectSchema(spec, result) ? { allOf: [result] } : result;
        op.responses[status] = {
          ...response,
          content: { ...response.content, "application/json": { ...json, schema } },
        };
      }
    }
  }
  return envelopes;
};

/** Properties of an object schema through `$ref`s and `allOf`, first declaration wins. */
const collectProperties = (spec: any, schema: any, out: Record<string, any>, depth = 0): void => {
  const s = deref(spec, schema);
  if (!s || typeof s !== "object" || depth > 16) return;
  for (const sub of s.allOf ?? []) collectProperties(spec, sub, out, depth + 1);
  for (const [k, v] of Object.entries<any>(s.properties ?? {})) {
    if (!(k in out)) {
      out[k] = v;
      continue;
    }
    // The same string enum in several branches (`type: "A"`, `type: "CNAME"`):
    // the merged member takes every branch's values.
    const a = deref(spec, out[k]);
    const b = deref(spec, v);
    if (
      a?.type === "string" &&
      b?.type === "string" &&
      Array.isArray(a.enum) &&
      Array.isArray(b.enum)
    ) {
      out[k] = { ...a, enum: [...new Set([...a.enum, ...b.enum])] };
    }
  }
};

/**
 * A request body that is one of several objects (`oneOf` / `anyOf`, nested
 * unions included) becomes one input whose members are the union of the
 * branches' members, all optional, as the docs-based models had. A string
 * enum several branches declare keeps all their values.
 */
const flattenUnionBodies = (spec: any): number => {
  let flattened = 0;
  for (const item of Object.values<any>(spec.paths)) {
    for (const method of HTTP_METHODS) {
      const body = deref(spec, item?.[method]?.requestBody);
      for (const media of Object.values<any>(body?.content ?? {})) {
        const s = deref(spec, media?.schema);
        if (!isPureUnion(s)) continue;
        const leaves = unionLeaves(spec, s);
        if (!leaves || !leaves.every((b: any) => isObjectSchema(spec, b))) continue;
        const properties: Record<string, any> = {};
        for (const leaf of leaves) collectProperties(spec, leaf, properties);
        media.schema = {
          type: "object",
          properties,
          ...(typeof s.description === "string" ? { description: s.description } : {}),
        };
        flattened++;
      }
    }
  }
  return flattened;
};

/**
 * Operations the spec serves from their own host (K2's per-stream data
 * plane, `https://{stream_id}.k2.cloudflarestorage.com`), by route.
 */
const operationHosts = (spec: any): Map<string, string> => {
  const base = spec.servers?.[0]?.url;
  const hosts = new Map<string, string>();
  for (const [route, item] of Object.entries<any>(spec.paths)) {
    for (const method of HTTP_METHODS) {
      const op = item?.[method];
      if (!op) continue;
      const url = (op.servers ?? item.servers)?.[0]?.url;
      if (typeof url === "string" && url !== base)
        hosts.set(`${method.toUpperCase()} ${route}`, url);
    }
  }
  return hosts;
};

/**
 * Cloudflare writes most parameter descriptions on the parameter's schema,
 * where the shared converter does not read them. Copy each one onto its
 * parameter.
 */
const parameterDescriptions = (spec: any): number => {
  let copied = 0;
  const fill = (p: any) => {
    const param = deref(spec, p);
    if (!param || typeof param.description === "string") return;
    const schema = deref(spec, param.schema);
    if (typeof schema?.description === "string") {
      param.description = schema.description;
      copied++;
    }
  };
  for (const p of Object.values<any>(spec.components?.parameters ?? {})) fill(p);
  for (const item of Object.values<any>(spec.paths)) {
    for (const p of item?.parameters ?? []) fill(p);
    for (const method of HTTP_METHODS) for (const p of item?.[method]?.parameters ?? []) fill(p);
  }
  return copied;
};

/**
 * Filter families (`name.exact`, `name.contains`, `account.id`) become one
 * object parameter per family, which the protocol expands back into dotted
 * keys (`deepQuery`, as the docs-based models had: `name?: { exact, … }`).
 * A family replaces a plain parameter of the same name. Returns the family
 * names of each route.
 */
const foldDottedQuery = (spec: any): Map<string, Set<string>> => {
  const folded = new Map<string, Set<string>>();
  for (const [route, item] of Object.entries<any>(spec.paths)) {
    for (const method of HTTP_METHODS) {
      const op = item?.[method];
      if (!op?.parameters) continue;
      const params = op.parameters.map((p: any) => deref(spec, p));
      const dotted = params.filter((p: any) => p?.in === "query" && p.name.includes("."));
      if (dotted.length === 0) continue;
      const families = new Map<string, any>();
      for (const p of dotted) {
        const [head, ...rest] = p.name.split(".");
        let node = families.get(head);
        if (!node) families.set(head, (node = { type: "object", properties: {} }));
        for (const [i, key] of rest.entries()) {
          // A key that is both a filter and a family (`a.b`, `a.b.c`) stays a family.
          const isFamily = (n: any) => n?.type === "object" && n.properties !== undefined;
          if (i === rest.length - 1) {
            if (isFamily(node.properties[key])) continue;
            const schema = deref(spec, p.schema) ?? { type: "string" };
            node.properties[key] =
              typeof p.description === "string"
                ? { ...schema, description: p.description }
                : schema;
          } else {
            if (!isFamily(node.properties[key]))
              node.properties[key] = { type: "object", properties: {} };
            node = node.properties[key];
          }
        }
      }
      const out: any[] = [];
      for (const [i, p] of params.entries()) {
        if (p?.in === "query" && p.name.includes(".")) continue;
        if (p?.in === "query" && families.has(p.name)) continue;
        out.push(op.parameters[i]);
      }
      for (const [name, schema] of families) out.push({ in: "query", name, schema });
      op.parameters = out;
      folded.set(`${method.toUpperCase()} ${route}`, new Set(families.keys()));
    }
  }
  return folded;
};

// ---------------------------------------------------------------------------
// 2. Modules and names
// ---------------------------------------------------------------------------

const groupOf = (op: any): string[] => {
  const g = op["x-forge-group-name"] ?? op["x-fern-sdk-group-name"];
  return typeof g === "string" ? g.split(".") : [];
};

/**
 * The name of an operation the frozen table does not cover: verbNoun from
 * its SDK group and method, else from its route.
 */
const deriveName = (spec: any, op: any, route: string, method: string): string => {
  const group = groupOf(op);
  const sdkMethod = op["x-forge-method-name"] ?? op["x-fern-sdk-method-name"];
  if (group.length > 0 && typeof sdkMethod === "string") {
    return pascal(toVerbNoun(pascal([...group.slice(1), sdkMethod].join("_"))));
  }
  const ok = deref(spec, op.responses?.["200"])?.content?.["application/json"]?.schema;
  return pascal(
    pathToVerbNoun(
      { path: route.replace(/^\/(accounts|zones|user)(\/\{[^}]+\})?/, ""), method },
      { returnsCollection: ok !== undefined && isArraySchema(spec, ok) },
    ),
  );
};

/** `/accounts/{account_id}/load_balancers/{id}` → its literal prefixes, longest first. */
const routePrefixes = (route: string): string[] => {
  const segs = route.split("/").filter(Boolean);
  const out: string[] = [];
  // At least one literal segment past the account / zone / user scope.
  const min = /^(accounts|zones)$/.test(segs[0] ?? "") ? 3 : 2;
  for (let n = segs.length; n >= min; n--) {
    if (/\{/.test(segs[n - 1]!)) continue;
    out.push(
      segs
        .slice(0, n)
        .join("/")
        .replace(/\{[^}]+\}/g, "{}"),
    );
  }
  return out;
};

/** Whether the spec says an operation is not generally available. */
const isPreGa = (op: any): boolean =>
  op["x-stability"] === "beta" ||
  op["x-fern-availability"] === "beta" ||
  op["x-fern-availability"] === "alpha";

const SCOPE_SUFFIX: Readonly<Record<string, string>> = {
  accounts: "ForAccount",
  zones: "ForZone",
  user: "ForUser",
};

const placeOperations = (
  spec: any,
  table: Readonly<Record<string, NamedOperation>>,
): Map<string, Placed[]> => {
  const modules = new Map<string, Placed[]>();
  const taken = new Map<string, Set<string>>();
  const place = (resource: string, p: Placed) => {
    if (!modules.has(resource)) modules.set(resource, []);
    modules.get(resource)!.push(p);
    if (!taken.has(resource)) taken.set(resource, new Set());
    taken.get(resource)!.add(p.name);
  };

  // Votes: which module the table's operations of each SDK group and tag use.
  const votes = new Map<string, Map<string, number>>();
  const vote = (key: string, resource: string) => {
    if (!votes.has(key)) votes.set(key, new Map());
    const v = votes.get(key)!;
    v.set(resource, (v.get(resource) ?? 0) + 1);
  };
  const unplaced: Array<{ route: string; method: (typeof HTTP_METHODS)[number]; op: any }> = [];
  for (const [route, item] of Object.entries<any>(spec.paths)) {
    for (const method of HTTP_METHODS) {
      const op = item?.[method];
      if (!op) continue;
      const e = table[`${method.toUpperCase()} ${route}`];
      if (e === undefined) {
        // Deprecated and Stainless-skipped operations stay out unless the
        // SDK already has them.
        if (op.deprecated === true || op["x-stainless-skip"] === true) continue;
        unplaced.push({ route, method, op });
        continue;
      }
      place(e.resource, { path: route, method, name: e.name, unstable: e.unstable === true });
      const group = groupOf(op);
      for (let n = group.length; n > 0; n--)
        vote(`group:${group.slice(0, n).join(".")}`, e.resource);
      for (const tag of op.tags ?? []) vote(`tag:${tag}`, e.resource);
      for (const prefix of routePrefixes(route)) vote(`route:${prefix}`, e.resource);
    }
  }
  const winner = (key: string): string | undefined => {
    const v = votes.get(key);
    if (!v) return undefined;
    return [...v].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]![0];
  };
  for (const { route, method, op } of unplaced) {
    const group = groupOf(op);
    let resource: string | undefined;
    for (let n = group.length; n > 0 && resource === undefined; n--) {
      resource = winner(`group:${group.slice(0, n).join(".")}`);
    }
    for (const prefix of routePrefixes(route)) resource ??= winner(`route:${prefix}`);
    for (const tag of op.tags ?? []) resource ??= winner(`tag:${tag}`);
    resource ??= group[0] !== undefined ? snake(group[0]) : "misc";
    const names = taken.get(resource) ?? new Set<string>();
    let name = deriveName(spec, op, route, method);
    if (names.has(name)) {
      const scope = SCOPE_SUFFIX[route.split("/")[1] ?? ""];
      if (scope && !names.has(`${name}${scope}`)) name = `${name}${scope}`;
    }
    for (let n = 2; names.has(name); n++) name = `${name.replace(/\d+$/, "")}${n}`;
    place(resource, { path: route, method, name, unstable: isPreGa(op) });
  }
  return modules;
};

// ---------------------------------------------------------------------------
// 3. One module's spec
// ---------------------------------------------------------------------------

/** The spec with only `ops` and the components they reach. */
const moduleSpec = (spec: any, ops: readonly Placed[]): any => {
  const paths: Record<string, any> = {};
  for (const p of ops) {
    const item = spec.paths[p.path];
    paths[p.path] ??= item.parameters ? { parameters: item.parameters } : {};
    paths[p.path][p.method] = item[p.method];
  }
  const components: Record<string, Record<string, unknown>> = {};
  const seen = new Set<string>();
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const n of node) walk(n);
      return;
    }
    if (node === null || typeof node !== "object") return;
    for (const [k, v] of Object.entries(node)) {
      if (k === "$ref" && typeof v === "string" && v.startsWith("#/components/")) {
        if (seen.has(v)) continue;
        seen.add(v);
        const [, , kind, name] = v.split("/");
        components[kind!] ??= {};
        const target = resolveRef(spec, v);
        components[kind!]![name!.replace(/~1/g, "/").replace(/~0/g, "~")] = target;
        walk(target);
      } else {
        walk(v);
      }
    }
  };
  walk(paths);
  return {
    ...spec,
    paths,
    components: { ...spec.components, ...components, schemas: components.schemas ?? {} },
  };
};

// ---------------------------------------------------------------------------
// 4. Cloudflare traits and pagination
// ---------------------------------------------------------------------------

const renameTraits = (node: unknown): void => {
  if (Array.isArray(node)) {
    for (const n of node) renameTraits(n);
    return;
  }
  if (node === null || typeof node !== "object") return;
  const obj = node as Record<string, any>;
  if (obj.traits && typeof obj.traits === "object") {
    const t = obj.traits;
    if (OPENAPI_NULLABLE_TRAIT in t) {
      t[NULLABLE_TRAIT] = t[OPENAPI_NULLABLE_TRAIT];
      delete t[OPENAPI_NULLABLE_TRAIT];
    }
    if (OPENAPI_ERROR_MATCHERS_TRAIT in t) {
      t[ERROR_MATCHERS_TRAIT] = t[OPENAPI_ERROR_MATCHERS_TRAIT];
      delete t[OPENAPI_ERROR_MATCHERS_TRAIT];
    }
  }
  for (const v of Object.values(obj)) renameTraits(v);
};

/**
 * The pagination trait a list operation's parameters and `result_info`
 * call for: page numbers (`page`), or a cursor (`cursor` in, `cursor` or
 * `cursors.after` in `result_info`).
 */
const paginationFor = (
  queryParams: ReadonlySet<string>,
  envelope: Envelope,
): Record<string, string> | undefined => {
  if (!envelope.resultIsArray) return undefined;
  const pageSize: Record<string, string> = queryParams.has("per_page")
    ? { pageSize: "perPage" }
    : queryParams.has("limit")
      ? { pageSize: "limit" }
      : {};
  if (queryParams.has("page") && envelope.resultInfo.has("page")) {
    return {
      mode: "page",
      inputToken: "page",
      outputToken: "resultInfo.page",
      items: "result",
      ...pageSize,
    };
  }
  if (queryParams.has("cursor") && envelope.resultInfo.has("cursor")) {
    return {
      mode: "cursor",
      inputToken: "cursor",
      outputToken: "resultInfo.cursor",
      items: "result",
      ...pageSize,
    };
  }
  if (queryParams.has("cursor") && envelope.resultInfo.has("cursors")) {
    return {
      mode: "cursor",
      inputToken: "cursor",
      outputToken: "resultInfo.cursors.after",
      items: "result",
    };
  }
  return undefined;
};

const HOST_TRAIT = "com.cloudflare.protocols#host";
const DEEP_QUERY_TRAIT = "com.cloudflare.protocols#deepQuery";

const cloudflareTraits = (
  model: any,
  envelopes: ReadonlyMap<string, Envelope>,
  hosts: ReadonlyMap<string, string>,
  deepQueries: ReadonlyMap<string, ReadonlySet<string>>,
): void => {
  renameTraits(model.shapes);
  const shapes = model.shapes as Record<string, any>;
  const isBlob = (target: string): boolean =>
    target === "smithy.api#Blob" ||
    (shapes[target]?.type === "list" && shapes[target].member?.target === "smithy.api#Blob");
  for (const op of Object.values<any>(shapes)) {
    if (op.type !== "operation") continue;
    const http = op.traits?.["smithy.api#http"];
    if (http?.method === "GET") op.traits["smithy.api#readonly"] = {};
    const route = `${http?.method} ${http?.uri}`;
    const output = shapes[op.output?.target];
    // The converter's bare-payload wrapper member is the envelope `result`.
    for (const [name, member] of Object.entries<any>(output?.members ?? {})) {
      if (!member.traits || !(RAW_RESPONSE_TRAIT in member.traits)) continue;
      delete member.traits[RAW_RESPONSE_TRAIT];
      delete member.traits["smithy.api#required"];
      member.traits[
        member.target === "smithy.api#Blob" ? BINARY_RESPONSE_BODY_TRAIT : ENVELOPE_PAYLOAD_TRAIT
      ] = {};
      if (name === "body") {
        output.members = { result: member };
      }
    }
    // A multipart request's file parts.
    const input = shapes[op.input?.target];
    if (http?.contentType === "multipart") {
      for (const member of Object.values<any>(input?.members ?? {})) {
        if (isBlob(member.target)) member.traits = { ...member.traits, [FORM_DATA_FILE_TRAIT]: {} };
      }
    }
    // Folded filter families serialize as dotted keys.
    const families = byRoute(deepQueries, route);
    for (const member of Object.values<any>(input?.members ?? {})) {
      const q = member.traits?.["smithy.api#httpQuery"];
      if (typeof q === "string" && families?.has(q)) {
        delete member.traits["smithy.api#httpQuery"];
        member.traits[DEEP_QUERY_TRAIT] = q;
      }
    }
    // The host's `{name}` placeholders are filled from label members.
    const host = byRoute(hosts, route);
    if (host !== undefined) {
      op.traits[HOST_TRAIT] = host;
      for (const [, name] of host.matchAll(/\{([^}]+)\}/g)) {
        if (input?.members && !(name! in input.members)) {
          input.members[name!] = {
            target: "smithy.api#String",
            traits: { "smithy.api#httpLabel": {}, "smithy.api#required": {} },
          };
        }
      }
    }
    const envelope = byRoute(envelopes, route);
    if (envelope && http?.method === "GET" && output?.members?.result) {
      const query = new Set(
        Object.values<any>(input?.members ?? {})
          .map((m) => m.traits?.["smithy.api#httpQuery"])
          .filter((q): q is string => typeof q === "string"),
      );
      const pagination = paginationFor(query, envelope);
      if (pagination) op.traits["smithy.api#paginated"] = pagination;
    }
  }
};

/** A route's entry; converted URIs have sanitized labels, so match by route shape. */
const byRoute = <V>(map: ReadonlyMap<string, V>, route: string): V | undefined => {
  const exact = map.get(route);
  if (exact !== undefined) return exact;
  const shape = (r: string) => r.replace(/\{[^}]+\}/g, "{}");
  const want = shape(route);
  for (const [k, v] of map) if (shape(k) === want) return v;
  return undefined;
};

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

export const convert = async ({ resource }: { resource?: string } = {}): Promise<void> => {
  const started = Date.now();
  const specPath = resolveSpecPath(root, SPEC_PATH);
  console.log("🛠️  cloudflare openapi → smithy");
  console.log(`   Spec:   ${specPath}`);
  console.log(`   Output: ${OUT_DIR}`);
  const spec = JSON.parse(fs.readFileSync(specPath, "utf8"));
  const table = JSON.parse(fs.readFileSync(NAMES_PATH, "utf8"));

  if (!resource) clearModels(OUT_DIR);
  const scalars = mergeScalarAllOf(spec);
  const typedFromExamples = typeFromExamples(spec);
  const narrowed = narrowAllOfProperties(spec);
  const unionBodies = flattenUnionBodies(spec);
  const distributed = distributeAllOfUnions(spec);
  const named = nameUnionArmsByTitle(spec);
  const hosts = operationHosts(spec);
  const described = parameterDescriptions(spec);
  const deepQueries = foldDottedQuery(spec);
  const envelopes = unwrapEnvelopes(spec);
  const modules = placeOperations(spec, table);
  const written = new Set<string>();
  let total = 0;
  for (const [name, ops] of [...modules].sort(([a], [b]) => a.localeCompare(b))) {
    if (resource && name !== resource) continue;
    const names = Object.fromEntries(
      ops.map((p) => [`${p.method.toUpperCase()} ${p.path}`, p.name]),
    );
    const unstable = new Set(ops.filter((p) => p.unstable).map((p) => `${p.method} ${p.path}`));
    const model = convertOpenApiToSmithy(moduleSpec(spec, ops), {
      namespace: `com.cloudflare.${name}`,
      serviceName: pascal(name),
      serviceVersion: "4.0",
      skipDeprecated: false,
      extraHttpMethods: ["head"],
      headerParams: true,
      binaryTypes: true,
      successStatuses: ["200", "201", "202", "204"],
      // Typed errors come from patches/<resource>/_errors.json: the spec
      // answers every failure with one `4XX` envelope.
      statusToErrorClass: {},
      operationNaming: "verbNoun",
      operationNames: names,
      unstableOperation: (_op, ctx) => unstable.has(`${ctx.method} ${ctx.path}`),
    });
    cloudflareTraits(model, envelopes, hosts, deepQueries);
    const opCount = Object.values<any>(model.shapes).filter((s) => s.type === "operation").length;
    total += opCount;
    writeModel(path.join(OUT_DIR, `${name}.json`), model);
    written.add(name);
  }
  console.log(
    `   converted ${total} operations into ${written.size} modules in ${Date.now() - started} ms` +
      ` (${scalars} scalar allOf merged, ${unionBodies} union request bodies flattened,` +
      ` ${distributed} allOf unions distributed, ${narrowed} allOf properties narrowed,` +
      ` ${named} union arms named by title,` +
      ` ${described} parameter descriptions copied, ${typedFromExamples} strings typed from examples,` +
      ` ${deepQueries.size} operations with filter families)`,
  );

  await finalizeConvert({
    root,
    outDir: OUT_DIR,
    include: (r) => written.has(r),
    operationNaming: "as-is",
    transform: (model, r) => {
      const marked = markJurisdictionOperations(model);
      return marked ? `🌍 ${r}: ${marked} operation(s) take the Jurisdiction layer` : undefined;
    },
  });
};

if (import.meta.main) {
  const at = process.argv.indexOf("--resource");
  await convert({ resource: at === -1 ? undefined : process.argv[at + 1] });
}
