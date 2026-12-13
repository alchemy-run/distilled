/**
 * Typesense retry configuration.
 *
 * Defines the per-SDK `Retry` Context.Service tag that the generated
 * operations wire into their config. Callers can install a blanket retry
 * policy at the layer level and have every Typesense API call below it pick
 * it up:
 *
 * @example
 * ```ts
 * import * as Typesense from "@distilled.cloud/typesense";
 *
 * myEffect.pipe(Typesense.Retry.transient);
 * Effect.provide(myEffect, Layer.succeed(Typesense.Retry.Retry, customPolicy));
 * ```
 */

import { type Policy, throttlingFactory, transientFactory } from "@distilled.cloud/core/retry";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

export {
  type Options,
  type Factory,
  type Policy,
  makeDefault,
  jittered,
  capped,
  throttlingOptions,
  transientOptions,
  throttlingFactory,
  transientFactory,
} from "@distilled.cloud/core/retry";

/** Context tag for configuring retry behavior of Typesense API calls. */
export class Retry extends /*@__PURE__*/ Context.Service<Retry, Policy>()("TypesenseRetry") {}

/** Provides a custom retry policy to every Typesense API call below it. */
export const policy = (optionsOrFactory: Policy) =>
  Effect.provide(Layer.succeed(Retry, optionsOrFactory));

/** Disables all automatic retries. */
export const none = /*@__PURE__*/ Effect.provide(
  /*@__PURE__*/ Layer.succeed(Retry, { while: () => false }),
);

/** Apply the throttling retry policy (retries throttling errors indefinitely). */
export const throttling = /*@__PURE__*/ policy(throttlingFactory);

/** Apply the transient retry policy (retries all transient errors indefinitely). */
export const transient = /*@__PURE__*/ policy(transientFactory);
