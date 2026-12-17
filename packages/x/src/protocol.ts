/**
 * XProtocol -- the shared REST protocol instantiated for the X API.
 *
 *   request:  credentials -> `Authorization: Bearer <token>` + base URL
 *             (default https://api.x.com), resolved from the calling
 *             fiber on every request
 *
 *   response: 2xx JSON is the payload; non-2xx problem+json
 *             `{ type, title, detail, status }` bodies map to the shared
 *             HTTP-status classes, then {@link UnknownXError}.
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
import { XParseError, UnknownXError, type XServiceError } from "./errors.ts";

/**
 * What every generated X operation fails with besides its own errors: the
 * errors declared on the service, and the errors declared on the protocol.
 * Nobody lists the protocol's: its type carries what its code fails with (a
 * response that does not match its schema, a failed response nothing declares,
 * core's REST errors, and what resolving the credentials fails with).
 * Generated service files annotate operations with `API.OperationMethod<I, O,
 * XOpError, XOpContext>` explicitly so the compiler never infers
 * these back out of the schema generics.
 */
export type XOpError = XServiceError | ErrorOf<typeof XProtocol>;

/** Context (requirements) shared by every generated X operation. */
export type XOpContext = Credentials | HttpClient.HttpClient;

const str = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

/**
 * `{ type, title, detail, status }` (RFC 7807 problem details). `type` is
 * the problem URL (`https://api.x.com/2/problems/invalid-request`), or
 * `about:blank` for a bare 401 or 429, which carries no code. Some 400s
 * also list `errors: [{ message, parameters }]`; the first message stands
 * in for a missing `detail`, and the reason phrase in `title` for both.
 */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const rec = body as Record<string, unknown>;
  const first = Array.isArray(rec.errors) ? (rec.errors[0] as unknown) : undefined;
  const firstMessage =
    first !== null && typeof first === "object"
      ? str((first as Record<string, unknown>).message)
      : undefined;
  const type = str(rec.type);
  const code = type === undefined || type === "about:blank" ? undefined : type;
  const message = str(rec.detail) ?? firstMessage ?? str(rec.title);
  return message === undefined && code === undefined ? undefined : { code, message };
};

export const XProtocol = /*@__PURE__*/ restProtocol({
  // Resolved on the calling fiber per request, so a refreshed token is picked
  // up without rebuilding the layer.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.baseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.bearerToken)}`,
  }),
  errorEnvelope,
  unknownError: (info) => new UnknownXError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new XParseError({ body, cause }),
});
