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
