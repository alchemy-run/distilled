/**
 * DropboxProtocol -- hand-written.
 *
 * Dropbox speaks bearer-authenticated JSON over POST, so the whole protocol
 * is one `restProtocol` call from `core/protocol-rest`:
 *
 *   request:  credentials -> `Authorization: Bearer <access token>` + base
 *             URL, resolved from the calling fiber on every request. RPC
 *             operations run on `apiBaseUrl` (default
 *             https://api.dropboxapi.com); the content operations (upload,
 *             download, thumbnails) and the long-poll name their own host
 *             (see `baseUrlFor`). The long-poll and the token endpoint go
 *             through {@link DropboxPublicProtocol}, which sends no token.
 *             A content operation's arguments travel as
 *             JSON in `Dropbox-API-Arg` and its metadata comes back in
 *             `Dropbox-API-Result` (`T.Header(name, { json: true })`).
 *
 *   response: 2xx JSON is the payload; a non-2xx body is Dropbox's
 *             `{ error_summary, error: { ".tag" } }` (or plain text for a
 *             400), mapped to the operation's typed error classes by status,
 *             then the shared HTTP-status classes, then
 *             {@link UnknownDropboxError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  type RestErrorEnvelope,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { type BaseUrls, Credentials, PublicBaseUrls } from "./credentials.ts";
import { DropboxParseError, type DropboxServiceError, UnknownDropboxError } from "./errors.ts";

/**
 * What every generated Dropbox operation fails with besides its own errors:
 * the errors declared on the service, and the errors declared on the
 * protocol. Nobody lists the protocol's: its type carries what its code fails
 * with (a response that does not match its schema, a failed response nothing
 * declares, core's REST errors, and what resolving the credentials fails
 * with). Generated service files annotate operations with
 * `API.OperationMethod<I, O, DropboxOpError, DropboxOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type DropboxOpError =
  | DropboxServiceError
  | ErrorOf<typeof DropboxProtocol | typeof DropboxPublicProtocol>;

/** Context (requirements) shared by every generated Dropbox operation. */
export type DropboxOpContext = Credentials | HttpClient.HttpClient;

/** Context of the operations that send no token (`DropboxPublicProtocol`). */
export type DropboxPublicOpContext = HttpClient.HttpClient;

const field = (value: unknown, key: string): unknown =>
  value !== null && typeof value === "object" ? (value as Record<string, unknown>)[key] : undefined;

const tagOf = (value: unknown): string | undefined => {
  const tag = field(value, ".tag");
  return typeof tag === "string" ? tag : undefined;
};

/**
 * Dropbox error bodies are `{ error_summary, error: { ".tag" }, user_message? }`
 * (a 429 nests the tag in `error.reason`); the token endpoint answers
 * `{ error, error_description }`. A 400 is plain text, which the protocol
 * keeps as the message.
 */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  const code =
    tagOf(b.error) ??
    tagOf(field(b.error, "reason")) ??
    (typeof b.error === "string" ? b.error : undefined);
  const message =
    typeof b.error_summary === "string"
      ? b.error_summary
      : typeof b.error_description === "string"
        ? b.error_description
        : undefined;
  if (code === undefined && message === undefined) return undefined;
  return { code, message };
};

/**
 * The base URL for an operation's host. The content endpoints and the
 * long-poll run on their own hosts (`T.Http({ server })`, named from the
 * spec's operation `servers` in scripts/convert.ts); every other operation
 * runs on `apiBaseUrl`.
 */
const baseUrlFor = (
  creds: Required<BaseUrls>,
  server: string | undefined,
): string | Effect.Effect<never, SdkError> => {
  switch (server) {
    case undefined:
      return creds.apiBaseUrl;
    case "content":
      return creds.contentBaseUrl;
    case "notify":
      return creds.notifyBaseUrl;
    default:
      return Effect.fail(
        new SdkError({
          message: `Dropbox operation runs on server "${server}", which has no base URL in the credentials`,
        }),
      );
  }
};

const failures = {
  errorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownDropboxError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new DropboxParseError({ body, cause }),
};

export const DropboxProtocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up a refreshed access token.
  credentials: Credentials,
  baseUrl: (creds, target) => baseUrlFor(creds, target.server),
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.accessToken)}`,
  }),
  ...failures,
});

/**
 * The operations that take no token: the long-poll, which refuses a call that
 * sends one with 400 "Your request includes an Authorization header, but this
 * function does not use it." (live, 2026-12-18), and the token endpoint.
 */
export const DropboxPublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(PublicBaseUrls),
  baseUrl: (hosts, target) => baseUrlFor(hosts, target.server),
  headers: () => ({}),
  ...failures,
});
