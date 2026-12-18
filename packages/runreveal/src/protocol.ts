/**
 * RunRevealProtocol -- hand-written.
 *
 * RunReveal speaks plain JSON REST:
 *
 *   request:  credentials -> `Authorization: Basic <token>` against
 *             `apiBaseUrl` (default https://api.runreveal.com)
 *
 *   response: 2xx JSON is the payload, `{ success, result }` envelope
 *             included; a non-2xx body `{ success: false, error, errorCode }`
 *             maps to core's HTTP status classes, then
 *             {@link UnknownRunRevealError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import {
  RunRevealParseError,
  UnknownRunRevealError,
  type RunRevealServiceError,
} from "./errors.ts";

/**
 * What every generated RunReveal operation fails with besides its own
 * errors: the service's errors and the protocol's.
 */
export type RunRevealOpError = RunRevealServiceError | ErrorOf<typeof RunRevealProtocol>;

/** Context (requirements) shared by every generated RunReveal operation. */
export type RunRevealOpContext = Credentials | HttpClient.HttpClient;

/** `{ error, errorCode }` -> `{ message, code }`. */
const errorEnvelope = (body: unknown): { code?: string; message?: string } | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const { error, errorCode } = body as { error?: unknown; errorCode?: unknown };
  return {
    ...(typeof errorCode === "string" && errorCode !== "" ? { code: errorCode } : {}),
    ...(typeof error === "string" ? { message: error } : {}),
  };
};

export const RunRevealProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds): Record<string, string> => ({
    Authorization: `Basic ${Redacted.value(creds.apiToken)}`,
  }),
  errorEnvelope,
  unknownError: (info) => new UnknownRunRevealError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new RunRevealParseError({ body, cause }),
});
