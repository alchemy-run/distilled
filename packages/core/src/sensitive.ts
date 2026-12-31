/**
 * Secrets in values, logs and error messages: one rule for every SDK.
 *
 * A schema holds a secret when a value it reaches is marked sensitive
 * ({@link sensitiveValueSymbol}: `T.SensitiveValue` in the REST SDKs, the
 * `Sensitive*` schemas in AWS). An operation's input and its output are
 * judged independently, each by its own schema:
 *
 * - its plain form (a serialized request, a response body, the value a
 *   parse failure quotes) is {@link REDACTED} whole: {@link redactPlain};
 * - its parsed form shows only the sensitive values as `Redacted`:
 *   {@link redactParsed} for logs, {@link wrapSensitive} for decoded output.
 *
 * Imports only `effect/Redacted` and the AST helpers, so a protocol can use
 * it without loading the REST protocol.
 */

import * as Redacted from "effect/Redacted";
import type * as AST from "effect/SchemaAST";
import { getAnn, getProps, resolveNode, someBelow } from "./annotations.ts";
import { isOpaqueValue } from "./plain-values.ts";

export const sensitiveValueSymbol = /*@__PURE__*/ Symbol.for(
  "@distilled.cloud/core/sensitive-value",
);

/** What the plain form of a value that can hold a secret is shown as. */
export const REDACTED = "[REDACTED]";

/** Whether `ast` is marked sensitive (through optional, nullable, Suspend and encoding wrappers). */
export const isSensitive = (ast: AST.AST): boolean =>
  (getAnn(ast, sensitiveValueSymbol) ?? getAnn(resolveNode(ast), sensitiveValueSymbol)) !==
  undefined;

const holds = /*@__PURE__*/ new WeakMap<AST.AST, boolean>();

/**
 * Whether a value of the type `ast` can hold a sensitive value, at any depth:
 * the type itself, members, map values, list elements and union arms.
 */
export const holdsSensitive = (ast: AST.AST): boolean => {
  const cached = holds.get(ast);
  if (cached !== undefined) return cached;
  const result = someBelow(ast, isSensitive);
  holds.set(ast, result);
  return result;
};

/** `plain`, the plain form of a value of the type `ast`: {@link REDACTED} when it can hold a secret. */
export const redactPlain = <A>(ast: AST.AST, plain: A): A | typeof REDACTED =>
  holdsSensitive(ast) ? REDACTED : plain;

/**
 * `value`, a parsed value of the type `ast`, as a log shows it: every
 * sensitive value `Redacted` whole, whatever its type, and the rest as is.
 */
export const redactParsed = (ast: AST.AST, value: unknown): unknown =>
  holdsSensitive(ast) ? wrap(ast, value, true) : value;

/**
 * Walk a decoded (TS-named) value alongside its schema AST, wrapping values
 * marked sensitive (members, map values, list and tuple elements, union arms)
 * in `Redacted`: any non-null value, except one of the struct, list, number or
 * boolean type its schema declares, which the SDK's types show plain. A typed
 * struct is walked so its own sensitive members are wrapped and its type
 * stays accurate. Keys the schema doesn't model pass through. A union
 * applies every arm in turn; a map arm skips keys a sibling arm names.
 */
export const wrapSensitive = (
  ast: AST.AST,
  value: unknown,
  siblingNames?: ReadonlySet<string>,
): unknown => wrap(ast, value, false, siblingNames);

/** Whether `v` fits `type` as a type that generated SDKs show plain even when it is marked sensitive. */
const hasPlainType = (type: AST.AST, v: unknown): boolean => {
  const node = resolveNode(type);
  if (node._tag === "Unknown") return false;
  if (isOpaqueValue(v)) return true;
  switch (node._tag) {
    case "Union":
      return node.types.some((arm) => hasPlainType(arm, v));
    case "Arrays":
      return Array.isArray(v);
    case "Objects":
      return typeof v === "object" && !Array.isArray(v);
    case "Number":
      return typeof v === "number";
    case "Boolean":
      return typeof v === "boolean";
    case "BigInt":
      return typeof v === "bigint";
    case "Literal":
      return typeof v !== "string" && typeof v === typeof node.literal;
    default:
      return false;
  }
};

/** Whether `wrap` wraps `v`, a value of the sensitive type `type`. */
const isSecretValue = (type: AST.AST, v: unknown, whole: boolean): boolean =>
  v !== null && v !== undefined && (whole || !hasPlainType(type, v));

/** The member names of a union's object arms, once per union. */
const armNames = /*@__PURE__*/ new WeakMap<AST.AST, ReadonlySet<string>>();
/** A struct's members by name, once per struct. */
const membersByName = /*@__PURE__*/ new WeakMap<
  AST.AST,
  ReadonlyMap<string, AST.PropertySignature>
>();

const byNameOf = (
  node: AST.AST,
  props: ReadonlyArray<AST.PropertySignature>,
): ReadonlyMap<string, AST.PropertySignature> => {
  const byName = new Map(props.map((p) => [String(p.name), p]));
  membersByName.set(node, byName);
  return byName;
};

/**
 * `wrap`, except that a value whose type holds no sensitive value is
 * returned as is: walking it would only copy it.
 */
const wrapHolding = (
  ast: AST.AST,
  value: unknown,
  whole: boolean,
  siblingNames?: ReadonlySet<string>,
): unknown => (holdsSensitive(ast) ? wrap(ast, value, whole, siblingNames) : value);

const wrap = (
  ast: AST.AST,
  value: unknown,
  whole: boolean,
  siblingNames?: ReadonlySet<string>,
): unknown => {
  if (Redacted.isRedacted(value)) return value;
  // The value's own type is sensitive: a response whose whole body is the
  // secret (a bare-payload root).
  if (isSensitive(ast) && isSecretValue(ast, value, whole)) return Redacted.make(value);
  if (value === null || value === undefined) return value;
  const node = resolveNode(ast);
  if (node._tag === "Union") {
    // Redact every possible sensitive member, including in partial responses.
    let named = armNames.get(node);
    if (named === undefined) {
      named = new Set(
        node.types.flatMap((arm) => {
          const armNode = resolveNode(arm);
          return armNode._tag === "Objects" ? getProps(armNode).map((p) => String(p.name)) : [];
        }),
      );
      armNames.set(node, named);
    }
    const plain = !whole && hasPlainType(node, value);
    return node.types.reduce<unknown>(
      (redacted, arm) =>
        plain && isSensitive(arm) && !hasPlainType(arm, value)
          ? redacted
          : wrapHolding(arm, redacted, whole, named),
      value,
    );
  }
  if (typeof value !== "object" || isOpaqueValue(value)) return value;
  if (node._tag === "Arrays") {
    if (!Array.isArray(value)) return value;
    return value.map((v, i) => {
      const elem = node.elements?.[i] ?? node.rest?.[0];
      return elem ? wrapHolding(elem, v, whole) : v;
    });
  }
  if (node._tag === "Objects" && !Array.isArray(value)) {
    const props = getProps(node);
    const mapValue = node.indexSignatures?.[0]?.type;
    if (props.length === 0 && mapValue === undefined) return value;
    const byName = membersByName.get(node) ?? byNameOf(node, props);
    // fromEntries keeps a `__proto__` key an entry instead of the prototype.
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).flatMap<[string, unknown]>(([k, v]) => {
        if (v === undefined) return [];
        const prop = byName.get(k);
        const type = prop?.type ?? (siblingNames?.has(k) ? undefined : mapValue);
        if (type === undefined) return [[k, v]];
        // Union arms run over each other's output: keep a value one already wrapped.
        if (isSensitive(type) && isSecretValue(type, v, whole)) {
          return [[k, Redacted.isRedacted(v) ? v : Redacted.make(v)]];
        }
        return [[k, wrapHolding(type, v, whole)]];
      }),
    );
  }
  return value;
};
