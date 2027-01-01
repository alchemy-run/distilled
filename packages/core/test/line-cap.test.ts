import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { expect, test } from "vitest";
import * as Duplex from "../src/duplex.ts";
import * as MaxMessageBytes from "../src/max-message-bytes.ts";
import { ndjson } from "../src/ndjson.ts";

const bytes = (text: string) => new TextEncoder().encode(text);

const lines = (...chunks: ReadonlyArray<string>) =>
  ndjson
    .stream(
      Effect.succeed({
        body: Stream.fromIterable(chunks.map(bytes)),
        item: (json: unknown) => Effect.succeed(json),
        invalid: (text: string) => `invalid: ${text}`,
        error: () => "error",
      }),
    )
    .pipe(Stream.runCollect, Effect.result);

const transportLines = (...chunks: ReadonlyArray<string>) =>
  Effect.gen(function* () {
    const socket = yield* Socket.fromTransformStream(
      Effect.succeed({
        readable: new ReadableStream<Uint8Array>({
          start: (controller) => {
            for (const chunk of chunks) controller.enqueue(bytes(chunk));
            controller.close();
          },
        }),
        writable: new WritableStream<Uint8Array>(),
      }),
    );
    const transport = yield* Duplex.lineTransport(socket, {
      onError: (error) => error.reason._tag,
      onTooLong: (message) => `too long: ${message}`,
    });
    const frames: Array<unknown> = [];
    return yield* transport.pull.pipe(
      Effect.map((pulled) => void frames.push(...pulled)),
      Effect.forever,
      Effect.catchIf(Cause.isDone, () => Effect.succeed(frames)),
      Effect.result,
    );
  }).pipe(Effect.scoped);

const tooLong = "a line is over the 8-byte limit (maxMessageBytes)";

for (const [name, read, failure] of [
  ["NDJSON", lines, `invalid: ${tooLong}`],
  ["the line transport", transportLines, `too long: ${tooLong}`],
] as const) {
  test(`${name} fails once a line passes the MaxMessageBytes layer`, async () => {
    const limit = Effect.provide(MaxMessageBytes.of(8));
    const run = (...chunks: ReadonlyArray<string>) =>
      Effect.runPromise(read(...chunks).pipe(limit) as Effect.Effect<unknown>);

    expect(await run('{"a":1}\n', '{"b":', "2}\n", '{"c":3}')).toMatchObject({
      _tag: "Success",
      success:
        name === "NDJSON" ? [{ a: 1 }, { b: 2 }, { c: 3 }] : ['{"a":1}', '{"b":2}', '{"c":3}'],
    });
    expect(await run('{"a":1}\n{"b', '":2,"', 'c":3}\n')).toMatchObject({
      _tag: "Failure",
      failure,
    });
  });

  test(`${name} reads a long line under the default limit, and refuses a bad limit`, async () => {
    const long = JSON.stringify({ text: "a".repeat(1024 * 1024) });
    expect(await Effect.runPromise(read(`${long}\n`) as Effect.Effect<unknown>)).toMatchObject({
      _tag: "Success",
    });
    expect(
      await Effect.runPromise(
        read("{}\n").pipe(Effect.provide(MaxMessageBytes.of(0))) as Effect.Effect<unknown>,
      ),
    ).toMatchObject({
      _tag: "Failure",
      failure: expect.stringContaining("maxMessageBytes must be a positive whole number, got 0"),
    });
  });
}
