/**
 * Dropbox pagination -- hand-written.
 *
 * A Dropbox listing returns `{ cursor, has_more, <items> }`, and its
 * `/continue` operation takes `{ cursor }` for the next page. The `/continue`
 * operations that patches/<module>/pagination.json marks paginated pass
 * core's {@link paginateRelay} strategy to `API.makePaginated`: it sends
 * `cursor` back while `has_more` is true.
 */
export { paginateRelay } from "@distilled.cloud/core/pagination";
