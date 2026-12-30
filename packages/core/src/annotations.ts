/**
 * Reading schema annotations through the wrappers a generated schema has:
 * Suspend, encodings, and `S.optional` / nullable unions. Shared by the
 * protocols (via `./protocol-http.ts`) and by `./telemetry.ts`, which
 * derives span facts from the same annotations.
 */

import { memoize } from "effect/Function";
import type * as AST from "effect/SchemaAST";
import { exactIntegerSymbol } from "./trait.ts";

/**
 * Marks a response schema whose entire value is the response body (see
 * `RawResponseRoot` in `./protocol-rest.ts`).
 */
export const rawResponseRootSymbol = /*@__PURE__*/ Symbol.for(
  "@distilled.cloud/core/raw-response-root",
);

export const getProps = (ast: AST.AST): readonly AST.PropertySignature[] => {
  if (ast._tag === "Objects") return ast.propertySignatures;
  if (ast._tag === "Suspend") return getProps(ast.thunk());
  if (ast.encoding && ast.encoding.length > 0) return getProps(ast.encoding[0]!.to);
  return [];
};

const getDirectAnn = (ast: AST.AST, symbol: symbol): unknown =>
  (ast.annotations as Record<symbol, unknown> | undefined)?.[symbol];
export const getAnn = (ast: AST.AST, symbol: symbol): unknown => {
  const direct = getDirectAnn(ast, symbol);
  if (direct !== undefined) return direct;
  if (ast._tag === "Suspend") return getAnn(ast.thunk(), symbol);
  if (ast.encoding && ast.encoding.length > 0) return getAnn(ast.encoding[0]!.to, symbol);
  // S.optional -> Union[self, Undefined]; descend into the single real member.
  if (ast._tag === "Union") {
    const real = (ast as AST.Union).types.filter(
      (t) => t._tag !== "Undefined" && !(t._tag === "Literal" && (t as any).literal === null),
    );
    if (real.length === 1) return getAnn(real[0]!, symbol);
  }
  return undefined;
};

/** Resolve wrappers to the real node: Suspend, encoding, optional/null unions. */
export const resolveNode = (ast: AST.AST): AST.AST => {
  if (ast._tag === "Suspend") return resolveNode(ast.thunk());
  if (ast.encoding && ast.encoding.length > 0) return resolveNode(ast.encoding[0]!.to);
  if (ast._tag === "Union") {
    const real = (ast as AST.Union).types.filter(
      (t) =>
        t._tag !== "Undefined" &&
        t._tag !== "Null" &&
        !(t._tag === "Literal" && (t as any).literal === null),
    );
    if (real.length === 1) return resolveNode(real[0]!);
  }
  return ast;
};

/**
 * Find a marked node anywhere below a schema, with one cache per annotation.
 * A value can reach members, map values, list elements or union arms.
 */
export const holdsAnnotation = (isMarked: (ast: AST.AST) => boolean, inspectWrappers = false) => {
  return memoize((ast: AST.AST): boolean => {
    const seen = new Set<AST.AST>();
    const visit = (n: AST.AST): boolean => {
      if (isMarked(n)) return true;
      const node = inspectWrappers ? n : resolveNode(n);
      if (seen.has(node)) return false;
      seen.add(node);
      // The exact integer contract refuses encodings and opaque declarations
      // with marked members. Discover those marks on both sides rather than
      // silently skipping them. Sensitivity keeps its existing traversal.
      if (inspectWrappers && node.encoding?.some((link) => visit(link.to))) return true;
      switch (node._tag) {
        case "Suspend":
          return inspectWrappers && visit(node.thunk());
        case "Declaration":
          return inspectWrappers && node.typeParameters.some(visit);
        case "Union":
          return node.types.some(visit);
        case "Arrays":
          return [...(node.elements ?? []), ...(node.rest ?? [])].some(visit);
        case "Objects":
          return [...(node.propertySignatures ?? []), ...(node.indexSignatures ?? [])].some((m) =>
            visit(m.type),
          );
        default:
          return false;
      }
    };
    return visit(ast);
  });
};

export const holdsExactInteger = /*@__PURE__*/ holdsAnnotation(
  (ast) => getDirectAnn(ast, exactIntegerSymbol) !== undefined,
  true,
);
