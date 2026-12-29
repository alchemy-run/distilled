import { createHmac } from "node:crypto";
import type { TimingSafeEqual } from "@distilled.cloud/core/timing-safe-equal";
import * as TimingSafeEqualNode from "@distilled.cloud/core/timing-safe-equal-node";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import { constructEvent, verifySignature } from "../src/sip-webhooks.ts";

const SECRET_TEXT = "0123456789abcdef".repeat(4);
const SECRET = Redacted.make(SECRET_TEXT);
const ID = "sip.incoming_call:call-1";
const PAYLOAD = JSON.stringify({
  id: ID,
  type: "sip.incoming_call",
  createdAtMs: 1789910400000,
  appId: "app-1",
  sipConfigId: "config-1",
  callId: "call-1",
  destination: "support",
});

// The scheme of developers.cloudflare.com/realtime/sfu/features/sip/webhooks:
// the key is the secret's UTF-8 text, the digest is hex.
const sign = (id: string, timestamp: string, payload: string, secret = SECRET_TEXT) =>
  `v1=${createHmac("sha256", secret).update(`${id}.${timestamp}.${payload}`).digest("hex")}`;

const now = () => String(Math.floor(Date.now() / 1000));
const delivery = (timestamp = now(), payload = PAYLOAD) => ({
  id: ID,
  timestamp,
  signature: sign(ID, timestamp, payload),
});

const run = <A, E>(effect: Effect.Effect<A, E, TimingSafeEqual>) =>
  Effect.runPromise(effect.pipe(Effect.provide(TimingSafeEqualNode.layer)));
const failure = <A, E>(effect: Effect.Effect<A, E, TimingSafeEqual>) =>
  run(Effect.flip(effect)) as Promise<E & { _tag: string; message: string }>;

describe("verifySignature", () => {
  test("accepts a delivery signed with the secret's text", async () => {
    await run(verifySignature({ payload: PAYLOAD, headers: delivery(), secret: SECRET }));
  });

  test("reads a fetch Headers, a header record, and a byte payload", async () => {
    const signed = delivery();
    const record = {
      "Webhook-Id": signed.id,
      "Webhook-Timestamp": signed.timestamp,
      "Webhook-Signature": signed.signature,
    };
    const payload = new TextEncoder().encode(PAYLOAD);
    await run(verifySignature({ payload, headers: new Headers(record), secret: SECRET }));
    await run(verifySignature({ payload, headers: record, secret: SECRET }));
  });

  test("rejects a signature made with the hex-decoded key", async () => {
    const timestamp = now();
    const signature = `v1=${createHmac("sha256", Buffer.from(SECRET_TEXT, "hex"))
      .update(`${ID}.${timestamp}.${PAYLOAD}`)
      .digest("hex")}`;
    const error = await failure(
      verifySignature({
        payload: PAYLOAD,
        headers: { id: ID, timestamp, signature },
        secret: SECRET,
      }),
    );
    expect(error._tag).toBe("CloudflareSipWebhookSignatureError");
    expect(error.message).toBe("The signature doesn't match the signing secret");
  });

  test("rejects a changed body, id, or secret", async () => {
    const signed = delivery();
    for (const options of [
      { payload: `${PAYLOAD} `, headers: signed, secret: SECRET },
      { payload: PAYLOAD, headers: { ...signed, id: "sip.incoming_call:call-2" }, secret: SECRET },
      { payload: PAYLOAD, headers: signed, secret: Redacted.make("f".repeat(64)) },
    ]) {
      expect((await failure(verifySignature(options))).message).toBe(
        "The signature doesn't match the signing secret",
      );
    }
  });

  test("rejects a stale delivery unless the tolerance is 0", async () => {
    const stale = delivery(String(Math.floor(Date.now() / 1000) - 301));
    const error = await failure(
      verifySignature({ payload: PAYLOAD, headers: stale, secret: SECRET }),
    );
    expect(error.message).toBe("The delivery is more than 300 seconds off the current time");
    await run(
      verifySignature({ payload: PAYLOAD, headers: stale, secret: SECRET, toleranceSeconds: 0 }),
    );
  });

  test("rejects missing or malformed headers and secrets", async () => {
    const signed = delivery();
    const message = async (headers: object, secret = SECRET) =>
      (await failure(verifySignature({ payload: PAYLOAD, headers: headers as never, secret })))
        .message;
    expect(await message({ ...signed, signature: undefined })).toContain("are required");
    expect(await message({})).toContain("are required");
    expect(await message({ ...signed, timestamp: "1.5" })).toContain("whole number of seconds");
    expect(await message({ ...signed, signature: signed.signature.toUpperCase() })).toContain(
      "is not v1=",
    );
    expect(await message(signed, Redacted.make("short"))).toContain("64 lowercase hexadecimal");
  });
});

describe("constructEvent", () => {
  test("returns the verified event", async () => {
    const event = await run(
      constructEvent({ payload: PAYLOAD, headers: delivery(), secret: SECRET }),
    );
    expect(event).toEqual(JSON.parse(PAYLOAD));
    expect(event.type).toBe("sip.incoming_call");
  });

  test("fails with the signature error before parsing", async () => {
    const error = await failure(
      constructEvent({
        payload: "not json",
        headers: { ...delivery(), signature: `v1=${"0".repeat(64)}` },
        secret: SECRET,
      }),
    );
    expect(error._tag).toBe("CloudflareSipWebhookSignatureError");
  });

  test("rejects a signed body that is not a call event", async () => {
    const sent = async (payload: string, id = ID) => {
      const timestamp = now();
      return failure(
        constructEvent({
          payload,
          headers: { id, timestamp, signature: sign(id, timestamp, payload) },
          secret: SECRET,
        }),
      );
    };
    const notJson = await sent("not json");
    expect(notJson._tag).toBe("CloudflareSipWebhookPayloadParseError");
    expect(notJson.message).toBe("The body is not UTF-8 JSON");
    expect((await sent("[]")).message).toBe("The body is not a JSON object");
    expect((await sent(JSON.stringify({ id: ID, type: "sip.call_ended" }))).message).toContain(
      "is missing",
    );
    expect((await sent(PAYLOAD, "sip.incoming_call:other")).message).toBe(
      "The event id is not the signed Webhook-Id",
    );
  });
});
