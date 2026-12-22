/**
 * SurrealdbCloudProtocol -- the shared REST protocol instantiated for the
 * SurrealDB Cloud API.
 *
 * request:  `Authorization: Bearer <token>` against the API origin
 *           (`https://api.surrealdb.com`), plus `X-Cloud-Token: <session>`
 *           when the credentials hold a Cloud session. The session header
 *           carries the bare token, with no `Bearer ` prefix.
 *
 * response: a 2xx JSON body is the payload. A failure's status picks the
 *           class, and its code and message come from whichever of the API's
 *           three error shapes arrived ({@link errorEnvelope}).
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  unknownErrorProps,
  type RestErrorEnvelope,
} from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import {
  SurrealdbCloudParseError,
  UnknownSurrealdbCloudError,
  type SurrealdbCloudServiceError,
} from "./errors.ts";

/**
 * What every generated SurrealDB Cloud operation fails with besides its own
 * errors: the service's errors, the protocol's, and what resolving the
 * credentials fails with.
 */
export type SurrealdbCloudOpError =
  | SurrealdbCloudServiceError
  | ErrorOf<typeof SurrealdbCloudProtocol>;

/** Context (requirements) shared by every generated SurrealDB Cloud operation. */
export type SurrealdbCloudOpContext = Credentials | HttpClient.HttpClient;

/**
 * `{ code, message }`, `{ success, message, code? }`, or either of them under
 * `error` (`{ error: { code, message, trace_id? } }`, the cluster routes).
 */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const { error } = body as { error?: unknown };
  const fields = (error !== null && typeof error === "object" ? error : body) as Record<
    string,
    unknown
  >;
  return {
    ...(typeof fields.code === "string" ? { code: fields.code } : {}),
    ...(typeof fields.message === "string" ? { message: fields.message } : {}),
  };
};

export const SurrealdbCloudProtocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it per request, on
  // the calling fiber, picks up a session renewed between calls.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds): Record<string, string> => ({
    Authorization: `Bearer ${Redacted.value(creds.token)}`,
    ...(creds.sessionToken !== undefined
      ? { "X-Cloud-Token": Redacted.value(creds.sessionToken) }
      : {}),
  }),
  errorEnvelope,
  errorFieldsAt: "/error",
  unknownError: (info) => new UnknownSurrealdbCloudError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new SurrealdbCloudParseError({ body, cause }),
});
