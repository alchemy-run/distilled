/**
 * PinterestProtocol -- the shared REST protocol instantiated for the
 * Pinterest API v5.
 *
 *   request:  credentials -> `Authorization: Bearer <token>` + base URL
 *             (default https://api.pinterest.com, plus `/v5`), resolved
 *             from the calling fiber on every request
 *
 *   response: 2xx JSON is the payload; non-2xx `{ code, message }` bodies
 *             (core's default error envelope) map to the shared
 *             HTTP-status classes, then {@link UnknownPinterestError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import {
  PinterestParseError,
  UnknownPinterestError,
  type PinterestServiceError,
} from "./errors.ts";

/**
 * What every generated Pinterest operation fails with besides its own
 * errors: the errors declared on the service, and the errors declared on
 * the protocol. Nobody lists the protocol's: its type carries what its code
 * fails with (a response that does not match its schema, a failed response
 * nothing declares, core's REST errors, and what resolving the credentials
 * fails with). Generated service files annotate operations with
 * `API.OperationMethod<I, O, PinterestOpError, PinterestOpContext>`
 * explicitly so the compiler never infers these back out of the schema
 * generics.
 */
export type PinterestOpError = PinterestServiceError | ErrorOf<typeof PinterestProtocol>;

/** Context (requirements) shared by every generated Pinterest operation. */
export type PinterestOpContext = Credentials | HttpClient.HttpClient;

export const PinterestProtocol = /*@__PURE__*/ restProtocol({
  // Resolved on the calling fiber per request, so a refreshed token is picked
  // up without rebuilding the layer.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  // Every route in the spec sits under the server's `/v5`.
  baseUrl: (creds) => `${creds.baseUrl}/v5`,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.accessToken)}`,
  }),
  unknownError: (info) => new UnknownPinterestError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new PinterestParseError({ body, cause }),
});
