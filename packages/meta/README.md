# @distilled.cloud/meta

Effect-native SDK for Meta's APIs: Facebook, Instagram, ads, Threads and
WhatsApp. Each product is its own module:

| Import | Covers | Operations | Token |
| --- | --- | --- | --- |
| `@distilled.cloud/meta/facebook` | Pages, people, posts, photos, live video, groups, events, Messenger, apps, Facebook Login, Rights Manager | 462 | `META_BUSINESS_ACCESS_TOKEN` |
| `@distilled.cloud/meta/instagram` | Instagram accounts, media, comments, insights, messages, Instagram Login | 129 | `META_BUSINESS_ACCESS_TOKEN` |
| `@distilled.cloud/meta/ads` | Marketing API, Business Manager, catalogs, commerce, videos (`getAdVideo`), WhatsApp Business accounts as business assets | 959 | `META_BUSINESS_ACCESS_TOKEN` |
| `@distilled.cloud/meta/threads` | Threads API | 29 | `META_THREADS_ACCESS_TOKEN` |
| `@distilled.cloud/meta/whatsapp` | WhatsApp Cloud API: messages, media, templates, phone numbers, Flows, groups, calling | 111 | `WHATSAPP_ACCESS_TOKEN` |

`facebook`, `instagram` and `ads` are parts of one Graph API and take one
token. The package root, `@distilled.cloud/meta`, has what they share:
credentials, errors, the protocol, `Retry` and `Upload`. `threads` and
`whatsapp` each export their own.

The three Graph API modules are generated from the node specs that Meta's own
Business SDKs are generated from,
[`facebook/facebook-business-sdk-codegen`](https://github.com/facebook/facebook-business-sdk-codegen)
(`api_specs/specs`); `threads` from Meta's
[Threads API documentation](https://developers.facebook.com/documentation/threads),
as Meta publishes no OpenAPI document for it; and `whatsapp` from Meta's
OpenAPI description, [`facebook/openapi`](https://github.com/facebook/openapi)
(`business-messaging-api_v23.0.yaml`).

This package replaces `@distilled.cloud/meta-business`,
`@distilled.cloud/meta-threads` and `@distilled.cloud/whatsapp`. Operation
names and environment variables are the same.

## Installation

```bash
npm install @distilled.cloud/meta effect
```

## Quick start

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Meta from "@distilled.cloud/meta";
import * as Ads from "@distilled.cloud/meta/ads";

// An ad account ID carries the `act_` prefix.
const ad_account_id = "act_1234567890";

const program = Effect.gen(function* () {
  // Every page of the account's active campaigns.
  const campaigns = yield* Ads.listAdAccountCampaigns
    .items({
      ad_account_id,
      fields: ["id", "name", "status", "daily_budget"],
      effective_status: ["ACTIVE"],
      limit: 100,
    })
    .pipe(Stream.runCollect);

  // Last 7 days of spend per campaign. Objects and lists in a GET's query
  // (`time_range`, `breakdowns`) are sent JSON-encoded, as the Graph API reads them.
  const insights = yield* Ads.listAdAccountInsights({
    ad_account_id,
    level: "campaign",
    date_preset: "last_7d",
    breakdowns: ["age"],
    fields: ["campaign_id", "campaign_name", "spend", "impressions"],
  });

  // Create a paused campaign, then pause it again by ID.
  const { id } = yield* Ads.createAdAccountCampaigns({
    ad_account_id,
    name: "Effect launch",
    objective: "OUTCOME_TRAFFIC",
    special_ad_categories: [],
    status: "PAUSED",
  });
  yield* Ads.updateCampaign({ campaign_id: id!, status: "PAUSED" });

  // Typed failures: an unknown campaign is a BadRequest (Graph error code 100).
  const missing = yield* Ads.getCampaign({ campaign_id: "0" }).pipe(
    Effect.map(() => false),
    Effect.catchTag("BadRequest", () => Effect.succeed(true)),
  );

  return { campaigns: campaigns.length, rows: insights.data?.length, created: id, missing };
});

const MetaLive = Layer.mergeAll(FetchHttpClient.layer, Meta.CredentialsFromEnv);

program.pipe(Effect.provide(MetaLive), Effect.runPromise);
```

## Auth

This section is about `facebook`, `instagram` and `ads`. See
[Threads](#threads) and [WhatsApp](#whatsapp) for theirs.

`META_BUSINESS_ACCESS_TOKEN` is sent as `Authorization: Bearer`. Use a user,
Page or system user access token with the permissions the call needs
(`ads_read`, `ads_management`, `pages_manage_posts`, `instagram_basic`,
`instagram_content_publish`, …). Optional variables:

- `META_BUSINESS_API_VERSION`: the Graph API version every path starts with.
  The default is `v27.0`, the version of Meta's Business SDKs generated from
  the same specs.
- `META_BUSINESS_API_BASE_URL`: the default is `https://graph.facebook.com`.

`Meta.fromAccessToken({ accessToken: Redacted.make(token), apiVersion })`
builds the same layer from values.

Facebook Login's code exchange, long-lived token exchange (`GET /oauth/access_token`)
and token inspection (`GET /debug_token`) are generated operations:

```ts
// Exchange a Facebook Login authorization code for a short-lived user token.
const shortLived = yield* Facebook.getOauthAccessToken({
  client_id: appId,
  client_secret: Redacted.make(appSecret),
  redirect_uri: "https://example.com/auth/callback",
  code: Redacted.make(code),
});

// Exchange the short-lived user token for a 60-day token.
const longLived = yield* Facebook.getOauthAccessToken({
  grant_type: "fb_exchange_token",
  client_id: appId,
  client_secret: Redacted.make(appSecret),
  fb_exchange_token: shortLived.access_token!,
});

// Inspect a token using an app access token (`<app-id>|<app-secret>`).
const info = yield* Facebook.getDebugToken({
  input_token: longLived.access_token!,
  access_token: Redacted.make(`${appId}|${appSecret}`),
});
```

`access_token` comes back `Redacted`.

### Instagram Login

An Instagram User access token from Business Login for Instagram works only
on `graph.instagram.com`. The operations whose node ends in `ForIGOnlyAPI`
(`getIGUserForIGOnlyAPI`, `createIGUserForIGOnlyAPIMedia`, …) are the ones
Instagram serves there, on the same paths. Give them a layer with that base
URL:

```ts
const InstagramLogin = Meta.fromAccessToken({
  accessToken: Redacted.make(instagramUserToken),
  apiBaseUrl: "https://graph.instagram.com",
});

// Trade the short-lived token for a 60-day one, then refresh it.
const long = yield* Instagram.getIGAccessTokenForIGOnlyAPI({
  grant_type: "ig_exchange_token",
  client_secret: Redacted.make(instagramAppSecret),
  access_token: Redacted.make(instagramUserToken),
}).pipe(Effect.provide(InstagramLogin));
const refreshed = yield* Instagram.getIGRefreshAccessTokenForIGOnlyAPI({
  grant_type: "ig_refresh_token",
  access_token: long.access_token!,
}).pipe(Effect.provide(InstagramLogin));
```

## Operations

Each Graph API node gets these operations, named from the node and the edge:

| Call | Operation |
| --- | --- |
| `GET /{campaign_id}` | `getCampaign` |
| `POST /{campaign_id}` | `updateCampaign` (returns `{ success }`) |
| `DELETE /{campaign_id}` | `deleteCampaign` (returns `{ success }`) |
| `GET /{ad_account_id}/campaigns` | `listAdAccountCampaigns` (paginated) |
| `POST /{ad_account_id}/campaigns` | `createAdAccountCampaigns` |
| `DELETE /{ad_account_id}/adlabels` | `deleteAdAccountAdlabels` |

Every GET takes `fields`. The Graph API returns only the fields you ask for,
so every field of a returned node is optional. `/me` is the `User` node:
`listUserAccounts({ user_id: "me" })` lists the Pages you manage.

Two reads hang off the root instead of a node: `searchTargeting`
(`GET /search`, the places, interests and other values a targeting spec can
name) and `listAdsArchive` (`GET /ads_archive`, the Ad Library API).

```ts
const countries = yield* Ads.searchTargeting({
  type: "adgeolocation",
  location_types: ["country"],
  q: "un",
});
const ads = yield* Ads.listAdsArchive
  .items({ ad_reached_countries: ["FR"], search_terms: "velo", fields: ["id", "page_name"] })
  .pipe(Stream.take(100), Stream.runCollect);
```

## Pagination

Graph API lists take `limit` and `after`, and return `paging.cursors.after`
and, while another page exists, `paging.next`. Every `list*` operation has
`.pages()` and `.items()`.

## Errors

Failures carry the Graph API `error.code` as `code` and its message as
`message`, mapped by HTTP status onto `BadRequest`, `Unauthorized`,
`Forbidden`, `NotFound`, `TooManyRequests` and the 5xx classes.

## Uploads

Params that the specs type as `file` (`source` on `createAdAccountAdvideos`,
for example) make the call a multipart form; pass a `File` or `Blob`. Meta's
SDKs send video uploads to `graph-video.facebook.com`; this SDK sends them to
the configured base URL. For large videos, pass `file_url` instead.

### Resumable uploads

A Page reel and an Instagram video send their bytes to
`rupload.facebook.com`, between a start call and a publish call on the
Graph API. `@distilled.cloud/meta/Upload` makes that middle call
with the `Credentials` layer's token (as `Authorization: OAuth …`) and
version: `uploadPageVideo` for a reel's `video_id`, `uploadInstagramVideo`
for a container created with `upload_type: "resumable"`. Pass the bytes as
`data` (a string, bytes, a `Blob`, a `ReadableStream` or an Effect
`Stream`, the bodies `@distilled.cloud/upload` reads), or a public
`file_url`. A `Blob` is one request that fetch reads lazily. A stream has no
size before it is read, so it needs `file_size`; it goes out as 8 MiB
requests, each at its own `offset`. To resume, pass the rest of the file as
`data` and the `bytes_transferred` the status reports as `offset`.

```ts
import * as Ads from "@distilled.cloud/meta/ads";
import * as Facebook from "@distilled.cloud/meta/facebook";
import * as Upload from "@distilled.cloud/meta/Upload";

const { video_id } = yield* Facebook.createPageVideoReels({ page_id, upload_phase: "start" });
yield* Upload.uploadPageVideo({ video_id: video_id!, data: file }); // a Blob is streamed
const { status } = yield* Ads.getAdVideo({ ad_video_id: video_id!, fields: ["status"] });
yield* Facebook.createPageVideoReels({
  page_id,
  upload_phase: "finish",
  video_id,
  video_state: "PUBLISHED",
});
```

A refused upload fails with `MetaUploadError`, with rupload's `type` and
`retriable`.

## Threads

```ts
import { Effect, Layer, Schedule, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Threads from "@distilled.cloud/meta/threads";

// `me` is the user the access token belongs to.
const threads_user_id = "me";

const program = Effect.gen(function* () {
  const profile = yield* Threads.getUser({
    threads_user_id,
    fields: ["id", "username", "threads_biography"],
  });

  // Publishing takes two steps: create a media container, then publish it.
  const container = yield* Threads.createUserThreads({
    threads_user_id,
    media_type: "TEXT",
    text: "Posted with Effect",
    topic_tag: "effect",
  });

  // An image or video container is ready once its status is FINISHED.
  yield* Threads.getContainer({
    threads_container_id: container.id!,
    fields: ["status", "error_message"],
  }).pipe(
    Effect.repeat({
      schedule: Schedule.spaced("2 seconds"),
      until: (c) => c.status !== "IN_PROGRESS",
    }),
  );

  const post = yield* Threads.createUserThreadsPublish({
    threads_user_id,
    creation_id: container.id!,
  });

  // Every page of the replies to the new post.
  const replies = yield* Threads.listMediaReplies
    .items({ threads_media_id: post.id!, fields: ["id", "text", "username"] })
    .pipe(Stream.runCollect);

  // Typed failures: a request the API refuses with HTTP 400 is a BadRequest.
  const missing = yield* Threads.getMedia({ threads_media_id: "0" }).pipe(
    Effect.map(() => false),
    Effect.catchTag("BadRequest", () => Effect.succeed(true)),
  );

  return { user: profile.username, post: post.id, replies: replies.length, missing };
});

const ThreadsLive = Layer.mergeAll(FetchHttpClient.layer, Threads.CredentialsFromEnv);

program.pipe(Effect.provide(ThreadsLive), Effect.runPromise);
```

### Threads auth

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

`Threads.fromAccessToken({ accessToken: Redacted.make(token) })` builds the
same layer from values.

The Threads login redirects the user to your `redirect_uri` with a `code`.
Exchange it for a short-lived user token:

```ts
const { access_token } = yield* Threads.createOauthAccessToken({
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
const { access_token, expires_in } = yield* Threads.getAccessToken({
  grant_type: "th_exchange_token",
  client_secret: Redacted.make(appSecret),
});
yield* Threads.getRefreshAccessToken({ grant_type: "th_refresh_token" });
```

`access_token` comes back `Redacted`.

### Threads operations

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

## WhatsApp

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as WhatsApp from "@distilled.cloud/meta/whatsapp";

// The business phone number that sends, from WhatsApp Manager or
// `getWhatsAppBusinessAccountPhoneNumbers`.
const Phone_Number_ID = "106540352242922";

const program = Effect.gen(function* () {
  const number = yield* WhatsApp.getPhoneNumber({ Phone_Number_ID });

  const sent = yield* WhatsApp.sendMessage({
    Phone_Number_ID,
    body: {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: "16505551234",
      type: "text",
      text: { body: "Hello from Effect" },
    },
  });

  // Typed failures: an unknown phone number ID is a BadRequest or NotFound.
  const missing = yield* WhatsApp.getPhoneNumber({ Phone_Number_ID: "0" }).pipe(
    Effect.map(() => false),
    Effect.catchTags({
      BadRequest: () => Effect.succeed(true),
      NotFound: () => Effect.succeed(true),
    }),
  );

  return {
    from: number.display_phone_number,
    messageId: sent.messages?.[0]?.id,
    missing,
  };
});

const WhatsAppLive = Layer.mergeAll(
  FetchHttpClient.layer,
  WhatsApp.CredentialsFromEnv,
);

program.pipe(Effect.provide(WhatsAppLive), Effect.runPromise);
```

### WhatsApp auth

`WHATSAPP_ACCESS_TOKEN` is sent as `Authorization: Bearer`. Use a system user
access token with the `whatsapp_business_messaging` and
`whatsapp_business_management` permissions, or a business token from
Embedded Signup. Optional variables:

- `WHATSAPP_API_VERSION`: the Graph API version every path starts with.
  The default is `v23.0`, the version the spec describes.
- `WHATSAPP_API_BASE_URL`: the default is `https://graph.facebook.com`.

`WhatsApp.fromAccessToken({ accessToken: Redacted.make(token), apiVersion })`
builds the same layer from values.

### WhatsApp errors

Failures carry the Graph API `error.code` as `code` and its message as
`message`. Besides the status classes (`BadRequest`, `Unauthorized`,
`Forbidden`, `NotFound`, `TooManyRequests`, …), `sendMessage` fails with
`TemplateNotFound` (132001) and `RecipientNotAllowed` (131030, sent from a
test number to a recipient outside its allowed list). Meta accepts a message
sent outside the 24-hour customer service window, then reports it as `failed`
with code 131047 in a status webhook.

### WhatsApp webhooks

`WhatsApp.WebhookPayload` is the TypeScript type of what Meta POSTs to your
callback URL for messages, statuses and group events. The SDK exports the
type, not a decoder, so parse the body yourself.

It types the webhook fields Meta's OpenAPI spec describes: `messages`,
`group_lifecycle_update`, `group_settings_update` and
`group_participant_update`. Other fields you subscribe to in the app
dashboard, such as `account_update`, `message_template_status_update`,
`phone_number_name_update` or `security`, arrive in the same envelope, but
their `value` is not typed.

Each customer message is an `IncomingMessage` with `from`, `id`, `timestamp`
and `type`. The member named by `type` (`text`, `image`, `audio`, `reaction`,
`location`, `contacts`, …) holds the content, and `context` is set when the
message quotes an earlier one.

The SDK does not verify the `X-Hub-Signature-256` header. Check it against
your app secret before you trust a payload.

### WhatsApp media

Upload with `uploadMedia`, which sends a multipart form:

```ts
const { id } = yield* WhatsApp.uploadMedia({
  Phone_Number_ID,
  messaging_product: "whatsapp",
  type: "image/png",
  file: new File([bytes], "photo.png", { type: "image/png" }),
});
```

`WhatsApp.getMedia({ Media_ID })` returns a `url` that expires after five
minutes. Download it with your own `HttpClient` and the same
`Authorization: Bearer` header. Without the header the download returns 401.
The SDK has no `downloadMedia` operation, because the spec's version sends the
URL to the wrong address.
