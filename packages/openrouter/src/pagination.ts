/**
 * OpenRouter pagination -- hand-written.
 *
 * Most lists take `offset` and `limit`; {@link paginateOffset} walks them.
 * Files and batch results page by cursor, batches and container files by the
 * last id read; core's strategies walk those.
 */

import {
  getPath,
  type PaginatedTrait,
  type PaginationStrategy,
} from "@distilled.cloud/core/pagination";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";

export { paginateCursor, paginateRelay } from "@distilled.cloud/core/pagination";

/**
 * Pages by `offset`, advanced by the items received. The last page is the one
 * that reaches the response's `total_count`, or says `has_more: false`; a list
 * that reports neither ends at an empty page.
 */
export const paginateOffset: PaginationStrategy = <
  Input extends Record<string, unknown>,
  Output,
  E,
  R,
>(
  operation: (input: Input) => Effect.Effect<Output, E, R>,
  input: Input,
  pagination: PaginatedTrait,
): Stream.Stream<Output, E, R> => {
  const offsetKey = pagination.inputToken ?? "offset";
  const start = input[offsetKey];
  return Stream.unfold(typeof start === "number" ? start : 0, (offset: number | undefined) =>
    Effect.gen(function* () {
      if (offset === undefined) return undefined;
      const page = yield* operation({ ...input, [offsetKey]: offset });
      const read = (path: string | undefined) =>
        path === undefined ? undefined : getPath(page, path);
      const items = read(pagination.items);
      const received = Array.isArray(items) ? items.length : 0;
      const total = read(pagination.outputToken);
      const next = offset + received;
      const done =
        received === 0 ||
        read(pagination.hasNextPage) === false ||
        (typeof total === "number" && next >= total);
      return [page, done ? undefined : next] as const;
    }),
  );
};
