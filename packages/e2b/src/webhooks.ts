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
import { toBase64 } from "@distilled.cloud/core/base64";
import { Crypto, timingSafeEqual } from "@distilled.cloud/core/crypto";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { E2BWebhookSignatureError } from "./errors.ts";

export type WebhookPayload = string | Uint8Array | ArrayBuffer;
export type WebhookSecret = string | Redacted.Redacted<string>;

export interface VerifySignatureOptions {
  /** The raw request body, exactly as E2B sent it. */
  readonly payload: WebhookPayload;
  /** The `e2b-signature` header. */
  readonly signature: string | null | undefined;
  /** The webhook's signature secret. */
  readonly secret: WebhookSecret;
}

const encoder = /*@__PURE__*/ new TextEncoder();

const bytesOf = (payload: WebhookPayload): Uint8Array =>
  typeof payload === "string"
    ? encoder.encode(payload)
    : payload instanceof ArrayBuffer
      ? new Uint8Array(payload)
      : payload;

const fail = (message: string, cause?: unknown) =>
  Effect.fail(new E2BWebhookSignatureError({ message, cause }));

/**
 * Fails with `E2BWebhookSignatureError` unless `signature` is the unpadded
 * base64 SHA-256 of `secret` followed by `payload`.
 */
export const verifySignature = /*@__PURE__*/ Effect.fn("E2B.Webhooks.verifySignature")(function* (
  options: VerifySignatureOptions,
) {
  const secret = Redacted.isRedacted(options.secret)
    ? Redacted.value(options.secret)
    : options.secret;
  if (secret === "") return yield* fail("The webhook secret is empty");
  if (!options.signature) return yield* fail("The e2b-signature header is missing");
  const prefix = encoder.encode(secret);
  const body = bytesOf(options.payload);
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
  if (!timingSafeEqual(expected, encoder.encode(options.signature))) {
    return yield* fail("The signature doesn't match the webhook secret");
  }
});
