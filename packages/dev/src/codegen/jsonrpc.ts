/**
 * JSON-RPC 2.0 dialect: JSON Schema definitions plus a method table → one
 * Smithy model.
 *
 * Operation input is the method's params, output its result (`Unit` for a
 * notification or a method without params). Each operation carries
 *
 *   com.distilled.jsonrpc#method        "session/prompt"       the wire method
 *   com.distilled.jsonrpc#notification  {}                     no response
 *   com.distilled.jsonrpc#handledBy     ["agent"]              the peers that answer it
 *
 * and the service carries `com.distilled.jsonrpc#jsonRpc2` with the two peer
 * roles, so one model emits both roles: each peer calls the methods the other
 * handles and implements the ones it handles itself.
 *
 * Shapes convert through the OpenAPI converter after the definitions are
 * rewritten into what it reads: `const` becomes a one-value `enum`, unions of
 * literals become one enum, object members beside a union go into every arm,
 * and the arms of a definition's union get names of their own.
 *
 * An open union's catch-all arm (its discriminator any string, beside
 * `not: {anyOf: [the other arms' tags]}`) gets {@link JSONRPC_OPEN_TAG_TRAIT}
 * on that discriminator.
 */

import {
  convertOpenApiToSmithy,
  pascal,
  type OpenApiConvertOptions,
  type SmithyModel,
} from "./openapi.ts";
import { RENAME_METADATA_KEY, toVerbNoun } from "./rewrite-operation-ids.ts";
import type { TelemetryOptions } from "./telemetry.ts";

export const JSONRPC_PROTOCOL_TRAIT = "com.distilled.jsonrpc#jsonRpc2";
export const JSONRPC_METHOD_TRAIT = "com.distilled.jsonrpc#method";
export const JSONRPC_NOTIFICATION_TRAIT = "com.distilled.jsonrpc#notification";
export const JSONRPC_HANDLED_BY_TRAIT = "com.distilled.jsonrpc#handledBy";
/**
 * On the discriminator of an open union's catch-all arm: `{known: [...]}`,
 * the tags of the union's other arms, which the catch-all arm does not take.
 */
export const JSONRPC_OPEN_TAG_TRAIT = "com.distilled.jsonrpc#openTag";

/**
 * `finalizeConvert`'s `telemetry` for a JSON-RPC package: `rpc.system.name`
 * `jsonrpc`, and none of the HTTP defaults (response headers, path labels,
 * `traceparent` propagation). The span's `rpc.method` is the wire method.
 */
export const JSONRPC_TELEMETRY: TelemetryOptions = {
  system: "jsonrpc",
  responseHeaders: [],
  propagation: undefined,
  labelNamespace: false,
};

export type JsonRpcMethodKind = "request" | "notification";

export interface JsonRpcMethod<Peer extends string = string> {
  readonly method: string;
  readonly kind: JsonRpcMethodKind;
  readonly handledBy: Peer | "either";
  readonly params?: string;
  readonly result?: string;
  readonly name?: string;
}

export interface JsonRpcConvertOptions<Peer extends string = string> {
  readonly namespace: string;
  readonly serviceName: string;
  readonly version: string;
  readonly peers: readonly [Peer, Peer];
  readonly definitions: Readonly<Record<string, unknown>>;
  readonly methods: ReadonlyArray<JsonRpcMethod<NoInfer<Peer>>>;
  readonly sensitivePatterns?: OpenApiConvertOptions["sensitivePatterns"];
  readonly notSecretNouns?: OpenApiConvertOptions["notSecretNouns"];
}

type Schema = Readonly<Record<string, unknown>>;

const isSchema = (v: unknown): v is Schema =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const SCHEMA_MAP_KEYS = new Set(["properties", "patternProperties", "dependentSchemas"]);
const SCHEMA_LIST_KEYS = new Set(["allOf", "anyOf", "oneOf", "prefixItems"]);
const SCHEMA_KEYS = new Set([
  "items",
  "additionalProperties",
  "unevaluatedProperties",
  "unevaluatedItems",
  "contains",
  "propertyNames",
  "not",
  "if",
  "then",
  "else",
]);
const ANNOTATION_KEYS = new Set(["title", "description", "format", "default", "examples"]);
const UNCONVERTED_KEYS = new Set([
  "not",
  "propertyNames",
  "if",
  "then",
  "else",
  "unevaluatedProperties",
  "unevaluatedItems",
  "$comment",
  "$anchor",
]);
const OBJECT_KEYS = ["properties", "required", "additionalProperties", "patternProperties"];

const COMPONENTS = "#/components/schemas/";
const REF_PREFIXES = ["#/$defs/", "#/definitions/"];

const decodePointerToken = (token: string): string => token.replace(/~1/g, "/").replace(/~0/g, "~");
const encodePointerToken = (token: string): string =>
  token.replace(/~/g, "~0").replace(/\//g, "~1");

const isAnnotation = (key: string): boolean => ANNOTATION_KEYS.has(key) || key.startsWith("x-");

const unionKeyOf = (s: Schema): "anyOf" | "oneOf" | undefined => {
  if (Array.isArray(s.anyOf) && Array.isArray(s.oneOf)) {
    throw new Error(`a schema with both anyOf and oneOf is not supported: ${brief(s)}`);
  }
  if (Array.isArray(s.anyOf)) return "anyOf";
  if (Array.isArray(s.oneOf)) return "oneOf";
  return undefined;
};

const listOf = (v: unknown): readonly unknown[] => (Array.isArray(v) ? v : []);

const brief = (s: unknown): string => JSON.stringify(s).slice(0, 160);

const isNullSchema = (s: Schema): boolean =>
  s.type === "null" ||
  (Array.isArray(s.enum) && s.enum.length > 0 && s.enum.every((v) => v === null));

type LiteralType = "string" | "number" | "boolean";

const literalTypeOf = (v: unknown): LiteralType | undefined =>
  typeof v === "string"
    ? "string"
    : typeof v === "number"
      ? "number"
      : typeof v === "boolean"
        ? "boolean"
        : undefined;

const declaredLiteralType = (type: unknown): LiteralType | undefined =>
  type === "string"
    ? "string"
    : type === "integer" || type === "number"
      ? "number"
      : type === "boolean"
        ? "boolean"
        : undefined;

/** A union arm that is one value or more of one scalar type and nothing else. */
const literalArm = (s: Schema): { type: LiteralType; values: unknown[] } | undefined => {
  if (!Array.isArray(s.enum) || s.enum.length === 0) return undefined;
  if (!Object.keys(s).every((k) => k === "type" || k === "enum" || isAnnotation(k)))
    return undefined;
  const type = literalTypeOf(s.enum[0]);
  if (type === undefined || !s.enum.every((v) => literalTypeOf(v) === type)) return undefined;
  if (s.type !== undefined && declaredLiteralType(s.type) !== type) return undefined;
  return { type, values: s.enum };
};

/** A union arm that admits any value of one scalar type (an open enum's catch-all). */
const openScalarArm = (s: Schema): LiteralType | undefined =>
  Object.keys(s).every((k) => k === "type" || isAnnotation(k))
    ? declaredLiteralType(s.type)
    : undefined;

const constToEnum = (s: Schema): Schema => {
  if (!("const" in s)) return s;
  const { const: value, ...rest } = s;
  if (value === null) return { ...rest, type: "null" };
  const type = literalTypeOf(value);
  if (type === undefined)
    throw new Error(`const of an object or array is not supported: ${brief(s)}`);
  return {
    ...rest,
    enum: [value],
    ...(rest.type === undefined
      ? { type: type === "number" && Number.isInteger(value) ? "integer" : type }
      : {}),
  };
};

/**
 * `{type: "object"}` with nothing else admits any object; the OpenAPI
 * converter would make it a Document (`unknown`), so it becomes an open map.
 */
const openEmptyObject = (s: Schema): Schema => {
  const types = Array.isArray(s.type) ? s.type : [s.type];
  if (!types.includes("object") || types.some((t) => t !== "object" && t !== "null")) return s;
  const shaped = [
    "properties",
    "additionalProperties",
    "patternProperties",
    "allOf",
    "anyOf",
    "oneOf",
    "$ref",
  ];
  return shaped.some((k) => k in s) ? s : { ...s, additionalProperties: true };
};

/** `anyOf: [{const: a}, {const: b}, {type: string}]` → `{type: string, enum: [a, b]}`. */
const collapseLiteralUnion = (s: Schema, key: "anyOf" | "oneOf"): Schema | undefined => {
  const arms = listOf(s[key]).filter(isSchema);
  const real = arms.filter((a) => !isNullSchema(a));
  const literals = real.map(literalArm);
  if (literals.every((l) => l === undefined)) return undefined;
  const types = new Set<LiteralType>();
  const values: unknown[] = [];
  for (const [i, arm] of real.entries()) {
    const literal = literals[i];
    if (literal !== undefined) {
      types.add(literal.type);
      for (const v of literal.values) if (!values.includes(v)) values.push(v);
      continue;
    }
    const open = openScalarArm(arm);
    if (open === undefined) return undefined;
    types.add(open);
  }
  if (types.size !== 1) return undefined;
  const [type] = types;
  const numeric =
    type === "number" && real.every((a) => a.type === undefined || a.type === "integer");
  const { [key]: _arms, ...rest } = s;
  const collapsed: Schema = { ...rest, type: numeric ? "integer" : type, enum: values };
  return real.length === arms.length
    ? collapsed
    : { ...rest, anyOf: [{ type: collapsed.type, enum: values }, { type: "null" }] };
};

/**
 * The arms of a union, with arms that are themselves bare unions spliced in.
 * Keywords the OpenAPI converter never reads (`not`, `if`, ...) do not stop
 * a splice: the arm would lose them in conversion anyway.
 */
const spliceArms = (arms: readonly Schema[]): Schema[] =>
  arms.flatMap((arm) => {
    const key = unionKeyOf(arm);
    if (key === undefined) return [arm];
    const structural = Object.keys(arm).filter(
      (k) => !isAnnotation(k) && !UNCONVERTED_KEYS.has(k) && k !== key,
    );
    return structural.length === 0 ? spliceArms(listOf(arm[key]).filter(isSchema)) : [arm];
  });

/**
 * `{properties, required, anyOf: [A, B]}` means "the members AND one arm".
 * The OpenAPI converter reads the union and drops the members, so each arm
 * gets them: `anyOf: [allOf[A, members], allOf[B, members]]`. The arm comes
 * first so its narrower declaration of a shared member (a discriminator
 * literal) wins over the base's.
 */
const distributeBase = (s: Schema, key: "anyOf" | "oneOf"): Schema => {
  if (!OBJECT_KEYS.some((k) => k in s)) return s;
  const base: Record<string, unknown> = { type: "object" };
  const outer: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(s)) {
    if (k === key) continue;
    if (OBJECT_KEYS.includes(k) || k === "type") base[k] = v;
    else outer[k] = v;
  }
  if (base.type !== "object") {
    throw new Error(`object members beside a union on a non-object schema: ${brief(s)}`);
  }
  const arms = spliceArms(listOf(s[key]).filter(isSchema)).map((arm) => {
    if (isNullSchema(arm) || literalArm(arm) !== undefined || openScalarArm(arm) !== undefined) {
      throw new Error(`object members beside a union with a non-object arm ${brief(arm)}`);
    }
    return {
      ...(typeof arm.title === "string" ? { title: arm.title } : {}),
      allOf: [arm, base],
    };
  });
  return { ...outer, [key]: arms };
};

const normalizeSchema = (node: unknown, refs: (ref: string) => string): unknown => {
  if (!isSchema(node)) return node;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node)) {
    if (k === "$ref") {
      if (typeof v !== "string") throw new Error(`$ref is not a string: ${brief(node)}`);
      out[k] = refs(v);
    } else if (SCHEMA_MAP_KEYS.has(k) && isSchema(v)) {
      out[k] = Object.fromEntries(
        Object.entries(v).map(([p, sub]) => [p, normalizeSchema(sub, refs)]),
      );
    } else if (SCHEMA_LIST_KEYS.has(k) && Array.isArray(v)) {
      out[k] = v.map((sub) => normalizeSchema(sub, refs));
    } else if (SCHEMA_KEYS.has(k)) {
      out[k] = normalizeSchema(v, refs);
    } else if (k === "$defs" || k === "definitions") {
      throw new Error(`nested ${k} are not supported: ${brief(node)}`);
    } else {
      out[k] = v;
    }
  }
  let s = openEmptyObject(constToEnum(out));
  const key = unionKeyOf(s);
  if (key === undefined) return s;
  const collapsed = collapseLiteralUnion(s, key);
  if (collapsed !== undefined) return collapsed;
  s = distributeBase(s, key);
  return s;
};

/** The arms of `s` if it is only a union of objects, inline or behind a `$ref`. */
const objectUnionArms = (
  s: Schema,
  definitions: Readonly<Record<string, unknown>>,
): readonly Schema[] | undefined => {
  const target =
    typeof s.$ref === "string" && Object.keys(s).every((k) => k === "$ref" || isAnnotation(k))
      ? definitions[definitionOf(s.$ref)]
      : s;
  if (!isSchema(target)) return undefined;
  const key = unionKeyOf(target);
  if (key === undefined) return undefined;
  const structural = Object.keys(target).filter(
    (k) => !isAnnotation(k) && !UNCONVERTED_KEYS.has(k) && k !== key,
  );
  if (structural.length > 0) return undefined;
  const arms = listOf(target[key]).filter(isSchema);
  return arms.every(
    (a) => !isNullSchema(a) && literalArm(a) === undefined && openScalarArm(a) === undefined,
  )
    ? arms
    : undefined;
};

/**
 * `{allOf: [U, X]}` where `U` is a union of objects means "one arm of `U`,
 * and `X`". The OpenAPI converter flattens `U` into optional members, so the
 * schema becomes the union `anyOf: [allOf[U1, X], allOf[U2, X], ...]`.
 */
const distributeAllOf = (node: Schema, definitions: Readonly<Record<string, unknown>>): Schema => {
  const entries = listOf(node.allOf).filter(isSchema);
  const at = entries.findIndex((entry) => objectUnionArms(entry, definitions) !== undefined);
  if (at === -1) return node;
  if (unionKeyOf(node) !== undefined) {
    throw new Error(`allOf over a union beside a union is not supported: ${brief(node)}`);
  }
  const annotations: Record<string, unknown> = {};
  const own: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node)) {
    if (k === "allOf") continue;
    if (isAnnotation(k)) annotations[k] = v;
    else own[k] = v;
  }
  const rest = [
    ...entries.filter((_, i) => i !== at),
    ...(Object.keys(own).length > 0 ? [own] : []),
  ];
  if (rest.length === 0) return node;
  return {
    ...annotations,
    anyOf: objectUnionArms(entries[at]!, definitions)!.map((arm) => ({
      ...(typeof arm.title === "string" ? { title: arm.title } : {}),
      allOf: [arm, ...rest],
    })),
  };
};

const distributeAllOfDeep = (
  node: unknown,
  definitions: Readonly<Record<string, unknown>>,
): unknown => {
  if (Array.isArray(node)) return node.map((sub) => distributeAllOfDeep(sub, definitions));
  if (!isSchema(node)) return node;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node)) {
    out[k] =
      SCHEMA_MAP_KEYS.has(k) && isSchema(v)
        ? Object.fromEntries(
            Object.entries(v).map(([p, sub]) => [p, distributeAllOfDeep(sub, definitions)]),
          )
        : SCHEMA_LIST_KEYS.has(k) || SCHEMA_KEYS.has(k)
          ? distributeAllOfDeep(v, definitions)
          : v;
  }
  return distributeAllOf(out, definitions);
};

/** {@link distributeAllOf} everywhere, until a union reached through another is distributed too. */
const distributeAllOfUnions = (definitions: Record<string, unknown>): void => {
  for (let round = 0; round < 16; round++) {
    let changed = false;
    for (const [name, def] of Object.entries(definitions)) {
      const next = distributeAllOfDeep(def, definitions);
      if (JSON.stringify(next) === JSON.stringify(def)) continue;
      definitions[name] = next;
      changed = true;
    }
    if (!changed) return;
  }
  throw new Error("allOf over unions does not settle: a union extends itself");
};

/** `{d: one value}` members an arm requires, own or through an inline `allOf`. */
const tagsOf = (arm: Schema): Map<string, unknown> => {
  const tags = new Map<string, unknown>();
  const visit = (s: Schema): void => {
    const required = new Set(Array.isArray(s.required) ? s.required : []);
    if (isSchema(s.properties)) {
      for (const [name, prop] of Object.entries(s.properties)) {
        if (!required.has(name) || !isSchema(prop)) continue;
        const literal = literalArm(prop);
        if (literal?.values.length === 1) tags.set(name, literal.values[0]);
      }
    }
    if (Array.isArray(s.allOf))
      for (const sub of s.allOf) if (isSchema(sub) && sub.$ref === undefined) visit(sub);
  };
  const key = unionKeyOf(arm);
  if (key !== undefined) {
    const each = listOf(arm[key]).filter(isSchema).map(tagsOf);
    for (const [name, value] of each[0] ?? []) {
      if (each.every((t) => t.has(name) && t.get(name) === value)) tags.set(name, value);
    }
  }
  visit(arm);
  return tags;
};

/** Each arm's tags, less the ones every arm shares (they don't tell arms apart). */
const distinctTags = (arms: readonly unknown[]): Array<Map<string, unknown>> => {
  const all = arms.map((arm) =>
    isSchema(arm) && !isNullSchema(arm) && aliasOf(arm) === undefined ? tagsOf(arm) : undefined,
  );
  const tagged = all.filter((t): t is Map<string, unknown> => t !== undefined);
  const shared = new Set(
    [...(tagged[0]?.keys() ?? [])].filter(
      (name) => tagged.length > 1 && tagged.every((t) => t.get(name) === tagged[0]!.get(name)),
    ),
  );
  return all.map((t) => new Map([...(t ?? [])].filter(([name]) => !shared.has(name))));
};

/** The definition an arm only aliases (`{$ref}` or `{allOf: [{$ref}]}` plus annotations). */
const aliasOf = (arm: Schema): string | undefined => {
  const structural = Object.keys(arm).filter((k) => !isAnnotation(k));
  if (structural.length === 1 && typeof arm.$ref === "string") return arm.$ref;
  if (structural.length === 1 && Array.isArray(arm.allOf) && arm.allOf.length === 1) {
    const only = arm.allOf[0];
    if (isSchema(only) && typeof only.$ref === "string" && Object.keys(only).length === 1)
      return only.$ref;
  }
  return undefined;
};

const definitionOf = (ref: string): string => decodePointerToken(ref.slice(COMPONENTS.length));

const countRefs = (definitions: Readonly<Record<string, unknown>>): Map<string, number> => {
  const counts = new Map<string, number>();
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!isSchema(node)) return;
    if (typeof node.$ref === "string") {
      const name = definitionOf(node.$ref);
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    for (const v of Object.values(node)) visit(v);
  };
  Object.values(definitions).forEach(visit);
  return counts;
};

/**
 * Give the arms of each definition's union a definition of their own, so
 * their shapes are named after the union and the arm (`ContentBlock` arm
 * `type: "text"` → `ContentBlockText`) instead of `ContentBlockCase0`. An
 * arm that is a discriminator plus a definition referenced nowhere else
 * folds the discriminator into that definition, which keeps its name.
 */
const nameUnionArms = (definitions: Record<string, unknown>): void => {
  const refCounts = countRefs(definitions);
  const ref = (name: string) => ({ $ref: `${COMPONENTS}${encodePointerToken(name)}` });
  const queue = Object.keys(definitions);
  for (let parent = queue.shift(); parent !== undefined; parent = queue.shift()) {
    const def = definitions[parent];
    if (!isSchema(def)) continue;
    const key = unionKeyOf(def);
    if (key === undefined) continue;
    const discriminator =
      isSchema(def.discriminator) && typeof def.discriminator.propertyName === "string"
        ? def.discriminator.propertyName
        : undefined;
    const armTags = distinctTags(listOf(def[key]));
    const arms = listOf(def[key]).map((arm, i) => {
      if (!isSchema(arm) || isNullSchema(arm) || aliasOf(arm) !== undefined) return arm;
      const tags = discriminator !== undefined ? tagsOf(arm) : armTags[i]!;
      const tag =
        discriminator !== undefined
          ? tags.get(discriminator)
          : tags.size === 1
            ? [...tags.values()][0]
            : undefined;
      const label =
        tag !== undefined ? String(tag) : typeof arm.title === "string" ? arm.title : undefined;
      if (label === undefined) return arm;
      const extended = listOf(arm.allOf).flatMap((s) =>
        isSchema(s) && typeof s.$ref === "string" ? [s.$ref] : [],
      );
      const [only] = extended;
      if (
        tag !== undefined &&
        only !== undefined &&
        extended.length === 1 &&
        Object.keys(arm).every((k) => k !== "anyOf" && k !== "oneOf")
      ) {
        const target = definitionOf(only);
        const body = definitions[target];
        if (refCounts.get(target) === 1 && isSchema(body) && unionKeyOf(body) === undefined) {
          const { allOf, title: _title, description: _description, ...own } = arm;
          const rest = listOf(allOf).filter((s) => !(isSchema(s) && s.$ref === only));
          definitions[target] = {
            allOf: [{ ...own, ...(rest.length ? { allOf: rest } : {}) }, body],
          };
          return {
            ...(typeof arm.description === "string" ? { description: arm.description } : {}),
            ...ref(target),
          };
        }
      }
      const name = `${parent}${pascal(label)}`;
      if (name in definitions) {
        throw new Error(
          `${parent}: the arm ${JSON.stringify(label)} would be named ${name}, which is already a definition`,
        );
      }
      definitions[name] = arm;
      if (unionKeyOf(arm) !== undefined) queue.push(name);
      return ref(name);
    });
    definitions[parent] = { ...def, [key]: arms };
  }
};

const OPEN_TAG_KEY = "x-distilled-open-tag";

/** The one string a `{const}` or one-value `{enum}` schema admits. */
const tagValue = (s: unknown): string | undefined => {
  if (!isSchema(s)) return undefined;
  const own = Object.keys(s).filter((k) => !isAnnotation(k) && k !== "type");
  if (s.type !== undefined && s.type !== "string") return undefined;
  if (own.length === 1 && typeof s.const === "string") return s.const;
  if (own.length === 1 && Array.isArray(s.enum) && s.enum.length === 1) {
    return typeof s.enum[0] === "string" ? s.enum[0] : undefined;
  }
  return undefined;
};

/** `{properties: {d: {const: tag}}, required: [d]}`: the one tag an object schema requires. */
const requiredTag = (s: unknown): readonly [string, string] | undefined => {
  if (!isSchema(s) || !isSchema(s.properties)) return undefined;
  if (s.type !== undefined && s.type !== "object") return undefined;
  if (
    !Object.keys(s).every((k) => ["type", "properties", "required"].includes(k) || isAnnotation(k))
  )
    return undefined;
  const names = Object.keys(s.properties);
  if (names.length !== 1 || !listOf(s.required).includes(names[0])) return undefined;
  const tag = tagValue(s.properties[names[0]!]);
  return tag === undefined ? undefined : [names[0]!, tag];
};

/**
 * A catch-all arm: its discriminator `d` is a required, unconstrained
 * string, and `not` rules out the tags of the union's other arms.
 */
const catchAllOf = (
  s: Schema,
): { readonly discriminator: string; readonly known: readonly string[] } | undefined => {
  if (!isSchema(s.not)) return undefined;
  const not = s.not;
  const entries =
    Array.isArray(not.anyOf) && Object.keys(not).every((k) => k === "anyOf" || isAnnotation(k))
      ? not.anyOf
      : [not];
  const tags = entries.map(requiredTag);
  const discriminator = tags[0]?.[0];
  if (discriminator === undefined || tags.some((t) => t?.[0] !== discriminator)) return undefined;
  const prop = isSchema(s.properties) ? s.properties[discriminator] : undefined;
  if (
    !isSchema(prop) ||
    prop.type !== "string" ||
    !Object.keys(prop).every((k) => k === "type" || isAnnotation(k)) ||
    !listOf(s.required).includes(discriminator)
  ) {
    return undefined;
  }
  return { discriminator, known: tags.map((t) => t![1]) };
};

/**
 * Mark the discriminator of every catch-all arm with the tags it does not
 * take ({@link OPEN_TAG_KEY}), so the mark travels with the member through
 * normalization into every shape that holds it.
 */
const markOpenTags = (node: unknown, at: string): unknown => {
  if (Array.isArray(node)) return node.map((sub, i) => markOpenTags(sub, `${at}[${i}]`));
  if (!isSchema(node)) return node;
  const key = unionKeyOf(node);
  if (key !== undefined) {
    const arms = listOf(node[key]).filter(isSchema);
    for (const arm of arms) {
      const open = catchAllOf(arm);
      if (open === undefined) continue;
      for (const sibling of arms) {
        const tag = isSchema(sibling.properties)
          ? tagValue(sibling.properties[open.discriminator])
          : undefined;
        if (tag !== undefined && !open.known.includes(tag)) {
          throw new Error(
            `${at}: the arm tagged ${JSON.stringify(tag)} is missing from the catch-all arm's not`,
          );
        }
      }
    }
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node)) out[k] = markOpenTags(v, `${at}.${k}`);
  const open = catchAllOf(node);
  if (open === undefined) return out;
  const extension = open.known.find((tag) => tag.startsWith("_"));
  if (extension !== undefined) {
    throw new Error(
      `${at}: the open union's tag ${JSON.stringify(extension)} starts with "_", which every unknown tag may also use`,
    );
  }
  const properties = out.properties as Record<string, Schema>;
  return {
    ...out,
    properties: {
      ...properties,
      [open.discriminator]: { ...properties[open.discriminator], [OPEN_TAG_KEY]: open.known },
    },
  };
};

/**
 * The marked members of each definition's structure, through `allOf` (whose
 * members the converter merges), keyed by definition and member. A mark
 * anywhere else (a union arm or property schema without a definition of its
 * own) has no member to carry it, and fails.
 */
const openTagMembers = (
  definitions: Readonly<Record<string, unknown>>,
): Map<string, Map<string, readonly string[]>> => {
  const own = new Map<string, Map<string, readonly string[]>>();
  const extended = new Map<string, string[]>();
  const misplaced = (node: unknown, at: string): void => {
    if (Array.isArray(node)) return node.forEach((sub, i) => misplaced(sub, `${at}[${i}]`));
    if (!isSchema(node)) return;
    if (OPEN_TAG_KEY in node) {
      throw new Error(`${at}: an open union's catch-all arm needs a definition of its own`);
    }
    for (const [k, v] of Object.entries(node)) misplaced(v, `${at}.${k}`);
  };
  const visit = (name: string, s: Schema, at: string): void => {
    for (const [k, v] of Object.entries(s)) {
      if (k === "properties" && isSchema(v)) {
        for (const [member, prop] of Object.entries(v)) {
          if (!isSchema(prop)) continue;
          const { [OPEN_TAG_KEY]: known, ...rest } = prop;
          if (Array.isArray(known)) {
            const members = own.get(name) ?? new Map<string, readonly string[]>();
            members.set(member, known);
            own.set(name, members);
          }
          misplaced(rest, `${at}.properties.${member}`);
        }
      } else if (k === "allOf" && Array.isArray(v)) {
        v.forEach((sub, i) => {
          if (!isSchema(sub)) return;
          if (typeof sub.$ref === "string") {
            extended.set(name, [...(extended.get(name) ?? []), definitionOf(sub.$ref)]);
          } else {
            visit(name, sub, `${at}.allOf[${i}]`);
          }
        });
      } else {
        misplaced(v, `${at}.${k}`);
      }
    }
  };
  for (const [name, def] of Object.entries(definitions)) if (isSchema(def)) visit(name, def, name);
  const resolved = new Map<string, Map<string, readonly string[]>>();
  const membersOf = (name: string, seen: ReadonlySet<string>): Map<string, readonly string[]> => {
    const done = resolved.get(name);
    if (done !== undefined) return done;
    const members = new Map<string, readonly string[]>();
    for (const parent of extended.get(name) ?? []) {
      if (seen.has(parent)) continue;
      for (const [member, known] of membersOf(parent, new Set([...seen, parent])))
        members.set(member, known);
    }
    for (const [member, known] of own.get(name) ?? []) members.set(member, known);
    resolved.set(name, members);
    return members;
  };
  const out = new Map<string, Map<string, readonly string[]>>();
  for (const name of Object.keys(definitions)) {
    const members = membersOf(name, new Set([name]));
    if (members.size > 0) out.set(name, members);
  }
  return out;
};

/** Definitions rewritten for the OpenAPI converter, keyed by name. */
const normalizeDefinitions = (
  definitions: Readonly<Record<string, unknown>>,
): Record<string, unknown> => {
  const refs =
    (owner: string) =>
    (ref: string): string => {
      const prefix = REF_PREFIXES.find((p) => ref.startsWith(p));
      const name = prefix === undefined ? undefined : decodePointerToken(ref.slice(prefix.length));
      if (name === undefined || name.includes("/") || !(name in definitions)) {
        throw new Error(`${owner}: $ref ${JSON.stringify(ref)} does not resolve to a definition`);
      }
      return `${COMPONENTS}${encodePointerToken(name)}`;
    };
  const out: Record<string, unknown> = {};
  for (const [name, def] of Object.entries(definitions))
    out[name] = normalizeSchema(markOpenTags(def, name), refs(name));
  distributeAllOfUnions(out);
  nameUnionArms(out);
  return out;
};

const PRELUDE_SCALARS = new Set([
  "smithy.api#String",
  "smithy.api#Boolean",
  "smithy.api#Integer",
  "smithy.api#Double",
  "smithy.api#Blob",
]);

const ROOTS_OPERATION = "JsonRpcDefinitions";

const operationName = (m: JsonRpcMethod): string => {
  const name = m.name ?? toVerbNoun(pascal(m.method));
  const op = name.charAt(0).toUpperCase() + name.slice(1);
  if (!/^[A-Z][A-Za-z0-9]*$/.test(op)) {
    throw new Error(`${m.method}: operation name ${JSON.stringify(op)} is not an identifier`);
  }
  return op;
};

const validateMethods = <Peer extends string>(o: JsonRpcConvertOptions<Peer>): void => {
  const [a, b] = o.peers;
  if (a === b) throw new Error(`peers must be two different roles, got ${a} twice`);
  const handled = new Map<string, JsonRpcMethod<Peer>>();
  for (const m of o.methods) {
    if (m.handledBy !== "either" && !o.peers.includes(m.handledBy)) {
      throw new Error(`${m.method}: handledBy ${m.handledBy} is not one of the peers ${a}, ${b}`);
    }
    if (m.kind === "request" && m.result === undefined) {
      throw new Error(`${m.method}: a request needs a result definition`);
    }
    if (m.kind === "notification" && m.result !== undefined) {
      throw new Error(`${m.method}: a notification has no result, got ${m.result}`);
    }
    for (const def of [m.params, m.result]) {
      if (def !== undefined && !(def in o.definitions)) {
        throw new Error(`${m.method}: definition ${def} does not exist`);
      }
    }
    for (const peer of m.handledBy === "either" ? o.peers : [m.handledBy]) {
      const key = `${peer} ${m.method}`;
      const other = handled.get(key);
      if (other !== undefined) {
        throw new Error(
          `${m.method} is declared twice for ${peer} (handledBy ${other.handledBy} and ${m.handledBy})`,
        );
      }
      handled.set(key, m);
    }
  }
};

export const convertJsonRpcToSmithy = <Peer extends string>(
  o: JsonRpcConvertOptions<Peer>,
): SmithyModel => {
  validateMethods(o);
  const schemas = normalizeDefinitions(o.definitions);
  const openTags = openTagMembers(schemas);
  const roots = [
    ...new Set(o.methods.flatMap((m) => [m.params, m.result].filter((d) => d !== undefined))),
  ];
  const converted = convertOpenApiToSmithy(
    {
      openapi: "3.1.0",
      info: { title: o.serviceName, version: o.version },
      components: { schemas },
      paths: {
        "/": {
          post: {
            operationId: ROOTS_OPERATION,
            requestBody: {
              required: true,
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: Object.fromEntries(
                      roots.map((name) => [
                        name,
                        { $ref: `${COMPONENTS}${encodePointerToken(name)}` },
                      ]),
                    ),
                    required: roots,
                  },
                },
              },
            },
            responses: { "200": { description: "" } },
          },
        },
      },
    },
    {
      namespace: o.namespace,
      serviceName: o.serviceName,
      serviceVersion: o.version,
      deferNaming: true,
      statusToErrorClass: {},
      ...(o.sensitivePatterns !== undefined ? { sensitivePatterns: o.sensitivePatterns } : {}),
      ...(o.notSecretNouns !== undefined ? { notSecretNouns: o.notSecretNouns } : {}),
    },
  );

  const shapes: Record<string, any> = { ...converted.shapes };
  const synthetic = Object.entries(shapes).filter(
    ([, s]) => s.type === "operation" || s.type === "service",
  );
  const rootsOp = synthetic.find(([, s]) => s.type === "operation");
  if (synthetic.length !== 2 || rootsOp === undefined) {
    throw new Error(`${o.namespace}: expected the converter's one operation and service`);
  }
  const wrapperId: string = rootsOp[1].input.target;
  const wrapper = roots.length === 0 ? { members: {} } : shapes[wrapperId];
  if (wrapper?.members === undefined) {
    throw new Error(`${o.namespace}: the definitions did not convert to one input structure`);
  }
  const rename = converted.metadata[RENAME_METADATA_KEY];
  const syntheticIds = new Set([...synthetic.map(([id]) => id), wrapperId]);
  if (rename !== undefined && Object.keys(rename).some((id) => !syntheticIds.has(id))) {
    throw new Error(
      `${o.namespace}: definition shapes were named after the operation: ${Object.keys(rename).join(", ")}`,
    );
  }
  for (const id of syntheticIds) delete shapes[id];

  const rootTargets = new Map<string, string>(
    Object.entries<any>(wrapper.members).map(([name, member]) => [
      member.traits?.["smithy.api#jsonName"] ?? name,
      member.target,
    ]),
  );
  const targetOf = (def: string): string => {
    const target = rootTargets.get(def);
    if (target === undefined)
      throw new Error(`${o.namespace}: definition ${def} was not converted`);
    return target;
  };

  for (const [name, members] of openTags) {
    const id = `${o.namespace}#${name}`;
    const shape = shapes[id];
    if (shape === undefined) continue;
    if (shape.type !== "structure") {
      throw new Error(`${name}: an open union's catch-all arm did not convert to a structure`);
    }
    for (const [discriminator, known] of members) {
      const entry = Object.entries<any>(shape.members ?? {}).find(
        ([member, def]) => (def.traits?.["smithy.api#jsonName"] ?? member) === discriminator,
      );
      if (entry === undefined) {
        throw new Error(`${name}: the open union's discriminator ${discriminator} has no member`);
      }
      const [member, def] = entry;
      shapes[id] = {
        ...shapes[id],
        members: {
          ...shapes[id].members,
          [member]: { ...def, traits: { ...def.traits, [JSONRPC_OPEN_TAG_TRAIT]: { known } } },
        },
      };
    }
  }

  const operations: Array<{ target: string }> = [];
  for (const m of o.methods) {
    const id = `${o.namespace}#${operationName(m)}`;
    if (id in shapes) {
      const what =
        shapes[id].type === "operation"
          ? `the operation for ${shapes[id].traits[JSONRPC_METHOD_TRAIT]}`
          : `a ${shapes[id].type} shape`;
      throw new Error(`${m.method}: operation name ${id} is taken by ${what}`);
    }
    const input = m.params === undefined ? "smithy.api#Unit" : targetOf(m.params);
    if (PRELUDE_SCALARS.has(input)) {
      throw new Error(
        `${m.method}: params ${m.params} is a scalar; JSON-RPC params are an object or an array`,
      );
    }
    const params = m.params === undefined ? undefined : o.definitions[m.params];
    shapes[id] = {
      type: "operation",
      input: { target: input },
      output: { target: m.result === undefined ? "smithy.api#Unit" : targetOf(m.result) },
      traits: {
        [JSONRPC_METHOD_TRAIT]: m.method,
        ...(m.kind === "notification" ? { [JSONRPC_NOTIFICATION_TRAIT]: {} } : {}),
        [JSONRPC_HANDLED_BY_TRAIT]: m.handledBy === "either" ? [...o.peers] : [m.handledBy],
        ...(isSchema(params) && typeof params.description === "string"
          ? { "smithy.api#documentation": params.description }
          : {}),
      },
    };
    operations.push({ target: id });
  }

  const serviceId = `${o.namespace}#${pascal(o.serviceName)}`;
  if (serviceId in shapes) throw new Error(`service name ${serviceId} is taken by a definition`);
  shapes[serviceId] = {
    type: "service",
    version: o.version,
    operations,
    traits: {
      "smithy.api#title": o.serviceName,
      [JSONRPC_PROTOCOL_TRAIT]: { peers: [...o.peers] },
    },
  };

  const { [RENAME_METADATA_KEY]: _rename, ...metadata } = converted.metadata;
  return { smithy: "2.0", metadata, shapes };
};
