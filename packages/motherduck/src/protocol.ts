/**
 * MotherDuckProtocol -- hand-written.
 *
 * MotherDuck's REST API speaks plain bearer-authenticated JSON REST (no
 * success envelope):
 *
 *   request:  credentials -> `Authorization: Bearer <token>`; the base URL
 *             is the API URL (default https://api.motherduck.com), resolved
 *             on the calling fiber per request
 *
 *   response: 2xx JSON is the payload; non-2xx `{ code, message }` bodies map
 *             to the operation's typed errors, then core's HTTP status
 *             classes, then {@link UnknownMotherDuckError}.
 */

import type {
  DecodeArgs,
  EncodeArgs,
  ErrorOf,
  Protocol,
  ProtocolOf,
} from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import {
  MotherDuckParseError,
  UnknownMotherDuckError,
  type MotherDuckServiceError,
} from "./errors.ts";

/**
 * What every generated MotherDuck operation fails with besides its own
 * errors: the service's errors and the protocol's.
 */
export type MotherDuckOpError = MotherDuckServiceError | ErrorOf<typeof MotherDuckProtocol>;

/** Context (requirements) shared by every generated MotherDuck operation. */
export type MotherDuckOpContext = Credentials | HttpClient.HttpClient;

export const MotherDuckProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiUrl,
  headers: (creds) => ({ Authorization: `Bearer ${Redacted.value(creds.token)}` }),
  unknownError: (info) => new UnknownMotherDuckError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new MotherDuckParseError({ body, cause }),
});

/** What every generated MCP (`mcp`) operation fails with besides its own errors. */
export type McpOpError = MotherDuckServiceError | ErrorOf<typeof McpProtocol>;

/** Context (requirements) of an MCP operation: the same token and origin. */
export type McpOpContext = Credentials | HttpClient.HttpClient;

const encodeBody = /*@__PURE__*/ new TextDecoder();

/** The arguments `restProtocol` encoded as the request's JSON body. */
const toolArguments = (request: HttpClientRequest.HttpClientRequest): unknown => {
  const body = request.body;
  if (body._tag !== "Uint8Array") return {};
  const text = encodeBody.decode(body.body);
  // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- the text is the JSON body restProtocol just encoded
  return text === "" ? {} : (JSON.parse(text) as unknown);
};

/** `POST <origin>/tools/<name>` with arguments -> `POST <origin>/mcp` `tools/call`. */
const toToolCall = (
  request: HttpClientRequest.HttpClientRequest,
): HttpClientRequest.HttpClientRequest => {
  const at = request.url.lastIndexOf("/tools/");
  return request.pipe(
    HttpClientRequest.setUrl(`${request.url.slice(0, at)}/mcp`),
    HttpClientRequest.setHeader("accept", "application/json, text/event-stream"),
    HttpClientRequest.bodyJsonUnsafe({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: request.url.slice(at + "/tools/".length), arguments: toolArguments(request) },
    }),
  );
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const firstText = (content: unknown): string | undefined => {
  if (!Array.isArray(content)) return undefined;
  const first: unknown = content[0];
  return isRecord(first) && typeof first.text === "string" ? first.text : undefined;
};

const synthetic = (
  response: HttpClientResponse.HttpClientResponse,
  status: number,
  body: unknown,
): HttpClientResponse.HttpClientResponse =>
  HttpClientResponse.fromWeb(
    response.request,
    // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- the body was parsed from JSON, so it serializes
    new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    }),
  );

/**
 * The JSON-RPC message of a reply. The server may send it as plain JSON or,
 * as MCP's streamable HTTP allows, as one SSE event whose `data:` lines hold
 * the JSON.
 */
const jsonRpcMessage = (text: string): Effect.Effect<unknown, unknown> => {
  const data = text
    .split(/\r?\n/)
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice("data:".length).trim())
    .join("");
  return Effect.try({
    try: () => JSON.parse(data === "" ? text : data) as unknown,
    catch: (cause) => cause,
  });
};

/**
 * A JSON-RPC `tools/call` response as the REST response `restProtocol`
 * decodes: the tool's `structuredContent` as a 200, and a failed tool
 * (`isError`, or a JSON-RPC `error`) as a 400 whose body is
 * `{ errorType, error }`. Anything else (a 401 from the edge, a body that is
 * not JSON-RPC) is passed through as it arrived.
 */
const fromToolResult = (
  response: HttpClientResponse.HttpClientResponse,
): Effect.Effect<HttpClientResponse.HttpClientResponse> =>
  response.status < 200 || response.status >= 300
    ? Effect.succeed(response)
    : Effect.match(Effect.flatMap(response.text, jsonRpcMessage), {
        onFailure: () => response,
        onSuccess: (envelope) => {
          if (!isRecord(envelope)) return response;
          if (isRecord(envelope.error)) {
            return synthetic(response, 400, {
              errorType: "JsonRpcError",
              error: typeof envelope.error.message === "string" ? envelope.error.message : "",
            });
          }
          const result = envelope.result;
          if (!isRecord(result)) return response;
          if (result.isError === true) {
            return synthetic(
              response,
              400,
              isRecord(result.structuredContent)
                ? result.structuredContent
                : { errorType: "ToolError", error: firstText(result.content) ?? "" },
            );
          }
          return synthetic(response, 200, result.structuredContent ?? {});
        },
      });

const mcpRest = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiUrl,
  headers: (creds) => ({ Authorization: `Bearer ${Redacted.value(creds.token)}` }),
  errorEnvelope: (body) =>
    isRecord(body)
      ? {
          code: typeof body.errorType === "string" ? body.errorType : undefined,
          message: typeof body.error === "string" ? body.error : undefined,
        }
      : undefined,
  unknownError: (info) => new UnknownMotherDuckError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new MotherDuckParseError({ body, cause }),
});

const mcpMethods = {
  encode: (args: EncodeArgs) => Effect.map(mcpRest.encode(args), toToolCall),
  decode: (args: DecodeArgs) =>
    Effect.flatMap(fromToolResult(args.response), (response) =>
      mcpRest.decode({ ...args, response }),
    ),
} satisfies Protocol<unknown, unknown>;

/**
 * McpProtocol -- MotherDuck's remote MCP server (`<origin>/mcp`), for the
 * generated `mcp` module. The model (the server's `tools/list`, see `scripts/convert.ts`) gives
 * each tool one operation at `POST /tools/<name>`; this protocol sends it as
 * a JSON-RPC `tools/call` and reads the result back, so requests, results
 * and typed errors go through the same REST machinery as the admin API. The
 * server is stateless: a call needs no `initialize` and no session.
 */
export const McpProtocol: ProtocolOf<typeof mcpMethods> = mcpMethods;
