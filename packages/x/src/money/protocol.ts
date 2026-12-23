/**
 * XMoneyProtocol -- the shared REST protocol instantiated for the X Money API.
 *
 *   request:  credentials -> `Authorization: Bearer <secret key>` + base URL
 *             (default https://api.money.x.com), resolved from the calling
 *             fiber on every request
 *
 *   response: 2xx JSON is the payload; non-2xx `{ code, message }` bodies map
 *             to the shared HTTP-status classes, then {@link UnknownXMoneyError}.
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
import { UnknownXMoneyError, XMoneyParseError, type XMoneyServiceError } from "./errors.ts";

/**
 * What every generated X Money operation fails with besides its own errors:
 * the errors declared on the service, and the errors declared on the
 * protocol (its type carries what its code fails with).
 */
export type XMoneyOpError = XMoneyServiceError | ErrorOf<typeof XMoneyProtocol>;

/** Context (requirements) shared by every generated X Money operation. */
export type XMoneyOpContext = Credentials | HttpClient.HttpClient;

const str = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const rec = body as Record<string, unknown>;
  const code = str(rec.code);
  const message = str(rec.message);
  return code === undefined && message === undefined ? undefined : { code, message };
};

export const XMoneyProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.baseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
  }),
  errorEnvelope,
  unknownError: (info) => new UnknownXMoneyError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new XMoneyParseError({ body, cause }),
});
