import { toBase64 } from "@distilled.cloud/core/base64";
import { Crypto } from "@distilled.cloud/core/crypto";
import { reveal } from "@distilled.cloud/core/redacted";
import { TimingSafeEqual } from "@distilled.cloud/core/timing-safe-equal";
/**
 * E2B webhook verification -- hand-written.
 *
 * E2B signs each delivery with the SHA-256 of the webhook's signature secret
 * followed by the raw body (a plain hash, not an HMAC), and sends it in
 * `e2b-signature` as unpadded base64.
 *
 * @see https://e2b.dev/docs/sandbox/lifecycle-events-webhooks
 *
 * @example
 * ```ts
 * import * as E2B from "@distilled.cloud/e2b";
 *
 * yield* E2B.Webhooks.verifySignature({
 *   payload: yield* request.text,
 *   signature: request.headers.get("e2b-signature"),
 *   secret,
 * });
 * ```
 */
import {
  payloadBytes,
  type WebhookPayload,
  type WebhookSecret,
} from "@distilled.cloud/core/webhooks";
import * as Effect from "effect/Effect";
import { E2BWebhookSignatureError } from "./errors.ts";

export type { WebhookPayload, WebhookSecret } from "@distilled.cloud/core/webhooks";

export interface VerifySignatureOptions {
  /** The raw request body, exactly as E2B sent it. */
  readonly payload: WebhookPayload;
  /** The `e2b-signature` header. */
  readonly signature: string | null | undefined;
  /** The webhook's signature secret. */
  readonly secret: WebhookSecret;
}

const encoder = /*@__PURE__*/ new TextEncoder();

const fail = (message: string, cause?: unknown) =>
  Effect.fail(new E2BWebhookSignatureError({ message, cause }));

/**
 * Fails with `E2BWebhookSignatureError` unless `signature` is the unpadded
 * base64 SHA-256 of `secret` followed by `payload`.
 */
export const verifySignature = /*@__PURE__*/ Effect.fn("E2B.Webhooks.verifySignature")(function* (
  options: VerifySignatureOptions,
) {
  const secret = reveal(options.secret);
  if (secret === "") return yield* fail("The webhook secret is empty");
  if (!options.signature) return yield* fail("The e2b-signature header is missing");
  const prefix = encoder.encode(secret);
  const body = payloadBytes(options.payload);
  const signed = new Uint8Array(prefix.byteLength + body.byteLength);
  signed.set(prefix, 0);
  signed.set(body, prefix.byteLength);
  const digest = yield* Effect.flatMap(Crypto, (crypto) => crypto.sha256(signed)).pipe(
    Effect.mapError(
      (cause) =>
        new E2BWebhookSignatureError({ message: "Unable to compute the signature", cause }),
    ),
  );
  const expected = encoder.encode(toBase64(digest).replace(/=+$/, ""));
  const timingSafeEqual = yield* TimingSafeEqual;
  const same = yield* timingSafeEqual(expected, encoder.encode(options.signature)).pipe(
    Effect.mapError((cause) => new E2BWebhookSignatureError({ message: cause.message, cause })),
  );
  if (!same) {
    return yield* fail("The signature doesn't match the webhook secret");
  }
});
