# @distilled.cloud/x

Effect-native [X API v2](https://docs.x.com/x-api) SDK, generated from X's own
OpenAPI description, [`https://api.x.com/2/openapi.json`](https://api.x.com/2/openapi.json).

Every operation of the spec is here, exported from the package root: posts,
users, likes, reposts, bookmarks, lists, media upload, direct messages, Chat,
search, counts, Spaces, communities, Community Notes, trends, news,
broadcasts, compliance jobs, webhooks, Account Activity and the usage
endpoints.

## Installation

```bash
npm install @distilled.cloud/x effect
```

## Quick start

Publish a post with an image, reply to it, and read the replies that mention
you.

```ts
import { readFile } from "node:fs/promises";
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as X from "@distilled.cloud/x";

const program = Effect.gen(function* () {
  const me = yield* X.getUsersMe({ user_fields: ["public_metrics"] });
  const userId = me.data!.id;

  // 1. Upload an image. The JSON body takes the file as base64.
  const image = yield* Effect.tryPromise(() => readFile("launch.png"));
  const upload = yield* X.uploadMedia({
    media: image.toString("base64"),
    media_category: "tweet_image",
  });
  const mediaId = upload.data!.id;
  yield* X.createMediaMetadata({
    id: mediaId,
    metadata: { alt_text: { text: "The launch announcement card" } },
  });

  // 2. Post it, then reply to the post to start a thread.
  const post = yield* X.createPosts({
    text: "We just launched 🚀",
    media: { media_ids: [mediaId] },
  });
  const postId = post.data!.id;
  yield* X.createPosts({
    text: "Read the changelog: https://example.com/changelog",
    reply: { in_reply_to_tweet_id: postId },
  });

  // 3. Read the latest mentions, fetching more pages as the stream needs them.
  const mentions = yield* X.getUsersMentions
    .items({ id: userId, max_results: 100, tweet_fields: ["conversation_id", "created_at"] })
    .pipe(Stream.take(200), Stream.runCollect);
  yield* Effect.log(`${mentions.length} mention(s)`);

  // 4. Like each reply to the launch post.
  for (const mention of mentions) {
    if (mention.conversation_id !== postId) continue;
    yield* X.likePost({ id: userId, tweet_id: mention.id });
  }
});

const Live = Layer.mergeAll(FetchHttpClient.layer, X.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

`X_BEARER_TOKEN` is sent as `Authorization: Bearer`. It is either:

- an OAuth 2.0 user access token (Authorization Code with PKCE), which acts
  as that user: posting, liking, DMs, `/2/users/me`; or
- the app-only bearer token from the developer console, for public reads,
  streams and compliance jobs.

`X_BASE_URL` sets another API origin (default `https://api.x.com`).
`X.fromBearerToken({ bearerToken: Redacted.make(token) })` builds the same
layer from a value. A user access token expires (after 2 hours by default);
to refresh it, provide your own `X.Credentials` layer, whose effect runs on
every request. OAuth 1.0a request signing is not supported: every operation
also accepts one of the two bearer tokens.

### OAuth 2.0 (PKCE)

Import `@distilled.cloud/x/OAuth` (powered by `@distilled.cloud/oauth`) to run
Authorization Code + PKCE (S256), refresh, revoke, and auto-refreshing
`X.Credentials` flows. `login()` and `callback()` persist in-flight `state`/PKCE
transactions through your `OAuthTransactionStore` layer (Redis, KV, signed
cookie, or `OAuth.memoryTransactionStore()` for tests/CLIs). Reads `X_CLIENT_ID`,
optional `X_CLIENT_SECRET`, and optional `X_REDIRECT_URI`:

```ts
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as OAuth from "@distilled.cloud/oauth";
import * as X from "@distilled.cloud/x";
import * as XOAuth from "@distilled.cloud/x/OAuth";

// 1. Start login: store `state` in an HttpOnly cookie and redirect to `url`
const startLogin = XOAuth.login({
  scopes: ["tweet.read", "users.read", "offline.access"],
});

// 2. Callback: verify the cookie `expectedState`, exchange the code, and call X
const finishLogin = (callbackUrl: string, stateCookie: string) =>
  Effect.gen(function* () {
    const token = yield* XOAuth.callback(callbackUrl, {
      expectedState: stateCookie,
    });

    const me = yield* X.getUsersMe({}).pipe(
      Effect.provide(
        XOAuth.credentials({
          token,
          onRefresh: (next) => Effect.log(`Rotated token: ${next.scope ?? ""}`),
        }),
      ),
    );
    return me;
  });

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  XOAuth.OAuthClientFromEnv, // X_CLIENT_ID, X_CLIENT_SECRET, X_REDIRECT_URI
  OAuth.memoryTransactionStore(), // swap for KV / Redis / cookie store in prod
);
```

`XOAuth.credentials` reuses `XOAuth.OAuthClient` from scope, coalesces
concurrent refreshes, preserves rotated refresh tokens, and calls `onRefresh`
(with `expiresAt` populated) after every refresh. Low-level
`createAuthorizationUrl` and `exchangeCode` are also exported here (alongside
`OAuth.parseCallback` from `@distilled.cloud/oauth`) for stateless flows.

## Pagination

Lists that answer `meta.next_token` are paginated: `.pages(input)` streams
each response and `.items(input)` streams the entries of `data`.

## Streams

The streaming endpoints (filtered stream `streamPosts`, the sample and
firehose streams, the compliance streams and `activityStream`) hold the
connection open and write one JSON object per line. Calling one returns a
stream that emits each message as X writes it. The connection closes when
the stream stops, here after 10 messages:

```ts
yield* X.streamPosts({ tweet_fields: ["created_at"] }).pipe(
  Stream.take(10),
  Stream.runForEach((message) => Effect.log(message.data?.text)),
);
```

## Errors

A failed call fails with core's status classes (`BadRequest`,
`Unauthorized`, `Forbidden`, `NotFound`, `TooManyRequests`, ...). Their
`message` is X's problem `detail`, and `body.type` the problem URL
(`https://api.x.com/2/problems/resource-not-found`). A 200 can carry
`errors` beside `data`, for example an id in a batch lookup that does not
exist.
