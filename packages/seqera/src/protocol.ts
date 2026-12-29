/**
 * SeqeraProtocol -- hand-written.
 *
 * Seqera Platform speaks plain JSON REST:
 *
 *   request:  credentials -> `Authorization: Bearer <accessToken>`, against
 *             `apiBaseUrl` (default https://api.cloud.seqera.io)
 *
 *   response: 2xx JSON is the payload; a non-2xx body is `{ message }`, or
 *             `{ msg, status_code }` on the GA4GH WES routes. The status picks
 *             the operation's declared class, then core's, then
 *             {@link UnknownSeqeraError}.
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
import { SeqeraParseError, UnknownSeqeraError, type SeqeraServiceError } from "./errors.ts";

/**
 * What every generated Seqera operation fails with besides its own errors:
 * the service's errors and the protocol's.
 */
export type SeqeraOpError = SeqeraServiceError | ErrorOf<typeof SeqeraProtocol>;

/** Context (requirements) shared by every generated Seqera operation. */
export type SeqeraOpContext = Credentials | HttpClient.HttpClient;

/** The text of `{ message }`, or of a WES route's `{ msg }`. */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const { message, msg } = body as { message?: unknown; msg?: unknown };
  const text = message ?? msg;
  return typeof text === "string" ? { message: text } : undefined;
};

export const SeqeraProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({ Authorization: `Bearer ${Redacted.value(creds.accessToken)}` }),
  errorEnvelope,
  unknownError: (info) => new UnknownSeqeraError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new SeqeraParseError({ body, cause }),
});
