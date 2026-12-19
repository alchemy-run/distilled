/**
 * Operation names, by `"METHOD path"`.
 *
 * bunny.net's operation ids are `<Controller>_<Action>` pairs whose halves
 * repeat each other (`AddVideoLibraryEndpoint_AddVideoLibrary`), drop the
 * resource (`PullZonePublic_Add`, `GetDrmStatisticsEndpoint_Statistics`) or
 * number their overloads (`DnsZonePublic_Index2`), and the storage, logging
 * and origin-error documents give none at all. No rule turns those into the
 * names the docs use, so each of these APIs names every operation here, and
 * convert fails for an operation it finds no name for. The verbs are the
 * docs' own (`add`, `update`, `delete`).
 */

export const CORE_OPERATION_NAMES: Readonly<Record<string, string>> = {
  // Countries, regions, search, statistics
  "GET /country": "listCountries",
  "GET /region": "listRegions",
  "GET /search": "globalSearch",
  "GET /statistics": "getStatistics",
  "POST /purge": "purgeUrl",
  "GET /v1/pricing/{source}/{resourceId}": "getPriceEstimation",

  // DNS zones
  "GET /dnszone": "listDnsZones",
  "POST /dnszone": "addDnsZone",
  "GET /dnszone/{id}": "getDnsZone",
  "POST /dnszone/{id}": "updateDnsZone",
  "DELETE /dnszone/{id}": "deleteDnsZone",
  "GET /dnszone/resolve": "resolveDnsZone",
  "GET /dnszone/{id}/export": "exportDnsZone",
  "POST /dnszone/checkavailability": "checkDnsZoneAvailability",
  "GET /dnszone/{id}/statistics": "getDnsZoneStatistics",
  "POST /dnszone/{id}/dnssec": "enableDnsZoneDnsSec",
  "DELETE /dnszone/{id}/dnssec": "disableDnsZoneDnsSec",
  "POST /dnszone/{zoneId}/certificate/issue": "issueDnsZoneWildcardCertificate",
  "POST /dnszone/{zoneId}/import": "importDnsRecords",
  "PUT /dnszone/{zoneId}/records": "addDnsRecord",
  "GET /dnszone/{zoneId}/records": "listDnsRecords",
  "POST /dnszone/{zoneId}/records/{id}": "updateDnsRecord",
  "DELETE /dnszone/{zoneId}/records/{id}": "deleteDnsRecord",
  "POST /dnszone/records/scan": "triggerDnsRecordScan",
  "GET /dnszone/{zoneId}/records/scan": "getLatestDnsRecordScan",

  // Pull zones
  "GET /pullzone": "listPullZones",
  "POST /pullzone": "addPullZone",
  "GET /pullzone/count": "countPullZones",
  "GET /pullzone/{id}": "getPullZone",
  "POST /pullzone/{id}": "updatePullZone",
  "DELETE /pullzone/{id}": "deletePullZone",
  "POST /pullzone/checkavailability": "checkPullZoneAvailability",
  "POST /pullzone/{id}/purgeCache": "purgePullZoneCache",
  "POST /pullzone/{pullZoneId}/edgerules/addOrUpdate": "addOrUpdatePullZoneEdgeRule",
  "DELETE /pullzone/{pullZoneId}/edgerules/{edgeRuleId}": "deletePullZoneEdgeRule",
  "POST /pullzone/{pullZoneId}/edgerules/{edgeRuleId}/setEdgeRuleEnabled":
    "setPullZoneEdgeRuleEnabled",
  "POST /pullzone/{id}/addHostname": "addPullZoneHostname",
  "DELETE /pullzone/{id}/removeHostname": "removePullZoneHostname",
  "POST /pullzone/{id}/setForceSSL": "setPullZoneForceSSL",
  "POST /pullzone/{id}/addCertificate": "addPullZoneCertificate",
  "DELETE /pullzone/{id}/removeCertificate": "removePullZoneCertificate",
  "POST /pullzone/{id}/updatePrivateKeyType": "updatePullZonePrivateKeyType",
  "GET /pullzone/loadFreeCertificate": "loadFreeCertificate",
  "POST /pullzone/requestExternalDnsCertificate": "requestExternalDnsCertificate",
  "POST /pullzone/completeExternalDnsCertificate": "completeExternalDnsCertificate",
  "POST /pullzone/requestExternalHttpCertificate": "requestExternalHttpCertificate",
  "POST /pullzone/completeExternalHttpCertificate": "completeExternalHttpCertificate",
  "POST /pullzone/{id}/resetSecurityKey": "resetPullZoneSecurityKey",
  "POST /pullzone/{id}/addAllowedReferrer": "addPullZoneAllowedReferrer",
  "POST /pullzone/{id}/removeAllowedReferrer": "removePullZoneAllowedReferrer",
  "POST /pullzone/{id}/addBlockedReferrer": "addPullZoneBlockedReferrer",
  "POST /pullzone/{id}/removeBlockedReferrer": "removePullZoneBlockedReferrer",
  "POST /pullzone/{id}/addBlockedIp": "addPullZoneBlockedIp",
  "POST /pullzone/{id}/removeBlockedIp": "removePullZoneBlockedIp",
  "POST /pullzone/{id}/tags": "addPullZoneTags",
  "GET /pullzone/{id}/tags": "getPullZoneTags",
  "DELETE /pullzone/{id}/tags": "removePullZoneTags",
  "GET /pullzone/tags": "listAllPullZoneTags",
  "GET /pullzone/{pullZoneId}/optimizer/statistics": "getPullZoneOptimizerStatistics",
  "GET /pullzone/{pullZoneId}/originshield/queuestatistics":
    "getPullZoneOriginShieldQueueStatistics",
  "GET /pullzone/{pullZoneId}/safehop/statistics": "getPullZoneSafeHopStatistics",

  // Storage zones
  "GET /storagezone": "listStorageZones",
  "POST /storagezone": "addStorageZone",
  "GET /storagezone/{id}": "getStorageZone",
  "POST /storagezone/{id}": "updateStorageZone",
  "DELETE /storagezone/{id}": "deleteStorageZone",
  "GET /storagezone/regions": "listStorageZoneRegions",
  "POST /storagezone/checkavailability": "checkStorageZoneAvailability",
  "POST /storagezone/{id}/resetPassword": "resetStorageZonePassword",
  "POST /storagezone/resetReadOnlyPassword": "resetStorageZoneReadOnlyPassword",
  "GET /storagezone/{id}/statistics": "getStorageZoneStatistics",
  "GET /storagezone/{id}/statistics/egress": "getStorageZoneEgressStatistics",

  // Video libraries
  "GET /videolibrary": "listVideoLibraries",
  "POST /videolibrary": "addVideoLibrary",
  "GET /videolibrary/{id}": "getVideoLibrary",
  "POST /videolibrary/{id}": "updateVideoLibrary",
  "DELETE /videolibrary/{id}": "deleteVideoLibrary",
  "GET /videolibrary/languages": "listVideoLibraryLanguages",
  "POST /videolibrary/{id}/resetApiKey": "resetVideoLibraryApiKey",
  "POST /videolibrary/{id}/resetReadOnlyApiKey": "resetVideoLibraryReadOnlyApiKey",
  "POST /videolibrary/{id}/resetWebhookSigningSecret": "resetVideoLibraryWebhookSigningSecret",
  "PUT /videolibrary/{id}/watermark": "addVideoLibraryWatermark",
  "DELETE /videolibrary/{id}/watermark": "deleteVideoLibraryWatermark",
  "POST /videolibrary/{id}/addAllowedReferrer": "addVideoLibraryAllowedReferrer",
  "POST /videolibrary/{id}/removeAllowedReferrer": "removeVideoLibraryAllowedReferrer",
  "POST /videolibrary/{id}/addBlockedReferrer": "addVideoLibraryBlockedReferrer",
  "POST /videolibrary/{id}/removeBlockedReferrer": "removeVideoLibraryBlockedReferrer",
  "GET /videolibrary/{id}/transcribing/statistics": "getVideoLibraryTranscribingStatistics",
  "GET /videolibrary/{id}/drm/statistics": "getVideoLibraryDrmStatistics",
  "PUT /videolibrary/{id}/live/thumbnail": "addVideoLibraryLiveThumbnail",
  "DELETE /videolibrary/{id}/live/thumbnail": "deleteVideoLibraryLiveThumbnail",
  "PUT /videolibrary/{id}/live/watermark": "addVideoLibraryLiveWatermark",
  "DELETE /videolibrary/{id}/live/watermark": "deleteVideoLibraryLiveWatermark",
  "POST /videolibrary/{id}/live/resetAutoCreateStreamKey":
    "resetVideoLibraryLiveAutoCreateStreamKey",

  // Load balancers
  "GET /loadbalancer": "listLoadBalancers",
  "POST /loadbalancer": "createLoadBalancer",
  "GET /loadbalancer/{loadBalancerId}": "getLoadBalancer",
  "POST /loadbalancer/{loadBalancerId}": "updateLoadBalancer",
  "DELETE /loadbalancer/{loadBalancerId}": "deleteLoadBalancer",
  "GET /loadbalancer/statistics": "getLoadBalancerAccountStatistics",
  "GET /loadbalancer/{loadBalancerId}/statistics": "getLoadBalancerStatistics",
  "GET /loadbalancer/{loadBalancerId}/usage": "getLoadBalancerUsage",
  "GET /loadbalancer/{loadBalancerId}/pullzones": "listLoadBalancerPullZones",
  "POST /loadbalancer/{loadBalancerId}/origingroup": "addLoadBalancerOriginGroup",
  "POST /loadbalancer/{loadBalancerId}/origingroup/{id}": "updateLoadBalancerOriginGroup",
  "DELETE /loadbalancer/{loadBalancerId}/origingroup/{id}": "deleteLoadBalancerOriginGroup",
  "POST /loadbalancer/{loadBalancerId}/origingroup/{originGroupId}/origin": "addLoadBalancerOrigin",
  "POST /loadbalancer/{loadBalancerId}/origingroup/{originGroupId}/origin/{originId}":
    "updateLoadBalancerOrigin",
  "DELETE /loadbalancer/{loadBalancerId}/origingroup/{originGroupId}/origin/{originId}":
    "deleteLoadBalancerOrigin",

  // API keys
  "GET /apikey": "listApiKeys",
  "GET /apikey/scoped": "listScopedApiKeys",
  "POST /apikey/scoped": "createScopedApiKey",
  "GET /apikey/scoped/{id}": "getScopedApiKey",
  "DELETE /apikey/scoped/{id}": "deleteScopedApiKey",
  "POST /apikey/scoped/{id}/copy": "copyScopedApiKey",
  "GET /apikey/scoped/permissions": "getScopedApiKeyPermissions",

  // Account and billing
  "POST /user/closeaccount": "closeAccount",
  "GET /user/audit/{date}": "getUserAuditLog",
  "GET /billing": "getBillingDetails",
  "GET /billing/summary": "getBillingSummary",
  "GET /billing/summary/{billingRecordId}/pdf": "getBillingSummaryPdf",
  "GET /billing/payment-requests": "listPaymentRequests",
  "GET /billing/payment-request-invoice/{id}/pdf": "downloadPaymentRequestInvoicePdf",
  "GET /billing/affiliate": "getAffiliateDetails",
};

export const SCRIPTING_OPERATION_NAMES: Readonly<Record<string, string>> = {
  "GET /compute/script": "listEdgeScripts",
  "POST /compute/script": "addEdgeScript",
  "GET /compute/script/{id}": "getEdgeScript",
  "POST /compute/script/{id}": "updateEdgeScript",
  "DELETE /compute/script/{id}": "deleteEdgeScript",
  "GET /compute/script/{id}/code": "getEdgeScriptCode",
  "POST /compute/script/{id}/code": "setEdgeScriptCode",
  "GET /compute/script/{id}/statistics": "getEdgeScriptStatistics",
  "DELETE /compute/script/{id}/integration": "disconnectEdgeScriptIntegration",
  "POST /compute/script/{id}/deploymentKey/rotate": "rotateEdgeScriptDeploymentKey",
  "POST /compute/script/{id}/variables/add": "addEdgeScriptVariable",
  "PUT /compute/script/{id}/variables": "upsertEdgeScriptVariable",
  "GET /compute/script/{id}/variables/{variableId}": "getEdgeScriptVariable",
  "POST /compute/script/{id}/variables/{variableId}": "updateEdgeScriptVariable",
  "DELETE /compute/script/{id}/variables/{variableId}": "deleteEdgeScriptVariable",
  "GET /compute/script/{id}/secrets": "listEdgeScriptSecrets",
  "POST /compute/script/{id}/secrets": "addEdgeScriptSecret",
  "PUT /compute/script/{id}/secrets": "upsertEdgeScriptSecret",
  "POST /compute/script/{id}/secrets/{secretId}": "updateEdgeScriptSecret",
  "DELETE /compute/script/{id}/secrets/{secretId}": "deleteEdgeScriptSecret",
  "GET /compute/script/{id}/releases": "listEdgeScriptReleases",
  "GET /compute/script/{id}/releases/active": "getActiveEdgeScriptRelease",
  "POST /compute/script/{id}/publish": "publishEdgeScriptRelease",
  "POST /compute/script/{id}/publish/{uuid}": "publishEdgeScriptReleaseByUuid",
  "GET /{scriptId}": "listEdgeScriptLogs",
  "GET /{scriptId}/{date}": "listEdgeScriptLogsByDate",
};

export const STREAM_OPERATION_NAMES: Readonly<Record<string, string>> = {
  "GET /library/{libraryId}/collections": "listCollections",
  "POST /library/{libraryId}/collections": "createCollection",
  "GET /library/{libraryId}/collections/{collectionId}": "getCollection",
  "POST /library/{libraryId}/collections/{collectionId}": "updateCollection",
  "DELETE /library/{libraryId}/collections/{collectionId}": "deleteCollection",
  "GET /library/{libraryId}/statistics": "getVideoStatistics",
  "GET /library/{libraryId}/statistics/encoding": "getEncodingStatistics",
  "GET /library/{libraryId}/videos": "listVideos",
  "POST /library/{libraryId}/videos": "createVideo",
  "POST /library/{libraryId}/videos/fetch": "fetchVideo",
  "GET /library/{libraryId}/videos/{videoId}": "getVideo",
  "POST /library/{libraryId}/videos/{videoId}": "updateVideo",
  "DELETE /library/{libraryId}/videos/{videoId}": "deleteVideo",
  "PUT /library/{libraryId}/videos/{videoId}": "uploadVideo",
  "GET /library/{libraryId}/videos/{videoId}/heatmap": "getVideoHeatmap",
  "GET /library/{libraryId}/videos/{videoId}/play": "getVideoPlayData",
  "GET /library/{libraryId}/videos/{videoId}/play/heatmap": "getVideoHeatmapData",
  "POST /library/{libraryId}/videos/{videoId}/reencode": "reencodeVideo",
  "PUT /library/{libraryId}/videos/{videoId}/outputs/{outputCodecId}": "addVideoOutputCodec",
  "POST /library/{libraryId}/videos/{videoId}/repackage": "repackageVideo",
  "POST /library/{libraryId}/videos/{videoId}/thumbnail": "setVideoThumbnail",
  "POST /library/{libraryId}/videos/{videoId}/captions/{srclang}": "addVideoCaption",
  "DELETE /library/{libraryId}/videos/{videoId}/captions/{srclang}": "deleteVideoCaption",
  "POST /library/{libraryId}/videos/{videoId}/transcribe": "transcribeVideo",
  "POST /library/{libraryId}/videos/{videoId}/smart": "triggerVideoSmartActions",
  "GET /library/{libraryId}/videos/{videoId}/resolutions": "getVideoResolutions",
  "POST /library/{libraryId}/videos/{videoId}/resolutions/cleanup": "cleanupVideoResolutions",
  "GET /library/{libraryId}/videos/{videoId}/storage": "getVideoStorageSize",
  "GET /OEmbed": "getOEmbed",
};

export const LOGGING_OPERATION_NAMES: Readonly<Record<string, string>> = {
  "GET /{date}/{pullZoneId}.log": "getPullZoneLog",
  "GET /v2/pullzones/{pullZoneId}/logs": "listPullZoneLogs",
};

export const STORAGE_OPERATION_NAMES: Readonly<Record<string, string>> = {
  "GET /{storageZoneName}/{path}/": "listFiles",
  "GET /{storageZoneName}/{path}/{fileName}": "downloadFile",
  "PUT /{storageZoneName}/{path}/{fileName}": "uploadFile",
  "DELETE /{storageZoneName}/{path}/{fileName}": "deleteFile",
};

export const ORIGIN_ERRORS_OPERATION_NAMES: Readonly<Record<string, string>> = {
  "GET /{pullZoneId}/{dateTime}": "listOriginErrorLogs",
};

/**
 * Shield's ids are the docs' titles, which convert names well; its one
 * clash is the custom WAF rule's PUT and PATCH, both `Update Custom WAF
 * Rule`. They are told apart as Magic Containers tells its own.
 */
export const SHIELD_OPERATION_NAMES: Readonly<Record<string, string>> = {
  "PUT /shield/waf/custom-rule/{id}": "updateCustomWAFRule",
  "PATCH /shield/waf/custom-rule/{id}": "patchCustomWAFRule",
};

/**
 * Magic Containers' ids name every operation but the exec, which has none:
 * this pins the name its path would otherwise be turned into.
 */
export const CONTAINERS_OPERATION_NAMES: Readonly<Record<string, string>> = {
  "POST /apps/{appId}/exec": "execApp",
};
