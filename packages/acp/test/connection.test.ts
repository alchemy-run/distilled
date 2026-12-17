import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Redacted from "effect/Redacted";
import type * as Scope from "effect/Scope";
import { describe, expect, test } from "vitest";
import {
  AcpConnection,
  AcpProtocol,
  memoryPair,
  MethodNotFound,
  ResourceNotFound,
  type Connection,
} from "../src/index.ts";
import * as V1Agent from "../src/services/v1/agent.ts";
import * as V1Client from "../src/services/v1/client.ts";
import type { UpdateSessionNotification } from "../src/services/v2.ts";
import * as Agent from "../src/services/v2/agent.ts";
import * as Client from "../src/services/v2/client.ts";

const run = <A, E>(effect: Effect.Effect<A, E, Scope.Scope>): Promise<A> =>
  Effect.runPromise(Effect.scoped(effect));

const on =
  (connection: Connection) =>
  <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, Exclude<R, AcpConnection>> =>
    Effect.provideService(effect, AcpConnection, connection);

const info = { name: "test", version: "1.0.0" };

describe("v2", () => {
  test("a client and an agent talk over one connection, both ways", async () => {
    const result = await run(
      Effect.gen(function* () {
        const [clientEnd, agentEnd] = yield* memoryPair;
        const updates: UpdateSessionNotification[] = [];
        const permissionAsked = yield* Deferred.make<string>();
        const started = yield* Deferred.make<void>();
        const interrupted = yield* Deferred.make<void>();
        const mcpServers: unknown[] = [];

        yield* AcpProtocol.connect(agentEnd, {
          handlers: Agent.handlers({
            initialize: (params) =>
              Effect.succeed({ protocolVersion: params.protocolVersion, info }),
            newSession: (params) =>
              Effect.sync(() => {
                mcpServers.push(...(params.mcpServers ?? []));
                return { sessionId: "s-1" };
              }),
            prompt: (params) =>
              params.prompt.some((block) => block.type === "text" && block.text === "wait")
                ? Effect.andThen(Deferred.succeed(started, undefined), Effect.never).pipe(
                    Effect.onInterrupt(() => Deferred.succeed(interrupted, undefined)),
                  )
                : Effect.gen(function* () {
                    yield* Agent.updateSession({
                      sessionId: params.sessionId,
                      update: {
                        sessionUpdate: "agent_message_chunk",
                        messageId: "m-1",
                        content: { type: "text", text: "thinking" },
                      },
                    });
                    const answer = yield* Agent.requestPermission({
                      sessionId: params.sessionId,
                      title: "Run the tests?",
                      options: [{ optionId: "yes", name: "Yes", kind: "allow_once" }],
                    });
                    return {
                      messageId: answer.outcome.outcome === "selected" ? "allowed" : "denied",
                    };
                  }),
            resumeSession: (params) =>
              Effect.fail(
                new ResourceNotFound({
                  code: -32002,
                  message: `session ${params.sessionId} not found`,
                }),
              ),
          }),
        });

        const client = yield* AcpProtocol.connect(clientEnd, {
          handlers: Client.handlers({
            updateSession: (notification) => Effect.sync(() => void updates.push(notification)),
            requestPermission: (params) =>
              Effect.as(Deferred.succeed(permissionAsked, params.title), {
                outcome: { outcome: "selected", optionId: params.options[0]!.optionId },
              }),
          }),
        });

        const initialized = yield* on(client)(
          Client.initialize({ protocolVersion: 2, info: { name: "client", version: "0.1.0" } }),
        );
        const session = yield* on(client)(
          Client.newSession({
            cwd: "/tmp",
            mcpServers: [
              {
                type: "stdio",
                name: "files",
                command: "mcp-files",
                args: [],
                env: [{ name: "API_KEY", value: Redacted.make("secret123") }],
              },
            ],
          }),
        );
        const prompted = yield* on(client)(
          Client.prompt({ sessionId: session.sessionId, prompt: [{ type: "text", text: "hi" }] }),
        );
        const unknown = yield* on(client)(Client.listSessions({})).pipe(Effect.flip);
        const notFound = yield* on(client)(
          Client.resumeSession({ sessionId: "gone", cwd: "/tmp" }),
        ).pipe(Effect.flip);

        const waiting = yield* Effect.forkScoped(
          on(client)(
            Client.prompt({
              sessionId: session.sessionId,
              prompt: [{ type: "text", text: "wait" }],
            }),
          ),
        );
        yield* Deferred.await(started);
        yield* Fiber.interrupt(waiting);
        yield* Deferred.await(interrupted);

        return {
          initialized,
          session,
          prompted,
          updates,
          asked: yield* Deferred.await(permissionAsked),
          unknown,
          notFound,
          mcpServers,
        };
      }),
    );
    expect(result.initialized).toMatchObject({ protocolVersion: 2, info });
    expect(result.session.sessionId).toBe("s-1");
    expect(result.mcpServers).toEqual([
      {
        type: "stdio",
        name: "files",
        command: "mcp-files",
        args: [],
        env: [
          {
            name: "API_KEY",
            value: expect.toSatisfy(
              (value) => Redacted.isRedacted(value) && Redacted.value(value) === "secret123",
            ),
          },
        ],
      },
    ]);
    expect(result.prompted.messageId).toBe("allowed");
    expect(result.asked).toBe("Run the tests?");
    expect(result.updates).toEqual([
      {
        sessionId: "s-1",
        update: {
          sessionUpdate: "agent_message_chunk",
          messageId: "m-1",
          content: { type: "text", text: "thinking" },
        },
      },
    ]);
    expect(result.unknown).toBeInstanceOf(MethodNotFound);
    expect(result.unknown).toMatchObject({ code: -32601 });
    expect(result.notFound).toBeInstanceOf(ResourceNotFound);
    expect(result.notFound).toMatchObject({ code: -32002, message: "session gone not found" });
  });

  test("a handler whose own call fails answers the peer with that call's error", async () => {
    const failure = await run(
      Effect.gen(function* () {
        const [clientEnd, agentEnd] = yield* memoryPair;
        yield* AcpProtocol.connect(agentEnd, {
          handlers: Agent.handlers({
            prompt: (params) =>
              Effect.map(
                Agent.requestPermission({
                  sessionId: params.sessionId,
                  title: "Run the tests?",
                  options: [{ optionId: "yes", name: "Yes", kind: "allow_once" }],
                }),
                () => ({ messageId: "m-1" }),
              ),
          }),
        });
        const client = yield* AcpProtocol.connect(clientEnd);
        return yield* on(client)(
          Client.prompt({ sessionId: "s-1", prompt: [{ type: "text", text: "hi" }] }),
        ).pipe(Effect.flip);
      }),
    );
    expect(failure).toBeInstanceOf(MethodNotFound);
    expect(failure).toMatchObject({ code: -32601 });
  });
});

describe("v1", () => {
  test("the handshake", async () => {
    const result = await run(
      Effect.gen(function* () {
        const [clientEnd, agentEnd] = yield* memoryPair;
        yield* AcpProtocol.connect(agentEnd, {
          handlers: V1Agent.handlers({
            initialize: (params) =>
              Effect.succeed({ protocolVersion: params.protocolVersion, agentCapabilities: {} }),
          }),
        });
        const client = yield* AcpProtocol.connect(clientEnd);
        return yield* on(client)(V1Client.initialize({ protocolVersion: 1 }));
      }),
    );
    expect(result).toEqual({ protocolVersion: 1, agentCapabilities: {} });
  });
});
