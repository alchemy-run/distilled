# @distilled.cloud/instabox

Effect-native SDK for [Instabox](https://instabox.sh), cloud sandboxes for code and AI agents. Generated from [Instabox's OpenAPI description](https://api.instabox.sh/v1/openapi.json).

## Installation

```sh
npm install @distilled.cloud/instabox effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Instabox from "@distilled.cloud/instabox";
import * as Connections from "@distilled.cloud/instabox/connections";
import * as Machines from "@distilled.cloud/instabox/machines";

const program = Effect.gen(function* () {
  const machine = yield* Machines.getMachine({ id: "my-sandbox" });
  const result = yield* Connections.execCommand({ id: machine.id, cmd: "uname -a" });
  return result.stdout;
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Instabox.CredentialsFromEnv);
program.pipe(Effect.provide(Live), Effect.runPromise);
```

Each tag of the API is a module: `machines`, `connections`, `snapshots`, `orgs`, `secrets` and so on.

## Auth

`CredentialsFromEnv` reads `INSTABOX_API_KEY` and the optional `INSTABOX_API_URL`. In code, use one of:

- `Instabox.fromApiKey({ apiKey })`
- `Instabox.fromAccessToken({ accessToken })`, for a session or OAuth access token. Account routes, such as API keys and billing, take a session token and refuse API keys.

Operations that need no account, such as `Auth.startDeviceLogin` and `Auth.pollDeviceToken`, run without credentials. While the person has not decided, a poll fails with `AuthorizationPending` or `SlowDown`.

## Streaming

`execCommand.stream` emits a command's output as it is written:

```ts
import { Console, Stream } from "effect";

Connections.execCommand
  .stream({ id: "my-sandbox", cmd: "npm test" })
  .pipe(Stream.runForEach((event) => Console.log(event.event, event.data)));
```

`Machines.downloadMachineFile` returns its `body` as a stream of bytes, and `Machines.watchMachineDesktop` streams the desktop's status.

## Terminals and desktops

`@distilled.cloud/instabox/Sockets` opens WebSockets that close with their scope:

```ts
import { Effect } from "effect";
import * as Sockets from "@distilled.cloud/instabox/Sockets";

const program = Effect.gen(function* () {
  const terminal = yield* Sockets.openTerminal({ id: "my-sandbox" });
  yield* terminal.write(new TextEncoder().encode("ls\n"));
  return yield* terminal.pull;
}).pipe(Effect.scoped);
```

`openVnc` opens the desktop as raw VNC bytes, `openDesktopLink` does so from a shared link, and `openOrcaTunnel` opens an Orca endpoint. They need a `Socket.WebSocketConstructor`. `openTerminal` and `openVnc` send a header in the handshake, which browsers cannot do; on Node, use `NodeWS.layerWebSocketConstructor` from `@effect/platform-node/NodeWS`.
