import * as Effect from "effect/Effect";
import { describe, expect, test } from "vitest";
import { secretKey, verify } from "../src/standard-webhooks.ts";
import * as TimingSafeEqualNode from "../src/timing-safe-equal-node.ts";
import type { TimingSafeEqual } from "../src/timing-safe-equal.ts";

const run = <A, E>(effect: Effect.Effect<A, E, TimingSafeEqual>) =>
  Effect.runPromise(effect.pipe(Effect.provide(TimingSafeEqualNode.layer)));

// The reference delivery from the Standard Webhooks spec.
const SECRET = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw";
const PAYLOAD = '{"test": 2432232314}';
const headers = {
  id: "msg_p5jXN8AQM9LWM0D4loKWxJek",
  timestamp: "1614265330",
  signature: "v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=",
};
const key = secretKey(SECRET)!;

const message = (effect: Effect.Effect<void, { message: string }, TimingSafeEqual>) =>
  run(Effect.flip(effect)).then((error) => error.message);

describe("verify", () => {
  test("accepts the reference delivery, as text or bytes", async () => {
    await run(verify({ payload: PAYLOAD, headers, keys: [key], toleranceSeconds: 0 }));
    await run(
      verify({
        payload: new TextEncoder().encode(PAYLOAD),
        headers,
        keys: [key],
        toleranceSeconds: 0,
      }),
    );
  });

  test("accepts a match on any key, among several signatures", async () => {
    await run(
      verify({
        payload: PAYLOAD,
        headers: { ...headers, signature: `v1,AAAA ${headers.signature}` },
        keys: [new Uint8Array([1, 2, 3]), key],
        toleranceSeconds: 0,
      }),
    );
  });

  test("refuses another key, another body, or a prefix of the signature", async () => {
    expect(
      await message(
        verify({ payload: PAYLOAD, headers, keys: [new Uint8Array([1])], toleranceSeconds: 0 }),
      ),
    ).toBe("No v1 signature matches the secret");
    expect(
      await message(verify({ payload: "{}", headers, keys: [key], toleranceSeconds: 0 })),
    ).toBe("No v1 signature matches the secret");
    expect(
      await message(
        verify({
          payload: PAYLOAD,
          headers: { ...headers, signature: "v1,g0hM9SsE" },
          keys: [key],
          toleranceSeconds: 0,
        }),
      ),
    ).toBe("No v1 signature matches the secret");
  });

  test("refuses an empty key, also beside a valid one", async () => {
    const empty = new Uint8Array(0);
    for (const keys of [[empty], [key, empty]]) {
      expect(await message(verify({ payload: PAYLOAD, headers, keys, toleranceSeconds: 0 }))).toBe(
        "The secret has an empty signing key",
      );
    }
  });

  test("refuses a stale delivery and missing headers", async () => {
    expect(await message(verify({ payload: PAYLOAD, headers, keys: [key] }))).toBe(
      "The delivery is more than 300 seconds off the current time",
    );
    expect(
      await message(verify({ payload: PAYLOAD, headers: { ...headers, id: null }, keys: [key] })),
    ).toBe("The id, timestamp and signature headers are required");
  });
});

describe("secretKey", () => {
  test("reads the base64 after an optional whsec_ prefix", () => {
    expect(secretKey(SECRET.slice("whsec_".length))).toEqual(key);
    expect(secretKey("whsec_not base64!")).toBeUndefined();
    expect(secretKey("whsec_")).toBeUndefined();
  });
});
