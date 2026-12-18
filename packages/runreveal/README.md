# @distilled.cloud/runreveal

Effect-native [RunReveal](https://runreveal.com) SDK, generated from RunReveal's
official OpenAPI 3.0 specification. RunReveal serves the document only to
signed-in callers (`GET https://api.runreveal.com/openapi`), and its official
CLI embeds the same document: the spec mirror saves what
`runreveal openapi` writes from the latest
[RunReveal CLI release](https://github.com/runreveal/homebrew-runreveal/releases).
The API is documented at
[docs.runreveal.com/api-reference](https://docs.runreveal.com/api-reference).

Every operation of the spec is exported from the package root (`264`
operations): sources, logs queries, detections and managed detections,
investigations, alerts, notifications, pipelines and transforms, enrichments,
topics, dashboards, AI chat and agents, MCP servers, health checks and the
Slack bot.

## Installation

```bash
npm install @distilled.cloud/runreveal effect
```

## Quick start

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as RunReveal from "@distilled.cloud/runreveal";

const program = Effect.gen(function* () {
  const sources = yield* Stream.runCollect(RunReveal.listSources.items({}));
  const { result } = yield* RunReveal.queryLogs({
    query:
      "SELECT sourceType, count() AS events FROM logs WHERE receivedAt > now() - INTERVAL 1 DAY GROUP BY sourceType",
  });
  return { sources: sources.map((source) => source.name), rows: result?.rows };
});

const Live = Layer.mergeAll(FetchHttpClient.layer, RunReveal.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

Every response is RunReveal's envelope, `{ success, result }`: the payload is
`result`.

## Auth

- `RUNREVEAL_TOKEN` (required) -- a workspace API token, sent as
  `Authorization: Basic <token>`. Create one under Workspace settings, API
  tokens. The token picks the workspace. Or build the layer yourself with
  `RunReveal.fromApiToken({ apiToken: Redacted.make(token) })`.
- `RUNREVEAL_BASEURL` (optional) -- API origin, default
  `https://api.runreveal.com`.

These are the variables the official `runreveal` CLI reads.

## Pagination

List operations take a `cursor` and return `result.next`. `.pages(input)` and
`.items(input)` follow it until it is absent:

```ts
const detections = RunReveal.listDetections.items({ limit: 100 });
```

## Notes

- The spec types timestamps (`createdAt`, `updatedAt`, ...) as empty objects,
  so they are `unknown`.
- The spec types each source's, step's and agent's `settings` as an array of
  integers. No call of this SDK has run against a live workspace yet, so that
  type is unchecked.
