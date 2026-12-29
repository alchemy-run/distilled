# @distilled.cloud/dev-to

Effect-native [DEV](https://dev.to) ([Forem](https://developers.forem.com/api/v1))
API v1 SDK, generated from Forem's official OpenAPI 3.0 specification
([`forem/forem` `swagger/v1/api_v1.json`](https://github.com/forem/forem/blob/main/swagger/v1/api_v1.json),
also served live at `https://dev.to/api/v1/openapi.json`).

Every operation of the spec is exported from the package root (`164`
operations): articles, comments, users, organizations, image uploads, tags,
reactions, followers, reading list, podcast episodes, videos, pages,
analytics, trends, concepts, events, surveys, billboards, and admin endpoints.

## Installation

```bash
npm install @distilled.cloud/dev-to effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as DevTo from "@distilled.cloud/dev-to";

const program = Effect.gen(function* () {
  const articles = yield* DevTo.getArticles({ per_page: 5 });
  const first = articles[0];
  if (!first?.id) return null;
  return yield* DevTo.getArticle({ id: first.id });
});

const Live = Layer.mergeAll(FetchHttpClient.layer, DevTo.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

- `DEV_TO_API_KEY` (optional) -- sent as the `api-key` header. Omit (or use
  `DevTo.anonymous()`) for public read endpoints.
- `DEV_TO_BEARER_TOKEN` (optional) -- delegated RS256 JWT sent as
  `Authorization: Bearer`.
- `DEV_TO_API_BASE_URL` (optional) -- Forem instance origin, default
  `https://dev.to`.

Every request sends `Accept: application/vnd.forem.api-v1+json` to route to
Forem's API v1.
