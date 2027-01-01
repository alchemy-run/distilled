/**
 * The strategies scripts/convert.ts gives OpenAI's lists: `after` from the
 * page's `last_id` while `has_more` (relay), or the page's `next` /
 * `next_page` cursor until it is null.
 */
export { paginateCursor, paginateRelay } from "@distilled.cloud/core/pagination";
