import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Result from "effect/Result";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { expect, test } from "vitest";
import * as Duplex from "../src/duplex.ts";
import * as S from "../src/schema-lite.ts";

/** A connection over a stream pair, as a caller would hand one in. */
const connect = Effect.gen(function* () {
  const inbound = new TransformStream<Uint8Array, Uint8Array>();
  const sent: string[] = [];
  const socket = yield* Socket.fromTransformStream(
    Effect.succeed({
      readable: inbound.readable,
      writable: new WritableStream<Uint8Array>({
        write: (chunk) => void sent.push(new TextDecoder().decode(chunk)),
      }),
    }),
  );
  const connection = yield* Duplex.open<string>({
    events: [{ type: "said", input: S.Struct({ text: S.String }) }],
    wire: Duplex.jsonRpc({ onUnreadable: () => "unreadable" }),
    transport: yield* Duplex.lineTransport(socket, {
      onError: (error) => error.reason._tag,
      onTooLong: () => "too long",
    }),
    onInvalid: () => "invalid",
    onClosed: () => "closed",
    onOverflow: () => "overflow",
  });
  const peer = inbound.writable.getWriter();
  return {
    connection,
    sent,
    peer,
    say: (bytes: Uint8Array | string) =>
      Effect.promise(() =>
        peer.write(typeof bytes === "string" ? new TextEncoder().encode(bytes) : bytes),
      ),
  };
});

const run = <A, E>(effect: Effect.Effect<A, E, any>) =>
  Effect.runPromise(effect.pipe(Effect.scoped, Effect.timeout("4 seconds")) as Effect.Effect<A, E>);

const said = (text: string) => JSON.stringify({ jsonrpc: "2.0", method: "said", params: { text } });

test("lines arrive whole, however the bytes are cut, until a clean end", () =>
  run(
    Effect.gen(function* () {
      const { connection, peer, say } = yield* connect;
      const reader = yield* Effect.forkChild(Stream.runCollect(connection.events("said")));
      const bytes = new TextEncoder().encode(`${said("héllo ✓")}\r\n\n${said("two")}\n`);
      for (const byte of bytes) yield* say(new Uint8Array([byte]));
      yield* say(`${said("three")}\n${said("four")}\n${said("no newline at the end")}`);
      yield* Effect.promise(() => peer.close());
      expect(yield* Fiber.join(reader)).toEqual(
        ["héllo ✓", "two", "three", "four", "no newline at the end"].map((text) =>
          Result.succeed({ text }),
        ),
      );
    }),
  ));

test("each message is sent as one line, and a request gets its reply", () =>
  run(
    Effect.gen(function* () {
      const { connection, sent, say } = yield* connect;
      yield* connection.notify("note", { text: "a\nb" });
      expect(sent.join("")).toBe('{"jsonrpc":"2.0","method":"note","params":{"text":"a\\nb"}}\n');
      const reply = yield* Effect.forkChild(connection.request("ask", null));
      yield* say('{"jsonrpc":"2.0","id":1,"result":{"ok":true}}\n');
      expect(yield* Fiber.join(reply)).toEqual({ _tag: "Success", value: { ok: true } });
    }),
  ));

test("a broken connection fails what waits, and a clean end closes it", () =>
  run(
    Effect.gen(function* () {
      for (const [end, failure] of [
        [(peer: WritableStreamDefaultWriter) => peer.abort(new Error("reset")), "SocketReadError"],
        [(peer: WritableStreamDefaultWriter) => peer.close(), "closed"],
      ] as const) {
        const { connection, peer } = yield* connect;
        const reply = yield* Effect.forkChild(Effect.flip(connection.request("ask", null)));
        yield* Effect.sleep(10);
        yield* Effect.promise(() => end(peer));
        expect(yield* Fiber.join(reply)).toBe(failure);
      }
    }),
  ));
