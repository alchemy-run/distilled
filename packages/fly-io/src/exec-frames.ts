/**
 * Sprites HTTP exec frames: byte 1 starts stdout, 2 starts stderr, 3 is
 * followed by the exit code. Fly sends no length prefix, so an output byte of
 * 1, 2 or 3 reads as a marker.
 */

import type { StreamFraming } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";

const STDOUT = 1;
const STDERR = 2;
const EXIT = 3;

type Chunk =
  | { readonly type: "stdout" | "stderr"; readonly data: string }
  | { readonly type: "exit"; readonly exit_code: number };

const typeOf = (stream: number): "stdout" | "stderr" => (stream === STDERR ? "stderr" : "stdout");

const splitter = () => {
  let current = STDOUT;
  let exitNext = false;
  const decoders = { [STDOUT]: new TextDecoder(), [STDERR]: new TextDecoder() };

  const text = (stream: number, bytes: Uint8Array, out: Chunk[]) => {
    if (bytes.length === 0) return;
    const data = decoders[stream as typeof STDOUT].decode(bytes, { stream: true });
    if (data.length > 0) out.push({ type: typeOf(stream), data });
  };

  const split = (bytes: Uint8Array): Chunk[] => {
    const out: Chunk[] = [];
    let start = 0;
    for (let i = 0; i < bytes.length; i++) {
      const byte = bytes[i]!;
      if (exitNext) {
        out.push({ type: "exit", exit_code: byte });
        exitNext = false;
        start = i + 1;
        continue;
      }
      if (byte === STDOUT || byte === STDERR || byte === EXIT) {
        text(current, bytes.subarray(start, i), out);
        if (byte === EXIT) exitNext = true;
        else current = byte;
        start = i + 1;
      }
    }
    if (!exitNext) text(current, bytes.subarray(start), out);
    return out;
  };

  const rest = (): Chunk[] => {
    const out: Chunk[] = [];
    for (const stream of [STDOUT, STDERR] as const) {
      const data = decoders[stream].decode();
      if (data.length > 0) out.push({ type: typeOf(stream), data });
    }
    return out;
  };

  return { split, rest };
};

export const execFrames: StreamFraming = {
  collect: () => undefined,
  stream: (open) =>
    Stream.unwrap(
      Effect.map(open, ({ body, item }) =>
        Stream.suspend(() => {
          const { split, rest } = splitter();
          return body.pipe(
            Stream.map(split),
            Stream.flattenIterable,
            Stream.concat(Stream.suspend(() => Stream.fromIterable(rest()))),
            Stream.mapEffect((chunk) => item(chunk, "")),
          );
        }),
      ),
    ),
};
