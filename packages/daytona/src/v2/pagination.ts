/**
 * Daytona pagination -- hand-written.
 *
 * Daytona v2 lists take `limit` and an opaque `cursor` and answer
 * `next_cursor` (null on the last page) beside the page's items.
 * `patches/v2/<model>/pagination.json` stamps that on each list, and generated
 * operations pass core's {@link paginateCursor} strategy to
 * `API.makePaginated`.
 */
export { paginateCursor } from "@distilled.cloud/core/pagination";
