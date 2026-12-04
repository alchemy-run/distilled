/**
 * Pinterest pagination -- hand-written.
 *
 * Pinterest API v5 lists answer `{ items, bookmark }` and take `bookmark`
 * back as a query parameter; `bookmark` is null on the last page.
 * `patches/pagination.json` stamps that on each list, and generated
 * operations pass core's {@link paginateCursor} strategy to
 * `API.makePaginated`.
 */
export { paginateCursor } from "@distilled.cloud/core/pagination";
