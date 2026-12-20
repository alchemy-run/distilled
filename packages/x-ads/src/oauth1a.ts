/**
 * RFC 5849 OAuth 1.0a HMAC-SHA1 request signing using WebCrypto.
 *
 * Implements:
 *   - RFC 3986 / RFC 5849 Section 3.6 percent-encoding
 *   - RFC 5849 Section 3.4.1.2 base string URI normalization
 *   - RFC 5849 Section 3.4.1.3.2 parameter normalization (query + form-urlencoded
 *     body params + oauth_* params; JSON and multipart bodies are excluded)
 *   - RFC 5849 Section 3.4.2 HMAC-SHA1 signature generation via WebCrypto
 *   - RFC 5849 Section 3.5.1 `Authorization: OAuth ...` header assembly
 */

import { toBase64 } from "@distilled.cloud/core/base64";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import * as Effect from "effect/Effect";
import type * as HttpBody from "effect/http/HttpBody";
import * as Redacted from "effect/Redacted";

const textEncoder = /*@__PURE__*/ new TextEncoder();
const textDecoder = /*@__PURE__*/ new TextDecoder();

const HEX = "0123456789ABCDEF";

/**
 * RFC 3986 / RFC 5849 Section 3.6 percent-encoding.
 *
 * Encodes UTF-8 bytes directly so every byte outside unreserved
 * (`ALPHA / DIGIT / "-" / "." / "_" / "~"`) becomes uppercase `%XX`,
 * including `!`, `'`, `(`, `)`, `*` (which `encodeURIComponent` leaves raw).
 * Never throws.
 */
export const percentEncode = (value: string): string => {
  const bytes = textEncoder.encode(value);
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i]!;
    const unreserved =
      (b >= 0x41 && b <= 0x5a) || // A-Z
      (b >= 0x61 && b <= 0x7a) || // a-z
      (b >= 0x30 && b <= 0x39) || // 0-9
      b === 0x2d || // -
      b === 0x2e || // .
      b === 0x5f || // _
      b === 0x7e; // ~
    if (unreserved) {
      out += String.fromCharCode(b);
    } else {
      out += `%${HEX[(b >> 4) & 0xf]}${HEX[b & 0xf]}`;
    }
  }
  return out;
};

/**
 * RFC 5849 Section 3.4.1.2 base string URI: lowercase scheme and host,
 * default ports (80 for http, 443 for https) omitted, path preserved, no
 * query string or fragment.
 */
export const normalizeBaseUrl = (url: URL): string => {
  const scheme = url.protocol.toLowerCase();
  const host = url.hostname.toLowerCase();
  const omitPort =
    url.port === "" ||
    (scheme === "http:" && url.port === "80") ||
    (scheme === "https:" && url.port === "443");
  const authority = omitPort ? host : `${host}:${url.port}`;
  return `${scheme}//${authority}${url.pathname}`;
};

/**
 * RFC 5849 Section 3.4.1.3.2 parameter normalization:
 * percent-encode each key and value, sort lexicographically by encoded key
 * then encoded value, and join as `k=v&...`.
 */
export const normalizeParameters = (params: ReadonlyArray<readonly [string, string]>): string => {
  const encoded: Array<readonly [string, string]> = params.map(([k, v]) => [
    percentEncode(k),
    percentEncode(v),
  ]);
  encoded.sort((a, b) => {
    if (a[0] < b[0]) return -1;
    if (a[0] > b[0]) return 1;
    if (a[1] < b[1]) return -1;
    if (a[1] > b[1]) return 1;
    return 0;
  });
  return encoded.map(([k, v]) => `${k}=${v}`).join("&");
};

/** RFC 5849 Section 3.4.1.1 signature base string. */
export const buildSignatureBaseString = (
  method: string,
  baseUrl: string,
  normalizedParams: string,
): string => `${method.toUpperCase()}&${percentEncode(baseUrl)}&${percentEncode(normalizedParams)}`;

/** RFC 5849 Section 3.4.2 HMAC-SHA1 signing key. */
export const buildSigningKey = (consumerSecret: string, tokenSecret: string): string =>
  `${percentEncode(consumerSecret)}&${percentEncode(tokenSecret)}`;

/** Compute base64(HMAC-SHA1(key, data)) using WebCrypto. */
export const hmacSha1Base64 = (key: string, data: string): Effect.Effect<string, SdkError> =>
  Effect.tryPromise({
    try: async () => {
      const cryptoKey = await globalThis.crypto.subtle.importKey(
        "raw",
        textEncoder.encode(key),
        { name: "HMAC", hash: "SHA-1" },
        false,
        ["sign"],
      );
      const signature = await globalThis.crypto.subtle.sign(
        "HMAC",
        cryptoKey,
        textEncoder.encode(data),
      );
      return toBase64(new Uint8Array(signature));
    },
    catch: (cause) =>
      new SdkError({
        message: `OAuth 1.0a HMAC-SHA1 signing failed: ${cause instanceof Error ? cause.message : String(cause)}`,
      }),
  });

/** Generate a 128-bit cryptographic nonce encoded as lowercase hex. */
export const generateNonce = (): string => {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i]!;
    out += `${HEX[(b >> 4) & 0xf]}${HEX[b & 0xf]}`;
  }
  return out.toLowerCase();
};

/**
 * Extract `application/x-www-form-urlencoded` body parameters per RFC 5849
 * Section 3.4.1.3.1. JSON bodies, multipart form-data bodies, streams, and
 * binary payloads are intentionally excluded from OAuth 1.0a parameter signing.
 */
export const extractFormParams = (
  body: HttpBody.HttpBody,
): ReadonlyArray<readonly [string, string]> => {
  if (body._tag === "Uint8Array") {
    const ct = body.contentType.split(";")[0]?.trim().toLowerCase();
    if (ct !== "application/x-www-form-urlencoded") return [];
    const text = textDecoder.decode(body.body);
    return [...new URLSearchParams(text).entries()];
  }
  return [];
};

export interface OAuth1Credentials {
  readonly consumerKey: Redacted.Redacted<string>;
  readonly consumerSecret: Redacted.Redacted<string>;
  readonly accessToken: Redacted.Redacted<string>;
  readonly accessTokenSecret: Redacted.Redacted<string>;
}

export interface OAuth1SignOptions {
  readonly method: string;
  readonly url: string;
  readonly credentials: OAuth1Credentials;
  /** Additional query parameters not already serialized on `url`. */
  readonly extraQueryParams?: Iterable<readonly [string, string | Redacted.Redacted<string>]>;
  /** `application/x-www-form-urlencoded` body parameters only (never multipart/JSON). */
  readonly formParams?: ReadonlyArray<readonly [string, string]>;
  /** Explicit nonce (defaults to a 128-bit random hex string). */
  readonly nonce?: string;
  /** Explicit Unix timestamp in seconds (defaults to current UTC seconds). */
  readonly timestamp?: string;
}

/**
 * Build the `Authorization: OAuth ...` header value for an HTTP request per
 * RFC 5849 HMAC-SHA1.
 */
export const buildOAuth1AuthorizationHeader = (
  options: OAuth1SignOptions,
): Effect.Effect<string, SdkError> =>
  Effect.gen(function* () {
    if (!URL.canParse(options.url)) {
      return yield* new SdkError({
        message: `OAuth 1.0a signing failed: invalid request URL ${JSON.stringify(String(options.url))}`,
      });
    }
    const parsedUrl = new URL(options.url);
    const baseUrl = normalizeBaseUrl(parsedUrl);

    const nonce = options.nonce ?? generateNonce();
    const timestamp = options.timestamp ?? String(Math.floor(Date.now() / 1000));
    const consumerKey = Redacted.value(options.credentials.consumerKey);
    const consumerSecret = Redacted.value(options.credentials.consumerSecret);
    const accessToken = Redacted.value(options.credentials.accessToken);
    const accessTokenSecret = Redacted.value(options.credentials.accessTokenSecret);

    const oauthParams: Array<readonly [string, string]> = [
      ["oauth_consumer_key", consumerKey],
      ["oauth_nonce", nonce],
      ["oauth_signature_method", "HMAC-SHA1"],
      ["oauth_timestamp", timestamp],
      ["oauth_token", accessToken],
      ["oauth_version", "1.0"],
    ];

    const extraParams: Array<readonly [string, string]> = [];
    if (options.extraQueryParams !== undefined) {
      for (const [k, v] of options.extraQueryParams) {
        extraParams.push([k, Redacted.isRedacted(v) ? Redacted.value(v) : v]);
      }
    }

    const allParams: Array<readonly [string, string]> = [
      ...parsedUrl.searchParams.entries(),
      ...extraParams,
      ...(options.formParams ?? []),
      ...oauthParams,
    ];

    const normalized = normalizeParameters(allParams);
    const baseString = buildSignatureBaseString(options.method, baseUrl, normalized);
    const signingKey = buildSigningKey(consumerSecret, accessTokenSecret);
    const signature = yield* hmacSha1Base64(signingKey, baseString);

    const headerParams: Array<readonly [string, string]> = [
      ["oauth_consumer_key", consumerKey],
      ["oauth_nonce", nonce],
      ["oauth_signature", signature],
      ["oauth_signature_method", "HMAC-SHA1"],
      ["oauth_timestamp", timestamp],
      ["oauth_token", accessToken],
      ["oauth_version", "1.0"],
    ];

    const headerValue = headerParams
      .map(([k, v]) => `${percentEncode(k)}="${percentEncode(v)}"`)
      .join(", ");

    return `OAuth ${headerValue}`;
  });
