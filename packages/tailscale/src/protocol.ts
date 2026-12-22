import type {
  DecodeArgs,
  DeclaredError,
  ErrorOf,
  Protocol,
  ProtocolOf,
} from "@distilled.cloud/core/protocol";
import {
  getAnn,
  getProps,
  hasPropAnn,
  resolveNode,
  responseHeaderMembers,
  withResponseHeaders,
} from "@distilled.cloud/core/protocol-http";
import {
  restProtocol,
  type RestErrorInfo,
  type RestParseErrorInfo,
  rawResponseRootSymbol,
  rawResponseSymbol,
  validateSuccess,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import type * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import type * as AST from "effect/SchemaAST";
import { Credentials, DEFAULT_API_BASE_URL, TokenApiBaseUrl } from "./credentials.ts";
import {
  TailscaleParseError,
  UnknownTailscaleError,
  type TailscaleServiceError,
} from "./errors.ts";

/**
 * What every generated Tailscale operation fails with besides its own
 * errors: the service's errors, the protocol's, and what resolving the
 * credentials fails with.
 */
export type TailscaleOpError =
  | TailscaleServiceError
  | ErrorOf<typeof TailscaleProtocol | typeof TailscalePublicProtocol>;

export type TailscaleOpContext = Credentials | HttpClient.HttpClient;

/** Context of the OAuth token operations, which send no credentials. */
export type TailscalePublicOpContext = HttpClient.HttpClient;

const isStringAst = (ast: AST.AST): boolean => resolveNode(ast)._tag === "String";

const isRawRoot = (outputAst: AST.AST): boolean =>
  getAnn(outputAst, rawResponseRootSymbol) !== undefined;

const isEmptyObject = (outputAst: AST.AST): boolean => {
  if (isRawRoot(outputAst)) return false;
  const node = resolveNode(outputAst);
  return (
    node._tag === "Objects" &&
    node.propertySignatures.length === 0 &&
    node.indexSignatures.length === 0
  );
};

/** The output member that receives the whole body as text (a policy file's HuJSON). */
const rawStringMember = (outputAst: AST.AST): AST.PropertySignature | undefined =>
  getProps(outputAst).find((prop) => hasPropAnn(prop, rawResponseSymbol) && isStringAst(prop.type));

/**
 * A policy file is HuJSON text. It stays text even when it happens to be
 * valid JSON, so the core REST decode, which parses JSON bodies, can't read it.
 */
const decodeRawString = (
  response: HttpClientResponse.HttpClientResponse,
  outputAst: AST.AST,
  member: AST.PropertySignature | undefined,
): Effect.Effect<unknown, TailscaleParseError | HttpClientError.HttpClientError> =>
  Effect.flatMap(response.text, (text) =>
    validateSuccess(
      outputAst,
      {
        value:
          member === undefined
            ? text
            : withResponseHeaders(
                responseHeaderMembers(outputAst),
                { [member.name]: text },
                response.headers as Record<string, string | undefined>,
              ),
        body: text,
        nonJson: false,
      },
      (info) => new TailscaleParseError(info),
    ),
  );

const failures = {
  unknownError: (info: RestErrorInfo) => new UnknownTailscaleError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new TailscaleParseError({ body, cause }),
};

const TailscaleProtocolRest = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.token)}`,
  }),
  ...failures,
});

const publicBaseUrl = /*@__PURE__*/ Effect.flatMap(TokenApiBaseUrl, (fromLayer) =>
  fromLayer !== undefined
    ? Effect.succeed(fromLayer)
    : Effect.flatMap(Effect.serviceOption(Credentials), (creds) =>
        Option.isSome(creds)
          ? Effect.map(creds.value, (config) => config.apiBaseUrl)
          : Effect.succeed(DEFAULT_API_BASE_URL),
      ),
);

const TailscalePublicProtocolRest = /*@__PURE__*/ restProtocol({
  credentials: publicBaseUrl,
  baseUrl: (apiBaseUrl) => apiBaseUrl,
  headers: () => ({}),
  ...failures,
});

const withTailscaleDecode = <E, R>(rest: Protocol<E, R>) => ({
  encode: rest.encode,
  decode: (args: DecodeArgs) => {
    if (args.response.status < 200 || args.response.status >= 300) {
      return rest.decode(args);
    }
    const { outputAst } = args;
    if (isRawRoot(outputAst) && isStringAst(outputAst)) {
      return decodeRawString(args.response, outputAst, undefined);
    }
    const member = rawStringMember(outputAst);
    if (member !== undefined) return decodeRawString(args.response, outputAst, member);
    if (isRawRoot(outputAst) && resolveNode(outputAst)._tag === "Arrays") {
      return Effect.flatMap(args.response.text, (text) =>
        text.trim() === "null" ? Effect.succeed([]) : rest.decode(args),
      );
    }
    if (isEmptyObject(outputAst)) {
      return Effect.flatMap(
        args.response.text,
        (text): Effect.Effect<unknown, DeclaredError | E | TailscaleParseError, R> =>
          text.trim() === "null"
            ? validateSuccess(
                outputAst,
                { value: {}, body: null, nonJson: false },
                (info) => new TailscaleParseError(info),
              )
            : rest.decode(args),
      );
    }
    return rest.decode(args);
  },
});

const tailscaleProtocolMethods = withTailscaleDecode(TailscaleProtocolRest);
const tailscalePublicProtocolMethods = withTailscaleDecode(TailscalePublicProtocolRest);

/**
 * Core's REST protocol, plus Tailscale's 2xx quirks: policy files are HuJSON
 * text, an empty list can arrive as the JSON `null` (a Go nil slice, decoded
 * as `[]`), and empty-object endpoints can return HTTP 200 with a JSON `null`
 * body (decoded as `{}`).
 */
export const TailscaleProtocol: ProtocolOf<typeof tailscaleProtocolMethods> =
  tailscaleProtocolMethods;

export const TailscalePublicProtocol: ProtocolOf<typeof tailscalePublicProtocolMethods> =
  tailscalePublicProtocolMethods;
