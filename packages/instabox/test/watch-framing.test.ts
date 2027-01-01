import type { FramedBody } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import * as Stream from "effect/Stream";
import { expect, test } from "vitest";
import { desktopWatchSse } from "../src/watch-framing.ts";

const encoder = new TextEncoder();
const frameError = new Error("Invalid desktop event");
const frame = (body: Stream.Stream<Uint8Array, Error>) =>
  desktopWatchSse.stream(
    Effect.succeed({
      body,
      item: Effect.succeed,
      invalid: () => frameError,
      error: () => frameError,
    } satisfies FramedBody<Error>),
  );
const record = (name: string, data: unknown) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
const status = { installed: true, running: true };
const stale = { message: "heartbeat ✨ stale" };

test.each([
  "event: end\n\n",
  "event: end\ndata:\n\n",
  "event: end\ndata: not-json\n\n",
  record("end", { future: true }),
])("terminates a held stream by the end event name, without inventing an item", async (end) => {
  let finalized = 0;
  const chunks = Array.from(
    encoder.encode(
      ": comment\nretry: 500\nid: example\n" +
        record("status", status) +
        record("stale", stale) +
        end +
        record("unexpected", { future: true }),
    ),
    (byte) => Uint8Array.of(byte),
  );
  const body = Stream.concat(Stream.fromIterable(chunks), Stream.never).pipe(
    Stream.ensuring(
      Effect.sync(() => {
        finalized++;
      }),
    ),
  );
  const items = await Effect.runPromise(
    Stream.runCollect(frame(body)).pipe(Effect.timeout("2 seconds")),
  );
  expect(items).toEqual([
    { event: "status", data: status, id: "example" },
    { event: "stale", data: stale, id: "example" },
  ]);
  expect(finalized).toBe(1);
});

test("end excludes malformed post-terminal data in the same native parser chunk", async () => {
  const tail = "event: status\ndata: not-json\n\n";
  expect(
    await Effect.runPromise(
      Stream.runCollect(
        frame(Stream.make(encoder.encode(record("status", status) + "event: end\n\n" + tail))),
      ),
    ),
  ).toEqual([{ event: "status", data: status }]);
});

test.each([
  "event: status\ndata: not-json\n\n",
  "event: stale\ndata: 123\n\n",
  record("unexpected", { message: "fixture" }),
])("fails malformed and unexpected events after a valid prefix", async (bad) => {
  const observed: unknown[] = [];
  const body = Stream.make(encoder.encode(record("status", status) + bad));
  const result = await Effect.runPromise(
    Effect.result(Stream.runForEach(frame(body), (item) => Effect.sync(() => observed.push(item)))),
  );
  expect(observed).toEqual([{ event: "status", data: status }]);
  expect(Result.isFailure(result) && result.failure).toBe(frameError);
});

test("pending event cap is native and preserves previously parsed items", async () => {
  const observed: unknown[] = [];
  const large = encoder.encode("x".repeat(512 * 1024));
  const body = Stream.fromIterable([
    encoder.encode(record("status", status) + "event: status\ndata: "),
    ...Array.from({ length: 21 }, () => large),
  ]);
  const result = await Effect.runPromise(
    Effect.result(Stream.runForEach(frame(body), (item) => Effect.sync(() => observed.push(item)))),
  );
  expect(observed).toEqual([{ event: "status", data: status }]);
  expect(Result.isFailure(result) && result.failure).toBe(frameError);
});

test("EOF without an end does not reconnect, and consumer cancellation releases the source", async () => {
  let runs = 0;
  let finalized = 0;
  const finite = Stream.unwrap(
    Effect.sync(() => {
      runs++;
      return Stream.make(encoder.encode(record("status", status)));
    }),
  );
  expect(await Effect.runPromise(Stream.runCollect(frame(finite)))).toEqual([
    { event: "status", data: status },
  ]);
  expect(runs).toBe(1);
  const held = Stream.concat(finite, Stream.never).pipe(
    Stream.ensuring(
      Effect.sync(() => {
        finalized++;
      }),
    ),
  );
  expect(await Effect.runPromise(Stream.runCollect(frame(held).pipe(Stream.take(1))))).toHaveLength(
    1,
  );
  expect(runs).toBe(2);
  expect(finalized).toBe(1);
});
