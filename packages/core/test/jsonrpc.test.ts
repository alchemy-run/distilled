/**
 * JSON-RPC 2.0 (core/jsonrpc) over a made-up protocol, written the way
 * generated code writes one: a hand-written protocol, then for each method
 * an outbound operation and an inbound definition, so both ends of a
 * connection run the same module.
 */

import { PassThrough } from "node:stream";
import * as NodeSink from "@effect/platform-node/NodeSink";
import * as NodeStream from "@effect/platform-node/NodeStream";
import type * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import type * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import * as Option from "effect/Option";
import * as Queue from "effect/Queue";
import * as Redacted from "effect/Redacted";
import * as References from "effect/References";
import type { Codec } from "effect/Schema";
import * as Scope from "effect/Scope";
import * as Sink from "effect/Sink";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { beforeEach, describe, expect, expectTypeOf, test } from "vitest";
import * as API from "../src/api.ts";
import * as Category from "../src/category.ts";
import * as JsonRpc from "../src/jsonrpc.ts";
import * as MaxMessageBytes from "../src/max-message-bytes.ts";
import { InvalidInput } from "../src/protocol-http.ts";
import { SensitiveValue } from "../src/protocol-rest.ts";
import type { ErrorOf } from "../src/protocol.ts";
import * as ResponseValidation from "../src/response-validation.ts";
import * as Schema from "../src/schema-lite-typed.ts";
import * as S from "../src/schema-lite.ts";
import type { SdkError } from "../src/sdk-error.ts";
import * as T from "../src/trait.ts";

// =============================================================================
// The Acme protocol: what an SDK writes by hand
// =============================================================================

class AcmeConnection extends Context.Service<AcmeConnection, JsonRpc.Connection>()(
  "test/AcmeConnection",
) {}

const wireError = {
  code: Schema.Number,
  message: Schema.String,
  data: Schema.optional(Schema.Unknown),
};

class MethodNotFound extends T.applyErrorMatchers(
  Schema.TaggedError<MethodNotFound>()("MethodNotFound", wireError).pipe(
    Category.withBadRequestError,
  ),
  [{ code: -32601 }],
) {}

class InvalidParams extends T.applyErrorMatchers(
  Schema.TaggedError<InvalidParams>()("InvalidParams", wireError).pipe(
    Category.withBadRequestError,
  ),
  [{ code: -32602 }],
) {}

class RequestCancelled extends T.applyErrorMatchers(
  Schema.TaggedError<RequestCancelled>()("RequestCancelled", wireError).pipe(
    Category.withAbortedError,
  ),
  [{ code: -32800 }],
) {}

class ThingNotFound extends T.applyErrorMatchers(
  Schema.TaggedError<ThingNotFound>()("ThingNotFound", {
    message: Schema.String,
    data: Schema.optional(Schema.Unknown),
  }).pipe(Category.withNotFoundError),
  [{ code: -32004 }],
) {}

class UnknownAcmeError extends Schema.TaggedError<UnknownAcmeError>()("UnknownAcmeError", {
  method: Schema.String,
  code: Schema.Number,
  message: Schema.String,
  data: Schema.optional(Schema.Unknown),
}) {}

class AcmeParseError extends Schema.TaggedError<AcmeParseError>()("AcmeParseError", {
  body: Schema.Unknown,
  cause: Schema.Unknown,
}).pipe(Category.withParseError) {}

const AcmeServiceErrors = [MethodNotFound, InvalidParams, RequestCancelled] as const;
type AcmeServiceError = InstanceType<(typeof AcmeServiceErrors)[number]>;

const reported: Array<JsonRpc.ProtocolViolation | JsonRpc.HandlerDefect> = [];

const cancellation: JsonRpc.Cancellation = {
  method: "$/cancel",
  params: (id) => ({ id }),
  requestId: (params) =>
    typeof params === "object" && params !== null && "id" in params && typeof params.id === "number"
      ? params.id
      : undefined,
  error: { code: -32800, message: "Request cancelled" },
};

const AcmeProtocol = JsonRpc.jsonRpcProtocol({
  connection: AcmeConnection,
  cancellation,
  unknownError: (info) => new UnknownAcmeError(info),
  parseError: (info) => new AcmeParseError(info),
  report: (problem) => Effect.sync(() => void reported.push(problem)),
});

type AcmeOpError = AcmeServiceError | ErrorOf<typeof AcmeProtocol>;
type AcmeNotifyError = ErrorOf<typeof AcmeProtocol.notification>;
type AcmeHandlerError = AcmeServiceError | JsonRpc.ErrorResponse;

// =============================================================================
// Its methods: what the generator emits
// =============================================================================

interface AddRequest {
  readonly a: number;
  readonly b: number;
}
const AddRequest: Codec<AddRequest> = S.Struct({ a: S.Number, b: S.Number });
interface AddResponse {
  readonly sum: number;
}
const AddResponse: Codec<AddResponse> = S.Struct({ sum: S.Number });

interface FindRequest {
  readonly id: string;
}
const FindRequest: Codec<FindRequest> = S.Struct({ id: S.String });
interface Thing {
  readonly id: string;
  readonly token: Redacted.Redacted<string>;
}
const Thing: Codec<Thing> = S.Struct({
  id: S.String,
  token: S.Union([S.String, S.Redacted(S.String, { disallowJsonEncode: true })]).pipe(
    SensitiveValue(),
  ),
});

interface WaitRequest {
  readonly name: string;
}
const WaitRequest: Codec<WaitRequest> = S.Struct({ name: S.String });
interface Empty {}
const Empty: Codec<Empty> = S.Struct({});

interface LogLine {
  readonly line: string;
}
const LogLine: Codec<LogLine> = S.Struct({ line: S.String });

const add: API.OperationMethod<AddRequest, AddResponse, AcmeOpError, AcmeConnection> =
  JsonRpc.request(() => ({
    method: "math/add",
    input: AddRequest,
    output: AddResponse,
    serviceErrors: AcmeServiceErrors,
    protocol: AcmeProtocol,
  }));

const find: API.OperationMethod<FindRequest, Thing, ThingNotFound | AcmeOpError, AcmeConnection> =
  JsonRpc.request(() => ({
    method: "thing/find",
    input: FindRequest,
    output: Thing,
    errors: [ThingNotFound],
    serviceErrors: AcmeServiceErrors,
    protocol: AcmeProtocol,
  }));

const wait: API.OperationMethod<WaitRequest, Empty, AcmeOpError, AcmeConnection> = JsonRpc.request(
  () => ({
    method: "job/wait",
    input: WaitRequest,
    output: Empty,
    serviceErrors: AcmeServiceErrors,
    protocol: AcmeProtocol,
  }),
);

const log: API.OperationMethod<LogLine, void, AcmeNotifyError, AcmeConnection> =
  JsonRpc.notification(() => ({ method: "log/write", input: LogLine, protocol: AcmeProtocol }));

const inbound = {
  add: JsonRpc.inboundRequest<AddRequest, AddResponse, AcmeHandlerError>("math/add", () => ({
    input: AddRequest,
    output: AddResponse,
  })),
  find: JsonRpc.inboundRequest<FindRequest, Thing, ThingNotFound | AcmeHandlerError>(
    "thing/find",
    () => ({ input: FindRequest, output: Thing }),
  ),
  wait: JsonRpc.inboundRequest<WaitRequest, Empty, AcmeHandlerError>("job/wait", () => ({
    input: WaitRequest,
    output: Empty,
  })),
  log: JsonRpc.inboundNotification<LogLine>("log/write", () => ({ input: LogLine })),
};

interface AcmeHandlers<R = never> {
  readonly add?: (params: AddRequest) => Effect.Effect<AddResponse, AcmeHandlerError, R>;
  readonly find?: (
    params: FindRequest,
  ) => Effect.Effect<Thing, ThingNotFound | AcmeHandlerError, R>;
  readonly wait?: (params: WaitRequest) => Effect.Effect<Empty, AcmeHandlerError, R>;
  readonly log?: (params: LogLine) => Effect.Effect<void, never, R>;
}

const acmeHandlers = <R = never>(implementation: AcmeHandlers<R>): JsonRpc.Handlers<R> =>
  JsonRpc.handlers(inbound, implementation);

const logLines: Effect.Effect<
  Stream.Stream<LogLine>,
  never,
  AcmeConnection | Scope.Scope
> = JsonRpc.notifications(AcmeProtocol, inbound.log);

// =============================================================================
// Harness
// =============================================================================

const run = <A, E>(effect: Effect.Effect<A, E, Scope.Scope>): Promise<A> =>
  Effect.runPromise(Effect.scoped(effect));

const on =
  (connection: JsonRpc.Connection) =>
  <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, Exclude<R, AcmeConnection>> =>
    Effect.provideService(effect, AcmeConnection, connection);

/** Two ends of one connection, each with its own handlers. */
const pair = <RL = never, RR = never>(left: AcmeHandlers<RL> = {}, right: AcmeHandlers<RR> = {}) =>
  Effect.gen(function* () {
    const [leftTransport, rightTransport] = yield* JsonRpc.memoryPair;
    return {
      left: yield* AcmeProtocol.connect(leftTransport, { handlers: acmeHandlers(left) }),
      right: yield* AcmeProtocol.connect(rightTransport, { handlers: acmeHandlers(right) }),
    };
  });

/** The raw lines of one end of a connection. */
const rawEnd = (peer: JsonRpc.Transport) =>
  Effect.gen(function* () {
    const outgoing = yield* Queue.make<string, Cause.Done>();
    const incoming = yield* Queue.make<unknown, Cause.Done>();
    yield* Effect.forkScoped(peer.send(Stream.fromQueue(outgoing)));
    yield* Effect.forkScoped(
      Stream.runForEach(peer.incoming, (text) =>
        Effect.sync(() => Queue.offerUnsafe(incoming, JSON.parse(text))),
      ),
    );
    return {
      send: (line: string) => Queue.offer(outgoing, line),
      sendJson: (message: unknown) => Queue.offer(outgoing, JSON.stringify(message)),
      next: Queue.take(incoming),
      hangUp: Queue.end(outgoing),
    };
  });

/** One end of a connection with untyped handlers, and the other end's raw lines. */
const wiredWith = <R = never>(handlers: JsonRpc.Handlers<R>) =>
  Effect.gen(function* () {
    const [transport, peer] = yield* JsonRpc.memoryPair;
    const other = yield* rawEnd(peer);
    const connection = yield* AcmeProtocol.connect(transport, { handlers });
    return { connection, ...other };
  });

/** One end of a connection, and the other end's raw lines. */
const wired = <R = never>(handlers: AcmeHandlers<R> = {}) => wiredWith(acmeHandlers(handlers));

const requestOf = (id: number, method: string, params?: unknown) => ({
  jsonrpc: "2.0",
  id,
  method,
  ...(params === undefined ? {} : { params }),
});

const internalError = (id: number) => ({
  jsonrpc: "2.0",
  id,
  error: { code: -32603, message: "Internal error" },
});

const unprintable = (): unknown => Object.create(null);
const throwingToString = { toString: () => unprintable() };

beforeEach(() => {
  reported.length = 0;
});

// =============================================================================
// Types
// =============================================================================

describe("types", () => {
  test("an operation requires its connection and fails with no HTTP error", () => {
    const inferred = JsonRpc.request(() => ({
      method: "thing/find",
      input: Schema.Struct({ id: Schema.String }),
      output: Schema.Struct({ name: Schema.String }),
      errors: [ThingNotFound],
      serviceErrors: AcmeServiceErrors,
      protocol: AcmeProtocol,
    }));
    type Call = ReturnType<typeof inferred>;
    expectTypeOf<Effect.Services<Call>>().toEqualTypeOf<AcmeConnection>();
    expectTypeOf<Effect.Error<Call>>().toEqualTypeOf<
      | ThingNotFound
      | MethodNotFound
      | InvalidParams
      | RequestCancelled
      | UnknownAcmeError
      | AcmeParseError
      | JsonRpc.ProtocolViolation
      | JsonRpc.TransportClosed
      | InvalidInput
      | SdkError
    >();
    expectTypeOf<Effect.Services<Call>>().not.toExtend<HttpClient.HttpClient>();
    expectTypeOf<HttpClientError.HttpClientError>().not.toExtend<Effect.Error<Call>>();
    expectTypeOf<Effect.Success<Call>>().toEqualTypeOf<{ readonly name: string }>();
    expectTypeOf<Parameters<typeof inferred>[0]>().toEqualTypeOf<{ readonly id: string }>();
  });

  test("a notification returns nothing and fails only with what sending fails with", () => {
    type Call = ReturnType<typeof log>;
    expectTypeOf<Effect.Success<Call>>().toEqualTypeOf<void>();
    expectTypeOf<Effect.Error<Call>>().toEqualTypeOf<
      JsonRpc.TransportClosed | InvalidInput | SdkError
    >();
    expectTypeOf<Effect.Services<Call>>().toEqualTypeOf<AcmeConnection>();
  });

  test("handlers that use the connection do not add it to what connect requires", () => {
    const handlers = acmeHandlers({
      add: ({ a, b }) => Effect.as(Effect.ignore(log({ line: "" })), { sum: a + b }),
    });
    expectTypeOf(handlers).toEqualTypeOf<JsonRpc.Handlers<AcmeConnection>>();
    const connecting = Effect.flatMap(JsonRpc.memoryPair, ([transport]) =>
      AcmeProtocol.connect(transport, { handlers }),
    );
    expectTypeOf<Effect.Services<typeof connecting>>().toEqualTypeOf<Scope.Scope>();
  });
});

// =============================================================================
// Both directions on one connection
// =============================================================================

describe("requests", () => {
  test("each end calls the other on the same connection", async () => {
    const result = await run(
      Effect.gen(function* () {
        const { left, right } = yield* pair(
          { add: ({ a, b }) => Effect.succeed({ sum: a + b }) },
          { add: ({ a, b }) => Effect.succeed({ sum: a * b }) },
        );
        return {
          fromLeft: yield* on(left)(add({ a: 2, b: 3 })),
          fromRight: yield* on(right)(add({ a: 2, b: 3 })),
        };
      }),
    );
    expect(result).toEqual({ fromLeft: { sum: 6 }, fromRight: { sum: 5 } });
  });

  test("an operation is yieldable, like every OperationMethod", async () => {
    const result = await run(
      Effect.gen(function* () {
        const { left } = yield* pair({}, { add: ({ a, b }) => Effect.succeed({ sum: a + b }) });
        return yield* on(left)(
          Effect.gen(function* () {
            const bound = yield* add;
            return yield* bound({ a: 1, b: 1 });
          }),
        );
      }),
    );
    expect(result).toEqual({ sum: 2 });
  });

  test("the wire carries JSON-RPC 2.0 and nothing else", async () => {
    const lines = await run(
      Effect.gen(function* () {
        const { connection, sendJson, next } = yield* wired();
        const calling = yield* Effect.forkScoped(on(connection)(add({ a: 1, b: 2 })));
        const request = yield* next;
        yield* sendJson({ jsonrpc: "2.0", id: 1, result: { sum: 3 } });
        yield* on(connection)(log({ line: "done" }));
        return { request, result: yield* Fiber.join(calling), notification: yield* next };
      }),
    );
    expect(lines).toEqual({
      request: { jsonrpc: "2.0", id: 1, method: "math/add", params: { a: 1, b: 2 } },
      result: { sum: 3 },
      notification: { jsonrpc: "2.0", method: "log/write", params: { line: "done" } },
    });
  });

  test("inbound requests run concurrently", async () => {
    const order = await run(
      Effect.gen(function* () {
        const finished: string[] = [];
        const gates = {
          first: yield* Deferred.make<void>(),
          second: yield* Deferred.make<void>(),
        };
        const started = yield* Queue.make<string>();
        const { left } = yield* pair(
          {},
          {
            wait: ({ name }) =>
              Effect.gen(function* () {
                yield* Queue.offer(started, name);
                yield* Deferred.await(name === "first" ? gates.first : gates.second);
                finished.push(name);
                return {};
              }),
          },
        );
        const first = yield* Effect.forkScoped(on(left)(wait({ name: "first" })));
        const second = yield* Effect.forkScoped(on(left)(wait({ name: "second" })));
        expect([yield* Queue.take(started), yield* Queue.take(started)]).toEqual([
          "first",
          "second",
        ]);
        yield* Deferred.succeed(gates.second, undefined);
        yield* Fiber.join(second);
        yield* Deferred.succeed(gates.first, undefined);
        yield* Fiber.join(first);
        return finished;
      }),
    );
    expect(order).toEqual(["second", "first"]);
  });

  test("handlers run in the context they were bound in, with their own connection", async () => {
    class Greeting extends Context.Service<Greeting, string>()("test/Greeting") {}
    const lines = await run(
      Effect.gen(function* () {
        const received = yield* Queue.make<string>();
        const { left } = yield* pair(
          { log: ({ line }) => Queue.offer(received, line) },
          {
            add: ({ a, b }) =>
              Effect.gen(function* () {
                yield* Effect.ignore(log({ line: `${yield* Greeting} ${a + b}` }));
                return { sum: a + b };
              }),
          },
        ).pipe(Effect.provideService(Greeting, "sum is"));
        yield* on(left)(add({ a: 2, b: 2 }));
        return yield* Queue.take(received);
      }),
    );
    expect(lines).toBe("sum is 4");
  });

  test("two connections of one protocol run side by side", async () => {
    const sums = await run(
      Effect.gen(function* () {
        const one = yield* pair({}, { add: ({ a, b }) => Effect.succeed({ sum: a + b }) });
        const two = yield* pair({}, { add: ({ a, b }) => Effect.succeed({ sum: a - b }) });
        return yield* Effect.all(
          [on(one.left)(add({ a: 5, b: 3 })), on(two.left)(add({ a: 5, b: 3 }))],
          { concurrency: "unbounded" },
        );
      }),
    );
    expect(sums).toEqual([{ sum: 8 }, { sum: 2 }]);
  });

  test("a sensitive member goes out plain and comes back Redacted", async () => {
    const seen = await run(
      Effect.gen(function* () {
        const { connection, sendJson, next } = yield* wired();
        const calling = yield* Effect.forkScoped(on(connection)(find({ id: "t1" })));
        yield* next;
        yield* sendJson({ jsonrpc: "2.0", id: 1, result: { id: "t1", token: "hunter2" } });
        const thing = yield* Fiber.join(calling);

        const served = yield* wired({
          find: ({ id }) => Effect.succeed({ id, token: Redacted.make("hunter2") }),
        });
        yield* served.sendJson({
          jsonrpc: "2.0",
          id: 9,
          method: "thing/find",
          params: { id: "t2" },
        });
        return { thing, answer: yield* served.next };
      }),
    );
    expect(Redacted.isRedacted(seen.thing.token)).toBe(true);
    expect(Redacted.value(seen.thing.token)).toBe("hunter2");
    expect(seen.answer).toEqual({ jsonrpc: "2.0", id: 9, result: { id: "t2", token: "hunter2" } });
  });
});

describe("notifications", () => {
  test("each end notifies the other, in order", async () => {
    const result = await run(
      Effect.gen(function* () {
        const toLeft: string[] = [];
        const toRight: string[] = [];
        const done = yield* Queue.make<string>();
        const record = (lines: string[]) => (params: LogLine) =>
          Effect.gen(function* () {
            yield* Effect.yieldNow;
            lines.push(params.line);
            if (params.line === "end") yield* Queue.offer(done, "end");
          });
        const { left, right } = yield* pair({ log: record(toLeft) }, { log: record(toRight) });
        for (const line of ["a", "b", "c", "end"]) yield* on(left)(log({ line }));
        for (const line of ["x", "y", "end"]) yield* on(right)(log({ line }));
        yield* Queue.take(done);
        yield* Queue.take(done);
        return { toLeft, toRight };
      }),
    );
    expect(result).toEqual({ toLeft: ["x", "y", "end"], toRight: ["a", "b", "c", "end"] });
  });

  test("a stream sees every notification from the moment it is yielded", async () => {
    const lines = await run(
      Effect.gen(function* () {
        const { left, right } = yield* pair();
        yield* on(right)(log({ line: "too early" }));
        yield* on(left)(add({ a: 1, b: 1 })).pipe(Effect.exit);
        const stream = yield* on(left)(logLines);
        for (const line of ["one", "two", "three"]) yield* on(right)(log({ line }));
        return yield* Stream.runCollect(Stream.take(stream, 3));
      }),
    );
    expect(lines).toEqual([{ line: "one" }, { line: "two" }, { line: "three" }]);
  });

  test("a stream ends when the connection does, after what was already received", async () => {
    const lines = await run(
      Effect.gen(function* () {
        const { connection, sendJson, hangUp } = yield* wired();
        const stream = yield* on(connection)(logLines);
        yield* sendJson({ jsonrpc: "2.0", method: "log/write", params: { line: "last words" } });
        yield* hangUp;
        return yield* Stream.runCollect(stream);
      }),
    );
    expect(lines).toEqual([{ line: "last words" }]);
  });

  test("a notification whose params do not match is dropped and reported", async () => {
    await run(
      Effect.gen(function* () {
        const received = yield* Queue.make<string>();
        const { sendJson } = yield* wired({ log: ({ line }) => Queue.offer(received, line) });
        yield* sendJson({ jsonrpc: "2.0", method: "log/write", params: { line: 7 } });
        yield* sendJson({ jsonrpc: "2.0", method: "log/write", params: { line: "ok" } });
        expect(yield* Queue.take(received)).toBe("ok");
      }),
    );
    expect(reported.map((problem) => [problem._tag, problem.message])).toEqual([
      ["JsonRpcProtocolViolation", expect.stringContaining("log/write: Expected string")],
    ]);
  });
});

// =============================================================================
// Errors
// =============================================================================

describe("errors", () => {
  test("a method without a handler is answered -32601, which is its typed error", async () => {
    const result = await run(
      Effect.gen(function* () {
        const { left } = yield* pair();
        const served = yield* wired();
        yield* served.sendJson({ jsonrpc: "2.0", id: "a", method: "no/such", params: {} });
        return {
          typed: yield* Effect.flip(on(left)(add({ a: 1, b: 2 }))),
          wire: yield* served.next,
        };
      }),
    );
    expect(result.typed).toBeInstanceOf(MethodNotFound);
    expect(result.typed).toMatchObject({ code: -32601, message: "Method not found: math/add" });
    expect(result.wire).toEqual({
      jsonrpc: "2.0",
      id: "a",
      error: { code: -32601, message: "Method not found: no/such" },
    });
  });

  test("params that do not match the schema are answered -32602", async () => {
    const result = await run(
      Effect.gen(function* () {
        const calls: AddRequest[] = [];
        const served = yield* wired({
          add: (params) => Effect.sync(() => (calls.push(params), { sum: 0 })),
        });
        yield* served.sendJson({ jsonrpc: "2.0", id: 1, method: "math/add", params: { a: 1 } });
        const missing = yield* served.next;
        yield* served.sendJson({ jsonrpc: "2.0", id: 2, method: "math/add" });
        const omitted = yield* served.next;

        const { left } = yield* pair({}, { add: () => Effect.succeed({ sum: 0 }) });
        const typed = yield* Effect.flip(left.request("math/add", { a: "1", b: 2 }));
        return { calls, missing, omitted, typed };
      }),
    );
    expect(result.calls).toEqual([]);
    expect(result.missing).toMatchObject({
      id: 1,
      error: { code: -32602, message: "Invalid params" },
    });
    expect(result.omitted).toMatchObject({ id: 2, error: { code: -32602 } });
    expect(result.typed).toBeInstanceOf(JsonRpc.ErrorResponse);
    expect(result.typed).toMatchObject({
      code: -32602,
      data: expect.stringContaining("Expected number"),
    });
  });

  test("a handler's typed failure crosses the wire as its class's code and comes back typed", async () => {
    const result = await run(
      Effect.gen(function* () {
        const served = yield* wired({
          find: ({ id }) => Effect.fail(new ThingNotFound({ message: `no ${id}`, data: { id } })),
        });
        yield* served.sendJson({
          jsonrpc: "2.0",
          id: 1,
          method: "thing/find",
          params: { id: "t9" },
        });
        const wire = yield* served.next;

        const { left } = yield* pair(
          {},
          {
            find: ({ id }) => Effect.fail(new ThingNotFound({ message: `no ${id}`, data: { id } })),
          },
        );
        return { wire, typed: yield* Effect.flip(on(left)(find({ id: "t9" }))) };
      }),
    );
    expect(result.wire).toEqual({
      jsonrpc: "2.0",
      id: 1,
      error: { code: -32004, message: "no t9", data: { id: "t9" } },
    });
    expect(result.typed).toBeInstanceOf(ThingNotFound);
    expect(result.typed).toMatchObject({ message: "no t9", data: { id: "t9" } });
    expect(Category.isNotFoundError(result.typed)).toBe(true);
  });

  test("a code no class declares falls back to the SDK's unknown error", async () => {
    const error = await run(
      Effect.gen(function* () {
        const { left } = yield* pair(
          {},
          {
            add: () =>
              Effect.fail(new JsonRpc.ErrorResponse({ code: 4242, message: "nope", data: [1] })),
          },
        );
        return yield* Effect.flip(on(left)(add({ a: 1, b: 2 })));
      }),
    );
    expect(error).toBeInstanceOf(UnknownAcmeError);
    expect(error).toMatchObject({ method: "math/add", code: 4242, message: "nope", data: [1] });
  });

  test("a handler that dies is answered -32603 without its cause, and reported", async () => {
    const answer = await run(
      Effect.gen(function* () {
        const served = yield* wired({
          add: () =>
            Effect.sync((): AddResponse => {
              throw new Error("secret detail");
            }),
        });
        yield* served.sendJson({
          jsonrpc: "2.0",
          id: 1,
          method: "math/add",
          params: { a: 1, b: 2 },
        });
        return yield* served.next;
      }),
    );
    expect(answer).toEqual({
      jsonrpc: "2.0",
      id: 1,
      error: { code: -32603, message: "Internal error" },
    });
    expect(reported).toHaveLength(1);
    expect(reported[0]).toBeInstanceOf(JsonRpc.HandlerDefect);
    expect(reported[0]!.message).toContain("secret detail");
  });

  test("a line that is not JSON is answered -32700 and reported", async () => {
    const answers = await run(
      Effect.gen(function* () {
        const { connection, send, sendJson, next } = yield* wired({
          add: ({ a, b }) => Effect.succeed({ sum: a + b }),
        });
        yield* send("{not json");
        const refusal = yield* next;
        yield* sendJson({ jsonrpc: "2.0", id: 1, method: "math/add", params: { a: 1, b: 2 } });
        void connection;
        return { refusal, after: yield* next };
      }),
    );
    expect(answers.refusal).toEqual({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: "Parse error" },
    });
    expect(answers.after).toEqual({ jsonrpc: "2.0", id: 1, result: { sum: 3 } });
    expect(reported).toHaveLength(1);
    expect(reported[0]).toBeInstanceOf(JsonRpc.ProtocolViolation);
    expect(reported[0]).toMatchObject({ reason: "ParseError", received: "{not json" });
    expect(Category.isParseError(reported[0])).toBe(true);
  });

  test("a batch is answered with one -32600 and reported", async () => {
    const answer = await run(
      Effect.gen(function* () {
        const { sendJson, next } = yield* wired({
          add: ({ a, b }) => Effect.succeed({ sum: a + b }),
        });
        yield* sendJson([
          { jsonrpc: "2.0", id: 1, method: "math/add", params: { a: 1, b: 2 } },
          { jsonrpc: "2.0", id: 2, method: "math/add", params: { a: 3, b: 4 } },
        ]);
        return yield* next;
      }),
    );
    expect(answer).toEqual({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32600, message: "Invalid request: batches are not supported" },
    });
    expect(reported.map((problem) => "reason" in problem && problem.reason)).toEqual(["Batch"]);
  });

  test("a null or fractional request id is refused", async () => {
    const answers = await run(
      Effect.gen(function* () {
        const { sendJson, next } = yield* wired({
          add: ({ a, b }) => Effect.succeed({ sum: a + b }),
        });
        yield* sendJson({ jsonrpc: "2.0", id: null, method: "math/add", params: { a: 1, b: 2 } });
        const nullId = yield* next;
        yield* sendJson({ jsonrpc: "2.0", id: 1.5, method: "math/add", params: { a: 1, b: 2 } });
        return [nullId, yield* next];
      }),
    );
    expect(answers).toEqual([
      expect.objectContaining({ id: null, error: expect.objectContaining({ code: -32600 }) }),
      expect.objectContaining({ id: null, error: expect.objectContaining({ code: -32600 }) }),
    ]);
  });

  test("an input JSON cannot carry fails the call with InvalidInput", async () => {
    const error = await run(
      Effect.gen(function* () {
        const { left } = yield* pair();
        return yield* Effect.flip(left.request("math/add", { a: 1n }));
      }),
    );
    expect(error).toBeInstanceOf(InvalidInput);
  });

  test("strict response validation rejects a key the schema does not model", async () => {
    const result = await run(
      Effect.gen(function* () {
        const { connection, sendJson, next } = yield* wired();
        const answerWith = (id: number) =>
          Effect.andThen(next, sendJson({ jsonrpc: "2.0", id, result: { sum: 3, carry: 1 } }));
        const lenient = yield* Effect.forkScoped(on(connection)(add({ a: 1, b: 2 })));
        yield* answerWith(1);
        const strict = yield* Effect.forkScoped(
          on(connection)(add({ a: 1, b: 2 })).pipe(
            Effect.provide(ResponseValidation.strict),
            Effect.flip,
          ),
        );
        yield* answerWith(2);
        return { lenient: yield* Fiber.join(lenient), strict: yield* Fiber.join(strict) };
      }),
    );
    expect(result.lenient).toEqual({ sum: 3, carry: 1 });
    expect(result.strict).toBeInstanceOf(AcmeParseError);
    expect(result.strict).toMatchObject({ body: { sum: 3, carry: 1 } });
    expect(String((result.strict as AcmeParseError).cause)).toContain("carry");
  });
});

// =============================================================================
// Cancellation
// =============================================================================

describe("cancellation", () => {
  test("interrupting a call sends the cancel notification, and its late answer is ignored", async () => {
    const result = await run(
      Effect.gen(function* () {
        const { connection, sendJson, next } = yield* wired();
        const calling = yield* Effect.forkScoped(on(connection)(wait({ name: "job" })));
        const request = yield* next;
        yield* Fiber.interrupt(calling);
        const cancel = yield* next;
        yield* sendJson({
          jsonrpc: "2.0",
          id: 1,
          error: { code: -32800, message: "Request cancelled" },
        });
        const again = yield* Effect.forkScoped(on(connection)(add({ a: 1, b: 2 })));
        const next_ = yield* next;
        yield* sendJson({ jsonrpc: "2.0", id: 2, result: { sum: 3 } });
        return { request, cancel, next: next_, sum: yield* Fiber.join(again) };
      }),
    );
    expect(result.request).toMatchObject({ id: 1, method: "job/wait" });
    expect(result.cancel).toEqual({ jsonrpc: "2.0", method: "$/cancel", params: { id: 1 } });
    expect(result.next).toMatchObject({ id: 2, method: "math/add" });
    expect(result.sum).toEqual({ sum: 3 });
    expect(reported).toEqual([]);
  });

  test("a call that completed sends no cancel notification", async () => {
    const lines = await run(
      Effect.gen(function* () {
        const { connection, sendJson, next } = yield* wired();
        const calling = yield* Effect.forkScoped(on(connection)(add({ a: 1, b: 2 })));
        yield* next;
        yield* sendJson({ jsonrpc: "2.0", id: 1, result: { sum: 3 } });
        yield* Fiber.join(calling);
        yield* Fiber.interrupt(calling);
        yield* on(connection)(log({ line: "after" }));
        return yield* next;
      }),
    );
    expect(lines).toMatchObject({ method: "log/write" });
  });

  test("the peer's cancel interrupts the handler, which is answered with the cancellation error", async () => {
    const result = await run(
      Effect.gen(function* () {
        const started = yield* Deferred.make<void>();
        const interrupted = yield* Deferred.make<void>();
        const served = yield* wired({
          wait: () =>
            Effect.andThen(Deferred.succeed(started, undefined), Effect.never).pipe(
              Effect.onInterrupt(() => Deferred.succeed(interrupted, undefined)),
            ),
        });
        yield* served.sendJson({
          jsonrpc: "2.0",
          id: 7,
          method: "job/wait",
          params: { name: "job" },
        });
        yield* Deferred.await(started);
        yield* served.sendJson({ jsonrpc: "2.0", method: "$/cancel", params: { id: 7 } });
        yield* Deferred.await(interrupted);
        const answer = yield* served.next;
        yield* served.sendJson({ jsonrpc: "2.0", method: "$/cancel", params: { id: 7 } });
        yield* served.sendJson({ jsonrpc: "2.0", method: "$/cancel", params: { id: 99 } });
        yield* on(served.connection)(log({ line: "still here" }));
        return { answer, after: yield* served.next };
      }),
    );
    expect(result.answer).toEqual({
      jsonrpc: "2.0",
      id: 7,
      error: { code: -32800, message: "Request cancelled" },
    });
    expect(result.after).toMatchObject({ method: "log/write" });
  });

  test("end to end: interrupting the caller interrupts the handler on the other end", async () => {
    const exit = await run(
      Effect.gen(function* () {
        const started = yield* Deferred.make<void>();
        const interrupted = yield* Deferred.make<void>();
        const { left } = yield* pair(
          {},
          {
            wait: () =>
              Effect.andThen(Deferred.succeed(started, undefined), Effect.never).pipe(
                Effect.onInterrupt(() => Deferred.succeed(interrupted, undefined)),
              ),
          },
        );
        const calling = yield* Effect.forkScoped(on(left)(wait({ name: "job" })));
        yield* Deferred.await(started);
        yield* Fiber.interrupt(calling);
        yield* Deferred.await(interrupted);
        return yield* Fiber.await(calling);
      }),
    );
    expect(Exit.hasInterrupts(exit)).toBe(true);
  });
});

// =============================================================================
// The end of a connection
// =============================================================================

describe("closing", () => {
  test("when the peer hangs up, every waiting request fails and every handler is interrupted", async () => {
    const result = await run(
      Effect.gen(function* () {
        const started = yield* Deferred.make<void>();
        const interrupted = yield* Deferred.make<void>();
        const { connection, sendJson, next, hangUp } = yield* wired({
          wait: () =>
            Effect.andThen(Deferred.succeed(started, undefined), Effect.never).pipe(
              Effect.onInterrupt(() => Deferred.succeed(interrupted, undefined)),
            ),
        });
        const first = yield* Effect.forkScoped(Effect.flip(on(connection)(add({ a: 1, b: 2 }))));
        const second = yield* Effect.forkScoped(Effect.flip(on(connection)(wait({ name: "x" }))));
        yield* next;
        yield* next;
        yield* sendJson({ jsonrpc: "2.0", id: 5, method: "job/wait", params: { name: "theirs" } });
        yield* Deferred.await(started);
        yield* hangUp;
        yield* Deferred.await(interrupted);
        return {
          errors: [yield* Fiber.join(first), yield* Fiber.join(second)],
          closed: yield* connection.closed,
          after: yield* Effect.flip(on(connection)(add({ a: 1, b: 2 }))),
          notify: yield* Effect.flip(on(connection)(log({ line: "anyone?" }))),
        };
      }),
    );
    for (const error of [...result.errors, result.closed, result.after, result.notify]) {
      expect(error).toBeInstanceOf(JsonRpc.TransportClosed);
      expect(error).toMatchObject({ message: "the peer closed the connection" });
    }
    expect(Category.isNetworkError(result.closed)).toBe(true);
  });

  test("closing the scope ends the connection for both ends, after what was sent is written", async () => {
    const result = await run(
      Effect.gen(function* () {
        const [leftTransport, rightTransport] = yield* JsonRpc.memoryPair;
        const received = yield* Queue.make<string>();
        const right = yield* AcmeProtocol.connect(rightTransport, {
          handlers: acmeHandlers({ log: ({ line }) => Queue.offer(received, line) }),
        });
        const scope = yield* Scope.make();
        const left = yield* Scope.provide(AcmeProtocol.connect(leftTransport), scope);
        const waiting = yield* Effect.forkScoped(Effect.flip(on(left)(wait({ name: "x" }))));
        yield* on(left)(log({ line: "goodbye" }));
        yield* Scope.close(scope, Exit.void);
        return {
          line: yield* Queue.take(received),
          left: yield* Fiber.join(waiting),
          right: yield* right.closed,
        };
      }),
    );
    expect(result.line).toBe("goodbye");
    expect(result.left).toMatchObject({
      _tag: "JsonRpcTransportClosed",
      message: "the connection was closed",
    });
    expect(result.right).toMatchObject({ message: "the peer closed the connection" });
  });

  test("a transport that fails closes the connection with its cause", async () => {
    const error = await run(
      Effect.gen(function* () {
        const connection = yield* AcmeProtocol.connect(
          JsonRpc.fromStreams({
            readable: Stream.never,
            writable: Sink.fail("disk full"),
          }),
        );
        return yield* Effect.flip(on(connection)(add({ a: 1, b: 2 })));
      }),
    );
    expect(error).toBeInstanceOf(JsonRpc.TransportClosed);
    expect(error).toMatchObject({
      message: "the transport could not be written",
      cause: "disk full",
    });
  });
});

// =============================================================================
// Methods the protocol does not define
// =============================================================================

describe("extension methods", () => {
  test("untyped requests and notifications are sent and received by name", async () => {
    const result = await run(
      Effect.gen(function* () {
        const [leftTransport, rightTransport] = yield* JsonRpc.memoryPair;
        const heard = yield* Queue.make<readonly [string, unknown]>();
        yield* AcmeProtocol.connect(rightTransport, {
          handlers: {
            unhandledRequest: (method, params) =>
              method.startsWith("_")
                ? Effect.succeed({ method, params })
                : Effect.fail(JsonRpc.methodNotFound(method)),
            unhandledNotification: (method, params) => Queue.offer(heard, [method, params]),
          },
        });
        const left = yield* AcmeProtocol.connect(leftTransport);
        yield* left.notify("_acme/ping", { n: 1 });
        return {
          echoed: yield* left.request("_acme/echo", { hello: "world" }),
          refused: yield* Effect.flip(left.request("acme/echo", {})),
          heard: yield* Queue.take(heard),
        };
      }),
    );
    expect(result.echoed).toEqual({ method: "_acme/echo", params: { hello: "world" } });
    expect(result.refused).toMatchObject({ _tag: "JsonRpcErrorResponse", code: -32601 });
    expect(result.heard).toEqual(["_acme/ping", { n: 1 }]);
  });
});

// =============================================================================
// Transports
// =============================================================================

const encoder = new TextEncoder();
const decoder = new TextDecoder();

describe("byte transports", () => {
  test("web streams: a line split across chunks, and inside a character, is one message", async () => {
    const result = await run(
      Effect.gen(function* () {
        const toUs = new TransformStream<Uint8Array, Uint8Array>();
        const fromUs = new TransformStream<Uint8Array, Uint8Array>();
        const received = yield* Queue.make<string>();
        const connection = yield* AcmeProtocol.connect(
          JsonRpc.fromWebStreams({ readable: toUs.readable, writable: fromUs.writable }),
          { handlers: acmeHandlers({ log: ({ line }) => Queue.offer(received, line) }) },
        );
        const theirs = { reader: fromUs.readable.getReader(), writer: toUs.writable.getWriter() };
        const write = (bytes: Uint8Array) => Effect.promise(() => theirs.writer.write(bytes));
        const read = Effect.promise(() => theirs.reader.read()).pipe(
          Effect.map(({ value }) => decoder.decode(value)),
        );

        const calling = yield* Effect.forkScoped(on(connection)(add({ a: 1, b: 2 })));
        const requestLine = yield* read;
        const answer = encoder.encode('{"jsonrpc":"2.0","id":1,"result":{"sum":3}}\r\n');
        yield* write(answer.slice(0, 9));
        yield* write(answer.slice(9, 30));
        yield* write(answer.slice(30));
        const sum = yield* Fiber.join(calling);

        const note = encoder.encode(
          '\n{"jsonrpc":"2.0","method":"log/write","params":{"line":"caf\u00e9"}}\n',
        );
        const insideCharacter = note.indexOf(0xc3) + 1;
        yield* write(note.slice(0, insideCharacter));
        yield* write(note.slice(insideCharacter));
        return { requestLine, sum, line: yield* Queue.take(received) };
      }),
    );
    expect(result.requestLine).toBe(
      '{"jsonrpc":"2.0","id":1,"method":"math/add","params":{"a":1,"b":2}}\n',
    );
    expect(result.sum).toEqual({ sum: 3 });
    expect(result.line).toBe("caf\u00e9");
  });

  test("closing the scope closes the write side, which ends the other end", async () => {
    const closed = await run(
      Effect.gen(function* () {
        const leftToRight = new TransformStream<Uint8Array, Uint8Array>();
        const rightToLeft = new TransformStream<Uint8Array, Uint8Array>();
        const right = yield* AcmeProtocol.connect(
          JsonRpc.fromWebStreams({
            readable: leftToRight.readable,
            writable: rightToLeft.writable,
          }),
          { handlers: acmeHandlers({ add: ({ a, b }) => Effect.succeed({ sum: a + b }) }) },
        );
        const scope = yield* Scope.make();
        const left = yield* Scope.provide(
          AcmeProtocol.connect(
            JsonRpc.fromWebStreams({
              readable: rightToLeft.readable,
              writable: leftToRight.writable,
            }),
          ),
          scope,
        );
        expect(yield* on(left)(add({ a: 20, b: 22 }))).toEqual({ sum: 42 });
        yield* Scope.close(scope, Exit.void);
        return yield* right.closed;
      }),
    );
    expect(closed).toMatchObject({ message: "the peer closed the connection" });
  });

  test("Node streams carry the same messages through NodeStream and NodeSink", async () => {
    const result = await run(
      Effect.gen(function* () {
        const leftToRight = new PassThrough();
        const rightToLeft = new PassThrough();
        const transport = (readable: PassThrough, writable: PassThrough) =>
          JsonRpc.fromStreams({
            readable: NodeStream.fromReadable({ evaluate: () => readable }),
            writable: NodeSink.fromWritable({ evaluate: () => writable, onError: String }),
          });
        const right = yield* AcmeProtocol.connect(transport(leftToRight, rightToLeft), {
          handlers: acmeHandlers({ add: ({ a, b }) => Effect.succeed({ sum: a + b }) }),
        });
        const scope = yield* Scope.make();
        const left = yield* Scope.provide(
          AcmeProtocol.connect(transport(rightToLeft, leftToRight)),
          scope,
        );
        const sum = yield* on(left)(add({ a: 4, b: 5 }));
        yield* Scope.close(scope, Exit.void);
        return { sum, closed: yield* right.closed };
      }),
    );
    expect(result.sum).toEqual({ sum: 9 });
    expect(result.closed).toMatchObject({ message: "the peer closed the connection" });
  });

  test("an Effect Socket carries the same messages", async () => {
    const sum = await run(
      Effect.gen(function* () {
        const leftToRight = new TransformStream<Uint8Array, Uint8Array>();
        const rightToLeft = new TransformStream<Uint8Array, Uint8Array>();
        const socket = (
          readable: ReadableStream<Uint8Array>,
          writable: WritableStream<Uint8Array>,
        ) => Socket.fromTransformStream(Effect.succeed({ readable, writable }));
        yield* AcmeProtocol.connect(
          JsonRpc.fromSocket(yield* socket(leftToRight.readable, rightToLeft.writable)),
          { handlers: acmeHandlers({ add: ({ a, b }) => Effect.succeed({ sum: a + b }) }) },
        );
        const left = yield* AcmeProtocol.connect(
          JsonRpc.fromSocket(yield* socket(rightToLeft.readable, leftToRight.writable)),
        );
        return yield* on(left)(add({ a: 40, b: 2 }));
      }),
    );
    expect(sum).toEqual({ sum: 42 });
  });
});

// =============================================================================
// How a handler ends
// =============================================================================

describe("handler exits", () => {
  test("a request handler interrupted by no one is answered -32603 and reported", async () => {
    const answer = await run(
      Effect.gen(function* () {
        const { sendJson, next } = yield* wiredWith({ unhandledRequest: () => Effect.interrupt });
        yield* sendJson(requestOf(1, "x"));
        return yield* next;
      }),
    );
    expect(answer).toEqual(internalError(1));
    expect(reported.map((problem) => problem.message)).toEqual([
      "the handler of x was interrupted",
    ]);
  });

  test("a request cancelled in the chunk it arrived in is answered with the cancellation error", async () => {
    const answer = await run(
      Effect.gen(function* () {
        const { sendJson, next } = yield* wiredWith({ unhandledRequest: () => Effect.never });
        yield* Effect.all(
          [
            sendJson(requestOf(1, "x")),
            sendJson({ jsonrpc: "2.0", method: "$/cancel", params: { id: 1 } }),
          ],
          { discard: true },
        );
        return yield* next;
      }),
    );
    expect(answer).toMatchObject({ id: 1, error: { code: -32800 } });
    expect(reported).toEqual([]);
  });

  test("a request handler that dies with a value that cannot be printed is answered and reported", async () => {
    const answers = await run(
      Effect.gen(function* () {
        const { sendJson, next } = yield* wiredWith({
          unhandledRequest: (method) =>
            Effect.die(method === "bare" ? unprintable() : throwingToString),
        });
        yield* sendJson(requestOf(1, "bare"));
        yield* sendJson(requestOf(2, "throwing"));
        return [yield* next, yield* next];
      }),
    );
    expect(answers).toEqual([internalError(1), internalError(2)]);
    expect(reported.map((problem) => problem._tag)).toEqual([
      "JsonRpcHandlerDefect",
      "JsonRpcHandlerDefect",
    ]);
  });

  test("a notification handler that is interrupted, or dies unprintably, does not stop delivery", async () => {
    const result = await run(
      Effect.gen(function* () {
        const heard = yield* Queue.make<string>();
        const { connection, sendJson } = yield* wiredWith({
          unhandledNotification: (method) =>
            method === "interrupt"
              ? Effect.interrupt
              : method === "bare"
                ? Effect.die(unprintable())
                : method === "throwing"
                  ? Effect.die(throwingToString)
                  : Queue.offer(heard, method),
          unhandledRequest: () => Effect.succeed("alive"),
        });
        for (const method of ["interrupt", "one", "bare", "two", "throwing", "three"]) {
          yield* sendJson({ jsonrpc: "2.0", method });
        }
        return {
          heard: [yield* Queue.take(heard), yield* Queue.take(heard), yield* Queue.take(heard)],
          closed: yield* Effect.timeoutOption(connection.closed, "20 millis"),
        };
      }),
    );
    expect(result.heard).toEqual(["one", "two", "three"]);
    expect(Option.isNone(result.closed)).toBe(true);
    expect(reported.map((problem) => problem._tag)).toEqual([
      "JsonRpcHandlerDefect",
      "JsonRpcHandlerDefect",
      "JsonRpcHandlerDefect",
    ]);
    expect(reported[0]!.message).toBe("the handler of interrupt was interrupted");
  });

  test("a result JSON has no value for is answered -32603, and undefined is null", async () => {
    const answers = await run(
      Effect.gen(function* () {
        const results: Record<string, unknown> = {
          function: () => 1,
          symbol: Symbol("s"),
          toJSON: { toJSON: () => undefined },
          bigint: 1n,
          undefined: undefined,
        };
        const { sendJson, next } = yield* wiredWith({
          unhandledRequest: (method) => Effect.succeed(results[method]),
        });
        const answers: unknown[] = [];
        for (const [index, method] of Object.keys(results).entries()) {
          yield* sendJson(requestOf(index + 1, method));
          answers.push(yield* next);
        }
        return answers;
      }),
    );
    expect(answers).toEqual([
      internalError(1),
      internalError(2),
      internalError(3),
      internalError(4),
      { jsonrpc: "2.0", id: 5, result: null },
    ]);
    expect(reported.map((problem) => problem.message)).toEqual([
      "the result of function cannot be sent: JSON has no value for it",
      "the result of symbol cannot be sent: JSON has no value for it",
      "the result of toJSON cannot be sent: JSON has no value for it",
      expect.stringContaining("the result of bigint cannot be sent: "),
    ]);
  });

  test("error data JSON cannot carry is left out, and that is reported", async () => {
    const answer = await run(
      Effect.gen(function* () {
        const { sendJson, next } = yield* wiredWith({
          unhandledRequest: () =>
            Effect.fail(new JsonRpc.ErrorResponse({ code: 7, message: "no", data: { n: 1n } })),
        });
        yield* sendJson(requestOf(1, "x"));
        return yield* next;
      }),
    );
    expect(answer).toEqual({ jsonrpc: "2.0", id: 1, error: { code: 7, message: "no" } });
    expect(reported.map((problem) => problem.message)).toEqual([
      expect.stringContaining("the error data of x cannot be sent: "),
    ]);
  });

  test("an id is free once its response is written, and a late cancel does not reach its next use", async () => {
    const answers = await run(
      Effect.gen(function* () {
        const [transport, peer] = yield* JsonRpc.memoryPair;
        const { sendJson, next } = yield* rawEnd(peer);
        const reporting = yield* Deferred.make<void>();
        const release = yield* Deferred.make<void>();
        let calls = 0;
        yield* JsonRpc.connect(transport, {
          cancellation,
          report: () =>
            Effect.andThen(Deferred.succeed(reporting, undefined), Deferred.await(release)),
          setup: (connection) =>
            connection.handle({
              unhandledRequest: () => (++calls === 1 ? Effect.die("first") : Effect.interrupt),
            }),
        });
        yield* sendJson(requestOf(1, "x"));
        const first = yield* next;
        yield* Deferred.await(reporting);
        yield* sendJson({ jsonrpc: "2.0", method: "$/cancel", params: { id: 1 } });
        yield* sendJson(requestOf(1, "x"));
        const second = yield* next;
        yield* Deferred.succeed(release, undefined);
        return [first, second];
      }),
    );
    expect(answers).toEqual([internalError(1), internalError(1)]);
  });
});

// =============================================================================
// Handler scopes
// =============================================================================

describe("handler scopes", () => {
  const answering = (value: string) => ({
    requests: new Map([["m", () => Effect.succeed(value)]]),
  });
  const fallingBackTo = (value: string) => ({ unhandledRequest: () => Effect.succeed(value) });

  test("releasing a scope restores the request handler it shadowed", async () => {
    const results = await run(
      Effect.gen(function* () {
        const { connection, sendJson, next } = yield* wiredWith(answering("outer"));
        const inner = yield* Scope.make();
        yield* Scope.provide(connection.handle(answering("inner")), inner);
        yield* sendJson(requestOf(1, "m"));
        const shadowed = yield* next;
        yield* Scope.close(inner, Exit.void);
        yield* sendJson(requestOf(2, "m"));
        return [shadowed, yield* next];
      }),
    );
    expect(results).toEqual([
      { jsonrpc: "2.0", id: 1, result: "inner" },
      { jsonrpc: "2.0", id: 2, result: "outer" },
    ]);
  });

  test("scopes release in any order, for a method and for the fallback", async () => {
    const results = await run(
      Effect.gen(function* () {
        const { connection, sendJson, next } = yield* wiredWith({});
        const first = yield* Scope.make();
        const second = yield* Scope.make();
        yield* Scope.provide(
          connection.handle({ ...answering("first"), ...fallingBackTo("first fallback") }),
          first,
        );
        yield* Scope.provide(
          connection.handle({ ...answering("second"), ...fallingBackTo("second fallback") }),
          second,
        );
        const ask = (id: number, method: string) =>
          Effect.andThen(sendJson(requestOf(id, method)), next);
        yield* Scope.close(first, Exit.void);
        const afterFirst = [yield* ask(1, "m"), yield* ask(2, "other")];
        yield* Scope.close(second, Exit.void);
        return [...afterFirst, yield* ask(3, "m"), yield* ask(4, "other")];
      }),
    );
    expect(results).toEqual([
      { jsonrpc: "2.0", id: 1, result: "second" },
      { jsonrpc: "2.0", id: 2, result: "second fallback" },
      expect.objectContaining({ id: 3, error: expect.objectContaining({ code: -32601 }) }),
      expect.objectContaining({ id: 4, error: expect.objectContaining({ code: -32601 }) }),
    ]);
  });
});

// =============================================================================
// What is sent
// =============================================================================

describe("sending", () => {
  test("params that are neither an object nor an array fail with InvalidInput and send nothing", async () => {
    const result = await run(
      Effect.gen(function* () {
        const { connection, next } = yield* wiredWith({});
        const errors = [
          yield* Effect.flip(connection.request("m", 5)),
          yield* Effect.flip(connection.request("m", "text")),
          yield* Effect.flip(connection.notify("m", true)),
          yield* Effect.flip(connection.notify("m", () => 1)),
        ];
        yield* connection.notify("m", [1, 2]);
        yield* connection.notify("m", null);
        return { errors, lines: [yield* next, yield* next] };
      }),
    );
    for (const error of result.errors) expect(error).toBeInstanceOf(InvalidInput);
    expect(result.errors[0]).toMatchObject({
      message: "JSON-RPC params are an object or an array, got a number",
    });
    expect(result.lines).toEqual([
      { jsonrpc: "2.0", method: "m", params: [1, 2] },
      { jsonrpc: "2.0", method: "m" },
    ]);
  });

  test("a write side that dies closes the connection", async () => {
    const error = await run(
      Effect.gen(function* () {
        const connection = yield* AcmeProtocol.connect(
          JsonRpc.fromStreams({ readable: Stream.never, writable: Sink.die(unprintable()) }),
        );
        return yield* Effect.flip(connection.request("m", {}));
      }),
    );
    expect(error).toBeInstanceOf(JsonRpc.TransportClosed);
    expect(error).toMatchObject({ message: expect.stringContaining("the connection failed: ") });
  });

  test("a write side that stops before the connection ends closes the connection", async () => {
    const result = await run(
      Effect.gen(function* () {
        const connection = yield* AcmeProtocol.connect({
          incoming: Stream.never,
          send: () => Effect.void,
        });
        return {
          closed: yield* connection.closed,
          error: yield* Effect.flip(connection.request("m", {})),
        };
      }),
    );
    expect(result.error).toBeInstanceOf(JsonRpc.TransportClosed);
    expect(result.closed).toMatchObject({ message: "the transport stopped writing" });
  });

  test("an interrupt at any point of a call cancels what it sent", async () => {
    const lost: number[] = [];
    for (let turns = 0; turns < 60; turns++) {
      const lines = await run(
        Effect.gen(function* () {
          const { connection, next } = yield* wiredWith({});
          const calling = yield* Effect.forkScoped(
            Effect.provideService(
              connection.request("job/wait", {}),
              References.MaxOpsBeforeYield,
              1,
            ),
            { startImmediately: false },
          );
          for (let turn = 0; turn < turns; turn++) yield* Effect.yieldNow;
          yield* Fiber.interrupt(calling);
          yield* connection.notify("done", {});
          const lines: Array<{ readonly method?: string }> = [];
          while (lines.at(-1)?.method !== "done") {
            lines.push((yield* next) as { readonly method?: string });
          }
          return lines.map((line) => line.method);
        }),
      );
      if (lines.includes("job/wait") && !lines.includes("$/cancel")) lost.push(turns);
    }
    expect(lost).toEqual([]);
  });
});

// =============================================================================
// Message size
// =============================================================================

describe("message size", () => {
  const bytes = (text: string) => new TextEncoder().encode(text);
  const noteLine = (line: string) =>
    `${JSON.stringify({ jsonrpc: "2.0", method: "log/write", params: { line } })}\n`;

  const reading = (
    chunks: Stream.Stream<Uint8Array>,
    maxMessageBytes: number | undefined,
    written: string[] = [],
  ) =>
    Effect.gen(function* () {
      const heard = yield* Queue.make<string>();
      const connection = yield* AcmeProtocol.connect(
        JsonRpc.fromStreams({
          readable: chunks,
          writable: Sink.forEach((chunk: Uint8Array) =>
            Effect.sync(() => void written.push(new TextDecoder().decode(chunk))),
          ),
          ...(maxMessageBytes === undefined ? {} : { maxMessageBytes }),
        }),
        { handlers: acmeHandlers({ log: ({ line }) => Queue.offer(heard, line) }) },
      );
      return { heard, connection };
    });

  test("a line over the limit closes the connection without waiting for its newline", async () => {
    const written: string[] = [];
    const result = await run(
      Effect.gen(function* () {
        const { heard, connection } = yield* reading(
          Stream.concat(
            Stream.make(bytes(`${noteLine("before")}${"x".repeat(80)}`), bytes("x".repeat(80))),
            Stream.never,
          ),
          128,
          written,
        );
        const waiting = yield* Effect.forkScoped(Effect.flip(connection.request("m", {})));
        const closed = yield* connection.closed;
        return {
          heard: yield* Queue.takeAll(heard),
          closed,
          waiting: yield* Fiber.join(waiting),
        };
      }),
    );
    expect(result.heard).toEqual(["before"]);
    expect(result.closed).toBeInstanceOf(JsonRpc.TransportClosed);
    expect(result.closed).toMatchObject({
      message: "the peer sent a message larger than 128 bytes",
    });
    expect(result.waiting).toBe(result.closed);
    expect(reported).toHaveLength(1);
    expect(reported[0]).toMatchObject({
      _tag: "JsonRpcProtocolViolation",
      reason: "TooLarge",
      message: "a message is larger than 128 bytes",
    });
    expect(written.map((line) => JSON.parse(line))).toContainEqual({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32600, message: "Invalid request: a message is larger than 128 bytes" },
    });
  });

  test("a line of exactly the limit is read, and so is a last line without a newline", async () => {
    const line = noteLine("fits").trimEnd();
    const heard = await run(
      Effect.gen(function* () {
        const { heard, connection } = yield* reading(
          Stream.make(bytes(`${line}\r\n\n`), bytes(line.slice(0, 10)), bytes(line.slice(10))),
          bytes(line).length + 1,
        );
        yield* connection.closed;
        return yield* Queue.takeAll(heard);
      }),
    );
    expect(heard).toEqual(["fits", "fits"]);
    expect(reported).toEqual([]);
  });

  test("the limit follows the MaxMessageBytes layer, and one that is no size closes the connection", async () => {
    const result = await run(
      Effect.gen(function* () {
        const chunks = Stream.concat(Stream.make(bytes(noteLine("x".repeat(100)))), Stream.never);
        const layered = yield* reading(chunks, undefined).pipe(
          Effect.provide(MaxMessageBytes.of(64)),
        );
        const own = yield* reading(chunks, 1024).pipe(Effect.provide(MaxMessageBytes.of(64)));
        const invalid = yield* reading(chunks, -1);
        return {
          closed: [yield* layered.connection.closed, yield* invalid.connection.closed],
          heard: yield* Queue.take(own.heard),
        };
      }),
    );
    expect(result.closed.map((closed) => closed.message)).toEqual([
      "the peer sent a message larger than 64 bytes",
      "maxMessageBytes must be a positive whole number, got -1",
    ]);
    expect(result.heard).toBe("x".repeat(100));
  });
});

// =============================================================================
// Socket frames
// =============================================================================

describe("socket frames", () => {
  test("a text frame is one message whatever it contains, and bytes are lines", async () => {
    const result = await run(
      Effect.gen(function* () {
        const frames = yield* Queue.make<string | Uint8Array>();
        const written: Array<string | Uint8Array | Socket.CloseEvent> = [];
        const socket = Socket.make({
          reader: Effect.succeed({
            pull: Effect.map(Queue.take(frames), (frame) => [frame] as const),
            upgrade: () => Effect.void,
          }),
          writer: Effect.succeed({
            write: (chunk) => Effect.sync(() => void written.push(chunk)),
            writeAll: () => Effect.void,
          }),
        });
        const heard = yield* Queue.make<string>();
        const connection = yield* AcmeProtocol.connect(
          JsonRpc.fromSocket(socket, { maxMessageBytes: 200 }),
          { handlers: { unhandledNotification: (method) => Queue.offer(heard, method) } },
        );
        const encode = (text: string) => new TextEncoder().encode(text);
        yield* Queue.offer(frames, '{\n  "jsonrpc": "2.0",\n  "method": "pretty"\n}');
        yield* Queue.offer(frames, encode('{"jsonrpc":"2.0","method":"first"}\n{"jsonrpc":"2.0",'));
        yield* Queue.offer(frames, encode('"method":"second"}\n'));
        const methods = [
          yield* Queue.take(heard),
          yield* Queue.take(heard),
          yield* Queue.take(heard),
        ];
        yield* connection.notify("out", {});
        yield* Queue.offer(frames, JSON.stringify({ jsonrpc: "2.0", method: "é".repeat(90) }));
        return { methods, closed: yield* connection.closed, written };
      }),
    );
    expect(result.methods).toEqual(["pretty", "first", "second"]);
    expect(reported.map((problem) => problem.message)).toEqual([
      "a message is larger than 200 bytes",
    ]);
    expect(result.closed).toMatchObject({
      message: "the peer sent a message larger than 200 bytes",
    });
    expect(result.written[0]).toBe('{"jsonrpc":"2.0","method":"out","params":{}}\n');
  });
});
