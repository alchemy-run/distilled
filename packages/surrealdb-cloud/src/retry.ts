/**
 * SurrealDB Cloud retry surface -- a veneer over `@distilled.cloud/core/retry`.
 *
 * The `Retry` service tag is threaded into every generated operation, so a
 * caller-installed policy applies to all SurrealDB Cloud calls below it and
 * core's `makeDefault` is the fallback when none is provided.
 *
 * The default policy re-sends a 429 and a 5xx at most twice. The API takes no
 * idempotency key, so the operations that create something (`createInstance`,
 * `createCluster`, `createOrganization`, `createOrganizationInvitation`,
 * `triggerOnDemandBackup`) are sent once: after a 5xx, list what exists before
 * creating again. A policy installed below replaces that rule too, so install
 * one around reads and updates, not around creates.
 *
 * @example
 * ```ts
 * import * as SurrealdbCloud from "@distilled.cloud/surrealdb-cloud";
 *
 * myEffect.pipe(SurrealdbCloud.Retry.transient);
 * ```
 */

import { type Policy, throttlingFactory, transientFactory } from "@distilled.cloud/core/retry";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

export {
  type Factory,
  type Options,
  type Policy,
  capped,
  jittered,
  makeDefault,
  throttlingFactory,
  throttlingOptions,
  transientFactory,
  transientOptions,
} from "@distilled.cloud/core/retry";

/** Context tag for configuring retry behavior of SurrealDB Cloud API calls. */
export class Retry extends /*@__PURE__*/ Context.Service<Retry, Policy>()("SurrealdbCloudRetry") {}

/** Provides a custom retry policy to every SurrealDB Cloud API call below it. */
export const policy = (optionsOrFactory: Policy) =>
  Effect.provide(Layer.succeed(Retry, optionsOrFactory));

/** Disables all automatic retries. */
export const none = /*@__PURE__*/ Effect.provide(
  /*@__PURE__*/ Layer.succeed(Retry, { while: () => false }),
);

/** Retries all throttling errors indefinitely (honoring server hints). */
export const throttling = /*@__PURE__*/ policy(throttlingFactory);

/** Retries all transient errors indefinitely (honoring server hints). */
export const transient = /*@__PURE__*/ policy(transientFactory);
