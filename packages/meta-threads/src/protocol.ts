/**
 * MetaThreadsProtocol -- hand-written, the same steps as
 * `@distilled.cloud/meta-business`'s (same Graph API error object, same
 * cursor paging).
 *
 * REST against the Threads API, https://graph.threads.net. Every request
 * goes to `<apiBaseUrl>/<apiVersion>/<path>` with the access token as
 * `Authorization: Bearer`. Every parameter travels in the query string, for
 * POST too, the way Meta's sample app (github.com/fbsamples/threads_api)
 * calls the API: a list comma-separated (`children=1,2`, `fields=id,text`;
 * the generated operations mark them `CommaDelimited`), an object
 * JSON-encoded (`poll_attachment={"option_a":"Yes",...}`), as the sample app
 * sends `poll_attachment` and `text_entities`.
 *
 * Failures are the Graph API error object
 *
 *     { "error": { "message": "...", "type": "OAuthException", "code": 190 } }
 *
 * mapped by status; `code` becomes the error's `code` and `message` its
 * `message`.
 */

import type { Checked } from "@distilled.cloud/core/config";
import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { getProps, hasPropAnn } from "@distilled.cloud/core/protocol-http";
import {
  restProtocolMethods,
  unknownErrorProps,
  unwrapRedactedDeep,
} from "@distilled.cloud/core/protocol-rest";
import { commaDelimitedSymbol, querySymbol } from "@distilled.cloud/core/trait";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import type * as AST from "effect/SchemaAST";
import { Credentials, type Config } from "./credentials.ts";
import {
  MetaThreadsParseError,
  UnknownMetaThreadsError,
  type MetaThreadsServiceError,
} from "./errors.ts";

/**
 * What every generated Meta Threads operation fails with besides its own
 * errors: the errors declared on the service, and the errors declared on the
 * protocol. Nobody lists the protocol's: its type carries what its code fails
 * with (a response that does not match its schema, a failed response nothing
 * declares, core's REST errors, and what resolving the credentials fails
 * with).
 */
export type MetaThreadsOpError = MetaThreadsServiceError | ErrorOf<typeof MetaThreadsProtocol>;

/** Context (requirements) shared by every generated Meta Threads operation. */
export type MetaThreadsOpContext = Credentials | HttpClient.HttpClient;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** `{ error: { code, message } }` -> `{ code, message }`. */
const graphError = (body: unknown): { code?: number; message?: string } | undefined => {
  const error = isRecord(body) && isRecord(body.error) ? body.error : undefined;
  if (error === undefined) return undefined;
  const code = typeof error.code === "number" ? error.code : undefined;
  const message =
    typeof error.message === "string" && error.message !== "" ? error.message : undefined;
  return code === undefined && message === undefined ? undefined : { code, message };
};

/**
 * `<apiBaseUrl>/<apiVersion>`. A version that can't be a URL path segment
 * (`""`, `.`, `..`, a lone UTF-16 surrogate) is refused earlier, when the
 * credentials layer is built (`check` in ./credentials.ts).
 */
const baseUrlFor = (creds: Checked<Config>): string =>
  // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- `encodeURIComponent` throws on one kind of text only: a string that holds half of an emoji (a "lone surrogate", such as "\ud83d"). `check` (./credentials.ts) refused such a version when the layer was built
  `${creds.apiBaseUrl}/${encodeURIComponent(creds.apiVersion)}`;

/**
 * The input with every object- or list-valued query member JSON-encoded,
 * except the `CommaDelimited` ones. Core spells such a member as dotted or
 * repeated params, which the Threads API does not read. A `Redacted` string
 * (a sensitive member such as `client_secret`) is a value, not an object:
 * core sends its text.
 */
const jsonQueryValues = (input: unknown, inputAst: AST.AST): unknown => {
  if (!isRecord(input) || Array.isArray(input)) return input;
  let out: Record<string, unknown> | undefined;
  for (const prop of getProps(inputAst)) {
    if (!hasPropAnn(prop, querySymbol) || hasPropAnn(prop, commaDelimitedSymbol)) continue;
    const key = String(prop.name);
    const value = input[key];
    if (!isRecord(value) || value instanceof Date || Redacted.isRedacted(value)) continue;
    out ??= { ...input };
    // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- the value is the caller's input, and the defect boundary reports one JSON cannot carry as `SdkError`
    out[key] = JSON.stringify(unwrapRedactedDeep(value));
  }
  return out ?? input;
};

const rest = /*@__PURE__*/ restProtocolMethods({
  // Resolved on the calling fiber per request.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: baseUrlFor,
  headers: (creds: Checked<Config>) => ({
    Authorization: `Bearer ${Redacted.value(creds.accessToken)}`,
    Accept: "application/json",
  }),
  errorEnvelope: graphError,
  // A typed error's declared fields are read inside `error` first.
  errorFieldsAt: "/error",
  unknownError: (info) => new UnknownMetaThreadsError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new MetaThreadsParseError({ body, cause }),
});

const { encode, decode, call } = rest;

export const MetaThreadsProtocol: typeof rest = {
  encode: (args) => encode({ ...args, input: jsonQueryValues(args.input, args.inputAst) }),
  decode,
  ...(call === undefined
    ? {}
    : { call: (op, input) => call(op, jsonQueryValues(input, op.inputAst)) }),
};
