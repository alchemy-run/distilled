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
import {
  restProtocol,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { ApiBaseUrl, Credentials } from "./credentials.ts";
import { DevToParseError, UnknownDevToError, type DevToServiceError } from "./errors.ts";

/**
 * What every generated DEV operation fails with besides its own errors:
 * the service's errors and the protocol's.
 */
export type DevToOpError =
  | DevToServiceError
  | ErrorOf<typeof DevToProtocol | typeof DevToPublicProtocol>;

/** Context (requirements) shared by every generated DEV operation. */
export type DevToOpContext = Credentials | HttpClient.HttpClient;

/** Context of the operations that send no credentials. */
export type DevToPublicOpContext = HttpClient.HttpClient;

/** The media type Forem routes to its API v1. */
export const FOREM_API_V1_ACCEPT = "application/vnd.forem.api-v1+json";

const failures = {
  unknownError: (info: RestErrorInfo) => new UnknownDevToError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new DevToParseError({ body, cause }),
};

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
  ...failures,
});

export const DevToPublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(ApiBaseUrl),
  baseUrl: (apiBaseUrl) => apiBaseUrl,
  headers: () => ({ Accept: FOREM_API_V1_ACCEPT }),
  ...failures,
});
