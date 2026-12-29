/**
 * MCP Registry pagination -- hand-written.
 *
 * Paginated server list operations (`cursor`/`limit` in, `metadata.nextCursor`
 * + `servers` out) are traversed by core's {@link paginateCursor}.
 */
export { paginateCursor } from "@distilled.cloud/core/pagination";
