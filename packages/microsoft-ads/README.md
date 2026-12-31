# @distilled.cloud/microsoft-ads

Effect-native Microsoft Advertising (Bing Ads) v13 REST SDK, generated from the OpenAPI-generated v13 REST client in [`BingAds/BingAds-Python-SDK`](https://github.com/BingAds/BingAds-Python-SDK).

Import each service from its subpath (`@distilled.cloud/microsoft-ads/<service>`):

- `campaign_management` — campaigns, ad groups, ads, keywords, budgets, audiences, conversion goals, UET tags (`/CampaignManagement/v13`)
- `customer_management` — users, accounts, customers, client links (`/CustomerManagement/v13`)
- `ad_insight` — keyword ideas, bid landscapes, auction insights, recommendations (`/AdInsight/v13`)
- `customer_billing` — insertion orders, billing documents, account billing (`/CustomerBilling/v13`)
- `bulk` — bulk campaign download/upload jobs (`/Bulk/v13`)
- `reporting` — async report generation and polling (`/Reporting/v13`)

## Installation

```bash
npm install @distilled.cloud/microsoft-ads effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as MicrosoftAds from "@distilled.cloud/microsoft-ads";
import * as CampaignManagement from "@distilled.cloud/microsoft-ads/campaign_management";
import * as CustomerManagement from "@distilled.cloud/microsoft-ads/customer_management";

const program = Effect.gen(function* () {
  const current = yield* CustomerManagement.getCurrentUser({});
  const campaigns = yield* CampaignManagement.getCampaignsByAccountId({
    AccountId: "123456789",
    CampaignType: "Search",
  });
  return { user: current.User, campaigns: campaigns.Campaigns };
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  MicrosoftAds.CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

`CredentialsFromEnv` reads:

- `MICROSOFT_ADS_ACCESS_TOKEN` — OAuth 2.0 bearer token (`Authorization: Bearer <token>`) for scope `https://ads.microsoft.com/ads.manage`
- `MICROSOFT_ADS_DEVELOPER_TOKEN` — Microsoft Advertising developer token (`DeveloperToken` header; universal sandbox token is `BBD37VB98`)
- `MICROSOFT_ADS_CUSTOMER_ID` — optional `CustomerId` header
- `MICROSOFT_ADS_ACCOUNT_ID` — optional `CustomerAccountId` header
- `MICROSOFT_ADS_ENVIRONMENT` — optional `"production"` (default) or `"sandbox"` (switches all five service hosts to `*.api.sandbox.bingads.microsoft.com`)

For programmatic setup or switching advertiser accounts on a manager/agency token (preserving per-call token refresh):

```ts
import { Effect, Layer, Redacted } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as MicrosoftAds from "@distilled.cloud/microsoft-ads";
import * as CampaignManagement from "@distilled.cloud/microsoft-ads/campaign_management";

const Sandbox = Layer.mergeAll(
  FetchHttpClient.layer,
  MicrosoftAds.sandbox({
    accessToken: Redacted.make(process.env.MICROSOFT_ADS_ACCESS_TOKEN!),
    customerId: "100001",
    customerAccountId: "200002",
  }),
);

const listOtherAccount = CampaignManagement.getCampaignsByAccountId({
  AccountId: "300003",
  CampaignType: "Search",
}).pipe(
  Effect.provide(
    MicrosoftAds.accountScope({ customerAccountId: "300003" }).pipe(Layer.provide(Sandbox)),
  ),
);

listOtherAccount.pipe(Effect.provide(Sandbox), Effect.runPromise);
```
