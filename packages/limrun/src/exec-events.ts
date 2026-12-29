/**
 * A macOS instance execution's events -- hand-written.
 *
 * `GET {apiUrl}/exec/{execId}/events` (the generated `getExecEvents`) answers
 * Server-Sent Events, replayed from the start on every request:
 *
 *   meta      JSON `{ id, status, startedAt }`
 *   command   the command line
 *   stdout    one line of output, without its newline (repeated)
 *   stderr    one line of error output, without its newline (repeated)
 *   exitCode  the exit code, as text; the stream ends after it
 *
 * Every event carries an increasing integer `id`, which a caller that
 * reconnects uses to skip what it has seen. Xcode instances send more event
 * types on the same endpoint; they decode as `Unknown`.
 *
 * The generator re-exports {@link streamExecEvents} from the `macos` module.
 */

import * as Effect from "effect/Effect";
import * as Sse from "effect/encoding/Sse";
import * as Stream from "effect/Stream";
import { ExecStreamClosed, LimrunParseError } from "./errors.ts";
import {
  getExecEvents,
  type GetExecEventsError,
  type GetExecEventsRequest,
  type GuestOpContext,
} from "./services/macos.ts";

/** One event of an execution, in the order the instance sent it. */
export type ExecEvent =
  | {
      readonly _tag: "Meta";
      readonly id: number;
      readonly execId: string;
      readonly status: string;
      readonly startedAt: string;
    }
  | { readonly _tag: "Command"; readonly id: number; readonly commandLine: string }
  | { readonly _tag: "Stdout"; readonly id: number; readonly line: string }
  | { readonly _tag: "Stderr"; readonly id: number; readonly line: string }
  | { readonly _tag: "ExitCode"; readonly id: number; readonly exitCode: number }
  | {
      readonly _tag: "Unknown";
      readonly id: number;
      readonly event: string;
      readonly data: string;
    };

export type StreamExecEventsError = GetExecEventsError | ExecStreamClosed | LimrunParseError;

const parseError = (event: Sse.Event, cause: string) =>
  new LimrunParseError({ body: { id: event.id, event: event.event, data: event.data }, cause });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object";

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch (cause) {
    return new LimrunParseError({ body: text, cause });
  }
};

/** One parsed Server-Sent Event as an {@link ExecEvent}. */
export const decodeExecEvent = (event: Sse.Event): ExecEvent | LimrunParseError => {
  const id = event.id === undefined ? Number.NaN : Number(event.id);
  if (!Number.isSafeInteger(id)) return parseError(event, "event id is not an integer");
  switch (event.event) {
    case "meta": {
      const meta = parseJson(event.data);
      if (meta instanceof LimrunParseError) return meta;
      if (
        !isRecord(meta) ||
        typeof meta.id !== "string" ||
        typeof meta.status !== "string" ||
        typeof meta.startedAt !== "string"
      ) {
        return parseError(event, "meta is not { id, status, startedAt }");
      }
      return { _tag: "Meta", id, execId: meta.id, status: meta.status, startedAt: meta.startedAt };
    }
    case "command":
      return { _tag: "Command", id, commandLine: event.data };
    case "stdout":
      return { _tag: "Stdout", id, line: event.data };
    case "stderr":
      return { _tag: "Stderr", id, line: event.data };
    case "exitCode": {
      const exitCode = /^-?\d+$/.test(event.data) ? Number(event.data) : Number.NaN;
      return Number.isSafeInteger(exitCode)
        ? { _tag: "ExitCode", id, exitCode }
        : parseError(event, "exitCode is not an integer");
    }
    default:
      return { _tag: "Unknown", id, event: event.event, data: event.data };
  }
};

/**
 * Decodes an execution's Server-Sent Events body. Ends after `ExitCode`;
 * fails with {@link ExecStreamClosed} when the body ends before it.
 */
export const decodeExecEvents = <E, R>(
  execId: string,
  body: Stream.Stream<Uint8Array, E, R>,
): Stream.Stream<ExecEvent, E | ExecStreamClosed | LimrunParseError, R> =>
  Stream.suspend(() => {
    const parsed: Array<Sse.Event> = [];
    const parser = Sse.makeParser(
      (event) => {
        if (event._tag === "Event") parsed.push(event);
      },
      { dispatchEmptyNamedEvents: true },
    );
    let exited = false;
    const events = body.pipe(
      Stream.decodeText(),
      Stream.mapEffect((chunk) => {
        const tooLarge = parser.feed(chunk);
        if (tooLarge !== undefined) {
          return Effect.fail(new LimrunParseError({ body: undefined, cause: tooLarge }));
        }
        return Effect.forEach(parsed.splice(0), (event) => {
          const decoded = decodeExecEvent(event);
          return decoded instanceof LimrunParseError
            ? Effect.fail(decoded)
            : Effect.succeed(decoded);
        });
      }),
      Stream.flattenIterable,
      Stream.takeUntil((event) => event._tag === "ExitCode"),
      Stream.tap((event) =>
        Effect.sync(() => {
          if (event._tag === "ExitCode") exited = true;
        }),
      ),
    );
    return Stream.concat(
      events,
      Stream.suspend(() =>
        exited
          ? Stream.empty
          : Stream.fail(
              new ExecStreamClosed({
                execId,
                message: `the event stream of execution ${execId} ended before its exitCode`,
              }),
            ),
      ),
    );
  });

/**
 * Streams an execution's events from the start: `Meta`, `Command`, output
 * lines, then `ExitCode`, after which the stream ends. A connection that
 * closes before `ExitCode` fails with {@link ExecStreamClosed}; the
 * execution keeps running, and a new stream replays its events with the same
 * `id`s. Interrupting the stream closes the connection, not the execution
 * (`cancelExec` stops it).
 */
export const streamExecEvents = (
  input: GetExecEventsRequest,
): Stream.Stream<ExecEvent, StreamExecEventsError, GuestOpContext> =>
  Stream.unwrap(
    Effect.map(getExecEvents(input), (response) => decodeExecEvents(input.execId, response.body)),
  );
