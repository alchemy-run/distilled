/**
 * Optional REST numeric JSON projection. Only operations carrying exact integer
 * members reference this module. The ordinary parser, request builder and key
 * walker remain shared; raw numeric tokens belong to one parse and its holders.
 */

import * as BigIntEffect from "effect/BigInt";
import * as F from "effect/Function";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import type * as AST from "effect/SchemaAST";
import { getAnn, getProps, holdsExactInteger, resolveNode } from "./annotations.ts";
import { setOwnKey, isOpaqueValue } from "./plain-values.ts";
import {
  BODYLESS,
  factsOf,
  unionArms,
  walkKeys,
  planFor,
  InvalidInput,
  type KeyVisitor,
  type MemberPlan,
  type RequestPlan,
} from "./protocol-http.ts";
import type { DecodePlan, RestParseErrorInfo } from "./protocol-rest.ts";
import { hasDecodingDefault } from "./schema-lite-impl.ts";
import { SdkError } from "./sdk-error.ts";
import {
  exactIntegerSymbol,
  stringEncodedSymbol,
  headerSymbol,
  unionCasesSymbol,
  type ExactIntegerKind,
} from "./trait.ts";
import type { KeyDictionaryEntries } from "./trait.ts";
export const exactKind = (ast: AST.AST): unknown => {
  const marked = getAnn(ast, exactIntegerSymbol);
  if (marked !== undefined) return marked;
  // A nullable/optional wrapper can hide the member's annotation.
  return ast._tag === "Union" || ast._tag === "Suspend" || ast.encoding?.length
    ? getAnn(resolveNode(ast), exactIntegerSymbol)
    : undefined;
};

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

/** A marked union must name its arm without guessing from key counts or values. */
interface ExactDiscriminator {
  readonly ts: string;
  readonly wire: string;
  readonly arms: ReadonlyMap<string, AST.AST>;
}

const exactDiscriminator = /*@__PURE__*/ F.memoize(
  (node: AST.Union): ExactDiscriminator | false => {
    const arms = unionArms(node, hasEncoding);
    if (arms.some((arm) => arm._tag !== "Objects" || hasEncoding(arm))) {
      return false;
    }
    for (const [ts, wire, type] of factsOf(arms[0]!).members) {
      if (hasEncoding(type)) continue;
      const literal = resolveNode(type);
      if (literal._tag !== "Literal" || typeof literal.literal !== "string") continue;
      const byValue = new Map<string, AST.AST>();
      for (const arm of arms) {
        const member = factsOf(arm).members.find((m) => m[0] === ts && m[1] === wire);
        if (member === undefined || hasEncoding(member[2])) break;
        const tag = resolveNode(member[2]);
        if (tag._tag !== "Literal" || typeof tag.literal !== "string" || byValue.has(tag.literal))
          break;
        byValue.set(tag.literal, arm);
      }
      if (byValue.size === arms.length) {
        const found = { ts, wire, arms: byValue };
        return found;
      }
    }
    return false;
  },
);
/** Check the marked paths once at plan construction, before any wire access.
 * In particular, opaque union/dictionary heuristics must not make a number
 * select the wrong schema. Unmarked subtrees use the existing mapping rules.
 */
export const supportsExactSchema = /*@__PURE__*/ F.memoize((root: AST.AST): boolean => {
  const seen = new Set<AST.AST>();
  const visit = (ast: AST.AST): boolean => {
    if (!holdsExactInteger(ast) || seen.has(ast)) return true;
    seen.add(ast);
    const node = resolveNode(ast);
    const kind = exactKind(ast);
    if (
      hasEncoding(ast) ||
      getAnn(ast, stringEncodedSymbol) !== undefined ||
      getAnn(ast, headerSymbol) !== undefined ||
      getAnn(node, headerSymbol) !== undefined ||
      hasDecodingDefault(ast)
    )
      return false;
    if (kind !== undefined)
      return (kind === "signed" || kind === "unsigned") && node._tag === "String";
    if (getAnn(ast, unionCasesSymbol) !== undefined) return false;
    switch (node._tag) {
      case "Union":
        // Validate original arms before the discriminator resolves wrappers.
        return node.types.every(visit) && exactDiscriminator(node) !== false;
      case "Arrays":
        return node.rest.length <= 1 && node.elements.every(visit) && node.rest.every(visit);
      case "Objects": {
        const facts = factsOf(ast);
        return (
          facts.wireNames.size === facts.members.length &&
          node.indexSignatures.length <= 1 &&
          node.propertySignatures.every((p) => visit(p.type)) &&
          node.indexSignatures.every((p) => visit(p.type))
        );
      }
      default:
        return false;
    }
  };
  return visit(root);
});

const mapExactKeys = (
  ast: AST.AST,
  value: unknown,
  direction: "encode" | "decode",
  projection: ExactProjection,
  fallback?: KeyDictionaryEntries,
): Result.Result<unknown, ExactIntegerFailure> => {
  if (!supportsExactSchema(ast)) return Result.fail("UnsupportedSchema");
  const walk: ExactWalk = { projection };
  const invalid = () => rejectExact(walk, "InvalidValue");
  const visitor: KeyVisitor = {
    enter(ast, value, holder, key) {
      if (walk.failure !== undefined) return { value: undefined };
      if (!holdsExactInteger(ast)) return null;
      if (exactKind(ast) !== undefined)
        return { value: projectInteger(ast, value, walk, holder, key) };
      if (value === null && isNullable(ast)) return { value };
      if (
        value !== undefined &&
        (value === null || typeof value !== "object" || isOpaqueValue(value))
      )
        return { value: invalid() };
    },
    selectUnion(node, value, direction) {
      const discriminator = exactDiscriminator(node);
      if (discriminator === false) return rejectExact(walk, "UnsupportedSchema");
      if (Array.isArray(value)) return invalid();
      const name = direction === "encode" ? discriminator.ts : discriminator.wire;
      const tag = Object.hasOwn(value, name) ? (value as Record<string, unknown>)[name] : undefined;
      const arm = typeof tag === "string" ? discriminator.arms.get(tag) : undefined;
      return arm ?? invalid();
    },
    write(out, key, value) {
      if (projection.kind === "json" && key === "toJSON" && typeof value === "function") {
        invalid();
        return false;
      }
      setOwnKey(out, key, value);
      return true;
    },
    allowExtra(facts, out, key, direction) {
      const isigs = facts.node._tag === "Objects" ? facts.node.indexSignatures : [];
      if (
        facts.members.some(
          ([ts, wire, type]) =>
            key === (direction === "encode" ? wire : ts) && holdsExactInteger(type),
        ) ||
        (isigs.length !== 0 && holdsExactInteger(isigs[0]!.type) && Object.hasOwn(out, key))
      ) {
        invalid();
        return false;
      }
      return true;
    },
    invalid,
  };
  const mapped = walkKeys(ast, value, direction, fallback, visitor);
  return walk.failure === undefined ? Result.succeed(mapped) : Result.fail(walk.failure);
};
type ExactMemberPlan = MemberPlan & { readonly exact?: "text" | "json" };
const uniquePlaceholder = (uri: string, name: string, greedy: boolean): boolean => {
  const token = greedy ? `{${name}+}` : `{${name}}`;
  const first = uri.indexOf(token);
  return first >= 0 && first === uri.lastIndexOf(token);
};
const isQueryBinding = (m: MemberPlan) => m.bind === "query" || m.bind === "deepQuery";
const queryPrefix = (m: MemberPlan, other: MemberPlan) =>
  (m.deepObject || m.bind === "deepQuery") &&
  (other.name.startsWith(m.name + ".") || other.name.startsWith(m.name + "["));
const bindingConflict = (m: MemberPlan, other: MemberPlan): boolean => {
  if (m === other) return false;
  if (m.bind === "label") return other.bind === "label" && m.name === other.name;
  if (!isQueryBinding(m) || !isQueryBinding(other)) return false;
  return (
    m.name === other.name ||
    m.queryParams ||
    other.queryParams ||
    queryPrefix(m, other) ||
    queryPrefix(other, m)
  );
};
const requestError = (reason: ExactIntegerFailure): InvalidInput | SdkError =>
  reason === "InvalidValue"
    ? new InvalidInput({ member: "input", message: "Invalid exact integer" })
    : new SdkError({ message: "Exact integer " + reason });
interface RequestProjection {
  readonly plan: RequestPlan;
  readonly projectOrThrow: (input: Record<string, unknown>) => Record<string, unknown>;
}
const prepareRequest = /*@__PURE__*/ F.memoize((ast: AST.AST): RequestProjection | SdkError => {
  const plan = planFor(ast);
  if (plan instanceof SdkError) return plan;
  if (resolveNode(ast)._tag !== "Objects" || !supportsExactSchema(ast))
    return new SdkError({ message: "Unsupported exact integer schema" });
  const members: ExactMemberPlan[] = [];
  for (const m of plan.members) {
    const marked = holdsExactInteger(m.type),
      text = m.bind === "label" || isQueryBinding(m);
    if (
      marked &&
      (m.bind === "header" ||
        m.bind === "file" ||
        m.binary ||
        (m.bind === "label" &&
          (exactKind(m.type) === undefined ||
            !uniquePlaceholder(plan.http.uri, m.name, m.greedy))) ||
        (m.bind === "httpBody" && BODYLESS.has(plan.http.method)) ||
        (!text && (plan.http.contentType !== undefined || plan.http.bodyMediaType !== undefined)))
    )
      return new SdkError({ message: "Unsupported exact integer binding" });
    members.push(marked ? { ...m, exact: text ? "text" : "json", verbatim: true } : m);
  }
  const exactJson = members.some((m) => m.exact === "json");
  if (
    members.some((m) => m.exact !== undefined && members.some((other) => bindingConflict(m, other)))
  )
    return new SdkError({ message: "Ambiguous exact integer binding" });
  if (
    exactJson &&
    (members.some((m) => m.bind === "file" || m.binary) ||
      members.filter((m) => m.bind === "httpBody").length > 1 ||
      (members.some((m) => m.bind === "httpBody") && members.some((m) => m.bind === "body")))
  )
    return new SdkError({ message: "Unsupported exact integer body" });
  return {
    plan: {
      ...plan,
      members,
      writeBodyOrThrow: exactJson
        ? function writeBodyOrThrow(
            out: Record<string, unknown>,
            key: string,
            value: unknown,
            extra: boolean,
          ) {
            if (
              (extra && members.some((m) => m.exact === "json" && m.name === key)) ||
              (key === "toJSON" && typeof value === "function")
            )
              throw requestError("InvalidValue");
            setOwnKey(out, key, value);
          }
        : undefined,
    },
    projectOrThrow(input) {
      if (exactJson && !supportsExactJson()) throw requestError("UnsupportedRuntime");
      // Modeled members may be class accessors; the ordinary builder reads
      // them even when they are not own enumerable properties. Unknown members
      // keep the builder's own-enumerable policy.
      const result: Record<string, unknown> = {};
      for (const m of members) {
        const value = input[m.key];
        if (value === undefined) continue;
        if (m.exact === undefined) {
          setOwnKey(result, m.key, value);
          continue;
        }
        const selected = mapExactKeys(m.type, value, "encode", { kind: m.exact }, plan.rootDict);
        if (Result.isFailure(selected)) throw requestError(selected.failure);
        setOwnKey(result, m.key, selected.success);
      }
      for (const key of Object.keys(input)) {
        if (plan.known.has(key)) continue;
        const value = input[key];
        if (value !== undefined) setOwnKey(result, key, value);
      }
      return result;
    },
  };
});

const outputSupported = /*@__PURE__*/ F.memoize((plan: DecodePlan): boolean => {
  const ast = plan.exactAst;
  return (
    ast !== undefined &&
    supportsExactSchema(ast) &&
    !plan.binary &&
    plan.binaryMember === undefined &&
    !getProps(ast).some(
      (prop) =>
        holdsExactInteger(prop.type) &&
        (getAnn(prop.type, headerSymbol) !== undefined ||
          (plan.bodyMember !== undefined && prop !== plan.bodyMember)),
    )
  );
});
const checkOutput = (plan: DecodePlan, transformed: boolean): SdkError | undefined => {
  if (transformed || !outputSupported(plan))
    return new SdkError({ message: "Exact integer UnsupportedSchema" });
  if (!supportsExactParse()) return new SdkError({ message: "Exact integer UnsupportedRuntime" });
};
const decodeExact = <E>(
  text: string,
  plan: DecodePlan,
  parseError: (info: RestParseErrorInfo) => E,
): { ok: true; value: unknown; mapped: unknown } | { ok: false; error: E | SdkError } => {
  const failure = (reason: ExactIntegerFailure): { ok: false; error: E | SdkError } => ({
    ok: false,
    error:
      reason === "UnsupportedSchema" || reason === "UnsupportedRuntime"
        ? new SdkError({ message: "Exact integer " + reason })
        : parseError({ body: "[REDACTED]", cause: "Invalid exact integer response" }),
  });
  const ast = plan.bodyMember?.type ?? plan.exactAst;
  if (ast === undefined) return failure("UnsupportedSchema");
  const parsed = parseExact(text);
  if (Result.isFailure(parsed)) return failure(parsed.failure);
  const selected = mapExactKeys(ast, parsed.success.value, "decode", parsed.success.projection);
  return Result.isFailure(selected)
    ? failure(selected.failure)
    : {
        ok: true,
        value: parsed.success.value,
        mapped:
          plan.bodyMember === undefined
            ? selected.success
            : { [plan.bodyMember.name]: selected.success },
      };
};
/** The optional REST numeric codec. Reference it only from operation configs
 * whose schemas carry T.ExactInteger. Ordinary SDK operations do not load it. */
export const exactIntegerCodec = { prepareRequest, checkOutput, decodeExact };
export type ExactIntegerCodec = typeof exactIntegerCodec;
