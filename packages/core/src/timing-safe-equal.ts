/**
 * Constant-time comparison of two byte strings, as a required service.
 *
 * Webhook verifiers compare the signature they compute with the one a
 * request presents. A compare that stops at the first differing byte tells
 * an attacker how many bytes they got right, so they can find a valid
 * signature one byte at a time.
 *
 * JavaScript can't promise constant-time CPU work: the JIT decides the
 * machine code. So the verifiers require {@link TimingSafeEqual}, and you
 * pick the implementation with a layer:
 *
 * - `@distilled.cloud/core/timing-safe-equal-node`: `node:crypto`'s
 *   `timingSafeEqual` (Node, Bun, Deno, workerd with `nodejs_compat`).
 * - {@link unsafePortable}: a JavaScript loop, for runtimes without
 *   `node:crypto`.
 *
 * ```ts
 * import * as TimingSafeEqualNode from "@distilled.cloud/core/timing-safe-equal-node";
 * GitHub.Webhooks.verifySignature(options).pipe(Effect.provide(TimingSafeEqualNode.layer));
 * ```
 */

import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

/** `true` when `a` and `b` hold the same bytes; `false` for different lengths. */
export class TimingSafeEqual
  extends /*@__PURE__*/ Context.Service<
    TimingSafeEqual,
    (a: Uint8Array, b: Uint8Array) => Effect.Effect<boolean>
  >()("@distilled.cloud/core/TimingSafeEqual") {}

/**
 * Compare with a JavaScript loop, for runtimes without `node:crypto`. It has
 * no early exit and a different length never passes, but it is not
 * constant-time: the JIT may still make its timing depend on how many bytes
 * match.
 */
export const unsafePortable: Layer.Layer<TimingSafeEqual> = /*@__PURE__*/ Layer.succeed(
  TimingSafeEqual,
  (a, b) =>
    Effect.sync(() => {
      let difference = a.byteLength ^ b.byteLength;
      const length = Math.max(a.byteLength, b.byteLength);
      for (let i = 0; i < length; i++) difference |= (a[i] ?? 0) ^ (b[i] ?? 0);
      return difference === 0;
    }),
);
