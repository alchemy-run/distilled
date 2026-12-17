# @distilled.cloud/tiktok-business

Effect-native SDK for the [TikTok API for Business](https://business-api.tiktok.com/portal/docs)
(`business-api.tiktok.com/open_api/v1.3`), generated from the OpenAPI files
TikTok publishes in its official SDK repository,
[`tiktok/tiktok-business-api-sdk`](https://github.com/tiktok/tiktok-business-api-sdk)
(`yml_files/`). It has 202 operations: advertisers, Smart+ campaigns, ad
groups and ads, GMV Max, reporting (`report/integrated/get/` and async
report tasks), Business Center, catalogs, custom and saved audiences,
pixels and offline events, comments, blocked words, creative tools,
automated rules and targeting tools.

What the spec does not cover, so this SDK does not either:

- Every response is TikTok's envelope `{ code, message, request_id, data }`.
  The spec gives `data` no schema, so it is `unknown`: check its shape
  against the endpoint's documentation.
- `campaign/get/`, `adgroup/get/`, `ad/get/` and the other endpoints that
  TikTok's own SDKs have but `yml_files/` does not describe.
- The Content Posting, Display and Login Kit APIs on `open.tiktokapis.com`:
  TikTok publishes no machine-readable description of them.

## Installation

```bash
npm install @distilled.cloud/tiktok-business effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as TiktokBusiness from "@distilled.cloud/tiktok-business";

const advertiser_id = "7000000000000000000";

const program = Effect.gen(function* () {
  // The ad account. List params in a GET's query are sent JSON-encoded
  // (`advertiser_ids=["7000…"]`), as TikTok reads them.
  const account = yield* TiktokBusiness.advertiserInfo({
    advertiser_ids: [advertiser_id],
    fields: ["name", "currency", "timezone"],
  });

  // Last week's spend per campaign.
  const report = yield* TiktokBusiness.getReportIntegrated({
    advertiser_id,
    report_type: "BASIC",
    data_level: "AUCTION_CAMPAIGN",
    dimensions: ["campaign_id"],
    metrics: ["spend", "impressions", "clicks"],
    start_date: "2026-11-23",
    end_date: "2026-11-29",
  });

  // Comments on the account's ads. A failed return code is a typed error:
  // a bad parameter is a TiktokBusinessError with code 40002.
  const comments = yield* TiktokBusiness.listComment({
    advertiser_id,
    start_time: "2026-11-23",
    end_time: "2026-11-29",
    search_field: "ADGROUP_ID",
    search_value: "1800000000000000",
  }).pipe(
    Effect.catchTag("TiktokBusinessError", (error) =>
      Effect.succeed({ code: error.code, message: error.message, data: undefined }),
    ),
  );

  return { account: account.data, report: report.data, comments: comments.data };
});

const TiktokLive = Layer.mergeAll(FetchHttpClient.layer, TiktokBusiness.CredentialsFromEnv);

program.pipe(Effect.provide(TiktokLive), Effect.runPromise);
```

## Auth

`TIKTOK_BUSINESS_ACCESS_TOKEN` is sent in the `Access-Token` header. Get it
through the TikTok for Business OAuth flow of your developer app. Optional:
`TIKTOK_BUSINESS_API_BASE_URL`, default
`https://business-api.tiktok.com/open_api/v1.3`.

`TiktokBusiness.fromAccessToken({ accessToken: Redacted.make(token) })`
builds the same layer from values.

## Operations

Operation names come from TikTok's own SDK method names (the spec file
names), with the verb first where the name ends in one:
`report_integrated_get` is `getReportIntegrated`, `comment_list` is
`listComment`, and `advertiser_info` stays `advertiserInfo`. Fields and
params keep TikTok's snake_case names.

## Errors

TikTok answers most failures with HTTP 200 and a non-zero `code`
([return codes](https://business-api.tiktok.com/portal/docs/return-codes/v2.0)).
`0` and `20001` (partially successful) are a success. Any other code fails
the call:

| Return code | Error |
| --- | --- |
| 40016, 40100, 40132, 40133 (rate limits) | `TooManyRequests`, retried |
| 40102, 40104, 40105 (access token expired, empty, invalid) | `Unauthorized` |
| 50000, 50002, 51305 (TikTok-side errors) | `InternalServerError`, retried |
| 60001 (maintenance) | `ServiceUnavailable`, retried |
| any other | `TiktokBusinessError` with `code`, `message` and `requestId` |

## Uploads

`uploadBcImage`, `uploadPlayable` and `uploadDmpCustomAudienceFile` send a
multipart form; pass a `File`, `Blob` or bytes.
