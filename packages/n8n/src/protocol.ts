/**
 * N8nProtocol -- the shared REST protocol instantiated for the n8n Public
 * API.
 *
 *   request:  credentials -> `X-N8N-API-KEY: <apiKey>` + the instance's
 *             base URL plus `/api/v1`, resolved from the calling fiber on
 *             every request
 *
 *   response: 2xx JSON is the payload; non-2xx `{ message }` bodies (core's
 *             default error envelope) map to the operation's typed errors,
 *             then the shared HTTP-status classes, then
 *             {@link UnknownN8nError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { N8nParseError, UnknownN8nError, type N8nServiceError } from "./errors.ts";

/**
 * What every generated n8n operation fails with besides its own errors: the
 * errors declared on the service, and the errors declared on the protocol.
 * Nobody lists the protocol's: its type carries what its code fails with (a
 * response that does not match its schema, a failed response nothing
 * declares, core's REST errors, and what resolving the credentials fails
 * with). Generated service files annotate operations with
 * `API.OperationMethod<I, O, N8nOpError, N8nOpContext>` explicitly so the
 * compiler never infers these back out of the schema generics.
 */
export type N8nOpError = N8nServiceError | ErrorOf<typeof N8nProtocol>;

/** Context (requirements) shared by every generated n8n operation. */
export type N8nOpContext = Credentials | HttpClient.HttpClient;

export const N8nProtocol = /*@__PURE__*/ restProtocol({
  // Resolved on the calling fiber per request, so a caller-provided
  // Credentials layer can change the key without rebuilding anything.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  // Every route in the spec sits under the server's `/api/v1`.
  baseUrl: (creds) => `${creds.baseUrl}/api/v1`,
  headers: (creds) => ({
    "X-N8N-API-KEY": Redacted.value(creds.apiKey),
  }),
  unknownError: (info) => new UnknownN8nError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new N8nParseError({ body, cause }),
});
