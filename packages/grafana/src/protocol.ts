/**
 * GrafanaProtocol -- hand-written.
 *
 * Grafana speaks JSON REST with bearer or basic auth (no response envelope),
 * so the whole protocol is one `restProtocol` call from
 * `core/protocol-rest`:
 *
 *   request:  credentials -> `Authorization: Bearer <token>`, or `Basic` for
 *             a user name and password, + optional `X-Grafana-Org-Id`,
 *             resolved from the calling fiber on every request. The legacy
 *             spec's paths are relative to `/api`, so the instance's URL
 *             (which may include a path) is joined with that prefix; the
 *             `/apis` routes start at the instance's URL.
 *
 *   response: 2xx JSON is the payload (sensitive members delivered as
 *             `Redacted`); non-2xx `{ message?, status? }` bodies, and the
 *             `/apis` routes' `Status` objects, map to the operation's typed
 *             error classes by status, then the shared HTTP-status classes,
 *             then {@link UnknownGrafanaError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { UnknownGrafanaError, GrafanaParseError, type GrafanaServiceError } from "./errors.ts";

/**
 * What every generated Grafana operation fails with besides its own errors:
 * the service's errors, the protocol's, and what resolving the credentials
 * fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, GrafanaOpError, GrafanaOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type GrafanaOpError = GrafanaServiceError | ErrorOf<typeof GrafanaProtocol>;

/** Context (requirements) shared by every generated Grafana operation. */
export type GrafanaOpContext = Credentials | HttpClient.HttpClient;

export const GrafanaProtocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  // `check` has stripped a trailing `/` and `/api`.
  baseUrl: (creds, { uri }) =>
    uri.startsWith("/apis/") ? creds.apiBaseUrl : `${creds.apiBaseUrl}/api`,
  headers: (creds) => {
    const headers: Record<string, string> = {
      Authorization: Redacted.value(creds.authorization),
    };
    if (creds.orgId !== undefined) {
      headers["X-Grafana-Org-Id"] = String(creds.orgId);
    }
    return headers;
  },
  // Grafana's error body is `{ message?: string, status?: string }` -- the
  // factory's default lenient envelope covers it.
  unknownError: (info) => new UnknownGrafanaError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new GrafanaParseError({ body, cause }),
});
