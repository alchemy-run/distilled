# @distilled.cloud/x-ads

Effect-native [X Ads API v12](https://docs.x.com/x-ads-api) SDK (`ads-api.x.com/12`),
generated from X's official Mintlify documentation
([`https://docs.x.com/x-ads-api/llms.txt`](https://docs.x.com/x-ads-api/llms.txt)).

Covers 191 operations across Campaign Management (accounts, campaigns, line
items, funding instruments, promoted tweets, targeting criteria, batch writes),
Synchronous & Asynchronous Analytics (stats, reach, active entities, async
jobs), Creatives (cards, tweets, draft/scheduled tweets, media library),
Audiences (custom & tailored audiences, do-not-reach lists, keyword insights),
Catalog Management (product catalogs, products, product sets, scheduled feeds),
Lead Generation (lead forms, export jobs & binary downloads), and Conversion
Measurement (web, mobile, and app conversions).

## Installation

```bash
npm install @distilled.cloud/x-ads effect
```

## Quick start

Inspect an ads account, create a paused campaign under its first funding
instrument, stream all campaigns via cursor pagination, and pull synchronous
engagement stats.

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as XAds from "@distilled.cloud/x-ads";

const program = Effect.gen(function* () {
  const accounts = yield* XAds.listAccounts({ count: 10 });
  const accountId = accounts.data?.[0]?.id;
  if (!accountId) return;

  const funding = yield* XAds.listFundingInstruments({ account_id: accountId, count: 10 });
  const fundingInstrumentId = funding.data?.[0]?.id;
  if (!fundingInstrumentId) return;

  // 1. Create a paused campaign under the account's funding instrument.
  const created = yield* XAds.createCampaign({
    account_id: accountId,
    funding_instrument_id: fundingInstrumentId,
    name: "Spring Launch",
    daily_budget_amount_local_micro: 50_000_000,
    entity_status: "PAUSED",
  });
  const campaignId = created.data?.id;
  if (!campaignId) return;

  // 2. Stream all campaigns across cursor pages.
  const campaigns = yield* XAds.listCampaigns
    .items({ account_id: accountId, count: 200 })
    .pipe(Stream.runCollect);
  yield* Effect.log(`Loaded ${campaigns.length} campaign(s)`);

  // 3. Pull synchronous engagement metrics for the campaign.
  const stats = yield* XAds.getStats({
    account_id: accountId,
    entity: "CAMPAIGN",
    entity_ids: [campaignId],
    start_time: "2026-05-19T00:00:00Z",
    end_time: "2026-05-26T00:00:00Z",
    granularity: "TOTAL",
    metric_groups: ["ENGAGEMENT", "BILLING"],
    placement: "ALL_ON_TWITTER",
  });
  return stats;
});

const Live = Layer.mergeAll(FetchHttpClient.layer, XAds.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

### OAuth 1.0a (default)

`XAds.CredentialsFromEnv` reads four required secrets and an optional base URL
through Effect `Config` (honoring any installed `ConfigProvider`):

- `X_ADS_CONSUMER_KEY`
- `X_ADS_CONSUMER_SECRET`
- `X_ADS_ACCESS_TOKEN`
- `X_ADS_ACCESS_TOKEN_SECRET`
- `X_ADS_API_BASE_URL` (optional; defaults to `https://ads-api.x.com/12`)

Requests are signed fresh on every attempt (including retries) with RFC 5849
OAuth 1.0a HMAC-SHA1 via WebCrypto. You can also pass redacted values directly:

```ts
import * as Redacted from "effect/Redacted";
import * as XAds from "@distilled.cloud/x-ads";

const Auth = XAds.fromOAuth1({
  consumerKey: Redacted.make(consumerKey),
  consumerSecret: Redacted.make(consumerSecret),
  accessToken: Redacted.make(accessToken),
  accessTokenSecret: Redacted.make(accessTokenSecret),
  // Target the sandbox for sandbox-only create/delete account endpoints:
  apiBaseUrl: XAds.SANDBOX_API_BASE_URL,
});
```

### OAuth 2.0 Bearer token

Newly created X apps can authenticate Ads API requests with an OAuth 2.0
Bearer token (`ads.read` / `ads.write`):

```ts
import * as Redacted from "effect/Redacted";
import * as XAds from "@distilled.cloud/x-ads";

const Auth = XAds.fromBearerToken({
  bearerToken: Redacted.make(bearerToken),
});
```

## Pagination

Collection endpoints that accept `cursor` and return `next_cursor` expose
`.pages(input)` and `.items(input)` streams backed by `paginateCursor`.

## Errors & rate limits

Non-2xx responses with `{ errors: [{ code, message, parameter, details }], request }`
map onto typed Effect errors:

- `InvalidParameter` (`400 INVALID_PARAMETER`) and `MissingParameter` (`400 MISSING_PARAMETER`)
- `UnauthorizedAccess` (`401 UNAUTHORIZED_ACCESS`) and `ExpiredTimestamp` (`401 EXPIRED_TIMESTAMP`)
- `MethodNotAllowed` (`405 METHOD_NOT_ALLOWED`)
- Core HTTP status errors (`BadRequest`, `Unauthorized`, `Forbidden`, `NotFound`,
  `Locked`, `TooManyRequests`, `InternalServerError`, `ServiceUnavailable`,
  `GatewayTimeout`)

`TooManyRequests`, `ServiceUnavailable`, and `InternalServerError` parse retry
wait hints from `Retry-After`, `RateLimit`, `x-account-rate-limit-reset`
(taking precedence per X Ads docs), and `x-rate-limit-reset`.
