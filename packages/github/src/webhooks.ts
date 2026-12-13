import { Crypto, hex } from "@distilled.cloud/core/crypto";
import { reveal } from "@distilled.cloud/core/redacted";
import { TimingSafeEqual } from "@distilled.cloud/core/timing-safe-equal";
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
import {
  payloadBytes,
  type WebhookPayload,
  type WebhookSecret,
} from "@distilled.cloud/core/webhooks";
import * as Effect from "effect/Effect";
import { GithubWebhookSignatureError } from "./errors.ts";

export type { WebhookPayload, WebhookSecret } from "@distilled.cloud/core/webhooks";

export interface VerifySignatureOptions {
  /** The raw request body, exactly as GitHub sent it. */
  readonly payload: WebhookPayload;
  /** The `X-Hub-Signature-256` header. */
  readonly signature: string | null | undefined;
  /** The webhook's secret. */
  readonly secret: WebhookSecret;
}

const encoder = /*@__PURE__*/ new TextEncoder();

const fail = (message: string, cause?: unknown) =>
  Effect.fail(new GithubWebhookSignatureError({ message, cause }));

/**
 * Fails with `GithubWebhookSignatureError` unless `signature` is the
 * HMAC-SHA256 of `payload` under `secret`.
 */
export const verifySignature = /*@__PURE__*/ Effect.fn("GitHub.Webhooks.verifySignature")(
  function* (options: VerifySignatureOptions) {
    const secret = reveal(options.secret);
    if (secret === "") return yield* fail("The webhook secret is empty");
    const signature = options.signature;
    if (!signature || !signature.startsWith("sha256=")) {
      return yield* fail("The X-Hub-Signature-256 header is missing or not sha256=<hex>");
    }
    const crypto = yield* Crypto;
    const digest = yield* crypto.importHmacKey(secret).pipe(
      Effect.flatMap((key) => crypto.hmacSha256(key, payloadBytes(options.payload))),
      Effect.mapError(
        (cause) =>
          new GithubWebhookSignatureError({ message: "Unable to compute the signature", cause }),
      ),
    );
    const expected = encoder.encode(`sha256=${hex(digest)}`);
    const timingSafeEqual = yield* TimingSafeEqual;
    const same = yield* timingSafeEqual(expected, encoder.encode(signature.toLowerCase())).pipe(
      Effect.mapError(
        (cause) => new GithubWebhookSignatureError({ message: cause.message, cause }),
      ),
    );
    if (!same) {
      return yield* fail("The signature doesn't match the webhook secret");
    }
  },
);
