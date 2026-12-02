# @distilled.cloud/n8n

Effect-native SDK for the [n8n Public API](https://docs.n8n.io/api/), generated from
the OpenAPI document n8n's [API reference](https://docs.n8n.io/api/api-reference/)
renders (https://n8n-openapi-dfb.pages.dev/v1/openapi.yml).

It covers the whole Public API of an instance, on n8n Cloud or self-hosted:
workflows (create, update, publish, run, history, tags, transfer), executions,
credentials, data tables and their rows, projects, folders, tags, variables,
users, roles, source control, audit, community packages and the instance
settings.

## Installation

```bash
npm install @distilled.cloud/n8n effect
```

## Quick start

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as N8n from "@distilled.cloud/n8n";

const program = Effect.gen(function* () {
  // 1. Every active workflow, fetching more pages as the stream needs them.
  const workflows = yield* N8n.getWorkflows.items({ active: true }).pipe(Stream.runCollect);
  yield* Effect.log(`${workflows.length} active workflows`);

  // 2. The last failed executions of the first one.
  const [workflow] = workflows;
  if (workflow === undefined) return;
  const failed = yield* N8n.getExecutions({ workflowId: workflow.id, status: "error", limit: 5 });
  yield* Effect.log(`${failed.data.length} failed runs of ${workflow.name}`);

  // 3. Retry the most recent one on the workflow as it is saved now.
  const [last] = failed.data;
  if (last === undefined) return;
  const retry = yield* N8n.retryExecution({ executionId: Number(last.id), loadWorkflow: true });
  yield* Effect.log(`Retried as execution ${retry.id}: ${retry.status}`);
});

const Live = Layer.mergeAll(FetchHttpClient.layer, N8n.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

Create an API key in n8n (Settings > n8n API). `N8N_API_KEY` is sent as
`X-N8N-API-KEY`. `N8N_BASE_URL` is the instance's URL, such as
`https://your-name.app.n8n.cloud` or `http://localhost:5678`: the SDK calls
`<N8N_BASE_URL>/api/v1`. Both are required, and are read when the layer is
built; a missing one, or a URL with a path, fails the layer with `ConfigError`.

```ts
import { Redacted } from "effect";

const Credentials = N8n.fromApiKey({
  apiKey: Redacted.make(process.env.MY_N8N_KEY!),
  baseUrl: "https://your-name.app.n8n.cloud",
});
```

An API key's scopes (on plans that have them) limit what it may call: an
operation outside them fails with `Forbidden`.

## Pagination

The lists (workflows, executions, credentials, data tables and rows, projects,
tags, users, variables, ...) answer `{ data, nextCursor }`. Each has `.pages`
and `.items`, which follow `nextCursor` until it is null.
