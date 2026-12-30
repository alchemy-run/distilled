/**
 * The numeric JSON boundary for the opt-in ExactInteger trait. Keep the
 * ordinary parser and caller-facing strings untouched. Raw numeric tokens
 * belong to a single parse, keyed by their actual holder, not by field name.
 */

import * as BigIntEffect from "effect/BigInt";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import type * as AST from "effect/SchemaAST";
import { getAnn, holdsAnnotation, resolveNode } from "./annotations.ts";
import { exactIntegerSymbol, type ExactIntegerKind } from "./trait.ts";

export const exactKind = (ast: AST.AST): unknown => {
  const marked = getAnn(ast, exactIntegerSymbol);
  if (marked !== undefined) return marked;
  // A nullable/optional wrapper can hide the member's annotation.
  return ast._tag === "Union" || ast._tag === "Suspend" || ast.encoding?.length
    ? getAnn(resolveNode(ast), exactIntegerSymbol)
    : undefined;
};

export const holdsExactInteger = /*@__PURE__*/ holdsAnnotation(
  (ast) => exactKind(ast) !== undefined,
  true,
);

export type ExactIntegerFailure =
  | "InvalidValue"
  | "InvalidJson"
  | "UnsupportedRuntime"
  | "UnsupportedSchema";

export type ExactProjection =
  | {
      readonly kind: "decode";
      readonly tokens: WeakMap<object, Map<string, string>>;
      readonly rootSource: string | undefined;
    }
  | { readonly kind: "json" | "text" };

export interface ExactWalk {
  readonly projection: ExactProjection;
  failure?: ExactIntegerFailure;
}

/** The first projection failure is returned at the shared mapping boundary. */
export const rejectExact = (walk: ExactWalk, reason: ExactIntegerFailure): undefined => {
  walk.failure ??= reason;
  return undefined;
};

const signed = /*@__PURE__*/ BigIntEffect.between({
  minimum: -9223372036854775808n,
  maximum: 9223372036854775807n,
});
const unsigned = /*@__PURE__*/ BigIntEffect.between({
  minimum: 0n,
  maximum: 18446744073709551615n,
});
const isValid = (kind: ExactIntegerKind, value: unknown): value is string =>
  typeof value === "string" &&
  value.length <= 20 &&
  // The negative lookahead requires true end-of-input: JS '$' also fits
  // immediately before a final newline.
  /^(?:0|-?[1-9][0-9]*)(?![\s\S])/.test(value) &&
  Option.match(BigIntEffect.fromString(value), {
    onNone: () => false,
    onSome: kind === "signed" ? signed : unsigned,
  });

let parseSupported: boolean | undefined;
/** Feature-detect once, only when an operation needs exact numeric output. */
export const supportsExactParse = (): boolean => {
  if (parseSupported !== undefined) return parseSupported;
  let source: string | undefined;
  try {
    JSON.parse(
      "9007199254740993",
      (_key: string, value: unknown, context?: { source?: string }) => {
        source = context?.source;
        return value;
      },
    );
  } catch {
    return (parseSupported = false);
  }
  return (parseSupported = source === "9007199254740993");
};

export const supportsExactJson = (): boolean => typeof JSON.rawJSON === "function";

export const parseExact = (
  text: string,
): Result.Result<
  { readonly value: unknown; readonly projection: ExactProjection },
  ExactIntegerFailure
> => {
  if (!supportsExactParse()) return Result.fail("UnsupportedRuntime");
  const tokens = new WeakMap<object, Map<string, string>>();
  let rootSource: string | undefined;
  try {
    const value: unknown = JSON.parse(
      text,
      function (this: object, key: string, raw: unknown, context?: { source?: string }) {
        rootSource = typeof raw === "number" ? context?.source : undefined;
        if (rootSource !== undefined) {
          let fields = tokens.get(this);
          if (fields === undefined) tokens.set(this, (fields = new Map()));
          fields.set(key, rootSource);
        }
        return raw;
      },
    );
    return Result.succeed({ value, projection: { kind: "decode", tokens, rootSource } });
  } catch {
    return Result.fail("InvalidJson");
  }
};

export const isNullable = (ast: AST.AST): boolean => {
  if (ast._tag === "Suspend") return isNullable(ast.thunk());
  if (ast.encoding && ast.encoding.length > 0) return isNullable(ast.encoding[0]!.to);
  return (
    ast._tag === "Null" ||
    (ast._tag === "Literal" && ast.literal === null) ||
    (ast._tag === "Union" && ast.types.some(isNullable))
  );
};

/** A marked value is a String, not a transformation whose encoded side is a
 * String. Look through the same optional/nullable and Suspend wrappers.
 */
export const hasEncoding = (ast: AST.AST): boolean => {
  if (ast.encoding && ast.encoding.length > 0) return true;
  if (ast._tag === "Suspend") return hasEncoding(ast.thunk());
  return ast._tag === "Union" && resolveNode(ast) !== ast && ast.types.some(hasEncoding);
};

export const projectInteger = (
  ast: AST.AST,
  value: unknown,
  walk: ExactWalk,
  holder?: object,
  key?: string,
): unknown => {
  const kind = exactKind(ast);
  if (
    (kind !== "signed" && kind !== "unsigned") ||
    hasEncoding(ast) ||
    resolveNode(ast)._tag !== "String"
  ) {
    return rejectExact(walk, "UnsupportedSchema");
  }
  if (value === undefined || (value === null && isNullable(ast))) return value;
  const projection = walk.projection;
  let token: unknown = value;
  if (projection.kind === "decode") {
    if (typeof value !== "number") return rejectExact(walk, "InvalidValue");
    token =
      holder === undefined
        ? projection.rootSource
        : key === undefined
          ? undefined
          : projection.tokens.get(holder)?.get(key);
  }
  if (!isValid(kind, token)) return rejectExact(walk, "InvalidValue");
  if (projection.kind !== "json") return token;
  if (!supportsExactJson()) return rejectExact(walk, "UnsupportedRuntime");
  try {
    // Only a validated, bounded canonical numeric token reaches rawJSON.
    return JSON.rawJSON(token);
  } catch {
    return rejectExact(walk, "UnsupportedRuntime");
  }
};
