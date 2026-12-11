/**
 * MastodonProtocol -- hand-written.
 *
 * Mastodon speaks plain JSON REST (no response envelope), so the whole
 * protocol is one `restProtocol` call from `core/protocol-rest`:
 *
 *   request:  every call goes to the server's origin from the credentials
 *             (`https://mastodon.social` + `/api/v1/statuses`), with
 *             `Authorization: Bearer <accessToken>` when the credentials
 *             hold a token. Parameters go as JSON, or as multipart/form-data
 *             for a method that uploads a file.
 *
 *   response: 2xx JSON is the payload; the `Link` header of a list response
 *             feeds `.pages()` / `.items()`. Non-2xx `{ error }` bodies map
 *             to core's shared HTTP-status classes, then
 *             {@link UnknownMastodonError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { MastodonParseError, UnknownMastodonError, type MastodonServiceError } from "./errors.ts";

/**
 * What every generated Mastodon operation fails with besides its own errors:
 * the errors declared on the service, and the errors declared on the
 * protocol. Generated service files annotate operations with
 * `API.OperationMethod<I, O, MastodonOpError, MastodonOpContext>` explicitly
 * so the compiler never infers these back out of the schema generics.
 */
export type MastodonOpError = MastodonServiceError | ErrorOf<typeof MastodonProtocol>;

/** Context (requirements) shared by every generated Mastodon operation. */
export type MastodonOpContext = Credentials | HttpClient.HttpClient;

export const MastodonProtocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.server,
  headers: (creds): Record<string, string> =>
    creds.accessToken === undefined
      ? {}
      : { Authorization: `Bearer ${Redacted.value(creds.accessToken)}` },
  // `{ error, error_description? }` -- the factory's default lenient
  // envelope reads `error` as the message.
  unknownError: (info) => new UnknownMastodonError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new MastodonParseError({ body, cause }),
});
