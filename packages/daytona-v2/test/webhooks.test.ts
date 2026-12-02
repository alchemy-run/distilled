import { createHmac } from "node:crypto";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import { constructEvent, verifySignature } from "../src/webhooks.ts";
import { failureOf } from "./helpers.ts";

const key = Buffer.from("a-test-signing-key-32-bytes-long!");
const secret = `whsec_${key.toString("base64")}`;

const sign = (id: string, timestamp: string, payload: string, signingKey = key) =>
  `v1,${createHmac("sha256", signingKey).update(`${id}.${timestamp}.${payload}`).digest("base64")}`;

const now = () => String(Math.floor(Date.now() / 1000));

const sandboxCreated = JSON.stringify({
  type: "v2.sandbox.created",
  timestamp: "2026-12-02T10:00:00Z",
  organization_id: "org_1",
  project_id: "proj_1",
  occurred_at: "2026-12-02T10:00:00.123456Z",
  sandbox: {
    id: "7fJkQ2mN8pL3xR5tV9wA1b-eu",
    name: "web",
    status: "pending",
    class: "linux",
    region_id: "eu",
    labels: { team: "a" },
    created_at: "2026-12-02T10:00:00Z",
  },
});

const delivery = (payload: string, timestamp = now(), signature?: string) => ({
  payload,
  headers: {
    "svix-id": "msg_1",
    "svix-timestamp": timestamp,
    "svix-signature": signature ?? `v1,bm9wZQ== ${sign("msg_1", timestamp, payload)}`,
  },
  secret: Redacted.make(secret),
});

describe("verifySignature", () => {
  test("accepts a valid Svix signature among several", async () => {
    const exit = await Effect.runPromiseExit(verifySignature(delivery(sandboxCreated)));
    expect(failureOf(exit)).toBeUndefined();
  });

  test("reads a fetch Headers and a plain string secret", async () => {
    const timestamp = now();
    const headers = new Headers({
      "Svix-Id": "msg_1",
      "Svix-Timestamp": timestamp,
      "Svix-Signature": sign("msg_1", timestamp, sandboxCreated),
    });
    const exit = await Effect.runPromiseExit(
      verifySignature({ payload: sandboxCreated, headers, secret }),
    );
    expect(failureOf(exit)).toBeUndefined();
  });

  test("refuses a wrong signature, a stale timestamp, a missing header and a malformed secret", async () => {
    const stale = String(Math.floor(Date.now() / 1000) - 600);
    const cases = [
      delivery(sandboxCreated, now(), sign("msg_1", now(), sandboxCreated, Buffer.from("other"))),
      delivery(sandboxCreated, stale, sign("msg_1", stale, sandboxCreated)),
      { ...delivery(sandboxCreated), headers: { "svix-id": "msg_1" } },
      { ...delivery(sandboxCreated), secret: "whsec_not base64!" },
      // The body changed after it was signed.
      { ...delivery(sandboxCreated), payload: `${sandboxCreated} ` },
    ];
    for (const options of cases) {
      const exit = await Effect.runPromiseExit(verifySignature(options));
      expect(failureOf(exit)?._tag).toBe("DaytonaWebhookSignatureError");
    }
  });

  test("toleranceSeconds 0 skips the timestamp check", async () => {
    const old = "1000000000";
    const exit = await Effect.runPromiseExit(
      verifySignature({ ...delivery(sandboxCreated, old), toleranceSeconds: 0 }),
    );
    expect(failureOf(exit)).toBeUndefined();
  });
});

describe("constructEvent", () => {
  test("decodes a signed delivery as its event", async () => {
    const event = await Effect.runPromise(constructEvent(delivery(sandboxCreated)));
    expect(Option.isSome(event)).toBe(true);
    const value = Option.getOrThrow(event);
    expect(value.type).toBe("v2.sandbox.created");
    expect(value.type === "v2.sandbox.created" && value.sandbox.region_id).toBe("eu");
  });

  test("an event type newer than this SDK is Option.none()", async () => {
    const payload = JSON.stringify({ type: "v2.sandbox.hibernated", sandbox: {} });
    expect(await Effect.runPromise(constructEvent(delivery(payload)))).toEqual(Option.none());
  });

  test("a signed body that is not JSON, has no type, or misses its schema fails to parse", async () => {
    for (const payload of [
      "not json",
      JSON.stringify({ kind: "x" }),
      JSON.stringify({ type: "v2.sandbox.created", sandbox: { id: 1 } }),
    ]) {
      const exit = await Effect.runPromiseExit(constructEvent(delivery(payload)));
      expect(failureOf(exit)?._tag).toBe("DaytonaWebhookPayloadParseError");
    }
  });

  test("an invalid signature fails before the payload is read", async () => {
    const exit = await Effect.runPromiseExit(
      constructEvent(delivery("not json", now(), "v1,AAAA")),
    );
    expect(failureOf(exit)?._tag).toBe("DaytonaWebhookSignatureError");
  });
});
