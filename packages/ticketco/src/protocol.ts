/**
 * TicketCoProtocol -- hand-written.
 *
 * TicketCo speaks JSON:API-style JSON REST:
 *
 *   request:  credentials -> `X-API-KEY: <apiKey>`, plus
 *             `Authorization: Bearer <accessToken>` when an access token is
 *             configured, against `apiBaseUrl` (default
 *             https://api.ticketco.events)
 *
 *   response: 2xx JSON is the payload, `{ data, meta, links }` document
 *             included; a non-2xx `{ errors: [{ status, code, title,
 *             detail }] }` body maps to the operation's declared classes by
 *             status, then core's HTTP status classes, then
 *             {@link UnknownTicketCoError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  type RestErrorEnvelope,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { TicketCoParseError, UnknownTicketCoError, type TicketCoServiceError } from "./errors.ts";

/**
 * What every generated TicketCo operation fails with besides its own
 * errors: the service's errors and the protocol's.
 */
export type TicketCoOpError = TicketCoServiceError | ErrorOf<typeof TicketCoProtocol>;

/** Context (requirements) shared by every generated TicketCo operation. */
export type TicketCoOpContext = Credentials | HttpClient.HttpClient;

/** `{ errors: [{ code, detail, title }] }` -> `{ code, message }` of the first error. */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const { errors } = body as { errors?: unknown };
  if (!Array.isArray(errors) || errors.length === 0) return undefined;
  const first: unknown = errors[0];
  if (first === null || typeof first !== "object") return undefined;
  const { code, detail, title } = first as { code?: unknown; detail?: unknown; title?: unknown };
  const message =
    typeof detail === "string" && detail !== ""
      ? detail
      : typeof title === "string"
        ? title
        : undefined;
  return {
    ...(typeof code === "string" && code !== "" ? { code } : {}),
    ...(message !== undefined ? { message } : {}),
  };
};

export const TicketCoProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds): Record<string, string> => ({
    "X-API-KEY": Redacted.value(creds.apiKey),
    ...(creds.accessToken !== undefined
      ? { Authorization: `Bearer ${Redacted.value(creds.accessToken)}` }
      : {}),
  }),
  errorEnvelope,
  unknownError: (info) => new UnknownTicketCoError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new TicketCoParseError({ body, cause }),
});
