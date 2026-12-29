/**
 * BoatProtocol -- hand-written.
 *
 * Boat speaks bearer-authenticated JSON REST. Success bodies keep the
 * `{ ok, type, ... }` envelope the spec documents; failures are
 * `{ ok: false, code, message, error, requestId }` -- `code`/`message` sit
 * at the top level, which the factory's default envelope already reads.
 *
 *   request:  credentials -> `Authorization: Bearer <apiKey>` + base URL
 *             (default https://boat.dev/api/v1) + `X-Boat-Org` when a
 *             default org is set, resolved from the calling fiber on
 *             every request
 *
 *   response: 2xx JSON is the payload (sensitive members delivered as
 *             `Redacted`); non-2xx bodies map to the operation's typed
 *             error classes by status, then the shared HTTP-status
 *             classes, then {@link UnknownBoatError}.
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
import { UnknownBoatError, BoatParseError, type BoatServiceError } from "./errors.ts";

/**
 * What every generated Boat operation fails with besides its own errors: the
 * service's errors, the protocol's, and what resolving the credentials fails
 * with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, BoatOpError, BoatOpContext>` explicitly so the
 * compiler never infers these back out of the schema generics.
 */
export type BoatOpError =
  | BoatServiceError
  | ErrorOf<typeof BoatProtocol | typeof BoatPublicProtocol>;

/** Context (requirements) of every Boat operation that sends credentials. */
export type BoatOpContext = Credentials | HttpClient.HttpClient;

/** Context of the operations the spec marks public, which send no credentials. */
export type BoatPublicOpContext = HttpClient.HttpClient;

const failures = {
  unknownError: (info: RestErrorInfo) => new UnknownBoatError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new BoatParseError({ body, cause }),
};

export const BoatProtocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
    ...(creds.org ? { "X-Boat-Org": creds.org } : {}),
  }),
  ...failures,
});

export const BoatPublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(ApiBaseUrl),
  baseUrl: (apiBaseUrl) => apiBaseUrl,
  headers: () => ({}),
  ...failures,
});
