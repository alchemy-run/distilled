/**
 * Verify Polar webhook deliveries -- hand-written.
 *
 * Polar signs each delivery the Standard Webhooks way: HMAC-SHA256 over
 * `{webhook-id}.{webhook-timestamp}.{raw body}`, base64-encoded in
 * `webhook-signature` as `v1,<signature>` (space-separated when there are
 * several). The key depends on when the endpoint's secret was made: a
 * Standard Webhooks secret is `whsec_<base64 key>`, while a legacy secret
 * signs with the UTF-8 bytes of the whole `whsec_...` string. Like Polar's own
 * SDKs, `verifyEvent` accepts a signature made with either key.
 *
 * @see https://polar.sh/docs/integrate/webhooks/delivery
 */
import { fromBase64, toBase64 } from "@distilled.cloud/core/base64";
import { Crypto } from "@distilled.cloud/core/crypto";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { PolarWebhookPayloadParseError, PolarWebhookSignatureError } from "./errors.ts";

/** Polar's SDKs reject deliveries more than five minutes off the clock. */
export const DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300;

export type WebhookPayload = string | Uint8Array | ArrayBuffer;
export type WebhookSecret = string | Redacted.Redacted<string>;

/** The three signature headers, by lowercase name. */
export interface WebhookHeaders {
  readonly "webhook-id": string | null | undefined;
  readonly "webhook-timestamp": string | null | undefined;
  readonly "webhook-signature": string | null | undefined;
}

/** A delivered event: its `type`, when it happened, and the object it is about. */
export interface PolarWebhookEvent {
  readonly type: string;
  readonly timestamp: string;
  readonly data: unknown;
  readonly event_id?: string;
  readonly api_version?: string;
  readonly [key: string]: unknown;
}

export interface VerifyEventOptions {
  /** The raw request body, exactly as Polar sent it. */
  readonly payload: WebhookPayload;
  readonly headers: WebhookHeaders;
  /** The endpoint's `whsec_...` secret. */
  readonly secret: WebhookSecret;
  /**
   * Maximum age of a delivery, in seconds. `0` skips the check (replaying
   * stored deliveries).
   */
  readonly toleranceSeconds?: number | undefined;
  /** The current time in milliseconds, for tests. */
  readonly now?: number | undefined;
}

const encoder = /*@__PURE__*/ new TextEncoder();
const decoder = /*@__PURE__*/ new TextDecoder("utf-8", { fatal: true });

const bytesOf = (payload: WebhookPayload): Uint8Array =>
  typeof payload === "string"
    ? encoder.encode(payload)
    : payload instanceof ArrayBuffer
      ? new Uint8Array(payload)
      : payload;

const sameText = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
};

const fail = (message: string) => Effect.fail(new PolarWebhookSignatureError({ message }));

/** The keys a secret may sign with: the Standard Webhooks key, then the legacy one. */
const keysOf = (secret: string): Uint8Array[] => {
  const standard = secret.startsWith("whsec_") ? fromBase64(secret.slice(6)) : undefined;
  return standard === undefined ? [encoder.encode(secret)] : [standard, encoder.encode(secret)];
};

/**
 * Check a delivery's signature and age, then parse its body. Fails with
 * `PolarWebhookSignatureError` when no `v1` signature matches either key or
 * the delivery is outside the tolerance, and with
 * `PolarWebhookPayloadParseError` when the body isn't a JSON event.
 */
export const verifyEvent = Effect.fn("Polar.Webhooks.verifyEvent")(function* (
  options: VerifyEventOptions,
) {
  const id = options.headers["webhook-id"];
  const timestamp = options.headers["webhook-timestamp"];
  const header = options.headers["webhook-signature"];
  if (!id || !timestamp || !header) {
    return yield* fail("Missing webhook-id, webhook-timestamp or webhook-signature header");
  }
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds)) return yield* fail("webhook-timestamp is not a number");
  const tolerance = options.toleranceSeconds ?? DEFAULT_WEBHOOK_TOLERANCE_SECONDS;
  if (tolerance > 0) {
    const now = Math.floor((options.now ?? Date.now()) / 1000);
    if (Math.abs(now - seconds) > tolerance) {
      return yield* fail(`Delivery is more than ${tolerance}s off the current time`);
    }
  }

  const body = bytesOf(options.payload);
  const signed = new Uint8Array(encoder.encode(`${id}.${timestamp}.`).length + body.length);
  const prefix = encoder.encode(`${id}.${timestamp}.`);
  signed.set(prefix, 0);
  signed.set(body, prefix.length);

  const candidates = header
    .split(" ")
    .flatMap((entry) => (entry.startsWith("v1,") ? [entry.slice(3)] : []));
  if (candidates.length === 0) return yield* fail("No v1 signature in webhook-signature");

  const secret =
    typeof options.secret === "string" ? options.secret : Redacted.value(options.secret);
  const crypto = yield* Crypto;
  let matched = false;
  for (const key of keysOf(secret)) {
    const hmacKey = yield* crypto.importHmacKey(key);
    const expected = toBase64(yield* crypto.hmacSha256(hmacKey, signed));
    if (candidates.some((candidate) => sameText(candidate, expected))) matched = true;
  }
  if (!matched) return yield* fail("No signature matches the endpoint secret");

  const text = yield* Effect.try({
    try: () => decoder.decode(body),
    catch: () => new PolarWebhookPayloadParseError({ message: "Body is not UTF-8" }),
  });
  const event = yield* Effect.try({
    try: () => JSON.parse(text) as unknown,
    catch: () => new PolarWebhookPayloadParseError({ message: "Body is not JSON" }),
  });
  if (
    event === null ||
    typeof event !== "object" ||
    typeof (event as { type?: unknown }).type !== "string"
  ) {
    return yield* new PolarWebhookPayloadParseError({ message: "Body has no event type" });
  }
  return event as PolarWebhookEvent;
});
