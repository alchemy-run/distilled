# @distilled.cloud/mastodon

Effect-native [Mastodon](https://joinmastodon.org) API SDK, generated from the
[Mastodon API reference](https://docs.joinmastodon.org/methods/).

Mastodon publishes no OpenAPI document. The spec mirror
(`distilled-mirror/spec-mirror-mastodon`) saves the Markdown source of the
reference from [mastodon/documentation](https://github.com/mastodon/documentation):
one page per group of methods, one per entity. `scripts/docs-to-openapi.ts`
reads each method's request line, parameters and return type, and each
entity's attributes, into an OpenAPI document. Where the reference is wrong or
incomplete, a patch in `patches/` holds the fix and its evidence.

Every method of the reference is an operation on the package root, named after
the method's title (`Post a new status` → `postNewStatus`, `Get account's
statuses` → `getAccountStatuses`); the admin API's methods start with `admin`
(`adminViewAccountsV2`). Members keep Mastodon's own snake_case names.

Servers run different Mastodon versions. An entity attribute added after
Mastodon 4.0 (`Status.quote`, 4.5.0) is optional in the types, because an
older server does not send it.

## Installation

```bash
npm install @distilled.cloud/mastodon effect
```

## Quick start

Upload an image, post it, and read the replies and the latest notifications.

```ts
import { readFileSync } from "node:fs";
import { Effect, Layer, Schedule, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Mastodon from "@distilled.cloud/mastodon";

const image = new Blob([readFileSync("photo.jpg")], { type: "image/jpeg" });

const program = Effect.gen(function* () {
  // The server answers 202 while it processes the file; its URL is null until then.
  const upload = yield* Mastodon.uploadMediaAsAttachmentAsync({ file: image, description: "A photo" });
  yield* Mastodon.getMediaAttachment({ id: upload.id }).pipe(
    Effect.repeat({ until: (media) => media.url !== null, schedule: Schedule.spaced("1 second") }),
  );

  const status = yield* Mastodon.postNewStatus({
    status: "Posted with @distilled.cloud/mastodon",
    media_ids: [upload.id],
    visibility: "public",
  });
  const context = yield* Mastodon.getParentAndChildStatusesInContext({ id: status.id });

  // Lists page through the `Link` header: `.items()` follows it.
  const notifications = yield* Mastodon.getAllNotifications
    .items({ limit: 40 })
    .pipe(Stream.take(20), Stream.runCollect);

  return { url: status.url, replies: context.descendants.length, notifications: notifications.length };
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Mastodon.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise).then(console.log);
```

## Auth

| Variable | Meaning |
| --- | --- |
| `MASTODON_SERVER` | The server: a host (`mastodon.social`) or an origin (`https://mastodon.social`). |
| `MASTODON_ACCESS_TOKEN` | A user or app token, sent as `Authorization: Bearer`. |

`Mastodon.credentials({ server, accessToken: Redacted.make("...") })` builds the
same layer from values. `Mastodon.anonymous({ server })` sends no
`Authorization` header. Use it to register an app and get a token, and for
what the server makes public:

```ts
const app = yield* Mastodon.createApplication({
  client_name: "My client",
  redirect_uris: ["urn:ietf:wg:oauth:2.0:oob"],
  scopes: "read write",
});
// Send the user to https://<server>/oauth/authorize?client_id=...&response_type=code&...,
// then exchange the code they get back.
const token = yield* Mastodon.obtainToken({
  grant_type: "authorization_code",
  code,
  client_id: app.client_id!,
  client_secret: app.client_secret!,
  redirect_uri: "urn:ietf:wg:oauth:2.0:oob",
});
// token.access_token is Redacted: pass it to Mastodon.credentials.
```

A layer checks its configuration when it is built and fails there with
`ConfigError`.

## Responses and errors

A failure (`{ "error": "Record not found" }`) fails with core's class for its
status: `Unauthorized`, `Forbidden`, `NotFound`, `UnprocessableEntity`
("Validation failed: ..."), `TooManyRequests`, `ServiceUnavailable`. The
`error` text is the error's `message`, and the whole body is its `body`.

Lists that page through the `Link` header (timelines, notifications,
followers, bookmarks, ...) have `.pages()` and `.items()`, which follow
`max_id` until the server sends no next link.

Uploads (`uploadMediaAsAttachmentAsync`, `updateAccountCredentials` with
`avatar` or `header`) send multipart/form-data: pass a `Blob`, `Uint8Array`
or `ArrayBuffer`.

The streaming API (WebSocket and server-sent events) is not covered.
