import * as Cause from "effect/Cause";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Logger from "effect/Logger";
import * as Queue from "effect/Queue";
import * as Rpc from "effect/rpc/Rpc";
import * as RpcGroup from "effect/rpc/RpcGroup";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import * as Duplex from "../src/duplex.ts";

class PeerError extends Schema.TaggedError<PeerError>()("PeerError", {
  reason: Schema.String,
}) {}

const Refusal = Schema.Struct({ code: Schema.Number, message: Schema.String });

const protocol = {
  requests: RpcGroup.make(
    Rpc.make("session/new", {
      payload: { cwd: Schema.String, name: Schema.optional(Schema.String) },
      success: Schema.Struct({ sessionId: Schema.String }),
    }),
    Rpc.make("session/prompt", {
      payload: { text: Schema.String },
      success: Schema.Struct({ stopReason: Schema.String }),
      error: Refusal,
    }),
    Rpc.make("session/close"),
    Rpc.make("not/json", { payload: { bytes: Schema.Uint8Array } }),
  ),
  notifications: RpcGroup.make(
    Rpc.make("session/cancel", { payload: { sessionId: Schema.String } }),
  ),
  events: RpcGroup.make(Rpc.make("session/update", { payload: { text: Schema.String } })),
  asks: RpcGroup.make(
    Rpc.make("session/request_permission", {
      payload: { tool: Schema.String },
      success: Schema.Struct({ optionId: Schema.String }),
      error: Refusal,
    }),
    Rpc.make("fs/read", { payload: { path: Schema.String }, success: Schema.String }),
  ),
};

/** The other side: plain JSON in and out. */
const connectPeer = Effect.fn(function* (
  options: {
    readonly handlers?: Duplex.Handlers<RpcGroup.Rpcs<typeof protocol.asks>>;
    readonly eventBuffer?: number;
    readonly closeOnOverflow?: boolean;
  } = {},
) {
  const sent = yield* Queue.unbounded<string>();
  const inbox = yield* Queue.unbounded<string, PeerError | Cause.Done>();
  let closes = 0;
  const connection = yield* Duplex.open({
    protocol,
    wire: Duplex.jsonRpc({ onUnreadable: () => new PeerError({ reason: "unreadable" }) }),
    transport: {
      pull: Effect.map(Queue.take(inbox), (frame) => [frame]),
      write: (frame) => Effect.asVoid(Queue.offer(sent, String(frame))),
      close: Effect.sync(() => {
        closes += 1;
      }),
    },
    onInvalid: ({ method }) => new PeerError({ reason: `invalid ${method}` }),
    onClosed: () => new PeerError({ reason: "closed" }),
    onOverflow: (method) => new PeerError({ reason: `overflow ${method}` }),
    ...options,
  });
  return {
    connection,
    /** The next message we sent. */
    next: Effect.map(Queue.take(sent), (text) => JSON.parse(text)),
    say: (message: object) =>
      Queue.offer(inbox, JSON.stringify({ jsonrpc: "2.0", ...message })).pipe(Effect.asVoid),
    sayText: (text: string) => Effect.asVoid(Queue.offer(inbox, text)),
    hangUp: Effect.asVoid(Queue.end(inbox)),
    drop: (reason: string) => Effect.asVoid(Queue.fail(inbox, new PeerError({ reason }))),
    closes: () => closes,
  };
});

const run = <A, E>(effect: Effect.Effect<A, E, never>) =>
  Effect.runPromise(effect.pipe(Effect.timeout("5 seconds")));

const scoped = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  run(Effect.scoped(effect) as Effect.Effect<A, E, never>);

describe("messages", () => {
  test("a request gets the reply with its id, in any order", () =>
    scoped(
      Effect.gen(function* () {
        const { connection, next, say } = yield* connectPeer();
        const first = yield* Effect.forkChild(
          connection.request("session/new", { cwd: "/a", name: undefined }),
        );
        const one = yield* next;
        const second = yield* Effect.forkChild(connection.request("session/new", { cwd: "/b" }));
        const two = yield* next;
        expect([one, two]).toEqual([
          { jsonrpc: "2.0", id: 1, method: "session/new", params: { cwd: "/a" } },
          { jsonrpc: "2.0", id: 2, method: "session/new", params: { cwd: "/b" } },
        ]);
        yield* say({ id: two.id, result: { sessionId: "b" } });
        yield* say({ id: one.id, result: { sessionId: "a" } });
        expect(yield* Fiber.join(first)).toEqual({ sessionId: "a" });
        expect(yield* Fiber.join(second)).toEqual({ sessionId: "b" });
      }),
    ));

  test("a request with no result accepts any result", () =>
    scoped(
      Effect.gen(function* () {
        const { connection, next, say } = yield* connectPeer();
        const fiber = yield* Effect.forkChild(connection.request("session/close", undefined));
        const sent = yield* next;
        expect(sent).toEqual({ jsonrpc: "2.0", id: 1, method: "session/close" });
        yield* say({ id: sent.id, result: { ignored: true } });
        expect(yield* Fiber.join(fiber)).toBeUndefined();
      }),
    ));

  test("a refusal is the request's typed error", () =>
    scoped(
      Effect.gen(function* () {
        const { connection, next, say } = yield* connectPeer();
        const fiber = yield* Effect.forkChild(
          Effect.flip(connection.request("session/prompt", { text: "hi" })),
        );
        yield* say({ id: (yield* next).id, error: { code: -32000, message: "log in" } });
        expect(yield* Fiber.join(fiber)).toEqual({
          code: -32000,
          message: "log in",
        });
      }),
    ));

  test("a notification carries no id and waits for nothing", () =>
    scoped(
      Effect.gen(function* () {
        const { connection, next } = yield* connectPeer();
        yield* connection.notify("session/cancel", { sessionId: "s1" });
        expect(yield* next).toEqual({
          jsonrpc: "2.0",
          method: "session/cancel",
          params: { sessionId: "s1" },
        });
      }),
    ));

  test("events that arrive before anyone reads are kept, in order", () =>
    scoped(
      Effect.gen(function* () {
        const { connection, say, hangUp } = yield* connectPeer();
        yield* say({ method: "session/update", params: { text: "one" } });
        yield* say({ method: "not/ours", params: {} });
        yield* say({ method: "session/update", params: { text: "two" } });
        yield* hangUp;
        yield* Effect.sleep(20);
        expect(yield* Stream.runCollect(connection.events("session/update"))).toEqual([
          { text: "one" },
          { text: "two" },
        ]);
      }),
    ));
});

describe("asks", () => {
  test("the handler's result is the answer, and its error is a refusal", () =>
    scoped(
      Effect.gen(function* () {
        const { next, say } = yield* connectPeer({
          handlers: {
            "session/request_permission": ({ tool }) =>
              tool === "rm"
                ? Effect.fail({ code: -32001, message: "denied" })
                : Effect.succeed({ optionId: `allow-${tool}` }),
          },
        });
        yield* say({ id: "a", method: "session/request_permission", params: { tool: "ls" } });
        expect(yield* next).toEqual({ jsonrpc: "2.0", id: "a", result: { optionId: "allow-ls" } });
        yield* say({ id: "b", method: "session/request_permission", params: { tool: "rm" } });
        expect(yield* next).toEqual({
          jsonrpc: "2.0",
          id: "b",
          error: { code: -32001, message: "denied" },
        });
      }),
    ));

  test("no handler, a bad payload and a crash each get their JSON-RPC code", async () => {
    const logged: unknown[] = [];
    const logger = Logger.make(({ message }) => logged.push(message));
    await scoped(
      Effect.gen(function* () {
        const { connection, next, say } = yield* connectPeer({
          handlers: {
            "session/request_permission": () => {
              throw new Error("secret detail");
            },
          },
        });
        yield* say({ id: 1, method: "fs/read", params: { path: "/a" } });
        expect((yield* next).error).toEqual({ code: -32601, message: "Method not found" });
        yield* say({ id: 2, method: "session/request_permission", params: { tool: 1 } });
        expect((yield* next).error.code).toBe(-32602);
        yield* say({ id: 3, method: "session/request_permission", params: { tool: "ls" } });
        expect((yield* next).error).toEqual({ code: -32603, message: "Internal error" });
        yield* connection.notify("session/cancel", { sessionId: "still open" });
        expect((yield* next).method).toBe("session/cancel");
      }).pipe(Effect.provide(Logger.layer([logger]))),
    );
    expect(logged).toEqual([
      ["The handler of session/request_permission crashed", new Error("secret detail")],
    ]);
  });

  test("a slow handler holds up nothing else", () =>
    scoped(
      Effect.gen(function* () {
        const gate = yield* Deferred.make<void>();
        const { connection, next, say } = yield* connectPeer({
          handlers: {
            "session/request_permission": () =>
              Effect.as(Deferred.await(gate), { optionId: "late" }),
            "fs/read": ({ path }) => Effect.succeed(path),
          },
        });
        yield* say({ id: "slow", method: "session/request_permission", params: { tool: "ls" } });
        yield* say({ id: "fast", method: "fs/read", params: { path: "/a" } });
        expect(yield* next).toEqual({ jsonrpc: "2.0", id: "fast", result: "/a" });
        const fiber = yield* Effect.forkChild(connection.request("session/new", { cwd: "/" }));
        yield* say({ id: (yield* next).id, result: { sessionId: "s" } });
        expect(yield* Fiber.join(fiber)).toEqual({ sessionId: "s" });
        yield* Deferred.succeed(gate, undefined);
        expect((yield* next).id).toBe("slow");
      }),
    ));

  test("the connection ending interrupts a running handler", () =>
    scoped(
      Effect.gen(function* () {
        const started = yield* Deferred.make<void>();
        const stopped = yield* Deferred.make<void>();
        const { say, hangUp } = yield* connectPeer({
          handlers: {
            "session/request_permission": () =>
              Deferred.succeed(started, undefined).pipe(
                Effect.andThen(Effect.never),
                Effect.onInterrupt(() => Deferred.succeed(stopped, undefined)),
              ),
          },
        });
        yield* say({ id: 1, method: "session/request_permission", params: { tool: "ls" } });
        yield* Deferred.await(started);
        yield* hangUp;
        yield* Deferred.await(stopped);
      }),
    ));
});

describe("failures are typed", () => {
  test("a reply that does not match its schema", () =>
    scoped(
      Effect.gen(function* () {
        const { connection, next, say } = yield* connectPeer();
        const fiber = yield* Effect.forkChild(
          Effect.flip(connection.request("session/new", { cwd: "/" })),
        );
        yield* say({ id: (yield* next).id, result: { sessionId: 1 } });
        expect(yield* Fiber.join(fiber)).toEqual(new PeerError({ reason: "invalid session/new" }));
      }),
    ));

  test("a payload that does not match its schema is not sent", () =>
    scoped(
      Effect.gen(function* () {
        const { connection } = yield* connectPeer();
        const error = yield* Effect.flip(connection.request("session/new", { cwd: 1 as never }));
        expect(error).toEqual(new PeerError({ reason: "invalid session/new" }));
        expect(
          yield* Effect.flip(connection.request("not/json", { bytes: new Uint8Array([1]) })),
        ).toEqual(new PeerError({ reason: "invalid not/json" }));
      }),
    ));

  test("an event that does not match its schema fails its stream only", () =>
    scoped(
      Effect.gen(function* () {
        const { connection, next, say } = yield* connectPeer();
        yield* say({ method: "session/update", params: { text: 1 } });
        const error = yield* Effect.flip(Stream.runDrain(connection.events("session/update")));
        expect(error).toEqual(new PeerError({ reason: "invalid session/update" }));
        yield* connection.notify("session/cancel", { sessionId: "still open" });
        expect((yield* next).method).toBe("session/cancel");
      }),
    ));

  test("an unreadable frame fails the waiting requests and keeps the connection", () =>
    scoped(
      Effect.gen(function* () {
        const { connection, next, say, sayText } = yield* connectPeer();
        const fiber = yield* Effect.forkChild(
          Effect.flip(connection.request("session/new", { cwd: "/" })),
        );
        yield* next;
        yield* sayText("{oops");
        expect(yield* Fiber.join(fiber)).toEqual(new PeerError({ reason: "unreadable" }));
        const again = yield* Effect.forkChild(connection.request("session/new", { cwd: "/" }));
        yield* say({ id: (yield* next).id, result: { sessionId: "s" } });
        expect(yield* Fiber.join(again)).toEqual({ sessionId: "s" });
      }),
    ));

  test("a dropped connection fails waiting requests, event streams and later calls", () =>
    scoped(
      Effect.gen(function* () {
        const { connection, next, drop, closes } = yield* connectPeer();
        const fiber = yield* Effect.forkChild(
          Effect.flip(connection.request("session/new", { cwd: "/" })),
        );
        yield* next;
        yield* drop("network");
        const dropped = new PeerError({ reason: "network" });
        expect(yield* Fiber.join(fiber)).toEqual(dropped);
        expect(yield* Effect.flip(Stream.runDrain(connection.events("session/update")))).toEqual(
          dropped,
        );
        expect(yield* Effect.flip(connection.request("session/new", { cwd: "/" }))).toEqual(
          dropped,
        );
        expect(yield* Effect.flip(connection.notify("session/cancel", { sessionId: "s" }))).toEqual(
          dropped,
        );
        expect(closes()).toBe(1);
      }),
    ));

  test("a clean close ends event streams and fails waiting requests", () =>
    scoped(
      Effect.gen(function* () {
        const { connection, next, hangUp } = yield* connectPeer();
        const fiber = yield* Effect.forkChild(
          Effect.flip(connection.request("session/new", { cwd: "/" })),
        );
        yield* next;
        yield* hangUp;
        expect(yield* Fiber.join(fiber)).toEqual(new PeerError({ reason: "closed" }));
        yield* Stream.runDrain(connection.events("session/update"));
      }),
    ));

  test("a call after the scope closed fails", () =>
    run(
      Effect.gen(function* () {
        const { connection, closes } = yield* Effect.scoped(connectPeer());
        const error = yield* Effect.flip(connection.request("session/new", { cwd: "/" }));
        expect(error).toEqual(new PeerError({ reason: "closed" }));
        expect(closes()).toBe(1);
      }) as Effect.Effect<void>,
    ));

  test("an overflow fails the unread stream, and ends the connection only when asked", () =>
    scoped(
      Effect.gen(function* () {
        for (const closeOnOverflow of [false, true]) {
          const { connection, say, closes } = yield* connectPeer({
            eventBuffer: 2,
            closeOnOverflow,
          });
          for (const text of ["1", "2", "3"])
            yield* say({ method: "session/update", params: { text } });
          yield* Effect.sleep(20);
          const error = yield* Effect.flip(Stream.runDrain(connection.events("session/update")));
          expect(error).toEqual(new PeerError({ reason: "overflow session/update" }));
          expect(closes()).toBe(closeOnOverflow ? 1 : 0);
        }
      }),
    ));

  test("an interrupted request ignores its late reply", () =>
    scoped(
      Effect.gen(function* () {
        const { connection, next, say } = yield* connectPeer();
        const timedOut = yield* connection
          .request("session/new", { cwd: "/" })
          .pipe(Effect.timeoutOption("20 millis"));
        expect(timedOut._tag).toBe("None");
        yield* say({ id: (yield* next).id, result: { sessionId: "late" } });
        const fiber = yield* Effect.forkChild(connection.request("session/new", { cwd: "/" }));
        yield* say({ id: (yield* next).id, result: { sessionId: "s" } });
        expect(yield* Fiber.join(fiber)).toEqual({ sessionId: "s" });
      }),
    ));
});
