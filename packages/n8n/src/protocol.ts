import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
/**
 * N8nProtocol -- hand-written.
 *
 * The n8n Public API is plain JSON REST with no success envelope, so the
 * whole protocol is one `restProtocol` call from `core/protocol-rest`:
 *
 *   request:  credentials -> `X-N8N-API-KEY: <apiKey>` + the instance's
 *             `<origin>/api/v1`, resolved from the calling fiber on every
 *             request
 *
 *   response: 2xx JSON is the payload (sensitive members delivered as
 *             `Redacted`); non-2xx `{ message }` bodies map to the
 *             operation's typed error classes by status, then the shared
 *             HTTP-status classes, then {@link UnknownN8nError}.
 */
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { N8nParseError, UnknownN8nError, type N8nServiceError } from "./errors.ts";

/**
 * What every generated n8n operation fails with besides its own errors: the
 * service's errors and the protocol's. Generated service files annotate
 * operations with `API.OperationMethod<I, O, N8nOpError, N8nOpContext>`
 * explicitly so the compiler never infers these back out of the schema
 * generics.
 */
export type N8nOpError = N8nServiceError | ErrorOf<typeof N8nProtocol>;

/** Context (requirements) shared by every generated n8n operation. */
export type N8nOpContext = Credentials | HttpClient.HttpClient;

export const N8nProtocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    "X-N8N-API-KEY": Redacted.value(creds.apiKey),
  }),
  // n8n's error body is `{ message: string }` -- the factory's default
  // lenient envelope reads it.
  unknownError: (info) => new UnknownN8nError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new N8nParseError({ body, cause }),
});
