# @distilled.cloud/acp

Effect-native client for the [Agent Client Protocol](https://agentclientprotocol.com) (ACP), generated from its
[v1 JSON Schema](https://github.com/agentclientprotocol/agent-client-protocol/tree/main/schema/v1).

ACP is how an editor or any other program drives a coding agent (Claude Code, Codex, Gemini CLI, Grok and others):
JSON-RPC 2.0, one message per line, in both directions. This package is the client side. You call the agent's
methods as ordinary Effect operations, read its updates as a `Stream`, and answer what it asks with handlers.

## Installation

```bash
npm install @distilled.cloud/acp effect
```

## Quick start

The SDK never starts the agent. You open the connection and pass it in as an Effect `Socket`: a TCP or unix
socket, a WebSocket, or the stdin and stdout of a process you started.

```ts
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { Readable, Writable } from "node:stream";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import * as Acp from "@distilled.cloud/acp";

const agent = spawn("claude-code-acp", { stdio: ["pipe", "pipe", "inherit"] });

const program = Effect.gen(function* () {
  const socket = yield* Socket.fromTransformStream(
    Effect.succeed({
      readable: Readable.toWeb(agent.stdout) as ReadableStream<Uint8Array>,
      writable: Writable.toWeb(agent.stdin) as WritableStream<Uint8Array>,
    }),
  );

  yield* Effect.gen(function* () {
    yield* Acp.initialize({ protocolVersion: 1, clientCapabilities: { fs: { readTextFile: true } } });
    const { sessionId } = yield* Acp.newSession({ cwd: process.cwd(), mcpServers: [] });

    // What the agent says while it works.
    yield* Acp.sessionUpdates().pipe(
      Stream.runForEach(
        Result.match({
          onSuccess: ({ update }) => Effect.log(update.sessionUpdate),
          onFailure: (error) => Effect.logWarning("unreadable update", error),
        }),
      ),
      Effect.forkScoped,
    );

    const { stopReason } = yield* Acp.prompt({
      sessionId,
      prompt: [{ type: "text", text: "Fix the failing test" }],
    });
    yield* Effect.log(`done: ${stopReason}`);
  }).pipe(
    Effect.provide(
      Acp.connect({
        socket,
        // What the agent asks you. An ask with no handler is answered "method not found".
        onRequestPermission: ({ options }) =>
          Effect.succeed({ outcome: { outcome: "selected", optionId: options[0]!.optionId } }),
        onReadTextFile: ({ path }) => Effect.sync(() => ({ content: readFileSync(path, "utf8") })),
      }),
    ),
  );
});

program.pipe(Effect.scoped, Effect.runPromise).finally(() => agent.kill());
```

## Messages

| You | The agent |
| --- | --- |
| Call a request and get its reply: `initialize`, `newSession`, `prompt`, `loadSession`, `setSessionMode`, … | Answers it, or fails it with `AcpRequestFailed` (`code` is ACP's `ErrorCode`) |
| Send a notification: `cancelSession`, `cancelRequest` | Gets no reply |
| Read a stream: `sessionUpdates()`, `elicitationCompletes()`, `authStatusUpdates()` | Sends updates while it works |
| Answer with a handler on `connect`: `onRequestPermission`, `onReadTextFile`, `onWriteTextFile`, `onCreateTerminal`, … | Asks and waits for your answer. Fail with `Duplex.AskRefused` to send it an error |

The connection opens when the `connect` layer is built and closes with its scope. A broken or closed connection
fails what waits with `AcpConnectionError`; a message that is not JSON-RPC fails the waiting requests with `AcpParseError`.
The `body` of that error is `Redacted`, so a log does not show it; `Redacted.value(error.body)` reads it.

Each item of a stream is a `Result`. Under `ResponseValidation.strict` or `additionalProperties`, an update that does
not match its schema is a failed `Result` with an `AcpParseError`, and the stream goes on. Only the connection ends it.

## ACP v2 (unstable)

ACP v2 is a prerelease, so its client is under `unstable/` and can change in any release. It is generated from the
[v2 JSON Schema](https://github.com/agentclientprotocol/agent-client-protocol/tree/main/schema/v2) and has its own
`connect`: a connection speaks one version.

In v2, `prompt` returns when the agent accepts the message. The turn ends with a `state_update` whose `state` is `idle`.

```ts
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import type * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import * as Acp from "@distilled.cloud/acp/unstable/v2";

const ask = (socket: Socket.Socket, text: string) =>
  Effect.gen(function* () {
    const { protocolVersion } = yield* Acp.initialize({
      protocolVersion: 2,
      info: { name: "my-editor", version: "1.0.0" },
    });
    if (protocolVersion !== 2) return yield* Effect.fail("this agent does not speak v2" as const);

    const { sessionId } = yield* Acp.newSession({ cwd: process.cwd() });
    yield* Acp.prompt({ sessionId, prompt: [{ type: "text", text }] });
    yield* Acp.sessionUpdates().pipe(
      Stream.takeUntil(
        (item) =>
          Result.isSuccess(item) &&
          item.success.update.sessionUpdate === "state_update" &&
          item.success.update.state === "idle",
      ),
      Stream.runForEach((item) => Effect.log(item)),
    );
  }).pipe(
    Effect.provide(
      Acp.connect({
        socket,
        onRequestPermission: ({ options }) =>
          Effect.succeed({ outcome: { outcome: "selected", optionId: options[0]!.optionId } }),
      }),
    ),
  );
```
