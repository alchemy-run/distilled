/**
 * Grafana Cloud pagination -- hand-written.
 *
 * `listStacks` and `listInstances` page by number (`page`/`pageSize` in,
 * `items` + the current `page` out) through core's {@link paginatePageNumber};
 * `listAccessPolicies` and `listTokens` follow `metadata.pagination.pageCursor`
 * through core's {@link paginateCursor}.
 */
export { paginateCursor, paginatePageNumber } from "@distilled.cloud/core/pagination";
