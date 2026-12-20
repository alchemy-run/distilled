/**
 * GustoProtocol -- hand-written.
 *
 * Gusto speaks bearer-authenticated JSON REST (no response envelope), so
 * the protocol is one `restProtocol` call from `core/protocol-rest`:
 *
 *   request:  credentials -> `Authorization: Bearer <access token>` +
 *             `X-Gusto-API-Version` + base URL (default
 *             https://api.gusto.com), resolved from the calling fiber on
 *             every request
 *
 *   response: 2xx JSON is the payload (sensitive members delivered as
 *             `Redacted`); non-2xx `{ errors: [{ error_key, category,
 *             message }] }` bodies map to the operation's typed error
 *             classes by status, then the shared HTTP-status classes, then
 *             {@link UnknownGustoError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  type RestErrorEnvelope,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { ApiEndpoint, Credentials } from "./credentials.ts";
import { UnknownGustoError, GustoParseError, type GustoServiceError } from "./errors.ts";

/**
 * What every generated Gusto operation fails with besides its own errors: the
 * service's errors, the protocol's, and what resolving the credentials fails
 * with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, GustoOpError, GustoOpContext>` explicitly so the
 * compiler never infers these back out of the schema generics.
 */
export type GustoOpError =
  | GustoServiceError
  | ErrorOf<typeof GustoProtocol | typeof GustoPublicProtocol>;

/** Context (requirements) shared by every generated Gusto operation. */
export type GustoOpContext = Credentials | HttpClient.HttpClient;

/** Context of the OAuth token endpoints, which send no credentials. */
export type GustoPublicOpContext = HttpClient.HttpClient;

/**
 * Gusto's error body is `{ errors: [{ error_key, category, message }] }`.
 * Take the first error's category/message when present.
 */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  const errors = Array.isArray(b.errors) ? b.errors : undefined;
  const first =
    errors !== undefined && errors.length > 0 && typeof errors[0] === "object"
      ? (errors[0] as Record<string, unknown>)
      : undefined;
  const message =
    typeof first?.message === "string"
      ? first.message
      : typeof b.message === "string"
        ? b.message
        : undefined;
  const code =
    typeof first?.category === "string"
      ? first.category
      : typeof first?.error_key === "string"
        ? first.error_key
        : typeof b.code === "string" || typeof b.code === "number"
          ? b.code
          : undefined;
  return { code, message };
};

const failures = {
  errorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownGustoError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new GustoParseError({ body, cause }),
};

export const GustoProtocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
    "X-Gusto-API-Version": creds.apiVersion,
  }),
  ...failures,
});

export const GustoPublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(ApiEndpoint),
  baseUrl: (endpoint) => endpoint.apiBaseUrl,
  headers: (endpoint) => ({
    "X-Gusto-API-Version": endpoint.apiVersion,
  }),
  ...failures,
});
