/**
 * GitLabProtocol -- hand-written.
 *
 * GitLab speaks plain JSON REST (no response envelope), so the whole
 * protocol is one `restProtocol` call from `core/protocol-rest`:
 *
 *   request:  every call goes to the instance's origin from the credentials
 *             (`https://gitlab.com` + `/api/v4/projects`), with
 *             `Authorization: Bearer <token>` when the credentials hold a
 *             token. Parameters go as JSON, or as multipart/form-data for an
 *             operation that uploads a file.
 *
 *   response: 2xx JSON is the payload; the `Link` header of a list response
 *             feeds `.pages()` / `.items()`. Non-2xx bodies
 *             (`{ "message": ... }` or `{ "error": ... }`) map to core's
 *             shared HTTP-status classes, then {@link UnknownGitLabError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { GitLabParseError, UnknownGitLabError, type GitLabServiceError } from "./errors.ts";

/**
 * The message of a GitLab failure body. GitLab sends one of:
 *
 *   - `{ "message": "404 Project Not Found" }`
 *   - `{ "message": { "name": ["has already been taken"] } }`, a validation
 *     failure: one list of messages per field, read as
 *     `name has already been taken`
 *   - `{ "error": "invalid_token", "error_description": "..." }`, from the
 *     OAuth layer: the description, else the code
 */
const errorEnvelope = (body: unknown): { readonly message?: string } | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const { message, error, error_description } = body as Record<string, unknown>;
  if (typeof message === "string") return { message };
  if (message !== null && typeof message === "object" && !Array.isArray(message)) {
    const parts = Object.entries(message).flatMap(([field, value]) =>
      (Array.isArray(value) ? value : [value])
        .filter((text): text is string => typeof text === "string")
        .map((text) => (field === "base" ? text : `${field} ${text}`)),
    );
    if (parts.length > 0) return { message: parts.join("; ") };
  }
  if (typeof error_description === "string") return { message: error_description };
  if (typeof error === "string") return { message: error };
  return undefined;
};

/**
 * What every generated GitLab operation fails with besides its own errors:
 * the errors declared on the service, and the errors declared on the
 * protocol. Generated service files annotate operations with
 * `API.OperationMethod<I, O, GitLabOpError, GitLabOpContext>` explicitly
 * so the compiler never infers these back out of the schema generics.
 */
export type GitLabOpError = GitLabServiceError | ErrorOf<typeof GitLabProtocol>;

/** Context (requirements) shared by every generated GitLab operation. */
export type GitLabOpContext = Credentials | HttpClient.HttpClient;

export const GitLabProtocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.baseUrl,
  headers: (creds): Record<string, string> =>
    creds.token === undefined ? {} : { Authorization: `Bearer ${Redacted.value(creds.token)}` },
  errorEnvelope,
  unknownError: (info) => new UnknownGitLabError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new GitLabParseError({ body, cause }),
});
