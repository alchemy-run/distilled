/**
 * GrafanaCloudProtocol -- hand-written.
 *
 * The grafana.com API speaks plain bearer-authenticated JSON REST (no
 * success envelope):
 *
 *   request:  credentials -> `Authorization: Bearer <token>`; the base URL
 *             is the API URL (default https://grafana.com) plus the spec's
 *             `/api` server prefix, resolved on the calling fiber per request
 *
 *   response: 2xx JSON is the payload; non-2xx `{ code, message }` bodies map
 *             to the operation's typed errors, then core's HTTP status
 *             classes, then {@link UnknownGrafanaCloudError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import {
  GrafanaCloudParseError,
  UnknownGrafanaCloudError,
  type GrafanaCloudServiceError,
} from "./errors.ts";

/**
 * What every generated Grafana Cloud operation fails with besides its own
 * errors: the service's errors and the protocol's.
 */
export type GrafanaCloudOpError = GrafanaCloudServiceError | ErrorOf<typeof GrafanaCloudProtocol>;

/** Context (requirements) shared by every generated Grafana Cloud operation. */
export type GrafanaCloudOpContext = Credentials | HttpClient.HttpClient;

export const GrafanaCloudProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => `${creds.apiUrl}/api`,
  headers: (creds) => ({ Authorization: `Bearer ${Redacted.value(creds.token)}` }),
  unknownError: (info) => new UnknownGrafanaCloudError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new GrafanaCloudParseError({ body, cause }),
});
