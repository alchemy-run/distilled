# @distilled.cloud/meta-business

Effect-native SDK for Meta's [Graph API](https://developers.facebook.com/docs/graph-api)
on `graph.facebook.com`, generated from the node specs that Meta's own
Business SDKs are generated from,
[`facebook/facebook-business-sdk-codegen`](https://github.com/facebook/facebook-business-sdk-codegen)
(`api_specs/specs`). It has 1,546 operations on 399 Graph API nodes: the
Marketing API (ad accounts, campaigns, ad sets, ads, creatives, audiences,
insights, pixels and the Conversions API, lead forms, catalogs), Pages
(feed, photos, videos, comments, ratings, insights, Messenger's
`messages`, `conversations` and `messenger_profile`), Instagram business
accounts (`IGUser`, `IGMedia`, comments, insights) and Business Manager.

The node specs do not describe Threads (`graph.threads.net`), so this SDK
does not cover it. Instagram Login's operations (`…ForIGOnlyAPI`) are here,
on their own host (see [Instagram Login](#instagram-login)).

## Installation

```bash
npm install @distilled.cloud/meta-business effect
```

## Quick start

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as MetaBusiness from "@distilled.cloud/meta-business";

// An ad account ID carries the `act_` prefix.
const ad_account_id = "act_1234567890";

const program = Effect.gen(function* () {
  // Every page of the account's active campaigns.
  const campaigns = yield* MetaBusiness.listAdAccountCampaigns
    .items({
      ad_account_id,
      fields: ["id", "name", "status", "daily_budget"],
      effective_status: ["ACTIVE"],
      limit: 100,
    })
    .pipe(Stream.runCollect);

  // Last 7 days of spend per campaign. Objects and lists in a GET's query
  // (`time_range`, `breakdowns`) are sent JSON-encoded, as the Graph API reads them.
  const insights = yield* MetaBusiness.listAdAccountInsights({
    ad_account_id,
    level: "campaign",
    date_preset: "last_7d",
    breakdowns: ["age"],
    fields: ["campaign_id", "campaign_name", "spend", "impressions"],
  });

  // Create a paused campaign, then pause it again by ID.
  const { id } = yield* MetaBusiness.createAdAccountCampaigns({
    ad_account_id,
    name: "Effect launch",
    objective: "OUTCOME_TRAFFIC",
    special_ad_categories: [],
    status: "PAUSED",
  });
  yield* MetaBusiness.updateCampaign({ campaign_id: id!, status: "PAUSED" });

  // Typed failures: an unknown campaign is a BadRequest (Graph error code 100).
  const missing = yield* MetaBusiness.getCampaign({ campaign_id: "0" }).pipe(
    Effect.map(() => false),
    Effect.catchTag("BadRequest", () => Effect.succeed(true)),
  );

  return { campaigns: campaigns.length, rows: insights.data?.length, created: id, missing };
});

const MetaLive = Layer.mergeAll(FetchHttpClient.layer, MetaBusiness.CredentialsFromEnv);

program.pipe(Effect.provide(MetaLive), Effect.runPromise);
```

## Auth

`META_BUSINESS_ACCESS_TOKEN` is sent as `Authorization: Bearer`. Use a user,
Page or system user access token with the permissions the call needs
(`ads_read`, `ads_management`, `pages_manage_posts`, `instagram_basic`,
`instagram_content_publish`, …). Optional variables:

- `META_BUSINESS_API_VERSION`: the Graph API version every path starts with.
  The default is `v27.0`, the version of Meta's Business SDKs generated from
  the same specs.
- `META_BUSINESS_API_BASE_URL`: the default is `https://graph.facebook.com`.

`MetaBusiness.fromAccessToken({ accessToken: Redacted.make(token), apiVersion })`
builds the same layer from values.

Facebook Login's code exchange, long-lived token exchange (`GET /oauth/access_token`)
and token inspection (`GET /debug_token`) are generated operations:

```ts
// Exchange a Facebook Login authorization code for a short-lived user token.
const shortLived = yield* MetaBusiness.getOauthAccessToken({
  client_id: appId,
  client_secret: Redacted.make(appSecret),
  redirect_uri: "https://example.com/auth/callback",
  code: Redacted.make(code),
});

// Exchange the short-lived user token for a 60-day token.
const longLived = yield* MetaBusiness.getOauthAccessToken({
  grant_type: "fb_exchange_token",
  client_id: appId,
  client_secret: Redacted.make(appSecret),
  fb_exchange_token: shortLived.access_token!,
});

// Inspect a token using an app access token (`<app-id>|<app-secret>`).
const info = yield* MetaBusiness.getDebugToken({
  input_token: longLived.access_token!,
  access_token: Redacted.make(`${appId}|${appSecret}`),
});
```

`access_token` comes back `Redacted`.

## Instagram Login

An Instagram User access token from Business Login for Instagram works only
on `graph.instagram.com`. The operations whose node ends in `ForIGOnlyAPI`
(`getIGUserForIGOnlyAPI`, `createIGUserForIGOnlyAPIMedia`, …) are the ones
Instagram serves there, on the same paths. Give them a layer with that base
URL:

```ts
const InstagramLogin = MetaBusiness.fromAccessToken({
  accessToken: Redacted.make(instagramUserToken),
  apiBaseUrl: "https://graph.instagram.com",
});

// Trade the short-lived token for a 60-day one, then refresh it.
const long = yield* MetaBusiness.getIGAccessTokenForIGOnlyAPI({
  grant_type: "ig_exchange_token",
  client_secret: Redacted.make(instagramAppSecret),
  access_token: Redacted.make(instagramUserToken),
}).pipe(Effect.provide(InstagramLogin));
const refreshed = yield* MetaBusiness.getIGRefreshAccessTokenForIGOnlyAPI({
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
const countries = yield* MetaBusiness.searchTargeting({
  type: "adgeolocation",
  location_types: ["country"],
  q: "un",
});
const ads = yield* MetaBusiness.listAdsArchive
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
Graph API. `@distilled.cloud/meta-business/Upload` makes that middle call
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
import * as Upload from "@distilled.cloud/meta-business/Upload";

const { video_id } = yield* MetaBusiness.createPageVideoReels({ page_id, upload_phase: "start" });
yield* Upload.uploadPageVideo({ video_id: video_id!, data: file }); // a Blob is streamed
const { status } = yield* MetaBusiness.getAdVideo({ ad_video_id: video_id!, fields: ["status"] });
yield* MetaBusiness.createPageVideoReels({
  page_id,
  upload_phase: "finish",
  video_id,
  video_state: "PUBLISHED",
});
```

A refused upload fails with `MetaUploadError`, with rupload's `type` and
`retriable`.
