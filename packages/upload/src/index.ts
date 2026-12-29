/**
 * What every SDK that uploads a body in parts needs, whatever the
 * provider's protocol: the body's size when it is known before it is read,
 * its bytes as one stream, and that stream cut into chunks of a fixed size.
 *
 * The protocol stays in each SDK: S3 sends its parts in parallel as
 * `UploadPart` calls, Google sends its chunks one by one to a resumable
 * session.
 */

import * as Stream from "effect/Stream";

/** A body to upload. A stream is read once. */
export type UploadBody =
  | string
  | Uint8Array<ArrayBufferLike>
  | ArrayBuffer
  | globalThis.Blob
  | ReadableStream<Uint8Array<ArrayBufferLike>>
  | Stream.Stream<Uint8Array<ArrayBufferLike>, unknown>;

/** The body's size in bytes, when it is known before it is read. */
export const sizeOf = (body: UploadBody): number | undefined => {
  if (typeof body === "string") return new TextEncoder().encode(body).byteLength;
  if (body instanceof Uint8Array || body instanceof ArrayBuffer) return body.byteLength;
  if (typeof globalThis.Blob !== "undefined" && body instanceof globalThis.Blob) return body.size;
  return undefined;
};

/**
 * The body as a stream of bytes, read once. A failure to read it (a stream
 * that fails, a Blob that can't be read) becomes `onError(cause)`.
 */
export const streamOf = <E>(
  body: UploadBody,
  onError: (cause: unknown) => E,
): Stream.Stream<Uint8Array, E> => {
  if (typeof body === "string") return Stream.make(new TextEncoder().encode(body));
  if (body instanceof Uint8Array) return Stream.make(body);
  if (body instanceof ArrayBuffer) return Stream.make(new Uint8Array(body));
  if (body instanceof ReadableStream) {
    return Stream.fromReadableStream({ evaluate: () => body, onError });
  }
  if (Stream.isStream(body)) return Stream.mapError(body, onError);
  return Stream.fromReadableStream({ evaluate: () => body.stream(), onError });
};

/** One chunk of a body. */
export interface Chunk {
  /** Its position, from 0. */
  readonly index: number;
  /** Its first byte's offset in the body. */
  readonly offset: number;
  readonly bytes: Uint8Array;
  /** It ends the body. */
  readonly last: boolean;
}

const concat = (pieces: ReadonlyArray<Uint8Array>, size: number): Uint8Array => {
  if (pieces.length === 1 && pieces[0]!.byteLength === size) return pieces[0]!;
  const out = new Uint8Array(size);
  let offset = 0;
  for (const piece of pieces) {
    out.set(piece, offset);
    offset += piece.byteLength;
  }
  return out;
};

/**
 * `stream` cut into chunks of exactly `size` bytes (the last can be
 * smaller). A chunk is held back until the next one starts, so the last
 * chunk is known to be last. Each chunk's bytes are copied once, so memory
 * stays about two chunks whatever the pieces the stream delivers. An empty
 * stream is one empty last chunk. A stream that fails has no last chunk:
 * the chunks fail with its error.
 */
export const chunksOf = <E, R>(
  stream: Stream.Stream<Uint8Array, E, R>,
  size: number,
): Stream.Stream<Chunk, E, R> => {
  interface State {
    pieces: Uint8Array[];
    filled: number;
    held: Uint8Array | undefined;
    count: number;
  }
  const chunk = (state: State, bytes: Uint8Array, last: boolean): Chunk => {
    const index = state.count++;
    return { index, offset: index * size, bytes, last };
  };
  const emitHeld = (state: State, out: Chunk[]) => {
    if (state.held !== undefined) out.push(chunk(state, state.held, false));
  };
  const lastChunks = (state: State): Chunk[] => {
    const out: Chunk[] = [];
    if (state.filled > 0) {
      emitHeld(state, out);
      out.push(chunk(state, concat(state.pieces, state.filled), true));
    } else {
      out.push(chunk(state, state.held ?? new Uint8Array(0), true));
    }
    return out;
  };
  return Stream.mapAccum(
    Stream.concat(stream, Stream.succeed(undefined)),
    (): State => ({ pieces: [], filled: 0, held: undefined, count: 0 }),
    (state, piece) => {
      if (piece === undefined) return [state, lastChunks(state)];
      const out: Chunk[] = [];
      let rest = piece;
      while (rest.byteLength > 0) {
        const take = Math.min(size - state.filled, rest.byteLength);
        state.pieces.push(rest.subarray(0, take));
        state.filled += take;
        rest = rest.subarray(take);
        if (state.filled === size) {
          emitHeld(state, out);
          state.held = concat(state.pieces, size);
          state.pieces = [];
          state.filled = 0;
        }
      }
      return [state, out];
    },
  );
};
