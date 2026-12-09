/**
 * GitHub webhook verification -- hand-written.
 *
 * GitHub signs each delivery with an HMAC-SHA256 of the raw body, keyed by
 * the webhook's secret, and sends it hex-encoded in `X-Hub-Signature-256` as
 * `sha256=<hex>`.
 *
 * @see https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries
 *
 * @example
 * ```ts
 * import * as GitHub from "@distilled.cloud/github";
 *
 * yield* GitHub.Webhooks.verifySignature({
 *   payload: yield* request.text,
 *   signature: request.headers.get("x-hub-signature-256"),
 *   secret,
 * });
 * ```
 */
import { Crypto, hex, timingSafeEqual } from "@distilled.cloud/core/crypto";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { GithubWebhookSignatureError } from "./errors.ts";

export type WebhookPayload = string | Uint8Array | ArrayBuffer;
export type WebhookSecret = string | Redacted.Redacted<string>;

export interface VerifySignatureOptions {
  /** The raw request body, exactly as GitHub sent it. */
  readonly payload: WebhookPayload;
  /** The `X-Hub-Signature-256` header. */
  readonly signature: string | null | undefined;
  /** The webhook's secret. */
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
  Effect.fail(new GithubWebhookSignatureError({ message, cause }));

/**
 * Fails with `GithubWebhookSignatureError` unless `signature` is the
 * HMAC-SHA256 of `payload` under `secret`.
 */
export const verifySignature = /*@__PURE__*/ Effect.fn("GitHub.Webhooks.verifySignature")(
  function* (options: VerifySignatureOptions) {
    const secret = Redacted.isRedacted(options.secret)
      ? Redacted.value(options.secret)
      : options.secret;
    if (secret === "") return yield* fail("The webhook secret is empty");
    const signature = options.signature;
    if (!signature || !signature.startsWith("sha256=")) {
      return yield* fail("The X-Hub-Signature-256 header is missing or not sha256=<hex>");
    }
    const crypto = yield* Crypto;
    const digest = yield* crypto.importHmacKey(secret).pipe(
      Effect.flatMap((key) => crypto.hmacSha256(key, bytesOf(options.payload))),
      Effect.mapError(
        (cause) =>
          new GithubWebhookSignatureError({ message: "Unable to compute the signature", cause }),
      ),
    );
    const expected = encoder.encode(`sha256=${hex(digest)}`);
    if (!timingSafeEqual(expected, encoder.encode(signature.toLowerCase()))) {
      return yield* fail("The signature doesn't match the webhook secret");
    }
  },
);
