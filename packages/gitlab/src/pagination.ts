/**
 * GitLab pagination -- hand-written.
 *
 * GitLab's list operations take `page` / `per_page` and return the next
 * page's URL in the `Link` response header
 * (https://docs.gitlab.com/api/rest/#pagination-link-header); the body is a
 * bare array. Generated operations pass core's link strategy, which follows
 * `rel="next"` until it is absent. The same header carries the next page of
 * keyset pagination (`pagination=keyset`), so the strategy follows both.
 */
export { paginateLink } from "@distilled.cloud/core/pagination";
