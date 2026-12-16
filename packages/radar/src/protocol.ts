/**
 * RadarProtocol -- hand-written.
 *
 * Radar speaks JSON REST with a `meta` member on every JSON response, so the
 * whole protocol is one `restProtocol` call from `core/protocol-rest`:
 *
 *   request:  every call goes to the API origin from the credentials
 *             (`https://api.radar.io` + `/v1/users`), with the project key
 *             as `Authorization: <apiKey>` (no `Bearer`). Bodies are JSON.
 *
 *   response: 2xx JSON is the payload, `meta` included; static maps and
 *             tiles are binary. A non-2xx body is
 *             `{ meta: { code, message, param? } }`: `meta.message` is the
 *             message, and the status maps to the service's classes
 *             ({@link RadarServiceErrors}), then {@link UnknownRadarError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { RadarParseError, UnknownRadarError, type RadarServiceError } from "./errors.ts";

/**
 * What every generated Radar operation fails with besides its own errors:
 * the errors declared on the service, and the errors declared on the
 * protocol. Generated service files annotate operations with
 * `API.OperationMethod<I, O, RadarOpError, RadarOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type RadarOpError = RadarServiceError | ErrorOf<typeof RadarProtocol>;

/** Context (requirements) shared by every generated Radar operation. */
export type RadarOpContext = Credentials | HttpClient.HttpClient;

/** `{ meta: { code, message } }` -> `{ code, message }`. */
const errorEnvelope = (body: unknown): { code?: number; message?: string } | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const meta = (body as { meta?: unknown }).meta;
  if (meta === null || typeof meta !== "object") return undefined;
  const { code, message } = meta as { code?: unknown; message?: unknown };
  return {
    ...(typeof code === "number" ? { code } : {}),
    ...(typeof message === "string" ? { message } : {}),
  };
};

export const RadarProtocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds): Record<string, string> => ({ Authorization: Redacted.value(creds.apiKey) }),
  errorEnvelope,
  errorFieldsAt: "/meta",
  unknownError: (info) => new UnknownRadarError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new RadarParseError({ body, cause }),
});
