/**
 * MulticaProtocol -- hand-written.
 *
 * Multica's API is plain bearer-authenticated JSON REST with no response
 * envelope, so the whole protocol is one `restProtocol` call:
 *
 *   request:  credentials -> `Authorization: Bearer <token>`, the base URL
 *             (default https://api.multica.ai), and the default workspace
 *             as `X-Workspace-ID`; an operation's own `X-Workspace-ID`
 *             member replaces it
 *
 *   response: 2xx JSON is the payload; non-2xx `{ error, code? }` bodies map
 *             to core's HTTP-status classes, then {@link UnknownMulticaError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { MulticaParseError, UnknownMulticaError, type MulticaServiceError } from "./errors.ts";

/**
 * What every generated Multica operation fails with besides its own errors:
 * the errors declared on the service, and the errors declared on the
 * protocol (its type carries them).
 */
export type MulticaOpError = MulticaServiceError | ErrorOf<typeof MulticaProtocol>;

/** Context (requirements) shared by every generated Multica operation. */
export type MulticaOpContext = Credentials | HttpClient.HttpClient;

export const MulticaProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.token)}`,
    ...(creds.workspaceId === undefined ? {} : { "X-Workspace-ID": creds.workspaceId }),
  }),
  unknownError: (info) => new UnknownMulticaError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new MulticaParseError({ body, cause }),
});
