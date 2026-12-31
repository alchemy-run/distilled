# @distilled.cloud/rivet

Effect-native SDK for the [Rivet](https://rivet.dev) engine API, generated from the engine's
[OpenAPI description](https://github.com/rivet-dev/rivet/blob/v3.1.7/engine/artifacts/openapi.json).
The same API serves Rivet Cloud and every self-hosted control plane.

## Installation

```bash
npm install @distilled.cloud/rivet effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Rivet from "@distilled.cloud/rivet";
import * as Pools from "@distilled.cloud/rivet/pools";

const program = Effect.gen(function* () {
  // Nodes can only join a pool that exists.
  const { pool } = yield* Pools.upsertPool({ pool: "default", namespace: "default" });
  const { nodes } = yield* Pools.listPoolNodes({ pool: pool.name, namespace: "default" });
  return nodes.filter((node) => node.connected).length;
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Rivet.CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

`RIVET_TOKEN` as `Authorization: Bearer`: the control plane's admin token, or a namespace
JWT from `auth.createAuthToken`. `RIVET_ENDPOINT` sets the control plane URL and defaults to
`https://api.rivet.dev`. It may carry the token in its userinfo instead
(`https://<namespace>:<token>@rivet.example.com`), the same form RivetKit nodes read.

## Errors

Rivet failures carry an `x-rivet-error: <group>.<code>` header. The ones callers act on are
typed per operation:

| Tag | Code | Raised by |
| --- | --- | --- |
| `PoolNotFound` | `pool.not_found` | `getPool`, `deletePool`, `listPoolNodes` |
| `NamespaceNotFound` | `namespace.not_found` | the `pools` operations, `createAuthToken`, `archiveNamespace` |
| `PoolNodesConnected` | `pool.nodes_connected` | `deletePool`, while nodes are still connected |
| `NamespaceAlreadyExists` | `namespace.name_not_unique` | `createNamespace` |
| `NamespaceProtected` | `namespace.protected` | `archiveNamespace`, for the `default` namespace |
| `NamespaceHasNodes`, `NamespaceHasForks` | `namespace.has_nodes`, `namespace.has_forks` | `archiveNamespace`, while nodes are connected or a fork is not archived |
| `NamespacePending`, `NamespaceFailed` | `namespace.pending`, `namespace.failed` | `archiveNamespace`, when the namespace's fork has not finished or failed |
| `NamespaceBackfillPending`, `NamespaceBackfillSkipped` | `namespace.backfill_pending`, `namespace.backfill_skipped` | `archiveNamespace`, for a namespace upgraded from an earlier release |
| `ActorForkPending` | `actor.fork_pending` | `forkActor`, when the copy outlasts the request; do not fork again |

Everything else surfaces as the shared HTTP status classes or `UnknownRivetError`, whose `code`
is the `<group>.<code>` pair.

A 404 without `x-rivet-ray-id` did not come from the engine, which sends that header on every
response. A platform's router answered instead, as Railway does while the engine behind it is
starting. It surfaces as `EngineNotReady`, never as a missing pool or namespace.
