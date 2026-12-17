# @distilled.cloud/reddit

Effect-native SDK for Reddit's APIs. One service per Reddit API:

| Service | Import | API |
| --- | --- | --- |
| Ads | `@distilled.cloud/reddit` (the package root) or `@distilled.cloud/reddit/ads` | [Reddit Ads API v3](https://ads-api.reddit.com/docs/v3/) (`ads-api.reddit.com`) |

## Ads

The Ads service is generated from Reddit's official OpenAPI 3.1 specification
([`https://ads-api.reddit.com/api/v3/openapi.json`](https://ads-api.reddit.com/api/v3/openapi.json)).

Every non-deprecated operation of the spec is exported from the package root
and from `@distilled.cloud/reddit/ads` (`103` operations): businesses, ad
accounts, campaigns, ad groups, ads, reporting, pixels, conversions, custom
and saved audiences, targeting, forecasting, bid suggestions, product catalogs
and feeds, creative assets, structured posts, funding instruments, and
profiles.

## Installation

```bash
npm install @distilled.cloud/reddit effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Reddit from "@distilled.cloud/reddit";

const program = Effect.gen(function* () {
  const businesses = yield* Reddit.listMyBusinesses({ page_size: 10 });
  const business = businesses.data[0];
  if (!business?.id) return null;

  const accounts = yield* Reddit.listAdAccountsInBusiness({
    business_id: business.id,
    page_size: 10,
  });
  const account = accounts.data[0];
  if (!account?.id) return null;

  return yield* Reddit.listUserCampaigns({
    ad_account_id: account.id,
    page_size: 10,
  });
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Reddit.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

- `REDDIT_ACCESS_TOKEN` (required) -- Reddit OAuth 2.0 access token sent
  as `Authorization: Bearer <token>`.
- `REDDIT_USER_AGENT` (optional) -- unique `User-Agent` string recommended
  by Reddit (for example `platform:app-id:v1.0.0 (by /u/username)`).
- `REDDIT_ADS_API_BASE_URL` (optional) -- override the Ads API base URL, default
  `https://ads-api.reddit.com/api/v3`.
