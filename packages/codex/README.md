# @distilled.cloud/codex

Effect-native client for the [Codex app-server](https://github.com/openai/codex/tree/main/codex-rs/app-server), generated from its
[protocol schema](https://github.com/openai/codex/tree/main/codex-rs/app-server-protocol/schema/json).

`codex app-server` is how an editor or any other program drives Codex: JSON-RPC, one message per line, in both
directions. You start threads and turns as ordinary Effect operations, read what Codex does as `Stream`s, and
answer its approval requests with handlers.

## Installation

```bash
npm install @distilled.cloud/codex effect
```

## Quick start

The SDK never starts Codex. You open the connection and pass it in as an Effect `Socket`: the stdin and stdout of
a `codex app-server` you started, a unix socket, or a WebSocket.

```ts
import { spawn } from "node:child_process";
import { Readable, Writable } from "node:stream";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Result from "effect/Result";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import * as Codex from "@distilled.cloud/codex";

const server = spawn("codex", ["app-server"], { stdio: ["pipe", "pipe", "inherit"] });

const program = Effect.gen(function* () {
  const socket = yield* Socket.fromTransformStream(
    Effect.succeed({
      readable: Readable.toWeb(server.stdout) as ReadableStream<Uint8Array>,
      writable: Writable.toWeb(server.stdin) as WritableStream<Uint8Array>,
    }),
  );

  yield* Effect.gen(function* () {
    yield* Codex.initialize({ clientInfo: { name: "my-app", version: "1.0.0" } });
    yield* Codex.initialized();
    const { thread } = yield* Codex.threadStart({ cwd: process.cwd(), approvalPolicy: "untrusted" });

    // What Codex streams while it works.
    yield* Codex.itemAgentMessageDeltaNotifications().pipe(
      Stream.runForEach(
        Result.match({
          onSuccess: ({ delta }) => Effect.sync(() => process.stdout.write(delta)),
          onFailure: (error) => Effect.logWarning("unreadable message", error),
        }),
      ),
      Effect.forkScoped,
    );
    const completed = yield* Codex.turnCompletedNotifications().pipe(
      Stream.runHead,
      Effect.forkScoped,
    );

    yield* Codex.turnStart({
      threadId: thread.id,
      input: [{ type: "text", text: "Fix the failing test" }],
    });
    yield* Fiber.join(completed);
  }).pipe(
    Effect.provide(
      Codex.connect({
        socket,
        // What Codex asks you. An ask with no handler is answered "method not found".
        onCommandExecutionRequestApproval: ({ command }) =>
          Effect.succeed({ decision: command?.startsWith("rm ") ? "decline" : "accept" }),
      }),
    ),
  );
});

program.pipe(Effect.scoped, Effect.runPromise).finally(() => server.kill());
```

## Messages

| You | Codex |
| --- | --- |
| Call a request and get its reply: `threadStart`, `turnStart`, `turnInterrupt`, `threadResume`, `modelList`, `configRead`, … | Answers it, or fails it with `CodexRequestFailed` (`code` and `message` from the JSON-RPC error) |
| Send a notification: `initialized` | Gets no reply |
| Read a stream: `turnCompletedNotifications()`, `itemStartedNotifications()`, `itemAgentMessageDeltaNotifications()`, … | Sends updates while it works |
| Answer with a handler on `connect`: `onCommandExecutionRequestApproval`, `onFileChangeRequestApproval`, `onToolRequestUserInput`, … | Asks and waits for your answer. Fail with `Duplex.AskRefused` to send it an error |

The connection opens when the `connect` layer is built and closes with its scope. A broken or closed connection
fails what waits with `CodexConnectionError`; a message that is not JSON-RPC fails the waiting requests with
`CodexParseError`. The `body` of that error is `Redacted`, so a log does not show it; `Redacted.value(error.body)`
reads it.

Each item of a stream is a `Result`. Under `ResponseValidation.strict` or `additionalProperties`, a message that does
not match its schema is a failed `Result` with a `CodexParseError`, and the stream goes on. Only the connection ends it.

Experimental methods are left out: the schema this SDK is generated from is the stable one.
