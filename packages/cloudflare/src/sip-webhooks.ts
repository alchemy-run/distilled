/**
 * Realtime SFU SIP webhook verification -- hand-written.
 *
 * Cloudflare signs each SIP call event with an HMAC-SHA256 over
 * `<Webhook-Id>.<Webhook-Timestamp>.<raw body>`, keyed by the UTF-8 text of
 * the configuration's 64-character signing secret, and sends it hex-encoded
 * in `Webhook-Signature` as `v1=<hex>`. `Webhook-Timestamp` is the delivery
 * attempt's Unix time in seconds.
 *
 * @see https://developers.cloudflare.com/realtime/sfu/features/sip/webhooks/
 *
 * @example
 * ```ts
 * import * as SipWebhooks from "@distilled.cloud/cloudflare/SipWebhooks";
 *
 * const event = yield* SipWebhooks.constructEvent({
 *   payload: new Uint8Array(await request.arrayBuffer()),
 *   headers: request.headers,
 *   secret,
 * });
 * if (event.type === "sip.incoming_call") {
 *   // accept or reject event.callId
 * }
 * ```
 */

import { Crypto, hex } from "@distilled.cloud/core/crypto";
import { TimingSafeEqual } from "@distilled.cloud/core/timing-safe-equal";
import {
  payloadBytes,
  type WebhookPayload,
  type WebhookSecret,
} from "@distilled.cloud/core/webhooks";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import {
  CloudflareSipWebhookPayloadParseError,
  CloudflareSipWebhookSignatureError,
} from "./errors.ts";

export type { WebhookPayload, WebhookSecret } from "@distilled.cloud/core/webhooks";
export {
  CloudflareSipWebhookPayloadParseError,
  CloudflareSipWebhookSignatureError,
} from "./errors.ts";

/** Cloudflare's example verifier rejects deliveries more than five minutes off the clock. */
export const DEFAULT_TOLERANCE_SECONDS = 300;

/** The three signed headers of a delivery. */
export interface SipWebhookHeaders {
  /** `Webhook-Id`: the event id, unchanged across retries. */
  readonly id: string | null | undefined;
  /** `Webhook-Timestamp`: Unix seconds of this delivery attempt. */
  readonly timestamp: string | null | undefined;
  /** `Webhook-Signature`: `v1=` and 64 lowercase hexadecimal characters. */
  readonly signature: string | null | undefined;
}

/** A fetch `Headers` or a plain header record, read case-insensitively. */
export type SipWebhookHeaderSource =
  | SipWebhookHeaders
  | { readonly get: (name: string) => string | null }
  | Readonly<Record<string, string | ReadonlyArray<string> | undefined>>;

export interface VerifySignatureOptions {
  /** The raw request body, exactly as Cloudflare sent it. Never parsed and reserialized JSON. */
  readonly payload: WebhookPayload;
  readonly headers: SipWebhookHeaderSource;
  /** The configuration's `webhook.signingSecret`: 64 lowercase hexadecimal characters. */
  readonly secret: WebhookSecret;
  /**
   * Maximum distance from now, in seconds, of `Webhook-Timestamp`. `0` skips
   * the check (replaying stored deliveries).
   */
  readonly toleranceSeconds?: number | undefined;
}

export interface ConstructEventOptions extends VerifySignatureOptions {}

export type SipEventType = "sip.incoming_call" | "sip.call_connected" | "sip.call_ended";

/**
 * A SIP call event. `id` deduplicates deliveries and `callId` follows one
 * call across events. Events carry no caller address or audio track: read
 * the call state for those.
 */
export interface SipEvent {
  /** Event id, the same value as `Webhook-Id`. */
  readonly id: string;
  /** An event type newer than this SDK still arrives, with a `type` outside the union. */
  readonly type: SipEventType | (string & {});
  /** When the event was created, in Unix milliseconds. */
  readonly createdAtMs: number;
  readonly appId: string;
  readonly sipConfigId: string;
  /** Cloudflare's call id, for the call control operations. */
  readonly callId: string;
  /** The `destination` parameter of the dialed address, when it has one. */
  readonly destination?: string;
  /** On `sip.call_ended`: why the call ended, for example `caller_bye`. */
  readonly reason?: string;
}

const encoder = /*@__PURE__*/ new TextEncoder();
const decoder = /*@__PURE__*/ new TextDecoder("utf-8", { fatal: true });

const signatureError = (message: string, cause?: unknown) =>
  Effect.fail(new CloudflareSipWebhookSignatureError({ message, cause }));

const isSipWebhookHeaders = (source: SipWebhookHeaderSource): source is SipWebhookHeaders =>
  "id" in source && "timestamp" in source && "signature" in source;

const readHeaders = (source: SipWebhookHeaderSource): SipWebhookHeaders => {
  if (isSipWebhookHeaders(source)) return source;
  const get = (name: string): string | undefined => {
    if (typeof source.get === "function") return source.get(name) ?? undefined;
    const record = source as Readonly<Record<string, string | ReadonlyArray<string> | undefined>>;
    const key = Object.keys(record).find((k) => k.toLowerCase() === name);
    const value = key === undefined ? undefined : record[key];
    return typeof value === "string" ? value : value?.join(" ");
  };
  return {
    id: get("webhook-id"),
    timestamp: get("webhook-timestamp"),
    signature: get("webhook-signature"),
  };
};

/**
 * Fails with {@link CloudflareSipWebhookSignatureError} unless the delivery
 * is within the tolerance and signed with `secret`. A valid signature does
 * not rule out a duplicate delivery: deduplicate by the event `id`.
 */
export const verifySignature = /*@__PURE__*/ Effect.fn("Cloudflare.SipWebhooks.verifySignature")(
  function* (options: VerifySignatureOptions) {
    const secret = Redacted.value(options.secret);
    if (!/^[0-9a-f]{64}$/.test(secret)) {
      return yield* signatureError("The signing secret is not 64 lowercase hexadecimal characters");
    }
    const { id, timestamp, signature } = readHeaders(options.headers);
    if (!id || !timestamp || !signature) {
      return yield* signatureError(
        "The Webhook-Id, Webhook-Timestamp and Webhook-Signature headers are required",
      );
    }
    const seconds = Number(timestamp);
    if (!/^\d+$/.test(timestamp) || !Number.isSafeInteger(seconds)) {
      return yield* signatureError("Webhook-Timestamp is not a whole number of seconds");
    }
    if (!/^v1=[0-9a-f]{64}$/.test(signature)) {
      return yield* signatureError("Webhook-Signature is not v1=<64 hexadecimal characters>");
    }
    const tolerance = options.toleranceSeconds ?? DEFAULT_TOLERANCE_SECONDS;
    if (!Number.isFinite(tolerance) || tolerance < 0) {
      return yield* signatureError("The tolerance must be a non-negative number of seconds");
    }
    if (tolerance > 0) {
      const now = Math.floor((yield* Clock.currentTimeMillis) / 1000);
      if (Math.abs(now - seconds) > tolerance) {
        return yield* signatureError(
          `The delivery is more than ${tolerance} seconds off the current time`,
        );
      }
    }

    const prefix = encoder.encode(`${id}.${timestamp}.`);
    const body = payloadBytes(options.payload);
    const signed = new Uint8Array(prefix.byteLength + body.byteLength);
    signed.set(prefix, 0);
    signed.set(body, prefix.byteLength);

    // The key is the secret's text, not the bytes its hex spells.
    const crypto = yield* Crypto;
    const digest = yield* crypto.importHmacKey(secret).pipe(
      Effect.flatMap((key) => crypto.hmacSha256(key, signed)),
      Effect.mapError(
        (cause) =>
          new CloudflareSipWebhookSignatureError({
            message: "Unable to compute the signature",
            cause,
          }),
      ),
    );
    const timingSafeEqual = yield* TimingSafeEqual;
    const same = yield* timingSafeEqual(
      encoder.encode(`v1=${hex(digest)}`),
      encoder.encode(signature),
    );
    if (!same) return yield* signatureError("The signature doesn't match the signing secret");
  },
);

const payloadError = (message: string, cause?: unknown) =>
  Effect.fail(new CloudflareSipWebhookPayloadParseError({ message, cause }));

const isString = (value: unknown): value is string => typeof value === "string" && value !== "";

/**
 * Verifies the signature, then parses the body as a {@link SipEvent} and
 * checks that its `id` is the signed `Webhook-Id`. Check `appId`,
 * `sipConfigId` and any `destination` against what your app expects before
 * routing the call.
 */
export const constructEvent = /*@__PURE__*/ Effect.fn("Cloudflare.SipWebhooks.constructEvent")(
  function* (options: ConstructEventOptions) {
    yield* verifySignature(options);
    const parsed = yield* Effect.try({
      try: (): unknown =>
        JSON.parse(
          typeof options.payload === "string"
            ? options.payload
            : decoder.decode(payloadBytes(options.payload)),
        ),
      catch: (cause) =>
        new CloudflareSipWebhookPayloadParseError({
          message: "The body is not UTF-8 JSON",
          cause,
        }),
    });
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return yield* payloadError("The body is not a JSON object");
    }
    const event = parsed as Partial<Record<keyof SipEvent, unknown>>;
    if (
      !isString(event.id) ||
      !isString(event.type) ||
      !isString(event.appId) ||
      !isString(event.sipConfigId) ||
      !isString(event.callId) ||
      typeof event.createdAtMs !== "number"
    ) {
      return yield* payloadError(
        "The body is missing id, type, createdAtMs, appId, sipConfigId or callId",
      );
    }
    if (event.id !== readHeaders(options.headers).id) {
      return yield* payloadError("The event id is not the signed Webhook-Id");
    }
    return parsed as SipEvent;
  },
);
