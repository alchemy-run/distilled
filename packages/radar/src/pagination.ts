/**
 * Radar pagination -- hand-written.
 *
 * Radar's list operations return the newest objects first and page by a
 * datetime cursor (https://docs.radar.com/api/fundamentals.md#pagination):
 * pass the `updatedAt` (or `createdAt`) of the last object received as
 * `updatedBefore` (or `createdBefore`). Generated operations pass core's
 * keyset strategy, which reads that key from each page's last item and
 * stops on an empty or short page.
 */
export { paginateKeyset } from "@distilled.cloud/core/pagination";
