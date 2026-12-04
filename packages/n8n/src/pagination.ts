/**
 * n8n pagination -- hand-written.
 *
 * n8n Public API lists answer `{ data, nextCursor }` and take `nextCursor`
 * back as the `cursor` query parameter; `nextCursor` is null on the last
 * page. `patches/pagination.json` stamps that on each list, and generated
 * operations pass core's {@link paginateCursor} strategy to
 * `API.makePaginated`.
 */
export { paginateCursor } from "@distilled.cloud/core/pagination";
