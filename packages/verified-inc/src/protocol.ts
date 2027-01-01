/**
 * VerifiedIncProtocol -- hand-written.
 *
 * Verified Inc speaks JSON REST, so the whole protocol is one
 * `restProtocol` call from `core/protocol-rest`:
 *
 *   request:  every call goes to the API origin from the credentials
 *             (`https://core-api.verified.inc` + `/v2/1-click`), with the
 *             brand's API key as `Authorization: <apiKey>` (no `Bearer`).
 *             Bodies are JSON.
 *
 *   response: 2xx JSON is the payload. A non-2xx body is
 *             `{ name, message, code, className, data }`: `message` is the
 *             message, `data.errorCode` picks the class of a documented
 *             Verified error code, and that class's fields are read from
 *             `data`. Any other status maps to the service's classes
 *             ({@link VerifiedIncServiceErrors}), then
 *             {@link UnknownVerifiedIncError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import {
  UnknownVerifiedIncError,
  VerifiedIncParseError,
  type VerifiedIncServiceError,
} from "./errors.ts";

/**
 * What every generated Verified Inc operation fails with besides its own
 * errors: the errors declared on the service, and the errors declared on
 * the protocol. Generated service files annotate operations with
 * `API.OperationMethod<I, O, VerifiedIncOpError, VerifiedIncOpContext>`
 * explicitly so the compiler never infers these back out of the schema
 * generics.
 */
export type VerifiedIncOpError = VerifiedIncServiceError | ErrorOf<typeof VerifiedIncProtocol>;

/** Context (requirements) shared by every generated Verified Inc operation. */
export type VerifiedIncOpContext = Credentials | HttpClient.HttpClient;

export const VerifiedIncProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds): Record<string, string> => ({ Authorization: Redacted.value(creds.apiKey) }),
  errorFieldsAt: "/data",
  unknownError: (info) => new UnknownVerifiedIncError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new VerifiedIncParseError({ body, cause }),
});
