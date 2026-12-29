/**
 * {@link TimingSafeEqual} on `node:crypto`'s `timingSafeEqual` (OpenSSL /
 * BoringSSL `CRYPTO_memcmp`). Works on Node, Bun, Deno and workerd with
 * `nodejs_compat`. A separate module, so the browser build never reaches
 * `node:crypto`.
 */

import { timingSafeEqual } from "node:crypto";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { TimingSafeEqual } from "./timing-safe-equal.ts";

/** `node:crypto` throws for different lengths; a signature's length is public, so check it first. */
export const layer: Layer.Layer<TimingSafeEqual> = /*@__PURE__*/ Layer.succeed(
  TimingSafeEqual,
  (a, b) => Effect.sync(() => a.byteLength === b.byteLength && timingSafeEqual(a, b)),
);
