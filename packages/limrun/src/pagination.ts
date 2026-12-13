/**
 * Limrun pagination -- hand-written.
 *
 * Limrun list operations page two ways (stamped by `patches/pagination.json`):
 *
 *   keyset  instance lists answer a bare array and take `startingAfter`, the
 *           `metadata.id` of the last instance already seen.
 *           {@link paginateAfterLastItem} walks them.
 *
 *   cursor  snapshot lists take `offset` and return `nextOffset` beside
 *           `snapshots`, absent on the last page. Core's
 *           {@link paginateCursor}.
 */

import {
  getItems,
  getPath,
  isTerminalToken,
  missingPaginationConfig,
  type PaginatedTrait,
  type PaginationStrategy,
} from "@distilled.cloud/core/pagination";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";

export { paginateCursor } from "@distilled.cloud/core/pagination";

/**
 * Stream of pages where the next request starts after the key of the page's
 * last item. Core's `paginateKeyset` reads items at `items` within the
 * response, but a bare-array response decodes to the array itself, so the
 * page is the response. Traversal ends on an empty page, a page shorter
 * than the requested `pageSize`, or a key that doesn't advance.
 */
export const paginateAfterLastItem: PaginationStrategy = <
  Input extends Record<string, unknown>,
  Output,
  E,
  R,
>(
  operation: (input: Input) => Effect.Effect<Output, E, R>,
  input: Input,
  pagination: PaginatedTrait,
): Stream.Stream<Output, E, R> => {
  const { inputToken, outputToken, items } = pagination;
  if (!inputToken || !outputToken || !items) {
    return missingPaginationConfig("Keyset pagination requires inputToken, outputToken and items");
  }
  const limit = pagination.pageSize ? getPath(input, pagination.pageSize) : undefined;
  type State = { request: Input; key: unknown } | undefined;
  return Stream.unfold({ request: input, key: input[inputToken] } as State, (state) =>
    state === undefined
      ? Effect.succeed(undefined)
      : Effect.map(operation(state.request), (response) => {
          const page: readonly unknown[] = Array.isArray(response)
            ? response
            : getItems(response, items);
          const key = page.length > 0 ? getPath(page[page.length - 1], outputToken) : undefined;
          const done =
            page.length === 0 ||
            isTerminalToken(key) ||
            key === state.key ||
            (typeof limit === "number" && page.length < limit);
          return [
            response,
            done ? undefined : { request: { ...state.request, [inputToken]: key }, key },
          ] as const;
        }),
  );
};
