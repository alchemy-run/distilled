# @distilled.cloud/keenable

Effect-native SDK for [Keenable](https://keenable.ai), a web search API for AI agents, generated from the OpenAPI document it serves at [`https://api.keenable.ai/openapi.json`](https://api.keenable.ai/openapi.json).

## Installation

```bash
npm install @distilled.cloud/keenable effect
```

## Quick start

Search, then read the pages found as markdown.

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Keenable from "@distilled.cloud/keenable";

const program = Effect.gen(function* () {
  const { results } = yield* Keenable.search({
    query: "Effect TypeScript library",
    max_results: 3,
  });
  const pages = yield* Keenable.fetchPages({
    urls: results.map((result) => result.url),
    content: { max_chars: 2000 },
  });
  return pages.results;
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Keenable.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise).then(console.log);
```

## Auth

- `KEENABLE_API_KEY`: an API key (`keen_...`) from the [console](https://app.keenable.ai/console/api-keys), sent as `X-API-Key`.
- `KEENABLE_API_BASE_URL` (optional): another API origin than `https://api.keenable.ai`.

`Keenable.fromApiKey({ apiKey, apiBaseUrl })` builds the same layer from a `Redacted` key.

### Without a key

`searchPublic` and `fetchPagesPublic` need no `Credentials` layer. Name your app in `xKeenableTitle`; Keenable limits these calls per IP address.

```ts
const program = Keenable.searchPublic({
  xKeenableTitle: "My App",
  query: "Effect TypeScript library",
});

program.pipe(Effect.provide(FetchHttpClient.layer), Effect.runPromise).then(console.log);
```

### Paid per request (x402)

`searchX402`, `selectX402` and `fetchPageX402` need no key either. A call without a payment fails with `PaymentRequired`, whose `headers["payment-required"]` holds the base64 offer. Sign it with an x402 client and call again with the result in `paymentSignature`. The receipt is in the response's `paymentResponse`. These calls are never retried for you.

## What is covered

- **Search and fetch:** `search`, `fetchPages`, and the keyless and x402 variants. The `*ByQueryString` operations are the `GET` form of the same search.
- **Time Machine** (the web as it was at a date): `searchTimeMachine`, `fetchTimeMachine`, `listTimeMachineVersions`.
- **Monitors** (a search that keeps running): `createMonitor`, `listMonitors`, `listMonitorDeliveries` and the rest of `/v2/monitors`.
- **Account:** `getAuthUser`, `getBilling`, `getUsage`, `submitFeedback`.

`listMonitors`, `listMonitorDeliveries` and `listMonitorDeliveryResults` have `.pages(input)` and `.items(input)`. `listMonitorDeliveries` pages oldest first; for `order: "desc"`, pass `before` yourself.

Operations Keenable marks deprecated (`/v1/monitors`, `GET /v1/fetch`, `/v1/time_machine`) are not generated.

## Errors

The status picks the error class. Keenable's own `code` is on the error's `body`:

```ts
Keenable.search({ query: "" }).pipe(
  Effect.catchTag("BadRequest", (error) => Effect.logError(error.message, error.body)),
);
```
