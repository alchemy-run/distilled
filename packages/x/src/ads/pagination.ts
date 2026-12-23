/**
 * X Ads API v12 cursor pagination.
 *
 * Paginated GET endpoints accept `cursor` and `count` (default 200, max 1000)
 * and return `{ data: [...], next_cursor: "..." | null }`. Core's
 * `paginateCursor` follows `next_cursor` back into `cursor` until it is
 * `null`, absent, empty, or repeats a previously requested cursor.
 */
export {
  paginateCursor,
  paginateWithDefaults,
  getItems,
  getPath,
  isTerminalToken,
  type PaginatedTrait,
  type PaginationStrategy,
} from "@distilled.cloud/core/pagination";
