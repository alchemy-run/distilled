# @distilled.cloud/surrealdb

Effect-native SDK for [surrealdb](https://www.npmjs.com/package/@distilled.cloud/surrealdb).

## Installation

```bash
npm install @distilled.cloud/surrealdb effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Surrealdb from "@distilled.cloud/surrealdb";

const program = Effect.gen(function* () {
  const result = yield* Surrealdb.getVersion({});
  return result;
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Surrealdb.CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

Required: `SURREALDB_API_KEY`. Optional: `SURREALDB_API_BASE_URL`. Sent as `Authorization: Bearer`.

## Namespace and database

Pass `nS` and `dB` to an operation to select them:

```ts
yield* Surrealdb.createSql({ nS: "app", dB: "main", body: "SELECT * FROM person;" });
```

They are sent as the `Surreal-NS` and `Surreal-DB` headers, which SurrealDB 1.1 and later reads. SurrealDB 1.0 reads only `NS` and `DB`, so it ignores this selection.
