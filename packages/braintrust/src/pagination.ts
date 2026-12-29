/**
 * Braintrust pagination -- hand-written.
 *
 * Braintrust uses two pagination modes:
 * - Keyset (`starting_after` / `limit` -> `objects[].id`) on list endpoints
 * - Cursor (`cursor` / `limit` -> `events[]` + `cursor`) on fetch endpoints
 */
export { paginateCursor, paginateKeyset } from "@distilled.cloud/core/pagination";
