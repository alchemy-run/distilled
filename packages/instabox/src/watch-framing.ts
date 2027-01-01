/**
 * Desktop watch SSE has a terminal event identified only by its name.
 * Use Effect's incremental parser, including named events with no data,
 * and keep the generated Desktop/stale item decoding in the REST protocol.
 */

import type { StreamFraming } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import * as Sse from "effect/encoding/Sse";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";

type Pending = Sse.Event | { readonly _tag: "Invalid"; readonly message: string };

const data = /*@__PURE__*/ Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown));

/** End is a control, not a JSON data item. Never reconnect. */
export const desktopWatchSse: StreamFraming = {
  mediaType: "text/event-stream",
  stream: (open) =>
    Stream.unwrap(
      Effect.map(open, (framed) =>
        Stream.suspend(() => {
          const pending: Pending[] = [];
          const parser: Sse.Parser = Sse.makeParser(
            (event) => {
              if (event._tag !== "Event") return; // retry hints do not reconnect
              pending.push(event);
              // Stop parsing the rest of this chunk too, so a post-end error
              // or oversized frame cannot replace the terminal observation.
              if (event.event === "end") parser.reset();
            },
            { dispatchEmptyNamedEvents: true },
          );
          return framed.body.pipe(
            Stream.decodeText(),
            Stream.map((chunk) => {
              const failure = parser.feed(chunk);
              if (failure !== undefined)
                pending.push({ _tag: "Invalid", message: failure.message });
              return pending.splice(0);
            }),
            Stream.flattenIterable,
            Stream.takeWhile((event) => event._tag !== "Event" || event.event !== "end"),
            Stream.mapEffect((event) => {
              if (event._tag === "Invalid") return Effect.fail(framed.invalid(event.message));
              if (event.event !== "status" && event.event !== "stale") {
                return Effect.fail(framed.invalid("Unknown desktop watch event"));
              }
              const decoded = Schema.decodeUnknownResult(data)(event.data);
              return Result.isFailure(decoded)
                ? Effect.fail(framed.invalid(event.data))
                : framed.item(
                    event.id === undefined
                      ? { event: event.event, data: decoded.success }
                      : { event: event.event, data: decoded.success, id: event.id },
                    event.data,
                  );
            }),
          );
        }),
      ),
    ),
};
