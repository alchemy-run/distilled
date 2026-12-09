/**
 * Verify webhook deliveries signed the Standard Webhooks way
 * (https://www.standardwebhooks.com), as Svix, Resend, Daytona and Polar sign
 * them: an HMAC-SHA256 over `{id}.{timestamp}.{raw body}`, sent base64-encoded
 * in a space-separated list of `v1,<signature>` entries.
 *
 * Each SDK reads its own header names and secret format, then calls
 * {@link verify} with the keys the secret may sign with, and maps
 * {@link StandardWebhookError} to its own signature error.
 */
import * as Clock from "effect/Clock";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import { fromBase64 } from "./base64.ts";
import { Crypto } from "./crypto.ts";

/** Standard Webhooks rejects deliveries more than five minutes off the clock. */
export const DEFAULT_TOLERANCE_SECONDS = 300;

/** The raw request body, exactly as it was sent. */
export type WebhookPayload = string | Uint8Array | ArrayBuffer;

/** The three signed values, whatever the provider names their headers. */
export interface SignedHeaders {
  readonly id: string | null | undefined;
  readonly timestamp: string | null | undefined;
  readonly signature: string | null | undefined;
}

export interface VerifyOptions {
  readonly payload: WebhookPayload;
  readonly headers: SignedHeaders;
  /** The keys the endpoint's secret may sign with; a signature made with any of them passes. */
  readonly keys: ReadonlyArray<Uint8Array>;
  /**
   * Maximum age of a delivery, in seconds. `0` skips the check (replaying
   * stored deliveries).
   */
  readonly toleranceSeconds?: number | undefined;
}

/** The delivery is unsigned, stale, or signed with another key. */
export class StandardWebhookError
  extends /*@__PURE__*/ Data.TaggedError("StandardWebhookError")<{
    readonly message: string;
    readonly cause?: unknown;
  }> {}

const encoder = /*@__PURE__*/ new TextEncoder();

/** The body's bytes. */
export const payloadBytes = (payload: WebhookPayload): Uint8Array =>
  typeof payload === "string"
    ? encoder.encode(payload)
    : payload instanceof ArrayBuffer
      ? new Uint8Array(payload)
      : payload;

/** Canonical padded base64. */
const BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

const base64Bytes = (text: string): Uint8Array | undefined =>
  BASE64.test(text) ? fromBase64(text) : undefined;

/**
 * The key of a Standard Webhooks secret: the base64 after `whsec_` (the
 * prefix is optional). `undefined` when it isn't a non-empty base64 key.
 */
export const secretKey = (secret: string): Uint8Array | undefined => {
  const key = base64Bytes(secret.startsWith("whsec_") ? secret.slice("whsec_".length) : secret);
  return key === undefined || key.byteLength === 0 ? undefined : key;
};

/**
 * Compares in time that depends only on the longer length. JavaScript can't
 * promise constant-time CPU work, but a matching prefix never passes.
 */
const sameBytes = (a: Uint8Array, b: Uint8Array): boolean => {
  let difference = a.byteLength ^ b.byteLength;
  const length = Math.max(a.byteLength, b.byteLength);
  for (let i = 0; i < length; i++) difference |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return difference === 0;
};

const fail = (message: string, cause?: unknown) =>
  Effect.fail(new StandardWebhookError({ message, cause }));

/**
 * Checks a delivery's timestamp against the clock and its signatures against
 * `keys`. Fails with {@link StandardWebhookError} when a value is missing, the
 * delivery is outside the tolerance, or no `v1` signature matches any key.
 */
export const verify = /*@__PURE__*/ Effect.fn("StandardWebhooks.verify")(function* (
  options: VerifyOptions,
) {
  const { id, timestamp, signature } = options.headers;
  if (!id || !timestamp || !signature) {
    return yield* fail("The id, timestamp and signature headers are required");
  }
  const seconds = Number(timestamp);
  if (!Number.isSafeInteger(seconds) || String(seconds) !== timestamp) {
    return yield* fail("The timestamp header is not a whole number of seconds");
  }
  const tolerance = options.toleranceSeconds ?? DEFAULT_TOLERANCE_SECONDS;
  if (!Number.isFinite(tolerance) || tolerance < 0) {
    return yield* fail("The tolerance must be a non-negative number of seconds");
  }
  if (tolerance > 0) {
    const now = Math.floor((yield* Clock.currentTimeMillis) / 1000);
    if (Math.abs(now - seconds) > tolerance) {
      return yield* fail(`The delivery is more than ${tolerance} seconds off the current time`);
    }
  }
  if (options.keys.length === 0) return yield* fail("The secret has no signing key");

  const candidates = signature
    .split(" ")
    .filter((entry) => entry.startsWith("v1,"))
    .flatMap((entry) => base64Bytes(entry.slice("v1,".length)) ?? []);
  if (candidates.length === 0) return yield* fail("The signature header has no v1 signature");

  const prefix = encoder.encode(`${id}.${timestamp}.`);
  const body = payloadBytes(options.payload);
  const signed = new Uint8Array(prefix.byteLength + body.byteLength);
  signed.set(prefix, 0);
  signed.set(body, prefix.byteLength);

  const crypto = yield* Crypto;
  let matched = false;
  for (const key of options.keys) {
    const expected = yield* crypto.importHmacKey(key).pipe(
      Effect.flatMap((hmacKey) => crypto.hmacSha256(hmacKey, signed)),
      Effect.mapError(
        (cause) => new StandardWebhookError({ message: "Unable to compute the signature", cause }),
      ),
    );
    for (const candidate of candidates) matched = sameBytes(expected, candidate) || matched;
  }
  if (!matched) return yield* fail("No v1 signature matches the secret");
});
