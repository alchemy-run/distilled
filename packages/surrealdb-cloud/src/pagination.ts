/**
 * SurrealDB Cloud pagination -- hand-written.
 *
 * `listProducts` and `listClusters` take `page` (from 1) and `page_size` and
 * answer `{ items, total, total_pages }`. Nothing in the response names the
 * next page, so `patches/pagination.json` gives core's
 * {@link paginatePageNumber} no output token: it asks for `page + 1` until a
 * page has no items. Every other list answers all of its items at once.
 */
export { paginatePageNumber } from "@distilled.cloud/core/pagination";
