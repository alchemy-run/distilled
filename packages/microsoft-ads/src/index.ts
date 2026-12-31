/**
 * @distilled.cloud/microsoft-ads -- Microsoft Advertising v13 REST SDK for Effect.
 *
 * Service modules are imported by subpath (`@distilled.cloud/microsoft-ads/<service>`):
 *   - `ad_insight`           (`/AdInsight/v13`)
 *   - `bulk`                 (`/Bulk/v13`)
 *   - `campaign_management`  (`/CampaignManagement/v13`)
 *   - `customer_billing`     (`/CustomerBilling/v13`)
 *   - `customer_management`  (`/CustomerManagement/v13`)
 *   - `reporting`            (`/Reporting/v13`)
 *
 * @example
 * ```ts
 * import { Effect, Layer } from "effect";
 * import * as FetchHttpClient from "effect/http/FetchHttpClient";
 * import * as MicrosoftAds from "@distilled.cloud/microsoft-ads";
 * import * as CampaignManagement from "@distilled.cloud/microsoft-ads/campaign_management";
 * import * as CustomerManagement from "@distilled.cloud/microsoft-ads/customer_management";
 *
 * const program = Effect.gen(function* () {
 *   const current = yield* CustomerManagement.getCurrentUser({});
 *   const campaigns = yield* CampaignManagement.getCampaignsByAccountId({
 *     AccountId: "123456789",
 *     CampaignType: "Search",
 *   });
 *   return { user: current.User, campaigns: campaigns.Campaigns };
 * });
 *
 * const Live = Layer.mergeAll(
 *   FetchHttpClient.layer,
 *   MicrosoftAds.CredentialsFromEnv,
 * );
 *
 * program.pipe(Effect.provide(Live), Effect.runPromise);
 * ```
 */
export * from "./credentials.ts";
export * from "./errors.ts";
export * as T from "./traits.ts";
export {
  MicrosoftAdsProtocol,
  type MicrosoftAdsOpError,
  type MicrosoftAdsOpContext,
} from "./protocol.ts";
export * as Retry from "./retry.ts";
