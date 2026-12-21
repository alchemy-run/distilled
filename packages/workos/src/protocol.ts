/**
 * WorkosProtocol -- the shared bearer-REST protocol instantiated for WorkOS.
 *
 * WorkOS speaks plain JSON with no response envelope; list endpoints return
 * `{ object, data[], list_metadata }` verbatim (no unwrapping -- v0 parity).
 * Failures map like distilled v0's `matchError`: the body's
 * `message`/`error_description`/`error` string (in that order) plus optional
 * string `code`, then the shared HTTP status map (with `retryAfter` stamped
 * on retryable statuses), then {@link UnknownWorkosError} for anything with
 * no mapped status.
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
import { UnknownWorkosError, WorkosParseError, type WorkosServiceError } from "./errors.ts";

/**
 * What every generated WorkOS operation fails with besides its own errors: the
 * service's errors, the protocol's, and what resolving the credentials fails
 * with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, WorkosOpError, WorkosOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type WorkosOpError =
  | WorkosServiceError
  | ErrorOf<typeof WorkosProtocol | typeof WorkosPublicProtocol>;

/** Context (requirements) shared by every generated WorkOS operation. */
export type WorkosOpContext = Credentials | HttpClient.HttpClient;

/** Context of the SSO and AuthKit browser and token endpoints, which send no credentials. */
export type WorkosPublicOpContext = HttpClient.HttpClient;

/**
 * The WorkOS API returns errors with a human-readable `message` field; some
 * endpoints instead carry `error` / `error_description` (OAuth-style), and
 * some add a string `code`.
 */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  const message =
    typeof b.message === "string"
      ? b.message
      : typeof b.error_description === "string"
        ? b.error_description
        : typeof b.error === "string"
          ? b.error
          : undefined;
  const code = typeof b.code === "string" || typeof b.code === "number" ? b.code : undefined;
  return { code, message };
};

const failures = {
  errorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownWorkosError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new WorkosParseError({ body, cause }),
};

export const WorkosProtocol = /*@__PURE__*/ restProtocol({
  // Resolved on the CALLING fiber per request; the Credentials service holds
  // an effect so rotating keys Just Work.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
  }),
  ...failures,
});

export const WorkosPublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(ApiBaseUrl),
  baseUrl: (apiBaseUrl) => apiBaseUrl,
  headers: () => ({}),
  ...failures,
});
