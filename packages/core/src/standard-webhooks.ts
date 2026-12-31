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
import { TimingSafeEqual } from "./timing-safe-equal.ts";
import { payloadBytes, type WebhookPayload } from "./webhooks.ts";

/** Standard Webhooks rejects deliveries more than five minutes off the clock. */
export const DEFAULT_TOLERANCE_SECONDS = 300;

export type { WebhookPayload } from "./webhooks.ts";
export { payloadBytes } from "./webhooks.ts";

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
  if (options.keys.some((key) => key.byteLength === 0)) {
    return yield* fail("The secret has an empty signing key");
  }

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
  const timingSafeEqual = yield* TimingSafeEqual;
  // Every key against every candidate: no early exit on a match.
  const matches = yield* Effect.forEach(options.keys, (key) =>
    crypto.importHmacKey(key).pipe(
      Effect.flatMap((hmacKey) => crypto.hmacSha256(hmacKey, signed)),
      Effect.mapError(
        (cause) => new StandardWebhookError({ message: "Unable to compute the signature", cause }),
      ),
      Effect.flatMap((expected) =>
        Effect.forEach(candidates, (candidate) => timingSafeEqual(expected, candidate)),
      ),
    ),
  );
  if (!matches.flat().includes(true)) return yield* fail("No v1 signature matches the secret");
});
