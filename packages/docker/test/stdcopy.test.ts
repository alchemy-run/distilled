import { DEFAULT_MAX_MESSAGE_BYTES } from "@distilled.cloud/core/max-message-bytes";
import * as StdCopy from "@distilled.cloud/docker/StdCopy";
import * as Bytes from "effect/Bytes";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { expect, it } from "vitest";

const header = (type: number, length: number) => {
  const bytes = new Uint8Array(8);
  bytes[0] = type;
  new DataView(bytes.buffer).setUint32(4, length, false);
  return bytes;
};

const frame = (type: number, payload: Uint8Array) =>
  Bytes.concat([header(type, payload.length), payload]);

it("decodes binary channels across arbitrary splits, empty chunks and repeated subscriptions", async () => {
  const bytes = Bytes.concat([
    frame(1, Uint8Array.of(0, 255, 7)),
    frame(2, Uint8Array.of()),
    frame(0, Uint8Array.of(1)),
  ]);
  const expected = [
    { channel: "stdout", bytes: Uint8Array.of(0, 255, 7) },
    { channel: "stderr", bytes: Uint8Array.of() },
    { channel: "stdin", bytes: Uint8Array.of(1) },
  ];
  for (let index = 0; index <= bytes.length; index++) {
    const decoded = StdCopy.decode(
      Stream.make(bytes.subarray(0, index), Uint8Array.of(), bytes.subarray(index)),
    );
    expect(await Effect.runPromise(Stream.runCollect(decoded))).toEqual(expected);
  }
  const decoded = StdCopy.decode(
    Stream.fromIterable(Array.from(bytes, (byte) => Uint8Array.of(byte))),
  );
  expect(await Effect.runPromise(Stream.runCollect(decoded))).toEqual(expected);
  expect(await Effect.runPromise(Stream.runCollect(decoded))).toEqual(expected);
  expect(await Effect.runPromise(Stream.runCollect(StdCopy.decode(Stream.empty)))).toEqual([]);
});

it("owns partial headers and payloads across pulls that reuse byte storage", async () => {
  const wire = Bytes.concat([
    frame(1, Uint8Array.of(0, 255, 7, 19, 42)),
    frame(2, Uint8Array.of(13, 10, 0)),
  ]);
  for (const buffer of [new Uint8Array(3), Buffer.alloc(3)]) {
    const source = Stream.fromIterable(
      Array.from({ length: Math.ceil(wire.length / buffer.length) }, (_, i) => i * buffer.length),
    ).pipe(
      Stream.rechunk(1),
      Stream.mapEffect((offset) =>
        Effect.sync(() => {
          const length = Math.min(buffer.length, wire.length - offset);
          buffer.set(wire.subarray(offset, offset + length));
          return buffer.subarray(0, length);
        }),
      ),
    );
    const result = await Effect.runPromise(StdCopy.decode(source).pipe(Stream.runCollect));
    buffer.fill(0);
    expect(result).toEqual([
      { channel: "stdout", bytes: Uint8Array.of(0, 255, 7, 19, 42) },
      { channel: "stderr", bytes: Uint8Array.of(13, 10, 0) },
    ]);
  }
});

it("keeps the valid prefix and reports typed framing errors without daemon payloads", async () => {
  const good = frame(1, Uint8Array.of(0, 255, 7));
  const reserved = header(1, 0);
  reserved[1] = 1;
  const cases = [
    [reserved, "InvalidHeader"],
    [header(4, 0), "InvalidHeader"],
    [header(1, DEFAULT_MAX_MESSAGE_BYTES + 1), "FrameTooLarge"],
    [good.subarray(0, 7), "TruncatedFrame"],
    [good.subarray(0, 9), "TruncatedFrame"],
    [frame(3, new TextEncoder().encode("synthetic private payload")), "DaemonError"],
    [frame(3, Uint8Array.of()), "DaemonError"],
  ] as const;
  for (const [bad, reason] of cases) {
    const seen: Array<StdCopy.Frame> = [];
    const error = await Effect.runPromise(
      StdCopy.decode(Stream.make(Bytes.concat([good, bad]))).pipe(
        Stream.runForEach((value) => Effect.sync(() => seen.push(value))),
        Effect.flip,
      ),
    );
    expect(seen).toEqual([{ channel: "stdout", bytes: Uint8Array.of(0, 255, 7) }]);
    expect(error).toBeInstanceOf(StdCopy.StdCopyError);
    expect(error).toMatchObject({ _tag: "DockerStdCopyError", reason });
    expect(JSON.stringify(error)).not.toContain("synthetic private payload");
  }
});

it("accepts the exact frame limit and preserves a typed upstream failure over partial EOF", async () => {
  const payload = new Uint8Array(DEFAULT_MAX_MESSAGE_BYTES);
  payload[payload.length - 1] = 255;
  const result = await Effect.runPromise(
    StdCopy.decode(Stream.make(header(1, payload.length), payload)).pipe(Stream.runCollect),
  );
  expect(result).toHaveLength(1);
  expect(result[0]?.bytes.length).toBe(payload.length);
  expect(result[0]?.bytes[payload.length - 1]).toBe(255);
  const upstream = { _tag: "SyntheticUpstreamError" } as const;
  const source = Stream.make(header(1, 1)).pipe(Stream.concat(Stream.fail(upstream)));
  expect(await Effect.runPromise(StdCopy.decode(source).pipe(Stream.runDrain, Effect.flip))).toBe(
    upstream,
  );
});

it("stops at downstream demand and finalizes a followed source without reading ahead", async () => {
  let nextPulls = 0;
  let finalized = 0;
  const good = frame(1, Uint8Array.of(7));
  // A second malformed frame in the same input chunk is not inspected after take(1).
  const source = Stream.make(Bytes.concat([good, header(1, DEFAULT_MAX_MESSAGE_BYTES + 1)])).pipe(
    Stream.concat(
      Stream.fromEffect(
        Effect.sync(() => {
          nextPulls++;
          return good;
        }),
      ),
    ),
    Stream.ensuring(
      Effect.sync(() => {
        finalized++;
      }),
    ),
  );
  expect(
    await Effect.runPromise(StdCopy.decode(source).pipe(Stream.take(1), Stream.runCollect)),
  ).toEqual([{ channel: "stdout", bytes: Uint8Array.of(7) }]);
  expect({ nextPulls, finalized }).toEqual({ nextPulls: 0, finalized: 1 });
});
