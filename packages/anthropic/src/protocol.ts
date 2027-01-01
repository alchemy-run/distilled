/**
 * AnthropicProtocol -- the shared REST protocol instantiated for the Claude
 * Platform (Anthropic) API.
 *
 * Requests carry `x-api-key: <key>`, or `Authorization: Bearer <token>`
 * when the credentials hold an `authToken`, and the required
 * `anthropic-version` header; an operation's `anthropic-version`, `anthropic-beta` or
 * `anthropic-workspace-id` member is sent as that header for one call.
 * Responses are plain JSON with no success envelope.
 *
 * Failures are `{ type: "error", error: { type, message }, request_id }`.
 * The status picks the class from core's shared map; 529
 * (`overloaded_error`) maps to the shared, retryable `ServiceUnavailable`,
 * and anything unmapped reports `error.type` as the code of an
 * `UnknownAnthropicError`.
 */

import { ServiceUnavailable } from "@distilled.cloud/core/errors";
import type {
  DecodeArgs,
  EncodeArgs,
  ErrorOf,
  Protocol,
  ProtocolOf,
} from "@distilled.cloud/core/protocol";
import { responseErrorFields } from "@distilled.cloud/core/protocol-http";
import {
  restProtocol,
  unknownErrorProps,
  type RestErrorInfo,
  type RestParseErrorInfo,
} from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Redacted from "effect/Redacted";
import { type Config, Credentials } from "./credentials.ts";
import {
  AnthropicParseError,
  UnknownAnthropicError,
  type AnthropicServiceError,
} from "./errors.ts";

/**
 * What every generated Anthropic operation fails with besides its own errors:
 * the service's errors, the protocol's, and what resolving the credentials
 * fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, AnthropicOpError, AnthropicOpContext>` explicitly
 * so the compiler never infers these back out of the schema generics.
 */
export type AnthropicOpError = AnthropicServiceError | ErrorOf<typeof AnthropicProtocol>;

/** Context (requirements) shared by every generated Anthropic operation. */
export type AnthropicOpContext = Credentials | HttpClient.HttpClient;

/** `{ error: { type, message } }` -> `{ code: type, message }`. */
const errorEnvelope = (body: unknown) => {
  if (typeof body !== "object" || body === null) return undefined;
  const error = (body as Record<string, unknown>).error;
  if (typeof error !== "object" || error === null) return undefined;
  const { type, message } = error as Record<string, unknown>;
  return {
    code: typeof type === "string" ? type : undefined,
    message: typeof message === "string" ? message : undefined,
  };
};

/**
 * 529 (`overloaded_error`) is core's retryable `ServiceUnavailable`. The
 * service's list gives a status the class core has for it, and core has none
 * for 529, so the protocol builds this one. It carries no `retryAfter`: core
 * reads that hint only for the statuses it has a class for.
 */
const overloaded = (info: RestErrorInfo): ServiceUnavailable | undefined =>
  info.status === 529
    ? new ServiceUnavailable({
        message: info.message,
        ...responseErrorFields(undefined, { body: info.body, headers: info.headers }),
      })
    : undefined;

const protocolOptions = {
  // Resolved on the calling fiber per request, so a rotated key is picked up.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds: Config) => creds.apiBaseUrl,
  headers: (creds: Config) => ({
    // A bearer token replaces the API key: the endpoints that take one
    // (a self-hosted environment's worker endpoints, the OAuth-only
    // organization endpoints) answer 401 when an API key comes with it.
    ...(creds.authToken === undefined
      ? { "x-api-key": Redacted.value(creds.apiKey) }
      : { authorization: `Bearer ${Redacted.value(creds.authToken)}` }),
    "anthropic-version": creds.version,
  }),
  classifyError: overloaded,
  errorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownAnthropicError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new AnthropicParseError({ body, cause }),
};

export const AnthropicProtocol = /*@__PURE__*/ restProtocol(protocolOptions);

const ARTIFACTS_MCP_PATH = "/api/artifacts/mcp";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// Text that is not JSON is a notice beside the summary, or an answer that
// fromToolResult fails as unreadable.
const parseJson = (text: string): Effect.Effect<unknown> =>
  Effect.try({ try: (): unknown => JSON.parse(text), catch: () => undefined }).pipe(
    Effect.orElseSucceed(() => undefined),
  );

/**
 * The JSON-RPC message of an answer: plain JSON or, as MCP's streamable HTTP
 * allows, the event of an SSE body that holds it.
 */
const jsonRpcMessage = (text: string): Effect.Effect<Record<string, unknown> | undefined> =>
  Effect.gen(function* () {
    const message = yield* parseJson(text);
    if (isRecord(message)) return message;
    const events = text.split(/\r?\n\r?\n/).map((event) =>
      event
        .split(/\r?\n/)
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice("data:".length))
        .join("\n"),
    );
    return (yield* Effect.forEach(events, parseJson))
      .filter(isRecord)
      .find((event) => "result" in event || "error" in event);
  });

/** The upload endpoint answers `{ error: code }`; the rest is {@link errorEnvelope}. */
const artifactsErrorEnvelope = (body: unknown) =>
  isRecord(body) && typeof body.error === "string"
    ? { code: body.error, message: body.error }
    : errorEnvelope(body);

const artifactsRest = /*@__PURE__*/ restProtocol({
  ...protocolOptions,
  errorEnvelope: artifactsErrorEnvelope,
});

const unreadable = (cause: string) => new AnthropicParseError({ body: "[REDACTED]", cause });

const toToolCall = (
  request: HttpClientRequest.HttpClientRequest,
): Effect.Effect<HttpClientRequest.HttpClientRequest> => {
  const at = request.url.lastIndexOf(`${ARTIFACTS_MCP_PATH}/tools/`);
  const body = request.body;
  if (at === -1 || body._tag !== "Uint8Array") return Effect.succeed(request);
  const endpoint = `${request.url.slice(0, at)}${ARTIFACTS_MCP_PATH}`;
  return Effect.map(parseJson(new TextDecoder().decode(body.body)), (args) =>
    request.pipe(
      HttpClientRequest.setUrl(endpoint),
      HttpClientRequest.setHeaders({
        accept: "application/json, text/event-stream",
        "mcp-protocol-version": "2025-06-18",
      }),
      HttpClientRequest.bodyJsonUnsafe({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: request.url.slice(endpoint.length + "/tools/".length), arguments: args },
      }),
    ),
  );
};

const toolResponse = (
  response: HttpClientResponse.HttpClientResponse,
  status: number,
  body: unknown,
): HttpClientResponse.HttpClientResponse =>
  HttpClientResponse.fromWeb(
    response.request,
    // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- the body was parsed from JSON, so it serializes
    new Response(JSON.stringify(body), {
      status,
      headers: { ...response.headers, "content-type": "application/json" },
    }),
  );

const failedTool = (
  response: HttpClientResponse.HttpClientResponse,
  result: Record<string, unknown>,
  texts: ReadonlyArray<string>,
) => {
  const status = isRecord(result._meta) ? result._meta["anthropic/frameStatus"] : undefined;
  const structured = isRecord(result.structuredContent) ? result.structuredContent.error : {};
  const error = isRecord(structured) ? structured : {};
  const reason = isRecord(error.details) ? error.details.error : undefined;
  const message = [reason, error.message, texts[0]].find((text) => typeof text === "string");
  return toolResponse(
    response,
    typeof status === "number" && status >= 400 && status <= 599 ? status : 400,
    { error: { type: "tool_error", ...error, message: message ?? "" } },
  );
};

const fromToolResult = (
  response: HttpClientResponse.HttpClientResponse,
): Effect.Effect<
  HttpClientResponse.HttpClientResponse,
  HttpClientError.HttpClientError | AnthropicParseError
> =>
  Effect.gen(function* () {
    const ok = response.status >= 200 && response.status < 300;
    if (!ok || !response.request.url.endsWith(ARTIFACTS_MCP_PATH)) return response;
    const envelope = yield* jsonRpcMessage(yield* response.text);
    if (envelope === undefined) return yield* unreadable("the answer is not a JSON-RPC message");
    if (isRecord(envelope.error)) {
      const { code, message } = envelope.error;
      return toolResponse(response, 400, { error: { type: `jsonrpc_${String(code)}`, message } });
    }
    const result = envelope.result;
    if (!isRecord(result)) return yield* unreadable("the JSON-RPC message holds no result");
    const content = Array.isArray(result.content) ? result.content.filter(isRecord) : [];
    const texts = content.flatMap((block) => (typeof block.text === "string" ? [block.text] : []));
    if (result.isError === true) return failedTool(response, result, texts);
    if (isRecord(result.structuredContent)) {
      return toolResponse(response, 200, result.structuredContent);
    }
    const summary = (yield* Effect.forEach(texts, parseJson)).find(isRecord);
    if (summary === undefined) return yield* unreadable("the tool's result holds no JSON summary");
    const contents = content.map((block) => block.resource).filter(isRecord);
    return toolResponse(response, 200, contents.length === 0 ? summary : { ...summary, contents });
  });

const artifactsMethods = {
  encode: (args: EncodeArgs) => Effect.flatMap(artifactsRest.encode(args), toToolCall),
  decode: (args: DecodeArgs) =>
    Effect.flatMap(fromToolResult(args.response), (response) =>
      artifactsRest.decode({ ...args, response }),
    ),
} satisfies Protocol<unknown, unknown>;

/**
 * The artifacts MCP server (`<origin>/api/artifacts/mcp`), for the generated
 * `artifacts_mcp` module: an operation at `/tools/<name>` is sent as a JSON-RPC
 * `tools/call`, and its result is read as a REST response, as
 * {@link AnthropicProtocol} reads one. A failed tool answers with the HTTP status
 * the server puts in `_meta["anthropic/frameStatus"]`, or 400 without one, and
 * a 2xx answer without a result fails with {@link AnthropicParseError}. The
 * server keeps no session and needs no `initialize`. Calls carry a bearer
 * token: set `authToken`.
 */
export const ArtifactsProtocol: ProtocolOf<typeof artifactsMethods> = artifactsMethods;
