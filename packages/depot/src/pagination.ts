import {
  type PaginationStrategy,
  getPath,
  paginatePageNumber,
} from "@distilled.cloud/core/pagination";
import * as Stream from "effect/Stream";

/** Repositories and images report `hasMore`; registry tokens report a total. */
export const paginateRegistry: PaginationStrategy = (operation, input, pagination) =>
  paginatePageNumber(operation, input, pagination).pipe(
    Stream.takeUntil((response) => {
      if (getPath(response, "hasMore") === false) return true;
      const total = getPath(response, "totalCount");
      const page = getPath(response, "page");
      const pageSize = getPath(response, "pageSize");
      return (
        typeof total === "number" &&
        typeof page === "number" &&
        typeof pageSize === "number" &&
        page * pageSize >= total
      );
    }),
  );
