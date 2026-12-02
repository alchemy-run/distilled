/**
 * n8n pagination -- hand-written.
 *
 * n8n lists (workflows, executions, credentials, data tables and their rows,
 * projects, tags, users, variables, ...) take a `cursor` query parameter and
 * answer `{ data, nextCursor }`; `nextCursor` is null on the last page.
 * `patches/pagination.json` stamps that on each list, and generated
 * operations pass core's {@link paginateCursor} strategy to
 * `API.makePaginated`.
 */
export { paginateCursor } from "@distilled.cloud/core/pagination";
