/**
 * Questrade protocol -- the shared REST protocol with Questrade's auth.
 *
 * Every call goes to the API server the access token was issued for
 * (`api_server` from the token redemption, see credentials.ts) with
 * `Authorization: Bearer <access token>`; the operation routes carry their
 * `/v1` prefix.
 *
 * Responses are plain JSON with no success envelope. Failures are
 * `{ code, message }` with a numeric code; core's default error envelope
 * reads both, and the factory maps the status to core's shared classes, then
 * {@link UnknownQuestradeError}.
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
import { Credentials, DEFAULT_LOGIN_URL, LoginUrl } from "./credentials.ts";
import {
  QuestradeParseError,
  UnknownQuestradeError,
  type QuestradeServiceError,
} from "./errors.ts";

/**
 * What every generated Questrade operation fails with besides its own errors:
 * the service's errors, the protocol's, and what resolving the credentials
 * fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, QuestradeOpError, QuestradeOpContext>` explicitly
 * so the compiler never infers these back out of the schema generics.
 */
export type QuestradeOpError =
  | QuestradeServiceError
  | ErrorOf<typeof QuestradeProtocol | typeof QuestradePublicProtocol>;

/** Context (requirements) shared by every generated Questrade operation. */
export type QuestradeOpContext = Credentials | HttpClient.HttpClient;

export type QuestradePublicOpContext = HttpClient.HttpClient;

const failures = {
  unknownError: (info: RestErrorInfo) => new UnknownQuestradeError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new QuestradeParseError({ body, cause }),
};

export const QuestradeProtocol = /*@__PURE__*/ restProtocol({
  // Resolved on the calling fiber per request, so a refreshed token is picked
  // up.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiServer,
  headers: (creds) => ({ authorization: `Bearer ${Redacted.value(creds.accessToken)}` }),
  ...failures,
});

export const QuestradePublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.map(LoginUrl, (url) => url ?? DEFAULT_LOGIN_URL),
  baseUrl: (loginUrl: string) => loginUrl.replace(/\/+$/, ""),
  headers: () => ({}),
  ...failures,
});
