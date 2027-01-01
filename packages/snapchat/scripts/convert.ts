#!/usr/bin/env -S node --conditions=bun
/**
 * convert — Snap's API descriptions → Smithy JSON models in .generated-specs,
 * one per service.
 *
 * - `conversions`: the Conversions API v3 OpenAPI document Snap publishes
 *   (github.com/Snapchat/business-sdk-v3-java, `api/openapi.yaml`), mirrored
 *   verbatim at `specs/spec-mirror-snapchat/specs/conversions/openapi.yaml`.
 * - `ads` and `public-profile`: the Marketing (Ads) API and the Public
 *   Profile API, which Snap documents only as pages on developers.snap.com.
 *   The mirror holds each page's markdown and a `_manifest.json`;
 *   `docs-to-openapi.ts` reads them into an OpenAPI document.
 *
 * Each service is a subpath of the package (`@distilled.cloud/snapchat/ads`).
 * Patches for a service live in `patches/<service>/`.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { parse as parseYaml } from "yaml";
import { docsToOpenApi } from "./docs-to-openapi.ts";

/**
 * Irregular names, keyed by `METHOD path`. An operation's name comes from
 * its docs heading (`Create a Campaign` → `createCampaign`); these headings
 * describe a use or a step ("Further uses", "HTTP Requests") rather than
 * name the call, or misspell it.
 */
const ADS_NAMES: Record<string, string> = {
  "GET /v1/me": "getAuthenticatedUser",
  "DELETE /v1/segments/{segment_id}/users": "removeUsersFromSegment",
  "DELETE /v1/segments/{segment_id}/all_users": "removeAllUsersFromSegment",
  "POST /v1/segments/{segment_id}/users": "addUsersToSegment",
  "GET /v1/adaccounts/{ad_account_id}/ad_squad_ui_render_data": "listAdSquadUiRenderData",
  "GET /v1/adaccounts/{ad_account_id}/invoices/{invoice_id}": "getInvoice",
  "GET /v1/adaccounts/{ad_account_id}/phone_numbers": "listPhoneNumbers",
  "GET /v1/adaccounts/{ad_account_id}/spend_guidance": "getSpendGuidance",
  "GET /v1/adaccounts/{ad_account_id}/stats_report": "getAdAccountStatsReport",
  "GET /v1/adsquads/{ad_squad_id}/ad_squad_ad_restrictions": "listAdSquadAdRestrictions",
  "GET /v1/creatives/{creative_id}/creative_preview": "getCreativePreview",
  "GET /v1/creatives/{creative_id}/stats": "getCreativeStats",
  "GET /v1/media/{media_id}/stats": "getMediaStats",
  "GET /v1/media/{media_id}/lens_preview": "getLensPreview",
  "GET /v1/interaction_zones/{interaction_zone_id}": "getInteractionZone",
  "GET /v1/lead_generation_forms/{lead_generation_form_id}": "getLeadGenerationForm",
  "GET /v1/mobile_apps/{mobile_app_id}/skadnetwork_adsquads": "listSkadnetworkAdSquads",
  "GET /v1/mobile_apps/{snap_app_id}/campaign_eligibilities": "getSnapAppCampaignEligibilities",
  "GET /v1/mobile_apps/{snap_app_id}/ecid_status": "getSkadnetworkCampaignIdStatus",
  "GET /v1/pixels/{pixel_id}/campaign_eligibilities": "getPixelCampaignEligibilities",
  "GET /v1/targeting/geo/{country_code}/metro": "getMetroTargetingOptions",
  "GET /v1/targeting/v1/interests/scls": "getSnapLifestyleCategoryTargetingOptions",
  "GET /v1/targeting/v1/options": "getTargetingOptions",
  "POST /v1/adaccounts/{ad_account_id}/ad_squad_outcome_estimates_v2":
    "createAdSquadOutcomeEstimate",
  "POST /v1/adaccounts/{ad_account_id}/claim_media_by_snap_reference": "claimMediaBySnapReference",
  "POST /v1/adaccounts/{ad_account_id}/creatives": "createCreative",
  "PUT /v1/adaccounts/{ad_account_id}/creatives": "updateCreative",
  "POST /v1/adaccounts/{ad_account_id}/creative_elements": "createCreativeElements",
  "POST /v1/adaccounts/{ad_account_id}/interaction_zones": "createInteractionZone",
  "POST /v1/adaccounts/{ad_account_id}/reserved_forecasting": "createReservedForecast",
  "POST /v1/catalogs/{catalog_id}/facets": "getCatalogDiagnostics",
  "POST /v1/catalogs/{catalog_id}/product_search": "searchProductFeed",
  "POST /v1/media/{media_id}/multipart-upload-v2": "multipartUploadMedia",
  "POST /v1/media/{media_id}/upload": "uploadMedia",
  "PUT /v1/adsquads/{adsquad_id}/targeting_specs": "updateTargetingSpecs",
  "POST /v1/pixels/{pixel_id}/custom_conversions": "createPixelCustomConversion",
  "GET /v1/custom_conversions/{custom_conversion_id}": "getCustomConversion",
  "DELETE /v1/custom_conversions/{custom_conversion_id}": "deleteCustomConversion",
  "DELETE /v1/creatives/{creative_id}": "deleteCreative",
  "DELETE /v1/adaccounts/{ad_account_id}/creatives": "deleteCreatives",
  "POST /v1/adaccounts/{ad_account_id}/bulk-operations:delete": "createDeleteJob",
  "GET /v1/adaccounts/{ad_account_id}/bulk-operations/{job_id}": "getDeleteJob",
  "POST /v1/adaccounts/{ad_account_id}/bulk-operations/{job_id}:cancel": "cancelDeleteJob",
  "PUT /v1/adaccounts/{ad_account_id}/lead_generation_forms": "updateLeadGenerationForm",
};

const PUBLIC_PROFILE_NAMES: Record<string, string> = {
  "GET /v1/public_profiles/{profile_id}": "getProfile",
  "GET /public/v1/public_profiles/{profile_id}": "getDiscoverableProfile",
  "GET /public/v1/snaps/{snap_id}/public_profile": "getDiscoverableProfileBySnapId",
  "GET /v1/public_profiles/{profile_id}/earnings": "getEarnings",
  "GET /v1/public_profiles/{profile_id}/stats": "getProfileStats",
  "GET /v1/public_profiles/{profile_id}/saved_stories/{id}/stats": "getSavedStoryStats",
  "GET /v1/public_profiles/{profile_id}/stories/{id}/stats": "getStoryStats",
  "GET /v1/public_profiles/{profile_id}/spotlights/{id}/stats": "getSpotlightStats",
  "GET /v1/snaps/{id}/stats": "getSnapStats",
  "GET /v1/public_profiles/{profile_id}/group_conversation": "getGroupConversation",
  "GET /v1/public_profiles/{profile_id}/group_conversation_messages":
    "listGroupConversationMessages",
  "GET /v1/public_profiles/{profile_id}/group_conversation_messages_count":
    "getUnreadGroupConversationMessageCount",
  "POST /v1/public_profiles/{profile_id}/group_conversation_messages":
    "sendGroupConversationMessage",
  "POST /v1/public_profiles/{profile_id}/stories": "postStory",
  "POST /us/v1/public_profiles/{public_profile_id}/media/{media_id}/multipart-upload":
    "multipartUploadMedia",
  "POST /v1/adaccounts/{ad_account_id}/claim_media_by_snap_reference": "claimMediaBySnapReference",
  "POST /v1/{resource_type}/{resource_id}/sharing_policies": "createSharingPolicies",
  "POST /v1/segments/{segment_id}/sharing_policies": "createSegmentSharingPolicies",
  "GET /v1/segments/{segment_id}/sharing_policies": "listSegmentSharingPolicies",
};

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "conversions",
      specPath: "specs/spec-mirror-snapchat/specs/conversions/openapi.yaml",
      options: {
        namespace: "com.snapchat.conversions",
        serviceName: "SnapchatConversions",
      },
    },
    {
      name: "ads",
      specPath: "specs/spec-mirror-snapchat/specs/ads/_manifest.json",
      options: {
        namespace: "com.snapchat.ads",
        serviceName: "SnapchatAds",
        operationNames: ADS_NAMES,
      },
    },
    {
      name: "public-profile",
      specPath: "specs/spec-mirror-snapchat/specs/public-profile/_manifest.json",
      options: {
        namespace: "com.snapchat.publicprofile",
        serviceName: "SnapchatPublicProfile",
        operationNames: PUBLIC_PROFILE_NAMES,
      },
    },
  ],
  parse: (text, specPath) => {
    if (specPath.endsWith(".yaml")) return parseYaml(text);
    return specPath.includes(`${path.sep}public-profile${path.sep}`)
      ? docsToOpenApi(specPath, {
          title: "Snap Public Profile API",
          host: "businessapi.snapchat.com",
        })
      : docsToOpenApi(specPath, { title: "Snap Marketing API", host: "adsapi.snapchat.com" });
  },
  options: {
    namespace: "com.snapchat",
    serviceName: "Snapchat",
    // Media uploads send files (`curl -F file=@...`) as multipart parts.
    binaryTypes: true,
  },
});
