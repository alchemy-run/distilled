/**
 * PolarProtocol -- hand-written.
 *
 * Polar speaks plain bearer-authenticated JSON REST (no response envelope),
 * so the whole protocol is one `restProtocol` call from
 * `core/protocol-rest`:
 *
 *   request:  credentials -> `Authorization: Bearer <apiKey>` + base URL
 *             (default https://api.polar.sh), resolved from the
 *             calling fiber on every request
 *
 *   response: 2xx JSON is the payload (sensitive members delivered as
 *             `Redacted`); non-2xx `{ code?, message }` bodies map to the
 *             operation's typed error classes by status, then the shared
 *             HTTP-status classes, then {@link UnknownPolarError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { UnknownPolarError, PolarParseError, type PolarServiceError } from "./errors.ts";

/**
 * What every generated Polar operation fails with besides its own errors: the
 * service's errors, the protocol's, and what resolving the credentials fails
 * with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, PolarOpError, PolarOpContext>` explicitly so the
 * compiler never infers these back out of the schema generics.
 */
export type PolarOpError = PolarServiceError | ErrorOf<typeof PolarProtocol>;

/** Context (requirements) shared by every generated Polar operation. */
export type PolarOpContext = Credentials | HttpClient.HttpClient;

/**
 * The API version this SDK is generated from (the spec's `info.version`).
 * Polar serves the quarter's Current version to requests without a
 * `Polar-Version` header, and its response shapes differ from the spec's
 * (2026-10 omits `external_id`, `catalog_id` and `is_current`), so every
 * request pins the spec's version. `scripts/convert.ts` fails when the two
 * disagree.
 */
export const API_VERSION = "2027-01";

/**
 * Polar errors carry the readable part in `detail`: a string, or FastAPI's
 * validation list (`[{ loc: ["body", "aggregation"], msg: "..." }]`), which
 * becomes `body.aggregation: ...` joined with `; `. `error` (the error class
 * name, e.g. `PolarRequestValidationError`) is the code.
 */
export const polarErrorEnvelope = (
  body: unknown,
): { code?: string; message?: string } | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const { error, detail } = body as { error?: unknown; detail?: unknown };
  const code = typeof error === "string" ? error : undefined;
  if (typeof detail === "string") return { code, message: detail };
  if (Array.isArray(detail)) {
    const parts = detail.flatMap((item) => {
      if (item === null || typeof item !== "object") return [];
      const { loc, msg } = item as { loc?: unknown; msg?: unknown };
      if (typeof msg !== "string") return [];
      return [Array.isArray(loc) ? `${loc.join(".")}: ${msg}` : msg];
    });
    if (parts.length > 0) return { code, message: parts.join("; ") };
  }
  return { code, message: code };
};

export const PolarProtocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
    "Polar-Version": API_VERSION,
  }),
  // Polar's error body is `{ error?: string, detail?: string | Array<{ loc,
  // msg }> }`; the readable part is `detail`.
  errorEnvelope: polarErrorEnvelope,
  unknownError: (info) => new UnknownPolarError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new PolarParseError({ body, cause }),
});
