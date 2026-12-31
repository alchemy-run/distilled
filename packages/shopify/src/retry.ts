/**
 * Shopify Admin GraphQL retry configuration.
 *
 * Mutations are never automatically retried by `@distilled.cloud/core/graphql`,
 * regardless of the installed {@link Retry} policy. Queries use core's default
 * retry policy unless overridden via {@link policy}, {@link none},
 * {@link throttling}, or {@link transient}.
 *
 * Note: the retry policy is read from the calling fiber's context, so apply
 * these combinators around the effect (or use `Layer.mergeAll` /
 * `Layer.provideMerge` alongside `GraphQLLive`, not `GraphQLLive.pipe(Layer.provide(...))`).
 * Custom backoff policies ignore Shopify's computed refill delay unless
 * `backoff.serverHint` is `true`, and should set `maxRetries` so retries stay
 * bounded.
 *
 * @example
 * ```ts
 * import * as Shopify from "@distilled.cloud/shopify";
 *
 * myQuery.pipe(Shopify.Retry.none);
 * myQuery.pipe(Shopify.Retry.throttling);
 * ```
 */

import { type Policy, throttlingFactory, transientFactory } from "@distilled.cloud/core/retry";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

export {
  type Backoff,
  type Budget,
  type BudgetOptions,
  type Factory,
  type Options,
  type Policy,
  capped,
  defaultBudget,
  defaultOptions,
  jittered,
  makeBudget,
  makeDefault,
  serverRetryHintCapLayer,
  throttlingFactory,
  throttlingOptions,
  transientFactory,
  transientOptions,
} from "@distilled.cloud/core/retry";

/** Context tag for configuring retry behavior of Shopify Admin GraphQL queries. */
export class Retry extends /*@__PURE__*/ Context.Service<Retry, Policy>()("ShopifyRetry") {}

/** Provide a custom retry policy to Shopify GraphQL queries below it. */
export const policy = (optionsOrFactory: Policy) =>
  Effect.provide(Layer.succeed(Retry, optionsOrFactory));

/** Disable all automatic retries (including query throttling/transient retries). */
export const none = /*@__PURE__*/ Effect.provide(
  /*@__PURE__*/ Layer.succeed(Retry, { while: () => false }),
);

/** Apply the throttling retry policy (retries throttling errors with backoff + server hints). */
export const throttling = /*@__PURE__*/ policy(throttlingFactory);

/** Apply the transient retry policy (retries all transient errors with backoff + server hints). */
export const transient = /*@__PURE__*/ policy(transientFactory);
