import type * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Logger from "effect/Logger";
import * as Queue from "effect/Queue";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import * as Duplex from "../src/duplex.ts";
import { SensitiveValue } from "../src/protocol-rest.ts";
import * as ResponseValidation from "../src/response-validation.ts";
import * as S from "../src/schema-lite.ts";
import * as T from "../src/trait.ts";
import { applyErrorMatchers } from "../src/trait.ts";

class PeerError extends Schema.TaggedError<PeerError>()("PeerError", {
  reason: Schema.String,
}) {}

class LoginRequired extends applyErrorMatchers(
  Schema.TaggedError<LoginRequired>()("LoginRequired", { message: Schema.String }),
  [{ code: -32000 }],
) {}

class Peer extends Context.Service<Peer, Duplex.Connection<PeerError>>()("DuplexTest/Peer") {}

const protocol: Duplex.Protocol<Peer, PeerError> = {
  connection: Peer,
  refused: ({ code, message }) => new PeerError({ reason: `refused ${code} ${message}` }),
  timedOut: (type) => new PeerError({ reason: `timed out ${type}` }),
};

const newSession = Duplex.request(() => ({
  protocol,
  type: "session/new",
  input: S.Struct({ cwd: S.String, name: S.optional(S.String) }),
  output: S.Struct({ sessionId: S.String }),
  errors: [],
}));
const prompt = Duplex.request(() => ({
  protocol,
  type: "session/prompt",
  input: S.Struct({ text: S.String, apiKey: S.optional(S.String.pipe(SensitiveValue())) }),
  output: S.Struct({ stopReason: S.String.pipe(T.Body("stop_reason")) }),
  errors: [LoginRequired],
}));
const closeSession = Duplex.request(() => ({
  protocol,
  type: "session/close",
  input: S.Struct({}),
  output: S.Struct({}),
  errors: [],
  timeout: "20 millis",
}));
const cancel = Duplex.notify(() => ({
  protocol,
  type: "session/cancel",
  input: S.Struct({ sessionId: S.String }),
}));
const Update = S.Struct({ text: S.String });
const updates = Duplex.events(() => ({ protocol, type: "session/update", input: Update }));

/** The other side: plain JSON in and out. */
const connectPeer = Effect.fn(function* (
  options: {
    readonly handlers?: Duplex.Handlers;
    readonly onEvent?: Duplex.EventHandlers<PeerError>;
    readonly eventBuffer?: number;
    readonly closeOnOverflow?: boolean;
  } = {},
) {
  const sent = yield* Queue.unbounded<string>();
  const inbox = yield* Queue.unbounded<string, PeerError | Cause.Done>();
  let closes = 0;
  const connection = yield* Duplex.open({
    events: [
      { type: "session/update", input: Update },
      { type: "session/title", input: Update },
    ],
    asks: [
      {
        key: "onRequestPermission",
        type: "session/request_permission",
        input: S.Struct({ tool: S.String }),
        output: S.Struct({ optionId: S.String }),
      },
      {
        key: "onReadFile",
        type: "fs/read",
        input: S.Struct({ path: S.String }),
        output: S.Struct({ text: S.String }),
      },
    ],
    wire: Duplex.jsonRpc({ onUnreadable: () => new PeerError({ reason: "unreadable" }) }),
    transport: {
      pull: Effect.map(Queue.take(inbox), (frame) => [frame]),
      write: (frame) => Effect.asVoid(Queue.offer(sent, String(frame))),
      close: Effect.sync(() => {
        closes += 1;
      }),
    },
    onInvalid: ({ type }) => new PeerError({ reason: `invalid ${type}` }),
    onClosed: () => new PeerError({ reason: "closed" }),
    onOverflow: (type) => new PeerError({ reason: `overflow ${type}` }),
    ...options,
  });
  const on = <A, E>(call: Effect.Effect<A, E, Peer>) =>
    Effect.provideService(call, Peer, connection);
  return {
    connection,
    on,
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

const strict = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  scoped(Effect.provide(effect, ResponseValidation.strict));

const scoped = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  run(Effect.scoped(effect) as Effect.Effect<A, E, never>);

describe("messages", () => {
  test("a request gets the reply with its id, in any order", () =>
    scoped(
      Effect.gen(function* () {
        const { on, next, say } = yield* connectPeer();
        const first = yield* Effect.forkChild(on(newSession({ cwd: "/a", name: undefined })));
        const one = yield* next;
        const second = yield* Effect.forkChild(on(newSession({ cwd: "/b" })));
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
        const { on, next, say } = yield* connectPeer();
        const fiber = yield* Effect.forkChild(on(closeSession()));
        const sent = yield* next;
        expect(sent).toEqual({ jsonrpc: "2.0", id: 1, method: "session/close" });
        yield* say({ id: sent.id, result: { ignored: true } });
        yield* Fiber.join(fiber);
      }),
    ));

  test("wire names, secrets and a missing reply follow the operation", () =>
    scoped(
      Effect.gen(function* () {
        const { on, next, say } = yield* connectPeer();
        const fiber = yield* Effect.forkChild(
          on(prompt({ text: "hi", apiKey: Redacted.make("k") })),
        );
        const sent = yield* next;
        expect(sent.params).toEqual({ text: "hi", apiKey: "k" });
        yield* say({ id: sent.id, result: { stop_reason: "end" } });
        expect(yield* Fiber.join(fiber)).toEqual({ stopReason: "end" });
        expect(yield* Effect.flip(on(closeSession()))).toEqual(
          new PeerError({ reason: "timed out session/close" }),
        );
      }),
    ));

  test("a refusal is the request's typed error", () =>
    scoped(
      Effect.gen(function* () {
        const { on, next, say } = yield* connectPeer();
        const fiber = yield* Effect.forkChild(Effect.flip(on(prompt({ text: "hi" }))));
        yield* say({ id: (yield* next).id, error: { code: -32000, message: "log in" } });
        expect(yield* Fiber.join(fiber)).toEqual(new LoginRequired({ message: "log in" }));
        const other = yield* Effect.forkChild(Effect.flip(on(prompt({ text: "hi" }))));
        yield* say({ id: (yield* next).id, error: { code: 7, message: "busy" } });
        expect(yield* Fiber.join(other)).toEqual(new PeerError({ reason: "refused 7 busy" }));
      }),
    ));

  test("a notification carries no id and waits for nothing", () =>
    scoped(
      Effect.gen(function* () {
        const { on, next } = yield* connectPeer();
        yield* on(cancel({ sessionId: "s1" }));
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
        const { on, say, hangUp } = yield* connectPeer();
        yield* say({ method: "session/update", params: { text: "one" } });
        yield* say({ method: "not/ours", params: {} });
        yield* say({ method: "session/update", params: { text: "two" } });
        yield* hangUp;
        yield* Effect.sleep(20);
        expect(yield* on(Stream.runCollect(updates()))).toEqual([
          Result.succeed({ text: "one" }),
          Result.succeed({ text: "two" }),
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
            onRequestPermission: ({ tool }) =>
              tool === "rm"
                ? Effect.fail(new Duplex.AskRefused({ code: -32001, message: "denied" }))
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

  test("a refusal without a code keeps its message", () =>
    scoped(
      Effect.gen(function* () {
        const { next, say } = yield* connectPeer({
          handlers: {
            onRequestPermission: () => Effect.fail(new Duplex.AskRefused({ message: "not now" })),
          },
        });
        yield* say({ id: 1, method: "session/request_permission", params: { tool: "ls" } });
        expect(yield* next).toEqual({
          jsonrpc: "2.0",
          id: 1,
          error: { code: -32603, message: "not now" },
        });
      }),
    ));

  test("no handler, a bad payload and a crash each get their JSON-RPC code", async () => {
    const logged: unknown[] = [];
    const logger = Logger.make(({ message }) => logged.push(message));
    await strict(
      Effect.gen(function* () {
        const { on, next, say } = yield* connectPeer({
          handlers: {
            onRequestPermission: () => {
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
        yield* on(cancel({ sessionId: "still open" }));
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
        const { on, next, say } = yield* connectPeer({
          handlers: {
            onRequestPermission: () => Effect.as(Deferred.await(gate), { optionId: "late" }),
            onReadFile: ({ path }) => Effect.succeed({ text: path }),
          },
        });
        yield* say({ id: "slow", method: "session/request_permission", params: { tool: "ls" } });
        yield* say({ id: "fast", method: "fs/read", params: { path: "/a" } });
        expect(yield* next).toEqual({ jsonrpc: "2.0", id: "fast", result: { text: "/a" } });
        const fiber = yield* Effect.forkChild(on(newSession({ cwd: "/" })));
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
            onRequestPermission: () =>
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

describe("event handlers", () => {
  const update = (text: unknown) => ({ method: "session/update", params: { text } });
  const title = (text: unknown) => ({ method: "session/title", params: { text } });

  test("after a reply, drained waits for every event that came before it", () =>
    scoped(
      Effect.gen(function* () {
        const seen: string[] = [];
        const slowly = (item: Result.Result<{ text: string }, PeerError>) =>
          Effect.sleep(5).pipe(
            Effect.andThen(Effect.fromResult(item)),
            Effect.map(({ text }) => seen.push(text)),
          );
        const { connection, on, next, say } = yield* connectPeer({
          onEvent: { "session/update": slowly, "session/title": slowly },
        });
        const fiber = yield* Effect.forkChild(on(newSession({ cwd: "/" })));
        const { id } = yield* next;
        yield* say(update("one"));
        yield* say(title("two"));
        yield* say(update("three"));
        yield* say({ id, result: { sessionId: "s" } });
        yield* Fiber.join(fiber);
        expect(seen).toEqual([]);
        yield* connection.drained;
        expect(seen).toEqual(["one", "two", "three"]);
        yield* connection.drained;
      }),
    ));

  test("a handler that fails, crashes or interrupts itself is logged, and the next event is handled", async () => {
    const logged: unknown[] = [];
    const logger = Logger.make(({ message }) => logged.push(message));
    await scoped(
      Effect.gen(function* () {
        const seen: string[] = [];
        const { connection, on, next, say } = yield* connectPeer({
          onEvent: {
            "session/update": Result.match({
              onFailure: (error) => Effect.fail(error),
              onSuccess: ({ text }) => {
                if (text === "throw") throw new Error("thrown");
                if (text === "fail") return Effect.fail("refused");
                if (text === "interrupt") return Effect.interrupt;
                return Effect.sync(() => seen.push(text));
              },
            }),
          },
        });
        const fiber = yield* Effect.forkChild(on(newSession({ cwd: "/" })));
        const { id } = yield* next;
        for (const text of ["throw", "fail", "interrupt", "last"]) yield* say(update(text));
        yield* say({ id, result: { sessionId: "s" } });
        yield* Fiber.join(fiber);
        yield* connection.drained;
        expect(seen).toEqual(["last"]);
      }).pipe(Effect.provide(Logger.layer([logger]))),
    );
    const failed = "The handler of session/update failed";
    expect(logged).toEqual([
      [failed, new Error("thrown")],
      [failed, "refused"],
      [failed, expect.anything()],
    ]);
  });

  test("an event that does not match its schema is a failed item, handled in its turn", () =>
    strict(
      Effect.gen(function* () {
        const seen: unknown[] = [];
        const { connection, on, next, say } = yield* connectPeer({
          onEvent: { "session/update": (item) => Effect.sync(() => seen.push(item)) },
        });
        const fiber = yield* Effect.forkChild(on(newSession({ cwd: "/" })));
        const { id } = yield* next;
        for (const text of ["one", 1, "two"]) yield* say(update(text));
        yield* say({ id, result: { sessionId: "s" } });
        yield* Fiber.join(fiber);
        yield* connection.drained;
        expect(seen).toEqual([
          Result.succeed({ text: "one" }),
          Result.fail(new PeerError({ reason: "invalid session/update" })),
          Result.succeed({ text: "two" }),
        ]);
      }),
    ));

  test("events that arrived before the connection ended are still handled", () =>
    scoped(
      Effect.gen(function* () {
        for (const end of ["hangUp", "drop"] as const) {
          const seen: string[] = [];
          const gate = yield* Deferred.make<void>();
          const peer = yield* connectPeer({
            onEvent: {
              "session/update": (item) =>
                Deferred.await(gate).pipe(
                  Effect.andThen(Effect.fromResult(item)),
                  Effect.map(({ text }) => seen.push(text)),
                ),
            },
          });
          const fiber = yield* Effect.forkChild(Effect.exit(peer.on(newSession({ cwd: "/" }))));
          yield* peer.next;
          yield* peer.say(update("one"));
          yield* peer.say(update("two"));
          yield* end === "hangUp" ? peer.hangUp : peer.drop("network");
          yield* Fiber.join(fiber);
          const waiting = yield* Effect.forkChild(peer.connection.drained);
          yield* Effect.sleep(5);
          expect(waiting.pollUnsafe()).toBeUndefined();
          yield* Deferred.succeed(gate, undefined);
          yield* Fiber.join(waiting);
          expect(seen).toEqual(["one", "two"]);
        }
      }),
    ));

  test("closing the scope interrupts a handler and frees whoever waits for it", async () => {
    const logged: unknown[] = [];
    const logger = Logger.make(({ message }) => logged.push(message));
    await run(
      Effect.gen(function* () {
        const started = yield* Deferred.make<void>();
        const stopped = yield* Deferred.make<void>();
        const { connection, waiting } = yield* Effect.scoped(
          Effect.gen(function* () {
            const { connection, say } = yield* connectPeer({
              onEvent: {
                "session/update": () =>
                  Deferred.succeed(started, undefined).pipe(
                    Effect.andThen(Effect.never),
                    Effect.onInterrupt(() => Deferred.succeed(stopped, undefined)),
                  ),
              },
            });
            yield* say(update("one"));
            yield* Deferred.await(started);
            const waiting = yield* Effect.forkDetach(connection.drained);
            yield* Effect.sleep(5);
            expect(waiting.pollUnsafe()).toBeUndefined();
            return { connection, waiting };
          }),
        );
        yield* Deferred.await(stopped);
        yield* Fiber.join(waiting);
        yield* connection.drained;
      }).pipe(Effect.provide(Logger.layer([logger]))) as Effect.Effect<void>,
    );
    expect(logged).toEqual([]);
  });

  test("drained returns when the scope closes as soon as the connection is open", () =>
    run(
      Effect.gen(function* () {
        const { connection } = yield* Effect.scoped(connectPeer());
        yield* connection.drained;
      }),
    ));

  test("an event no handler reads does not hold up drained, and keeps its stream", () =>
    scoped(
      Effect.gen(function* () {
        const seen: string[] = [];
        const { connection, on, next, say, hangUp } = yield* connectPeer({
          onEvent: {
            "session/title": (item) =>
              Effect.map(Effect.fromResult(item), ({ text }) => seen.push(text)),
          },
        });
        const fiber = yield* Effect.forkChild(on(newSession({ cwd: "/" })));
        const { id } = yield* next;
        yield* say(update("unread"));
        yield* say({ method: "not/ours", params: {} });
        yield* say(title("read"));
        yield* say({ id, result: { sessionId: "s" } });
        yield* Fiber.join(fiber);
        yield* connection.drained;
        expect(seen).toEqual(["read"]);
        yield* hangUp;
        expect(yield* on(Stream.runCollect(updates()))).toEqual([
          Result.succeed({ text: "unread" }),
        ]);
        expect(yield* Effect.flip(Stream.runDrain(connection.events("session/title")))).toEqual(
          new PeerError({ reason: "invalid session/title" }),
        );
      }),
    ));

  test("a handler can wait for a reply, because it does not hold up the connection", () =>
    scoped(
      Effect.gen(function* () {
        const seen: unknown[] = [];
        const opened = yield* Deferred.make<Duplex.Connection<PeerError>>();
        const { connection, next, say } = yield* connectPeer({
          onEvent: {
            "session/update": () =>
              newSession({ cwd: "/" }).pipe(
                Effect.provideServiceEffect(Peer, Deferred.await(opened)),
                Effect.map((reply) => seen.push(reply)),
              ),
          },
        });
        yield* Deferred.succeed(opened, connection);
        yield* say(update("one"));
        yield* say({ id: (yield* next).id, result: { sessionId: "s" } });
        yield* connection.drained;
        expect(seen).toEqual([{ sessionId: "s" }]);
      }),
    ));

  test("a handler too far behind ends the connection", () =>
    scoped(
      Effect.gen(function* () {
        const { on, next, say } = yield* connectPeer({
          eventBuffer: 2,
          onEvent: { "session/update": () => Effect.never },
        });
        const fiber = yield* Effect.forkChild(Effect.flip(on(newSession({ cwd: "/" }))));
        yield* next;
        for (const text of ["running", "1", "2", "3"]) yield* say(update(text));
        expect(yield* Fiber.join(fiber)).toEqual(
          new PeerError({ reason: "overflow session/update" }),
        );
      }),
    ));
});

describe("failures are typed", () => {
  test("a reply that does not match its schema", () =>
    strict(
      Effect.gen(function* () {
        const { on, next, say } = yield* connectPeer();
        const fiber = yield* Effect.forkChild(Effect.flip(on(newSession({ cwd: "/" }))));
        yield* say({ id: (yield* next).id, result: { sessionId: 1 } });
        expect(yield* Fiber.join(fiber)).toEqual(new PeerError({ reason: "invalid session/new" }));
      }),
    ));

  test("an input that can't be sent", () =>
    scoped(
      Effect.gen(function* () {
        const { on } = yield* connectPeer();
        const cyclic: Record<string, unknown> = { cwd: "/" };
        cyclic.self = cyclic;
        expect(yield* Effect.flip(on(newSession(cyclic)))).toEqual(
          new PeerError({ reason: "invalid session/new" }),
        );
      }),
    ));

  test("an event that does not match its schema is a failed item, and its stream goes on", () =>
    strict(
      Effect.gen(function* () {
        const { on, say, hangUp } = yield* connectPeer();
        yield* say({ method: "session/update", params: { text: "one" } });
        yield* say({ method: "session/update", params: { text: 1 } });
        yield* say({ method: "session/update", params: { text: "two" } });
        yield* hangUp;
        expect(yield* on(Stream.runCollect(updates()))).toEqual([
          Result.succeed({ text: "one" }),
          Result.fail(new PeerError({ reason: "invalid session/update" })),
          Result.succeed({ text: "two" }),
        ]);
      }),
    ));

  test("an unreadable frame fails the waiting requests and keeps the connection", () =>
    scoped(
      Effect.gen(function* () {
        const { on, next, say, sayText } = yield* connectPeer();
        const fiber = yield* Effect.forkChild(Effect.flip(on(newSession({ cwd: "/" }))));
        yield* next;
        yield* sayText("{oops");
        expect(yield* Fiber.join(fiber)).toEqual(new PeerError({ reason: "unreadable" }));
        const again = yield* Effect.forkChild(on(newSession({ cwd: "/" })));
        yield* say({ id: (yield* next).id, result: { sessionId: "s" } });
        expect(yield* Fiber.join(again)).toEqual({ sessionId: "s" });
      }),
    ));

  test("a dropped connection fails waiting requests, event streams and later calls", () =>
    scoped(
      Effect.gen(function* () {
        const { on, next, drop, closes } = yield* connectPeer();
        const fiber = yield* Effect.forkChild(Effect.flip(on(newSession({ cwd: "/" }))));
        yield* next;
        yield* drop("network");
        const dropped = new PeerError({ reason: "network" });
        expect(yield* Fiber.join(fiber)).toEqual(dropped);
        expect(yield* Effect.flip(on(Stream.runDrain(updates())))).toEqual(dropped);
        expect(yield* Effect.flip(on(newSession({ cwd: "/" })))).toEqual(dropped);
        expect(yield* Effect.flip(on(cancel({ sessionId: "s" })))).toEqual(dropped);
        expect(closes()).toBe(1);
      }),
    ));

  test("a clean close ends event streams and fails waiting requests", () =>
    scoped(
      Effect.gen(function* () {
        const { on, next, hangUp } = yield* connectPeer();
        const fiber = yield* Effect.forkChild(Effect.flip(on(newSession({ cwd: "/" }))));
        yield* next;
        yield* hangUp;
        expect(yield* Fiber.join(fiber)).toEqual(new PeerError({ reason: "closed" }));
        yield* on(Stream.runDrain(updates()));
      }),
    ));

  test("a call after the scope closed fails", () =>
    run(
      Effect.gen(function* () {
        const { on, closes } = yield* Effect.scoped(connectPeer());
        const error = yield* Effect.flip(on(newSession({ cwd: "/" })));
        expect(error).toEqual(new PeerError({ reason: "closed" }));
        expect(closes()).toBe(1);
      }) as Effect.Effect<void>,
    ));

  test("an overflow fails the unread stream, and ends the connection only when asked", () =>
    scoped(
      Effect.gen(function* () {
        for (const closeOnOverflow of [false, true]) {
          const { on, say, closes } = yield* connectPeer({
            eventBuffer: 2,
            closeOnOverflow,
          });
          for (const text of ["1", "2", "3"])
            yield* say({ method: "session/update", params: { text } });
          yield* Effect.sleep(20);
          const error = yield* Effect.flip(on(Stream.runDrain(updates())));
          expect(error).toEqual(new PeerError({ reason: "overflow session/update" }));
          expect(closes()).toBe(closeOnOverflow ? 1 : 0);
        }
      }),
    ));

  test("an interrupted request ignores its late reply", () =>
    scoped(
      Effect.gen(function* () {
        const { on, next, say } = yield* connectPeer();
        const timedOut = yield* on(newSession({ cwd: "/" })).pipe(
          Effect.timeoutOption("20 millis"),
        );
        expect(timedOut._tag).toBe("None");
        yield* say({ id: (yield* next).id, result: { sessionId: "late" } });
        const fiber = yield* Effect.forkChild(on(newSession({ cwd: "/" })));
        yield* say({ id: (yield* next).id, result: { sessionId: "s" } });
        expect(yield* Fiber.join(fiber)).toEqual({ sessionId: "s" });
      }),
    ));
});
