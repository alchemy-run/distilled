# @distilled.cloud/snapchat

Effect-native Snap API SDK. Each Snap API is a service, imported from its own subpath:

| Service | Import | Operations | Source |
| --- | --- | --- | --- |
| Marketing (Ads) API | `@distilled.cloud/snapchat/ads` | 198 | [Ads API reference](https://developers.snap.com/api/marketing-api/Ads-API/introduction) |
| Public Profile API | `@distilled.cloud/snapchat/public-profile` | 46 | [Public Profile API reference](https://developers.snap.com/api/marketing-api/Public-Profile-API/GetStarted) |
| Conversions API v3 | `@distilled.cloud/snapchat/conversions` | 4 | [`api/openapi.yaml`](https://github.com/Snapchat/business-sdk-v3-java/blob/main/api/openapi.yaml) in Snap's Java business SDK |

Snap publishes an OpenAPI description only for the Conversions API. The Marketing and Public
Profile services are generated from Snap's reference pages (their markdown twins on
developers.snap.com): each endpoint, its parameters table, and the JSON of its curl and
response examples. Types come from those examples and the pages' attribute tables, so every
member is optional, and a member that no example shows is `unknown`.

## Installation

```bash
npm install @distilled.cloud/snapchat effect
```

## Quick start

Create a campaign in an ad account, then read its spend and impressions by day.

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Snapchat from "@distilled.cloud/snapchat";
import * as Ads from "@distilled.cloud/snapchat/ads";

const adAccountId = "<your ad account ID>";

const program = Effect.gen(function* () {
  const created = yield* Ads.createCampaign({
    ad_account_id: adAccountId,
    campaigns: [
      {
        ad_account_id: adAccountId,
        name: "Spring launch",
        status: "PAUSED",
        start_time: new Date().toISOString(),
        daily_budget_micro: 50_000_000, // 50.00 in the account's currency
        objective_v2_properties: { objective_v2_type: "AWARENESS_AND_ENGAGEMENT" },
      },
    ],
  });
  const campaignId = created.campaigns?.[0]?.campaign?.id ?? "";

  const stats = yield* Ads.getCampaignStats({
    campaign_id: campaignId,
    granularity: "DAY",
    fields: "spend,impressions,swipes",
    start_time: "2026-12-01T00:00:00.000-08:00",
    end_time: "2026-12-08T00:00:00.000-08:00",
  });
  return stats.total_stats ?? stats;
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Snapchat.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise).then(console.log);
```

Post an encrypted video to a Public Profile's Story: create the media with the AES key and
IV that encrypted the file, upload its parts, then post it.

```ts
import * as Redacted from "effect/Redacted";
import * as PublicProfile from "@distilled.cloud/snapchat/public-profile";

const postVideo = (profileId: string, encrypted: Uint8Array, key64: string, iv64: string) =>
  Effect.gen(function* () {
    const media = yield* PublicProfile.createMedia({
      profile_id: profileId,
      type: "VIDEO",
      name: "launch-video",
      key: Redacted.make(key64),
      iv: Redacted.make(iv64),
    });
    const mediaId = media.media_id ?? "";
    const upload = { public_profile_id: profileId, media_id: mediaId };
    yield* PublicProfile.multipartUploadMedia({
      ...upload,
      action: "ADD",
      part_number: "1",
      file: encrypted,
    });
    yield* PublicProfile.multipartUploadMedia({ ...upload, action: "FINALIZE" });
    return yield* PublicProfile.postStory({ profile_id: profileId, media_id: mediaId });
  });
```

Files over 32 MB go up in several `ADD` parts (`part_number` 1 to 35), one call each.

## Auth

`SNAPCHAT_ACCESS_TOKEN` holds the token. Without the environment variable, provide it in code:

```ts
const Creds = Snapchat.fromAccessToken({ accessToken: Redacted.make(token) });
```

| Service | Token | Sent as |
| --- | --- | --- |
| `ads` | OAuth access token with the `snapchat-marketing-api` scope | `Authorization: Bearer` |
| `public-profile` | OAuth access token with the `snapchat-profile-api` scope | `Authorization: Bearer` |
| `conversions` | Conversions API token (Ads Manager → Business Details → Conversions API Tokens); the test endpoints also take an OAuth token | `access_token` query parameter |

A Snap OAuth access token expires after 30 minutes. To refresh it, provide your own
`Snapchat.Credentials` layer: its effect runs on every request. A program that calls both the
Marketing API and the Conversions API provides each call its own token layer.

The SDK keeps every token redacted in spans and errors.

## Errors

The Marketing and Public Profile APIs answer a failed call with
`{ request_status: "ERROR", error_code, display_message, debug_message }`, and a bad token with
a plain-text 401. The Conversions API answers with `{ status: "INVALID", reason }`. The SDK maps
each to core's status classes (`Unauthorized`, `BadRequest`, `TooManyRequests`, ...), with
`error_code` as the code and `display_message`, `debug_message` or `reason` as the message. Any
other status is an `UnknownSnapchatError`.

## Limits

- List operations return one page. Snap pages with `limit` and a `paging.next_link` URL; send
  its `cursor` value as the next call's `cursor` where the operation takes one.
- Snap's batch responses can report `request_status: "PARTIAL"` with a 200: check each item's
  `sub_request_status`.
