/**
 * Mastodon pagination -- hand-written.
 *
 * Mastodon's list operations take `max_id` / `since_id` / `min_id` / `limit`
 * and return the next page's URL in the `Link` response header
 * (https://docs.joinmastodon.org/api/guidelines/#pagination); the body is a
 * bare array. Generated operations pass core's link strategy, which follows
 * `rel="next"` until it is absent.
 */
export { paginateLink } from "@distilled.cloud/core/pagination";
