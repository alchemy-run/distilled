import * as Duplex from "@distilled.cloud/core/duplex";
import * as MaxMessageBytes from "@distilled.cloud/core/max-message-bytes";
import { SensitiveValue } from "@distilled.cloud/core/protocol-rest";
import * as ResponseValidation from "@distilled.cloud/core/response-validation";
import * as S from "@distilled.cloud/core/schema-lite";
import type * as Cause from "effect/Cause";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Queue from "effect/Queue";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Scope from "effect/Scope";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import {
  API_REVISION,
  check,
  type Config,
  Conflict,
  connect,
  InternalError,
  ProtocolViolation,
  RexConnection,
  RexHandshakeFailed,
  RexEventsDropped,
  RexParseError,
  RexProtocol,
  TransportClosed,
  events,
  UnknownRexError,
  withResponseSeq,
  type Connection,
  type RexOpError,
  type Transport,
} from "../src/index.ts";
import { memoryPair, type ServerEnd } from "./memory-pair.ts";

type Frame = Record<string, unknown>;

const decodeFrame = Schema.decodeSync(
  Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown)),
);

const run = <A, E>(effect: Effect.Effect<A, E, Scope.Scope>): Promise<A> =>
  Effect.runPromise(Effect.scoped(effect));

const on =
  (connection: Connection) =>
  <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, Exclude<R, RexConnection>> =>
    Effect.provideService(effect, RexConnection, connection);

type Call<Input, Output> = (input: Input) => Effect.Effect<Output, RexOpError, RexConnection>;

const version: Call<{}, { readonly rex_version: string }> = Duplex.request(() => ({
  type: "server.version",
  input: S.Struct({}),
  output: S.Struct({ rex_version: S.String }),
  errors: [],
  protocol: RexProtocol,
}));

const createSession: Call<{ readonly label: string }, { readonly session_id: string }> =
  Duplex.request(() => ({
    type: "session.create",
    input: S.Struct({ label: S.String }),
    output: S.Struct({ session_id: S.String }),
    errors: [],
    protocol: RexProtocol,
  }));

interface DataConnectRequest {
  readonly session_id: string;
  readonly channel_secret: string | Redacted.Redacted<string>;
}
const DataConnectRequest: Schema.Codec<DataConnectRequest> = S.Struct({
  session_id: S.String,
  channel_secret: S.Union([S.String, S.Redacted(S.String, { disallowJsonEncode: true })]).pipe(
    SensitiveValue(),
  ),
});

interface DataConnectResponse {
  readonly ticket: string | Redacted.Redacted<string>;
  readonly expires_in_ms: number;
}
const DataConnectResponse: Schema.Codec<DataConnectResponse> = S.Struct({
  ticket: S.Union([S.String, S.Redacted(S.String, { disallowJsonEncode: true })]).pipe(
    SensitiveValue(),
  ),
  expires_in_ms: S.Number,
});

const connectData: Call<DataConnectRequest, DataConnectResponse> = Duplex.request(() => ({
  type: "data.connect",
  input: DataConnectRequest,
  output: DataConnectResponse,
  errors: [],
  protocol: RexProtocol,
}));

const welcomeFrame = (overrides: Frame = {}): Frame => ({
  type: "welcome",
  protocol: "rex.control.v1",
  limits: { max_message_bytes: 1048576 },
  client: { id: "client:0001", reconnect_token: "token-1" },
  features: ["device_policy"],
  api_revision: API_REVISION,
  api_server_revision: API_REVISION,
  ...overrides,
});

interface FakeServer {
  readonly received: Array<Frame>;
  readonly send: (frame: unknown) => void;
  readonly close: Effect.Effect<void>;
}

const fakeServer = (
  end: ServerEnd,
  onFrame: (frame: Frame, server: FakeServer) => void,
): Effect.Effect<FakeServer, never, Scope.Scope> =>
  Effect.gen(function* () {
    const outbox = yield* Queue.make<string, Cause.Done>();
    const server: FakeServer = {
      received: [],
      send: (frame) => {
        Queue.offerUnsafe(outbox, JSON.stringify(frame));
      },
      close: Effect.asVoid(Queue.end(outbox)),
    };
    yield* Effect.forkScoped(end.send(Stream.fromQueue(outbox)));
    yield* Effect.forkScoped(
      Stream.runForEach(end.incoming, (text) =>
        Effect.sync(() => {
          const frame = decodeFrame(text);
          server.received.push(frame);
          onFrame(frame, server);
        }),
      ),
    );
    return server;
  });

const welcoming =
  (onRequest: (request: Frame, server: FakeServer) => void = () => {}) =>
  (frame: Frame, server: FakeServer): void => {
    if (frame.type === "hello") server.send(welcomeFrame());
    else onRequest(frame, server);
  };

const labelOf = (frame: Frame): string => {
  const payload = frame.payload;
  return typeof payload === "object" &&
    payload !== null &&
    "label" in payload &&
    typeof payload.label === "string"
    ? payload.label
    : "";
};

const respond = (server: FakeServer, request: Frame, rest: Frame): void =>
  server.send({ type: "response", id: request.id, seq: 0, ...rest });

/** Ends with a close frame where `transport` ends cleanly. */
const closedWith = (transport: Transport, code: number, closeReason: string): Transport => ({
  ...transport,
  pull: Effect.mapError(
    transport.pull,
    () =>
      new TransportClosed({
        message: "the socket closed",
        cause: new Socket.SocketError({
          reason: new Socket.SocketCloseError({ code, closeReason }),
        }),
      }),
  ),
});

describe("config", () => {
  test("check accepts absolute socket paths and Windows named pipes, normalises URLs to an origin, and refuses the rest", async () => {
    const result = await run(
      Effect.gen(function* () {
        const accepted = yield* Effect.all([
          check({ socketPath: "/Users/me/Library/Application Support/rex/server.sock" }),
          check({ socketPath: "\\\\.\\pipe\\rex" }),
          check({ socketPath: "\\\\?\\pipe\\rex-server" }),
          check({ url: "http://127.0.0.1:47391/" }),
          check({ url: "rex.example.com" }),
        ]);
        const refuse = (config: Config) => Effect.flip(check(config));
        const refused = yield* Effect.all([
          refuse({ socketPath: "rex.sock" }),
          refuse({ socketPath: "C:\\rex\\server.sock" }),
          refuse({ socketPath: "\\\\.\\pipe\\" }),
          refuse({ url: "ws://127.0.0.1:47391" }),
          refuse({ url: "http://127.0.0.1:47391/api/control" }),
          refuse({ url: "http://127.0.0.1", maxBufferedEvents: 0 }),
        ]);
        return { accepted, refused };
      }),
    );
    expect(
      result.accepted.map((config) => ("url" in config ? config.url : config.socketPath)),
    ).toEqual([
      "/Users/me/Library/Application Support/rex/server.sock",
      "\\\\.\\pipe\\rex",
      "\\\\?\\pipe\\rex-server",
      "http://127.0.0.1:47391",
      "https://rex.example.com",
    ]);
    expect(result.refused.map((error) => error._tag)).toEqual(Array(6).fill("ConfigError"));
    expect(result.refused[5]?.message).toContain("maxBufferedEvents");
  });
});

describe("handshake", () => {
  test("the hello carries the revisions, client and reconnect token; the welcome is exposed", async () => {
    const { hello, welcome } = await run(
      Effect.gen(function* () {
        const [clientEnd, serverEnd] = yield* memoryPair;
        const server = yield* fakeServer(serverEnd, (frame, self) => {
          if (frame.type === "hello") {
            self.send(
              welcomeFrame({
                client: { id: "client:0001", reconnect_token: "token-2", resumed: true },
                api_min_revision: 30,
              }),
            );
          }
        });
        const connection = yield* connect(clientEnd, {
          client: { kind: "agent", name: "rex-test", version: "0.1.0" },
          reconnectToken: Redacted.make("token-1"),
        });
        return { hello: server.received[0], welcome: connection.welcome };
      }),
    );
    expect(hello).toEqual({
      type: "hello",
      api_revision: API_REVISION,
      api_min_revision: API_REVISION,
      reconnect_token: "token-1",
      client: { kind: "agent", name: "rex-test", version: "0.1.0" },
    });
    expect(welcome).toMatchObject({
      protocol: "rex.control.v1",
      clientId: "client:0001",
      resumed: true,
      maxMessageBytes: 1048576,
      features: ["device_policy"],
      carriers: [],
      apiRevision: API_REVISION,
      apiServerRevision: API_REVISION,
      apiMinRevision: 30,
    });
    expect(Redacted.isRedacted(welcome.reconnectToken)).toBe(true);
    expect(welcome.reconnectToken && Redacted.value(welcome.reconnectToken)).toBe("token-2");
    expect(JSON.stringify(welcome)).not.toContain("token-2");
  });

  test("a server that shares no revision closes the connection, and connect fails with its close code", async () => {
    const failure = await run(
      Effect.gen(function* () {
        const [clientEnd, serverEnd] = yield* memoryPair;
        yield* fakeServer(serverEnd, (frame, self) => {
          if (frame.type === "hello") Effect.runSync(self.close);
        });
        const reason =
          "no common API revision: server speaks 0 to 48, client needs 9999 to 9999; update the server";
        return yield* Effect.flip(
          connect(closedWith(clientEnd, 1008, reason), { apiRevision: 9999 }),
        );
      }),
    );
    expect(failure).toBeInstanceOf(RexHandshakeFailed);
    expect(failure).toMatchObject({
      closeCode: 1008,
      closeReason:
        "no common API revision: server speaks 0 to 48, client needs 9999 to 9999; update the server",
    });
  });

  test("a welcome outside the requested revisions, or no welcome at all, fails the connect", async () => {
    const result = await run(
      Effect.gen(function* () {
        const [clientEnd, serverEnd] = yield* memoryPair;
        yield* fakeServer(serverEnd, (frame, self) => {
          if (frame.type === "hello") self.send(welcomeFrame({ api_revision: API_REVISION - 1 }));
        });
        const outside = yield* Effect.flip(connect(clientEnd));

        const [silentClient, silentServer] = yield* memoryPair;
        yield* fakeServer(silentServer, () => {});
        const silent = yield* Effect.flip(connect(silentClient, { handshakeTimeout: "20 millis" }));

        const [unused] = yield* memoryPair;
        const misconfigured = yield* Effect.flip(connect(unused, { apiRevision: -1 }));
        return { outside, silent, misconfigured };
      }),
    );
    expect(result.outside).toBeInstanceOf(ProtocolViolation);
    expect(result.outside.message).toContain(`API revision ${API_REVISION - 1}`);
    expect(result.silent).toBeInstanceOf(RexHandshakeFailed);
    expect(result.misconfigured._tag).toBe("ConfigError");
  });
});

describe("requests", () => {
  test("concurrent requests are answered out of order, each by its own id", async () => {
    const { results, requests } = await run(
      Effect.gen(function* () {
        const [clientEnd, serverEnd] = yield* memoryPair;
        const held: Array<Frame> = [];
        const server = yield* fakeServer(
          serverEnd,
          welcoming((request, self) => {
            held.push(request);
            if (held.length < 3) return;
            for (const frame of held.toReversed()) {
              respond(
                self,
                frame,
                frame.method === "server.version"
                  ? { payload: { rex_version: "1.0.2", platform: "darwin_arm64" } }
                  : { payload: { session_id: `session:${labelOf(frame)}` } },
              );
            }
          }),
        );
        const connection = yield* connect(clientEnd);
        const results = yield* on(connection)(
          Effect.all([createSession({ label: "a" }), version({}), createSession({ label: "b" })], {
            concurrency: "unbounded",
          }),
        );
        return { results, requests: server.received.slice(1) };
      }),
    );
    expect(results).toEqual([
      { session_id: "session:a" },
      { rex_version: "1.0.2", platform: "darwin_arm64" },
      { session_id: "session:b" },
    ]);
    expect(requests.map((request) => request.type)).toEqual(["request", "request", "request"]);
    expect(new Set(requests.map((request) => request.id)).size).toBe(3);
    expect(requests.every((request) => typeof request.id === "string")).toBe(true);
  });

  test("a result that does not match the output fails with RexParseError under strict validation", async () => {
    const failure = await run(
      Effect.gen(function* () {
        const [clientEnd, serverEnd] = yield* memoryPair;
        yield* fakeServer(
          serverEnd,
          welcoming((request, self) => respond(self, request, { payload: { rex_version: 42 } })),
        );
        const connection = yield* connect(clientEnd);
        return yield* on(connection)(version({})).pipe(
          Effect.flip,
          Effect.provide(ResponseValidation.strict),
        );
      }),
    );
    expect(failure).toBeInstanceOf(RexParseError);
  });
});

describe("errors", () => {
  test("a wire error becomes its class by code, then by status, then UnknownRexError", async () => {
    const failures = await run(
      Effect.gen(function* () {
        const [clientEnd, serverEnd] = yield* memoryPair;
        const errors: Record<string, Frame> = {
          a: { code: "conflict", message: "stream is not attached to session", status: 409 },
          b: { code: "plugin_disabled", message: "the configuration disables it", status: 409 },
          c: { code: "internal", message: "requires the local Unix socket", status: 403 },
          d: { code: "teapot", message: "short and stout", status: 418 },
        };
        yield* fakeServer(
          serverEnd,
          welcoming((request, self) => {
            respond(self, request, { error: errors[labelOf(request)] });
          }),
        );
        const connection = yield* connect(clientEnd);
        return yield* on(connection)(
          Effect.forEach(["a", "b", "c", "d"], (label) => Effect.flip(createSession({ label }))),
        );
      }),
    );
    const [byCode, byStatus, codeOverStatus, unknown] = failures;
    expect(byCode).toBeInstanceOf(Conflict);
    expect(byCode).toMatchObject({
      code: "conflict",
      message: "stream is not attached to session",
      status: 409,
    });
    expect(byStatus).toBeInstanceOf(Conflict);
    expect(byStatus).toMatchObject({
      code: "plugin_disabled",
      message: "the configuration disables it",
      status: 409,
    });
    expect(codeOverStatus).toBeInstanceOf(InternalError);
    expect(codeOverStatus).toMatchObject({ code: "internal", status: 403 });
    expect(unknown).toBeInstanceOf(UnknownRexError);
    expect(unknown).toMatchObject({
      method: "session.create",
      code: "teapot",
      message: "short and stout",
      status: 418,
    });
  });
});

describe("raw events", () => {
  test("raw events stream with their seq, unknown frames are skipped, and a response's seq is returned", async () => {
    const { received, created } = await run(
      Effect.gen(function* () {
        const [clientEnd, serverEnd] = yield* memoryPair;
        yield* fakeServer(
          serverEnd,
          welcoming((request, self) => {
            self.send({ type: "frobnicate", id: request.id });
            self.send({
              type: "event",
              seq: 1,
              payload: { type: "session_created", payload: { session: { label: "x" } } },
            });
            respond(self, request, { seq: 1, payload: { session_id: "session:x" } });
            self.send({ type: "event", seq: 2, payload: { type: "session_view_changed" } });
          }),
        );
        const connection = yield* connect(clientEnd);
        const stream = yield* connection.rawEvents;
        const created = yield* on(connection)(withResponseSeq(createSession({ label: "x" })));
        const received = yield* Stream.runCollect(Stream.take(stream, 2));
        return { received, created };
      }),
    );
    expect(created).toEqual({ result: { session_id: "session:x" }, seq: 1 });
    expect(received).toEqual([
      {
        seq: 1,
        payload: { type: "session_created", payload: { session: { label: "x" } } },
      },
      { seq: 2, payload: { type: "session_view_changed" } },
    ]);
  });
});

describe("closing", () => {
  const endings: ReadonlyArray<
    readonly [string, (end: Transport) => Transport, (server: FakeServer) => void, string]
  > = [
    [
      "a dropped socket (1006)",
      (end) => closedWith(end, 1006, ""),
      (server) => Effect.runSync(server.close),
      "the server closed the connection (1006)",
    ],
    [
      "a server close with a code",
      (end) => closedWith(end, 4000, "going away"),
      (server) => Effect.runSync(server.close),
      "the server closed the connection (4000 going away)",
    ],
    [
      "a protocol violation",
      (end) => end,
      (server) => server.send("not json"),
      "the server broke the protocol: the server sent a message without a type",
    ],
    [
      "the server ending the stream",
      (end) => end,
      (server) => Effect.runSync(server.close),
      "the server closed the connection",
    ],
  ];

  test.each(endings)(
    "%s fails pending calls, both event streams and later calls with the connection's closure",
    async (_, wrap, end, message) => {
      const result = await run(
        Effect.gen(function* () {
          const [clientEnd, serverEnd] = yield* memoryPair;
          const asked = yield* Deferred.make<void>();
          const server = yield* fakeServer(
            serverEnd,
            welcoming((_request, self) => {
              self.send({
                type: "event",
                seq: 1,
                payload: { type: "session_created", payload: { session: { label: "x" } } },
              });
              Effect.runSync(Deferred.succeed(asked, undefined));
            }),
          );
          const connection = yield* connect(wrap(clientEnd));
          const raw = yield* connection.rawEvents;
          const typed = yield* Effect.provideService(events, RexConnection, connection);
          const pending = yield* Effect.forkScoped(Effect.flip(on(connection)(version({}))));
          yield* Deferred.await(asked);
          end(server);
          const failed = yield* Fiber.join(pending);
          const seen = yield* Stream.runCollect(Stream.take(raw, 1));
          const rawFailure = yield* Effect.flip(Stream.runDrain(raw));
          const typedFailure = yield* Effect.flip(Stream.runDrain(typed));
          const closed = yield* connection.closed;
          const later = yield* Effect.flip(on(connection)(version({})));
          const subscribedLate = yield* Effect.flip(Stream.runDrain(yield* connection.rawEvents));
          return { failed, seen, rawFailure, typedFailure, closed, later, subscribedLate };
        }),
      );
      expect(result.closed).toBeInstanceOf(TransportClosed);
      expect(result.closed.message).toBe(message);
      expect(result.seen.map((event) => event.seq)).toEqual([1]);
      expect(result.failed).toBe(result.closed);
      expect(result.rawFailure).toBe(result.closed);
      expect(result.typedFailure).toBe(result.closed);
      expect(result.later).toBe(result.closed);
      expect(result.subscribedLate).toBe(result.closed);
    },
  );

  test("closing the connection's scope ends the event streams cleanly", async () => {
    const result = await run(
      Effect.gen(function* () {
        const [clientEnd, serverEnd] = yield* memoryPair;
        yield* fakeServer(
          serverEnd,
          welcoming((request, self) => {
            self.send({ type: "event", seq: 1, payload: { type: "session_view_changed" } });
            respond(self, request, { payload: { rex_version: "1" } });
          }),
        );
        const scope = yield* Scope.make();
        const connection = yield* Scope.provide(scope)(connect(clientEnd));
        const raw = yield* connection.rawEvents;
        const typed = yield* Effect.provideService(events, RexConnection, connection);
        yield* on(connection)(version({}));
        yield* Scope.close(scope, Exit.void);
        const rawEvents = yield* Stream.runCollect(raw);
        const decodedEvents = yield* Stream.runCollect(typed);
        const later = yield* Stream.runCollect(yield* connection.rawEvents);
        return { rawEvents, decodedEvents, later };
      }),
    );
    expect(result.rawEvents).toEqual([{ seq: 1, payload: { type: "session_view_changed" } }]);
    expect(result.decodedEvents.map((frame) => Result.isSuccess(frame))).toEqual([true]);
    expect(result.later).toEqual([]);
  });

  test("a subscriber that falls maxBufferedEvents behind fails with RexEventsDropped, and the connection keeps going", async () => {
    const result = await run(
      Effect.gen(function* () {
        const [clientEnd, serverEnd] = yield* memoryPair;
        let next = 1;
        yield* fakeServer(
          serverEnd,
          welcoming((request, self) => {
            const count = request.method === "burst" ? 5 : 1;
            for (let i = 0; i < count; i++) {
              self.send({
                type: "event",
                seq: next++,
                payload: { type: "session_view_changed", payload: { revision: next } },
              });
            }
            respond(self, request, { payload: {} });
          }),
        );
        const connection = yield* connect(clientEnd, { maxBufferedEvents: 2 });
        const slow = yield* connection.rawEvents;
        yield* connection.request("burst", {});
        const kept = yield* Stream.runCollect(Stream.take(slow, 2));
        const dropped = yield* Effect.flip(Stream.runDrain(slow));
        const fresh = yield* connection.rawEvents;
        const answered = yield* connection.request("one", {});
        const after = yield* Stream.runCollect(Stream.take(fresh, 1));
        return { kept, dropped, answered, after };
      }),
    );
    expect(result.kept.map((event) => event.seq)).toEqual([1, 2]);
    expect(result.dropped).toBeInstanceOf(RexEventsDropped);
    expect(result.dropped).toMatchObject({ seq: 3, capacity: 2 });
    expect(result.answered).toMatchObject({ _tag: "Success", value: {} });
    expect(result.after.map((event) => event.seq)).toEqual([6]);
  });

  test("an interrupted call stops waiting, and its late response does not disturb the connection", async () => {
    const result = await run(
      Effect.gen(function* () {
        const [clientEnd, serverEnd] = yield* memoryPair;
        const asked = yield* Deferred.make<Frame>();
        const server = yield* fakeServer(
          serverEnd,
          welcoming((request, self) => {
            if (request.method === "server.version") {
              Effect.runSync(Deferred.succeed(asked, request));
            } else {
              respond(self, request, { payload: { session_id: "session:after" } });
            }
          }),
        );
        const connection = yield* connect(clientEnd);
        const waiting = yield* Effect.forkScoped(on(connection)(version({})));
        const request = yield* Deferred.await(asked);
        yield* Fiber.interrupt(waiting);
        respond(server, request, { payload: { rex_version: "late" } });
        const after = yield* on(connection)(createSession({ label: "after" }));
        const exit = yield* Fiber.await(waiting);
        return { after, interrupted: exit._tag === "Failure" };
      }),
    );
    expect(result.after).toEqual({ session_id: "session:after" });
    expect(result.interrupted).toBe(true);
  });
});

describe("limits", () => {
  test("a message over the MaxMessageBytes limit closes the connection, and the request waiting for it fails", async () => {
    const failure = await run(
      Effect.gen(function* () {
        const [clientEnd, serverEnd] = yield* memoryPair;
        yield* fakeServer(
          serverEnd,
          welcoming((request, self) =>
            respond(self, request, { payload: { rex_version: "x".repeat(1000) } }),
          ),
        );
        const connection = yield* connect(clientEnd);
        return yield* Effect.flip(on(connection)(version({})));
      }).pipe(Effect.provide(MaxMessageBytes.of(1000))),
    );
    expect(failure).toBeInstanceOf(TransportClosed);
    expect(failure.message).toBe("the peer sent a message larger than 1000 bytes");
  });

  test("an input that JSON cannot carry fails its own call, and the connection keeps going", async () => {
    const result = await run(
      Effect.gen(function* () {
        const [clientEnd, serverEnd] = yield* memoryPair;
        yield* fakeServer(
          serverEnd,
          welcoming((request, self) => respond(self, request, { payload: {} })),
        );
        const connection = yield* connect(clientEnd);
        const refused = yield* Effect.flip(connection.request("echo", { size: 1n }));
        const after = yield* connection.request("echo", {});
        return { refused, after };
      }),
    );
    expect(result.refused).toMatchObject({ _tag: "InvalidInput", member: "input" });
    expect(result.refused.message).toContain("The input cannot be sent");
    expect(result.after._tag).toBe("Success");
  });
});

describe("secrets", () => {
  test("a reply that holds a secret and does not match its schema keeps the secret out of its RexParseError", async () => {
    const failure = await run(
      Effect.gen(function* () {
        const [clientEnd, serverEnd] = yield* memoryPair;
        yield* fakeServer(
          serverEnd,
          welcoming((request, self) =>
            respond(self, request, { payload: { ticket: "kwoqCwFZ", expires_in_ms: "secret" } }),
          ),
        );
        const connection = yield* connect(clientEnd);
        return yield* on(connection)(
          connectData({ session_id: "session:x", channel_secret: "secret123" }),
        ).pipe(Effect.flip, Effect.provide(ResponseValidation.strict));
      }),
    );
    expect(failure).toMatchObject({ _tag: "RexParseError", body: "[REDACTED]" });
    expect(String(failure instanceof RexParseError && failure.cause)).toContain("expires_in_ms");
    expect(String(failure instanceof RexParseError && failure.cause)).not.toContain("secret");
  });

  test("a Redacted input is sent plain, and a sensitive result comes back Redacted", async () => {
    const { sent, result } = await run(
      Effect.gen(function* () {
        const [clientEnd, serverEnd] = yield* memoryPair;
        const server = yield* fakeServer(
          serverEnd,
          welcoming((request, self) =>
            respond(self, request, { payload: { ticket: "kwoqCwFZ", expires_in_ms: 60000 } }),
          ),
        );
        const connection = yield* connect(clientEnd);
        const result = yield* on(connection)(
          connectData({ session_id: "session:x", channel_secret: Redacted.make("secret123") }),
        );
        return { sent: server.received[1], result };
      }),
    );
    expect(sent).toMatchObject({
      method: "data.connect",
      payload: { session_id: "session:x", channel_secret: "secret123" },
    });
    expect(Redacted.isRedacted(result.ticket) && Redacted.value(result.ticket)).toBe("kwoqCwFZ");
    expect(result.expires_in_ms).toBe(60000);
  });
});
