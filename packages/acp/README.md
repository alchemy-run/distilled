# @distilled.cloud/acp

Effect-native [Agent Client Protocol](https://agentclientprotocol.com) SDK generated from the protocol's published JSON Schema. Covers both sides of a connection, the client (an editor) and the agent, with typed methods, handlers and wire errors.

## Installation

```bash
npm install @distilled.cloud/acp effect
```

The quick start also uses `@effect/platform-node` to read and write the agent's stdio.

## Quick Start

A client starts the agent as a child process and talks to it over its stdio:

```typescript
import { spawn } from "node:child_process";
import * as NodeSink from "@effect/platform-node/NodeSink";
import * as NodeStream from "@effect/platform-node/NodeStream";
import { Console, Effect } from "effect";
import * as Acp from "@distilled.cloud/acp";
import * as Client from "@distilled.cloud/acp/v1/client";

const program = Effect.gen(function* () {
  const agent = yield* Effect.acquireRelease(
    Effect.sync(() => spawn("my-agent", ["--acp"], { stdio: ["pipe", "pipe", "inherit"] })),
    (child) => Effect.sync(() => child.kill()),
  );
  const transport = Acp.fromStreams({
    readable: NodeStream.fromReadable({ evaluate: () => agent.stdout }),
    writable: NodeSink.fromWritable({ evaluate: () => agent.stdin, onError: String }),
  });

  const connection = yield* Acp.AcpProtocol.connect(transport, {
    handlers: Client.handlers({
      updateSession: ({ update }) => Console.log(update),
      requestPermission: ({ options }) =>
        Effect.succeed({
          outcome:
            options[0] === undefined
              ? { outcome: "cancelled" }
              : { outcome: "selected", optionId: options[0].optionId },
        }),
    }),
  });

  return yield* Effect.gen(function* () {
    yield* Client.initialize({ protocolVersion: 1, clientCapabilities: {} });
    const { sessionId } = yield* Client.newSession({ cwd: process.cwd(), mcpServers: [] });
    const { stopReason } = yield* Client.prompt({
      sessionId,
      prompt: [{ type: "text", text: "Summarize this repository" }],
    });
    return stopReason;
  }).pipe(Effect.provideService(Acp.AcpConnection, connection));
});

program.pipe(Effect.scoped, Effect.runPromise).then(console.log);
```

## Roles and versions

| Import | What it holds |
| --- | --- |
| `@distilled.cloud/acp` | The connection (`AcpConnection`, `AcpProtocol`), the transports (`fromStreams`, `fromWebStreams`, `fromSocket`, `memoryPair`) and the error classes |
| `@distilled.cloud/acp/v1`, `/v2` | The protocol's types and schemas |
| `@distilled.cloud/acp/v1/client`, `/v2/client` | What a client sends to an agent, and `handlers` for what it answers |
| `@distilled.cloud/acp/v1/agent`, `/v2/agent` | What an agent sends to a client, and `handlers` for what it answers |

v1 is the stable protocol. v2 is in Preview: its schema may still change between releases.

An agent is the mirror image of the client above: it connects with `Agent.handlers({ initialize, newSession, prompt, ... })` and, inside a handler, calls `Agent.updateSession` and `Agent.requestPermission` on the same connection. A method without a handler is answered `-32601` (`MethodNotFound`).

Interrupting a call sends `$/cancel_request`, which interrupts the handler on the other end. A request fails with the class of its wire error: `ResourceNotFound` (`-32002`), `AuthenticationRequired` (`-32000`), `RequestCancelled` (`-32800`), the JSON-RPC errors, and `UnsupportedProtocolVersion` (`-32022`) in v2. A handler fails with one of these classes to answer with its code. A call a handler makes can fail it directly: an error with a wire code is answered with that code, and any other error with `-32603`.

## Unknown variants

Most v2 unions are open: next to the variants the schema names, they take any variant whose tag is new. A known tag is checked against its variant, so `{ type: "image" }` without `data` and `mimeType` fails to compile and fails validation. Every other tag falls into the union's `...Other` variant, which keeps all its members.

Send your own variant with a tag that starts with `_`, the prefix ACP reserves for extensions:

```typescript
import type { ContentBlock } from "@distilled.cloud/acp/v2";

const block: ContentBlock = { type: "_acme/diagram", source: "graph TD; A-->B" };
```

When you read one, handle the variants you know and leave the rest to `default`. There `block` is `ContentBlockOther`, with its tag and the rest of its members:

```typescript
const describe = (block: ContentBlock): string => {
  switch (block.type) {
    case "text":
      return block.text;
    case "image":
    case "audio":
      return block.mimeType;
    case "resource_link":
    case "resource":
      return "a resource";
    default:
      return `unsupported content: ${block.type}`;
  }
};
```

A tag that is any `string`, or a literal without the `_` prefix, does not compile as an unknown variant. Guard it first:

```typescript
import type { ContentBlockOther } from "@distilled.cloud/acp/v2";

const KNOWN: ReadonlyArray<string> = ["text", "image", "audio", "resource_link", "resource"];
const isUnknown = (tag: string): tag is ContentBlockOther["type"] => !KNOWN.includes(tag);

const fromWire = (tag: string, fields: Record<string, unknown>): ContentBlock | undefined =>
  isUnknown(tag) ? { ...fields, type: tag } : undefined;
```

## Unstable schema

Each protocol version also publishes an unstable schema: the methods and fields ACP has not stabilised yet, such as `session/fork`, `providers/*`, `quota/status` and `mcp/message`, and the capabilities agents already advertise for them. Those modules import from `unstable/`:

```typescript
import * as Client from "@distilled.cloud/acp/unstable/v1/client";

const { sessionId } = yield* Client.forkSession({ sessionId: parent, cwd: process.cwd() });
```

| Import | What it holds |
| --- | --- |
| `@distilled.cloud/acp/unstable/v1`, `/unstable/v2` | The unstable schema's types and schemas |
| `@distilled.cloud/acp/unstable/v1/client`, `/unstable/v2/client` | What a client sends to an agent, and `handlers` for what it answers |
| `@distilled.cloud/acp/unstable/v1/agent`, `/unstable/v2/agent` | What an agent sends to a client, and `handlers` for what it answers |

The unstable modules can change in any release, without a major version. They run on the same connection and errors as the stable ones, and add `QuotaExceeded` (`-32003`) and `Overloaded` (`-32004`). The proxy role (`proxy/initialize`, `proxy/successor`) is not generated.
