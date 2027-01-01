/**
 * Exa protocols -- the shared REST protocol instantiated once per Exa API.
 *
 *   * {@link ExaProtocol} -- the public API (`api` module): `x-api-key:
 *     <apiKey>` to `apiBaseUrl` (default https://api.exa.ai). Websets routes
 *     carry their `/websets` prefix (convert folds the spec's path-level
 *     server into them), so one base URL serves every operation.
 *   * {@link ExaTeamManagementProtocol} -- the Team Management API
 *     (`teamManagement` module): `x-api-key: <serviceApiKey ?? apiKey>` to
 *     `teamManagementBaseUrl` (default
 *     https://admin-api.exa.ai/team-management).
 *
 * Responses are plain JSON with no success envelope. Failures are
 * `{ requestId, error, tag }` (Team Management: `{ error }`; the Admin API:
 * `{ requestId, error: { code, message } }`); the factory maps them to the
 * operation's typed errors by status, then core's shared status classes, then
 * {@link UnknownExaError} with `tag` or `error.code` as its code.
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
import { Credentials } from "./credentials.ts";
import { ExaParseError, UnknownExaError, type ExaServiceError } from "./errors.ts";

/**
 * What every generated Exa operation fails with besides its own errors: the
 * service's errors, the protocol's, and what resolving the credentials fails
 * with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, ExaOpError, ExaOpContext>` explicitly so the
 * compiler never infers these back out of the schema generics.
 */
export type ExaOpError =
  | ExaServiceError
  | ErrorOf<typeof ExaProtocol | typeof ExaTeamManagementProtocol>;

/** Context (requirements) shared by every generated Exa operation. */
export type ExaOpContext = Credentials | HttpClient.HttpClient;

/** `{ error, tag }` or `{ error: { code, message } }` -> `{ code, message }`. */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (typeof body !== "object" || body === null) return undefined;
  const { tag, error, message } = body as Record<string, unknown>;
  if (typeof error === "object" && error !== null) {
    const nested = error as Record<string, unknown>;
    return {
      code: typeof nested.code === "string" ? nested.code : undefined,
      message: typeof nested.message === "string" ? nested.message : undefined,
    };
  }
  return {
    code: typeof tag === "string" ? tag : undefined,
    message: typeof error === "string" ? error : typeof message === "string" ? message : undefined,
  };
};

const shared = {
  // Resolved on the calling fiber per request, so a rotated key is picked up.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  errorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownExaError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new ExaParseError({ body, cause }),
};

/** The public API: search, contents, answer, monitors, agent runs, batches, Websets. */
export const ExaProtocol = /*@__PURE__*/ restProtocol({
  ...shared,
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({ "x-api-key": Redacted.value(creds.apiKey) }),
});

/** The Team Management API: API keys and credits, with the service API key. */
export const ExaTeamManagementProtocol = /*@__PURE__*/ restProtocol({
  ...shared,
  baseUrl: (creds) => creds.teamManagementBaseUrl,
  headers: (creds) => ({
    "x-api-key": Redacted.value(creds.serviceApiKey ?? creds.apiKey),
  }),
});
