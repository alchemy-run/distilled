# @distilled.cloud/hashnode

Effect-native [Hashnode](https://hashnode.com) GraphQL SDK, generated from
Hashnode's GraphQL introspection schema (`https://gql-beta.hashnode.com/`).
Every query and mutation root (`13` queries and `11` mutations across `136`
GraphQL types) is a lazy Query lens; combinators live in
`@distilled.cloud/core/query`.

## Installation

```bash
npm install @distilled.cloud/hashnode @distilled.cloud/core effect
```

## Quick start

```ts
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { Query } from "@distilled.cloud/core/query";
import { CredentialsFromEnv, GraphQLLive, Hashnode } from "@distilled.cloud/hashnode";

const tagInfo = Query.fn((slug: string) => {
  const tag = Hashnode.tag({ slug });
  return { id: tag.id, name: tag.name, postsCount: tag.postsCount };
});

const latestFeed = Query.fn((first: number) =>
  Hashnode.feed({ first }).pipe(
    Query.map((post) => ({
      id: post.id,
      title: post.title,
      slug: post.slug,
    })),
  ),
);

const program = Effect.gen(function* () {
  const tag = yield* tagInfo("javascript");
  const posts = yield* latestFeed(5);
  return { tag, posts };
});

const Live = GraphQLLive.pipe(
  Layer.provideMerge(FetchHttpClient.layer),
  Layer.provideMerge(CredentialsFromEnv),
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Errors

Every root carries the GraphQL error tags declared in
[`patches/graphql/00-errors.json`](patches/graphql/00-errors.json), matched on
`extensions.code`: `HashnodeUnauthenticated`, `HashnodeForbidden`,
`HashnodeNotFound`, `HashnodeBadUserInput`, and `HashnodeInternalError`.
Handle them with `Effect.catchTag`.

## Auth

- `HASHNODE_API_KEY` (optional) -- Personal Access Token sent bare as
  `Authorization: <token>`. Omit (or use `anonymous()`) for public read
  queries; required for `me`, Pro publication reads, and mutations
  (`publishPost`, `updatePost`, `removePost`, `createDraft`,
  `createImageUploadURL`, etc.).
- `HASHNODE_API_URL` (optional) -- override the GraphQL endpoint origin,
  default `https://gql-beta.hashnode.com`.
