/**
 * TiktokBusinessProtocol -- hand-written.
 *
 * JSON REST against the API for Business, the way TikTok's own SDKs call it
 * (https://github.com/tiktok/tiktok-business-api-sdk). Every request goes to
 * `<apiBaseUrl><path>` with the access token in the `Access-Token` header.
 * POST bodies are JSON (multipart for the three file uploads); GET sends its
 * params in the query string, and a param whose value is an object or a
 * list goes there JSON-encoded (`advertiser_ids=["123"]`), as the SDKs'
 * `parameters_to_tuples` does.
 *
 * Every response is the envelope `{ code, message, request_id, data }`, and
 * its `code` decides the outcome even when the HTTP status is 200: `0` and
 * `20001` (partially successful) are a success, and the whole envelope is
 * the operation's output. Any other code fails the call; see ./errors.ts for
 * which class each code becomes. A non-2xx status (a gateway in front of the
 * API) is read by core's REST decoding.
 */

import type { Checked } from "@distilled.cloud/core/config";
import {
  InternalServerError,
  ServiceUnavailable,
  TooManyRequests,
  Unauthorized,
} from "@distilled.cloud/core/errors";
import type {
  DecodeArgs,
  EncodeArgs,
  ErrorOf,
  Protocol,
  ProtocolOf,
} from "@distilled.cloud/core/protocol";
import { getProps, hasPropAnn } from "@distilled.cloud/core/protocol-http";
import {
  restProtocolMethods,
  unknownErrorProps,
  unwrapRedactedDeep,
} from "@distilled.cloud/core/protocol-rest";
import { querySymbol } from "@distilled.cloud/core/trait";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Redacted from "effect/Redacted";
import type * as AST from "effect/SchemaAST";
import { Credentials, type Config } from "./credentials.ts";
import {
  TiktokBusinessError,
  TiktokBusinessParseError,
  UnknownTiktokBusinessError,
  type TiktokBusinessServiceError,
} from "./errors.ts";

/**
 * What every generated TikTok Business operation fails with besides its own
 * errors: the errors declared on the service, and the errors declared on the
 * protocol. Nobody lists the protocol's: its type carries what its code fails
 * with (a failed return code, a response that does not match its schema, a
 * failed response nothing declares, core's REST errors, and what resolving
 * the credentials fails with).
 */
export type TiktokBusinessOpError =
  | TiktokBusinessServiceError
  | ErrorOf<typeof TiktokBusinessProtocol>;

/** Context (requirements) shared by every generated TikTok Business operation. */
export type TiktokBusinessOpContext = Credentials | HttpClient.HttpClient;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** Return codes of a successful call: `0`, and `20001` (partially successful). */
const SUCCESS_CODES = /*@__PURE__*/ new Set([0, 20001]);
/** The rate limits of the app, an advertiser, or a field value. */
const THROTTLED_CODES = /*@__PURE__*/ new Set([40016, 40100, 40132, 40133]);
/** An access token that is expired (40102), empty (40104) or invalid (40105). */
const AUTH_CODES = /*@__PURE__*/ new Set([40102, 40104, 40105]);
/** System errors on TikTok's side. */
const SERVER_CODES = /*@__PURE__*/ new Set([50000, 50002, 51305]);
/** The system is in maintenance. */
const MAINTENANCE_CODE = 60001;

/** The error a failed return code becomes. */
const failure = (code: number, body: Record<string, unknown>) => {
  const reported = typeof body.message === "string" && body.message !== "" ? body.message : "";
  const message = reported === "" ? `TikTok return code ${code}` : reported;
  const requestId = typeof body.request_id === "string" ? body.request_id : undefined;
  if (THROTTLED_CODES.has(code)) return new TooManyRequests({ message, body });
  if (AUTH_CODES.has(code)) return new Unauthorized({ message, body });
  if (SERVER_CODES.has(code)) return new InternalServerError({ message, body, code });
  if (code === MAINTENANCE_CODE) return new ServiceUnavailable({ message, body });
  return new TiktokBusinessError({
    code,
    message,
    ...(requestId === undefined ? {} : { requestId }),
  });
};

/**
 * The input with every object- or list-valued query member JSON-encoded.
 * Core spells such a member as dotted or repeated params, which the API
 * does not read. A `Redacted` string (a sensitive member) is a value, not
 * an object: core sends its text.
 */
const jsonQueryValues = (input: unknown, inputAst: AST.AST): unknown => {
  if (!isRecord(input) || Array.isArray(input)) return input;
  let out: Record<string, unknown> | undefined;
  for (const prop of getProps(inputAst)) {
    if (!hasPropAnn(prop, querySymbol)) continue;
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
  baseUrl: (creds: Checked<Config>) => creds.apiBaseUrl,
  headers: (creds: Checked<Config>) => ({
    "Access-Token": Redacted.value(creds.accessToken),
    Accept: "application/json",
  }),
  unknownError: (info) => new UnknownTiktokBusinessError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new TiktokBusinessParseError({ body, cause }),
});

/** `response` again, with `text` as its body: core's decoding reads it once more. */
const replay = (
  response: HttpClientResponse.HttpClientResponse,
  text: string,
): HttpClientResponse.HttpClientResponse =>
  HttpClientResponse.fromWeb(
    response.request,
    new Response(text === "" ? null : text, {
      status: response.status,
      headers: response.headers as Record<string, string>,
    }),
  );

/**
 * A 2xx body with a failed return code fails with that code's error; every
 * other response goes to core's REST decoding.
 */
const decode = (args: DecodeArgs) =>
  Effect.gen(function* () {
    const text = yield* args.response.text;
    if (args.response.status >= 200 && args.response.status < 300) {
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        json = undefined; // not JSON: core's decoding reports it
      }
      if (isRecord(json) && typeof json.code === "number" && !SUCCESS_CODES.has(json.code)) {
        return yield* failure(json.code, json);
      }
    }
    return yield* rest.decode({ ...args, response: replay(args.response, text) });
  });

// No `call`: core runs encode -> execute -> decode (with its telemetry), so
// every response passes through `decode` above.
const methods = {
  encode: (args: EncodeArgs) =>
    rest.encode({ ...args, input: jsonQueryValues(args.input, args.inputAst) }),
  decode,
} satisfies Protocol<unknown, unknown>;

export const TiktokBusinessProtocol: ProtocolOf<typeof methods> = methods;
