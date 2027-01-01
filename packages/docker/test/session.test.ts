import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import type { Duplex } from "node:stream";
import * as NodeHttpClient from "@effect/platform-node/NodeHttpClient";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import { expect, test } from "vitest";
import { fromApiKey } from "../src/credentials.ts";
import * as Session from "../src/session.ts";

const frame = (stream: number, text: string) => {
  const header = Buffer.alloc(8);
  header[0] = stream;
  header.writeUInt32BE(text.length, 4);
  return Buffer.concat([header, Buffer.from(text)]);
};

const collect = Session.output().pipe(
  Stream.runCollect,
  Effect.map((all) => all.map((o) => [o.stream, Buffer.from(o.data).toString()])),
);

/** Runs `program` in an exec that `peer` serves; no `peer` is a 404. */
const run = async <A, E>(
  program: Effect.Effect<A, E, Session.Session>,
  peer?: (socket: Duplex) => void,
  type = "multiplexed-stream",
) => {
  const server = createServer();
  server.on("upgrade", (_, socket) => {
    if (peer === undefined) {
      const body = '{"message":"No such exec instance: e1"}';
      socket.end(`HTTP/1.1 404 Not Found\r\nContent-Length: ${body.length}\r\n\r\n${body}`);
      return;
    }
    socket.write(
      `HTTP/1.1 101 UPGRADED\r\nContent-Type: application/vnd.docker.${type}\r\nConnection: Upgrade\r\nUpgrade: tcp\r\n\r\n`,
    );
    peer(socket);
  });
  await once(server.listen(0, "127.0.0.1"), "listening");
  const apiBaseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const live = Layer.mergeAll(NodeHttpClient.layerNodeHttp, fromApiKey({ apiBaseUrl }));
  return program
    .pipe(
      Effect.provide(Session.exec({ id: "e1" }).pipe(Layer.provide(live))),
      Effect.result,
      Effect.runPromise,
    )
    .finally(() => server.close());
};

test("writes stdin, closes it, and splits frames that arrive in pieces", async () => {
  const program = Effect.gen(function* () {
    yield* Session.write({ data: "hi" });
    yield* Session.closeStdin();
    const late = yield* Effect.flip(Session.write({ data: "late" }));
    return [late._tag, yield* collect];
  });
  const result = await run(program, (socket) => {
    let stdin = "";
    socket.on("data", (data) => (stdin += data));
    socket.on("end", () => {
      const bytes = Buffer.concat([frame(1, stdin), frame(1, ""), frame(2, "err")]);
      for (const byte of bytes) socket.write(Buffer.of(byte));
      socket.end();
    });
  });
  const [tag, output] = (result as { success: [string, string[][]] }).success;
  expect(tag).toBe("DockerSessionError");
  const text = (name: string) => output.flatMap(([s, data]) => (s === name ? [data] : [])).join("");
  expect([text("stdout"), text("stderr")]).toEqual(["hi", "err"]);
});

test("a TTY's bytes are stdout as they are", async () => {
  const result = await run(collect, (socket) => socket.end("raw"), "raw-stream");
  expect(result).toMatchObject({ success: [["stdout", "raw"]] });
});

test("a connection lost inside a frame is an error", async () => {
  const result = await run(collect, (socket) => socket.end(frame(1, "cut off").subarray(0, 10)));
  expect(result).toMatchObject({ failure: { _tag: "DockerSessionError" } });
});

test("an error of the daemon fails the output after what came before it", async () => {
  const seen: string[] = [];
  const program = Session.output().pipe(
    Stream.runForEach((o) => Effect.sync(() => seen.push(Buffer.from(o.data).toString()))),
  );
  const result = await run(program, (socket) =>
    socket.end(Buffer.concat([frame(1, "ok"), frame(3, "disk full")])),
  );
  expect(seen).toEqual(["ok"]);
  expect(result).toMatchObject({ failure: { _tag: "DockerSessionError", message: "disk full" } });
});

test("a refusal keeps Docker's own error", async () => {
  expect(await run(collect)).toMatchObject({
    failure: { _tag: "NotFound", message: "No such exec instance: e1" },
  });
});
