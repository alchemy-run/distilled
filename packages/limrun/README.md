# @distilled.cloud/limrun

Effect-native SDK for [limrun](https://www.npmjs.com/package/@distilled.cloud/limrun).

## Installation

```bash
npm install @distilled.cloud/limrun effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Limrun from "@distilled.cloud/limrun";

const program = Effect.gen(function* () {
  const instance = yield* Limrun.createAndroidInstance({
    wait: true,
    metadata: { labels: { env: "ci" } },
    spec: { inactivityTimeout: "1m", hardTimeout: "10m" },
  });

  yield* Limrun.deleteAndroidInstance({ id: instance.metadata.id });

  return instance.status.state;
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Limrun.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Inside a macOS instance

`Signaling`, `PortForward` and `DestinationTunnel` keep a WebSocket open to one
instance. Each has a `connect` layer: the connection is open for the program
you provide it to. They need `Limrun.instanceConnectionFor(instance)` and a
`Socket.WebSocketConstructor` (`Socket.layerWebSocketConstructorGlobal` on any
runtime with a global `WebSocket`).

```ts
import * as Signaling from "@distilled.cloud/limrun/Signaling";

const pid = Effect.gen(function* () {
  const app = yield* Signaling.launchApp({ bundleId: "com.apple.Safari" });
  yield* Signaling.typeText({ text: "limrun.com" });
  yield* Signaling.pressKey({ key: "enter" });
  return app.pid;
}).pipe(Effect.provide(Signaling.connect()));
```

A destination tunnel works the other way round: the guest opens connections,
and `dial` answers each one.

```ts
import * as DestinationTunnel from "@distilled.cloud/limrun/DestinationTunnel";

const tunnel = DestinationTunnel.done().pipe(
  Effect.provide(
    DestinationTunnel.connect({
      selectors: ["localhost:3000"],
      dial: ({ host, port }) => connectTo(host, port),
    }),
  ),
);
```
