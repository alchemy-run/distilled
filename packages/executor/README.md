# @distilled.cloud/executor

Effect-native SDK for the [Executor](https://executor.sh) management API,
generated from the OpenAPI document every self-hosted Executor instance serves
at `/openapi.json`.

## Installation

```bash
npm install @distilled.cloud/executor effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Executor from "@distilled.cloud/executor";

const program = Effect.gen(function* () {
  const context = yield* Executor.getContext({});
  return yield* Executor.listApps({ organization: context.slug });
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Executor.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

| Variable | Behavior |
|---|---|
| `EXECUTOR_URL` | Instance origin |
| `EXECUTOR_API_KEY` | Bearer API key via `fromApiKey` |

`fromApiKey({ apiKey, baseUrl, headers? })` takes `headers` as `Redacted` values sent on every request. `Authorization` and `executor-wire-revision` are reserved and fail with `ConfigError`.

## Spec source

The spec is mirrored as JSON in `specs/spec-mirror-executor`; corrections live in `patches/`. Run `pnpm generate executor` from the repository root to regenerate.
