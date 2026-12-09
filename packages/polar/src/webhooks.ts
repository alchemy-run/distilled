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
import * as StandardWebhooks from "@distilled.cloud/core/standard-webhooks";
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
}

const encoder = /*@__PURE__*/ new TextEncoder();
const decoder = /*@__PURE__*/ new TextDecoder("utf-8", { fatal: true });

/** The keys a secret may sign with: the Standard Webhooks key, then the legacy one. */
const keysOf = (secret: string): Uint8Array[] => {
  const standard = secret.startsWith("whsec_") ? StandardWebhooks.secretKey(secret) : undefined;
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
  const secret =
    typeof options.secret === "string" ? options.secret : Redacted.value(options.secret);
  yield* StandardWebhooks.verify({
    payload: options.payload,
    headers: {
      id: options.headers["webhook-id"],
      timestamp: options.headers["webhook-timestamp"],
      signature: options.headers["webhook-signature"],
    },
    keys: keysOf(secret),
    toleranceSeconds: options.toleranceSeconds ?? DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
  }).pipe(Effect.mapError((error) => new PolarWebhookSignatureError({ message: error.message })));

  const body = StandardWebhooks.payloadBytes(options.payload);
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
