/**
 * ConfluenceProtocol -- the shared REST protocol instantiated for the
 * Confluence Cloud REST API v2.
 *
 *   request:  credentials -> `Authorization: Basic ...` (API token) or
 *             `Bearer ...` (OAuth token) + base URL (the site URL, or the
 *             API gateway for a cloud ID) + `/wiki/api/v2`, resolved from
 *             the calling fiber on every request. The OAuth token
 *             operation takes no credentials: it goes through
 *             {@link ConfluencePublicProtocol} to `TokenBaseUrl`.
 *
 *   response: 2xx JSON is the payload; non-2xx `{ errors: [...] }` bodies
 *             map to the operation's typed error classes, then the shared
 *             HTTP-status classes, then {@link UnknownConfluenceError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  type RestErrorEnvelope,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials, TokenBaseUrl } from "./credentials.ts";
import {
  ConfluenceParseError,
  UnknownConfluenceError,
  type ConfluenceServiceError,
} from "./errors.ts";

/**
 * The path every v2 route goes under. The spec's server is
 * `https://{your-domain}/wiki/api/v2` and its paths start after it
 * (`/pages`, `/spaces`).
 */
export const API_PATH = "/wiki/api/v2";

/**
 * What every generated Confluence operation fails with besides its own
 * errors: the errors declared on the service, and the errors declared on the
 * protocol. Nobody lists the protocol's: its type carries what its code fails
 * with (a response that does not match its schema, a failed response nothing
 * declares, core's REST errors, and what resolving the credentials fails
 * with). Generated service files annotate operations with
 * `API.OperationMethod<I, O, ConfluenceOpError, ConfluenceOpContext>`
 * explicitly so the compiler never infers these back out of the schema
 * generics.
 */
export type ConfluenceOpError =
  | ConfluenceServiceError
  | ErrorOf<typeof ConfluenceProtocol | typeof ConfluencePublicProtocol>;

/** Context (requirements) shared by every generated Confluence operation. */
export type ConfluenceOpContext = Credentials | HttpClient.HttpClient;

/** Context of the OAuth token operation, which sends no credentials. */
export type ConfluencePublicOpContext = HttpClient.HttpClient;

const str = (value: unknown): string | undefined =>
  typeof value === "string" && value !== "" ? value : undefined;

/**
 * Confluence v2 answers `{ errors: [{ status, code, title, detail }] }`
 * (the Atlassian REST API error standard, the spec's
 * `ContentPermissionErrorResponse` and `DatabaseErrorResponse`). The code is
 * the first error's `code`; the message is each error's `title`, with its
 * `detail` after a colon, joined with `; `. The API gateway
 * (`api.atlassian.com`) answers `{ code, message }` instead, and the OAuth
 * token endpoint `{ error, error_description }`.
 */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const rec = body as Record<string, unknown>;
  const parts: string[] = [];
  let code: string | number | undefined;
  if (Array.isArray(rec.errors)) {
    for (const e of rec.errors) {
      if (e === null || typeof e !== "object") continue;
      const err = e as Record<string, unknown>;
      code ??= str(err.code);
      const title = str(err.title);
      const detail = str(err.detail);
      const text = title && detail ? `${title}: ${detail}` : (title ?? detail);
      if (text !== undefined) parts.push(text);
    }
  }
  code ??= str(rec.code) ?? (typeof rec.code === "number" ? rec.code : undefined) ?? str(rec.error);
  const message = str(rec.message) ?? str(rec.error_description);
  if (message !== undefined) parts.push(message);
  if (parts.length === 0 && code === undefined) return undefined;
  return { code, message: parts.length === 0 ? undefined : parts.join("; ") };
};

const failures = {
  errorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownConfluenceError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new ConfluenceParseError({ body, cause }),
};

export const ConfluenceProtocol = /*@__PURE__*/ restProtocol({
  // Resolved on the calling fiber per request, so a Credentials layer that
  // rotates tokens is picked up without rebuilding anything.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => `${creds.baseUrl}${API_PATH}`,
  headers: (creds) => ({
    Authorization: Redacted.value(creds.authorization),
  }),
  ...failures,
});

export const ConfluencePublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatMap(TokenBaseUrl, (url) => Effect.succeed(url)),
  baseUrl: (tokenBaseUrl: string) => tokenBaseUrl,
  headers: () => ({}),
  ...failures,
});
