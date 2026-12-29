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
      let headerOffset = 0;
      let payload: Uint8Array | undefined;
      let payloadOffset = 0;
      let type = 0;
      let chunks: ReadonlyArray<Uint8Array> = Arr.empty();
      let chunkIndex = 0;
      let chunkOffset = 0;
      const nextChunks = pull.pipe(
        Pull.catchDone((): Effect.Effect<never, StdCopyError | Cause.Done> =>
          headerOffset !== 0 || payload !== undefined
            ? Effect.fail(new StdCopyError({ reason: "TruncatedFrame" }))
            : Cause.done(),
        ),
      );
      return Effect.gen(function* () {
        while (true) {
          if (payload !== undefined && payloadOffset === payload.length) {
            const bytes = payload;
            payload = undefined;
            payloadOffset = 0;
            const channel = stdcopyChannels[type];
            // The header already permits only 0-3; type 3 is a daemon error.
            if (channel === undefined) return yield* new StdCopyError({ reason: "DaemonError" });
            return Arr.of<Frame>({ channel, bytes });
          }
          if (chunkIndex >= chunks.length) {
            chunks = yield* nextChunks;
            chunkIndex = 0;
            chunkOffset = 0;
          }
          const chunk = chunks[chunkIndex]!;
          if (chunkOffset >= chunk.length) {
            chunkIndex++;
            chunkOffset = 0;
            continue;
          }
          if (payload === undefined) {
            const count = Num.min(header.length - headerOffset, chunk.length - chunkOffset);
            header.set(chunk.subarray(chunkOffset, chunkOffset + count), headerOffset);
            headerOffset += count;
            chunkOffset += count;
            if (headerOffset !== header.length) continue;
            type = header[0]!;
            if (type > 3 || header[1] !== 0 || header[2] !== 0 || header[3] !== 0) {
              return yield* new StdCopyError({ reason: "InvalidHeader" });
            }
            const size = new DataView(header.buffer).getUint32(4, false);
            if (size > DEFAULT_MAX_MESSAGE_BYTES) {
              return yield* new StdCopyError({ reason: "FrameTooLarge" });
            }
            payload = new Uint8Array(size);
            headerOffset = 0;
          } else {
            const count = Num.min(payload.length - payloadOffset, chunk.length - chunkOffset);
            payload.set(chunk.subarray(chunkOffset, chunkOffset + count), payloadOffset);
            payloadOffset += count;
            chunkOffset += count;
          }
        }
      });
    }),
  );
