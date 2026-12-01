# @distilled.cloud/bluesky

Effect-native Bluesky (AT Protocol) SDK, generated from Bluesky's
[Lexicon](https://atproto.com/specs/lexicon) documents
([bluesky-social/atproto](https://github.com/bluesky-social/atproto/tree/main/lexicons) for
`com.atproto.*` and `tools.ozone.*`,
[bluesky-social/bsky](https://github.com/bluesky-social/bsky/tree/main/lexicons) for `app.bsky.*`
and `chat.bsky.*`).

## Installation

```bash
npm install @distilled.cloud/bluesky effect
```

## Quick start

Post, then read the post back with its thread:

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Bluesky from "@distilled.cloud/bluesky";
import * as Repo from "@distilled.cloud/bluesky/atproto-repo";
import * as Server from "@distilled.cloud/bluesky/atproto-server";
import * as Feed from "@distilled.cloud/bluesky/bsky-feed";

const program = Effect.gen(function* () {
  const { did } = yield* Server.getSession({});
  const post = yield* Repo.createRecord({
    repo: did,
    collection: "app.bsky.feed.post",
    record: {
      $type: "app.bsky.feed.post",
      text: "Hello from Effect",
      langs: ["en"],
      createdAt: new Date().toISOString(),
    },
  });
  const { thread } = yield* Feed.getPostThread({ uri: post.uri });
  return thread;
});

const Live = Bluesky.CredentialsFromEnv.pipe(Layer.provideMerge(FetchHttpClient.layer));

program.pipe(Effect.provide(Live), Effect.runPromise);
```

Each NSID group is its own module: `app.bsky.feed.*` is
`@distilled.cloud/bluesky/bsky-feed`, `com.atproto.repo.*` is
`@distilled.cloud/bluesky/atproto-repo`, `chat.bsky.convo.*` is
`@distilled.cloud/bluesky/chat-convo`, and so on. Operations keep the
method's name (`getTimeline`, `createRecord`, `sendMessage`).

## Auth

| Layer                                   | Sends calls to                    | Auth                                 |
| --------------------------------------- | --------------------------------- | ------------------------------------ |
| `CredentialsFromEnv`                    | the account's PDS                 | app password, session refreshed      |
| `fromAppPassword({ identifier, password })` | the account's PDS             | app password, session refreshed      |
| `publicAppView()`                       | `https://public.api.bsky.app`     | none (public `app.bsky.*` reads)     |

`CredentialsFromEnv` reads `BLUESKY_IDENTIFIER` (handle, DID or email),
`BLUESKY_APP_PASSWORD` (Settings → Privacy and security → App passwords) and
the optional `BLUESKY_SERVICE` (default `https://bsky.social`). The first
call signs in with `com.atproto.server.createSession`; later calls go to the
PDS the account's DID document names, and the session is refreshed with
`refreshSession` a minute before its access token expires. A failed sign-in
fails the call with `TokenRequestFailed`.

AT Protocol OAuth (DPoP-bound tokens) is not supported yet.

## Images, chat and moderation

Upload an image, then embed the returned blob:

```ts
const { blob } = yield* Repo.uploadBlob({ body: bytes, contentType: "image/jpeg" });
yield* Repo.createRecord({
  repo: did,
  collection: "app.bsky.feed.post",
  record: {
    $type: "app.bsky.feed.post",
    text: "A photo",
    createdAt: new Date().toISOString(),
    embed: { $type: "app.bsky.embed.images", images: [{ image: blob, alt: "A cat" }] },
  },
});
```

`chat-*` calls carry `atproto-proxy: did:web:api.bsky.chat#bsky_chat`, so
the PDS forwards them to Bluesky's chat service. Name another service for a
scope with `Effect.provide(Bluesky.atprotoProxy("did:plc:…#atproto_labeler"))`
(an Ozone labeler for the `ozone-*` calls), or for one call with its
`atprotoProxy` member.

Lists page by cursor: `Feed.getTimeline.pages({ limit: 50 })` is a stream of
pages.

## Errors

An XRPC failure is `{ error, message }`. The errors a method declares in its
Lexicon are typed per operation (`RecordNotFound`, `InvalidSwap`,
`BlockedActor`, ...; a declared `NotFound` is `XrpcNotFound`). Anything else
is core's class for the status (`BadRequest`, `Unauthorized`,
`TooManyRequests`, ...) or `UnknownBlueskyError` with the `error` name as
`code`.

## Not covered

- `subscription` methods (`com.atproto.sync.subscribeRepos`,
  `subscribeLabels`, ...) are WebSocket event streams and are not generated.
- `app.bsky.video.uploadVideo` is generated, with the `did` and `name` the
  video service asks for, and answers the job status; a video the service
  processed before fails with `AlreadyExists`, whose `jobId` is the job to
  poll. Bluesky serves it from `video.bsky.app` with a service-auth token
  from `com.atproto.server.getServiceAuth`; the SDK does not route it there.
