/**
 * The pieces every SDK's webhook verifier shares: the raw request body in
 * any of the forms a server hands it over, and the endpoint's secret as a
 * `Redacted`. Each SDK keeps its own signature scheme and error class.
 */

import type * as Redacted from "effect/Redacted";

/** The raw request body, exactly as it was sent. */
export type WebhookPayload = string | Uint8Array | ArrayBuffer;

/** An endpoint's signing secret: wrap a plain one with `Redacted.make`. */
export type WebhookSecret = Redacted.Redacted<string>;

const encoder = /*@__PURE__*/ new TextEncoder();

/** The body's bytes, UTF-8 for text. */
export const payloadBytes = (payload: WebhookPayload): Uint8Array =>
  typeof payload === "string"
    ? encoder.encode(payload)
    : payload instanceof ArrayBuffer
      ? new Uint8Array(payload)
      : payload;
