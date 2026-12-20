/**
 * VercelProtocol -- the shared bearer-REST protocol instantiated for Vercel.
 *
 * Vercel speaks plain JSON with no success envelope: a list endpoint returns
 * its collection object (`{ projects: [...], pagination: {...} }`), a single
 * resource returns the object itself. FAILURES are enveloped, and uniformly
 * so -- `{ "error": { "code": "forbidden", "message": "Not authorized" } }` --
 * with `code` a machine-readable string that error matchers can key on.
 *
 * The API version is part of the PATH (`/v9/projects`, `/v5/domains`), not a
 * header, so each generated operation carries the version it was generated
 * from; a retired version answers 410 (see `Gone` in errors.ts).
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
import { ApiBaseUrl, Credentials } from "./credentials.ts";
import { UnknownVercelError, VercelParseError, type VercelServiceError } from "./errors.ts";

/**
 * What every generated Vercel operation fails with besides its own errors: the
 * service's errors, the protocol's, and what resolving the credentials fails
 * with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, VercelOpError, VercelOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type VercelOpError =
  | VercelServiceError
  | ErrorOf<typeof VercelProtocol | typeof VercelPublicProtocol>;

/** Context (requirements) shared by every generated Vercel operation. */
export type VercelOpContext = Credentials | HttpClient.HttpClient;

/** Context of the operations the spec marks public, which send no credentials. */
export type VercelPublicOpContext = HttpClient.HttpClient;

/**
 * Vercel error bodies nest under `error`: `{ error: { code, message } }`.
 * A handful of edge paths (proxy 502s, HTML error pages) answer without that
 * envelope -- those fall through to the protocol's `HTTP <status>` default.
 */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const err = (body as Record<string, unknown>).error;
  if (err === null || typeof err !== "object") return undefined;
  const e = err as Record<string, unknown>;
  return {
    code: typeof e.code === "string" ? e.code : undefined,
    message: typeof e.message === "string" ? e.message : undefined,
  };
};

const failures = {
  errorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownVercelError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new VercelParseError({ body, cause }),
};

// A failed status becomes the class the service declares for it
// (`VercelServiceErrors`: core's status classes, and the two statuses Vercel
// uses that core has no class for: 402, billing, and 410, a retired path
// version. Both are declared so broadly in the spec that leaving them out
// would funnel routine failures into UnknownVercelError).
export const VercelProtocol = /*@__PURE__*/ restProtocol({
  // Resolved on the CALLING fiber per request; the Credentials service holds
  // an effect, so a token rotated between calls is picked up.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.token)}`,
  }),
  ...failures,
});

export const VercelPublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(ApiBaseUrl),
  baseUrl: (apiBaseUrl) => apiBaseUrl,
  headers: () => ({}),
  ...failures,
});
