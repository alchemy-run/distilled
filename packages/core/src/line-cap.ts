/**
 * A size limit for the line a line-framed stream is still reading (NDJSON,
 * the duplex line transport). `Stream.splitLines` holds a line until its line
 * feed arrives, so a peer that never sends one makes it hold everything.
 *
 * The limit is the `MaxMessageBytes` layer, else `DEFAULT_MAX_MESSAGE_BYTES`
 * (see core/max-message-bytes).
 */

import type * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import * as MaxMessageBytes from "./max-message-bytes.ts";

const LINE_FEED = 0x0a;

/**
 * `bytes` unchanged, failing with `tooLong(message)` once a line that goes on
 * past its chunk is longer than the limit in `context`, or when that limit is
 * not a positive whole number.
 */
export const capLines =
  <R0, E2>(context: Context.Context<R0>, tooLong: (message: string) => E2) =>
  <E, R>(bytes: Stream.Stream<Uint8Array, E, R>): Stream.Stream<Uint8Array, E | E2, R> => {
    const limit = MaxMessageBytes.resolve(context, undefined);
    if (typeof limit !== "number") return Stream.fail(tooLong(limit.invalid));
    return Stream.suspend(() => {
      let pending = 0;
      return Stream.mapEffect(bytes, (chunk) => {
        const first = chunk.indexOf(LINE_FEED);
        const held = pending + (first === -1 ? chunk.byteLength : first);
        pending = first === -1 ? held : chunk.byteLength - chunk.lastIndexOf(LINE_FEED) - 1;
        return held > limit || pending > limit
          ? Effect.fail(tooLong(`a line is over the ${limit}-byte limit (maxMessageBytes)`))
          : Effect.succeed(chunk);
      });
    });
  };
