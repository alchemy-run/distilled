/**
 * LinkedInProtocol -- hand-written: core's REST protocol, with Rest.li's
 * query string and headers.
 *
 * LinkedIn's API is Rest.li 2.0 (https://linkedin.github.io/rest.li/) over
 * JSON. Every request to `https://api.linkedin.com` carries the access
 * token as `Authorization: Bearer`, `LinkedIn-Version: YYYYMM` (read by the
 * versioned `/rest/` endpoints) and `X-Restli-Protocol-Version: 2.0.0`. A
 * Rest.li method other than a plain get, get-all, create, update or delete
 * also sends `X-RestLi-Method` (`PARTIAL_UPDATE`, `BATCH_GET`, ...), which
 * the generated operations carry as `T.RestliMethod`.
 *
 * Query parameters are Rest.li 2.0 data: a list is `List(a,b)`, a record
 * `(key:value,key2:List(x))`, and every scalar is percent-encoded, a URN's
 * `:` included (`author=urn%3Ali%3Aorganization%3A123`). The parentheses,
 * commas and colons of the syntax stay as they are, which core's query
 * encoding would escape, so this protocol writes the query string itself.
 * An operation's finder or action is already in its URI
 * (`/rest/posts?q=author`). Path keys are percent-encoded the same way;
 * a compound key's parts are labels of their own
 * (`/rest/reactions/(actor:{actor},entity:{entity})`). Core encodes a path
 * key with `encodeURIComponent`, which leaves `(`, `)`, `!`, `'` and `*` as
 * they are: Rest.li then reads a comment's URN
 * (`urn:li:comment:(urn:li:activity:1,2)`) as a compound key and answers
 * 400, so this protocol escapes them in each key it wrote.
 *
 * The OAuth 2.0 token endpoint (`createAccessToken`) is on
 * `https://www.linkedin.com`, takes a form and no access token: it goes
 * through {@link LinkedInPublicProtocol}, which sends none of these headers.
 *
 * Failures are Rest.li's error object, `{ status, serviceErrorCode, code,
 * message }`, or OAuth's `{ error, error_description }`, mapped by status;
 * `code` (or `error`) becomes the error's `code`.
 */

import type { Checked } from "@distilled.cloud/core/config";
import type { ErrorOf, Protocol, ProtocolOf } from "@distilled.cloud/core/protocol";
import { getAnn, getProps, hasPropAnn, nameOf } from "@distilled.cloud/core/protocol-http";
import {
  restProtocol,
  restProtocolMethods,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
  unwrapRedactedDeep,
} from "@distilled.cloud/core/protocol-rest";
import { labelSymbol, querySymbol } from "@distilled.cloud/core/trait";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import type * as AST from "effect/SchemaAST";
import { Credentials, DEFAULT_OAUTH_BASE_URL, type Config } from "./credentials.ts";
import { LinkedInParseError, UnknownLinkedInError, type LinkedInServiceError } from "./errors.ts";
import { restliMethodSymbol } from "./traits.ts";

/**
 * What every generated LinkedIn operation fails with besides its own
 * errors: the errors declared on the service, and the errors declared on the
 * protocol. Nobody lists the protocol's: its type carries what its code fails
 * with (a response that does not match its schema, a failed response nothing
 * declares, core's REST errors, and what resolving the credentials fails
 * with).
 */
export type LinkedInOpError =
  | LinkedInServiceError
  | ErrorOf<typeof LinkedInProtocol | typeof LinkedInPublicProtocol>;

/** Context (requirements) shared by every generated LinkedIn operation. */
export type LinkedInOpContext = Credentials | HttpClient.HttpClient;

/** Context of `createAccessToken`, which sends no credentials. */
export type LinkedInPublicOpContext = HttpClient.HttpClient;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Rest.li's `{ code, message }` or OAuth's `{ error, error_description }`. */
const linkedInError = (body: unknown): { code?: string | number; message?: string } | undefined => {
  if (!isRecord(body)) return undefined;
  const text = (v: unknown) => (typeof v === "string" && v !== "" ? v : undefined);
  const code =
    text(body.code) ??
    text(body.error) ??
    (typeof body.serviceErrorCode === "number" ? body.serviceErrorCode : undefined);
  const message = text(body.message) ?? text(body.error_description) ?? text(body.error);
  return code === undefined && message === undefined ? undefined : { code, message };
};

// ---------------------------------------------------------------------------
// Rest.li 2.0 query strings
// ---------------------------------------------------------------------------

/**
 * A scalar's Rest.li 2.0 spelling: percent-encoded, with the characters of
 * the syntax (`(`, `)`, `,`, `:`, `'`) escaped too.
 */
const encodeScalar = (value: string): string =>
  encodeURIComponent(value.toWellFormed()).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );

/** A value's Rest.li 2.0 spelling in a URL. */
const encodeRestli = (value: unknown): string => {
  if (Array.isArray(value)) return `List(${value.map(encodeRestli).join(",")})`;
  if (value instanceof Date) return encodeScalar(value.toISOString());
  if (isRecord(value)) {
    const fields = Object.entries(value)
      .filter(([, v]) => v !== undefined && v !== null)
      .map(([k, v]) => `${encodeScalar(k)}:${encodeRestli(v)}`);
    return `(${fields.join(",")})`;
  }
  return encodeScalar(String(value));
};

const labelMembers = /*@__PURE__*/ new WeakMap<AST.AST, ReadonlyArray<string>>();
const labelMembersOf = (inputAst: AST.AST): ReadonlyArray<string> => {
  let members = labelMembers.get(inputAst);
  if (members === undefined) {
    members = getProps(inputAst)
      .filter((prop) => hasPropAnn(prop, labelSymbol))
      .map((prop) => String(prop.name));
    labelMembers.set(inputAst, members);
  }
  return members;
};

/**
 * The URL with each path key in Rest.li 2.0's spelling: core wrote it with
 * `encodeURIComponent`; the characters that leaves (`(`, `)`, `!`, `'`,
 * `*`) are escaped in that key only, never in the URI's own syntax.
 */
const restliPath = (url: string, input: unknown, inputAst: AST.AST): string => {
  if (!isRecord(input)) return url;
  const queryAt = url.indexOf("?");
  let path = queryAt === -1 ? url : url.slice(0, queryAt);
  const query = queryAt === -1 ? "" : url.slice(queryAt);
  for (const key of labelMembersOf(inputAst)) {
    const value = unwrapRedactedDeep(input[key]);
    if (typeof value !== "string" && typeof value !== "number") continue;
    const written = encodeURIComponent(String(value).toWellFormed());
    const restli = encodeScalar(String(value));
    if (written !== restli) path = path.replace(written, restli);
  }
  return `${path}${query}`;
};

interface QueryMember {
  readonly key: string;
  readonly name: string;
}

const queryMembers = /*@__PURE__*/ new WeakMap<AST.AST, ReadonlyArray<QueryMember>>();
const queryMembersOf = (inputAst: AST.AST): ReadonlyArray<QueryMember> => {
  let members = queryMembers.get(inputAst);
  if (members === undefined) {
    members = getProps(inputAst)
      .filter((prop) => hasPropAnn(prop, querySymbol))
      .map((prop) => ({ key: String(prop.name), name: nameOf(prop, querySymbol) }));
    queryMembers.set(inputAst, members);
  }
  return members;
};

/**
 * The input without its query members, and those members as Rest.li 2.0
 * `name=value` pairs.
 */
const splitQuery = (input: unknown, inputAst: AST.AST): { input: unknown; pairs: string[] } => {
  const pairs: string[] = [];
  if (!isRecord(input)) return { input, pairs };
  let rest: Record<string, unknown> | undefined;
  for (const { key, name } of queryMembersOf(inputAst)) {
    const value = input[key];
    if (value === undefined) continue;
    rest ??= { ...input };
    delete rest[key];
    if (value === null) continue;
    pairs.push(`${encodeScalar(name)}=${encodeRestli(unwrapRedactedDeep(value))}`);
  }
  return { input: rest ?? input, pairs };
};

// ---------------------------------------------------------------------------
// Protocol
// ---------------------------------------------------------------------------

const failures = {
  errorEnvelope: linkedInError,
  unknownError: (info: RestErrorInfo) => new UnknownLinkedInError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new LinkedInParseError({ body, cause }),
};

const rest = /*@__PURE__*/ restProtocolMethods({
  // Resolved on the calling fiber per request.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds: Checked<Config>) => creds.apiBaseUrl,
  headers: (creds: Checked<Config>): Record<string, string> => ({
    ...(creds.accessToken === undefined
      ? {}
      : { Authorization: `Bearer ${Redacted.value(creds.accessToken)}` }),
    "LinkedIn-Version": creds.apiVersion,
    "X-Restli-Protocol-Version": "2.0.0",
  }),
  ...failures,
});

/** The request core built, with the Rest.li query and headers. */
const finish = (
  request: HttpClientRequest.HttpClientRequest,
  input: unknown,
  inputAst: AST.AST,
  pairs: readonly string[],
): HttpClientRequest.HttpClientRequest => {
  let out = HttpClientRequest.setUrl(request, restliPath(request.url, input, inputAst));
  if (pairs.length > 0) {
    const url = out.url;
    out = HttpClientRequest.setUrl(out, `${url}${url.includes("?") ? "&" : "?"}${pairs.join("&")}`);
  }
  const method = getAnn(inputAst, restliMethodSymbol);
  return typeof method === "string"
    ? HttpClientRequest.setHeader(out, "X-RestLi-Method", method)
    : out;
};

const methods = {
  encode: (args) => {
    const { input, pairs } = splitQuery(args.input, args.inputAst);
    return rest
      .encode({ ...args, input })
      .pipe(Effect.map((request) => finish(request, args.input, args.inputAst, pairs)));
  },
  decode: rest.decode,
} satisfies Protocol<unknown, unknown>;

export const LinkedInProtocol: ProtocolOf<typeof methods> = methods;

/**
 * The OAuth 2.0 origin for a call that sends no credentials: the
 * credentials' `oauthBaseUrl` when a layer provides them, else the default.
 */
const publicBaseUrl = /*@__PURE__*/ Effect.flatMap(
  /*@__PURE__*/ Effect.serviceOption(Credentials),
  (creds) =>
    Option.isSome(creds)
      ? Effect.map(creds.value, (config) => config.oauthBaseUrl)
      : Effect.succeed(DEFAULT_OAUTH_BASE_URL),
);

export const LinkedInPublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: publicBaseUrl,
  baseUrl: (oauthBaseUrl) => oauthBaseUrl,
  headers: () => ({}),
  ...failures,
});
