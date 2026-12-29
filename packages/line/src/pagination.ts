/**
 * LINE pagination -- hand-written.
 *
 * LINE lists (followers, group and room members, membership users, coupons,
 * aggregation units, modules) answer a continuation token in `next` and take
 * it back as the `start` query parameter; `next` is absent on the last page.
 * `patches/<name>/pagination.json` stamps that on each list, and generated
 * operations pass core's {@link paginateCursor} strategy to
 * `API.makePaginated`.
 */
export { paginateCursor } from "@distilled.cloud/core/pagination";
