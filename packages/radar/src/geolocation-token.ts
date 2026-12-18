/**
 * Radar geolocation token verification -- hand-written.
 *
 * A verified location check (`Radar.trackVerified()` in Radar's mobile and
 * web SDKs) returns a signed geolocation token. The client sends it to your
 * backend, which validates it before a protected action
 * (https://docs.radar.com/api/geolocation-tokens.md#validate-a-token). The
 * token is a JWT in JWS compact form, `<header>.<payload>.<signature>`,
 * signed with HS256 under the project's JWT secret key (Settings > Fraud in
 * the Radar dashboard). Validation needs no call to Radar.
 *
 * {@link verify} runs the steps the docs give a JWT library (the algorithm
 * is `HS256`, the signature verifies, `exp` is in the future) and the ones
 * that bind the token to the request when you pass the expected value
 * (`user.userId`, `product`, `transactionId`, `user.live`). The decision
 * stays yours: read `passed` and `requiredVerificationLevel` from the
 * payload it returns.
 *
 * @example
 * ```ts
 * import * as Radar from "@distilled.cloud/radar";
 * import * as TimingSafeEqualNode from "@distilled.cloud/core/timing-safe-equal-node";
 *
 * const payload = yield* Radar.GeolocationToken.verify({
 *   token: request.body.geolocationToken,
 *   secret: Redacted.make(process.env.RADAR_JWT_SECRET_KEY!),
 *   userId: session.userId,
 *   requireLive: true,
 * }).pipe(Effect.provide(TimingSafeEqualNode.layer));
 * if (payload.passed !== true || payload.requiredVerificationLevel != null) {
 *   // reject the action
 * }
 * ```
 */

import { fromBase64Url } from "@distilled.cloud/core/base64";
import { Crypto } from "@distilled.cloud/core/crypto";
import { TimingSafeEqual } from "@distilled.cloud/core/timing-safe-equal";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { InvalidGeolocationToken } from "./errors.ts";

/** The clock skew allowed on `exp`, in seconds. The docs advise "a few seconds". */
export const DEFAULT_CLOCK_TOLERANCE_SECONDS = 5;

/**
 * The fields of a token payload that decide whether an action may go ahead,
 * from "Payload fields" in the docs. The payload holds more (the user's
 * device, its fraud flags, its country and state), and Radar adds fields
 * over time, so every other field is `unknown`.
 */
export interface GeolocationTokenPayload {
  readonly [field: string]: unknown;
  /** When Radar issued the token, in seconds since the Unix epoch. */
  readonly iat: number;
  /** When the token expires, in seconds since the Unix epoch. */
  readonly exp: number;
  /** Radar's ID for the location check. */
  readonly _id?: string | undefined;
  /** Whether the user passed all jurisdiction and fraud checks for the current product. */
  readonly passed?: boolean | undefined;
  /** `"ip"` or `"precise"`. */
  readonly verificationLevel?: string | undefined;
  /** Present when another check is required; reject the action while it is. */
  readonly requiredVerificationLevel?: string | null | undefined;
  readonly failureReasons?: readonly string[] | undefined;
  readonly warningReasons?: readonly string[] | undefined;
  readonly expiresIn?: number | undefined;
  readonly expiresAt?: string | undefined;
  readonly product?: string | undefined;
  readonly transactionId?: string | undefined;
  readonly user: {
    readonly [field: string]: unknown;
    readonly userId?: string | undefined;
    readonly deviceId?: string | undefined;
    /** `true` for the Live environment, `false` for Test. */
    readonly live?: boolean | undefined;
  };
}

export interface VerifyOptions {
  /** The geolocation token the client sent. */
  readonly token: string;
  /** The project's JWT secret key. */
  readonly secret: Redacted.Redacted<string>;
  /** When set, `user.userId` must equal it: the authenticated user of this request. */
  readonly userId?: string | undefined;
  /** When set, `product` must equal it. */
  readonly product?: string | undefined;
  /** When set, `transactionId` must equal it. */
  readonly transactionId?: string | undefined;
  /** When `true`, `user.live` must be `true`, so a Test token is refused. */
  readonly requireLive?: boolean | undefined;
  /** Seconds of clock skew allowed on `exp`. Defaults to {@link DEFAULT_CLOCK_TOLERANCE_SECONDS}. */
  readonly clockToleranceSeconds?: number | undefined;
}

const decoder = /*@__PURE__*/ new TextDecoder();

const fail = (message: string, cause?: unknown) =>
  Effect.fail(new InvalidGeolocationToken({ message, ...(cause === undefined ? {} : { cause }) }));

/** The JSON object a base64url segment holds; `what` names the segment in the failure. */
const segmentJson = (
  segment: string,
  what: string,
): Effect.Effect<Record<string, unknown>, InvalidGeolocationToken> => {
  const bytes = fromBase64Url(segment);
  if (bytes === undefined) return fail(`The token ${what} is not base64url`);
  return Effect.try({
    try: () => JSON.parse(decoder.decode(bytes)) as unknown,
    // The parse error quotes the segment; the message says enough.
    catch: () => new InvalidGeolocationToken({ message: `The token ${what} is not JSON` }),
  }).pipe(
    Effect.flatMap((value) =>
      value !== null && typeof value === "object" && !Array.isArray(value)
        ? Effect.succeed(value as Record<string, unknown>)
        : fail(`The token ${what} is not a JSON object`),
    ),
  );
};

/**
 * The verified payload of `token`. Fails with `InvalidGeolocationToken`
 * when the token is malformed, isn't HS256, its signature doesn't verify
 * under `secret`, it has expired, or it doesn't match an expected value.
 */
export const verify = /*@__PURE__*/ Effect.fn("Radar.GeolocationToken.verify")(function* (
  options: VerifyOptions,
) {
  const secret = Redacted.value(options.secret);
  if (secret === "") return yield* fail("The JWT secret key is empty");
  const parts = options.token.split(".");
  if (parts.length !== 3 || parts.some((part) => part === "")) {
    return yield* fail("The token is not a JWT: it needs three dot-separated segments");
  }
  const [encodedHeader, encodedPayload, encodedSignature] = parts as [string, string, string];
  const header = yield* segmentJson(encodedHeader, "header");
  if (header.alg !== "HS256") {
    return yield* fail(`The token algorithm is ${JSON.stringify(String(header.alg))}, not HS256`);
  }

  const signature = fromBase64Url(encodedSignature);
  if (signature === undefined) return yield* fail("The token signature is not base64url");
  const crypto = yield* Crypto;
  const digest = yield* crypto.importHmacKey(secret).pipe(
    Effect.flatMap((key) => crypto.hmacSha256(key, `${encodedHeader}.${encodedPayload}`)),
    Effect.mapError(
      (cause) => new InvalidGeolocationToken({ message: "Unable to compute the signature", cause }),
    ),
  );
  const timingSafeEqual = yield* TimingSafeEqual;
  if (!(yield* timingSafeEqual(digest, signature))) {
    return yield* fail("The token signature doesn't match the JWT secret key");
  }

  const payload = yield* segmentJson(encodedPayload, "payload");
  if (typeof payload.exp !== "number" || typeof payload.iat !== "number") {
    return yield* fail("The token payload has no numeric `exp` and `iat`");
  }
  const tolerance = options.clockToleranceSeconds ?? DEFAULT_CLOCK_TOLERANCE_SECONDS;
  if (!Number.isFinite(tolerance) || tolerance < 0) {
    return yield* fail("The clock tolerance must be a non-negative number of seconds");
  }
  const now = (yield* Clock.currentTimeMillis) / 1000;
  if (now >= payload.exp + tolerance) return yield* fail("The token has expired");

  const user = payload.user;
  if (user === null || typeof user !== "object" || Array.isArray(user)) {
    return yield* fail("The token payload has no `user` object");
  }
  const fields = user as Record<string, unknown>;
  if (options.userId !== undefined && fields.userId !== options.userId) {
    return yield* fail("The token is for a different user");
  }
  if (options.product !== undefined && payload.product !== options.product) {
    return yield* fail("The token is for a different product");
  }
  if (options.transactionId !== undefined && payload.transactionId !== options.transactionId) {
    return yield* fail("The token is for a different transaction");
  }
  if (options.requireLive === true && fields.live !== true) {
    return yield* fail("The token is from the Test environment");
  }
  return payload as unknown as GeolocationTokenPayload;
});
