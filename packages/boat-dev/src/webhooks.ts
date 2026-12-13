/**
 * Boat webhook verification -- hand-written.
 *
 * Boat signs each delivery with an HMAC-SHA256 of
 * `<delivery>.<timestamp>.` followed by the raw body, keyed by the webhook's
 * secret, and sends it hex-encoded in `x-ascii-signature` as `v1=<hex>`. The
 * delivery id and timestamp come in `x-ascii-delivery` and
 * `x-ascii-timestamp`; a delivery more than five minutes off the clock is
 * refused, so a captured one can't be replayed.
 *
 * @example
 * ```ts
 * import * as Boat from "@distilled.cloud/boat-dev";
 *
 * yield* Boat.Webhooks.verifySignature({
 *   payload: yield* request.arrayBuffer,
 *   headers: {
 *     delivery: request.headers.get("x-ascii-delivery"),
 *     timestamp: request.headers.get("x-ascii-timestamp"),
 *     signature: request.headers.get("x-ascii-signature"),
 *   },
 *   secret,
 * });
 * ```
 */

import { Crypto, hex } from "@distilled.cloud/core/crypto";
import { reveal } from "@distilled.cloud/core/redacted";
import { TimingSafeEqual } from "@distilled.cloud/core/timing-safe-equal";
import {
  payloadBytes,
  type WebhookPayload,
  type WebhookSecret,
} from "@distilled.cloud/core/webhooks";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import { BoatWebhookSignatureError } from "./errors.ts";

/** How far from the clock a delivery's timestamp may be, in seconds. */
export const DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300;

export type { WebhookPayload, WebhookSecret } from "@distilled.cloud/core/webhooks";

/** The three signed headers, read off the request. */
export interface WebhookHeaders {
  /** `x-ascii-delivery` */
  readonly delivery: string | null | undefined;
  /** `x-ascii-timestamp` */
  readonly timestamp: string | null | undefined;
  /** `x-ascii-signature` */
  readonly signature: string | null | undefined;
}

export interface VerifySignatureOptions {
  /** The raw request body, exactly as Boat sent it. */
  readonly payload: WebhookPayload;
  readonly headers: WebhookHeaders;
  /** The webhook's secret. */
  readonly secret: WebhookSecret;
  /** Maximum age of a delivery, in seconds. `0` skips the check. */
  readonly toleranceSeconds?: number | undefined;
}

const encoder = /*@__PURE__*/ new TextEncoder();

const fail = (message: string, cause?: unknown) =>
  Effect.fail(new BoatWebhookSignatureError({ message, cause }));

/**
 * Fails with `BoatWebhookSignatureError` unless the delivery is fresh and
 * `x-ascii-signature` is the HMAC-SHA256 of `<delivery>.<timestamp>.` and
 * the body under `secret`.
 */
export const verifySignature = /*@__PURE__*/ Effect.fn("Boat.Webhooks.verifySignature")(function* (
  options: VerifySignatureOptions,
) {
  const secret = reveal(options.secret);
  if (secret === "") return yield* fail("The webhook secret is empty");
  const { delivery, timestamp } = options.headers;
  const signature = (options.headers.signature ?? "").replace(/^v1=/, "").toLowerCase();
  if (!delivery || !timestamp || !/^[a-f0-9]{64}$/.test(signature)) {
    return yield* fail(
      "The x-ascii-delivery, x-ascii-timestamp and x-ascii-signature headers are required",
    );
  }
  if (!/^\d{1,12}$/.test(timestamp)) {
    return yield* fail("The x-ascii-timestamp header is not a number of seconds");
  }
  const tolerance = options.toleranceSeconds ?? DEFAULT_WEBHOOK_TOLERANCE_SECONDS;
  if (!Number.isFinite(tolerance) || tolerance < 0) {
    return yield* fail("The tolerance must be a non-negative number of seconds");
  }
  if (tolerance > 0) {
    const now = (yield* Clock.currentTimeMillis) / 1000;
    if (Math.abs(now - Number(timestamp)) > tolerance) {
      return yield* fail(`The delivery is more than ${tolerance} seconds off the current time`);
    }
  }
  const prefix = encoder.encode(`${delivery}.${timestamp}.`);
  const body = payloadBytes(options.payload);
  const signed = new Uint8Array(prefix.byteLength + body.byteLength);
  signed.set(prefix, 0);
  signed.set(body, prefix.byteLength);
  const crypto = yield* Crypto;
  const digest = yield* crypto.importHmacKey(secret).pipe(
    Effect.flatMap((key) => crypto.hmacSha256(key, signed)),
    Effect.mapError(
      (cause) =>
        new BoatWebhookSignatureError({ message: "Unable to compute the signature", cause }),
    ),
  );
  const timingSafeEqual = yield* TimingSafeEqual;
  const same = yield* timingSafeEqual(encoder.encode(hex(digest)), encoder.encode(signature));
  if (!same) {
    return yield* fail("The signature doesn't match the webhook secret");
  }
});
