/**
 * Entire protocols -- the shared bearer-REST protocol instantiated once per
 * Entire API.
 *
 * Entire speaks plain JSON with no success envelope, and every request
 * carries `Authorization: Bearer <token>`. The two APIs live on different
 * hosts under the same `/api/v1` root, so each generated operation binds the
 * protocol for its API:
 *
 *   * {@link EntireCoreProtocol} -- the Core control plane (`coreBaseUrl`)
 *   * {@link EntireCellProtocol} -- the regional cell (`apiBaseUrl`)
 *
 * Failures are RFC 9457 problem documents or a bare `{ error }`;
 * {@link errorEnvelope} reads either, and the HTTP status picks the error
 * class.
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
import { type BaseUrls, Credentials, PublicBaseUrls } from "./credentials.ts";
import { EntireParseError, UnknownEntireError, type EntireServiceError } from "./errors.ts";

/**
 * What every generated Entire operation fails with besides its own errors: the
 * service's errors, the protocol's, and what resolving the credentials fails
 * with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, EntireOpError, EntireOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type EntireOpError =
  | EntireServiceError
  | ErrorOf<
      | typeof EntireCoreProtocol
      | typeof EntireCellProtocol
      | typeof EntireCorePublicProtocol
      | typeof EntireCellPublicProtocol
    >;

/** Context (requirements) of every Entire operation that sends credentials. */
export type EntireOpContext = Credentials | HttpClient.HttpClient;

/** Context of the operations the spec marks public, which send no credentials. */
export type EntirePublicOpContext = HttpClient.HttpClient;

/**
 * `{ code?, message? }` from a failed response. Entire answers in two shapes:
 *
 *   * an RFC 9457 problem document -- `{ code, status, title, detail,
 *     errors? }` -- from Core and most cell routes. `detail` is the
 *     occurrence-specific explanation, `title` the status's generic summary,
 *     and `code` a stable slug (`not_found`, `validation_error`). Field-level
 *     validation failures add `errors[].message`, appended so a 422 names
 *     the offending field.
 *   * a bare `{ error }` from the cell's git and settings routes
 *     (`repo not in this region`, `unknown secret key`).
 */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" && v.length > 0 ? v : undefined);
  const fieldErrors = Array.isArray(b.errors)
    ? b.errors.flatMap((e) => {
        if (e === null || typeof e !== "object") return [];
        const message = text((e as Record<string, unknown>).message);
        const location = text((e as Record<string, unknown>).location);
        return message === undefined ? [] : [location ? `${location}: ${message}` : message];
      })
    : [];
  const head = text(b.detail) ?? text(b.error) ?? text(b.title);
  const message = [head, ...fieldErrors].filter((m) => m !== undefined).join("; ") || undefined;
  return { code: text(b.code) ?? text(b.title), message };
};

// A failed status becomes the class the service declares for it
// (`EntireServiceErrors`: core's status classes, and Entire's own for 410,
// 412, 413, 421 and 428).
const failures = {
  errorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownEntireError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new EntireParseError({ body, cause }),
};

const make = (baseUrl: (urls: BaseUrls) => string) =>
  restProtocol({
    // Resolved on the CALLING fiber per request; the Credentials service holds
    // an effect, so a token refreshed between calls is picked up.
    credentials: /*@__PURE__*/ Effect.flatten(Credentials),
    baseUrl,
    headers: (creds) => ({
      Authorization: `Bearer ${Redacted.value(creds.token)}`,
    }),
    ...failures,
  });

const makePublic = (baseUrl: (urls: BaseUrls) => string) =>
  restProtocol({
    credentials: /*@__PURE__*/ Effect.flatten(PublicBaseUrls),
    baseUrl,
    headers: () => ({}),
    ...failures,
  });

/** The Core control-plane protocol (`coreBaseUrl`). */
export const EntireCoreProtocol = /*@__PURE__*/ make((creds) => creds.coreBaseUrl);

/** The regional cell protocol (`apiBaseUrl`). */
export const EntireCellProtocol = /*@__PURE__*/ make((creds) => creds.apiBaseUrl);

export const EntireCorePublicProtocol = /*@__PURE__*/ makePublic((urls) => urls.coreBaseUrl);

export const EntireCellPublicProtocol = /*@__PURE__*/ makePublic((urls) => urls.apiBaseUrl);
