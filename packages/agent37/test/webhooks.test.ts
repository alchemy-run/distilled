import { createHmac } from "node:crypto";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import { constructEvent, verifySignature, type WebhookEvent } from "../src/webhooks.ts";

const SECRET_TEXT = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw6Yv1mF4bYzk=";
const SECRET = Redacted.make(SECRET_TEXT);
const ID = "6f1c0d0e-2a4b-4c1e-9d3a-8b7e5f0a1c2d";
const TIMESTAMP = "1794940800";
const PAYLOAD = JSON.stringify({
  type: "instance.status.updated",
  timestamp: "2026-11-17T18:40:00.123Z",
  data: {
    id: "ab12cd34ef",
    status: "running",
    previous_status: "starting",
    status_reason: null,
    name: "ci-runner-7",
    metadata: { user: "u_42" },
  },
});

const sign = (id: string, timestamp: string, payload: string) =>
  `v1,${createHmac("sha256", Buffer.from(SECRET_TEXT.slice("whsec_".length), "base64"))
    .update(`${id}.${timestamp}.${payload}`)
    .digest("base64")}`;

const SIGNATURE = sign(ID, TIMESTAMP, PAYLOAD);
const headers = { id: ID, timestamp: TIMESTAMP, signature: SIGNATURE };

const failure = <A, E>(effect: Effect.Effect<A, E>) =>
  Effect.runPromise(Effect.flip(effect)) as Promise<E & { _tag: string; message: string }>;

describe("verifySignature", () => {
  test("accepts a signed delivery from Headers, a record, or the three headers", async () => {
    const options = { payload: PAYLOAD, secret: SECRET, toleranceSeconds: 0 };
    await Effect.runPromise(verifySignature({ ...options, headers }));
    await Effect.runPromise(
      verifySignature({
        ...options,
        headers: new Headers({
          "Webhook-Id": ID,
          "Webhook-Timestamp": TIMESTAMP,
          "Webhook-Signature": SIGNATURE,
        }),
      }),
    );
    await Effect.runPromise(
      verifySignature({
        ...options,
        headers: {
          "webhook-id": ID,
          "webhook-timestamp": TIMESTAMP,
          "webhook-signature": `v1,bm90IGl0 ${SIGNATURE}`,
        },
      }),
    );
  });

  test("accepts a byte payload", async () => {
    await Effect.runPromise(
      verifySignature({
        payload: new TextEncoder().encode(PAYLOAD),
        headers,
        secret: SECRET,
        toleranceSeconds: 0,
      }),
    );
  });

  test("rejects a tampered payload and another webhook's secret", async () => {
    const tampered = await failure(
      verifySignature({ payload: `${PAYLOAD} `, headers, secret: SECRET, toleranceSeconds: 0 }),
    );
    expect(tampered._tag).toBe("Agent37WebhookSignatureError");
    expect(tampered.message).toContain("No v1 signature matches");
    const other = await failure(
      verifySignature({
        payload: PAYLOAD,
        headers,
        secret: Redacted.make("whsec_" + Buffer.from("another-webhook-secret").toString("base64")),
        toleranceSeconds: 0,
      }),
    );
    expect(other._tag).toBe("Agent37WebhookSignatureError");
  });

  test("rejects missing headers and a delivery outside the tolerance window", async () => {
    const missing = await failure(
      verifySignature({ payload: PAYLOAD, headers: new Headers(), secret: SECRET }),
    );
    expect(missing.message).toContain("headers are required");
    const old = await failure(verifySignature({ payload: PAYLOAD, headers, secret: SECRET }));
    expect(old.message).toContain("tolerance window");
  });

  test("accepts a fresh delivery under the default tolerance", async () => {
    const now = String(Math.floor(Date.now() / 1000));
    await Effect.runPromise(
      verifySignature({
        payload: PAYLOAD,
        headers: { id: ID, timestamp: now, signature: sign(ID, now, PAYLOAD) },
        secret: SECRET,
      }),
    );
  });
});

describe("constructEvent", () => {
  test("returns the typed payload", async () => {
    const event: WebhookEvent = await Effect.runPromise(
      constructEvent({ payload: PAYLOAD, headers, secret: SECRET, toleranceSeconds: 0 }),
    );
    expect(event.type).toBe("instance.status.updated");
    expect(event.data.previous_status).toBe("starting");
  });

  test("fails with a parse error on a signed body that is not an event", async () => {
    const payload = '{"test": 1}';
    const error = await failure(
      constructEvent({
        payload,
        headers: { id: ID, timestamp: TIMESTAMP, signature: sign(ID, TIMESTAMP, payload) },
        secret: SECRET,
        toleranceSeconds: 0,
      }),
    );
    expect(error._tag).toBe("Agent37WebhookPayloadParseError");
  });
});
