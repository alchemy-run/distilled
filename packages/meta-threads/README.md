# @distilled.cloud/meta-threads

Effect-native SDK for Meta's [Threads API](https://developers.facebook.com/documentation/threads)
on `graph.threads.net`, generated from the Threads API documentation. Meta
publishes no OpenAPI document for the Threads API; the documentation serves
every page as Markdown, and the generator reads the reference pages (one
section and parameter table per endpoint) and the guides (the fields and the
example responses of each endpoint).

It has 29 operations: publishing (media containers, publish, repost, delete),
posts, replies and conversations, reply moderation (hide, approve), profiles
and public profile lookup, keyword search, mentions, ghost posts, insights,
publishing limits, locations, oEmbed, token debugging, the authorization code
exchange, and the long-lived token exchange and refresh.

Facebook Pages, Instagram and the Marketing API are in
[`@distilled.cloud/meta-business`](../meta-business).

## Installation

```bash
npm install @distilled.cloud/meta-threads effect
```

## Quick start

```ts
import { Effect, Layer, Schedule, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as MetaThreads from "@distilled.cloud/meta-threads";

// `me` is the user the access token belongs to.
const threads_user_id = "me";

const program = Effect.gen(function* () {
  const profile = yield* MetaThreads.getUser({
    threads_user_id,
    fields: ["id", "username", "threads_biography"],
  });

  // Publishing takes two steps: create a media container, then publish it.
  const container = yield* MetaThreads.createUserThreads({
    threads_user_id,
    media_type: "TEXT",
    text: "Posted with Effect",
    topic_tag: "effect",
  });

  // An image or video container is ready once its status is FINISHED.
  yield* MetaThreads.getContainer({
    threads_container_id: container.id!,
    fields: ["status", "error_message"],
  }).pipe(
    Effect.repeat({
      schedule: Schedule.spaced("2 seconds"),
      until: (c) => c.status !== "IN_PROGRESS",
    }),
  );

  const post = yield* MetaThreads.createUserThreadsPublish({
    threads_user_id,
    creation_id: container.id!,
  });

  // Every page of the replies to the new post.
  const replies = yield* MetaThreads.listMediaReplies
    .items({ threads_media_id: post.id!, fields: ["id", "text", "username"] })
    .pipe(Stream.runCollect);

  // Typed failures: a request the API refuses with HTTP 400 is a BadRequest.
  const missing = yield* MetaThreads.getMedia({ threads_media_id: "0" }).pipe(
    Effect.map(() => false),
    Effect.catchTag("BadRequest", () => Effect.succeed(true)),
  );

  return { user: profile.username, post: post.id, replies: replies.length, missing };
});

const ThreadsLive = Layer.mergeAll(FetchHttpClient.layer, MetaThreads.CredentialsFromEnv);

program.pipe(Effect.provide(ThreadsLive), Effect.runPromise);
```

## Auth

`META_THREADS_ACCESS_TOKEN` is sent as `Authorization: Bearer`. Use a Threads
user access token with the permissions the call needs (`threads_basic`,
`threads_content_publish`, `threads_manage_replies`,
`threads_read_replies`, `threads_manage_insights`, …). A Facebook or Instagram
token does not work on `graph.threads.net`. `getOembed` and `getDebugToken`
take an app access token (`TH|<app-id>|<app-secret>`); give them a second layer.
Optional variables:

- `META_THREADS_API_VERSION`: the version every path starts with. The default
  is `v1.0`.
- `META_THREADS_API_BASE_URL`: the default is `https://graph.threads.net`.

`MetaThreads.fromAccessToken({ accessToken: Redacted.make(token) })` builds the
same layer from values.

The Threads login redirects the user to your `redirect_uri` with a `code`.
Exchange it for a short-lived user token:

```ts
const { access_token } = yield* MetaThreads.createOauthAccessToken({
  client_id: appId,
  client_secret: Redacted.make(appSecret),
  code: Redacted.make(code),
  grant_type: "authorization_code",
  redirect_uri: "https://example.com/auth/",
});
```

The response's `user_id` is left out: it has more digits than a JavaScript
number holds, so it would decode wrong. Read the user's ID with
`getUser({ threads_user_id: "me", fields: ["id"] })` and the new token.

A short-lived user token lasts one hour. Exchange it for a long-lived token
(60 days) with the short-lived token in the layer, and refresh a long-lived
token with that token in the layer:

```ts
const { access_token, expires_in } = yield* MetaThreads.getAccessToken({
  grant_type: "th_exchange_token",
  client_secret: Redacted.make(appSecret),
});
yield* MetaThreads.getRefreshAccessToken({ grant_type: "th_refresh_token" });
```

`access_token` comes back `Redacted`.

## Operations

Operations are named from the path: the first path label names the node, the
rest the edge.

| Call | Operation |
| --- | --- |
| `POST /{threads-user-id}/threads` | `createUserThreads` |
| `POST /{threads-user-id}/threads_publish` | `createUserThreadsPublish` |
| `GET /{threads-container-id}` | `getContainer` |
| `GET /{threads-media-id}` | `getMedia` |
| `DELETE /{threads-media-id}` | `deleteMedia` |
| `GET /{threads-user-id}/threads` | `listUserThreads` (paginated) |
| `POST /{threads-reply-id}/manage_reply` | `createReplyManageReply` |
| `GET /keyword_search` | `listKeywordSearch` |

Every parameter goes in the query string, POST included, as Meta's
[sample app](https://github.com/fbsamples/threads_api) sends them: lists
comma-separated (`children`, `fields`, `metric`), objects JSON-encoded
(`poll_attachment`, `text_entities`, `text_attachment`). The exception is
`createOauthAccessToken`, which sends its parameters as a form body, as the
documentation and the sample app do.

The Threads API returns only the fields you ask for, so every field of a
response is optional. The documentation types few responses; the SDK types
them from the documented fields and example responses, and a field no example
shows is `unknown`.

## Pagination

Lists take `limit`, `before` and `after`, and return `paging.cursors.after`
and, while another page exists, `paging.next`. Every paginated `list*`
operation has `.pages()` and `.items()`.

## Errors

Failures carry the Graph API `error.code` as `code` and its message as
`message`, mapped by HTTP status onto `BadRequest`, `Unauthorized`,
`Forbidden`, `NotFound`, `TooManyRequests` and the 5xx classes.
