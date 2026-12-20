/**
 * ExpoPushProtocol -- hand-written.
 *
 * The push API is plain JSON REST with no response envelope on success, so
 * the whole protocol is one `restProtocol` call:
 *
 *   request:  the base URL (default https://exp.host), and
 *             `Authorization: Bearer <token>` when the credentials hold an
 *             access token (the API needs none until a project turns on
 *             enhanced push security)
 *
 *   response: 2xx JSON is the payload; a refused request answers
 *             `{ errors: [{ code, message, ... }] }`, and its first entry
 *             maps to the operation's typed errors (matched on its `code`),
 *             the service's request errors, core's HTTP-status classes,
 *             then {@link UnknownExpoPushError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { ExpoPushParseError, UnknownExpoPushError, type ExpoPushServiceError } from "./errors.ts";
import { PushCredentials } from "./push-credentials.ts";

/**
 * What every generated Expo Push operation fails with besides its own
 * errors: the errors declared on the service, and the errors declared on the
 * protocol (its type carries them).
 */
export type ExpoPushOpError = ExpoPushServiceError | ErrorOf<typeof ExpoPushProtocol>;

/** Context (requirements) shared by every generated Expo Push operation. */
export type ExpoPushOpContext = PushCredentials | HttpClient.HttpClient;

/** The first entry of a refused request's `errors` list. */
const firstError = (body: unknown): { code?: string; message?: string } | undefined => {
  if (typeof body !== "object" || body === null) return undefined;
  const errors = (body as { readonly errors?: unknown }).errors;
  if (!Array.isArray(errors) || typeof errors[0] !== "object" || errors[0] === null) {
    return undefined;
  }
  const { code, message } = errors[0] as { readonly code?: unknown; readonly message?: unknown };
  return {
    ...(typeof code === "string" ? { code } : {}),
    ...(typeof message === "string" ? { message } : {}),
  };
};

export const ExpoPushProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(PushCredentials),
  baseUrl: (creds) => creds.baseUrl,
  headers: (creds): Record<string, string> =>
    creds.accessToken === undefined
      ? {}
      : { Authorization: `Bearer ${Redacted.value(creds.accessToken)}` },
  errorEnvelope: firstError,
  // A typed error's fields (`message`, `requestId`, `details`) live in the first entry.
  errorFieldsAt: "/errors/0",
  unknownError: (info) => new UnknownExpoPushError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new ExpoPushParseError({ body, cause }),
});
