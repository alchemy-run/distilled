import { type Framing, type Read, UpgradeError } from "@distilled.cloud/core/upgrade";
import * as Arr from "effect/Array";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Pull from "effect/Pull";

/** Output as it arrives. A TTY has one stream, `stdout`. */
export interface ProcessOutput {
  readonly stream: "stdout" | "stderr";
  readonly data: Uint8Array;
}

/** Each frame is `[stream, 0, 0, 0, 4-byte BE size][payload]`. Stream 3 is an error of the daemon. */
export const stdcopy: Framing<ProcessOutput> = (read, headers) => {
  if (!headers["content-type"]?.includes("multiplexed-stream")) {
    return Effect.map(
      read,
      Arr.map((data): ProcessOutput => ({ stream: "stdout", data })),
    );
  }
  const header = new DataView(new ArrayBuffer(8));
  const decoder = new TextDecoder();
  let filled = 0;
  let left = 0;
  let message = "";
  let failed = false;
  const split = (chunk: Uint8Array) => {
    const out: ProcessOutput[] = [];
    for (let at = 0; !failed && at < chunk.length;) {
      if (left === 0) {
        header.setUint8(filled++, chunk[at++]!);
        if (filled === 8) {
          [filled, left] = [0, header.getUint32(4)];
          failed = header.getUint8(0) === 3 && left === 0;
        }
        continue;
      }
      const data = chunk.subarray(at, at + left);
      at += data.length;
      left -= data.length;
      if (header.getUint8(0) === 3) {
        message += decoder.decode(data, { stream: true });
        failed = left === 0;
        continue;
      }
      out.push({ stream: header.getUint8(0) === 2 ? "stderr" : "stdout", data });
    }
    return out;
  };
  const next: Read<ProcessOutput> = Effect.suspend(() =>
    failed
      ? Effect.fail(new UpgradeError({ message }))
      : Effect.flatMap(read, (chunks) => {
          const out = chunks.flatMap(split);
          return Arr.isArrayNonEmpty(out) ? Effect.succeed(out) : next;
        }),
  );
  return Pull.catchDone(next, (): Effect.Effect<never, UpgradeError | Cause.Done> =>
    filled + left === 0
      ? Cause.done()
      : Effect.fail(new UpgradeError({ message: "the output ended inside a frame" })),
  );
};
