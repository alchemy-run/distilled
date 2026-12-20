/**
 * Confluence pagination -- hand-written.
 *
 * Confluence v2 list operations page by cursor (stamped by
 * `patches/pagination.json`,
 * https://developer.atlassian.com/cloud/confluence/rest/v2/intro/#using):
 *
 *   next   `cursor` + `limit` in; `results` and `_links.next` out.
 *          `_links.next` is a relative URL that holds the next cursor
 *          (`/wiki/api/v2/pages?cursor=...`), absent on the last page.
 *          {@link paginateNextUrl} sends that `cursor` value back. The
 *          `Link` header carries the same URL, but not every list declares
 *          it, so the strategy reads the body.
 *
 *   token  `cursor` in, `cursor` out, absent on the last page (space
 *          permission combinations). Core's {@link paginateToken}.
 */

import * as Pagination from "@distilled.cloud/core/pagination";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Stream from "effect/Stream";

export { paginateToken } from "@distilled.cloud/core/pagination";

/**
 * Stream of pages that follows the next-page URL at `outputToken` (a path
 * such as `_links.next`) by sending its `inputToken` query value as the next
 * cursor. Stops when the URL is absent, is not a URL, holds no cursor, or
 * repeats the current one.
 */
export const paginateNextUrl: Pagination.PaginationStrategy = (operation, input, pagination) => {
  const { inputToken, outputToken } = pagination;
  if (!inputToken || !outputToken) {
    return Pagination.missingPaginationConfig(
      "Confluence pagination requires inputToken and outputToken",
    );
  }
  return Stream.paginate(input, (request) =>
    Effect.map(operation(request), (page) => {
      const next = Option.fromNullishOr(
        Pagination.getPath(page, outputToken) as string | null | undefined,
      ).pipe(
        Option.flatMap((url) =>
          Option.fromNullishOr(URL.parse(url, "http://_")?.searchParams.get(inputToken)),
        ),
        Option.filter((cursor) => cursor !== "" && cursor !== request[inputToken]),
        Option.map((cursor) => ({ ...request, [inputToken]: cursor })),
      );
      return [[page], next] as const;
    }),
  );
};
