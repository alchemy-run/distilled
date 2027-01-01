/**
 * X Money pagination -- hand-written.
 *
 * X Money lists take `limit` and `starting_after` (the `id` of the previous
 * page's last item) and answer `{ data, has_more }`;
 * `patches/money/pagination.json` stamps that on each list, and generated
 * operations pass core's {@link paginateKeyset} strategy to
 * `API.makePaginated`.
 */
export { paginateKeyset } from "@distilled.cloud/core/pagination";
