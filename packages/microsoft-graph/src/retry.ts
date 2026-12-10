/**
 * Microsoft Graph retry configuration.
 *
 * Defines the per-SDK `Retry` Context.Service tag that
 * `packages/microsoft-graph/src/protocol.ts` wires into every generated operation.
 * Callers can install a blanket retry policy at the layer level and have
 * every Microsoft Graph API call below it pick it up:
 *
 * @example
 * ```ts
 * import * as MicrosoftGraph from "@distilled.cloud/microsoft-graph";
 *
 * myEffect.pipe(MicrosoftGraph.Retry.transient);
 * Effect.provide(myEffect, Layer.succeed(MicrosoftGraph.Retry.Retry, customPolicy));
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

/** Context tag for configuring retry behavior of Microsoft Graph API calls. */
export class Retry extends /*@__PURE__*/ Context.Service<Retry, Policy>()("MicrosoftGraphRetry") {}

/** Provides a custom retry policy to every Microsoft Graph API call below it. */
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
