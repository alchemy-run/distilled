/**
 * Constant-time comparison of two byte strings, as a swappable service.
 *
 * Webhook verifiers compare the signature they compute with the one a
 * request presents. A compare that stops at the first differing byte tells
 * an attacker how many bytes they got right, so they can find a valid
 * signature one byte at a time.
 *
 * JavaScript can't promise constant-time CPU work: the JIT decides the
 * machine code. So the default {@link TimingSafeEqual} is the runtime's
 * native compare (BoringSSL / OpenSSL `CRYPTO_memcmp`): `node:crypto`'s
 * `timingSafeEqual` on Node, Bun, Deno and workerd, else workerd's
 * `crypto.subtle.timingSafeEqual`. In a runtime with neither (a browser) it
 * fails with {@link TimingSafeEqualUnavailable}, unless you provide a
 * compare, for example the JavaScript loop {@link unsafePortable}:
 *
 * ```ts
 * import { TimingSafeEqual } from "@distilled.cloud/core";
 *
 * const timingSafeEqual = yield* TimingSafeEqual.TimingSafeEqual;
 * const same = yield* timingSafeEqual(expected, presented);
 *
 * program.pipe(Effect.provide(TimingSafeEqual.unsafePortable));
 * ```
 */

import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

/** The runtime has no native constant-time compare, and no layer provided one. */
export class TimingSafeEqualUnavailable
  extends /*@__PURE__*/ Data.TaggedError("TimingSafeEqualUnavailable")<{
    readonly message: string;
  }> {}

/** `true` when `a` and `b` hold the same bytes; `false` for different lengths. */
export type TimingSafeEqualFn = (
  a: Uint8Array,
  b: Uint8Array,
) => Effect.Effect<boolean, TimingSafeEqualUnavailable>;

type NativeEqual = (a: Uint8Array, b: Uint8Array) => boolean;

/**
 * Wraps a native compare. Both natives throw for inputs of different
 * lengths; the length of a signature is public, so it is checked first.
 */
const fromNative =
  (nativeEqual: NativeEqual): TimingSafeEqualFn =>
  (a, b) =>
    Effect.sync(() => a.byteLength === b.byteLength && nativeEqual(a, b));

const nodeEqual = (): NativeEqual | undefined => {
  try {
    const p = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown } }).process;
    const c = p?.getBuiltinModule?.("node:crypto") as { timingSafeEqual?: NativeEqual } | undefined;
    return typeof c?.timingSafeEqual === "function" ? c.timingSafeEqual.bind(c) : undefined;
  } catch {
    return undefined;
  }
};

const webCryptoEqual = (): NativeEqual | undefined => {
  const subtle = (globalThis as { crypto?: { subtle?: { timingSafeEqual?: NativeEqual } } }).crypto
    ?.subtle;
  return typeof subtle?.timingSafeEqual === "function"
    ? subtle.timingSafeEqual.bind(subtle)
    : undefined;
};

const unavailable: TimingSafeEqualFn = () =>
  Effect.fail(
    new TimingSafeEqualUnavailable({
      message:
        "This runtime has no constant-time compare (node:crypto or crypto.subtle.timingSafeEqual). Provide one with TimingSafeEqual.layer, or accept the JavaScript loop with TimingSafeEqual.unsafePortable.",
    }),
  );

/** The runtime's native compare, or one that fails where the runtime has none. */
export const makeNative = (): TimingSafeEqualFn => {
  const nativeEqual = nodeEqual() ?? webCryptoEqual();
  return nativeEqual ? fromNative(nativeEqual) : unavailable;
};

/** The compare webhook verifiers use. Defaults to {@link makeNative}. */
export const TimingSafeEqual = /*@__PURE__*/ Context.Reference<TimingSafeEqualFn>(
  "@distilled.cloud/core/TimingSafeEqual",
  { defaultValue: makeNative },
);

/** Use a custom compare. */
export const layer = (timingSafeEqual: TimingSafeEqualFn): Layer.Layer<never> =>
  Layer.succeed(TimingSafeEqual, timingSafeEqual);

/**
 * Compare with a JavaScript loop, for runtimes without a native compare. It
 * has no early exit and a different length never passes, but it is not
 * constant-time: the JIT may still make its timing depend on how many bytes
 * match.
 */
export const unsafePortable: Layer.Layer<never> = /*@__PURE__*/ layer((a, b) =>
  Effect.sync(() => {
    let difference = a.byteLength ^ b.byteLength;
    const length = Math.max(a.byteLength, b.byteLength);
    for (let i = 0; i < length; i++) difference |= (a[i] ?? 0) ^ (b[i] ?? 0);
    return difference === 0;
  }),
);
