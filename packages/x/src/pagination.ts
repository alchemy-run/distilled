/**
 * X pagination -- hand-written.
 *
 * X API v2 lists answer `meta.next_token` beside the items in `data` and take
 * it back as `pagination_token` (or `next_token` on search and counts);
 * `patches/pagination.json` stamps that on each list, and generated
 * operations pass core's {@link paginateCursor} strategy to
 * `API.makePaginated`.
 */
export { paginateCursor } from "@distilled.cloud/core/pagination";
