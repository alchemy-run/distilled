/**
 * Doppler pagination -- hand-written.
 *
 * Doppler lists use page/per_page and may return only an array of results.
 * Reuse the core strategies for both page-number and cursor pagination.
 */
export { paginateCursor, paginatePageNumber } from "@distilled.cloud/core/pagination";
