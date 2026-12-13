/**
 * ClowderProtocol -- the shared REST protocol instantiated for the Clowder
 * API.
 *
 * Requests carry the API key as `x-api-key` and go to `<url>/api/v1`, where
 * `url` is the self-hosted instance from the credentials. Responses are plain
 * JSON with no success envelope.
 *
 * Failures are oRPC error bodies, `{ defined, code, status, message, data? }`.
 * The default envelope reads `message` and `code` (`NOT_FOUND`,
 * `BAD_REQUEST`, ...); per-operation classes match by status, then core's
 * shared status map, then {@link UnknownClowderError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { ClowderParseError, UnknownClowderError, type ClowderServiceError } from "./errors.ts";

/**
 * What every generated Clowder operation fails with besides its own errors:
 * the service's errors, the protocol's, and what resolving the credentials
 * fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, ClowderOpError, ClowderOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type ClowderOpError = ClowderServiceError | ErrorOf<typeof ClowderProtocol>;

/** Context (requirements) shared by every generated Clowder operation. */
export type ClowderOpContext = Credentials | HttpClient.HttpClient;

export const ClowderProtocol = /*@__PURE__*/ restProtocol({
  // Resolved on the calling fiber per request, so a rotated key is picked up.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => `${creds.url}/api/v1`,
  headers: (creds) => ({
    "x-api-key": Redacted.value(creds.apiKey),
  }),
  unknownError: (info) => new UnknownClowderError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new ClowderParseError({ body, cause }),
});
