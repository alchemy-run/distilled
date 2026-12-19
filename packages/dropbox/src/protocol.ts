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
 *             (see `baseUrlFor`); the long-poll gets no token (see
 *             `takesNoToken`). A content operation's arguments travel as
 *             JSON in `Dropbox-API-Arg` and its metadata comes back in
 *             `Dropbox-API-Result` (`T.Header(name, { json: true })`).
 *
 *   response: 2xx JSON is the payload; a non-2xx body is Dropbox's
 *             `{ error_summary, error: { ".tag" } }` (or plain text for a
 *             400), mapped to the operation's typed error classes by status,
 *             then the shared HTTP-status classes, then
 *             {@link UnknownDropboxError}.
 */

import { getAnn } from "@distilled.cloud/core/annotations";
import type { ErrorOf, Protocol } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  type RestErrorEnvelope,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import { type HttpTrait, httpSymbol } from "@distilled.cloud/core/trait";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Redacted from "effect/Redacted";
import type * as AST from "effect/SchemaAST";
import { Credentials, type ResolvedCredentials } from "./credentials.ts";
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
export type DropboxOpError = DropboxServiceError | ErrorOf<typeof DropboxProtocol>;

/** Context (requirements) shared by every generated Dropbox operation. */
export type DropboxOpContext = Credentials | HttpClient.HttpClient;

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
 * runs on `apiBaseUrl`. The URL always comes from the credentials.
 */
const baseUrlFor = (
  creds: ResolvedCredentials,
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

const rest = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up a refreshed access token.
  credentials: Credentials,
  baseUrl: (creds, target) => baseUrlFor(creds, target.server),
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.accessToken)}`,
  }),
  errorEnvelope,
  unknownError: (info) => new UnknownDropboxError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new DropboxParseError({ body, cause }),
});

/**
 * The long-poll (`notify.dropboxapi.com`) takes no token and refuses a call
 * that sends one: 400 "Your request includes an Authorization header, but
 * this function does not use it." (live, 2026-12-18).
 */
const takesNoToken = (inputAst: AST.AST): boolean =>
  (getAnn(inputAst, httpSymbol) as HttpTrait | undefined)?.server === "notify";

const dropToken = HttpClientRequest.removeHeader("authorization");
const restCall = rest.call;

export const DropboxProtocol: Protocol<
  ErrorOf<typeof rest>,
  Credentials | HttpClient.HttpClient
> = {
  ...rest,
  encode: (args) =>
    takesNoToken(args.inputAst) ? Effect.map(rest.encode(args), dropToken) : rest.encode(args),
  ...(restCall === undefined
    ? {}
    : {
        call: (op, input) => {
          const call = restCall(op, input);
          return takesNoToken(op.inputAst)
            ? Effect.updateService(call, HttpClient.HttpClient, (client) =>
                HttpClient.mapRequest(client, dropToken),
              )
            : call;
        },
      }),
};
