/**
 * MetaBusinessProtocol -- hand-written.
 *
 * JSON REST against the Graph API, https://graph.facebook.com, the way
 * Meta's Business SDKs call it (`FacebookAdsApi.call` in
 * facebook-nodejs-business-sdk). Every request goes to
 * `<apiBaseUrl>/<apiVersion>/<path>` with the access token as
 * `Authorization: Bearer`. POST bodies are JSON; GET and DELETE send their
 * params in the query string, and a param whose value is an object or a
 * list goes there JSON-encoded (`time_range={"since":"2026-11-01",...}`,
 * `breakdowns=["age"]`), as the Business SDKs' `_encodeParams` does. The
 * one exception is `fields`, which the generated operations mark
 * `CommaDelimited` (`fields=id,name`).
 *
 * Failures are the Graph API error object
 *
 *     { "error": { "message": "...", "type": "OAuthException", "code": 100 } }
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
  MetaBusinessParseError,
  UnknownMetaBusinessError,
  type MetaBusinessServiceError,
} from "./errors.ts";

/**
 * What every generated Meta Business operation fails with besides its own
 * errors: the errors declared on the service, and the errors declared on the
 * protocol. Nobody lists the protocol's: its type carries what its code fails
 * with (a response that does not match its schema, a failed response nothing
 * declares, core's REST errors, and what resolving the credentials fails
 * with).
 */
export type MetaBusinessOpError = MetaBusinessServiceError | ErrorOf<typeof MetaBusinessProtocol>;

/** Context (requirements) shared by every generated Meta Business operation. */
export type MetaBusinessOpContext = Credentials | HttpClient.HttpClient;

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
 * repeated params, which the Graph API does not read. A `Redacted` string
 * (a sensitive member such as `access_token`) is a value, not an object:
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
  unknownError: (info) => new UnknownMetaBusinessError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new MetaBusinessParseError({ body, cause }),
});

const { encode, decode, call } = rest;

export const MetaBusinessProtocol: typeof rest = {
  encode: (args) => encode({ ...args, input: jsonQueryValues(args.input, args.inputAst) }),
  decode,
  ...(call === undefined
    ? {}
    : { call: (op, input) => call(op, jsonQueryValues(input, op.inputAst)) }),
};
