/**
 * Agent37 webhook verification -- hand-written.
 *
 * Agent37 signs deliveries with Standard Webhooks: the `webhook-id`,
 * `webhook-timestamp` and `webhook-signature` headers, an HMAC-SHA256 over
 * `${id}.${timestamp}.${body}` keyed by the base64 part of the webhook's
 * `whsec_...` signing secret, and a space-separated `v1,<base64>` signature
 * list (https://www.agent37.com/docs/agents-api/webhooks). The HMAC runs on
 * core's `Crypto` service (`node:crypto` where the runtime has it, WebCrypto
 * elsewhere), so it runs on Node, Bun and workerd alike.
 *
 * @example
 * ```ts
 * import * as Agent37 from "@distilled.cloud/agent37";
 *
 * const event = yield* Agent37.Webhooks.constructEvent({
 *   payload: yield* request.text,
 *   headers: request.headers,
 *   secret: signingSecret,
 * });
 * if (event.type === "instance.status.updated") event.data.status;
 * ```
 */

import { fromBase64 } from "@distilled.cloud/core/base64";
import * as CoreCrypto from "@distilled.cloud/core/crypto";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { Agent37WebhookPayloadParseError, Agent37WebhookSignatureError } from "./errors.ts";
import type { WebhookEvent } from "./services/sandbox.ts";

export type { WebhookEvent, WebhookEventData } from "./services/sandbox.ts";

/** Standard Webhooks' default, which the Agent37 docs cite: deliveries further than this from now are refused. */
export const DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300;

export type WebhookPayload = string | Uint8Array | ArrayBuffer;
/** The webhook's signing secret: wrap a plain one with `Redacted.make`. */
export type WebhookSecret = Redacted.Redacted<string>;

/** The three signature headers, already read off the request. */
export interface WebhookHeaders {
  readonly id: string | null | undefined;
  readonly timestamp: string | null | undefined;
  readonly signature: string | null | undefined;
}

/** A fetch `Headers`, a plain header record (read case-insensitively), or the three headers. */
export type WebhookHeaderSource =
  | WebhookHeaders
  | Headers
  | Readonly<Record<string, string | ReadonlyArray<string> | undefined>>;

export interface VerifySignatureOptions {
  /** Raw request body exactly as Agent37 sent it. Do not pass parsed or reserialized JSON. */
  readonly payload: WebhookPayload;
  readonly headers: WebhookHeaderSource;
  /** The webhook's signing secret (`whsec_...`), as createWebhook returns it. */
  readonly secret: WebhookSecret;
  /**
   * Maximum allowed distance from now, in seconds, of `webhook-timestamp`.
   * Pass `0` to skip the check for tests or offline reprocessing.
   */
  readonly toleranceSeconds?: number | undefined;
}

export interface ConstructEventOptions extends VerifySignatureOptions {}

const textEncoder = /*@__PURE__*/ new TextEncoder();
const textDecoder = /*@__PURE__*/ new TextDecoder("utf-8", { fatal: true });

const signatureError = (message: string, cause?: unknown) =>
  new Agent37WebhookSignatureError({ message, cause });

const payloadToBytes = (payload: WebhookPayload): Uint8Array =>
  typeof payload === "string"
    ? textEncoder.encode(payload)
    : payload instanceof ArrayBuffer
      ? new Uint8Array(payload)
      : payload;

const payloadToString = (payload: WebhookPayload): string =>
  typeof payload === "string" ? payload : textDecoder.decode(payloadToBytes(payload));

const isWebhookHeaders = (source: WebhookHeaderSource): source is WebhookHeaders =>
  "id" in source && "timestamp" in source && "signature" in source;

const readHeaders = (source: WebhookHeaderSource): WebhookHeaders => {
  if (isWebhookHeaders(source)) return source;
  const get = (name: string): string | undefined => {
    if (source instanceof Headers) return source.get(name) ?? undefined;
    const key = Object.keys(source).find((k) => k.toLowerCase() === name);
    const value = key === undefined ? undefined : source[key];
    return typeof value === "string" ? value : value?.join(" ");
  };
  return {
    id: get("webhook-id"),
    timestamp: get("webhook-timestamp"),
    signature: get("webhook-signature"),
  };
};

const secretKeyBytes = (secret: WebhookSecret): Uint8Array<ArrayBuffer> | undefined => {
  const value = Redacted.value(secret);
  const key = fromBase64(value.startsWith("whsec_") ? value.slice("whsec_".length) : value);
  return key === undefined || key.byteLength === 0 ? undefined : key;
};

const hmacSha256 = (
  key: Uint8Array,
  content: Uint8Array,
): Effect.Effect<Uint8Array, Agent37WebhookSignatureError> =>
  Effect.flatMap(CoreCrypto.Crypto, (c) =>
    c.importHmacKey(key).pipe(
      Effect.flatMap((hmacKey) => c.hmacSha256(hmacKey, content)),
      Effect.mapError((cause) =>
        signatureError("Unable to compute the Agent37 webhook signature", cause),
      ),
    ),
  );

const signedContent = (
  id: string,
  timestamp: string,
  payload: WebhookPayload,
): Uint8Array<ArrayBuffer> => {
  const prefix = textEncoder.encode(`${id}.${timestamp}.`);
  const body = payloadToBytes(payload);
  const content = new Uint8Array(prefix.byteLength + body.byteLength);
  content.set(prefix, 0);
  content.set(body, prefix.byteLength);
  return content;
};

const constantTimeEqual = (expected: Uint8Array, candidate: Uint8Array): boolean => {
  // JavaScript cannot guarantee CPU-level constant time, but length mismatches
  // are folded into the accumulator so a matching prefix can never succeed.
  let difference = expected.byteLength ^ candidate.byteLength;
  const byteLength = Math.max(expected.byteLength, candidate.byteLength);
  for (let index = 0; index < byteLength; index += 1) {
    difference |= (expected[index] ?? 0) ^ (candidate[index] ?? 0);
  }
  return difference === 0;
};

/** `v1,<base64>` entries of the space-separated signature header. */
const v1Signatures = (header: string): ReadonlyArray<Uint8Array> =>
  header
    .split(" ")
    .map((entry) => entry.trim())
    .filter((entry) => entry.startsWith("v1,"))
    .map((entry) => fromBase64(entry.slice("v1,".length)) ?? new Uint8Array(0));

/** Fails with {@link Agent37WebhookSignatureError} unless the delivery is signed with `secret`. */
export const verifySignature = ({
  payload,
  headers,
  secret,
  toleranceSeconds = DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
}: VerifySignatureOptions): Effect.Effect<void, Agent37WebhookSignatureError> =>
  Effect.gen(function* () {
    const { id, timestamp, signature } = readHeaders(headers);
    if (!id || !timestamp || !signature) {
      return yield* signatureError(
        "webhook-id, webhook-timestamp and webhook-signature headers are required",
      );
    }

    const timestampSeconds = Number(timestamp);
    if (!Number.isSafeInteger(timestampSeconds) || String(timestampSeconds) !== timestamp) {
      return yield* signatureError("webhook-timestamp header is invalid");
    }
    if (!Number.isFinite(toleranceSeconds) || toleranceSeconds < 0) {
      return yield* signatureError("Agent37 webhook tolerance must be a non-negative number");
    }
    if (
      toleranceSeconds > 0 &&
      Math.abs(Math.floor(Date.now() / 1000) - timestampSeconds) > toleranceSeconds
    ) {
      return yield* signatureError(
        `Agent37 webhook timestamp is outside the tolerance window of ${toleranceSeconds} seconds`,
      );
    }

    const key = secretKeyBytes(secret);
    if (key === undefined) {
      return yield* signatureError("Agent37 webhook secret is not a whsec_ base64 secret");
    }
    const candidates = v1Signatures(signature);
    if (candidates.length === 0) {
      return yield* signatureError("webhook-signature header has no v1 signature");
    }

    const expected = yield* hmacSha256(key, signedContent(id, timestamp, payload));
    let matched = false;
    for (const candidate of candidates) matched = constantTimeEqual(expected, candidate) || matched;
    if (!matched) {
      return yield* signatureError(
        "No v1 signature matches the expected Agent37 webhook signature",
      );
    }
  });

/**
 * The envelope check: a JSON object with a string `type`. The payload is
 * typed from the spec, not decoded, so this is the only runtime check.
 */
const isWebhookEvent = (value: unknown): value is WebhookEvent =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  "type" in value &&
  typeof value.type === "string";

const payloadParseError = (message: string, cause?: unknown) =>
  new Agent37WebhookPayloadParseError({ message, cause });

/**
 * Verifies the signature, then parses the body as a {@link WebhookEvent}.
 * The payload is typed from the spec, not decoded: an event type newer than
 * this SDK still arrives, with its own `type`.
 */
export const constructEvent = (
  options: ConstructEventOptions,
): Effect.Effect<WebhookEvent, Agent37WebhookSignatureError | Agent37WebhookPayloadParseError> =>
  Effect.gen(function* () {
    yield* verifySignature(options);
    const parsed: unknown = yield* Effect.try({
      try: () => JSON.parse(payloadToString(options.payload)),
      catch: (cause) =>
        payloadParseError("Unable to parse the Agent37 webhook payload as JSON", cause),
    });
    if (!isWebhookEvent(parsed)) {
      return yield* payloadParseError(
        "Agent37 webhook payload must be a JSON object with a string `type`",
      );
    }
    return parsed;
  });
