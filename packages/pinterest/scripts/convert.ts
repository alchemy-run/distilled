#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Pinterest API v5 OpenAPI description → a Smithy JSON model
 * in .generated-specs.
 *
 * Pinterest publishes ONE OpenAPI 3.0 document for API v5
 * (github.com/pinterest/api-description, mirrored verbatim at
 * `specs/spec-mirror-pinterest/specs/openapi.json`). Every route shares one
 * host (`https://api.pinterest.com/v5`), one bearer token and one error body
 * (`{ code, message }`), so the whole API is one model and one service
 * module, re-exported at the package root (`Pinterest.listBoards`).
 *
 * Pagination and the removed OAuth token routes are patches in `patches/`.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "pinterest",
      specPath: "specs/spec-mirror-pinterest/specs/openapi.json",
    },
  ],
  options: {
    namespace: "com.pinterest",
    serviceName: "Pinterest",
    // A bare `token` is an async report's handle here ("Token returned from
    // the post request creation call"), never a credential.
    notSecretNouns: ["token"],
    // Irregular names, keyed by `METHOD path`; the rest are verbNoun.
    // Pinterest's ids are `<resource>/<verb>` (`boards/list`), and the
    // heuristic keeps the ones whose last segment is no verb it knows
    // (`pins/analytics`, `bulk_download/create`) noun-first.
    operationNames: {
      "GET /ad_accounts/{ad_account_id}/ad_groups/analytics": "getAdGroupsAnalytics",
      "POST /ad_accounts/{ad_account_id}/ad_groups/audience_sizing": "getAdGroupsAudienceSizing",
      "POST /ad_accounts/{ad_account_id}/ad_groups/{ad_group_id}/dynamic_titles":
        "processAdGroupDynamicTitlesCsv",
      "GET /ad_accounts/{ad_account_id}/ad_groups/{ad_group_id}/dynamic_titles/uploads":
        "getAdGroupDynamicTitlesUploadUrl",
      "GET /ad_accounts/{ad_account_id}/ads/analytics": "getAdsAnalytics",
      "GET /ad_accounts/{ad_account_id}/ads/{ad_id}": "getAd",
      "GET /ad_accounts/{ad_account_id}/analytics": "getAdAccountAnalytics",
      "GET /ad_accounts/{ad_account_id}/billing_invoice/{billing_invoice_id}/download":
        "getBillingInvoiceDownload",
      "POST /ad_accounts/{ad_account_id}/bulk/download": "createBulkDownload",
      "POST /ad_accounts/{ad_account_id}/bulk/upsert": "createBulkUpsert",
      "GET /ad_accounts/{ad_account_id}/bulk/{bulk_request_id}": "getBulkRequest",
      "GET /ad_accounts/{ad_account_id}/campaign_ad_preview": "getCampaignAdPreview",
      "POST /ad_accounts/{ad_account_id}/campaign_ad_preview": "createCampaignAdPreview",
      "DELETE /ad_accounts/{ad_account_id}/campaign_ad_preview": "deleteCampaignAdPreview",
      "GET /ad_accounts/{ad_account_id}/campaigns/analytics": "getCampaignsAnalytics",
      "POST /ad_accounts/{ad_account_id}/customer_lists/{customer_list_id}/uploads":
        "createCustomerListUpload",
      "GET /ad_accounts/{ad_account_id}/customer_lists/{customer_list_id}/uploads/{customer_list_upload_id}":
        "getCustomerListUpload",
      "POST /ad_accounts/{ad_account_id}/lead_forms/{lead_form_id}/test": "createLeadFormTest",
      "GET /ad_accounts/{ad_account_id}/leads/subscriptions": "listLeadsSubscriptions",
      "DELETE /ad_accounts/{ad_account_id}/leads/subscriptions/{subscription_id}":
        "deleteLeadsSubscription",
      "POST /ad_accounts/{ad_account_id}/leads_export": "createLeadsExport",
      "GET /ad_accounts/{ad_account_id}/leads_export/{leads_export_id}": "getLeadsExport",
      "GET /ad_accounts/{ad_account_id}/pins/analytics": "getAdPinsAnalytics",
      "GET /ad_accounts/{ad_account_id}/product_groups/analytics": "getProductGroupsAnalytics",
      "PATCH /ad_accounts/{ad_account_id}/ssio/insertion_orders": "updateSsioInsertionOrder",
      "POST /advanced_auction/items/get": "getAdvancedAuctionItems",
      "POST /advanced_auction/items/submit": "submitAdvancedAuctionItems",
      "POST /business_access/business_rmn_invites/{business_relationship_invite_id}/auth_process_action":
        "processRmnBusinessRelationshipInvite",
      "PATCH /businesses/{business_id}/rmn/contracts/{contract_id}/process":
        "processRmnBillingContract",
      "POST /businesses/{business_id}/rmn/partners/{partner_id}/invite":
        "createRmnPartnershipInvite",
      "GET /catalogs/available_filter_values": "getCatalogsAvailableFilterValues",
      "POST /catalogs/feeds/{feed_id}/ingest": "ingestFeed",
      "GET /catalogs/reports/stats": "getReportsStats",
      "POST /catalogs/{catalog_id}/local_inventory_items/batch":
        "operateCatalogsLocalInventoryItemsBatch",
      "GET /integrations": "listIntegrations",
      "DELETE /integrations/commerce/{external_business_id}": "deleteIntegrationsCommerce",
      "POST /oauth/conversion_token": "createConversionToken",
      "GET /pins/analytics": "getMultiPinsAnalytics",
      "GET /pins/{pin_id}/analytics": "getPinAnalytics",
      "POST /pins/{pin_id}/product_tags": "addProductTags",
      "POST /pins/{pin_id}/product_tags/bulk-delete": "deleteProductTags",
      "POST /pins/{pin_id}/save": "savePin",
      "GET /user_account/analytics": "getUserAccountAnalytics",
      "GET /user_account/analytics/top_pins": "getUserAccountTopPins",
      "GET /user_account/analytics/top_video_pins": "getUserAccountTopVideoPins",
      "GET /users/{username}/interests/follow": "listUserFollowedInterests",
    },
  },
});
