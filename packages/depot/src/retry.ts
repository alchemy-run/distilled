import { type Policy, throttlingFactory, transientFactory } from "@distilled.cloud/core/retry";
/**
 * Depot retry configuration.
 *
 * Defines the per-SDK `Retry` Context.Service tag that generated operations
 * wire into `API.make`. Callers can install a blanket retry policy at the
 * layer level for unary Depot calls. Server streams are never replayed
 * automatically because the operation may have already started:
 *
 * @example
 * ```ts
 * import * as Depot from "@distilled.cloud/depot";
 *
 * myEffect.pipe(Depot.Retry.transient);
 * Effect.provide(myEffect, Layer.succeed(Depot.Retry.Retry, customPolicy));
 * ```
 */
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

/** Context tag for configuring retry behavior of Depot API calls. */
export class Retry extends /*@__PURE__*/ Context.Service<Retry, Policy>()("DepotRetry") {}

/** Provides a custom retry policy to unary Depot API calls below it. */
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
