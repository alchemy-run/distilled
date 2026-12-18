/**
 * DevToProtocol -- hand-written.
 *
 * DEV / Forem speaks plain JSON REST (plus `multipart/form-data` on image
 * uploads), routed to API v1 via `Accept: application/vnd.forem.api-v1+json`:
 *
 *   request:  credentials -> `Accept: application/vnd.forem.api-v1+json`, plus
 *             `api-key: <key>` and/or `Authorization: Bearer <token>` when
 *             configured, against `apiBaseUrl` (default https://dev.to)
 *
 *   response: 2xx JSON is the payload (bare arrays wrapped under `T.RawResponse`);
 *             non-2xx JSON error bodies map to the operation's typed errors,
 *             then core's HTTP status classes, then {@link UnknownDevToError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { DevToParseError, UnknownDevToError, type DevToServiceError } from "./errors.ts";

/**
 * What every generated DEV operation fails with besides its own errors:
 * the service's errors and the protocol's.
 */
export type DevToOpError = DevToServiceError | ErrorOf<typeof DevToProtocol>;

/** Context (requirements) shared by every generated DEV operation. */
export type DevToOpContext = Credentials | HttpClient.HttpClient;

/** The media type Forem routes to its API v1. */
export const FOREM_API_V1_ACCEPT = "application/vnd.forem.api-v1+json";

export const DevToProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds): Record<string, string> => ({
    Accept: FOREM_API_V1_ACCEPT,
    ...(creds.apiKey !== undefined ? { "api-key": Redacted.value(creds.apiKey) } : {}),
    ...(creds.bearerToken !== undefined
      ? { Authorization: `Bearer ${Redacted.value(creds.bearerToken)}` }
      : {}),
  }),
  unknownError: (info) => new UnknownDevToError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new DevToParseError({ body, cause }),
});
