/**
 * Server-Sent Events (`text/event-stream`) framing for REST server-streaming
 * operations: the `framing` config of an `API.makeStreaming` operation (see
 * `StreamFraming` in core/protocol-rest).
 *
 * Each event's `data` is one frame, parsed as JSON and decoded as one
 * element of the output's `items`. Comments (`: keep-alive`) and `retry:`
 * lines carry no frame. An event whose data is not JSON fails with the
 * SDK's parse error. Only programs that call such an operation bundle this
 * module and `effect/Stream`.
 *
 *   framing: T.sse                                   // every event is a frame
 *   framing: Sse.make({ ignore: ["ping"], error: ["error"] })
 *   framing: Sse.make({ envelope: true, last: ["response.completed"] })
 */

import * as Effect from "effect/Effect";
import * as Sse from "effect/encoding/Sse";
import * as Stream from "effect/Stream";
import type { CollectedBody, FramedBody, StreamFraming } from "./protocol-rest.ts";

export interface SseOptions {
  /** A `data` value that ends the stream, e.g. OpenAI's `[DONE]`. */
  readonly done?: string;
  /**
   * Event names after which the stream ends: the event is the last frame,
   * e.g. a run's `response.completed`.
   */
  readonly last?: ReadonlyArray<string>;
  /** Event names that carry no frame, e.g. Anthropic's `ping`. */
  readonly ignore?: ReadonlyArray<string>;
  /**
   * Event names whose data fails the stream, or a plain call that collects
   * it, with the SDK's unknown error, e.g. the
   * `effect/http-api/stream/failure` event of an Effect `HttpApi` server.
   */
  readonly error?: ReadonlyArray<string>;
  /**
   * The frame is the whole event, `{ event, data, id? }` with `data` parsed,
   * for an API whose events are told apart by their name. By default the
   * frame is `data` alone.
   */
  readonly envelope?: boolean;
}

const isEventStream = (contentType: string | undefined): boolean =>
  (contentType?.split(";")[0] ?? "").trim().toLowerCase() === "text/event-stream";

/** The data as JSON, or `undefined` when it is not JSON. */
const parse = (data: string): { readonly json: unknown } | undefined => {
  try {
    return { json: JSON.parse(data) };
  } catch {
    return undefined;
  }
};

/** A parser that collects the events of the chunks it is fed into `pending`. */
const parser = () => {
  const pending: Sse.Event[] = [];
  const p = Sse.makeParser((event) => {
    // A `retry:` line is a reconnect hint; the SDK does not reconnect.
    if (event._tag === "Event") pending.push(event);
  });
  return { pending, feed: (chunk: string) => p.feed(chunk) };
};

/** The SSE framing with `options` (see {@link SseOptions}). */
export const make = (options: SseOptions = {}): StreamFraming => {
  const { done, last = [], ignore = [], error = [], envelope = false } = options;
  const kept = (event: Sse.Event) => !ignore.includes(event.event);
  /** The event's frame, or `undefined` when its data is not JSON. */
  const toFrame = (event: Sse.Event): { readonly json: unknown } | undefined => {
    const parsed = parse(event.data);
    if (parsed === undefined || !envelope) return parsed;
    return {
      json:
        event.id === undefined
          ? { event: event.event, data: parsed.json }
          : { event: event.event, id: event.id, data: parsed.json },
    };
  };
  const frame =
    <Failure>({ item, invalid, error: failure }: FramedBody<Failure>) =>
    (event: Sse.Event): Effect.Effect<unknown, Failure> => {
      if (error.includes(event.event)) {
        return Effect.fail(failure(parse(event.data)?.json, event.data));
      }
      const framed = toFrame(event);
      return framed === undefined
        ? Effect.fail(invalid(event.data))
        : item(framed.json, event.data);
    };
  return {
    mediaType: "text/event-stream",
    collect: (text, contentType): CollectedBody | undefined => {
      if (!isEventStream(contentType)) return undefined;
      const p = parser();
      if (p.feed(text) !== undefined) return { json: undefined, nonJson: true };
      const items: unknown[] = [];
      for (const event of p.pending) {
        if (!kept(event)) continue;
        if (event.data === done) break;
        if (error.includes(event.event)) {
          return {
            json: undefined,
            nonJson: false,
            error: { json: parse(event.data)?.json, text: event.data },
          };
        }
        const framed = toFrame(event);
        if (framed === undefined) return { json: undefined, nonJson: true };
        items.push(framed.json);
        if (last.includes(event.event)) break;
      }
      return { json: { items }, nonJson: false };
    },
    stream: (open) =>
      Stream.unwrap(
        Effect.map(open, (framed) =>
          Stream.suspend(() => {
            const p = parser();
            return framed.body.pipe(
              Stream.decodeText(),
              Stream.mapEffect((chunk) => {
                const failed = p.feed(chunk);
                return failed === undefined
                  ? Effect.succeed(p.pending.splice(0))
                  : Effect.fail(framed.invalid(failed.message));
              }),
              Stream.flattenIterable,
              Stream.filter(kept),
              Stream.takeWhile((event) => event.data !== done),
              Stream.takeUntil((event) => last.includes(event.event)),
              Stream.mapEffect(frame(framed)),
            );
          }),
        ),
      ),
  };
};

/** SSE framing where every event's data is a frame. */
export const sse: StreamFraming = /*@__PURE__*/ make();
