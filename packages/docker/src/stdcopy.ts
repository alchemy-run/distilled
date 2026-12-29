/** Decode Docker's multiplexed (non-TTY) stdcopy byte streams. */

import { DEFAULT_MAX_MESSAGE_BYTES } from "@distilled.cloud/core/max-message-bytes";
import * as Arr from "effect/Array";
import * as Cause from "effect/Cause";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Num from "effect/Number";
import * as Pull from "effect/Pull";
import * as Stream from "effect/Stream";

export interface Frame {
  readonly channel: "stdin" | "stdout" | "stderr";
  readonly bytes: Uint8Array;
}

export class StdCopyError extends Data.TaggedError("DockerStdCopyError")<{
  readonly reason: "InvalidHeader" | "FrameTooLarge" | "TruncatedFrame" | "DaemonError";
}> {}

const stdcopyChannels = ["stdin", "stdout", "stderr"] as const;

/**
 * Read one frame per pull, preserving the source's errors and requirements.
 * Retain only the current upstream batch, eight header bytes and a single
 * payload (at most 16 MiB). A daemon error frame fails without exposing its
 * payload. This decoder is only for multiplexed streams, not raw TTY bytes.
 */
export const decode = <E, R>(
  source: Stream.Stream<Uint8Array, E, R>,
): Stream.Stream<Frame, StdCopyError | E, R> =>
  Stream.transformPull(source, (pull) =>
    Effect.sync(() => {
      const header = new Uint8Array(8);
      const view = new DataView(header.buffer);
      let target = header;
      let offset = 0;
      let type = 0;
      let chunks: ReadonlyArray<Uint8Array> = Arr.empty();
      let chunkIndex = 0;
      let chunkOffset = 0;
      const nextChunks = pull.pipe(
        Pull.catchDone((): Effect.Effect<never, StdCopyError | Cause.Done> =>
          offset !== 0 || target !== header
            ? Effect.fail(new StdCopyError({ reason: "TruncatedFrame" }))
            : Cause.done(),
        ),
      );
      const copy = (chunk: Uint8Array) => {
        const count = Num.min(target.length - offset, chunk.length - chunkOffset);
        target.set(chunk.subarray(chunkOffset, chunkOffset + count), offset);
        offset += count;
        chunkOffset += count;
      };
      const drain = ():
        | Effect.Effect<Arr.NonEmptyReadonlyArray<Frame>, StdCopyError>
        | undefined => {
        for (; chunkIndex < chunks.length; chunkIndex++, chunkOffset = 0) {
          const chunk = chunks[chunkIndex]!;
          if (target === header) {
            copy(chunk);
            if (offset !== header.length) continue;
            type = header[0]!;
            if (type > 3 || header[1] !== 0 || header[2] !== 0 || header[3] !== 0) {
              return Effect.fail(new StdCopyError({ reason: "InvalidHeader" }));
            }
            const size = view.getUint32(4, false);
            if (size > DEFAULT_MAX_MESSAGE_BYTES) {
              return Effect.fail(new StdCopyError({ reason: "FrameTooLarge" }));
            }
            target = new Uint8Array(size);
            offset = 0;
          }
          copy(chunk);
          if (offset !== target.length) continue;
          const bytes = target;
          const channel = stdcopyChannels[type];
          target = header;
          offset = 0;
          // The header already permits only 0-3; type 3 is a daemon error.
          return channel === undefined
            ? Effect.fail(new StdCopyError({ reason: "DaemonError" }))
            : Effect.succeed(Arr.of<Frame>({ channel, bytes }));
        }
      };
      const refill: Pull.Pull<Arr.NonEmptyReadonlyArray<Frame>, StdCopyError | E> = Effect.flatMap(
        nextChunks,
        (batch) => {
          chunks = batch;
          chunkIndex = 0;
          chunkOffset = 0;
          return read;
        },
      );
      const read: Pull.Pull<Arr.NonEmptyReadonlyArray<Frame>, StdCopyError | E> = Effect.suspend(
        () => drain() ?? refill,
      );
      return read;
    }),
  );
