/**
 * Auth0 pagination -- hand-written.
 *
 * Auth0 lists page two ways
 * (https://auth0.com/docs/manage-users/user-search/view-search-results-by-page):
 *
 * - **Offset**: `page` (0-based) and `per_page` in; out, a bare array of
 *   results, or `{ total, start, limit, <items> }` when the caller sets
 *   `include_totals`. {@link paginateOffset} walks it.
 * - **Checkpoint**: `from` and `take` in; out, `{ next?, <items> }`, where
 *   `next` is the `from` of the following page and is absent on the last.
 *   Core's `paginateCursor` walks it.
 */

import * as Pagination from "@distilled.cloud/core/pagination";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Option from "effect/Option";
import * as Stream from "effect/Stream";

export { paginateCursor } from "@distilled.cloud/core/pagination";

/** Auth0's page size when a request sets none. */
const DEFAULT_PER_PAGE = 50;

/**
 * Offset pagination over `inputToken` (`page`, 0-based) and `pageSize`
 * (`per_page`). Starts at the caller's `page`, or 0 (core's
 * `paginatePageNumber` starts at 1, which would skip Auth0's first page).
 *
 * A page with fewer items than the page size is the last one, so the walk
 * ends there instead of requesting an empty page: Auth0 tenants are
 * rate-limited tightly, and that saves one call per list. A page that
 * repeats the previous one also ends it, for an endpoint that ignores
 * `page`.
 */
export const paginateOffset: Pagination.PaginationStrategy = (operation, input, pagination) => {
  const { inputToken, items: itemsPath, pageSize } = pagination;
  if (!inputToken || !itemsPath) {
    return Pagination.missingPaginationConfig(
      "Auth0 offset pagination requires inputToken and items",
    );
  }
  const start = Pagination.getPath(input, inputToken) ?? 0;
  if (typeof start !== "number" || !Number.isSafeInteger(start) || start < 0) {
    return Pagination.missingPaginationConfig(
      "Auth0 offset pagination requires a non-negative safe integer page",
    );
  }
  const requested = pageSize ? Pagination.getPath(input, pageSize) : undefined;
  const size = typeof requested === "number" && requested > 0 ? requested : DEFAULT_PER_PAGE;
  type State = { readonly page: number; readonly previous?: readonly unknown[] };
  return Stream.paginate({ page: start } as State, (state) =>
    Effect.map(operation({ ...input, [inputToken]: state.page }), (response) => {
      const items = Array.isArray(response)
        ? (response as readonly unknown[])
        : Pagination.getItems(response, itemsPath);
      const repeated =
        state.previous !== undefined &&
        state.previous.length > 0 &&
        Equal.equals(state.previous, items);
      if (repeated) return [[], Option.none<State>()] as const;
      const last = items.length < size || state.page === Number.MAX_SAFE_INTEGER;
      return [
        [response],
        last ? Option.none<State>() : Option.some<State>({ page: state.page + 1, previous: items }),
      ] as const;
    }),
  );
};
