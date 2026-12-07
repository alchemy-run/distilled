import { toBase64 } from "@distilled.cloud/core/base64";
import type { EncodeArgs, ErrorOf, Operation, ProtocolOf } from "@distilled.cloud/core/protocol";
import { getAnn } from "@distilled.cloud/core/protocol-http";
import {
  restProtocolMethods,
  type RestErrorEnvelope,
  unknownErrorProps,
  unwrapRedactedDeep,
} from "@distilled.cloud/core/protocol-rest";
import * as Send from "@distilled.cloud/core/send";
import { httpSymbol, type HttpTrait } from "@distilled.cloud/core/trait";
/**
 * XProtocol -- the shared REST protocol instantiated for the X API.
 *
 *   request:  credentials -> `Authorization: Bearer <token>` + base URL
 *             (default https://api.x.com), resolved from the calling
 *             fiber on every request. OAuth 2.0 token routes (`/2/oauth2/*`)
 *             never send the bearer token: a confidential client passes
 *             `client_secret` (sent as HTTP Basic with `client_id`, omitted
 *             from the form body); a public client omits `client_secret` and
 *             sends `client_id` in the form body.
 *
 *   response: 2xx JSON is the payload; non-2xx problem+json
 *             `{ type, title, detail, status }` and OAuth 2.0
 *             `{ error, error_description }` bodies map to per-operation
 *             matchers, core's HTTP-status classes, then {@link UnknownXError}.
 */
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Redacted from "effect/Redacted";
import type * as AST from "effect/SchemaAST";
import { Credentials } from "./credentials.ts";
import { XParseError, UnknownXError, type XServiceError } from "./errors.ts";

/**
 * What every generated X operation fails with besides its own errors: the
 * errors declared on the service, and the errors declared on the protocol.
 * Nobody lists the protocol's: its type carries what its code fails with (a
 * response that does not match its schema, a failed response nothing declares,
 * core's REST errors, and what resolving the credentials fails with).
 * Generated service files annotate operations with `API.OperationMethod<I, O,
 * XOpError, XOpContext>` explicitly so the compiler never infers
 * these back out of the schema generics.
 */
export type XOpError = XServiceError | ErrorOf<typeof XProtocol>;

/** Context (requirements) shared by every generated X operation. */
export type XOpContext = Credentials | HttpClient.HttpClient;

const str = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

/**
 * `{ type, title, detail, status }` (RFC 7807 problem details) or
 * `{ error, error_description }` (RFC 6749 OAuth 2.0). `type` is the problem
 * URL (`https://api.x.com/2/problems/invalid-request`), or `about:blank` for
 * a bare 401 or 429, which carries no code. Some 400s also list
 * `errors: [{ message, parameters }]`; the first message stands in for a
 * missing `detail`, and the reason phrase in `title` for both.
 */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const rec = body as Record<string, unknown>;
  const oauthError = str(rec.error);
  if (oauthError !== undefined) {
    return { code: oauthError, message: str(rec.error_description) ?? oauthError };
  }
  const first = Array.isArray(rec.errors) ? (rec.errors[0] as unknown) : undefined;
  const firstMessage =
    first !== null && typeof first === "object"
      ? str((first as Record<string, unknown>).message)
      : undefined;
  const type = str(rec.type);
  const code = type === undefined || type === "about:blank" ? undefined : type;
  const message = str(rec.detail) ?? firstMessage ?? str(rec.title);
  return message === undefined && code === undefined ? undefined : { code, message };
};

const isOauthRoute = (inputAst: AST.AST): boolean => {
  const http = getAnn(inputAst, httpSymbol) as HttpTrait | undefined;
  return http !== undefined && http.uri.startsWith("/2/oauth2/");
};

const prepareOauthInput = (
  input: unknown,
): { readonly cleaned: unknown; readonly basic?: string } => {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    return { cleaned: input };
  }
  const plain = unwrapRedactedDeep(input) as Record<string, unknown>;
  const secret = str(plain.client_secret);
  if (secret === undefined) {
    const { client_secret: _, ...rest } = plain;
    return { cleaned: rest };
  }
  const clientId = str(plain.client_id) ?? "";
  const { client_id: _id, client_secret: _secret, ...rest } = plain;
  return {
    cleaned: rest,
    basic: `Basic ${toBase64(`${clientId}:${secret}`)}`,
  };
};

const rest = /*@__PURE__*/ restProtocolMethods({
  // Resolved on the calling fiber per request, so a refreshed token is picked
  // up without rebuilding the layer.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.baseUrl,
  headers: (creds): Record<string, string> => {
    const token = Redacted.value(creds.bearerToken);
    return token === "" ? {} : { Authorization: `Bearer ${token}` };
  },
  errorEnvelope,
  unknownError: (info) => new UnknownXError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new XParseError({ body, cause }),
});

const encodeOauth = (args: EncodeArgs) => {
  const { cleaned, basic } = prepareOauthInput(args.input);
  return Effect.map(rest.encode({ ...args, input: cleaned }), (request) => {
    const withoutBearer = HttpClientRequest.removeHeader(request, "authorization");
    return basic === undefined
      ? withoutBearer
      : HttpClientRequest.setHeader(withoutBearer, "authorization", basic);
  });
};

const methods = {
  encode: (args: EncodeArgs) =>
    isOauthRoute(args.inputAst) ? encodeOauth(args) : rest.encode(args),
  decode: rest.decode,
  call: (op: Operation, input: unknown) =>
    isOauthRoute(op.inputAst)
      ? Effect.withFiber((fiber) => {
          const context = fiber.context as Context.Context<any>;
          const client = Context.get(context, HttpClient.HttpClient);
          return Effect.flatMap(
            encodeOauth({ input, inputAst: op.inputAst, config: op.config }),
            (request) =>
              Effect.flatMap(Send.send(context, client, request), (response) =>
                rest.decode({
                  response,
                  outputAst: op.outputAst,
                  errors: op.errors,
                  config: op.config,
                }),
              ),
          );
        })
      : rest.call!(op, input),
  ...(rest.stream === undefined ? {} : { stream: rest.stream }),
};

export const XProtocol: ProtocolOf<typeof methods> = methods;
