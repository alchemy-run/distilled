/**
 * Bluesky pagination -- hand-written.
 *
 * Every XRPC list pages by cursor: `cursor` (and `limit`) in, `cursor` and
 * the page's items out; generated operations pass core's
 * {@link paginateCursor} strategy to `API.makePaginated`.
 */
export { paginateCursor } from "@distilled.cloud/core/pagination";
