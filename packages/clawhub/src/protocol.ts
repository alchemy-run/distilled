/**
 * ClawhubProtocol -- hand-written.
 *
 * ClawHub speaks plain JSON REST (no success envelope) with streaming binary
 * downloads (`application/zip`, `application/octet-stream`) and raw file reads:
 *
 *   request:  credentials -> `Authorization: Bearer <token>` when a token is
 *             configured + API origin (default https://clawhub.ai), resolved
 *             on the calling fiber per request
 *
 *   response: 2xx JSON is the payload; binary downloads and raw file reads
 *             stream as `BinaryStream` alongside `contentType`; non-2xx
 *             plain-text or JSON error bodies map to the operation's typed
 *             errors, then core's HTTP status classes, then
 *             {@link UnknownClawhubError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { ClawhubParseError, UnknownClawhubError, type ClawhubServiceError } from "./errors.ts";

/**
 * What every generated ClawHub operation fails with besides its own errors:
 * the service's errors and the protocol's.
 */
export type ClawhubOpError = ClawhubServiceError | ErrorOf<typeof ClawhubProtocol>;

/** Context (requirements) shared by every generated ClawHub operation. */
export type ClawhubOpContext = Credentials | HttpClient.HttpClient;

export const ClawhubProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds): Record<string, string> =>
    creds.token === undefined ? {} : { Authorization: `Bearer ${Redacted.value(creds.token)}` },
  unknownError: (info) => new UnknownClawhubError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new ClawhubParseError({ body, cause }),
});
