/**
 * RunReveal pagination -- hand-written.
 *
 * RunReveal lists take a `cursor` and answer with `result.next`, absent on
 * the last page. `patches/pagination.json` stamps that on each list, and
 * generated operations pass core's {@link paginateCursor} strategy to
 * `API.makePaginated`.
 */
export { paginateCursor } from "@distilled.cloud/core/pagination";
