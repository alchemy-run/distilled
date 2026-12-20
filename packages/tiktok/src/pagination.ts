/**
 * TikTok Open API v2 cursor pagination -- hand-written.
 *
 * Paginated TikTok v2 endpoints (`/v2/video/list/`, `/v2/research/video/query/`,
 * `/v2/research/video/comment/list/`, etc.) take a numeric `cursor` (and optional
 * `max_count`) in the JSON request body and answer:
 *
 *     { "data": { "<items>": [...], "cursor": 1643332803000, "has_more": true }, "error": { "code": "ok", ... } }
 *
 * `data.cursor` may still be present on the last page, so traversal stops when
 * `data.has_more` is not `true`, `data.cursor` is absent/terminal, the items
 * array is empty, or the cursor stops advancing.
 */

import {
  getItems,
  getPath,
  isTerminalToken,
  missingPaginationConfig,
  type PaginationStrategy,
} from "@distilled.cloud/core/pagination";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";

export { getItems } from "@distilled.cloud/core/pagination";

/** Stream of pages: passes `data.cursor` back as `cursor` while `data.has_more === true`. */
export const paginateTiktok: PaginationStrategy = (operation, input, pagination) => {
  const inputToken = pagination.inputToken;
  const outputToken = pagination.outputToken;
  if (!inputToken || !outputToken) {
    return missingPaginationConfig("TikTok pagination requires inputToken and outputToken");
  }
  const hasNextPath = pagination.hasNextPage ?? "data.has_more";

  type Token = string | number;
  type State = { cursor: Token | undefined; done: boolean };
  const initial = input[inputToken];
  const start: Token | undefined =
    typeof initial === "string" || typeof initial === "number" ? initial : undefined;

  return Stream.unfold({ cursor: start, done: false } as State, (state) =>
    Effect.gen(function* () {
      if (state.done) return undefined;

      const response = yield* operation({
        ...input,
        ...(state.cursor !== undefined ? { [inputToken]: state.cursor } : {}),
      } as typeof input);

      const rawCursor = getPath(response, outputToken);
      const cursor: Token | undefined =
        typeof rawCursor === "string" || typeof rawCursor === "number" ? rawCursor : undefined;
      const hasMore = getPath(response, hasNextPath) === true;
      const empty =
        pagination.items !== undefined && getItems(response, pagination.items).length === 0;
      const stuck = state.cursor !== undefined && cursor === state.cursor;

      return [
        response,
        {
          cursor,
          done: !hasMore || cursor === undefined || isTerminalToken(cursor) || empty || stuck,
        } satisfies State,
      ] as const;
    }),
  );
};
