/**
 * AttioProtocol -- hand-written.
 *
 * Attio speaks plain JSON REST (plus `multipart/form-data` on file uploads):
 *
 *   request:  credentials -> `Authorization: Bearer <key>` against
 *             `apiBaseUrl` (default https://api.attio.com)
 *
 *   response: 2xx JSON is the payload; non-2xx JSON error bodies
 *             (`{ status_code, type, code, message }`) map to the operation's
 *             typed errors, then core's HTTP status classes, then
 *             {@link UnknownAttioError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { AttioParseError, UnknownAttioError, type AttioServiceError } from "./errors.ts";

/**
 * What every generated Attio operation fails with besides its own errors:
 * the service's errors and the protocol's.
 */
export type AttioOpError = AttioServiceError | ErrorOf<typeof AttioProtocol>;

/** Context (requirements) shared by every generated Attio operation. */
export type AttioOpContext = Credentials | HttpClient.HttpClient;

export const AttioProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds): Record<string, string> => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
  }),
  unknownError: (info) => new UnknownAttioError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new AttioParseError({ body, cause }),
});
