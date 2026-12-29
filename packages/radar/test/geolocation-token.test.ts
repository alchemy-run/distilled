import { createHmac } from "node:crypto";
import * as TimingSafeEqualNode from "@distilled.cloud/core/timing-safe-equal-node";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import { verify, type VerifyOptions } from "../src/geolocation-token.ts";

const SECRET_TEXT = "radar_jwt_secret_for_tests";
const SECRET = Redacted.make(SECRET_TEXT);
const NOW = Math.floor(Date.now() / 1000);

const b64url = (value: string | Buffer) => Buffer.from(value).toString("base64url");

/** A token signed the way Radar signs one (HS256 JWS compact). */
const sign = (
  payload: Record<string, unknown>,
  { header = { alg: "HS256", typ: "JWT" }, secret = SECRET_TEXT } = {},
) => {
  const signed = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  return `${signed}.${createHmac("sha256", secret).update(signed).digest("base64url")}`;
};

const PAYLOAD = {
  _id: "6a1b2c3d4e5f60718293a4b5",
  passed: true,
  failureReasons: [],
  warningReasons: [],
  expiresIn: 1200,
  iat: NOW,
  exp: NOW + 1200,
  product: "sportsbook",
  transactionId: "wager-42",
  user: { userId: "user-123", deviceId: "device-456", live: true },
};

const run = (options: Omit<VerifyOptions, "secret"> & { secret?: VerifyOptions["secret"] }) =>
  verify({ secret: SECRET, ...options }).pipe(Effect.provide(TimingSafeEqualNode.layer));

const failure = (options: Parameters<typeof run>[0]) =>
  Effect.runPromise(Effect.flip(run(options)));

describe("GeolocationToken.verify", () => {
  test("returns the payload of a token signed with the secret", async () => {
    const payload = await Effect.runPromise(
      run({
        token: sign(PAYLOAD),
        userId: "user-123",
        product: "sportsbook",
        transactionId: "wager-42",
        requireLive: true,
      }),
    );
    expect(payload.passed).toBe(true);
    expect(payload.user.userId).toBe("user-123");
  });

  test("refuses another secret, another algorithm and a malformed token", async () => {
    expect((await failure({ token: sign(PAYLOAD, { secret: "other" }) })).message).toMatch(
      /signature doesn't match/,
    );
    expect(
      (await failure({ token: sign(PAYLOAD, { header: { alg: "none", typ: "JWT" } }) })).message,
    ).toMatch(/not HS256/);
    expect((await failure({ token: "a.b" }))._tag).toBe("InvalidGeolocationToken");
    expect((await failure({ token: `${b64url("{")}.${b64url("{}")}.sig` })).message).toMatch(
      /header is not JSON/,
    );
  });

  test("refuses an expired token, past the clock tolerance only", async () => {
    const expired = sign({ ...PAYLOAD, iat: NOW - 1300, exp: NOW - 2 });
    await Effect.runPromise(run({ token: expired }));
    expect((await failure({ token: expired, clockToleranceSeconds: 0 })).message).toMatch(
      /expired/,
    );
  });

  test("refuses a token for another user, product, transaction or environment", async () => {
    const token = sign({ ...PAYLOAD, user: { ...PAYLOAD.user, live: false } });
    expect((await failure({ token, userId: "user-999" })).message).toMatch(/different user/);
    expect((await failure({ token, product: "casino" })).message).toMatch(/different product/);
    expect((await failure({ token, transactionId: "x" })).message).toMatch(/different transaction/);
    expect((await failure({ token, requireLive: true })).message).toMatch(/Test environment/);
  });
});
