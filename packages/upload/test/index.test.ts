import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import { chunksOf, sizeOf, streamOf } from "../src/index.ts";

const bytes = (n: number) => Uint8Array.from({ length: n }, (_, i) => i % 251);

const chunks = (pieces: ReadonlyArray<Uint8Array>, size: number) =>
  Effect.runPromise(Stream.runCollect(chunksOf(Stream.fromIterable(pieces), size)));

describe("chunksOf", () => {
  test("cuts pieces of any size into chunks of the size, the last one marked", async () => {
    const body = bytes(25);
    const out = await chunks([body.subarray(0, 3), body.subarray(3, 17), body.subarray(17)], 10);
    expect(out.map((c) => [c.index, c.offset, c.bytes.byteLength, c.last])).toEqual([
      [0, 0, 10, false],
      [1, 10, 10, false],
      [2, 20, 5, true],
    ]);
    expect(Uint8Array.from(out.flatMap((c) => [...c.bytes]))).toEqual(body);
  });

  test("marks an exact last chunk as last", async () => {
    const out = await chunks([bytes(20)], 10);
    expect(out.map((c) => [c.offset, c.bytes.byteLength, c.last])).toEqual([
      [0, 10, false],
      [10, 10, true],
    ]);
  });

  test("an empty body is one empty last chunk", async () => {
    const out = await chunks([], 10);
    expect(out.map((c) => [c.index, c.bytes.byteLength, c.last])).toEqual([[0, 0, true]]);
  });
});

describe("sizeOf and streamOf", () => {
  test("knows the size of strings, bytes and Blobs, never of streams", () => {
    expect(sizeOf("héllo")).toBe(6);
    expect(sizeOf(bytes(7))).toBe(7);
    expect(sizeOf(new Blob([bytes(9)]))).toBe(9);
    expect(sizeOf(Stream.make(bytes(1)))).toBeUndefined();
  });

  test("maps a failed read with onError", async () => {
    const error = await Effect.runPromise(
      Stream.runCollect(streamOf(Stream.fail("boom"), (cause) => `read: ${cause}`)).pipe(
        Effect.flip,
      ),
    );
    expect(error).toBe("read: boom");
  });
});
