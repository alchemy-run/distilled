/**
 * McpRegistryProtocol -- hand-written.
 *
 * The Official MCP Registry speaks plain JSON REST (no success envelope) with
 * RFC 9457 `application/problem+json` error payloads:
 *
 *   request:  credentials -> `Authorization: Bearer <token>` when a token is
 *             configured + API origin (default https://registry.modelcontextprotocol.io),
 *             resolved on the calling fiber per request
 *
 *   response: 2xx JSON is the payload; non-2xx problem+json or plain error
 *             bodies map to the operation's typed errors, then core's HTTP
 *             status classes, then {@link UnknownMcpRegistryError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import {
  McpRegistryParseError,
  UnknownMcpRegistryError,
  type McpRegistryServiceError,
} from "./errors.ts";

/**
 * What every generated MCP Registry operation fails with besides its own
 * errors: the service's errors and the protocol's.
 */
export type McpRegistryOpError = McpRegistryServiceError | ErrorOf<typeof McpRegistryProtocol>;

/** Context (requirements) shared by every generated MCP Registry operation. */
export type McpRegistryOpContext = Credentials | HttpClient.HttpClient;

export const McpRegistryProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds): Record<string, string> =>
    creds.token === undefined ? {} : { Authorization: `Bearer ${Redacted.value(creds.token)}` },
  unknownError: (info) => new UnknownMcpRegistryError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new McpRegistryParseError({ body, cause }),
});
