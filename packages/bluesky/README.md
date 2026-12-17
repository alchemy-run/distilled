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

Bluesky's video service (`https://video.bsky.app`) takes video uploads with
a service-auth token for the account's PDS. The SDK does not route there by
itself yet, so give the video calls their own `Credentials`:

```ts
import * as Redacted from "effect/Redacted";
import * as Video from "@distilled.cloud/bluesky/bsky-video";

const session = yield* Effect.flatten(Bluesky.Credentials);
const { token } = yield* Server.getServiceAuth({
  aud: `did:web:${new URL(session.service).host}`,
  lxm: "com.atproto.repo.uploadBlob",
  exp: Math.floor(Date.now() / 1000) + 30 * 60,
});
const videoService = Effect.provideService(
  Bluesky.Credentials,
  Effect.succeed({
    service: "https://video.bsky.app",
    accessJwt: Redacted.isRedacted(token) ? token : Redacted.make(token),
  }),
);
const { jobId } = yield* Video.uploadVideo({
  did: session.did!,
  name: "clip.mp4",
  body: bytes,
  contentType: "video/mp4",
}).pipe(
  // The service processed this video before: poll that job.
  Effect.catchTag("AlreadyExists", (e) => Effect.succeed({ jobId: e.jobId })),
  videoService,
);
const { jobStatus } = yield* Video.getJobStatus({ jobId }).pipe(videoService);
// Poll until jobStatus.blob is set, then embed it as app.bsky.embed.video.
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
- The SDK does not route the `app.bsky.video.*` calls to `video.bsky.app`
  or mint their service-auth token itself; see the video upload above.
