import type { Read } from "@distilled.cloud/core/upgrade";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Headers from "effect/http/Headers";
import * as Stream from "effect/Stream";
import { expect, test } from "vitest";
import { stdcopy } from "../src/stdcopy.ts";

const frame = (stream: number, text: string) => {
  const header = Buffer.alloc(8);
  header[0] = stream;
  header.writeUInt32BE(text.length, 4);
  return Buffer.concat([header, Buffer.from(text)]);
};

/** What `stdcopy` reads from `chunks`, and why it stopped. */
const run = (chunks: ReadonlyArray<Uint8Array>, type = "multiplexed-stream") => {
  let at = 0;
  const read: Read<Uint8Array> = Effect.suspend(() =>
    at < chunks.length ? Effect.succeed([chunks[at++]!] as const) : Cause.done(),
  );
  const seen = { stdout: "", stderr: "", error: undefined as string | undefined };
  const headers = Headers.fromInput({ "content-type": `application/vnd.docker.${type}` });
  return Stream.fromPull(Effect.succeed(stdcopy(read, headers))).pipe(
    Stream.runForEach((o) => Effect.sync(() => (seen[o.stream] += Buffer.from(o.data).toString()))),
    Effect.catch((error) => Effect.sync(() => (seen.error = error.message))),
    Effect.as(seen),
    Effect.runPromise,
  );
};

const both = Buffer.concat([frame(1, "out"), frame(1, ""), frame(2, "err")]);

test.each([
  ["at once", [both]],
  ["byte by byte", [...both].map((byte) => Buffer.of(byte))],
])("splits frames that arrive %s", async (_, chunks) => {
  expect(await run(chunks)).toEqual({ stdout: "out", stderr: "err", error: undefined });
});

test("a TTY's bytes are stdout as they are", async () => {
  expect(await run([both], "raw-stream")).toMatchObject({ stdout: both.toString(), stderr: "" });
});

test("an error of the daemon fails the output after what came before it", async () => {
  const chunks = [Buffer.concat([frame(1, "ok"), frame(3, "disk full"), frame(1, "no")])];
  expect(await run(chunks)).toMatchObject({ stdout: "ok", error: "disk full" });
});

test("an end inside a frame is an error", async () => {
  const { error } = await run([frame(1, "cut off").subarray(0, 10)]);
  expect(error).toBe("the output ended inside a frame");
});
