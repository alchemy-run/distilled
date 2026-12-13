/**
 * Resend webhook verification -- hand-written.
 *
 * Resend signs deliveries with Standard Webhooks (Svix): the `svix-id`,
 * `svix-timestamp` and `svix-signature` headers (the `webhook-*` names are
 * accepted too), an HMAC-SHA256 over `${id}.${timestamp}.${body}` keyed by
 * the base64 part of the endpoint's `whsec_...` signing secret, and a
 * space-separated `v1,<base64>` signature list. The check itself is core's
 * `StandardWebhooks.verify`, which runs on Node, Bun and workerd alike.
 *
 * @example
 * ```ts
 * import * as Resend from "@distilled.cloud/resend";
 *
 * const event = yield* Resend.Webhooks.constructEvent({
 *   payload: yield* request.text,
 *   headers: request.headers,
 *   secret: signingSecret,
 * });
 * if (event.type === "email.bounced") event.data.bounce.type;
 * ```
 */

import { reveal } from "@distilled.cloud/core/redacted";
import * as StandardWebhooks from "@distilled.cloud/core/standard-webhooks";
import type { TimingSafeEqual } from "@distilled.cloud/core/timing-safe-equal";
import { type WebhookPayload, type WebhookSecret } from "@distilled.cloud/core/webhooks";
import * as Effect from "effect/Effect";
import { ResendWebhookPayloadParseError, ResendWebhookSignatureError } from "./errors.ts";
import type { WebhookEvent } from "./services/webhook_events.ts";

export type { WebhookEvent, WebhookEvents, WebhookEventType } from "./services/webhook_events.ts";

/** Standard Webhooks' default: deliveries older or newer than this are refused. */
export const DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300;

export type { WebhookPayload, WebhookSecret } from "@distilled.cloud/core/webhooks";

/** The three signature headers, already read off the request. */
export interface WebhookHeaders {
  readonly id: string | null | undefined;
  readonly timestamp: string | null | undefined;
  readonly signature: string | null | undefined;
}

/** A fetch `Headers` or a plain header record, read case-insensitively. */
export type WebhookHeaderSource =
  | WebhookHeaders
  | { readonly get: (name: string) => string | null }
  | Readonly<Record<string, string | ReadonlyArray<string> | undefined>>;

export interface VerifySignatureOptions {
  /** Raw request body exactly as Resend sent it. Do not pass parsed or reserialized JSON. */
  readonly payload: WebhookPayload;
  readonly headers: WebhookHeaderSource;
  /** The endpoint's signing secret (`whsec_...`), as createWebhook or getWebhook return it. */
  readonly secret: WebhookSecret;
  /**
   * Maximum allowed distance from now, in seconds, of `svix-timestamp`. Pass
   * `0` to skip the check for tests or offline reprocessing.
   */
  readonly toleranceSeconds?: number | undefined;
}

export interface ConstructEventOptions extends VerifySignatureOptions {}

const textDecoder = /*@__PURE__*/ new TextDecoder("utf-8", { fatal: true });

const signatureError = (message: string, cause?: unknown) =>
  new ResendWebhookSignatureError({ message, cause });

const payloadToString = (payload: WebhookPayload): string =>
  typeof payload === "string"
    ? payload
    : textDecoder.decode(StandardWebhooks.payloadBytes(payload));

const isWebhookHeaders = (source: WebhookHeaderSource): source is WebhookHeaders =>
  "id" in source && "timestamp" in source && "signature" in source;

const readHeaders = (source: WebhookHeaderSource): WebhookHeaders => {
  if (isWebhookHeaders(source)) return source;
  const get = (name: string): string | undefined => {
    if (typeof source.get === "function") return source.get(name) ?? undefined;
    const record = source as Readonly<Record<string, string | ReadonlyArray<string> | undefined>>;
    const key = Object.keys(record).find((k) => k.toLowerCase() === name);
    const value = key === undefined ? undefined : record[key];
    return typeof value === "string" ? value : value?.join(" ");
  };
  return {
    id: get("svix-id") ?? get("webhook-id"),
    timestamp: get("svix-timestamp") ?? get("webhook-timestamp"),
    signature: get("svix-signature") ?? get("webhook-signature"),
  };
};

/** Fails with {@link ResendWebhookSignatureError} unless the delivery is signed with `secret`. */
export const verifySignature = ({
  payload,
  headers,
  secret,
  toleranceSeconds = DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
}: VerifySignatureOptions): Effect.Effect<void, ResendWebhookSignatureError, TimingSafeEqual> =>
  Effect.gen(function* () {
    const key = StandardWebhooks.secretKey(reveal(secret));
    if (key === undefined) {
      return yield* signatureError("Resend webhook secret is not a whsec_ base64 secret");
    }
    yield* StandardWebhooks.verify({
      payload,
      headers: readHeaders(headers),
      keys: [key],
      toleranceSeconds,
    }).pipe(Effect.mapError((error) => signatureError(error.message, error.cause)));
  });

/**
 * The envelope check: a JSON object with a string `type`. The payload is
 * typed from the spec, not decoded, so this is the only runtime check.
 */
const isWebhookEvent = (value: unknown): value is WebhookEvent =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  typeof (value as { readonly type?: unknown }).type === "string";

const payloadParseError = (message: string, cause?: unknown) =>
  new ResendWebhookPayloadParseError({ message, cause });

/**
 * Verifies the signature, then parses the body as a {@link WebhookEvent}.
 * The payload is typed from the spec, not decoded: an event type newer than
 * this SDK still arrives, with a `type` outside the union.
 */
export const constructEvent = (
  options: ConstructEventOptions,
): Effect.Effect<
  WebhookEvent,
  ResendWebhookSignatureError | ResendWebhookPayloadParseError,
  TimingSafeEqual
> =>
  Effect.gen(function* () {
    yield* verifySignature(options);
    const parsed: unknown = yield* Effect.try({
      try: () => JSON.parse(payloadToString(options.payload)),
      catch: (cause) =>
        payloadParseError("Unable to parse the Resend webhook payload as JSON", cause),
    });
    if (!isWebhookEvent(parsed)) {
      return yield* payloadParseError(
        "Resend webhook payload must be a JSON object with a string `type`",
      );
    }
    return parsed;
  });
