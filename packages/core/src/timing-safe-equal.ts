/**
 * Constant-time comparison of two byte strings, as a swappable service.
 *
 * Webhook verifiers compare the signature they compute with the one a
 * request presents. A compare that stops at the first differing byte tells
 * an attacker how many bytes they got right, so they can find a valid
 * signature one byte at a time.
 *
 * JavaScript can't promise constant-time CPU work: the JIT decides the
 * machine code. So {@link TimingSafeEqual} defaults to the runtime's native
 * compare (BoringSSL / OpenSSL `CRYPTO_memcmp`): `node:crypto`'s
 * `timingSafeEqual` on Node, Bun, Deno and workerd, else workerd's
 * `crypto.subtle.timingSafeEqual`. A runtime with neither (a browser) has no
 * default: {@link get} fails with {@link TimingSafeEqualUnavailable} until
 * you provide one, for example the JavaScript loop {@link unsafePortable}:
 *
 * ```ts
 * import { TimingSafeEqual } from "@distilled.cloud/core";
 * program.pipe(Effect.provide(TimingSafeEqual.unsafePortable));
 * ```
 */

import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

export interface TimingSafeEqualImpl {
  /** Name for diagnostics, e.g. "node:crypto" or "webcrypto". */
  readonly name: string;
  /** `true` when `a` and `b` hold the same bytes. `false` for different lengths. */
  readonly equal: (a: Uint8Array, b: Uint8Array) => boolean;
}

/** The runtime has no native constant-time compare, and no layer provided one. */
export class TimingSafeEqualUnavailable
  extends /*@__PURE__*/ Data.TaggedError("TimingSafeEqualUnavailable")<{
    readonly message: string;
  }> {}

type NativeEqual = (a: Uint8Array, b: Uint8Array) => boolean;

/**
 * Wraps a native compare. Both natives throw for inputs of different
 * lengths; the length of a signature is public, so it is checked first.
 */
const native = (name: string, nativeEqual: NativeEqual): TimingSafeEqualImpl => ({
  name,
  equal: (a, b) => a.byteLength === b.byteLength && nativeEqual(a, b),
});

/** `node:crypto`'s compare, or undefined when the runtime has no `node:crypto`. */
export const makeNode = (): TimingSafeEqualImpl | undefined => {
  try {
    const p = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown } }).process;
    const c = p?.getBuiltinModule?.("node:crypto") as { timingSafeEqual?: NativeEqual } | undefined;
    return typeof c?.timingSafeEqual === "function"
      ? native("node:crypto", c.timingSafeEqual.bind(c))
      : undefined;
  } catch {
    return undefined;
  }
};

/** workerd's `crypto.subtle.timingSafeEqual`, or undefined when the runtime has none. */
export const makeWebCrypto = (): TimingSafeEqualImpl | undefined => {
  const subtle = (globalThis as { crypto?: { subtle?: { timingSafeEqual?: NativeEqual } } }).crypto
    ?.subtle;
  return typeof subtle?.timingSafeEqual === "function"
    ? native("webcrypto", subtle.timingSafeEqual.bind(subtle))
    : undefined;
};

/**
 * The compare webhook verifiers use: the runtime's native compare, or
 * `undefined` where it has none. Read it with {@link get}.
 */
export const TimingSafeEqual = /*@__PURE__*/ Context.Reference<TimingSafeEqualImpl | undefined>(
  "@distilled.cloud/core/TimingSafeEqual",
  { defaultValue: () => makeNode() ?? makeWebCrypto() },
);

/** The compare in scope; fails with {@link TimingSafeEqualUnavailable} when there is none. */
export const get: Effect.Effect<TimingSafeEqualImpl, TimingSafeEqualUnavailable> =
  /*@__PURE__*/ Effect.flatMap(TimingSafeEqual, (impl) =>
    impl
      ? Effect.succeed(impl)
      : Effect.fail(
          new TimingSafeEqualUnavailable({
            message:
              "This runtime has no constant-time compare (node:crypto or crypto.subtle.timingSafeEqual). Provide one with TimingSafeEqual.layer, or accept the JavaScript loop with TimingSafeEqual.unsafePortable.",
          }),
        ),
  );

/** Use a custom implementation. */
export const layer = (impl: TimingSafeEqualImpl): Layer.Layer<never> =>
  Layer.succeed(TimingSafeEqual, impl);

/**
 * A JavaScript loop with no early exit, where a different length never
 * passes. Unsafe: the JIT may still make its timing depend on how many bytes
 * match. Only {@link unsafePortable} provides it, so using it is a choice.
 */
const portableEqual: TimingSafeEqualImpl = {
  name: "unsafe-portable",
  equal: (a, b) => {
    let difference = a.byteLength ^ b.byteLength;
    const length = Math.max(a.byteLength, b.byteLength);
    for (let i = 0; i < length; i++) difference |= (a[i] ?? 0) ^ (b[i] ?? 0);
    return difference === 0;
  },
};

/** Compare with the JavaScript loop, for runtimes without a native compare. Not constant-time. */
export const unsafePortable: Layer.Layer<never> = /*@__PURE__*/ layer(portableEqual);
