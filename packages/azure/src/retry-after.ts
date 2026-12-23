/**
 * The wait an Azure server asks for before a retry, read from the response
 * headers, and a schedule that waits at least that long.
 */

import { parseServerRetryHint } from "@distilled.cloud/core/retry-after";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Schedule from "effect/Schedule";

/** A non-negative number of milliseconds; anything else is no hint. */
const parseMs = (value: string | undefined): Duration.Duration | undefined => {
  const trimmed = value?.trim();
  if (trimmed === undefined || !/^\d+(?:\.\d+)?$/.test(trimmed)) return undefined;
  const ms = Number(trimmed);
  return Number.isFinite(ms) ? Duration.millis(ms) : undefined;
};

/**
 * The server's wait before a retry: `retry-after-ms`, then
 * `x-ms-retry-after-ms` (Cosmos DB), then `Retry-After` / `RateLimit`. This
 * is the order of Azure's own `throttlingRetryStrategy`
 * (`@azure/core-rest-pipeline`).
 */
export const azureRetryAfter = (
  headers: Record<string, string | undefined>,
): Duration.Duration | undefined =>
  parseMs(headers["retry-after-ms"]) ??
  parseMs(headers["x-ms-retry-after-ms"]) ??
  parseServerRetryHint(headers);

/** The longest server wait a retry honors; core's default hint cap. */
const MAX_SERVER_WAIT_MS = 60_000;

/**
 * `schedule`, waiting at least the server's wait that `waitOf` reads from
 * the retried value (capped at {@link MAX_SERVER_WAIT_MS}).
 */
export const atLeastServerWait = <I>(
  schedule: Schedule.Schedule<Duration.Duration>,
  waitOf: (input: I) => Duration.Duration | undefined,
): Schedule.Schedule<Duration.Duration, I> =>
  Schedule.modifyDelay(
    schedule as Schedule.Schedule<Duration.Duration, I>,
    ({ input, duration }) => {
      const wait = waitOf(input);
      if (wait === undefined) return Effect.succeed(duration);
      const waitMs = Math.min(Duration.toMillis(wait), MAX_SERVER_WAIT_MS);
      return Effect.succeed(Duration.millis(Math.max(Duration.toMillis(duration), waitMs)));
    },
  );
