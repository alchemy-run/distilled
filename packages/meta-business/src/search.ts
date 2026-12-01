/**
 * Root search edges -- hand-written.
 *
 * Two Graph API reads hang off the root rather than a node, so the node
 * specs behind `./services` have neither:
 *
 * - `GET /search?type=…`, Targeting Search: the countries, regions, cities,
 *   zip codes, locales, interests, behaviors, schools and employers an ad
 *   set's targeting spec can name
 *   (https://developers.facebook.com/documentation/ads-commerce/marketing-api/audiences/reference/targeting-search).
 *   `listAdAccountTargetingsearch` covers interests on an ad account; the
 *   geographic and locale lookups exist only here.
 * - `GET /ads_archive`, the Ad Library API: ads from Meta's Ad Library
 *   (https://developers.facebook.com/docs/graph-api/reference/ads_archive/,
 *   its `ArchivedAd` fields at
 *   https://developers.facebook.com/docs/graph-api/reference/archived-ad/).
 *
 * Both are operations like the generated ones: the same protocol,
 * credentials, errors, retry policy and Graph cursor pagination (`.pages()`
 * and `.items()`). List params go out JSON-encoded
 * (`location_types=["country"]`, `ad_reached_countries=["US"]`), as the
 * docs' examples send them.
 *
 * @example
 * ```ts
 * import * as Search from "@distilled.cloud/meta-business/Search";
 *
 * const countries = yield* Search.searchTargeting({
 *   type: "adgeolocation",
 *   location_types: ["country"],
 *   q: "un",
 * });
 * const ads = yield* Search.listAdsArchive
 *   .items({ ad_reached_countries: ["FR"], search_terms: "vélo", limit: 50 })
 *   .pipe(Stream.take(100), Stream.runCollect);
 * ```
 */
import * as API from "@distilled.cloud/core/api";
import * as S from "@distilled.cloud/core/schema-lite";
import { MetaBusinessServiceErrors } from "./errors.ts";
import { paginateGraph } from "./pagination.ts";
import {
  MetaBusinessProtocol,
  type MetaBusinessOpContext,
  type MetaBusinessOpError,
} from "./protocol.ts";
import * as Retry from "./retry.ts";
import * as T from "./traits.ts";

/** Graph API cursors, as every list answers them. */
export interface GraphPaging {
  readonly cursors?: { readonly before?: string; readonly after?: string };
  readonly next?: string;
  readonly previous?: string;
}

const Paging = /*@__PURE__*/ S.Struct({
  cursors: S.optional(S.Struct({ before: S.optional(S.String), after: S.optional(S.String) })),
  next: S.optional(S.String),
  previous: S.optional(S.String),
});

const pagination = {
  mode: "cursor",
  inputToken: "after",
  outputToken: "paging.cursors.after",
  items: "data",
  pageSize: "limit",
} as const;

// ---------------------------------------------------------------------------
// GET /search
// ---------------------------------------------------------------------------

/** The documented values of `type` (Targeting Search); any other string goes through. */
export type TargetingSearchType =
  | "adgeolocation"
  | "adgeolocationmeta"
  | "adradiussuggestion"
  | "adlocale"
  | "adinterest"
  | "adinterestsuggestion"
  | "adinterestvalid"
  | "adTargetingCategory"
  | "adeducationschool"
  | "adeducationmajor"
  | "adworkemployer"
  | "adworkposition"
  | "targetingoptionstatus";

/** `location_types` of `type=adgeolocation`. */
export type TargetingLocationType =
  | "country"
  | "country_group"
  | "region"
  | "city"
  | "zip"
  | "geo_market"
  | "electoral_district";

export interface SearchTargetingRequest {
  /** What to search: `adgeolocation`, `adlocale`, `adinterest`, `adworkemployer`, ... */
  readonly type: TargetingSearchType | (string & {});
  /** The text to search for, in UTF-8. */
  readonly q?: string | undefined;
  /** `type=adgeolocation`: the kinds of places to return. */
  readonly location_types?: ReadonlyArray<TargetingLocationType | (string & {})> | undefined;
  /** `type=adgeolocation`: the country to search in, e.g. `US`. */
  readonly country_code?: string | undefined;
  /** `type=adgeolocation`: the region to search in. */
  readonly region_id?: number | undefined;
  /** `type=adTargetingCategory`: `interests`, `behaviors`, `demographics`, `life_events`, ... */
  readonly class?: string | undefined;
  /** `type=adinterestsuggestion` and `adinterestvalid`: interest names. */
  readonly interest_list?: ReadonlyArray<string> | undefined;
  /** `type=adinterestvalid`: interest IDs. */
  readonly interest_fbid_list?: ReadonlyArray<string> | undefined;
  /** `type=targetingoptionstatus`: the targeting option IDs to check. */
  readonly targeting_option_list?: ReadonlyArray<string> | undefined;
  /** `type=adgeolocationmeta`: location keys to describe. */
  readonly countries?: ReadonlyArray<string> | undefined;
  readonly regions?: ReadonlyArray<string> | undefined;
  readonly cities?: ReadonlyArray<string> | undefined;
  readonly zips?: ReadonlyArray<string> | undefined;
  /** `type=adradiussuggestion`: the place to suggest a radius around. */
  readonly latitude?: number | undefined;
  readonly longitude?: number | undefined;
  /** `type=adlocale` and others: the language of the returned names, e.g. `fr_FR`. */
  readonly locale?: string | undefined;
  readonly limit?: number | undefined;
  readonly after?: string | undefined;
  readonly before?: string | undefined;
}

/**
 * One result. Which fields come back depends on `type`; the documented ones
 * are typed, and any other is kept as it came.
 */
export interface TargetingSearchResult {
  /** The value to put in a targeting spec: a country code, a region or city key, ... */
  readonly key?: string;
  /** The ID of an interest, behavior, school, employer or targeting option. */
  readonly id?: string;
  readonly name?: string;
  /** `country`, `region`, `city`, `zip`, ... */
  readonly type?: string;
  readonly country_code?: string;
  readonly country_name?: string;
  readonly region?: string;
  readonly region_id?: number;
  readonly primary_city?: string;
  readonly primary_city_id?: number;
  readonly supports_region?: boolean;
  readonly supports_city?: boolean;
  readonly audience_size_lower_bound?: number;
  readonly audience_size_upper_bound?: number;
  readonly path?: ReadonlyArray<string>;
  readonly description?: string;
  readonly topic?: string;
  /** `type=adinterestvalid`: whether the interest can be targeted. */
  readonly valid?: boolean;
  /** `type=targetingoptionstatus`: `NORMAL`, `NON-DELIVERABLE`, `DEPRECATING`, ... */
  readonly current_status?: string;
  readonly [field: string]: unknown;
}

export interface SearchTargetingResponse {
  readonly data?: ReadonlyArray<TargetingSearchResult>;
  readonly paging?: GraphPaging;
}

const TargetingSearchResultSchema = /*@__PURE__*/ S.StructWithRest(
  S.Struct({
    key: S.optional(S.String),
    id: S.optional(S.String),
    name: S.optional(S.String),
    type: S.optional(S.String),
    country_code: S.optional(S.String),
    country_name: S.optional(S.String),
    region: S.optional(S.String),
    region_id: S.optional(S.Number),
    primary_city: S.optional(S.String),
    primary_city_id: S.optional(S.Number),
    supports_region: S.optional(S.Boolean),
    supports_city: S.optional(S.Boolean),
    audience_size_lower_bound: S.optional(S.Number),
    audience_size_upper_bound: S.optional(S.Number),
    path: S.optional(S.Array(S.String)),
    description: S.optional(S.String),
    topic: S.optional(S.String),
    valid: S.optional(S.Boolean),
    current_status: S.optional(S.String),
  }),
  [S.Record(S.String, S.Unknown)],
);

const SearchTargetingRequestSchema = /*@__PURE__*/ S.Struct({
  type: S.String.pipe(T.Query()),
  q: S.optional(S.String.pipe(T.Query())),
  location_types: S.optional(S.Array(S.String).pipe(T.Query())),
  country_code: S.optional(S.String.pipe(T.Query())),
  region_id: S.optional(S.Number.pipe(T.Query())),
  class: S.optional(S.String.pipe(T.Query())),
  interest_list: S.optional(S.Array(S.String).pipe(T.Query())),
  interest_fbid_list: S.optional(S.Array(S.String).pipe(T.Query())),
  targeting_option_list: S.optional(S.Array(S.String).pipe(T.Query())),
  countries: S.optional(S.Array(S.String).pipe(T.Query())),
  regions: S.optional(S.Array(S.String).pipe(T.Query())),
  cities: S.optional(S.Array(S.String).pipe(T.Query())),
  zips: S.optional(S.Array(S.String).pipe(T.Query())),
  latitude: S.optional(S.Number.pipe(T.Query())),
  longitude: S.optional(S.Number.pipe(T.Query())),
  locale: S.optional(S.String.pipe(T.Query())),
  limit: S.optional(S.Number.pipe(T.Query())),
  after: S.optional(S.String.pipe(T.Query())),
  before: S.optional(S.String.pipe(T.Query())),
}).pipe(T.Http({ method: "GET", uri: "/search", code: 200 }));

const SearchTargetingResponseSchema = /*@__PURE__*/ S.Struct({
  data: S.optional(S.Array(TargetingSearchResultSchema)),
  paging: S.optional(Paging),
});

export type SearchTargetingError = MetaBusinessOpError;

/** `GET /search`: Targeting Search. Paginated. */
export const searchTargeting: API.PaginatedOperationMethod<
  SearchTargetingRequest,
  SearchTargetingResponse,
  SearchTargetingError,
  MetaBusinessOpContext,
  TargetingSearchResult
> = /*@__PURE__*/ API.makePaginated(
  () => ({
    input: SearchTargetingRequestSchema as any as S.Schema<SearchTargetingRequest>,
    output: SearchTargetingResponseSchema as any as S.Schema<SearchTargetingResponse>,
    errors: [],
    serviceErrors: MetaBusinessServiceErrors,
    protocol: MetaBusinessProtocol,
    retry: Retry.Retry,
    span: "SearchTargeting",
    pagination,
  }),
  paginateGraph,
) as any;

// ---------------------------------------------------------------------------
// GET /ads_archive
// ---------------------------------------------------------------------------

export interface ListAdsArchiveRequest {
  /** ISO country codes the ads reached, or `ALL`. */
  readonly ad_reached_countries: ReadonlyArray<string>;
  /** Defaults to `ACTIVE`. */
  readonly ad_active_status?: "ACTIVE" | "ALL" | "INACTIVE" | (string & {}) | undefined;
  /** Ads delivered on or before this date, `YYYY-mm-dd`. */
  readonly ad_delivery_date_max?: string | undefined;
  /** Ads delivered on or after this date, `YYYY-mm-dd`. */
  readonly ad_delivery_date_min?: string | undefined;
  /** Defaults to `ALL`. */
  readonly ad_type?:
    | "ALL"
    | "EMPLOYMENT_ADS"
    | "FINANCIAL_PRODUCTS_AND_SERVICES_ADS"
    | "HOUSING_ADS"
    | "POLITICAL_AND_ISSUE_ADS"
    | (string & {})
    | undefined;
  /** Complete "paid for by" bylines (`POLITICAL_AND_ISSUE_ADS` only). */
  readonly bylines?: ReadonlyArray<string> | undefined;
  /** Regions the ads were seen in (`POLITICAL_AND_ISSUE_ADS` only). */
  readonly delivery_by_region?: ReadonlyArray<string> | undefined;
  readonly estimated_audience_size_max?: number | undefined;
  readonly estimated_audience_size_min?: number | undefined;
  /** ISO 639-1 language codes. */
  readonly languages?: ReadonlyArray<string> | undefined;
  readonly media_type?: "ALL" | "IMAGE" | "MEME" | "VIDEO" | "NONE" | (string & {}) | undefined;
  /** `FACEBOOK`, `INSTAGRAM`, `MESSENGER`, ... */
  readonly publisher_platforms?: ReadonlyArray<string> | undefined;
  /** Up to ten Facebook Page IDs. */
  readonly search_page_ids?: ReadonlyArray<string> | undefined;
  /** Up to 100 characters; a space is a logical AND. */
  readonly search_terms?: string | undefined;
  /** Defaults to `KEYWORD_UNORDERED`. */
  readonly search_type?: "KEYWORD_UNORDERED" | "KEYWORD_EXACT_PHRASE" | (string & {}) | undefined;
  readonly unmask_removed_content?: boolean | undefined;
  /** The `ArchivedAd` fields to return; without it, the API returns its defaults. */
  readonly fields?: ReadonlyArray<keyof ArchivedAd | (string & {})> | undefined;
  readonly limit?: number | undefined;
  readonly after?: string | undefined;
  readonly before?: string | undefined;
}

/** A range the Ad Library reports instead of a figure (`InsightsRangeValue`). */
export interface InsightsRangeValue {
  readonly lower_bound?: string;
  readonly upper_bound?: string;
}

/** An ad from the Ad Library. Only the fields asked for come back. */
export interface ArchivedAd {
  /** The ad's Library ID. */
  readonly id?: string;
  readonly ad_creation_time?: string;
  readonly ad_creative_bodies?: ReadonlyArray<string>;
  readonly ad_creative_link_captions?: ReadonlyArray<string>;
  readonly ad_creative_link_descriptions?: ReadonlyArray<string>;
  readonly ad_creative_link_titles?: ReadonlyArray<string>;
  readonly ad_delivery_start_time?: string;
  readonly ad_delivery_stop_time?: string;
  readonly ad_snapshot_url?: string;
  readonly age_country_gender_reach_breakdown?: ReadonlyArray<unknown>;
  readonly beneficiary_payers?: ReadonlyArray<unknown>;
  readonly br_total_reach?: number;
  readonly bylines?: string;
  readonly currency?: string;
  readonly delivery_by_region?: ReadonlyArray<unknown>;
  readonly demographic_distribution?: ReadonlyArray<unknown>;
  readonly estimated_audience_size?: InsightsRangeValue;
  readonly eu_total_reach?: number;
  readonly impressions?: InsightsRangeValue;
  readonly languages?: ReadonlyArray<string>;
  readonly page_id?: string;
  readonly page_name?: string;
  readonly publisher_platforms?: ReadonlyArray<string>;
  readonly spend?: InsightsRangeValue;
  readonly target_ages?: ReadonlyArray<string>;
  readonly target_gender?: string;
  readonly target_locations?: ReadonlyArray<unknown>;
  readonly total_reach_by_location?: ReadonlyArray<unknown>;
}

export interface ListAdsArchiveResponse {
  readonly data?: ReadonlyArray<ArchivedAd>;
  readonly paging?: GraphPaging;
}

const Range = /*@__PURE__*/ S.Struct({
  lower_bound: S.optional(S.String),
  upper_bound: S.optional(S.String),
});

const ArchivedAdSchema = /*@__PURE__*/ S.Struct({
  id: S.optional(S.String),
  ad_creation_time: S.optional(S.String),
  ad_creative_bodies: S.optional(S.Array(S.String)),
  ad_creative_link_captions: S.optional(S.Array(S.String)),
  ad_creative_link_descriptions: S.optional(S.Array(S.String)),
  ad_creative_link_titles: S.optional(S.Array(S.String)),
  ad_delivery_start_time: S.optional(S.String),
  ad_delivery_stop_time: S.optional(S.String),
  ad_snapshot_url: S.optional(S.String),
  age_country_gender_reach_breakdown: S.optional(S.Array(S.Unknown)),
  beneficiary_payers: S.optional(S.Array(S.Unknown)),
  br_total_reach: S.optional(S.Number),
  bylines: S.optional(S.String),
  currency: S.optional(S.String),
  delivery_by_region: S.optional(S.Array(S.Unknown)),
  demographic_distribution: S.optional(S.Array(S.Unknown)),
  estimated_audience_size: S.optional(Range),
  eu_total_reach: S.optional(S.Number),
  impressions: S.optional(Range),
  languages: S.optional(S.Array(S.String)),
  page_id: S.optional(S.String),
  page_name: S.optional(S.String),
  publisher_platforms: S.optional(S.Array(S.String)),
  spend: S.optional(Range),
  target_ages: S.optional(S.Array(S.String)),
  target_gender: S.optional(S.String),
  target_locations: S.optional(S.Array(S.Unknown)),
  total_reach_by_location: S.optional(S.Array(S.Unknown)),
});

const ListAdsArchiveRequestSchema = /*@__PURE__*/ S.Struct({
  ad_reached_countries: S.Array(S.String).pipe(T.Query()),
  ad_active_status: S.optional(S.String.pipe(T.Query())),
  ad_delivery_date_max: S.optional(S.String.pipe(T.Query())),
  ad_delivery_date_min: S.optional(S.String.pipe(T.Query())),
  ad_type: S.optional(S.String.pipe(T.Query())),
  bylines: S.optional(S.Array(S.String).pipe(T.Query())),
  delivery_by_region: S.optional(S.Array(S.String).pipe(T.Query())),
  estimated_audience_size_max: S.optional(S.Number.pipe(T.Query())),
  estimated_audience_size_min: S.optional(S.Number.pipe(T.Query())),
  languages: S.optional(S.Array(S.String).pipe(T.Query())),
  media_type: S.optional(S.String.pipe(T.Query())),
  publisher_platforms: S.optional(S.Array(S.String).pipe(T.Query())),
  search_page_ids: S.optional(S.Array(S.String).pipe(T.Query())),
  search_terms: S.optional(S.String.pipe(T.Query())),
  search_type: S.optional(S.String.pipe(T.Query())),
  unmask_removed_content: S.optional(S.Boolean.pipe(T.Query())),
  fields: S.optional(S.Array(S.String).pipe(T.Query(), T.CommaDelimited({}))),
  limit: S.optional(S.Number.pipe(T.Query())),
  after: S.optional(S.String.pipe(T.Query())),
  before: S.optional(S.String.pipe(T.Query())),
}).pipe(T.Http({ method: "GET", uri: "/ads_archive", code: 200 }));

const ListAdsArchiveResponseSchema = /*@__PURE__*/ S.Struct({
  data: S.optional(S.Array(ArchivedAdSchema)),
  paging: S.optional(Paging),
});

export type ListAdsArchiveError = MetaBusinessOpError;

/** `GET /ads_archive`: the Ad Library API. Paginated. */
export const listAdsArchive: API.PaginatedOperationMethod<
  ListAdsArchiveRequest,
  ListAdsArchiveResponse,
  ListAdsArchiveError,
  MetaBusinessOpContext,
  ArchivedAd
> = /*@__PURE__*/ API.makePaginated(
  () => ({
    input: ListAdsArchiveRequestSchema as any as S.Schema<ListAdsArchiveRequest>,
    output: ListAdsArchiveResponseSchema as any as S.Schema<ListAdsArchiveResponse>,
    errors: [],
    serviceErrors: MetaBusinessServiceErrors,
    protocol: MetaBusinessProtocol,
    retry: Retry.Retry,
    span: "ListAdsArchive",
    pagination,
  }),
  paginateGraph,
) as any;
