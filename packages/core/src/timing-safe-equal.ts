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
 * `timingSafeEqual` on Node, Bun and Deno, and `crypto.subtle.timingSafeEqual`
 * on workerd. Elsewhere (browsers) it falls back to {@link portable}, a loop
 * with no early exit.
 *
 * It is a reference with a default, so it never appears in an operation's
 * requirements. Provide a layer to choose or replace the implementation:
 *
 * ```ts
 * import { TimingSafeEqual } from "@distilled.cloud/core";
 * program.pipe(Effect.provide(TimingSafeEqual.layer(TimingSafeEqual.portable)));
 * ```
 */

import * as Context from "effect/Context";
import * as Layer from "effect/Layer";

export interface TimingSafeEqualImpl {
  /** Name for diagnostics, e.g. "node:crypto" or "webcrypto". */
  readonly name: string;
  /** `true` when `a` and `b` hold the same bytes. `false` for different lengths. */
  readonly equal: (a: Uint8Array, b: Uint8Array) => boolean;
}

/**
 * The JavaScript fallback: it reads every byte of the longer input and has
 * no early exit, and a different length never passes. The JIT may still
 * make its timing depend on the data.
 */
export const portable: TimingSafeEqualImpl = {
  name: "portable",
  equal: (a, b) => {
    let difference = a.byteLength ^ b.byteLength;
    const length = Math.max(a.byteLength, b.byteLength);
    for (let i = 0; i < length; i++) difference |= (a[i] ?? 0) ^ (b[i] ?? 0);
    return difference === 0;
  },
};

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

/** The compare webhook verifiers use. Defaults to the runtime's native compare, else {@link portable}. */
export const TimingSafeEqual = /*@__PURE__*/ Context.Reference<TimingSafeEqualImpl>(
  "@distilled.cloud/core/TimingSafeEqual",
  { defaultValue: () => makeNode() ?? makeWebCrypto() ?? portable },
);

/** Use a custom implementation, such as {@link portable}. */
export const layer = (impl: TimingSafeEqualImpl): Layer.Layer<never> =>
  Layer.succeed(TimingSafeEqual, impl);
