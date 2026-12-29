/**
 * XAdsProtocol -- hand-written REST protocol for X Ads API v12.
 *
 *   request:  builds the REST request via core's `restProtocolMethods`, then
 *             attaches either an RFC 5849 OAuth 1.0a HMAC-SHA1 `Authorization`
 *             header (signed fresh on every attempt, including retries) or an
 *             OAuth 2.0 Bearer header.
 *
 *   response: 2xx JSON payloads (and `BinaryStream` downloads such as leads
 *             exports) pass through core's response validation and sensitive
 *             redaction; non-2xx `{ errors: [{ code, message, parameter,
 *             details }], request }` bodies map to typed errors with retry
 *             hints from `Retry-After`, `x-account-rate-limit-reset`, and
 *             `x-rate-limit-reset`.
 */

import type { Checked } from "@distilled.cloud/core/config";
import type { ErrorOf, Protocol, ProtocolOf } from "@distilled.cloud/core/protocol";
import {
  restProtocolMethods,
  unknownErrorProps,
  type RestErrorEnvelope,
  type RestErrorInfo,
} from "@distilled.cloud/core/protocol-rest";
import { parseServerRetryHint } from "@distilled.cloud/core/retry-after";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Redacted from "effect/Redacted";
import { Credentials, type Config } from "./credentials.ts";
import {
  InternalServerError,
  ServiceUnavailable,
  TooManyRequests,
  UnknownXAdsError,
  XAdsParseError,
  type XAdsServiceError,
} from "./errors.ts";
import { buildOAuth1AuthorizationHeader, extractFormParams } from "./oauth1a.ts";

/** Errors every generated X Ads operation can fail with. */
export type XAdsOpError = XAdsServiceError | ErrorOf<typeof XAdsProtocol>;

/** Context (requirements) shared by every generated X Ads operation. */
export type XAdsOpContext = Credentials | HttpClient.HttpClient;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const str = (v: unknown): string | undefined =>
  typeof v === "string" && v.length > 0 ? v : undefined;

const parseResetEpochHeader = (
  raw: string | undefined,
  nowMs: number,
): Duration.Duration | undefined => {
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return undefined;
  const epochSeconds = Number(trimmed);
  if (!Number.isFinite(epochSeconds)) return undefined;
  return Duration.millis(Math.max(0, epochSeconds * 1000 - nowMs));
};

/**
 * Parse retry wait hints from X Ads response headers:
 *   1. Standard `Retry-After` / IETF `RateLimit`
 *   2. Ad-account-level `x-account-rate-limit-reset` (Unix epoch seconds;
 *      takes precedence over user-level per X Ads rate-limiting docs)
 *   3. User-level `x-rate-limit-reset` (Unix epoch seconds)
 */
export const parseXAdsRetryAfter = (
  headers: Record<string, string | undefined>,
  nowMs: number = Date.now(),
): Duration.Duration | undefined =>
  parseServerRetryHint(headers) ??
  parseResetEpochHeader(headers["x-account-rate-limit-reset"], nowMs) ??
  parseResetEpochHeader(headers["x-rate-limit-reset"], nowMs);

/**
 * Extract `{ code, message }` from the X Ads error envelope:
 * `{ errors: [{ code, message, parameter, details, value }], request }`.
 */
export const xAdsErrorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (!isRecord(body)) return undefined;
  if (Array.isArray(body.errors) && body.errors.length > 0) {
    const first = body.errors[0];
    if (isRecord(first)) {
      const code = str(first.code) ?? (typeof first.code === "number" ? first.code : undefined);
      const message = str(first.message) ?? str(first.details);
      if (code !== undefined || message !== undefined) {
        return { code, message };
      }
    }
  }
  const code = str(body.code) ?? (typeof body.code === "number" ? body.code : undefined);
  const message = str(body.message) ?? str(body.error);
  return code === undefined && message === undefined ? undefined : { code, message };
};

const cleanHeaders = (
  headers: Record<string, string | undefined>,
): Record<string, string> | undefined => {
  const out: Record<string, string> = {};
  let count = 0;
  for (const [k, v] of Object.entries(headers)) {
    if (v !== undefined) {
      out[k] = v;
      count++;
    }
  }
  return count > 0 ? out : undefined;
};

const RATE_LIMIT_CODES = new Set([
  "TOO_MANY_REQUESTS",
  "RATE_LIMIT_EXCEEDED",
  "TWEET_RATE_LIMIT_EXCEEDED",
]);

/**
 * Classify rate-limit and transient server failures so X Ads-specific rate
 * limit headers (`x-account-rate-limit-reset`, `x-rate-limit-reset`) are
 * always attached as `retryAfter`.
 */
const classifyXAdsError = (info: RestErrorInfo) => {
  const code = typeof info.code === "string" ? info.code : undefined;
  if (info.status === 429 || (code !== undefined && RATE_LIMIT_CODES.has(code))) {
    return new TooManyRequests({
      message: info.message,
      body: info.body,
      headers: cleanHeaders(info.headers),
      retryAfter: parseXAdsRetryAfter(info.headers),
    });
  }
  if (info.status === 503 || code === "SERVICE_UNAVAILABLE" || code === "OVER_CAPACITY") {
    return new ServiceUnavailable({
      message: info.message,
      body: info.body,
      headers: cleanHeaders(info.headers),
      retryAfter: parseXAdsRetryAfter(info.headers),
    });
  }
  if (info.status === 500 || code === "INTERNAL_ERROR") {
    return new InternalServerError({
      message: info.message,
      body: info.body,
      headers: cleanHeaders(info.headers),
      retryAfter: parseXAdsRetryAfter(info.headers),
    });
  }
  return undefined;
};

const rest = /*@__PURE__*/ restProtocolMethods({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds: Checked<Config>) => creds.apiBaseUrl,
  headers: (creds: Checked<Config>): Record<string, string> =>
    creds.auth._tag === "Bearer"
      ? { Authorization: `Bearer ${Redacted.value(creds.auth.bearerToken)}` }
      : {},
  errorEnvelope: xAdsErrorEnvelope,
  errorFieldsAt: "/errors/0",
  classifyError: classifyXAdsError,
  unknownError: (info) => new UnknownXAdsError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new XAdsParseError({ body, cause }),
});

const methods = {
  encode: (args: Parameters<typeof rest.encode>[0]) =>
    Effect.flatMap(rest.encode(args), (request) =>
      Effect.flatMap(Effect.flatten(Credentials), (creds) => {
        if (creds.auth._tag !== "OAuth1") return Effect.succeed(request);
        const formParams = extractFormParams(request.body);
        return Effect.map(
          buildOAuth1AuthorizationHeader({
            method: request.method,
            url: request.url,
            credentials: creds.auth,
            extraQueryParams: request.urlParams,
            formParams,
          }),
          (header) => HttpClientRequest.setHeader(request, "authorization", header),
        );
      }),
    ),
  decode: rest.decode,
} satisfies Protocol<unknown, unknown>;

/**
 * Protocol exposed to generated X Ads operations.
 *
 * Intentionally omits `call` so core's `API.make` runs `encode -> Send.send ->
 * decode` on every attempt, generating a fresh OAuth 1.0a nonce and timestamp
 * for each retry.
 */
export const XAdsProtocol: ProtocolOf<typeof methods> = methods;
