/**
 * RedditAdsProtocol -- hand-written.
 *
 * Reddit Ads API v3 speaks JSON REST:
 *
 *   request:  credentials -> `Authorization: Bearer <accessToken>` (and
 *             `User-Agent` when configured) + API base URL
 *             (default https://ads-api.reddit.com/api/v3), resolved on the
 *             calling fiber per request
 *
 *   response: 2xx JSON is decoded directly; non-2xx JSON error bodies
 *             (`{ error: { code, message, fields? } }`) map to the operation's
 *             typed errors, then core's HTTP status classes, then
 *             {@link UnknownRedditAdsError}.
 */
import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import {
  RedditAdsParseError,
  UnknownRedditAdsError,
  type RedditAdsServiceError,
} from "./errors.ts";

/**
 * What every generated Reddit Ads operation fails with besides its own errors:
 * the service's errors and the protocol's.
 */
export type RedditAdsOpError = RedditAdsServiceError | ErrorOf<typeof RedditAdsProtocol>;

/** Context (requirements) shared by every generated Reddit Ads operation. */
export type RedditAdsOpContext = Credentials | HttpClient.HttpClient;

const extractErrorEnvelope = (body: unknown) => {
  if (typeof body !== "object" || body === null) return undefined;
  const err = (body as { readonly error?: unknown }).error;
  if (typeof err !== "object" || err === null) return undefined;
  const e = err as {
    readonly code?: unknown;
    readonly reason?: unknown;
    readonly message?: unknown;
    readonly explanation?: unknown;
  };
  const code =
    typeof e.code === "number" || typeof e.code === "string"
      ? e.code
      : typeof e.reason === "string"
        ? e.reason
        : undefined;
  const message =
    typeof e.message === "string"
      ? e.message
      : typeof e.explanation === "string"
        ? e.explanation
        : undefined;
  return code !== undefined || message !== undefined ? { code, message } : undefined;
};

export const RedditAdsProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds): Record<string, string> => ({
    Authorization: `Bearer ${Redacted.value(creds.accessToken)}`,
    ...(creds.userAgent !== undefined ? { "User-Agent": creds.userAgent } : {}),
  }),
  errorEnvelope: extractErrorEnvelope,
  unknownError: (info) => new UnknownRedditAdsError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new RedditAdsParseError({ body, cause }),
});
