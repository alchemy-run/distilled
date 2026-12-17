/**
 * LimrunProtocol -- the shared REST protocol instantiated for the Limrun API.
 *
 *   request:  credentials -> `Authorization: Bearer <key>` + base URL,
 *             resolved from the calling fiber on every request. Access
 *             tokens live on the token service (`T.Http({ server: "sts" })`,
 *             set by `patches/servers.json`); every other operation runs on
 *             the control plane.
 *
 *   response: 2xx JSON is the payload; non-2xx `{ message, reason? }` bodies
 *             map to the operation's typed error classes, then the service's
 *             `reason` classes and shared HTTP-status classes, then
 *             {@link UnknownLimrunError}.
 *
 * GuestProtocol -- the same REST protocol for the guest API inside one macOS
 * instance (the generated `macos` module), addressed and authorized by the
 * {@link InstanceConnection} on the calling fiber; no API key is sent. Guest
 * failures are `{ reason, error: true }`, or plain text from the edge.
 */

import { SdkError } from "@distilled.cloud/core/errors";
import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { type Config, Credentials, InstanceConnection, TokenService } from "./credentials.ts";
import {
  type GuestServiceError,
  LimrunParseError,
  type TokenServiceError,
  UnknownLimrunError,
  type LimrunServiceError,
} from "./errors.ts";

/**
 * What every generated Limrun operation fails with besides its own errors:
 * the errors declared on the service, and the errors declared on the
 * protocol. Generated service files annotate operations with
 * `API.OperationMethod<I, O, LimrunOpError, LimrunOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type LimrunOpError = LimrunServiceError | ErrorOf<typeof LimrunProtocol>;

/** Context (requirements) shared by every generated Limrun operation. */
export type LimrunOpContext = Credentials | HttpClient.HttpClient;

/** The base URL for an operation's host, always from the credentials. */
const baseUrlFor = (
  creds: Config,
  server: string | undefined,
): string | Effect.Effect<never, SdkError> => {
  switch (server) {
    case undefined:
      return creds.baseUrl;
    case "sts":
      return creds.stsBaseUrl;
    default:
      return Effect.fail(
        new SdkError({
          message: `Limrun operation runs on server "${server}", which has no base URL in the credentials`,
        }),
      );
  }
};

export const LimrunProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds, target) => baseUrlFor(creds, target.server),
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
  }),
  unknownError: (info) => new UnknownLimrunError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new LimrunParseError({ body, cause }),
});

/** What every generated guest (`macos`) operation fails with besides its own errors. */
export type GuestOpError = GuestServiceError | ErrorOf<typeof GuestProtocol>;

/** Context (requirements) of a guest operation: the instance, not the API key. */
export type GuestOpContext = InstanceConnection | HttpClient.HttpClient;

const guestErrorEnvelope = (body: unknown) =>
  body !== null && typeof body === "object" && "reason" in body && typeof body.reason === "string"
    ? { message: body.reason }
    : undefined;

export const GuestProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(InstanceConnection),
  baseUrl: (connection) => connection.apiUrl,
  headers: (connection) => ({
    Authorization: `Bearer ${Redacted.value(connection.token)}`,
  }),
  errorEnvelope: guestErrorEnvelope,
  unknownError: (info) => new UnknownLimrunError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new LimrunParseError({ body, cause }),
});

/** What every generated token-service (`sts`) operation fails with besides its own errors. */
export type StsOpError = TokenServiceError | ErrorOf<typeof StsProtocol>;

/** Context (requirements) of a token-service operation: its URL, no credential. */
export type StsOpContext = TokenService | HttpClient.HttpClient;

const oauthErrorEnvelope = (body: unknown) =>
  body !== null && typeof body === "object" && "error" in body && typeof body.error === "string"
    ? {
        message:
          "error_description" in body && typeof body.error_description === "string"
            ? `${body.error}: ${body.error_description}`
            : body.error,
      }
    : undefined;

/**
 * StsProtocol -- the REST protocol for the token service's RFC 8693
 * exchange (the generated `sts` module). It sends no `Authorization`
 * header; failures are OAuth `{ error, error_description? }` bodies.
 */
export const StsProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(TokenService),
  baseUrl: (service) => service.stsBaseUrl,
  headers: () => ({}),
  errorEnvelope: oauthErrorEnvelope,
  unknownError: (info) => new UnknownLimrunError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new LimrunParseError({ body, cause }),
});
