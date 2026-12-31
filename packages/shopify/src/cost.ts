/**
 * Shopify Admin GraphQL query cost and leaky-bucket throttle helpers.
 */

export interface ShopifyThrottleStatus {
  readonly maximumAvailable: number;
  readonly currentlyAvailable: number;
  readonly restoreRate: number;
}

export interface ShopifyCostInfo {
  readonly requestedQueryCost?: number;
  readonly actualQueryCost?: number | null;
  readonly throttleStatus?: ShopifyThrottleStatus;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const finiteNumber = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

/** Parse `extensions.cost` from a Shopify Admin GraphQL response envelope. */
export const parseShopifyCost = (extensions: unknown): ShopifyCostInfo | undefined => {
  if (!isRecord(extensions)) return undefined;
  const cost = extensions.cost;
  if (!isRecord(cost)) return undefined;

  const requestedQueryCost = finiteNumber(cost.requestedQueryCost);
  const actualQueryCost = cost.actualQueryCost === null ? null : finiteNumber(cost.actualQueryCost);
  const rawThrottle = cost.throttleStatus;
  let throttleStatus: ShopifyThrottleStatus | undefined;
  if (isRecord(rawThrottle)) {
    const maximumAvailable = finiteNumber(rawThrottle.maximumAvailable);
    const currentlyAvailable = finiteNumber(rawThrottle.currentlyAvailable);
    const restoreRate = finiteNumber(rawThrottle.restoreRate);
    if (
      maximumAvailable !== undefined &&
      currentlyAvailable !== undefined &&
      restoreRate !== undefined
    ) {
      throttleStatus = { maximumAvailable, currentlyAvailable, restoreRate };
    }
  }
  if (
    requestedQueryCost === undefined &&
    actualQueryCost === undefined &&
    throttleStatus === undefined
  ) {
    return undefined;
  }
  return {
    ...(requestedQueryCost !== undefined ? { requestedQueryCost } : {}),
    ...(actualQueryCost !== undefined ? { actualQueryCost } : {}),
    ...(throttleStatus !== undefined ? { throttleStatus } : {}),
  };
};

/**
 * Compute seconds needed for Shopify's leaky bucket to restore enough points
 * for `requestedQueryCost`, rounded up to millisecond precision.
 *
 * Returns `undefined` when cost metadata is missing, `restoreRate` is not
 * positive, `requestedQueryCost` exceeds `maximumAvailable` (impossible to
 * satisfy by waiting), or the computed delay is not finite.
 */
export const throttleRetrySeconds = (cost: ShopifyCostInfo | undefined): number | undefined => {
  if (
    cost?.requestedQueryCost === undefined ||
    cost.throttleStatus === undefined ||
    cost.throttleStatus.restoreRate <= 0
  ) {
    return undefined;
  }
  const { maximumAvailable, currentlyAvailable, restoreRate } = cost.throttleStatus;
  if (cost.requestedQueryCost > maximumAvailable) return undefined;
  const deficit = cost.requestedQueryCost - currentlyAvailable;
  if (deficit <= 0) return 0;
  const seconds = deficit / restoreRate;
  if (!Number.isFinite(seconds) || seconds < 0) return undefined;
  return Math.ceil(seconds * 1000) / 1000;
};
