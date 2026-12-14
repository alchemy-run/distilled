/**
 * Kalshi pagination -- hand-written.
 *
 * Kalshi lists take a `cursor` query parameter and answer with a `cursor`
 * beside the list; an empty cursor ends the pages.
 * `patches/<model>/pagination.json` stamps that on each list, and generated
 * operations pass core's {@link paginateCursor} strategy to
 * `API.makePaginated`.
 */
export { paginateCursor } from "@distilled.cloud/core/pagination";
