/**
 * CustomerioProtocol -- hand-written.
 *
 * Customer.io's Journeys App API speaks bearer-authenticated JSON REST (no
 * response envelope), so the protocol is one `restProtocol` call from
 * `core/protocol-rest`:
 *
 *   request:  credentials -> `Authorization: Bearer <apiKey>` + base URL
 *             (default https://api.customer.io; EU is
 *             https://api-eu.customer.io), resolved from the calling fiber
 *             on every request
 *
 *   response: 2xx JSON is the payload (sensitive members delivered as
 *             `Redacted`); non-2xx `{ errors: [{ detail }] }` /
 *             `{ meta: { errors } }` bodies map to the operation's typed
 *             error classes by status, then the shared HTTP-status classes,
 *             then {@link UnknownCustomerioError}.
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
import { ApiBaseUrl, Credentials } from "./credentials.ts";
import {
  UnknownCustomerioError,
  CustomerioParseError,
  type CustomerioServiceError,
} from "./errors.ts";

/**
 * What every generated Customer.io operation fails with besides its own
 * errors: the service's errors, the protocol's, and what resolving the
 * credentials fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, CustomerioOpError, CustomerioOpContext>`
 * explicitly so the compiler never infers these back out of the schema
 * generics.
 */
export type CustomerioOpError =
  | CustomerioServiceError
  | ErrorOf<typeof CustomerioProtocol | typeof CustomerioPublicProtocol>;

/** Context (requirements) of every Customer.io operation that sends credentials. */
export type CustomerioOpContext = Credentials | HttpClient.HttpClient;

/** Context of the operations the spec marks public, which send no credentials. */
export type CustomerioPublicOpContext = HttpClient.HttpClient;

/**
 * Customer.io error bodies are one of:
 *   `{ errors: [{ detail, status, meta? }] }`
 *   `{ meta: { errors: string[] } }`
 *   `{ message }` / `{ error }`
 */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  const errors = Array.isArray(b.errors) ? b.errors : undefined;
  const first =
    errors !== undefined && errors.length > 0 && typeof errors[0] === "object"
      ? (errors[0] as Record<string, unknown>)
      : undefined;
  const meta =
    b.meta !== null && typeof b.meta === "object" ? (b.meta as Record<string, unknown>) : undefined;
  const metaErrors = Array.isArray(meta?.errors) ? meta.errors : undefined;
  const message =
    typeof first?.detail === "string"
      ? first.detail
      : typeof first?.message === "string"
        ? first.message
        : typeof metaErrors?.[0] === "string"
          ? metaErrors[0]
          : typeof b.message === "string"
            ? b.message
            : typeof b.error === "string"
              ? b.error
              : undefined;
  const code =
    typeof first?.status === "number" || typeof first?.status === "string"
      ? first.status
      : typeof first?.code === "string" || typeof first?.code === "number"
        ? first.code
        : typeof b.code === "string" || typeof b.code === "number"
          ? b.code
          : undefined;
  return { code, message };
};

const failures = {
  errorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownCustomerioError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new CustomerioParseError({ body, cause }),
};

export const CustomerioProtocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
  }),
  ...failures,
});

export const CustomerioPublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(ApiBaseUrl),
  baseUrl: (apiBaseUrl) => apiBaseUrl,
  headers: () => ({}),
  ...failures,
});
