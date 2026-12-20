/**
 * InfisicalProtocol -- hand-written.
 *
 * Infisical speaks plain bearer-authenticated JSON REST (no response
 * envelope), so the whole protocol is one `restProtocol` call from
 * `core/protocol-rest`:
 *
 *   request:  credentials -> `Authorization: Bearer <apiKey>` + base URL
 *             (default https://us.infisical.com), resolved from the
 *             calling fiber on every request. The machine-identity login
 *             and token renew/revoke operations go through
 *             {@link InfisicalPublicProtocol}, which sends no credentials
 *             (scripts/generate.ts picks it for operations with an empty
 *             `smithy.api#auth` trait).
 *
 *   response: 2xx JSON is the payload (sensitive members delivered as
 *             `Redacted`); non-2xx `{ message }` bodies map to the
 *             operation's typed error classes by status, then the shared
 *             HTTP-status classes, then {@link UnknownInfisicalError}.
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
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { Credentials, DEFAULT_API_BASE_URL } from "./credentials.ts";
import {
  UnknownInfisicalError,
  InfisicalParseError,
  type InfisicalServiceError,
} from "./errors.ts";

/**
 * What every generated Infisical operation fails with besides its own errors:
 * the service's errors, the protocol's, and what resolving the credentials
 * fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, InfisicalOpError, InfisicalOpContext>` explicitly
 * so the compiler never infers these back out of the schema generics.
 */
export type InfisicalOpError =
  | InfisicalServiceError
  | ErrorOf<typeof InfisicalProtocol | typeof InfisicalPublicProtocol>;

/** Context (requirements) shared by every generated Infisical operation. */
export type InfisicalOpContext = Credentials | HttpClient.HttpClient;

/** Context of the operations that send no credentials. */
export type InfisicalPublicOpContext = HttpClient.HttpClient;

// Infisical's error body is `{ message: string }` -- the factory's default
// lenient envelope covers it.
const failures = {
  unknownError: (info: RestErrorInfo) => new UnknownInfisicalError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new InfisicalParseError({ body, cause }),
};

export const InfisicalProtocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => {
    const headers: Record<string, string> = {};
    if (creds.apiKey !== undefined) {
      headers.Authorization = `Bearer ${Redacted.value(creds.apiKey)}`;
    }
    return headers;
  },
  ...failures,
});

/**
 * The API origin for a call that sends no credentials: the credentials'
 * `apiBaseUrl` when a layer provides them, else the default.
 */
const publicBaseUrl = /*@__PURE__*/ Effect.flatMap(
  /*@__PURE__*/ Effect.serviceOption(Credentials),
  (creds) =>
    Option.isSome(creds)
      ? Effect.map(creds.value, (config) => config.apiBaseUrl)
      : Effect.succeed(DEFAULT_API_BASE_URL),
);

export const InfisicalPublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: publicBaseUrl,
  baseUrl: (apiBaseUrl) => apiBaseUrl,
  headers: () => ({}),
  ...failures,
});
