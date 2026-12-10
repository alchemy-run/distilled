# @distilled.cloud/braintrust

Effect-native Braintrust SDK, generated from [braintrustdata/braintrust-openapi](https://github.com/braintrustdata/braintrust-openapi/blob/main/openapi/spec.json).

## Installation

```bash
npm install @distilled.cloud/braintrust effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Braintrust from "@distilled.cloud/braintrust";
import * as Projects from "@distilled.cloud/braintrust/projects";

const program = Effect.gen(function* () {
  const project = yield* Projects.createProject({ name: "my-project" });
  return project;
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Braintrust.CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

`BRAINTRUST_API_KEY` as `Authorization: Bearer`. Optional `BRAINTRUST_API_URL` (defaults to `https://api.braintrust.dev`, or `https://api-eu.braintrust.dev` for EU Cloud).
