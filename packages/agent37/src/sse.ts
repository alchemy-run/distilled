/**
 * Server-Sent Events (`text/event-stream`) framing for the Agent API's turn
 * streams: the `framing` config of `createResponse` and `streamResponse`
 * (see `StreamFraming` in core/protocol-rest).
 *
 * Each event becomes one `AgentStreamEvent`, `{ event, data }`, with `data`
 * parsed as JSON. Comments (the `:keepalive` heartbeat) carry no event. The
 * stream ends after `response.completed` or `response.failed`, where the
 * server closes it. An event whose data is not JSON fails with the SDK's
 * parse error.
 */

import type { CollectedBody, StreamFraming } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import * as Sse from "effect/encoding/Sse";
import * as Stream from "effect/Stream";

const TERMINAL: ReadonlySet<string> = new Set(["response.completed", "response.failed"]);

const isEventStream = (contentType: string | undefined): boolean =>
  (contentType?.split(";")[0] ?? "").trim().toLowerCase() === "text/event-stream";

/** The event as a frame, or `undefined` when its data is not JSON. */
const frame = (event: Sse.Event): { readonly json: unknown } | undefined => {
  try {
    return { json: { event: event.event, data: JSON.parse(event.data) } };
  } catch {
    return undefined;
  }
};

/** Parse `text`, an SSE body read whole, into its events. */
const parseAll = (text: string): Sse.Event[] | Sse.SseError => {
  const events: Sse.Event[] = [];
  const parser = Sse.makeParser((event) => {
    if (event._tag === "Event") events.push(event);
  });
  return parser.feed(text) ?? events;
};

export const sse: StreamFraming = {
  collect: (text, contentType): CollectedBody | undefined => {
    if (!isEventStream(contentType)) return undefined;
    const events = parseAll(text);
    if (!Array.isArray(events)) return { json: undefined, nonJson: true };
    const items: unknown[] = [];
    for (const event of events) {
      const parsed = frame(event);
      if (parsed === undefined) return { json: undefined, nonJson: true };
      items.push(parsed.json);
    }
    return { json: { items }, nonJson: false };
  },
  stream: (open) =>
    Stream.unwrap(
      Effect.map(open, ({ body, item, invalid }) =>
        Stream.suspend(() => {
          const pending: Sse.Event[] = [];
          const parser = Sse.makeParser((event) => {
            if (event._tag === "Event") pending.push(event);
          });
          return body.pipe(
            Stream.decodeText(),
            Stream.mapEffect((chunk) => {
              const error = parser.feed(chunk);
              return error === undefined
                ? Effect.succeed(pending.splice(0))
                : Effect.fail(invalid(error.message));
            }),
            Stream.flattenIterable,
            Stream.takeUntil((event) => TERMINAL.has(event.event)),
            Stream.mapEffect((event) => {
              const parsed = frame(event);
              return parsed === undefined
                ? Effect.fail(invalid(event.data))
                : item(parsed.json, event.data);
            }),
          );
        }),
      ),
    ),
};
