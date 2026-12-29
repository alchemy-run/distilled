/**
 * Input Serialization
 *
 * Binds input values to HTTP request parts (headers, path labels, query params)
 * based on Smithy HTTP trait annotations.
 */

import { checkLabel, InvalidInput, invalidHostLabel } from "@distilled.cloud/core/protocol-http";
import * as Effect from "effect/Effect";
import type * as AST from "effect/SchemaAST";
import type { Request } from "../client/request.ts";
import {
  getHttpHeader,
  getHttpLabelName,
  getHttpPrefixHeaders,
  getHttpQuery,
  getHttpTrait,
  getMediaType,
  hasHttpLabel,
  hasHttpPayload,
  hasHttpQueryParams,
} from "../traits.ts";
import { getArrayElementAST, getEncodedPropertySignatures, isDateAST, isStringAST } from "./ast.ts";
import { formatHeaderList, toBase64Header } from "./headers.ts";

/**
 * Percent-encode a URI label value: everything except RFC 3986 unreserved
 * characters, so "/" becomes "%2F" (Smithy / AWS SDK `extendedEncodeURIComponent`).
 * The caller first checks the value with core's `checkLabel`, which refuses
 * a string that holds half of an emoji (a lone UTF-16 surrogate, such as
 * `"\ud83d"`): `encodeURIComponent` throws on one.
 */
export const encodeLabel = (value: string): string =>
  // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- `encodeURIComponent` throws on one kind of text only: a string that holds half of an emoji (a "lone surrogate", such as "\ud83d"). Every caller refuses such a value first (core `checkLabel`, through `checkLabels`); this runs on every call
  encodeURIComponent(value).replace(
    /[!'()*]/g,
    (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase(),
  );

/**
 * Encode a greedy `{Label+}` value: each "/"-separated segment is encoded
 * with {@link encodeLabel} and the "/" separators are kept, so an S3 key
 * `a/b c` becomes `a/b%20c` and `/a` becomes `/a`.
 */
export const encodeGreedyLabel = (value: string): string =>
  value.split("/").map(encodeLabel).join("/");

/**
 * The refusal for a region that is not one DNS label, or `undefined`. Every
 * AWS endpoint puts the region in its host, so this is the check S3's
 * endpoint rules make (`isValidHostLabel(Region, false)`), applied to every
 * service. Every region in `partitions.json` passes it.
 */
export const invalidRegion = (region: string): InvalidInput | undefined =>
  invalidHostLabel("region", region);

/** The @http trait of each input schema, read once. */
const httpTraits = /*@__PURE__*/ new WeakMap<AST.AST, { trait: ReturnType<typeof getHttpTrait> }>();

/**
 * Apply the @http trait (method, uri) to the request.
 */
export function applyHttpTrait(ast: AST.AST, request: Request): void {
  let cached = httpTraits.get(ast);
  if (cached === undefined) {
    cached = { trait: getHttpTrait(ast) };
    httpTraits.set(ast, cached);
  }
  const httpTrait = cached.trait;
  if (httpTrait) {
    request.method = httpTrait.method;
    request.path = httpTrait.uri;
  }
}

/** How one input member binds to the request, read from its traits once. */
interface MemberBinding {
  readonly name: string;
  readonly type: AST.AST;
  readonly header: string | undefined;
  /** Whether a list header quotes an element that holds a comma (every list but timestamps). */
  readonly quoteHeader: boolean;
  /** Whether the header is a string with a `@mediaType`, sent base64-encoded. */
  readonly base64Header: boolean;
  /** The `{Label}` / `{Label+}` placeholder of an @httpLabel member. */
  readonly label: RegExp | undefined;
  /** Whether the placeholder is greedy (`{Label+}`), so the value keeps its `/`. */
  readonly greedy: boolean;
  readonly queryParam: string | undefined;
  readonly queryParams: boolean;
  readonly prefixHeaders: string | undefined;
  readonly isPayload: boolean;
}

const bindings = /*@__PURE__*/ new WeakMap<AST.AST, ReadonlyArray<MemberBinding>>();

const bindingsOf = (ast: AST.AST): ReadonlyArray<MemberBinding> => {
  let members = bindings.get(ast);
  if (members === undefined) {
    const uri = getHttpTrait(ast)?.uri ?? "";
    // Use encoded property signatures - these have wire format keys matching the encoded input
    members = getEncodedPropertySignatures(ast).map((prop) => {
      const name = prop.name as string;
      // Use explicit label name if provided (needed when JsonName differs from URI template placeholder)
      const labelName = getHttpLabelName(prop) ?? name;
      const element = getArrayElementAST(prop.type);
      return {
        name,
        type: prop.type,
        header: getHttpHeader(prop),
        quoteHeader: element !== undefined && !isDateAST(element),
        base64Header: getMediaType(prop) !== undefined && isStringAST(prop.type),
        // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- the label name is from the SDK's own schema
        label: hasHttpLabel(prop) ? new RegExp(`\\{${labelName}\\+?\\}`) : undefined,
        greedy: uri.includes(`{${labelName}+}`),
        queryParam: getHttpQuery(prop),
        queryParams: hasHttpQueryParams(prop),
        prefixHeaders: getHttpPrefixHeaders(prop),
        isPayload: hasHttpPayload(prop),
      };
    });
    bindings.set(ast, members);
  }
  return members;
};

const labelBindings = /*@__PURE__*/ new WeakMap<AST.AST, ReadonlyArray<MemberBinding>>();

/**
 * Check each @httpLabel value of `input` with core `checkLabel`: fails with
 * the {@link InvalidInput} of a value that would address another resource
 * (`""`, `.`, `..`: S3 `DeleteObject` with `Key: ""` would address the
 * bucket) or that no encoding can carry (a lone UTF-16 surrogate).
 * `undefined` when the input has no label members, so a request without
 * labels is still built synchronously. Run it before
 * {@link bindInputToRequest}, which encodes the labels it checked.
 */
export const checkLabels = (
  ast: AST.AST,
  input: Record<string, unknown>,
): Effect.Effect<void, InvalidInput> | undefined => {
  let labels = labelBindings.get(ast);
  if (labels === undefined) {
    labels = bindingsOf(ast).filter((member) => member.label !== undefined);
    labelBindings.set(ast, labels);
  }
  if (labels.length === 0) return undefined;
  return Effect.forEach(
    labels,
    (member) => {
      const value = input[member.name];
      return value === undefined ? Effect.void : checkLabel(member.name, value, member.greedy);
    },
    { discard: true },
  );
};

/**
 * Bind input values to HTTP request based on trait annotations.
 *
 * This processes each input member and:
 * - Adds @httpHeader values to request.headers
 * - Substitutes @httpLabel values in request.path. The caller checked them
 *   first with {@link checkLabels}
 * - Adds @httpQuery values to request.query
 * - Adds @httpPrefixHeaders values to request.headers
 * - Collects @httpPayload for body serialization
 * - Collects remaining members as body content
 */
export function bindInputToRequest(
  ast: AST.AST,
  input: Record<string, unknown>,
  request: Request,
): {
  readonly payloadValue: unknown;
  readonly payloadAst: AST.AST | undefined;
  readonly bodyMembers: Record<string, unknown>;
  readonly hasBodyMembers: boolean;
} {
  let payloadValue: unknown = undefined;
  let payloadAst: AST.AST | undefined = undefined;
  const bodyMembers: Record<string, unknown> = {};
  let hasBodyMembers = false;
  let queryParams: object | undefined;

  for (const member of bindingsOf(ast)) {
    const name = member.name;
    const value = input[name];
    if (value === undefined) continue;

    if (member.header !== undefined) {
      // Value should already be encoded (dates as formatted strings, etc.)
      request.headers[member.header] = Array.isArray(value)
        ? formatHeaderList(value, member.quoteHeader)
        : member.base64Header
          ? toBase64Header(String(value))
          : String(value);
    } else if (member.label !== undefined) {
      const encoded = member.greedy ? encodeGreedyLabel(String(value)) : encodeLabel(String(value));
      request.path = request.path.replace(member.label, () => encoded);
    } else if (member.queryParam !== undefined) {
      // Handle arrays as repeated query parameters (e.g., tagKeys=A&tagKeys=B)
      if (Array.isArray(value)) {
        request.query[member.queryParam] = value.map(String);
      } else {
        request.query[member.queryParam] = String(value);
      }
    } else if (member.queryParams && typeof value === "object") {
      queryParams = value as object;
    } else if (member.prefixHeaders !== undefined && typeof value === "object") {
      for (const [k, v] of Object.entries(value as Record<string, string>)) {
        // Skip undefined values (allowed in schema for user convenience, dropped on wire)
        if (v !== undefined) {
          request.headers[`${member.prefixHeaders}${k}`] = v;
        }
      }
    } else if (member.isPayload) {
      payloadValue = value;
      payloadAst = member.type;
    } else {
      bodyMembers[name] = value;
      hasBodyMembers = true;
    }
  }

  // A named @httpQuery member wins over an @httpQueryParams key of the same name.
  if (queryParams !== undefined) {
    for (const [k, v] of Object.entries(queryParams)) {
      if (request.query[k] === undefined) request.query[k] = v;
    }
  }

  return { payloadValue, payloadAst, bodyMembers, hasBodyMembers };
}
