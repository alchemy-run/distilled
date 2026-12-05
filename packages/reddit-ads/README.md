# @distilled.cloud/reddit-ads

Effect-native [Reddit Ads API v3](https://ads-api.reddit.com/docs/v3/) SDK,
generated from Reddit's official OpenAPI 3.1 specification
([`https://ads-api.reddit.com/api/v3/openapi.json`](https://ads-api.reddit.com/api/v3/openapi.json)).

Every non-deprecated operation of the spec is exported from the package root
(`103` operations): businesses, ad accounts, campaigns, ad groups, ads,
reporting, pixels, conversions, custom and saved audiences, targeting,
forecasting, bid suggestions, product catalogs and feeds, creative assets,
structured posts, funding instruments, and profiles.

## Installation

```bash
npm install @distilled.cloud/reddit-ads effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as RedditAds from "@distilled.cloud/reddit-ads";

const program = Effect.gen(function* () {
  const businesses = yield* RedditAds.listMyBusinesses({ page_size: 10 });
  const business = businesses.data[0];
  if (!business?.id) return null;

  const accounts = yield* RedditAds.listAdAccountsInBusiness({
    business_id: business.id,
    page_size: 10,
  });
  const account = accounts.data[0];
  if (!account?.id) return null;

  return yield* RedditAds.listUserCampaigns({
    ad_account_id: account.id,
    page_size: 10,
  });
});

const Live = Layer.mergeAll(FetchHttpClient.layer, RedditAds.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

- `REDDIT_ADS_ACCESS_TOKEN` (required) -- Reddit OAuth 2.0 access token sent
  as `Authorization: Bearer <token>`.
- `REDDIT_ADS_USER_AGENT` (optional) -- unique `User-Agent` string recommended
  by Reddit (for example `platform:app-id:v1.0.0 (by /u/username)`).
- `REDDIT_ADS_API_BASE_URL` (optional) -- override the API base URL, default
  `https://ads-api.reddit.com/api/v3`.
