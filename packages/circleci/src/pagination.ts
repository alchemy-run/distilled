/**
 * CircleCI pagination -- hand-written.
 *
 * Paginated GET list operations (`page[cursor]`/`page[limit]` in,
 * `page.next` + `data` out) are traversed by core's {@link paginateCursor},
 * which stops when `page.next` is `null`.
 */
export { paginateCursor } from "@distilled.cloud/core/pagination";
