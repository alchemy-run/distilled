#!/usr/bin/env -S node --conditions=bun
/**
 * convert — Cloudflare's official OpenAPI description → one Smithy JSON model
 * per top-level resource in .generated-specs.
 *
 * Input:  specs/spec-mirror-cloudflare/specs/openapi.json
 *         (https://github.com/cloudflare/api-schemas, downloaded by the
 *         mirror's fetch-specs.ts)
 *         patches/<resource>/*.json  (RFC-6902 ops on the converted models)
 * Output: .generated-specs/<resource>.json
 *
 * The pipeline:
 *
 *   0. Spec shapes the shared converter would misread: a read-only scalar
 *      wrapped in `allOf` becomes one scalar; a union of string or integer
 *      constants becomes one enum; `required`-only union arms are dropped;
 *      a request body that is a union of objects becomes one object (enum
 *      values merged); an `allOf` with one union branch is distributed over
 *      that union; descriptions on a `$ref`'s target are copied to the
 *      property or parameter; an object query parameter is exploded.
 *   1. The v4 envelope. Every Cloudflare JSON response is
 *      `{ success, errors, messages, result, result_info }`; the protocol
 *      (src/protocol.ts) unwraps it, so an operation's output describes
 *      `result` only. A success response whose schema has a `result`
 *      property is replaced by that property's schema before conversion.
 *   2. Modules and names, from Cloudflare's SDK name of each operation
 *      (`x-fern-sdk-group-name` + `x-fern-sdk-method-name`, else a dotted
 *      operationId): module = the group's first segment, name = verb +
 *      the other segments + the rest of the method (`nameFromSdk`). An
 *      operation without one, or with one another operation of its module
 *      shares, is named PascalCase(operationId) and must be named by a
 *      patch (`patches/<module>/zz-operation-names.manual.json`); convert
 *      fails otherwise.
 *   3. Each module converts through the shared `convertOpenApiToSmithy`,
 *      with only the components its operations reach.
 *   4. The converter's generic traits are renamed to the
 *      `com.cloudflare.protocols` vocabulary `scripts/generate.ts` and the
 *      patches use, and list operations get their pagination trait from
 *      their `page` / `cursor` query parameters and `result_info`.
 *   5. finalizeConvert applies the patches, which name shapes the way the
 *      converter does. Then the shapes nothing reaches go, and the rest
 *      take their type names (`typeNames`): components without Cloudflare's
 *      product prefix, other shapes by their path from an operation or a
 *      component.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { clearModels, readModel, writeModel } from "@distilled.cloud/dev/codegen/models";
import {
  convertOpenApiToSmithy,
  ERROR_MATCHERS_TRAIT as OPENAPI_ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT as OPENAPI_NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { renameShapes, singularize } from "@distilled.cloud/dev/codegen/rewrite-operation-ids";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { markJurisdictionOperations } from "./jurisdiction-layer.ts";

const root = path.resolve(import.meta.dirname, "..");
const SPEC_PATH = "specs/spec-mirror-cloudflare/specs/openapi.json";
const OUT_DIR = path.join(root, ".generated-specs");

const NULLABLE_TRAIT = "com.cloudflare.protocols#nullable";
const ERROR_MATCHERS_TRAIT = "com.cloudflare.protocols#errorMatchers";
const ENVELOPE_PAYLOAD_TRAIT = "com.cloudflare.protocols#envelopePayload";
const BINARY_RESPONSE_BODY_TRAIT = "com.cloudflare.protocols#binaryResponseBody";
const FORM_DATA_FILE_TRAIT = "com.cloudflare.protocols#formDataFile";

const HTTP_METHODS = ["get", "post", "put", "patch", "delete", "head"] as const;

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

/**
 * A union whose every arm is a string constant or string enum
 * (`anyOf: [{ const: "document" }, { const: "stylesheet" }, …]`), or every
 * arm an integer one, is one enum; the shared converter would make a union
 * of one-value enums.
 */
const mergeEnumUnions = (spec: any): number => {
  let merged = 0;
  const values = (arm: any): string[] | undefined => {
    const a = deref(spec, arm);
    if (!a || typeof a !== "object") return undefined;
    if (a.properties || a.items || a.oneOf || a.anyOf || a.allOf || a.additionalProperties)
      return undefined;
    if (a.type !== undefined && !["string", "integer", "number"].includes(a.type)) return undefined;
    const vs = a.const !== undefined ? [a.const] : a.enum;
    if (!Array.isArray(vs) || vs.length === 0) return undefined;
    if (vs.every((v: unknown) => typeof v === "string")) return vs;
    if (vs.every((v: unknown) => Number.isInteger(v))) return vs;
    return undefined;
  };
  const seen = new Set<unknown>();
  const walk = (node: any): void => {
    if (node === null || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const n of node) walk(n);
      return;
    }
    for (const key of ["oneOf", "anyOf"] as const) {
      const arms = node[key];
      if (!Array.isArray(arms) || arms.length < 2 || node.properties) continue;
      const all = arms.map(values);
      if (all.some((v) => v === undefined)) continue;
      const flat = [...new Set(all.flat())];
      const strings = flat.every((v) => typeof v === "string");
      if (!strings && !flat.every((v) => typeof v === "number")) continue;
      delete node[key];
      node.type = strings ? "string" : "integer";
      node.enum = flat;
      merged++;
    }
    for (const v of Object.values(node)) walk(v);
  };
  walk(spec.paths);
  walk(spec.components);
  return merged;
};

/**
 * `properties` beside a `oneOf` / `anyOf` whose arms only list `required`
 * ones (`oneOf: [{ required: ["gre"] }, { required: ["ipsec"] }]`) is one
 * object: the arms say which properties must be set, not other shapes. The
 * shared converter would read a union of empty objects.
 */
const dropRequiredOnlyUnions = (spec: any): number => {
  let dropped = 0;
  const requiredOnly = (arm: any): boolean => {
    if (!arm || typeof arm !== "object" || arm.$ref) return false;
    const keys = Object.keys(arm).filter(
      (k) => k !== "required" && k !== "type" && k !== "description",
    );
    return keys.length === 0 && (arm.type === undefined || arm.type === "object");
  };
  const seen = new Set<unknown>();
  const walk = (node: any): void => {
    if (node === null || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const n of node) walk(n);
      return;
    }
    for (const key of ["oneOf", "anyOf"] as const) {
      if (node.properties && Array.isArray(node[key]) && node[key].every(requiredOnly)) {
        delete node[key];
        dropped++;
      }
    }
    for (const v of Object.values(node)) walk(v);
  };
  walk(spec.paths);
  walk(spec.components);
  return dropped;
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
  const walk = (node: any): void => {
    if (node === null || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const n of node) walk(n);
      return;
    }
    if (Array.isArray(node.allOf) && !node.properties && !node.oneOf && !node.anyOf) {
      const unions = node.allOf.filter((b: any) => isPureUnion(deref(spec, b)));
      if (unions.length === 1) {
        const rest = node.allOf.filter((b: any) => b !== unions[0]);
        const leaves = unionLeaves(spec, unions[0]);
        if (leaves && rest.every((b: any) => isObjectSchema(spec, b))) {
          delete node.allOf;
          // Each arm keeps its record's title ("A Record"), else the name of
          // the component it refers to (`rulesets_BlockRule` → "BlockRule"),
          // which names it.
          node.oneOf = leaves.map((leaf) => {
            const ref = typeof leaf?.$ref === "string" ? leaf.$ref.split("/").pop() : undefined;
            const title =
              deref(spec, leaf)?.title ??
              (ref === undefined ? undefined : componentTypeNames(ref)[0]);
            return { ...(typeof title === "string" ? { title } : {}), allOf: [leaf, ...rest] };
          });
          distributed++;
        }
      }
    }
    for (const v of Object.values(node)) walk(v);
  };
  walk(spec.components);
  walk(spec.paths);
  return distributed;
};

/**
 * `allOf: [<base>, <override>]` where the base declares a property as a
 * union (`zones_base.value`: string, number, boolean, object or array) and
 * the override narrows it (`always_online.value`: "on" | "off"). Every value
 * meets both, so the property's type is the narrower one, but the shared
 * converter keeps the first declaration of a property. Put the last
 * non-union declaration in a leading branch so it is the first. The same
 * holds for a plain scalar the override narrows to an enum
 * (`rulesets_Rule.action`: string, `rulesets_BlockRule.action`: "block").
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
  const isOpenScalar = (x: any) => {
    const d = deref(spec, x);
    return SCALAR_TYPES.has(d?.type) && d.enum === undefined && d.const === undefined && !d.allOf;
  };
  const isEnumOf = (x: any, type: string) => {
    const d = deref(spec, x);
    return (
      (d?.type === undefined || d.type === type) &&
      (Array.isArray(d?.enum) || d?.const !== undefined)
    );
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
        if (list.length < 2) continue;
        if (isUnion(list[0])) {
          const narrow = list.filter((x) => !isUnion(x) && !isPlaceholder(spec, x)).at(-1);
          if (narrow !== undefined) lead[k] = narrow;
        } else if (isOpenScalar(list[0])) {
          // `action: string` in the base, `action: "block"` in the override.
          const narrow = list.filter((x) => isEnumOf(x, deref(spec, list[0]).type)).at(-1);
          if (narrow !== undefined) lead[k] = narrow;
        }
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
 * shape are one shape however many operations reach them. Returns each such
 * component's title, which names its type (see {@link typeNames}).
 */
const nameUnionArmsByTitle = (spec: any): Map<string, string> => {
  const schemas: Record<string, any> = (spec.components.schemas ??= {});
  const taken = new Set(Object.keys(schemas).map(pascal));
  const byTitle = new Map<string, Map<unknown, string>>();
  const titles = new Map<string, string>();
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
    titles.set(key, arm.title);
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
      }
    }
  };
  for (const [key, schema] of Object.entries<any>({ ...schemas })) walk(schema, key);
  walk(spec.paths, undefined);
  return titles;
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
 * The description a schema carries: its own, else the one of the schema its
 * `$ref` names, else the first of its `allOf` branches'.
 */
const descriptionOf = (spec: any, schema: any, depth = 0): string | undefined => {
  if (!schema || typeof schema !== "object" || depth > 8) return undefined;
  if (typeof schema.description === "string") return schema.description;
  if (typeof schema.$ref === "string") {
    return descriptionOf(spec, resolveRef(spec, schema.$ref), depth + 1);
  }
  for (const branch of schema.allOf ?? []) {
    const d = descriptionOf(spec, branch, depth + 1);
    if (d !== undefined) return d;
  }
  return undefined;
};

/**
 * Cloudflare writes most parameter descriptions on the parameter's schema,
 * and most property descriptions on the component a property's `$ref`
 * names; the shared converter reads only a parameter's or a property's own.
 * Copy each one where it reads it.
 */
const parameterDescriptions = (spec: any): number => {
  let copied = 0;
  const fill = (p: any) => {
    const param = deref(spec, p);
    if (!param || typeof param.description === "string") return;
    const d = descriptionOf(spec, param.schema);
    if (d !== undefined) {
      param.description = d;
      copied++;
    }
  };
  for (const p of Object.values<any>(spec.components?.parameters ?? {})) fill(p);
  for (const item of Object.values<any>(spec.paths)) {
    for (const p of item?.parameters ?? []) fill(p);
    for (const method of HTTP_METHODS) for (const p of item?.[method]?.parameters ?? []) fill(p);
  }
  const seen = new Set<unknown>();
  const walk = (node: any): void => {
    if (node === null || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const n of node) walk(n);
      return;
    }
    if (node.properties && typeof node.properties === "object" && !Array.isArray(node.properties)) {
      for (const prop of Object.values<any>(node.properties)) {
        if (!prop || typeof prop !== "object" || typeof prop.description === "string") continue;
        const d = descriptionOf(spec, prop);
        if (d !== undefined) {
          prop.description = d;
          copied++;
        }
      }
    }
    for (const v of Object.values(node)) walk(v);
  };
  walk(spec.components);
  walk(spec.paths);
  return copied;
};

/**
 * A query parameter whose schema is an object is sent the OpenAPI default
 * way (`style: form`, `explode: true`): one query key per property
 * (`start_end_params` → `start=…&end=…`). Each property becomes its own
 * parameter.
 */
const explodeObjectQueryParams = (spec: any): number => {
  let exploded = 0;
  for (const item of Object.values<any>(spec.paths)) {
    for (const method of HTTP_METHODS) {
      const op = item?.[method];
      if (!op?.parameters) continue;
      const out: any[] = [];
      for (const raw of op.parameters) {
        const p = deref(spec, raw);
        const schema = deref(spec, p?.schema);
        const form = (p?.style ?? "form") === "form" && p?.explode !== false;
        if (p?.in !== "query" || !form || !schema?.properties) {
          out.push(raw);
          continue;
        }
        const required = new Set<string>(Array.isArray(schema.required) ? schema.required : []);
        for (const [name, prop] of Object.entries<any>(schema.properties)) {
          out.push({
            in: "query",
            name,
            required: p.required === true && required.has(name),
            schema: prop,
          });
        }
        exploded++;
      }
      op.parameters = out;
    }
  }
  return exploded;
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

/**
 * Cloudflare's SDK name of an operation, `<group>.<method>`
 * (`zero-trust.access.applications.list`): lowercase dotted kebab words.
 */
const SDK_OPERATION_ID = /^[a-z0-9][a-z0-9_-]*(?:\.[a-z0-9][a-z0-9_-]*)+$/;

interface SdkName {
  readonly group: readonly string[];
  readonly method: string;
}

/**
 * An operation's SDK group and method: its `x-fern-sdk-*` fields, else its
 * operationId when that is dotted. Cloudflare is moving the SDK name into
 * `operationId` (`<x-fern-sdk-group-name>.<x-fern-sdk-method-name>`) and
 * dropping the fields; until then a dotted operationId is often a team's
 * own (`destination.list` for `observability.destinations` `list`), so the
 * fields win.
 */
const sdkNameOf = (op: any): SdkName | undefined => {
  const group = op["x-fern-sdk-group-name"];
  const method = op["x-fern-sdk-method-name"];
  if (typeof group === "string" && group !== "" && typeof method === "string" && method !== "") {
    return { group: group.split("."), method };
  }
  const id = op.operationId;
  if (typeof id === "string" && SDK_OPERATION_ID.test(id)) {
    const parts = id.split(".");
    return { group: parts.slice(0, -1), method: parts.at(-1)! };
  }
  return undefined;
};

const words = (s: string): string[] => s.split(/[^A-Za-z0-9]+/).filter(Boolean);
/** {@link words}, camelCase split too: `K2StreamHTTPInput` → `K2`, `Stream`, `HTTP`, `Input`. */
const camelWords = (s: string): string[] =>
  words(s).flatMap((w) => w.split(/(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/));
const cap = (w: string): string => w.charAt(0).toUpperCase() + w.slice(1);

/** `singularize`, plus consonant + `os` plurals (`videos`, `logos`, `repos`) and `-kies` (`cookies`). */
const singular = (w: string): string => {
  if (/(?:cook|mov|zomb)ies$/i.test(w)) return w.slice(0, -1);
  const s = singularize(w);
  return s === w && w.length > 4 && /[^aeiou]os$/i.test(w) ? w.slice(0, -1) : s;
};

/**
 * Words that open an SDK method as its verb (`get`, `bulk-delete`,
 * `rotate-secret`). A method that opens with another word names a report or
 * a render (`timeseries-groups`, `screenshot`) and takes its verb from the
 * HTTP method; one that ends in a verb (`legacy-create`, `direct-upload`)
 * takes that.
 */
const LEADING_VERBS = new Set(
  (
    "abort accept ack activate add aggregate append apply archive begin bind bulk cancel check " +
    "classify cleanup clear clip close commit connect control copy count create deactivate decide " +
    "define delete diagnose disable disconnect dismiss download duplicate edit embed enable " +
    "evaluate execute export extend failover fix force fork generate get grant group ignore " +
    "import ingest insert inspect invalidate kick link list lookup make migrate move mute nack " +
    "notify opt patch pause pay peek poll populate post prepare preview pull purge push put query " +
    "read recall refresh release remember remove replace reprocess reset resolve respond restart " +
    "restore resubmit resume retry review revoke roll rollback rotate run scan scrape search send " +
    "consume produce " +
    "set shallow simulate start stop submit subscribe sync terminate test toggle transfer triage " +
    "trigger tune undelete undismiss ungroup unarchive unignore unlock unrevoke unsubscribe update " +
    "upload upsert validate verify"
  ).split(" "),
);

const HTTP_VERB: Readonly<Record<string, string>> = {
  get: "get",
  head: "get",
  post: "create",
  put: "update",
  patch: "edit",
  delete: "delete",
};

/**
 * Module and name from Cloudflare's SDK name. The module is the first group
 * segment (`zero-trust` → `zero_trust`); the name is the verb, then the
 * other group segments (the module when there are none), then the rest of
 * the method: `zero-trust.access.bookmarks.get` → `getAccessBookmark`,
 * `accounts.list` → `listAccounts`, `realtime.kit.meetings.participants`
 * `edit` → `editKitMeetingParticipant`, `cloudforce-one.threat-intel.events`
 * `bulk-create` → `bulkCreateThreatIntelEvents`. Every group segment names
 * one resource and is singular, but the last stays plural when the method
 * lists or works in bulk.
 */
const nameFromSdk = (sdk: SdkName, httpMethod: string): { module: string; name: string } => {
  const module = sdk.group[0]!.replace(/-/g, "_");
  let segments = sdk.group.length > 1 ? sdk.group.slice(1) : [sdk.group[0]!];
  let m = words(sdk.method);
  // A method with no verb whose group ends in one takes it:
  // `k2.data.consume` `records` → `consumeDataRecords`.
  const tail = segments.length > 1 ? segments.at(-1)! : undefined;
  if (tail !== undefined && LEADING_VERBS.has(tail) && !m.some((w) => LEADING_VERBS.has(w))) {
    m = [tail, ...m];
    segments = segments.slice(0, -1);
  }
  // `bulk-create` is one verb, `bulkCreate`.
  if (m[0] === "bulk" && m.length > 1 && LEADING_VERBS.has(m[1]!))
    m = [`bulk${cap(m[1]!)}`, ...m.slice(2)];
  const isVerb = (w: string) => LEADING_VERBS.has(w) || /^bulk[A-Z]/.test(w);
  const at = isVerb(m[0]!) ? 0 : isVerb(m.at(-1)!) ? m.length - 1 : -1;
  const verb = at === -1 ? HTTP_VERB[httpMethod]! : m[at]!;
  const rest = m.filter((_, i) => i !== at);
  const plural = verb === "list" || verb.startsWith("bulk");
  const nouns = segments.flatMap((segment, i) => {
    const ws = words(segment);
    if (i < segments.length - 1 || !plural) ws[ws.length - 1] = singular(ws.at(-1)!);
    return ws;
  });
  return { module, name: cap(verb) + joinWords([...nouns, ...rest]) };
};

/**
 * PascalCase words, a word repeated back to back once (`PoliciesPolicies`,
 * and `ZonesZone` → `Zone`).
 */
const joinWords = (ws: readonly string[]): string => {
  const out: string[] = [];
  for (const w of ws.flatMap(camelWords).map(cap)) {
    const last = out.at(-1);
    if (last !== undefined && singular(last).toLowerCase() === singular(w).toLowerCase()) {
      out[out.length - 1] = w;
      continue;
    }
    out.push(w);
  }
  return out.join("");
};

/** `/accounts/{account_id}/access/apps` ↔ `/zones/{zone_id}/access/apps`. */
const scopeTwin = (route: string): string | undefined => {
  const m = route.match(/^\/(accounts|zones)\/\{[^}]+\}(\/.*)?$/);
  if (!m) return undefined;
  return `${m[1] === "accounts" ? "zones" : "accounts"}/{}${m[2] ?? ""}`;
};

const routeShape = (route: string): string =>
  route
    .split("?")[0]!
    .replace(/^\//, "")
    .replace(/\{[^}]+\}/g, "{}");

/** A route without its `/accounts/{…}` or `/zones/{…}` scope, labels as `{}`. */
const unscoped = (route: string): string[] =>
  route
    .replace(/^\/(accounts|zones)\/\{[^}]+\}/, "")
    .split("/")
    .filter(Boolean)
    .map((s) => (s.includes("{") ? "{}" : s));

/**
 * The unscoped prefixes of a route that end in a literal, longest first:
 * `/accounts/{id}/security-center/insights/{id}/dismiss` →
 * `security-center/insights/{}/dismiss`, `security-center/insights`,
 * `security-center`; `/user/tokens` → `/user/tokens`, `/user`.
 */
const routePrefixes = (route: string): string[] => {
  const segs = unscoped(route);
  // Account and zone routes share prefixes; other roots (`/user`, K2's
  // `/subscriptions`) only among themselves.
  const scope = /^\/(accounts|zones)\/\{/.test(route) ? "" : "/";
  const out: string[] = [];
  for (let n = segs.length; n >= 1; n--) {
    if (segs[n - 1] !== "{}") out.push(scope + segs.slice(0, n).join("/"));
  }
  return out;
};

/** Whether the spec says an operation is not generally available. */
const isPreGa = (op: any): boolean =>
  op["x-stability"] === "beta" ||
  op["x-fern-availability"] === "beta" ||
  op["x-fern-availability"] === "alpha";

/** An operation picked for a module. */
interface Placed {
  readonly path: string;
  readonly method: (typeof HTTP_METHODS)[number];
  readonly name: string;
  readonly unstable: boolean;
  /**
   * The spec gives no SDK name, or one it gives another operation of the
   * module too: the operation is named `PascalCase(operationId)` here, and a
   * patch in `patches/<module>/` must name it.
   */
  readonly unnamed: boolean;
}

/**
 * Every operation's module and name. An operation the spec gives no SDK
 * name goes to the module of its account / zone twin, else of the named
 * operations that share the longest route prefix with it (scope left out),
 * else to the module its route's first segment names.
 */
const placeOperations = (spec: any): Map<string, Placed[]> => {
  interface Candidate {
    readonly route: string;
    readonly method: (typeof HTTP_METHODS)[number];
    readonly op: any;
    readonly named?: { module: string; name: string };
  }
  const candidates: Candidate[] = [];
  for (const [route, item] of Object.entries<any>(spec.paths)) {
    for (const method of HTTP_METHODS) {
      const op = item?.[method];
      // Stainless skips the operations it can't generate.
      if (!op || op["x-stainless-skip"] === true) continue;
      const sdk = sdkNameOf(op);
      candidates.push({ route, method, op, named: sdk && nameFromSdk(sdk, method) });
    }
  }

  const byTwin = new Map<string, string>();
  const votes = new Map<string, Map<string, number>>();
  const vote = (key: string, module: string) => {
    if (!votes.has(key)) votes.set(key, new Map());
    const v = votes.get(key)!;
    v.set(module, (v.get(module) ?? 0) + 1);
  };
  for (const c of candidates) {
    if (!c.named) continue;
    byTwin.set(`${c.method} ${routeShape(c.route)}`, c.named.module);
    for (const prefix of routePrefixes(c.route)) vote(prefix, c.named.module);
  }
  const winner = (key: string): string | undefined => {
    const v = votes.get(key);
    if (!v) return undefined;
    return [...v].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]![0];
  };
  const moduleOf = (c: Candidate): string => {
    if (c.named) return c.named.module;
    const twin = scopeTwin(c.route);
    let module = twin === undefined ? undefined : byTwin.get(`${c.method} ${twin}`);
    for (const prefix of routePrefixes(c.route)) module ??= winner(prefix);
    return module ?? snake(unscoped(c.route)[0] ?? "misc");
  };

  // A name two operations of a module would share names neither.
  const uses = new Map<string, number>();
  for (const c of candidates) {
    if (c.named)
      uses.set(
        `${c.named.module}.${c.named.name}`,
        (uses.get(`${c.named.module}.${c.named.name}`) ?? 0) + 1,
      );
  }
  const modules = new Map<string, Placed[]>();
  const taken = new Map<string, string>();
  for (const c of candidates) {
    const module = moduleOf(c);
    const unique = c.named !== undefined && uses.get(`${module}.${c.named.name}`) === 1;
    const name = unique
      ? c.named!.name
      : pascal(typeof c.op.operationId === "string" ? c.op.operationId : `${c.method} ${c.route}`);
    const key = `${module}.${name}`;
    const owner = `${c.method.toUpperCase()} ${c.route}`;
    if (taken.has(key)) {
      throw new Error(`convert: ${owner} and ${taken.get(key)} are both ${key}`);
    }
    taken.set(key, owner);
    if (!modules.has(module)) modules.set(module, []);
    modules.get(module)!.push({
      path: c.route,
      method: c.method,
      name,
      unstable: isPreGa(c.op),
      unnamed: !unique,
    });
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
// 6. Type names
// ---------------------------------------------------------------------------

/** Longest type name the path rule aims for; a longer one keeps fewer path segments. */
const MAX_TYPE_NAME = 60;

/** Names a generated service module imports (`scripts/generate.ts` header); no type takes one. */
const IMPORTED_NAMES = [
  "API",
  "C",
  "CloudflareOpContext",
  "CloudflareOpError",
  "CloudflarePaginatedProtocol",
  "CloudflareProtocol",
  "CloudflareServiceErrors",
  "Redacted",
  "ResultInfo",
  "Retry",
  "S",
  "T",
];

/** What the converter knows about the shapes of one module, before the patches. */
interface ShapeOrigins {
  /** Every shape id the converter wrote; a shape a patch adds or moves keeps its name. */
  readonly converted: ReadonlySet<string>;
  /** Shape name of a spec component → the names it may take, preferred first. */
  readonly components: ReadonlyMap<string, readonly string[]>;
  /** Shape name of a titled union arm → its title. */
  readonly titledArms: ReadonlyMap<string, string>;
  /** `METHOD route-shape` of each operation the spec names → its name. */
  readonly operations: ReadonlyMap<string, string>;
}

/**
 * The type names of a spec component, preferred first: its key without
 * Cloudflare's product prefix (`access_cors_headers` → `CorsHeaders`,
 * `dns-records_dns-record-response` → `DnsRecordResponse`) when at least
 * two words are left, then the whole key (`aaa_policies` → `AaaPolicies`,
 * `zones_zone` → `Zone`). The spec repeats some schemas under a numbered
 * key (`aaa_messages-2`); the number is the last resort.
 */
const componentTypeNames = (key: string): string[] => {
  const base = key.replace(/-\d+$/, "");
  const at = base.indexOf("_");
  const rest = at === -1 ? [] : camelWords(base.slice(at + 1));
  const out = rest.length >= 2 ? [joinWords(rest)] : [];
  out.push(joinWords(words(base)), joinWords(words(key)));
  // A type name starts with a letter (`zones_0rtt_value` → `Zones0rttValue`).
  return [...new Set(out.filter((n) => /^[A-Za-z]/.test(n)))];
};

/**
 * Shape name of each spec component, as the converter writes it (`pascal`
 * of the key, `Input` / `Output` for a direction's variant), → the names it
 * may take, preferred first.
 */
const componentNames = (spec: any): Map<string, string[]> => {
  const out = new Map<string, string[]>();
  for (const key of Object.keys(spec.components?.schemas ?? {})) {
    const names = componentTypeNames(key);
    for (const suffix of ["", "Input", "Output"]) {
      out.set(
        `${pascal(key)}${suffix}`,
        names.map((n) => `${n}${suffix}`),
      );
    }
  }
  return out;
};

/**
 * The label of a union arm, from the arm alone: its title, else the one
 * value of an enum member (`action: "block"` → `Block`), else a member no
 * other arm has (`url` → `Url`), else its kind (`String`, `List`).
 */
const armLabel = (
  shapes: Record<string, any>,
  origins: ShapeOrigins,
  arms: readonly string[],
  target: string,
): string => {
  const title = origins.titledArms.get(target.split("#")[1]!.replace(/(?:Input|Output)$/, ""));
  if (title !== undefined) return joinWords(words(title));
  const s = shapes[target];
  if (target.startsWith("smithy.api#")) return target.slice("smithy.api#".length);
  if (s?.type === "structure") {
    for (const member of Object.values<any>(s.members ?? {})) {
      const e = shapes[member.target];
      const values = e?.type === "enum" ? Object.values<any>(e.members ?? {}) : [];
      const value = values.length === 1 ? values[0].traits?.["smithy.api#enumValue"] : undefined;
      if (typeof value === "string" && words(value).length > 0) return joinWords(words(value));
    }
    const others = new Set(
      arms.filter((a) => a !== target).flatMap((a) => Object.keys(shapes[a]?.members ?? {})),
    );
    const own = Object.keys(s.members ?? {}).find((m) => !others.has(m) && words(m).length > 0);
    if (own !== undefined) return joinWords(words(own));
    return "Object";
  }
  if (s?.type === "union") {
    const inner = Object.values<any>(s.members ?? {}).map((m) => m.target);
    const labels = inner.map((t) => armLabel(shapes, origins, inner, t));
    return labels.length <= 3 && new Set(labels).size === labels.length
      ? labels.join("Or")
      : "Union";
  }
  if (s?.type === "list") return "List";
  if (s?.type === "map") return "Map";
  if (s?.type === "enum" || s?.type === "intEnum") {
    const values = Object.values<any>(s.members ?? {}).map(
      (m) => m.traits?.["smithy.api#enumValue"],
    );
    return values.length === 1 && words(String(values[0])).length > 0
      ? joinWords(words(String(values[0])))
      : "Enum";
  }
  return "Value";
};

/**
 * Remove the converter's shapes nothing reaches: the service, operations,
 * their errors and the shapes patches add hold what the SDK exports. The
 * converter writes an `Error<status>Body` shape for every documented error
 * response, which no Cloudflare operation returns typed.
 */
const pruneUnreachable = (model: any, origins: ShapeOrigins): number => {
  const shapes = model.shapes as Record<string, any>;
  const reached = new Set<string>();
  const stack = Object.keys(shapes).filter((id) => {
    const t = shapes[id].type;
    return t === "service" || t === "operation" || !origins.converted.has(id);
  });
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (reached.has(id) || shapes[id] === undefined) continue;
    reached.add(id);
    const visit = (node: unknown): void => {
      if (Array.isArray(node)) for (const n of node) visit(n);
      else if (node !== null && typeof node === "object") {
        for (const [k, v] of Object.entries(node)) {
          if (k === "target" && typeof v === "string") stack.push(v);
          else visit(v);
        }
      }
    };
    visit(shapes[id]);
  }
  let removed = 0;
  for (const id of Object.keys(shapes)) {
    if (!reached.has(id)) {
      delete shapes[id];
      removed++;
    }
  }
  return removed;
};

/**
 * Name the converter's shapes after the patches: an operation's input and
 * output `<Op>Request` / `<Op>Response`, a component by
 * {@link componentTypeNames}, and any other shape by the path from its
 * nearest named owner (`<Op>Response` + `meta` + `units` item →
 * `<Op>ResponseMetaUnit`). A list item takes the singular of the list's last
 * word, a union arm {@link armLabel}. A name over {@link MAX_TYPE_NAME}
 * characters keeps only as many trailing path segments as fit; a name
 * another shape has keeps more. Shapes a patch adds or moves, error shapes
 * and operations keep their names. Returns old id → new id.
 */
const typeNames = (model: any, origins: ShapeOrigins): Map<string, string> => {
  const shapes = model.shapes as Record<string, any>;
  const ns = Object.keys(shapes)[0]!.split("#")[0]!;
  const nameOf = (id: string) => id.split("#")[1]!;
  const renamable = (id: string): boolean => {
    const s = shapes[id];
    return (
      s !== undefined &&
      origins.converted.has(id) &&
      s.type !== "operation" &&
      s.type !== "service" &&
      s.traits?.["smithy.api#error"] === undefined
    );
  };
  // The converter suffixes an operation whose name a shape took first
  // (`GetLogRequest`, the input of `GetLog`); it gets its name back.
  const rename = new Map<string, string>();
  const opName = new Map<string, string>();
  for (const [id, s] of Object.entries(shapes)) {
    const http = s.type === "operation" ? s.traits?.["smithy.api#http"] : undefined;
    const want = http && origins.operations.get(`${http.method} ${routeShape(http.uri)}`);
    opName.set(id, want ?? nameOf(id));
    if (want !== undefined && want !== nameOf(id)) rename.set(id, `${ns}#${want}`);
  }
  const used = new Set([
    ...IMPORTED_NAMES,
    ...Object.keys(shapes)
      .filter((id) => !renamable(id))
      .map((id) => opName.get(id) ?? nameOf(id)),
  ]);
  const paths = new Map<string, string[]>();
  /** A component's other names, if its short name is taken. */
  const fallbacks = new Map<string, readonly string[]>();
  const queue: string[] = [];
  const root = (id: string | undefined, name: string) => {
    if (id === undefined || !renamable(id) || paths.has(id)) return;
    paths.set(id, [name]);
    queue.push(id);
  };
  for (const [id, s] of Object.entries(shapes)) {
    if (s.type !== "operation") continue;
    // `CreateRequest` takes `CreateRequestInput`, not `CreateRequestRequest`;
    // `GetLog` takes `GetLogInput` when an operation is `GetLogRequest`.
    const op = opName.get(id)!;
    const last = camelWords(op).at(-1);
    for (const [target, name, other] of [
      [s.input?.target, last === "Request" ? "Input" : "Request", "Input"],
      [s.output?.target, last === "Response" ? "Output" : "Response", "Output"],
    ] as const) {
      if (target === undefined || paths.has(target)) continue;
      root(target, `${op}${name}`);
      if (paths.has(target)) fallbacks.set(target, [`${op}${other}`]);
    }
  }
  // A documented error body: `<Op>Error<status>` when one operation has it.
  const bodies = new Map<string, Array<{ op: string; status: number }>>();
  for (const [id, s] of Object.entries(shapes)) {
    for (const b of s.traits?.["distilled.errors#bodies"] ?? []) {
      if (!bodies.has(b.target)) bodies.set(b.target, []);
      bodies.get(b.target)!.push({ op: nameOf(id), status: b.status });
    }
  }
  for (const [target, uses] of bodies) {
    root(
      target,
      uses.length === 1 ? `${uses[0]!.op}Error${uses[0]!.status}` : `Error${uses[0]!.status}Body`,
    );
  }
  for (const id of Object.keys(shapes)) {
    const component = origins.components.get(nameOf(id));
    if (
      component === undefined ||
      origins.titledArms.has(nameOf(id).replace(/(?:Input|Output)$/, ""))
    )
      continue;
    root(id, component[0]!);
    fallbacks.set(id, component.slice(1));
  }
  const child = (id: string | undefined, path: string[]) => {
    if (id === undefined || !renamable(id) || paths.has(id)) return;
    paths.set(id, path);
    queue.push(id);
  };
  /** A list item or map value: the singular of the last word, else `Item` / `Value`. */
  const element = (path: readonly string[], fallback: string): string[] => {
    const last = path.at(-1)!;
    const ws = camelWords(last);
    const one = singular(ws.at(-1)!);
    return one !== ws.at(-1)
      ? [...path.slice(0, -1), joinWords([...ws.slice(0, -1), one])]
      : [...path, fallback];
  };
  while (queue.length > 0) {
    const id = queue.shift()!;
    const s = shapes[id];
    const path = paths.get(id)!;
    if (s.type === "structure") {
      for (const [m, member] of Object.entries<any>(s.members ?? {})) {
        child(member.target, [...path, joinWords(words(m)) || "Value"]);
      }
    } else if (s.type === "list") {
      child(s.member?.target, element(path, "Item"));
    } else if (s.type === "map") {
      child(s.value?.target, element(path, "Value"));
    } else if (s.type === "union") {
      const arms = Object.values<any>(s.members ?? {}).map((m) => m.target);
      for (const arm of arms) child(arm, [...path, armLabel(shapes, origins, arms, arm)]);
    }
  }
  /** Names for a path, preferred first: all of it if it fits, then fewer middle segments, then more. */
  const candidates = (path: readonly string[]): string[] => {
    const full = joinWords(path);
    const out: string[] = [];
    const shorter: string[] = [];
    for (let k = path.length - 1; k >= 1; k--) {
      shorter.push(joinWords([path[0]!, ...path.slice(k)]));
    }
    if (full.length <= MAX_TYPE_NAME) out.push(full);
    const fit = shorter.filter((n) => n.length <= MAX_TYPE_NAME);
    // Then without the root's `Request` / `Response`: `<Op>` + the last segments.
    const stem = path[0]!.replace(/(?:Request|Response|Input|Output)$/, "");
    const stemmed: string[] = [];
    if (stem !== path[0]) {
      for (let k = path.length - 1; k >= 1; k--) stemmed.push(joinWords([stem, ...path.slice(k)]));
    }
    const stemFit = stemmed.filter((n) => n.length <= MAX_TYPE_NAME).reverse();
    out.push(
      ...fit.reverse(),
      ...stemFit,
      ...shorter.filter((n) => n.length > MAX_TYPE_NAME),
      full,
    );
    return [...new Set(out)];
  };
  // Shapes no path reaches keep their names; components and operation
  // inputs and outputs pick first, so a path never takes their names.
  for (const id of Object.keys(shapes)) if (renamable(id) && !paths.has(id)) used.add(nameOf(id));
  const ids = Object.keys(shapes).filter((id) => paths.has(id));
  const ordered = [
    ...ids.filter((id) => paths.get(id)!.length === 1),
    ...ids.filter((id) => paths.get(id)!.length > 1),
  ];
  for (const id of ordered) {
    const path = paths.get(id)!;
    const options = path.length === 1 ? [path[0]!, ...(fallbacks.get(id) ?? [])] : candidates(path);
    let name = options.find((n) => !used.has(n));
    for (let n = 2; name === undefined; n++)
      if (!used.has(`${options[0]}${n}`)) name = `${options[0]}${n}`;
    used.add(name);
    if (`${ns}#${name}` !== id) rename.set(id, `${ns}#${name}`);
  }
  return rename;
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

  if (!resource) clearModels(OUT_DIR);
  const scalars = mergeScalarAllOf(spec);
  const enumUnions = mergeEnumUnions(spec);
  const requiredUnions = dropRequiredOnlyUnions(spec);
  const typedFromExamples = typeFromExamples(spec);
  const narrowed = narrowAllOfProperties(spec);
  const unionBodies = flattenUnionBodies(spec);
  const distributed = distributeAllOfUnions(spec);
  const titledArms = nameUnionArmsByTitle(spec);
  const hosts = operationHosts(spec);
  const described = parameterDescriptions(spec);
  const exploded = explodeObjectQueryParams(spec);
  const deepQueries = foldDottedQuery(spec);
  const envelopes = unwrapEnvelopes(spec);
  const modules = placeOperations(spec);
  const origins = new Map<string, ShapeOrigins>();
  let total = 0;
  for (const [name, ops] of [...modules].sort(([a], [b]) => a.localeCompare(b))) {
    if (resource && name !== resource) continue;
    const names = Object.fromEntries(
      ops.map((p) => [`${p.method.toUpperCase()} ${p.path}`, p.name]),
    );
    const unstable = new Set(ops.filter((p) => p.unstable).map((p) => `${p.method} ${p.path}`));
    const own = moduleSpec(spec, ops);
    const model = convertOpenApiToSmithy(own, {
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
    origins.set(name, {
      converted: new Set(Object.keys(model.shapes)),
      components: componentNames(own),
      titledArms,
      operations: new Map(
        ops
          .filter((p) => !p.unnamed)
          .map((p) => [`${p.method.toUpperCase()} ${routeShape(p.path)}`, p.name]),
      ),
    });
    writeModel(path.join(OUT_DIR, `${name}.json`), model);
  }
  console.log(
    `   converted ${total} operations into ${origins.size} modules in ${Date.now() - started} ms` +
      ` (${scalars} scalar allOf merged, ${enumUnions} enum unions merged, ${requiredUnions} required-only unions dropped, ${unionBodies} union request bodies flattened,` +
      ` ${distributed} allOf unions distributed, ${narrowed} allOf properties narrowed,` +
      ` ${titledArms.size} union arms named by title,` +
      ` ${described} parameter descriptions copied, ${typedFromExamples} strings typed from examples,` +
      ` ${deepQueries.size} operations with filter families, ${exploded} object query parameters exploded)`,
  );

  await finalizeConvert({
    root,
    outDir: OUT_DIR,
    include: (r) => origins.has(r),
    operationNaming: "as-is",
    transform: (model, r) => {
      pruneUnreachable(model, origins.get(r)!);
      renameShapes(model, typeNames(model, origins.get(r)!));
      const marked = markJurisdictionOperations(model);
      return marked ? `🌍 ${r}: ${marked} operation(s) take the Jurisdiction layer` : undefined;
    },
  });

  // Every operation the spec names has its module and name, and every
  // other one a patch that names it.
  const problems: string[] = [];
  for (const [name, ops] of modules) {
    if (!origins.has(name)) continue;
    const model = readModel(path.join(OUT_DIR, `${name}.json`));
    const routes = new Map<string, string>();
    for (const [id, s] of Object.entries<any>(model.shapes)) {
      const http = s.type === "operation" ? s.traits?.["smithy.api#http"] : undefined;
      if (http) routes.set(`${http.method} ${routeShape(http.uri)}`, id.split("#")[1]!);
    }
    for (const p of ops) {
      const route = `${p.method.toUpperCase()} ${p.path}`;
      const now = routes.get(`${p.method.toUpperCase()} ${routeShape(p.path)}`);
      if (now === undefined)
        problems.push(`${name}: ${route} (${p.name}) is gone after the patches`);
      else if (p.unnamed && now === p.name)
        problems.push(
          `${name}: ${route} has no SDK name, or one another operation shares; name ${p.name} in patches/${name}/`,
        );
      else if (!p.unnamed && now !== p.name)
        problems.push(`${name}: ${route} is ${now}, not its SDK name ${p.name}`);
    }
  }
  if (problems.length > 0) {
    throw new Error(
      `convert: ${problems.length} operation(s) unnamed or lost:\n  ${problems.join("\n  ")}`,
    );
  }
};

if (import.meta.main) {
  const at = process.argv.indexOf("--resource");
  await convert({ resource: at === -1 ? undefined : process.argv[at + 1] });
}
