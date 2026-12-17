/**
 * Kalshi request signing -- hand-written.
 *
 * Every authenticated request carries three headers:
 *
 * - `KALSHI-ACCESS-KEY`: the API key ID;
 * - `KALSHI-ACCESS-TIMESTAMP`: the request time in milliseconds;
 * - `KALSHI-ACCESS-SIGNATURE`: the base64 signature of
 *   `timestamp + METHOD + path`, where `path` is the URL path from
 *   `/trade-api/v2` on, without the query string.
 *
 * The signature uses the API key's algorithm: RSA-PSS with SHA-256 (salt
 * length 32, the digest length) for RSA keys, Ed25519 for Ed25519 keys.
 * Kalshi documents this in its OpenAPI `securitySchemes` and at
 * https://docs.kalshi.com/getting_started/api_keys.
 *
 * Keys go through WebCrypto (`crypto.subtle`), which Node, Bun, Deno,
 * browsers and Cloudflare Workers all have. The private key is parsed, and
 * proven to sign, once: when the credentials layer is built
 * (./credentials.ts). A key that cannot sign is a `ConfigError` there.
 */

import { fromBase64, toBase64 } from "@distilled.cloud/core/base64";
import { ConfigError } from "@distilled.cloud/core/errors";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import * as Effect from "effect/Effect";

/** A parsed private key and the algorithm it signs with. */
export interface SigningKey {
  readonly algorithm: "RSA-PSS" | "Ed25519";
  readonly key: CryptoKey;
}

const encoder = /*@__PURE__*/ new TextEncoder();

/** The algorithm parameters `crypto.subtle.sign` takes for each key type. */
const SIGN_PARAMS = {
  "RSA-PSS": { name: "RSA-PSS", saltLength: 32 },
  Ed25519: { name: "Ed25519" },
} as const;

const IMPORT_PARAMS = {
  "RSA-PSS": { name: "RSA-PSS", hash: "SHA-256" },
  Ed25519: { name: "Ed25519" },
} as const;

/** The DER length octets for a value of `n` bytes. */
const derLength = (n: number): Uint8Array => {
  if (n < 0x80) return Uint8Array.of(n);
  const bytes: number[] = [];
  for (let v = n; v > 0; v = Math.floor(v / 256)) bytes.unshift(v & 0xff);
  return Uint8Array.of(0x80 | bytes.length, ...bytes);
};

const der = (tag: number, ...parts: ReadonlyArray<Uint8Array>): Uint8Array<ArrayBuffer> => {
  const length = parts.reduce((sum, p) => sum + p.length, 0);
  const head = Uint8Array.of(tag, ...derLength(length));
  const out = new Uint8Array(head.length + length);
  out.set(head);
  let offset = head.length;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
};

/** `AlgorithmIdentifier { rsaEncryption, NULL }`. */
const RSA_ALGORITHM_ID = /*@__PURE__*/ Uint8Array.of(
  0x30,
  0x0d,
  0x06,
  0x09,
  0x2a,
  0x86,
  0x48,
  0x86,
  0xf7,
  0x0d,
  0x01,
  0x01,
  0x01,
  0x05,
  0x00,
);

/** The Ed25519 OID (1.3.101.112), as it appears in a PKCS#8 key. */
const ED25519_OID = /*@__PURE__*/ Uint8Array.of(0x06, 0x03, 0x2b, 0x65, 0x70);

/**
 * A PKCS#1 `RSAPrivateKey` wrapped as PKCS#8, the only private key format
 * WebCrypto imports. Kalshi hands out RSA keys as PKCS#1 PEM
 * (`-----BEGIN RSA PRIVATE KEY-----`).
 */
const pkcs1ToPkcs8 = (pkcs1: Uint8Array): Uint8Array<ArrayBuffer> =>
  der(0x30, Uint8Array.of(0x02, 0x01, 0x00), RSA_ALGORITHM_ID, der(0x04, pkcs1));

const includes = (haystack: Uint8Array, needle: Uint8Array, within: number): boolean => {
  const end = Math.min(haystack.length, within) - needle.length;
  outer: for (let i = 0; i <= end; i++) {
    for (let j = 0; j < needle.length; j++) if (haystack[i + j] !== needle[j]) continue outer;
    return true;
  }
  return false;
};

interface ParsedPem {
  readonly algorithm: SigningKey["algorithm"];
  readonly pkcs8: Uint8Array<ArrayBuffer>;
}

const PEM = /-----BEGIN ([A-Z ]+)-----([\s\S]*?)-----END \1-----/;

/** The PEM's key as PKCS#8, and the algorithm it signs with. */
const parsePem = (pem: string): ParsedPem | string => {
  // Environment variables often hold a PEM with its line breaks escaped.
  const match = PEM.exec(pem.replace(/\\n/g, "\n"));
  if (match === null) return "it is not a PEM private key";
  const label = match[1]!;
  const body = fromBase64(match[2]!.replace(/\s+/g, ""));
  if (body === undefined) return "its PEM body is not base64";
  switch (label) {
    case "RSA PRIVATE KEY":
      return { algorithm: "RSA-PSS", pkcs8: pkcs1ToPkcs8(body) };
    case "PRIVATE KEY":
      // The algorithm OID sits in the first few bytes of the PKCS#8 header.
      return { algorithm: includes(body, ED25519_OID, 16) ? "Ed25519" : "RSA-PSS", pkcs8: body };
    case "ENCRYPTED PRIVATE KEY":
      return "it is encrypted; decrypt it first";
    default:
      return `a "${label}" PEM is not a private key`;
  }
};

const invalidKey = (detail: string) =>
  new ConfigError({ message: `The Kalshi private key cannot be used: ${detail}` });

const describe = (cause: unknown): string =>
  cause instanceof Error ? cause.message : String(cause);

/**
 * `privateKeyPem` as a key that signs. Fails with `ConfigError` when it is
 * not an RSA or Ed25519 private key, or cannot make a trial signature.
 */
export const signingKey = (privateKeyPem: string): Effect.Effect<SigningKey, ConfigError> => {
  const parsed = parsePem(privateKeyPem);
  if (typeof parsed === "string") return Effect.fail(invalidKey(parsed));
  const { algorithm, pkcs8 } = parsed;
  return Effect.tryPromise({
    try: async (): Promise<SigningKey> => {
      const key = await crypto.subtle.importKey("pkcs8", pkcs8, IMPORT_PARAMS[algorithm], false, [
        "sign",
      ]);
      await crypto.subtle.sign(SIGN_PARAMS[algorithm], key, encoder.encode("distilled"));
      return { algorithm, key };
    },
    catch: (cause) => invalidKey(`not a valid ${algorithm} private key (${describe(cause)})`),
  });
};

/** The `KALSHI-ACCESS-SIGNATURE` value for one request. */
export const sign = (
  { algorithm, key }: SigningKey,
  request: { readonly timestamp: number; readonly method: string; readonly path: string },
): Effect.Effect<string, SdkError> =>
  Effect.tryPromise({
    try: async () => {
      const message = `${request.timestamp}${request.method.toUpperCase()}${request.path}`;
      const signature = await crypto.subtle.sign(
        SIGN_PARAMS[algorithm],
        key,
        encoder.encode(message),
      );
      return toBase64(new Uint8Array(signature));
    },
    catch: (cause) =>
      new SdkError({ message: `Kalshi request signing failed: ${describe(cause)}` }),
  });
