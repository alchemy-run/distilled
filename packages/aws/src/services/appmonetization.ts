import * as API from "@distilled.cloud/core/api";
import * as S from "@distilled.cloud/core/schema-lite";
import * as __L from "@distilled.cloud/core/schema-lite";
import * as TxXray from "@distilled.cloud/core/telemetry-xray";
import type * as HttpClient from "effect/http/HttpClient";
import type * as redacted from "effect/Redacted";
import * as C from "../category.ts";
import type { Credentials } from "../credentials.ts";
import type { CommonErrors } from "../errors.ts";
import { AwsServiceErrors } from "../errors.ts";
import { AwsProtocol } from "../protocol.ts";
import type { RegionInput } from "../region.ts";
import { Retry } from "../retry.ts";
import { SensitiveString, SensitiveBlob } from "../sensitive.ts";
import * as T from "../traits.ts";
// Schema table, filled on first reach (see __S at the end).
const __s: any[] = [];
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "AppMonetization",
  serviceShapeName: "AWSMonetizationAIFrontEnd",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "appmonetization" });
const ver = /*@__PURE__*/ T.ServiceVersion("2022-07-26");
const proto = /*@__PURE__*/ T.AwsProtocolsRestJson1();
const rules = /*@__PURE__*/ T.EndpointResolver(
  (p, _) => {
    const { UseFIPS = false, Endpoint, Region } = p;
    const e = (u: unknown, p = {}, h = {}): T.EndpointResolverResult => ({
      type: "endpoint" as const,
      endpoint: { url: u as string, properties: p, headers: h },
    });
    const err = (m: unknown): T.EndpointResolverResult => ({
      type: "error" as const,
      message: m as string,
    });
    if (Endpoint != null) {
      if (UseFIPS === true) {
        return err("Invalid Configuration: FIPS and custom endpoint are not supported");
      }
      return e(Endpoint);
    }
    if (Region != null) {
      {
        const PartitionResult = _.partition(Region);
        if (PartitionResult != null && PartitionResult !== false) {
          if (UseFIPS === true) {
            return e(
              `https://appmonetization-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://appmonetization.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://appmonetization.{R}.api.aws","properties":{},"headers":{}}',
  [
    "cn-north-1",
    "cn-northwest-1",
    "aws-cn-global",
    "us-iso-east-1",
    "us-iso-west-1",
    "aws-iso-global",
    "us-isob-east-1",
    "aws-iso-b-global",
    "aws-iso-f-global",
    "us-isof-east-1",
    "us-isof-south-1",
    "eusc-de-east-1",
  ],
);

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "AppMonetization",
  service: "AppMonetization",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()(
    "ConflictException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceId: /*@__PURE__*/ S.optional(S.String),
      resourceType: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class IdempotencyConflictException
  extends /*@__PURE__*/ S.TaggedError<IdempotencyConflictException>()(
    "IdempotencyConflictException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      retryAfterSeconds: /*@__PURE__*/ S.optional(S.Number).pipe(
        /*@__PURE__*/ T.HttpHeader("Retry-After"),
      ),
    },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(500), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class InvalidConfigurationException
  extends /*@__PURE__*/ S.TaggedError<InvalidConfigurationException>()(
    "InvalidConfigurationException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(422),
  ).pipe(C.withBadRequestError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceId: /*@__PURE__*/ S.optional(S.String),
      resourceType: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withBadRequestError) {}
export class RevisionConflictException
  extends /*@__PURE__*/ S.TaggedError<RevisionConflictException>()(
    "RevisionConflictException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      currentRevision: S.Number,
    },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceId: /*@__PURE__*/ S.optional(S.String),
      resourceType: /*@__PURE__*/ S.optional(S.String),
      serviceCode: /*@__PURE__*/ S.optional(S.String),
      quotaCode: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
export class ServiceUnavailableException
  extends /*@__PURE__*/ S.TaggedError<ServiceUnavailableException>()(
    "ServiceUnavailableException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      retryAfterSeconds: /*@__PURE__*/ S.optional(S.Number).pipe(
        /*@__PURE__*/ T.HttpHeader("Retry-After"),
      ),
    },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(503), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      serviceCode: /*@__PURE__*/ S.optional(S.String),
      quotaCode: /*@__PURE__*/ S.optional(S.String),
      retryAfterSeconds: /*@__PURE__*/ S.optional(S.Number).pipe(
        /*@__PURE__*/ T.HttpHeader("Retry-After"),
      ),
    },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.HttpError(429),
      /*@__PURE__*/ T.Retryable({ throttling: true }),
    ),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => S.String).annotate({
          identifier: "ValidationExceptionReason",
        }),
      ),
      fieldList: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(1, __c0, 1)).annotate({
          identifier: "ValidationExceptionFieldList",
        }),
      ),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type AppId = string;
export type MetricId = string;
export interface ArchiveMetricRequest {
  appId: string;
  metricId: string;
}
export interface ArchiveMetricResponse {
  appId: string;
  metricId: string;
}
export type PlanId = string;
export interface ArchivePlanRequest {
  appId: string;
  planId: string;
}
export interface ArchivePlanResponse {
  appId: string;
  planId: string;
}
export type UserId = string;
export type RequestScope = "sandbox" | "live" | (string & {});
export interface CancelSubscriptionRequest {
  appId: string;
  userId: string;
  effectiveAt: Date;
  scope: RequestScope;
}
export type BillingCycle = "MONTHLY" | "ANNUAL" | "ONE_TIME" | (string & {});
export interface Subscription {
  appId: string;
  userId: string;
  planId?: string | undefined;
  effectiveAt: Date;
  billingAnchorDate: Date;
  billingCycle?: BillingCycle | undefined;
}
export interface CancelSubscriptionResponse {
  subscription: Subscription;
  cancellationEffectiveAt: Date;
}
export type AppName = string;
export type AppDescription = string;
export type ClientToken = string;
export type TagKey = string;
export type TagValue = string;
export type TagMap = { [key: string]: string | undefined };
export type CostTrackingRoleArn = string;
export interface CostTrackingConfiguration {
  roleArn: string;
}
export interface CreateAppRequest {
  name: string;
  description?: string | undefined;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  costTracking?: CostTrackingConfiguration | undefined;
}
export type AppStatus = "ACTIVE" | "DELETED" | (string & {});
export type ResourceArn = string;
export interface App {
  appId: string;
  name: string;
  description?: string | undefined;
  status: AppStatus;
  createdAt?: Date | undefined;
  arn?: string | undefined;
}
export interface CreateAppResponse {
  app: App;
}
export type LegalName = string | redacted.Redacted<string>;
export type AddressLine = string | redacted.Redacted<string>;
export type AddressCity = string | redacted.Redacted<string>;
export type AddressState = string | redacted.Redacted<string>;
export type PostalCode = string | redacted.Redacted<string>;
export type CountryCode = string;
export interface DeveloperAddress {
  street1: string | redacted.Redacted<string>;
  street2?: string | redacted.Redacted<string> | undefined;
  city: string | redacted.Redacted<string>;
  state: string | redacted.Redacted<string>;
  postalCode: string | redacted.Redacted<string>;
  country: string;
}
export type TaxRegistrationNumber = string | redacted.Redacted<string>;
export type BusinessType = "INDIVIDUAL" | "REGISTERED_BUSINESS" | (string & {});
export type Email = string | redacted.Redacted<string>;
export type SellerDisplayName = string | redacted.Redacted<string>;
export type SupportPhone = string | redacted.Redacted<string>;
export type InvoiceLogo = Uint8Array | redacted.Redacted<Uint8Array>;
export type TaxCollectionType = string;
export type TaxRegistrationType =
  | "SALES_USE"
  | "RETAIL_DELIVERY_FEE"
  | "VAT"
  | "VAT_OSS"
  | "VAT_IOSS"
  | "GST"
  | "FEDERAL_EIN"
  | "CPF"
  | "CNPJ"
  | "SST"
  | "TIN"
  | "NIP"
  | "NPWP"
  | "NCID"
  | (string & {});
export type TaxRegistrationId = string | redacted.Redacted<string>;
export type TaxLocalityCode = string;
export interface TaxRegistration {
  countryCode: string;
  state?: string | redacted.Redacted<string> | undefined;
  collectionType: string;
  registrationType?: TaxRegistrationType | undefined;
  registrationId?: string | redacted.Redacted<string> | undefined;
  locality?: string | undefined;
}
export type TaxRegistrationList = TaxRegistration[];
export type Url = string;
export interface CreateAppPaymentRegistrationRequest {
  appId: string;
  legalName?: string | redacted.Redacted<string> | undefined;
  developerAddress?: DeveloperAddress | undefined;
  taxRegistrationNumber?: string | redacted.Redacted<string> | undefined;
  businessType?: BusinessType | undefined;
  email?: string | redacted.Redacted<string> | undefined;
  supportEmail?: string | redacted.Redacted<string> | undefined;
  displayName?: string | redacted.Redacted<string> | undefined;
  supportPhone?: string | redacted.Redacted<string> | undefined;
  invoiceLogo?: Uint8Array | redacted.Redacted<Uint8Array> | undefined;
  taxRegistrations?: TaxRegistration[] | undefined;
  returnUrl: string;
  refreshUrl: string;
  clientToken?: string | undefined;
  scope: RequestScope;
}
export interface CreateAppPaymentRegistrationResponse {
  registrationUrl: string;
  expiresAt: Date;
}
export type SessionDurationSeconds = number;
export interface CreateBillingPortalSessionRequest {
  appId: string;
  userId: string;
  returnUrl: string;
  refreshUrl: string;
  sessionDurationSeconds?: number | undefined;
  clientToken?: string | undefined;
  scope: RequestScope;
}
export type EndUserPricingUrl = string | redacted.Redacted<string>;
export type SessionToken = string | redacted.Redacted<string>;
export interface CreateBillingPortalSessionResponse {
  billingPortalUrl: string | redacted.Redacted<string>;
  sessionToken?: string | redacted.Redacted<string> | undefined;
  expiresAt: Date;
  manageToken?: string | redacted.Redacted<string> | undefined;
}
export type MetricDisplayName = string;
export type MetricDescription = string;
export type SourceEventType = string;
export type UnitName = string;
export type IdentifierField = string;
export type FilterOperator = "EQUALS" | "NOT_EQUALS" | "IN" | "NOT_IN" | (string & {});
export type FilterValue = string;
export type FilterValueList = string[];
export interface MetricFilter {
  field: string;
  operator: FilterOperator;
  values: string[];
}
export type MetricFilterList = MetricFilter[];
export type AggregationFunction = "SUM" | "COUNT" | "MAX" | (string & {});
export type GroupByFieldList = string[];
export type PeriodType = "MONTHLY" | (string & {});
export interface MetricDefinition {
  filters: MetricFilter[];
  function: AggregationFunction;
  functionField?: string | undefined;
  groupBy: string[];
  period: PeriodType;
}
export interface CreateMetricRequest {
  appId: string;
  name: string;
  description: string;
  eventType: string;
  unitName: string;
  definition: MetricDefinition;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type PlanStage = "DRAFT" | "PUBLISHED" | (string & {});
export interface Metric {
  appId: string;
  metricId: string;
  name: string;
  description: string;
  eventType: string;
  unitName: string;
  definition: MetricDefinition;
  arn?: string | undefined;
  stage?: PlanStage | undefined;
}
export interface CreateMetricResponse {
  metric: Metric;
}
export type OneTimePriceId = string;
export interface CheckoutItem {
  oneTimePriceId: string;
  quantity?: number | undefined;
}
export type CheckoutItemList = CheckoutItem[];
export interface CreateOneTimeCheckoutSessionRequest {
  appId: string;
  userId: string;
  items: CheckoutItem[];
  returnUrl: string;
  clientToken?: string | undefined;
  scope: RequestScope;
}
export type CheckoutSessionId = string;
export interface CreateOneTimeCheckoutSessionResponse {
  checkoutUrl: string;
  expiresAt: Date;
  checkoutSessionId: string;
}
export type DisplayName = string;
export type CurrencyCode = string;
export type PriceAmount = string;
export interface Price {
  currencyCode: string;
  amount: string;
}
export type QuotaAmount = number;
export interface OneTimePriceDefinition {
  name: string;
  price: Price;
  metricId: string;
  capacity: number;
}
export interface CreateOneTimePriceRequest {
  appId: string;
  definition: OneTimePriceDefinition;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface OneTimePrice {
  arn?: string | undefined;
  appId: string;
  oneTimePriceId: string;
  definition: OneTimePriceDefinition;
  stage?: PlanStage | undefined;
}
export interface CreateOneTimePriceResponse {
  oneTimePrice: OneTimePrice;
}
export type Description = string;
export type OveragePolicy =
  | "NO_OVERAGE_THROTTLE"
  | "APPLY_FIXED_OVERAGE"
  | "APPLY_TIERED_OVERAGE"
  | (string & {});
export type TierSemantics = "GRADUATED" | "VOLUME" | (string & {});
export type TierUnit = number;
export interface TierBand {
  firstUnit: number;
  lastUnit?: number | undefined;
  unitPrice: Price;
}
export type TierBandList = TierBand[];
export interface TieredOverage {
  semantics: TierSemantics;
  tiers: TierBand[];
}
export interface AppQuota {
  includedQuantity: number;
  overagePolicy?: OveragePolicy | undefined;
  overagePrice?: Price | undefined;
  tieredOverage?: TieredOverage | undefined;
  maxQuantity?: number | undefined;
}
export interface TieredPrice {
  semantics: TierSemantics;
  tiers: TierBand[];
}
export interface AppTieredQuota {
  includedQuantity: number;
  tieredPrice: TieredPrice;
  maxQuantity?: number | undefined;
}
export type AppQuotaConfig =
  | { flat: AppQuota; tiered?: undefined }
  | { flat?: undefined; tiered: AppTieredQuota };
export type AppQuotaMap = { [key: string]: AppQuotaConfig | undefined };
export type ProductTaxCode = string;
export interface PaymentFailurePolicy {
  retryAttempts?: number | undefined;
  retryWindowDays?: number | undefined;
  downgradeToPlanId?: string | undefined;
}
export interface PlanDefinition {
  name: string;
  description?: string | undefined;
  billingCycle: BillingCycle;
  subscriptionPrice: Price;
  includedQuotas?: { [key: string]: AppQuotaConfig | undefined } | undefined;
  taxCode?: string | undefined;
  paymentFailurePolicy?: PaymentFailurePolicy | undefined;
}
export interface CreatePlanRequest {
  appId: string;
  definition: PlanDefinition;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface Plan {
  appId: string;
  planId: string;
  definition: PlanDefinition;
  stage?: PlanStage | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  arn?: string | undefined;
}
export interface CreatePlanResponse {
  plan: Plan;
}
export interface CreateSubscriptionCheckoutSessionRequest {
  appId: string;
  userId: string;
  planId?: string | undefined;
  returnUrl: string;
  refreshUrl: string;
  sessionDurationSeconds?: number | undefined;
  clientToken?: string | undefined;
  scope: RequestScope;
}
export interface CheckoutRedirect {
  checkoutUrl: string;
  expiresAt: Date;
}
export interface SubscriptionChange {
  effectiveAt: Date;
}
export interface PlanSelectionRedirect {
  pricingUrl: string | redacted.Redacted<string>;
  sessionToken?: string | redacted.Redacted<string> | undefined;
  expiresAt?: Date | undefined;
}
export type CheckoutOutcome =
  | {
      paymentRequired: CheckoutRedirect;
      paymentNotRequired?: undefined;
      planSelectionRequired?: undefined;
    }
  | {
      paymentRequired?: undefined;
      paymentNotRequired: SubscriptionChange;
      planSelectionRequired?: undefined;
    }
  | {
      paymentRequired?: undefined;
      paymentNotRequired?: undefined;
      planSelectionRequired: PlanSelectionRedirect;
    };
export interface CreateSubscriptionCheckoutSessionResponse {
  outcome: CheckoutOutcome;
}
export interface DeleteAppRequest {
  appId: string;
  identifier?: string | undefined;
  scope?: RequestScope | undefined;
}
export interface DeleteAppResponse {
  appId: string;
  status: AppStatus;
  arn?: string | undefined;
}
export interface DeleteOneTimePriceRequest {
  appId: string;
  oneTimePriceId: string;
  clientToken?: string | undefined;
}
export interface DeleteOneTimePriceResponse {}
export type ThirdPartyCostId = string;
export interface DeleteThirdPartyCostRequest {
  appId: string;
  costId: string;
}
export interface DeleteThirdPartyCostResponse {}
export interface GetAppRequest {
  appId: string;
  identifier?: string | undefined;
  scope?: RequestScope | undefined;
}
export interface GetAppResponse {
  app: App;
}
export type CostType = "ESTIMATE" | "ACTUAL" | (string & {});
export type InfraCostSummaryDimension = "SERVICE" | "USER" | "TIME" | (string & {});
export type FilterValues = string[];
export type InfraCostSummaryFilterBy = {
  [key in InfraCostSummaryDimension]?: string[] | undefined;
};
export interface GetAppInfraCostSummaryRequest {
  appId: string;
  startedAt: Date;
  endedAt: Date;
  costType: CostType;
  groupBy?: InfraCostSummaryDimension | undefined;
  filterBy?: { [key: string]: string[] | undefined } | undefined;
  scope: RequestScope;
}
export type Currency = "USD" | (string & {});
export type CostValue = string;
export type GroupKey = string;
export interface CostGroup {
  key: string;
  cost: string;
}
export type CostGroupList = CostGroup[];
export interface GetAppInfraCostSummaryResponse {
  appId: string;
  costType: CostType;
  currency: Currency;
  groupBy: InfraCostSummaryDimension;
  total: string;
  groups: CostGroup[];
  startedAt: Date;
  endedAt: Date;
  updatedAt: Date;
}
export interface GetAppPaymentRegistrationRequest {
  appId: string;
  scope: RequestScope;
}
export type AppPaymentRegistrationStatus = "ACTIVE" | "PENDING" | "FAILED" | (string & {});
export type PaymentRegistrationId = string;
export type PaymentRegistrationStatus = "ACTIVE" | "PENDING" | "FAILED" | (string & {});
export type AdditionalAppEligibility =
  | "ELIGIBLE"
  | "ONBOARDING_INCOMPLETE"
  | "IDENTITY_PENDING"
  | "REGISTRATION_FAILED"
  | (string & {});
export interface AppPaymentRegistration {
  appId: string;
  status: AppPaymentRegistrationStatus;
  paymentRegistrationId?: string | undefined;
  paymentRegistrationStatus?: PaymentRegistrationStatus | undefined;
  additionalAppEligibility?: AdditionalAppEligibility | undefined;
  legalName?: string | redacted.Redacted<string> | undefined;
  developerAddress?: DeveloperAddress | undefined;
  taxRegistrationNumber?: string | redacted.Redacted<string> | undefined;
  businessType?: BusinessType | undefined;
  email?: string | redacted.Redacted<string> | undefined;
  supportEmail?: string | redacted.Redacted<string> | undefined;
  displayName?: string | redacted.Redacted<string> | undefined;
  supportPhone?: string | redacted.Redacted<string> | undefined;
  taxRegistrations?: TaxRegistration[] | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export interface GetAppPaymentRegistrationResponse {
  appPaymentRegistration: AppPaymentRegistration;
}
export type BillingPeriod = string;
export type RevenueSummaryDimension = "PLAN" | (string & {});
export type RevenueSummaryFilterBy = { [key in RevenueSummaryDimension]?: string[] | undefined };
export interface GetAppRevenueSummaryRequest {
  appId: string;
  period?: string | undefined;
  groupBy?: RevenueSummaryDimension | undefined;
  filterBy?: { [key: string]: string[] | undefined } | undefined;
  scope: RequestScope;
}
export type Count = number;
export interface RevenueGroup {
  key: string;
  users?: number | undefined;
  subscriptionRevenue: string;
  usageRevenue: string;
  totalRevenue: string;
}
export type RevenueGroupList = RevenueGroup[];
export interface GetAppRevenueSummaryResponse {
  appId: string;
  period: string;
  currency: Currency;
  groupBy: RevenueSummaryDimension;
  totalRevenue: string;
  subscriptionRevenue: string;
  usageRevenue: string;
  groups: RevenueGroup[];
  updatedAt: Date;
}
export type SubscriptionSummaryDimension = "STATUS" | "PLAN" | (string & {});
export type SubscriptionSummaryFilterBy = {
  [key in SubscriptionSummaryDimension]?: string[] | undefined;
};
export interface GetAppSubscriptionSummaryRequest {
  appId: string;
  groupBy?: SubscriptionSummaryDimension | undefined;
  filterBy?: { [key: string]: string[] | undefined } | undefined;
  scope: RequestScope;
}
export interface SubscriptionGroup {
  key: string;
  count: number;
}
export type SubscriptionGroupList = SubscriptionGroup[];
export interface GetAppSubscriptionSummaryResponse {
  appId: string;
  groupBy: SubscriptionSummaryDimension;
  totalSubscribers: number;
  groups: SubscriptionGroup[];
  updatedAt: Date;
}
export type UsageSummaryDimension = "METRIC" | "USER" | "TIME" | (string & {});
export type UsageSummaryFilterBy = { [key in UsageSummaryDimension]?: string[] | undefined };
export interface GetAppUsageSummaryRequest {
  appId: string;
  startedAt: Date;
  endedAt: Date;
  groupBy?: UsageSummaryDimension | undefined;
  filterBy?: { [key: string]: string[] | undefined } | undefined;
  scope: RequestScope;
}
export type MetricName = string;
export interface UsageGroup {
  key: string;
  metricName?: string | undefined;
  usage: number;
}
export type UsageGroupList = UsageGroup[];
export interface GetAppUsageSummaryResponse {
  appId: string;
  groupBy: UsageSummaryDimension;
  totalEvents: number;
  groups: UsageGroup[];
  startedAt: Date;
  endedAt: Date;
  updatedAt: Date;
}
export type Quantity = string;
export type PropertyKey = string;
export type PropertyValue = string;
export type EventProperties = { [key: string]: string | undefined };
export interface GetEntitlementDecisionRequest {
  appId: string;
  userId: string;
  eventType: string;
  scope: RequestScope;
  quantity: string;
  properties?: { [key: string]: string | undefined } | undefined;
}
export type EntitlementDecision = "ALLOW" | "DENY" | (string & {});
export type EntitlementReasonCategory = "CAPABILITY" | "USAGE" | "SYSTEM" | (string & {});
export type EntitlementReasonCode =
  | "ALLOWED"
  | "WITHIN_QUOTA"
  | "NO_QUOTA_RESTRICTION"
  | "OVERAGE_ACCRUING"
  | "SERVICE_DEGRADED"
  | "PAYMENT_PAST_DUE"
  | "COVERED_BY_PURCHASED_UNITS"
  | "NO_SUBSCRIPTION"
  | "SUBSCRIPTION_INACTIVE"
  | "CAPABILITY_NOT_INCLUDED"
  | "QUOTA_EXCEEDED"
  | "SUBSCRIPTION_SUSPENDED"
  | "OUT_OF_UNITS"
  | (string & {});
export interface EntitlementReason {
  category: EntitlementReasonCategory;
  code: EntitlementReasonCode;
}
export interface EntitlementMetricStatus {
  metricId: string;
  usedQuantity: number;
  includedQuantity: number;
  remainingQuantity: number;
}
export type EntitlementMetricsList = EntitlementMetricStatus[];
export interface GetEntitlementDecisionResponse {
  decision: EntitlementDecision;
  reason: EntitlementReason;
  planId?: string | undefined;
  metrics?: EntitlementMetricStatus[] | undefined;
}
export interface GetMetricRequest {
  appId: string;
  metricId: string;
  stage?: PlanStage | undefined;
  scope: RequestScope;
}
export interface GetMetricResponse {
  metric: Metric;
}
export type GetMetricUsageMaxResults = number;
export type NextToken = string;
export interface GetMetricUsageRequest {
  appId: string;
  userId: string;
  startedAt: Date;
  endedAt: Date;
  scope: RequestScope;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface MetricUsage {
  metricId: string;
  quantity: string;
}
export type MetricUsageList = MetricUsage[];
export interface GetMetricUsageResponse {
  usage: MetricUsage[];
  nextToken?: string | undefined;
}
export interface GetOneTimePriceRequest {
  appId: string;
  oneTimePriceId: string;
  scope: RequestScope;
}
export interface GetOneTimePriceResponse {
  oneTimePrice: OneTimePrice;
}
export interface GetPlanRequest {
  appId: string;
  planId: string;
  stage?: PlanStage | undefined;
  scope: RequestScope;
}
export interface GetPlanResponse {
  plan: Plan;
}
export type PlanRecommendationAppName = string;
export type CustomerSegment = "CONSUMER" | "PROSUMER" | "ENTERPRISE" | (string & {});
export type PlanRecommendationAppType =
  | "INFRASTRUCTURE"
  | "DAILY_WORKFLOW"
  | "PERIODIC_WORKFLOW"
  | "POINT_UTILITY"
  | "CREATIVE"
  | "API_WRAPPER"
  | (string & {});
export type ValueKind = "PRODUCTIVITY" | "EXPERIENTIAL" | (string & {});
export type ActionName = string;
export type BillableUnit = string;
export type CostAmount = number;
export type PositiveQuantity = number;
export type NonNegativeQuantity = number;
export interface BillableAction {
  name?: string | undefined;
  unit?: string | undefined;
  unitCost?: number | undefined;
  typicalMonthlyUsage: number;
  minutesSaved?: number | undefined;
  moneySaved?: number | undefined;
  valuePerUse?: number | undefined;
}
export type BillableActionList = BillableAction[];
export type HourlyRate = number;
export type ValueShare = number;
export type FeatureName = string;
export type FeatureScore = number;
export type FeatureScoreMap = { [key: string]: number | undefined };
export type FeatureWeight = number;
export type FeatureWeightMap = { [key: string]: number | undefined };
export interface FeatureScores {
  appScores: { [key: string]: number | undefined };
  weights?: { [key: string]: number | undefined } | undefined;
}
export type CostSource = "ACTUALS" | "LIVE" | "ESTIMATE" | "NONE" | (string & {});
export type UnknownCostName = string | redacted.Redacted<string>;
export type UnknownCostList = (string | redacted.Redacted<string>)[];
export type MarginFraction = number;
export type MarginList = number[];
export interface CostInputs {
  source?: CostSource | undefined;
  unknown?: (string | redacted.Redacted<string>)[] | undefined;
  fixedMonthlyCost?: number | undefined;
  margins?: number[] | undefined;
}
export type ComparablesOptIn = "OPTED_IN" | "OPTED_OUT" | (string & {});
export type ComparableName = string;
export type ComparableUrl = string;
export type ComparableMechanism =
  | "PAID_SUB"
  | "PER_REQUEST"
  | "FREE_CAPPED"
  | "FREEMIUM"
  | "ONE_TIME"
  | (string & {});
export type AlternativeQuality = number;
export interface Comparable {
  name?: string | undefined;
  url: string;
  mechanism: ComparableMechanism;
  price: Price;
  cap?: number | undefined;
  includedUnits?: number | undefined;
  overageRate?: number | undefined;
  quality?: number | undefined;
  features?: { [key: string]: number | undefined } | undefined;
}
export type ComparableList = Comparable[];
export interface OutsideOption {
  name: string;
  monthlyCost: number;
  quality?: number | undefined;
  features?: { [key: string]: number | undefined } | undefined;
}
export type OutsideOptionList = OutsideOption[];
export interface AlternativeInputs {
  comparablesOptIn?: ComparablesOptIn | undefined;
  comparables?: Comparable[] | undefined;
  outsideOptions?: OutsideOption[] | undefined;
}
export type ExpectedUsers = number;
export type PayingUserCount = number;
export type UserCount = number;
export interface MeasuredConversion {
  payingUsers: number;
  users: number;
}
export type CustomerTypeName = string;
export type CustomerSegmentShare = number;
export type SegmentMultiplier = number;
export type UsageSpread = "SIMILAR" | "NORMAL" | "VARIED" | "EXTREME" | (string & {});
export interface CustomerType {
  name: string;
  share: number;
  usageMultiplier: number;
  valuePerUseMultiplier: number;
  usageSpread?: UsageSpread | undefined;
  featureWeights?: { [key: string]: number | undefined } | undefined;
}
export type CustomerTypeList = CustomerType[];
export type CheckoutDropOffShare = number;
export interface CheckoutDropOff {
  freePlan?: number | undefined;
  flat?: number | undefined;
  perUse?: number | undefined;
  tiered?: number | undefined;
}
export interface MarketInputs {
  expectedUsers?: number | undefined;
  measuredConversion?: MeasuredConversion | undefined;
  customerTypes?: CustomerType[] | undefined;
  checkoutDropOff?: CheckoutDropOff | undefined;
}
export type PricingModel = "FLAT" | "TIERED" | "PER_USE" | "PER_USE_SPLIT" | (string & {});
export type PlanInclusion = "INCLUDE" | "EXCLUDE" | (string & {});
export type RecommendedPlanCode = string;
export interface PlanPrice {
  planCode: string;
  actionName?: string | undefined;
  price: Price;
}
export type PlanPriceList = PlanPrice[];
export interface PublishedPrice {
  currencyCode: string;
  amount: string;
}
export interface PlanOptions {
  pricingModelPreference?: PricingModel | undefined;
  freeTierInclusion?: PlanInclusion | undefined;
  maxTierInclusion?: PlanInclusion | undefined;
  annualPlanInclusion?: PlanInclusion | undefined;
  creditPackInclusion?: PlanInclusion | undefined;
  planPrices?: PlanPrice[] | undefined;
  publishedPrice?: PublishedPrice | undefined;
}
export type SensitiveAssumptionText = string | redacted.Redacted<string>;
export type BillableActionName = string;
export type UsageSource = "ESTIMATE" | "MEASURED" | (string & {});
export type UsageSourceMap = { [key: string]: UsageSource | undefined };
export type CustomerTypeDescriptionMap = {
  [key: string]: string | redacted.Redacted<string> | undefined;
};
export interface RequestContext {
  nonAwsCostsNote?: string | redacted.Redacted<string> | undefined;
  valueBasis?: string | redacted.Redacted<string> | undefined;
  expectedUsersBasis?: string | redacted.Redacted<string> | undefined;
  usageSources?: { [key: string]: UsageSource | undefined } | undefined;
  customerTypeDescriptions?:
    | { [key: string]: string | redacted.Redacted<string> | undefined }
    | undefined;
}
export interface GetPlanRecommendationRequest {
  appName?: string | undefined;
  segment: CustomerSegment;
  appType: PlanRecommendationAppType;
  valueKind?: ValueKind | undefined;
  actions: BillableAction[];
  hourlyRate?: number | undefined;
  valueShare?: number | undefined;
  features?: FeatureScores | undefined;
  costs?: CostInputs | undefined;
  alternatives?: AlternativeInputs | undefined;
  market?: MarketInputs | undefined;
  planOptions?: PlanOptions | undefined;
  context?: RequestContext | undefined;
}
export interface PriceRange {
  low: Price;
  high: Price;
}
export interface UnitPrice {
  actionName: string;
  price: Price;
}
export type UnitPriceList = UnitPrice[];
export type RecommendedPlanName = string;
export interface RecommendedQuota {
  actionName: string;
  includedQuantity: number;
  overagePolicy: OveragePolicy;
  overagePrice?: Price | undefined;
}
export type RecommendedQuotaList = RecommendedQuota[];
export type RecommendedPlanCodeList = string[];
export interface RecommendedPlan {
  planCode: string;
  name: string;
  billingCycle: BillingCycle;
  price: Price;
  includedQuotas: RecommendedQuota[];
  upgradePlanCodes: string[];
  downgradePlanCodes: string[];
}
export type RecommendedPlanList = RecommendedPlan[];
export interface RecommendedCreditPack {
  name: string;
  actionName: string;
  quantity: number;
  price: Price;
}
export type RecommendedCreditPackList = RecommendedCreditPack[];
export type RecommendationVerdict =
  | "HEALTHY"
  | "THIN_MARGIN"
  | "NOT_MONETIZABLE"
  | "COST_ONLY"
  | "COST_NOT_CHECKED"
  | (string & {});
export type RecommendationConfidence = "HIGH" | "MEDIUM" | "LOW" | (string & {});
export type RecommendationText = string | redacted.Redacted<string>;
export type PlanRecommendationCostStatus =
  | "COMPLETE"
  | "INCOMPLETE"
  | "NOT_CHECKED"
  | (string & {});
export type CostCoverStatus = "MODELED" | "COVERED" | "ARITHMETIC" | "NOT_CHECKED" | (string & {});
export interface CostCover {
  margin: number;
  price: Price;
}
export type CostCoverList = CostCover[];
export type ModeledCount = number;
export interface BreakEvenPoint {
  costPerPayer: Price;
  payers: number;
}
export interface BreakEvenRange {
  expected: BreakEvenPoint;
  low: BreakEvenPoint;
  high: BreakEvenPoint;
}
export interface CostOutcome {
  status: PlanRecommendationCostStatus;
  coverStatus: CostCoverStatus;
  coverPrices: CostCover[];
  breakEven?: BreakEvenRange | undefined;
  impliedMargin?: number | undefined;
}
export type ComparableNameList = string[];
export interface DroppedComparable {
  name: string;
  price: Price;
  reason: string | redacted.Redacted<string>;
}
export type DroppedComparableList = DroppedComparable[];
export interface AlternativesOutcome {
  comparablesUsed: string[];
  comparablesDropped: DroppedComparable[];
}
export type PricingPreferenceOutcome = "HONORED" | "NOT_HONORED" | "NOT_REQUESTED" | (string & {});
export type FreeTierStatus = "INCLUDED" | "TRIAL_SUGGESTED" | "NOT_INCLUDED" | (string & {});
export type FreeTierStatusSource = "REQUESTED" | "SEGMENT_DEFAULT" | (string & {});
export type TrialDays = number;
export type Fraction = number;
export interface FreeTierOutcome {
  status: FreeTierStatus;
  statusSource?: FreeTierStatusSource | undefined;
  trialDays?: number | undefined;
  freeUsers?: number | undefined;
  conversion?: number | undefined;
  monthlyCost?: Price | undefined;
}
export type MaxTierStatus = "INCLUDED" | "INCLUDED_AS_REQUESTED" | "NOT_INCLUDED" | (string & {});
export interface MaxTierOutcome {
  status: MaxTierStatus;
  price?: Price | undefined;
}
export type SignedUsdAmount = string;
export interface EvaluatedPlanPrice {
  planCode: string;
  price: Price;
  monthlyProfit: string;
  paidShare: number;
  verdict: RecommendationVerdict;
  plans?: RecommendedPlan[] | undefined;
  creditPacks?: RecommendedCreditPack[] | undefined;
}
export type EvaluatedPlanPriceList = EvaluatedPlanPrice[];
export interface PlanOptionsOutcome {
  preferenceOutcome: PricingPreferenceOutcome;
  freeTier?: FreeTierOutcome | undefined;
  maxTier?: MaxTierOutcome | undefined;
  evaluatedPlanPrices: EvaluatedPlanPrice[];
}
export interface ModelComparison {
  pricingModel: PricingModel;
  monthlyProfit: string;
  monthlyRevenue: Price;
  margin?: number | undefined;
  paidShare: number;
}
export type ModelComparisonList = ModelComparison[];
export type PricingModelCaveat = "CLOSE_CALL" | "CHECKOUT_DROP_OFF" | (string & {});
export type PricingModelCaveatList = PricingModelCaveat[];
export interface PricingAnalysis {
  modelComparison: ModelComparison[];
  pricingModelCaveats: PricingModelCaveat[];
  frictionAlternative?: PricingModel | undefined;
}
export type RecommendationVersion = string;
export type RenderedText = string | redacted.Redacted<string>;
export interface GetPlanRecommendationResponse {
  pricingModel: PricingModel;
  recommendedPrice?: Price | undefined;
  recommendedPriceRange?: PriceRange | undefined;
  unitPrices?: UnitPrice[] | undefined;
  plans: RecommendedPlan[];
  creditPacks: RecommendedCreditPack[];
  verdict: RecommendationVerdict;
  confidence: RecommendationConfidence;
  confidenceReason: string | redacted.Redacted<string>;
  basis: string | redacted.Redacted<string>;
  costs: CostOutcome;
  alternatives: AlternativesOutcome;
  planOptions: PlanOptionsOutcome;
  analysis: PricingAnalysis;
  recommendationVersion: string;
  summary: string | redacted.Redacted<string>;
  details: string | redacted.Redacted<string>;
}
export interface GetSubscriptionRequest {
  appId: string;
  userId: string;
  scope: RequestScope;
}
export type PlanName = string;
export interface PendingChange {
  planId?: string | undefined;
  planName?: string | undefined;
  effectiveAt: Date;
}
export interface GetSubscriptionResponse {
  subscription: Subscription;
  pendingChange?: PendingChange | undefined;
  currentPeriodEndsAt?: Date | undefined;
}
export type MaxResults = number;
export interface GetSubscriptionHistoryRequest {
  appId: string;
  userId: string;
  effectiveAfter?: Date | undefined;
  effectiveBefore?: Date | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  scope: RequestScope;
}
export type SubscriptionRecordList = Subscription[];
export interface GetSubscriptionHistoryResponse {
  items: Subscription[];
  nextToken?: string | undefined;
}
export interface GetThirdPartyCostRequest {
  appId: string;
  costId: string;
}
export type ThirdPartyCostLabel = string;
export type ThirdPartyCostFrequency = "MONTHLY" | (string & {});
export type ThirdPartyCostDescription = string;
export type ThirdPartyCostMonth = string;
export interface ThirdPartyCostItem {
  appId: string;
  costId: string;
  label: string;
  amount: string;
  frequency: ThirdPartyCostFrequency;
  currency: Currency;
  description?: string | undefined;
  effectiveFrom?: string | undefined;
  effectiveTo?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export interface GetThirdPartyCostResponse {
  item: ThirdPartyCostItem;
}
export interface ListAppsRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type AppList = App[];
export interface ListAppsResponse {
  apps: App[];
  nextToken?: string | undefined;
}
export interface ListMetricsRequest {
  appId: string;
  stage?: PlanStage | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  scope: RequestScope;
}
export type MetricList = Metric[];
export interface ListMetricsResponse {
  metrics: Metric[];
  nextToken?: string | undefined;
}
export interface ListOneTimePricesRequest {
  appId: string;
  stage?: PlanStage | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  scope: RequestScope;
}
export type OneTimePriceList = OneTimePrice[];
export interface ListOneTimePricesResponse {
  oneTimePrices: OneTimePrice[];
  nextToken?: string | undefined;
}
export interface ListPlansRequest {
  appId: string;
  stage?: PlanStage | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  scope: RequestScope;
}
export type PlanList = Plan[];
export interface ListPlansResponse {
  plans: Plan[];
  nextToken?: string | undefined;
}
export interface ListSubscriptionsRequest {
  appId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  scope: RequestScope;
}
export interface SubscriptionSummary {
  appId: string;
  userId: string;
  planId?: string | undefined;
  effectiveAt: Date;
  billingAnchorDate: Date;
  billingCycle?: BillingCycle | undefined;
}
export type SubscriptionSummaryList = SubscriptionSummary[];
export interface ListSubscriptionsResponse {
  items: SubscriptionSummary[];
  nextToken?: string | undefined;
}
export type TaggableResourceArn = string;
export interface ListTagsForResourceRequest {
  resourceArn: string;
}
export interface ListTagsForResourceResponse {
  tags: { [key: string]: string | undefined };
}
export interface ListThirdPartyCostsRequest {
  appId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type ThirdPartyCostItemList = ThirdPartyCostItem[];
export interface ListThirdPartyCostsResponse {
  items: ThirdPartyCostItem[];
  nextToken?: string | undefined;
}
export interface PublishDraftRequest {
  appId: string;
}
export interface PublishDraftResponse {
  app: App;
}
export type ServiceName = string;
export type OperationName = string;
export type Region = string;
export interface PutAwsServiceEventRequest {
  appId: string;
  clientToken?: string | undefined;
  userId: string;
  service: string;
  operation: string;
  quantity?: string | undefined;
  timestamp: Date;
  awsRegion?: string | undefined;
  properties?: { [key: string]: string | undefined } | undefined;
  scope: RequestScope;
}
export type ServiceEventStatus = "ACCEPTED" | (string & {});
export interface PutAwsServiceEventResponse {
  eventId: string;
  status: ServiceEventStatus;
}
export type ChargeId = string;
export type CustomChargeDescription = string;
export interface CustomCharge {
  chargeId: string;
  description: string;
  amount: string;
  currency: string;
  metricId?: string | undefined;
  taxCode?: string | undefined;
}
export type CustomChargeList = CustomCharge[];
export interface PutCustomChargesRequest {
  appId: string;
  userId: string;
  charges: CustomCharge[];
  scope: RequestScope;
}
export interface PutCustomChargesResponse {
  billingPeriodStartAt: Date;
  billingPeriodEndAt: Date;
}
export interface PutEventRequest {
  appId: string;
  clientToken?: string | undefined;
  userId: string;
  eventType: string;
  quantity: string;
  timestamp: Date;
  properties?: { [key: string]: string | undefined } | undefined;
  scope: RequestScope;
}
export interface PutEventResponse {
  eventId: string;
  status: string;
}
export interface PutThirdPartyCostRequest {
  appId: string;
  costId?: string | undefined;
  label: string;
  amount: string;
  frequency?: ThirdPartyCostFrequency | undefined;
  currency?: Currency | undefined;
  description?: string | undefined;
  effectiveFrom?: string | undefined;
  effectiveTo?: string | undefined;
  clientToken?: string | undefined;
}
export interface PutThirdPartyCostResponse {
  item: ThirdPartyCostItem;
}
export interface TagResourceRequest {
  resourceArn: string;
  tags: { [key: string]: string | undefined };
}
export interface TagResourceResponse {}
export type TagKeyList = string[];
export interface UntagResourceRequest {
  resourceArn: string;
  tagKeys: string[];
}
export interface UntagResourceResponse {}
export interface UpdateAppRequest {
  appId: string;
  name?: string | undefined;
  description?: string | undefined;
  identifier?: string | undefined;
  scope?: RequestScope | undefined;
  costTracking?: CostTrackingConfiguration | undefined;
}
export interface UpdateAppResponse {
  app: App;
}
export interface UpdateAppPaymentRegistrationRequest {
  appId: string;
  paymentRegistrationId?: string | undefined;
  legalName?: string | redacted.Redacted<string> | undefined;
  developerAddress?: DeveloperAddress | undefined;
  taxRegistrationNumber?: string | redacted.Redacted<string> | undefined;
  email?: string | redacted.Redacted<string> | undefined;
  supportEmail?: string | redacted.Redacted<string> | undefined;
  displayName?: string | redacted.Redacted<string> | undefined;
  supportPhone?: string | redacted.Redacted<string> | undefined;
  invoiceLogo?: Uint8Array | redacted.Redacted<Uint8Array> | undefined;
  taxRegistrations?: TaxRegistration[] | undefined;
  scope: RequestScope;
}
export interface UpdateAppPaymentRegistrationResponse {
  appPaymentRegistration: AppPaymentRegistration;
}
export interface UpdateMetricRequest {
  appId: string;
  metricId: string;
  name?: string | undefined;
  description?: string | undefined;
  eventType?: string | undefined;
  unitName?: string | undefined;
  definition?: MetricDefinition | undefined;
}
export interface UpdateMetricResponse {
  metric: Metric;
}
export interface UpdateOneTimePriceRequest {
  appId: string;
  oneTimePriceId: string;
  definition: OneTimePriceDefinition;
  clientToken?: string | undefined;
}
export interface UpdateOneTimePriceResponse {
  oneTimePrice: OneTimePrice;
}
export interface UpdatePlanRequest {
  appId: string;
  planId: string;
  definition: PlanDefinition;
}
export interface UpdatePlanResponse {
  plan: Plan;
}
export type ErrorMessage = string;
export type Revision = number;
export type ValidationExceptionReason =
  | "UNKNOWN_OPERATION"
  | "CANNOT_PARSE"
  | "FIELD_VALIDATION_FAILED"
  | "OTHER"
  | (string & {});
export interface ValidationExceptionField {
  name: string;
  message: string;
}
export type ValidationExceptionFieldList = ValidationExceptionField[];
export type ArchiveMetricError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | InvalidConfigurationException
  | ResourceNotFoundException
  | RevisionConflictException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Archives a metric, removing its definition from the app's draft configuration. The removal takes
 * effect on the next call to PublishDraft. Already-recorded usage events and usage history are
 * retained; archiving only stops the metric from aggregating further usage. Any plan quota or usage
 * pack keyed to the metric is removed with it. If the metric was published, its metric ID and
 * display name are permanently retired and cannot be reused.
 */
export const archiveMetric: API.OperationMethod<
  ArchiveMetricRequest & RegionInput,
  ArchiveMetricResponse,
  ArchiveMetricError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c1, 0) as any as S.Schema<ArchiveMetricRequest>,
  output: __S(33, __c1, 1) as any as S.Schema<ArchiveMetricResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    InvalidConfigurationException,
    ResourceNotFoundException,
    RevisionConflictException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ArchiveMetric",
  telemetry: TELEMETRY,
  span: "ArchiveMetric",
}));

export type ArchivePlanError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | InvalidConfigurationException
  | ResourceNotFoundException
  | RevisionConflictException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Archives a plan, removing it from the app's draft configuration so that it can no longer be
 * subscribed to. The removal takes effect on the next call to PublishDraft. Existing subscriptions
 * to the plan are unaffected, and the plan's display name is freed for reuse. The plan's included
 * quotas are removed with it.
 */
export const archivePlan: API.OperationMethod<
  ArchivePlanRequest & RegionInput,
  ArchivePlanResponse,
  ArchivePlanError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c2, 0) as any as S.Schema<ArchivePlanRequest>,
  output: __S(65, __c2, 1) as any as S.Schema<ArchivePlanResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    InvalidConfigurationException,
    ResourceNotFoundException,
    RevisionConflictException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ArchivePlan",
  telemetry: TELEMETRY,
  span: "ArchivePlan",
}));

export type CancelSubscriptionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Cancels a user's subscription at the end of the current billing period.
 */
export const cancelSubscription: API.OperationMethod<
  CancelSubscriptionRequest & RegionInput,
  CancelSubscriptionResponse,
  CancelSubscriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c3, 0) as any as S.Schema<CancelSubscriptionRequest>,
  output: __S(97, __c3, 1) as any as S.Schema<CancelSubscriptionResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelSubscription",
  telemetry: TELEMETRY,
  span: "CancelSubscription",
}));

export type CreateAppError =
  | AccessDeniedException
  | ConflictException
  | IdempotencyConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an app. AWS App Monetization assigns a unique app identifier. This operation is
 * idempotent: a repeated request with the same clientToken returns the app created by the
 * original request.
 */
export const createApp: API.OperationMethod<
  CreateAppRequest & RegionInput,
  CreateAppResponse,
  CreateAppError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c5, 0) as any as S.Schema<CreateAppRequest>,
  output: __S(256, __c8, 0) as any as S.Schema<CreateAppResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    IdempotencyConflictException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateApp",
  telemetry: TELEMETRY,
  span: "CreateApp",
}));

export type CreateAppPaymentRegistrationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a hosted URL that an app owner uses to register payment and tax details.
 */
export const createAppPaymentRegistration: API.OperationMethod<
  CreateAppPaymentRegistrationRequest & RegionInput,
  CreateAppPaymentRegistrationResponse,
  CreateAppPaymentRegistrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(320, __c10, 0) as any as S.Schema<CreateAppPaymentRegistrationRequest>,
  output: __S(321, __c10, 1) as any as S.Schema<CreateAppPaymentRegistrationResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAppPaymentRegistration",
  telemetry: TELEMETRY,
  span: "CreateAppPaymentRegistration",
}));

export type CreateBillingPortalSessionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Opens the AWS App Monetization hosted customer billing portal for a user. This operation
 * returns the billing portal URL that your application redirects the user's browser to. No
 * state is persisted.
 */
export const createBillingPortalSession: API.OperationMethod<
  CreateBillingPortalSessionRequest & RegionInput,
  CreateBillingPortalSessionResponse,
  CreateBillingPortalSessionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c12, 0) as any as S.Schema<CreateBillingPortalSessionRequest>,
  output: __S(385, __c12, 1) as any as S.Schema<CreateBillingPortalSessionResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateBillingPortalSession",
  telemetry: TELEMETRY,
  span: "CreateBillingPortalSession",
}));

export type CreateMetricError =
  | AccessDeniedException
  | ConflictException
  | IdempotencyConflictException
  | InternalServerException
  | InvalidConfigurationException
  | ResourceNotFoundException
  | RevisionConflictException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a usage metric definition for an app. A metric beyond the Metrics per app quota is
 * refused with ServiceQuotaExceededException.
 */
export const createMetric: API.OperationMethod<
  CreateMetricRequest & RegionInput,
  CreateMetricResponse,
  CreateMetricError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c13, 0) as any as S.Schema<CreateMetricRequest>,
  output: __S(512, __c16, 0) as any as S.Schema<CreateMetricResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    IdempotencyConflictException,
    InternalServerException,
    InvalidConfigurationException,
    ResourceNotFoundException,
    RevisionConflictException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateMetric",
  telemetry: TELEMETRY,
  span: "CreateMetric",
}));

export type CreateOneTimeCheckoutSessionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceUnavailableException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a checkout session for a one-time purchase of usage packs or add-ons against the
 * user's current subscription, or against the app when the user has no subscription. A
 * one-time purchase always requires payment, so the response returns a checkout URL and a
 * checkout session identifier. To subscribe a user to
 * a plan or change the user's plan, use CreateSubscriptionCheckoutSession.
 */
export const createOneTimeCheckoutSession: API.OperationMethod<
  CreateOneTimeCheckoutSessionRequest & RegionInput,
  CreateOneTimeCheckoutSessionResponse,
  CreateOneTimeCheckoutSessionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(546, __c17, 2) as any as S.Schema<CreateOneTimeCheckoutSessionRequest>,
  output: __S(547, __c17, 3) as any as S.Schema<CreateOneTimeCheckoutSessionResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceUnavailableException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateOneTimeCheckoutSession",
  telemetry: TELEMETRY,
  span: "CreateOneTimeCheckoutSession",
}));

export type CreateOneTimePriceError =
  | AccessDeniedException
  | ConflictException
  | IdempotencyConflictException
  | InternalServerException
  | InvalidConfigurationException
  | ResourceNotFoundException
  | RevisionConflictException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a one-time price for an app. The one-time price exists on the draft (DRAFT) offering until published.
 */
export const createOneTimePrice: API.OperationMethod<
  CreateOneTimePriceRequest & RegionInput,
  CreateOneTimePriceResponse,
  CreateOneTimePriceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(576, __c18, 0) as any as S.Schema<CreateOneTimePriceRequest>,
  output: __S(672, __c21, 0) as any as S.Schema<CreateOneTimePriceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    IdempotencyConflictException,
    InternalServerException,
    InvalidConfigurationException,
    ResourceNotFoundException,
    RevisionConflictException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateOneTimePrice",
  telemetry: TELEMETRY,
  span: "CreateOneTimePrice",
}));

export type CreatePlanError =
  | AccessDeniedException
  | ConflictException
  | IdempotencyConflictException
  | InternalServerException
  | InvalidConfigurationException
  | ResourceNotFoundException
  | RevisionConflictException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a pricing plan for an app. The plan's identifier is not supplied in the request; AWS App
 * Monetization mints a server-generated planId and returns it on the created plan. The new plan
 * exists on the draft (DRAFT) offering until it is published with PublishDraft.
 */
export const createPlan: API.OperationMethod<
  CreatePlanRequest & RegionInput,
  CreatePlanResponse,
  CreatePlanError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c22, 0) as any as S.Schema<CreatePlanRequest>,
  output: __S(768, __c24, 0) as any as S.Schema<CreatePlanResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    IdempotencyConflictException,
    InternalServerException,
    InvalidConfigurationException,
    ResourceNotFoundException,
    RevisionConflictException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePlan",
  telemetry: TELEMETRY,
  span: "CreatePlan",
}));

export type CreateSubscriptionCheckoutSessionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceUnavailableException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Subscribes a user to a plan or changes the user's current plan. The response returns
 * exactly one outcome: payment is required (a checkout URL is returned), payment is not
 * required (an effective date is returned), or, when no plan identifier is provided, plan
 * selection is required (the hosted pricing page URL is returned). To make a one-time
 * purchase of usage packs or add-ons, use CreateOneTimeCheckoutSession.
 */
export const createSubscriptionCheckoutSession: API.OperationMethod<
  CreateSubscriptionCheckoutSessionRequest & RegionInput,
  CreateSubscriptionCheckoutSessionResponse,
  CreateSubscriptionCheckoutSessionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c25, 0) as any as S.Schema<CreateSubscriptionCheckoutSessionRequest>,
  output: __S(805, __c25, 5) as any as S.Schema<CreateSubscriptionCheckoutSessionResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceUnavailableException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateSubscriptionCheckoutSession",
  telemetry: TELEMETRY,
  span: "CreateSubscriptionCheckoutSession",
}));

export type DeleteAppError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an app. If the app's published offering still has plans or metrics, the request fails
 * with a `ConflictException`. Deleting an app that no longer exists returns a
 * `ResourceNotFoundException`.
 */
export const deleteApp: API.OperationMethod<
  DeleteAppRequest & RegionInput,
  DeleteAppResponse,
  DeleteAppError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(832, __c26, 0) as any as S.Schema<DeleteAppRequest>,
  output: __S(833, __c26, 1) as any as S.Schema<DeleteAppResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteApp",
  telemetry: TELEMETRY,
  span: "DeleteApp",
}));

export type DeleteOneTimePriceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | InvalidConfigurationException
  | ResourceNotFoundException
  | RevisionConflictException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a one-time price from an app. This operation is idempotent.
 */
export const deleteOneTimePrice: API.OperationMethod<
  DeleteOneTimePriceRequest & RegionInput,
  DeleteOneTimePriceResponse,
  DeleteOneTimePriceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(864, __c27, 0) as any as S.Schema<DeleteOneTimePriceRequest>,
  output: __S(896, __c28, 0) as any as S.Schema<DeleteOneTimePriceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    InvalidConfigurationException,
    ResourceNotFoundException,
    RevisionConflictException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteOneTimePrice",
  telemetry: TELEMETRY,
  span: "DeleteOneTimePrice",
}));

export type DeleteThirdPartyCostError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes a third-party cost. This operation is idempotent: removing a cost that is already absent
 * still succeeds. A missing or unauthorized parent app returns a ResourceNotFoundException.
 */
export const deleteThirdPartyCost: API.OperationMethod<
  DeleteThirdPartyCostRequest & RegionInput,
  DeleteThirdPartyCostResponse,
  DeleteThirdPartyCostError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(928, __c29, 0) as any as S.Schema<DeleteThirdPartyCostRequest>,
  output: __S(896, __c28, 0) as any as S.Schema<DeleteThirdPartyCostResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteThirdPartyCost",
  telemetry: TELEMETRY,
  span: "DeleteThirdPartyCost",
}));

export type GetAppError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the details of an app.
 */
export const getApp: API.OperationMethod<
  GetAppRequest & RegionInput,
  GetAppResponse,
  GetAppError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(960, __c30, 0) as any as S.Schema<GetAppRequest>,
  output: __S(256, __c8, 0) as any as S.Schema<GetAppResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetApp",
  telemetry: TELEMETRY,
  span: "GetApp",
}));

export type GetAppInfraCostSummaryError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns infrastructure cost for an app, grouped by service (the default), user, or time. To use
 * this operation, you must also have permission for ce:GetCostAndUsage on your primary billing
 * view.
 */
export const getAppInfraCostSummary: API.OperationMethod<
  GetAppInfraCostSummaryRequest & RegionInput,
  GetAppInfraCostSummaryResponse,
  GetAppInfraCostSummaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c31, 0) as any as S.Schema<GetAppInfraCostSummaryRequest>,
  output: __S(995, __c31, 3) as any as S.Schema<GetAppInfraCostSummaryResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAppInfraCostSummary",
  telemetry: TELEMETRY,
  span: "GetAppInfraCostSummary",
}));

export type GetAppPaymentRegistrationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the current payment registration status and seller profile for an app.
 */
export const getAppPaymentRegistration: API.OperationMethod<
  GetAppPaymentRegistrationRequest & RegionInput,
  GetAppPaymentRegistrationResponse,
  GetAppPaymentRegistrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1056, __c33, 0) as any as S.Schema<GetAppPaymentRegistrationRequest>,
  output: __S(1089, __c34, 1) as any as S.Schema<GetAppPaymentRegistrationResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAppPaymentRegistration",
  telemetry: TELEMETRY,
  span: "GetAppPaymentRegistration",
}));

export type GetAppRevenueSummaryError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns billed revenue for an app for a billing period, grouped by plan.
 */
export const getAppRevenueSummary: API.OperationMethod<
  GetAppRevenueSummaryRequest & RegionInput,
  GetAppRevenueSummaryResponse,
  GetAppRevenueSummaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1120, __c35, 0) as any as S.Schema<GetAppRevenueSummaryRequest>,
  output: __S(1123, __c35, 3) as any as S.Schema<GetAppRevenueSummaryResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAppRevenueSummary",
  telemetry: TELEMETRY,
  span: "GetAppRevenueSummary",
}));

export type GetAppSubscriptionSummaryError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns subscription counts for an app, grouped by status (the default) or by plan. The summary contains no subscriber personally identifiable information.
 */
export const getAppSubscriptionSummary: API.OperationMethod<
  GetAppSubscriptionSummaryRequest & RegionInput,
  GetAppSubscriptionSummaryResponse,
  GetAppSubscriptionSummaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1152, __c36, 0) as any as S.Schema<GetAppSubscriptionSummaryRequest>,
  output: __S(1155, __c36, 3) as any as S.Schema<GetAppSubscriptionSummaryResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAppSubscriptionSummary",
  telemetry: TELEMETRY,
  span: "GetAppSubscriptionSummary",
}));

export type GetAppUsageSummaryError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns usage for an app, grouped by metric (the default), user, or time.
 */
export const getAppUsageSummary: API.OperationMethod<
  GetAppUsageSummaryRequest & RegionInput,
  GetAppUsageSummaryResponse,
  GetAppUsageSummaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1184, __c37, 0) as any as S.Schema<GetAppUsageSummaryRequest>,
  output: __S(1187, __c37, 3) as any as S.Schema<GetAppUsageSummaryResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAppUsageSummary",
  telemetry: TELEMETRY,
  span: "GetAppUsageSummary",
}));

export type GetEntitlementDecisionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns an entitlement decision for a user action, indicating whether the action is allowed and
 * why. It takes the pending event's quantity and properties so the check sizes the decision per
 * metric the way PutEvent counts the event: it applies each metric's filter to the properties,
 * counts 1 for a COUNT metric, and reads the summed or maxed field value for a SUM or MAX metric.
 * The decision is DENY when usage already reached the limit, or when folding this event in would
 * push it past (a SUM or COUNT metric adds the increment to current usage, a MAX metric takes the
 * larger of the two). Send the same eventType, quantity and properties you will send on the event:
 * the check applies the rules PutEvent applies to that event. A SUM or MAX metric that reads a
 * property rejects the check with a ValidationException when the property is missing or not a plain
 * decimal, including when properties are omitted or sent as {}; a metric filter matches only
 * properties that are present, so a filtered metric is skipped for an event with no properties, as
 * PutEvent skips it. It is idempotent, and it may create the user's default-plan subscription on
 * first use.
 */
export const getEntitlementDecision: API.OperationMethod<
  GetEntitlementDecisionRequest & RegionInput,
  GetEntitlementDecisionResponse,
  GetEntitlementDecisionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1216, __c38, 0) as any as S.Schema<GetEntitlementDecisionRequest>,
  output: __S(1220, __c38, 4) as any as S.Schema<GetEntitlementDecisionResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetEntitlementDecision",
  telemetry: TELEMETRY,
  span: "GetEntitlementDecision",
}));

export type GetMetricError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the details of a metric.
 */
export const getMetric: API.OperationMethod<
  GetMetricRequest & RegionInput,
  GetMetricResponse,
  GetMetricError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1248, __c39, 0) as any as S.Schema<GetMetricRequest>,
  output: __S(512, __c16, 0) as any as S.Schema<GetMetricResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetMetric",
  telemetry: TELEMETRY,
  span: "GetMetric",
}));

export type GetMetricUsageError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a user's raw per-metric usage over a caller-supplied window. Usage is aggregated
 * by event time with each metric's aggregation function: summed or counted, or the largest value
 * for a MAX metric, in the environment the scope selects (the live app or its sandbox).
 * It returns usage only: it does not resolve the user's plan, apply quota, or attribute usage
 * to a plan. Combine it with GetSubscriptionHistory to compute charges for each plan the user
 * was on, or compare it against a plan's allowance to make an entitlement decision.
 *
 * Usage is read at hour resolution: startedAt is floored to its hour and endedAt is rounded
 * up to the next hour boundary, so the window read can be wider than the requested one.
 *
 * Paginated over the app's metric set: one page of per-metric usage per call, continued
 * with nextToken. The window is fixed across a pagination sequence.
 */
export const getMetricUsage: API.PaginatedOperationMethod<
  GetMetricUsageRequest & RegionInput,
  GetMetricUsageResponse,
  GetMetricUsageError,
  Credentials | HttpClient.HttpClient,
  MetricUsage
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1280, __c40, 0) as any as S.Schema<GetMetricUsageRequest>,
  output: __S(1283, __c40, 3) as any as S.Schema<GetMetricUsageResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetMetricUsage",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "usage",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetMetricUsage",
})) as any;

export type GetOneTimePriceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the details of a one-time price.
 */
export const getOneTimePrice: API.OperationMethod<
  GetOneTimePriceRequest & RegionInput,
  GetOneTimePriceResponse,
  GetOneTimePriceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1312, __c41, 0) as any as S.Schema<GetOneTimePriceRequest>,
  output: __S(672, __c21, 0) as any as S.Schema<GetOneTimePriceResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOneTimePrice",
  telemetry: TELEMETRY,
  span: "GetOneTimePrice",
}));

export type GetPlanError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the details of a plan.
 */
export const getPlan: API.OperationMethod<
  GetPlanRequest & RegionInput,
  GetPlanResponse,
  GetPlanError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1344, __c42, 0) as any as S.Schema<GetPlanRequest>,
  output: __S(768, __c24, 0) as any as S.Schema<GetPlanResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPlan",
  telemetry: TELEMETRY,
  span: "GetPlan",
}));

export type GetPlanRecommendationError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a recommended pricing model and plan set for an app, calculated from the billable actions, costs, customer types, alternatives and preferences in the request. Built to be called by an agent working with the developer: most inputs are estimates the agent gathers from the app's code and from the developer (who the users are, what an action saves them, what it costs to serve), and each optional member's documentation says what its absence means, so send only the inputs you have a basis for. Stateless: nothing is stored, no app is required, and repeating a request returns the same recommendation unless the service has been updated in between. Every response carries the rendered texts summary and details. Smallest call (MEDIUM confidence): {"segment":"CONSUMER","appType":"DAILY_WORKFLOW","actions":[{"unitCost":0.02,"typicalMonthlyUsage":30,"valuePerUse":0.40}]}.
 */
export const getPlanRecommendation: API.OperationMethod<
  GetPlanRecommendationRequest & RegionInput,
  GetPlanRecommendationResponse,
  GetPlanRecommendationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1399, __c43, 23) as any as S.Schema<GetPlanRecommendationRequest>,
  output: __S(1426, __c44, 18) as any as S.Schema<GetPlanRecommendationResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPlanRecommendation",
  telemetry: TELEMETRY,
  span: "GetPlanRecommendation",
}));

export type GetSubscriptionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a user's current subscription and any pending change.
 */
export const getSubscription: API.OperationMethod<
  GetSubscriptionRequest & RegionInput,
  GetSubscriptionResponse,
  GetSubscriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1440, __c45, 0) as any as S.Schema<GetSubscriptionRequest>,
  output: __S(1442, __c45, 2) as any as S.Schema<GetSubscriptionResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSubscription",
  telemetry: TELEMETRY,
  span: "GetSubscription",
}));

export type GetSubscriptionHistoryError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the historical subscription records for a user. We recommend using pagination to ensure that the operation returns quickly and successfully.
 */
export const getSubscriptionHistory: API.PaginatedOperationMethod<
  GetSubscriptionHistoryRequest & RegionInput,
  GetSubscriptionHistoryResponse,
  GetSubscriptionHistoryError,
  Credentials | HttpClient.HttpClient,
  Subscription
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1472, __c46, 0) as any as S.Schema<GetSubscriptionHistoryRequest>,
  output: __S(1505, __c47, 1) as any as S.Schema<GetSubscriptionHistoryResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSubscriptionHistory",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetSubscriptionHistory",
})) as any;

export type GetThirdPartyCostError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a single third-party cost by its identifier. An unknown cost identifier returns a
 * ResourceNotFoundException.
 */
export const getThirdPartyCost: API.OperationMethod<
  GetThirdPartyCostRequest & RegionInput,
  GetThirdPartyCostResponse,
  GetThirdPartyCostError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1536, __c48, 0) as any as S.Schema<GetThirdPartyCostRequest>,
  output: __S(1600, __c50, 0) as any as S.Schema<GetThirdPartyCostResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetThirdPartyCost",
  telemetry: TELEMETRY,
  span: "GetThirdPartyCost",
}));

export type ListAppsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the apps owned by the caller. We recommend using pagination to ensure that the
 * operation returns quickly and successfully.
 */
export const listApps: API.PaginatedOperationMethod<
  ListAppsRequest & RegionInput,
  ListAppsResponse,
  ListAppsError,
  Credentials | HttpClient.HttpClient,
  App
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1632, __c51, 0) as any as S.Schema<ListAppsRequest>,
  output: __S(1634, __c51, 2) as any as S.Schema<ListAppsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListApps",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "apps",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListApps",
})) as any;

export type ListMetricsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the metrics for an app. Returns a paginated list; we recommend using pagination to
 * ensure that the operation returns quickly and successfully.
 */
export const listMetrics: API.PaginatedOperationMethod<
  ListMetricsRequest & RegionInput,
  ListMetricsResponse,
  ListMetricsError,
  Credentials | HttpClient.HttpClient,
  Metric
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1664, __c52, 0) as any as S.Schema<ListMetricsRequest>,
  output: __S(1666, __c52, 2) as any as S.Schema<ListMetricsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListMetrics",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "metrics",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListMetrics",
})) as any;

export type ListOneTimePricesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the one-time prices for an app. Returns a paginated list; use the nextToken value to retrieve additional pages.
 */
export const listOneTimePrices: API.PaginatedOperationMethod<
  ListOneTimePricesRequest & RegionInput,
  ListOneTimePricesResponse,
  ListOneTimePricesError,
  Credentials | HttpClient.HttpClient,
  OneTimePrice
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1696, __c53, 0) as any as S.Schema<ListOneTimePricesRequest>,
  output: __S(1698, __c53, 2) as any as S.Schema<ListOneTimePricesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListOneTimePrices",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "oneTimePrices",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListOneTimePrices",
})) as any;

export type ListPlansError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the plans for an app. We recommend using pagination to ensure that the operation returns
 * quickly and successfully.
 */
export const listPlans: API.PaginatedOperationMethod<
  ListPlansRequest & RegionInput,
  ListPlansResponse,
  ListPlansError,
  Credentials | HttpClient.HttpClient,
  Plan
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1728, __c54, 0) as any as S.Schema<ListPlansRequest>,
  output: __S(1730, __c54, 2) as any as S.Schema<ListPlansResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPlans",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "plans",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPlans",
})) as any;

export type ListSubscriptionsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the subscriptions for an app. We recommend using pagination to ensure that the operation returns quickly and successfully.
 */
export const listSubscriptions: API.PaginatedOperationMethod<
  ListSubscriptionsRequest & RegionInput,
  ListSubscriptionsResponse,
  ListSubscriptionsError,
  Credentials | HttpClient.HttpClient,
  SubscriptionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1760, __c55, 0) as any as S.Schema<ListSubscriptionsRequest>,
  output: __S(1505, __c47, 1) as any as S.Schema<ListSubscriptionsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSubscriptions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSubscriptions",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the tags on an app, pricing plan, billing metric or one-time price.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1792, __c56, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(1793, __c56, 1) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type ListThirdPartyCostsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the third-party costs for an app. To calculate a total, sum the amount of the returned
 * items; the costs are not prorated. Returns a paginated list; we recommend using pagination to
 * ensure that the operation returns quickly and successfully.
 */
export const listThirdPartyCosts: API.PaginatedOperationMethod<
  ListThirdPartyCostsRequest & RegionInput,
  ListThirdPartyCostsResponse,
  ListThirdPartyCostsError,
  Credentials | HttpClient.HttpClient,
  ThirdPartyCostItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1824, __c57, 0) as any as S.Schema<ListThirdPartyCostsRequest>,
  output: __S(1826, __c57, 2) as any as S.Schema<ListThirdPartyCostsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListThirdPartyCosts",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListThirdPartyCosts",
})) as any;

export type PublishDraftError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | InvalidConfigurationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Publishes the app's current draft configuration to live in a single atomic operation. The
 * published configuration includes all plans, metrics, capabilities, usage packs, add-ons, and
 * free trials. A draft with more plans than the Published plans per app quota allows is refused
 * with ServiceQuotaExceededException.
 */
export const publishDraft: API.OperationMethod<
  PublishDraftRequest & RegionInput,
  PublishDraftResponse,
  PublishDraftError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1856, __c58, 0) as any as S.Schema<PublishDraftRequest>,
  output: __S(256, __c8, 0) as any as S.Schema<PublishDraftResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    InvalidConfigurationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PublishDraft",
  telemetry: TELEMETRY,
  span: "PublishDraft",
}));

export type PutAwsServiceEventError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Records an AWS service usage event for cost attribution. The event is accepted and processed asynchronously.
 */
export const putAwsServiceEvent: API.OperationMethod<
  PutAwsServiceEventRequest & RegionInput,
  PutAwsServiceEventResponse,
  PutAwsServiceEventError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1888, __c59, 0) as any as S.Schema<PutAwsServiceEventRequest>,
  output: __S(1889, __c59, 1) as any as S.Schema<PutAwsServiceEventResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutAwsServiceEvent",
  telemetry: TELEMETRY,
  span: "PutAwsServiceEvent",
}));

export type PutCustomChargesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Adds charges that you compute to the end user's next subscription invoice. The charges go to the
 * billing period of the user's current subscription that contains the current time. You don't
 * specify a period.
 *
 * Each charge has a `chargeId` that you choose. If you submit a `chargeId` again in the same
 * billing period, the existing charge is replaced instead of added again. A `chargeId` belongs to
 * the first billing period that accepts it, so use a value that is unique for this user across all
 * billing periods, such as a UUID or your own invoice line ID.
 *
 * The request succeeds or fails as a whole: either every charge is accepted or none is. A
 * successful response means that every charge was accepted.
 *
 * If you submit a `chargeId` after its billing period has ended, the request fails with a
 * `ConflictException`. The charge is already recorded. Don't submit it again under a new
 * `chargeId`, because that bills it twice.
 *
 * A billing period holds at most 100 `chargeId` values for each user. If a request would exceed
 * 100, it fails with a `ServiceQuotaExceededException`. Submitting a `chargeId` that is already in
 * the period doesn't count toward the limit.
 */
export const putCustomCharges: API.OperationMethod<
  PutCustomChargesRequest & RegionInput,
  PutCustomChargesResponse,
  PutCustomChargesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1922, __c60, 2) as any as S.Schema<PutCustomChargesRequest>,
  output: __S(1923, __c60, 3) as any as S.Schema<PutCustomChargesResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutCustomCharges",
  telemetry: TELEMETRY,
  span: "PutCustomCharges",
}));

export type PutEventError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Records a usage event for a user of an app. Usage events are the raw input that metrics aggregate.
 */
export const putEvent: API.OperationMethod<
  PutEventRequest & RegionInput,
  PutEventResponse,
  PutEventError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1952, __c61, 0) as any as S.Schema<PutEventRequest>,
  output: __S(1953, __c61, 1) as any as S.Schema<PutEventResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutEvent",
  telemetry: TELEMETRY,
  span: "PutEvent",
}));

export type PutThirdPartyCostError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Adds or updates a seller-declared third-party (non-AWS) monthly cost for an app. Omit the cost
 * identifier to create a new cost, or supply an existing cost identifier to update it in place. The
 * amount is a flat monthly value, and currency defaults to USD when omitted.
 */
export const putThirdPartyCost: API.OperationMethod<
  PutThirdPartyCostRequest & RegionInput,
  PutThirdPartyCostResponse,
  PutThirdPartyCostError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1984, __c62, 0) as any as S.Schema<PutThirdPartyCostRequest>,
  output: __S(1600, __c50, 0) as any as S.Schema<PutThirdPartyCostResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutThirdPartyCost",
  telemetry: TELEMETRY,
  span: "PutThirdPartyCost",
}));

export type TagResourceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Adds or overwrites tags on an app, pricing plan, billing metric or one-time price.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2016, __c63, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(896, __c28, 0) as any as S.Schema<TagResourceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes tags from an app, pricing plan, billing metric or one-time price.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2048, __c64, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(896, __c28, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateAppError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing app. This operation is idempotent.
 */
export const updateApp: API.OperationMethod<
  UpdateAppRequest & RegionInput,
  UpdateAppResponse,
  UpdateAppError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2080, __c65, 0) as any as S.Schema<UpdateAppRequest>,
  output: __S(256, __c8, 0) as any as S.Schema<UpdateAppResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateApp",
  telemetry: TELEMETRY,
  span: "UpdateApp",
}));

export type UpdateAppPaymentRegistrationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the payment and tax details on an app's payment registration.
 */
export const updateAppPaymentRegistration: API.OperationMethod<
  UpdateAppPaymentRegistrationRequest & RegionInput,
  UpdateAppPaymentRegistrationResponse,
  UpdateAppPaymentRegistrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2112, __c66, 0) as any as S.Schema<UpdateAppPaymentRegistrationRequest>,
  output: __S(1089, __c34, 1) as any as S.Schema<UpdateAppPaymentRegistrationResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAppPaymentRegistration",
  telemetry: TELEMETRY,
  span: "UpdateAppPaymentRegistration",
}));

export type UpdateMetricError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | InvalidConfigurationException
  | ResourceNotFoundException
  | RevisionConflictException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing metric. Only a draft metric, one that has never been published, can be
 * modified. After a metric is published, every field is frozen and any update is rejected with a
 * ConflictException. To change a published metric, archive it and create a new metric.
 */
export const updateMetric: API.OperationMethod<
  UpdateMetricRequest & RegionInput,
  UpdateMetricResponse,
  UpdateMetricError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2144, __c67, 0) as any as S.Schema<UpdateMetricRequest>,
  output: __S(512, __c16, 0) as any as S.Schema<UpdateMetricResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    InvalidConfigurationException,
    ResourceNotFoundException,
    RevisionConflictException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateMetric",
  telemetry: TELEMETRY,
  span: "UpdateMetric",
}));

export type UpdateOneTimePriceError =
  | AccessDeniedException
  | ConflictException
  | IdempotencyConflictException
  | InternalServerException
  | InvalidConfigurationException
  | ResourceNotFoundException
  | RevisionConflictException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the definition of a one-time price. This operation is idempotent.
 */
export const updateOneTimePrice: API.OperationMethod<
  UpdateOneTimePriceRequest & RegionInput,
  UpdateOneTimePriceResponse,
  UpdateOneTimePriceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2176, __c68, 0) as any as S.Schema<UpdateOneTimePriceRequest>,
  output: __S(672, __c21, 0) as any as S.Schema<UpdateOneTimePriceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    IdempotencyConflictException,
    InternalServerException,
    InvalidConfigurationException,
    ResourceNotFoundException,
    RevisionConflictException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateOneTimePrice",
  telemetry: TELEMETRY,
  span: "UpdateOneTimePrice",
}));

export type UpdatePlanError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | InvalidConfigurationException
  | ResourceNotFoundException
  | RevisionConflictException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing plan. Only a draft plan, one that has never been published, can be modified.
 * After a plan is published, all of its fields are frozen and any update is rejected with a
 * ConflictException. To change the terms of a published plan, archive it and create a new plan.
 */
export const updatePlan: API.OperationMethod<
  UpdatePlanRequest & RegionInput,
  UpdatePlanResponse,
  UpdatePlanError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2208, __c69, 0) as any as S.Schema<UpdatePlanRequest>,
  output: __S(768, __c24, 0) as any as S.Schema<UpdatePlanResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    InvalidConfigurationException,
    ResourceNotFoundException,
    RevisionConflictException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdatePlan",
  telemetry: TELEMETRY,
  span: "UpdatePlan",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ name: S.String, message: S.String })).annotate({
        identifier: "ValidationExceptionField",
      });
    case 1:
      return S.Array(__S(0, __c0, 0));
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          metricId: S.String.pipe(T.HttpLabel("metricId")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/metrics/{metricId}/archive" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ArchiveMetricRequest" });
    case 1:
      return S.suspend(() => S.Struct({ appId: S.String, metricId: S.String })).annotate({
        identifier: "ArchiveMetricResponse",
      });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          planId: S.String.pipe(T.HttpLabel("planId")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/plans/{planId}/archive" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ArchivePlanRequest" });
    case 1:
      return S.suspend(() => S.Struct({ appId: S.String, planId: S.String })).annotate({
        identifier: "ArchivePlanResponse",
      });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          userId: S.String.pipe(T.HttpLabel("userId")),
          effectiveAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/subscriptions/{userId}/cancel" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CancelSubscriptionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          subscription: __S(128, __c4, 0),
          cancellationEffectiveAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CancelSubscriptionResponse" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String,
          userId: S.String,
          planId: S.optional(S.String),
          effectiveAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          billingAnchorDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          billingCycle: S.optional(S.String),
        }),
      ).annotate({ identifier: "Subscription" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(192, __c6, 0)),
          costTracking: S.optional(__S(288, __c9, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/apps" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateAppRequest" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String,
          name: S.String,
          description: S.optional(S.String),
          status: S.String,
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          arn: S.optional(S.String),
        }),
      ).annotate({ identifier: "App" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ app: __S(224, __c7, 0) })).annotate({
        identifier: "CreateAppResponse",
      });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ roleArn: S.String })).annotate({
        identifier: "CostTrackingConfiguration",
      });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          legalName: S.optional(SensitiveString),
          developerAddress: S.optional(__S(352, __c11, 0)),
          taxRegistrationNumber: S.optional(SensitiveString),
          businessType: S.optional(S.String),
          email: S.optional(SensitiveString),
          supportEmail: S.optional(SensitiveString),
          displayName: S.optional(SensitiveString),
          supportPhone: S.optional(SensitiveString),
          invoiceLogo: S.optional(SensitiveBlob),
          taxRegistrations: S.optional(__S(354, __c11, 2)),
          returnUrl: S.String,
          refreshUrl: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/payment" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateAppPaymentRegistrationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          registrationUrl: S.String,
          expiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CreateAppPaymentRegistrationResponse" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          street1: SensitiveString,
          street2: S.optional(SensitiveString),
          city: SensitiveString,
          state: SensitiveString,
          postalCode: SensitiveString,
          country: S.String,
        }),
      ).annotate({ identifier: "DeveloperAddress" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          countryCode: S.String,
          state: S.optional(SensitiveString),
          collectionType: S.String,
          registrationType: S.optional(S.String),
          registrationId: S.optional(SensitiveString),
          locality: S.optional(S.String),
        }),
      ).annotate({ identifier: "TaxRegistration" });
    case 2:
      return S.Array(__S(353, __c11, 1));
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          userId: S.String.pipe(T.HttpLabel("userId")),
          returnUrl: S.String,
          refreshUrl: S.String,
          sessionDurationSeconds: S.optional(S.Number),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/users/{userId}/billing-portal-sessions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateBillingPortalSessionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          billingPortalUrl: SensitiveString,
          sessionToken: S.optional(SensitiveString),
          expiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          manageToken: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "CreateBillingPortalSessionResponse" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          name: S.String,
          description: S.String,
          eventType: S.String,
          unitName: S.String,
          definition: __S(482, __c15, 2),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(192, __c6, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/metrics" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateMetricRequest" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ field: S.String, operator: S.String, values: __S(448, __c14, 0) }),
      ).annotate({ identifier: "MetricFilter" });
    case 1:
      return S.Array(__S(480, __c15, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          filters: __S(481, __c15, 1),
          function: S.String,
          functionField: S.optional(S.String),
          groupBy: __S(448, __c14, 0),
          period: S.String,
        }),
      ).annotate({ identifier: "MetricDefinition" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          appId: S.String,
          metricId: S.String,
          name: S.String,
          description: S.String,
          eventType: S.String,
          unitName: S.String,
          definition: __S(482, __c15, 2),
          arn: S.optional(S.String),
          stage: S.optional(S.String),
        }),
      ).annotate({ identifier: "Metric" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ metric: __S(483, __c15, 3) })).annotate({
        identifier: "CreateMetricResponse",
      });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ oneTimePriceId: S.String, quantity: S.optional(S.Number) }),
      ).annotate({ identifier: "CheckoutItem" });
    case 1:
      return S.Array(__S(544, __c17, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          userId: S.String.pipe(T.HttpLabel("userId")),
          items: __S(545, __c17, 1),
          returnUrl: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/apps/{appId}/users/{userId}/one-time-checkout-sessions",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateOneTimeCheckoutSessionRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          checkoutUrl: S.String,
          expiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          checkoutSessionId: S.String,
        }),
      ).annotate({ identifier: "CreateOneTimeCheckoutSessionResponse" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          definition: __S(640, __c20, 0),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(192, __c6, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/one-time-price" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateOneTimePriceRequest" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ currencyCode: S.String, amount: S.String })).annotate({
        identifier: "Price",
      });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          price: __S(608, __c19, 0),
          metricId: S.String,
          capacity: S.Number,
        }),
      ).annotate({ identifier: "OneTimePriceDefinition" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          appId: S.String,
          oneTimePriceId: S.String,
          definition: __S(640, __c20, 0),
          stage: S.optional(S.String),
        }),
      ).annotate({ identifier: "OneTimePrice" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ oneTimePrice: __S(641, __c20, 1) })).annotate({
        identifier: "CreateOneTimePriceResponse",
      });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          definition: __S(744, __c23, 8),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(192, __c6, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/plans" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreatePlanRequest" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          firstUnit: S.Number,
          lastUnit: S.optional(S.Number),
          unitPrice: __S(608, __c19, 0),
        }),
      ).annotate({ identifier: "TierBand" });
    case 1:
      return S.Array(__S(736, __c23, 0));
    case 2:
      return S.suspend(() => S.Struct({ semantics: S.String, tiers: __S(737, __c23, 1) })).annotate(
        { identifier: "TieredOverage" },
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          includedQuantity: S.Number,
          overagePolicy: S.optional(S.String),
          overagePrice: S.optional(__S(608, __c19, 0)),
          tieredOverage: S.optional(__S(738, __c23, 2)),
          maxQuantity: S.optional(S.Number),
        }),
      ).annotate({ identifier: "AppQuota" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          includedQuantity: S.Number,
          tieredPrice: __S(738, __c23, 2),
          maxQuantity: S.optional(S.Number),
        }),
      ).annotate({ identifier: "AppTieredQuota" });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ flat: __S(739, __c23, 3) }),
        /*@__PURE__*/ S.Struct({ tiered: __S(740, __c23, 4) }),
      ]);
    case 6:
      return S.Record(S.String, /*@__PURE__*/ __S(741, __c23, 5).pipe(S.optional));
    case 7:
      return S.suspend(() =>
        S.Struct({
          retryAttempts: S.optional(S.Number),
          retryWindowDays: S.optional(S.Number),
          downgradeToPlanId: S.optional(S.String),
        }),
      ).annotate({ identifier: "PaymentFailurePolicy" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          billingCycle: S.String,
          subscriptionPrice: __S(608, __c19, 0),
          includedQuotas: S.optional(__S(742, __c23, 6)),
          taxCode: S.optional(S.String),
          paymentFailurePolicy: S.optional(__S(743, __c23, 7)),
        }),
      ).annotate({ identifier: "PlanDefinition" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          appId: S.String,
          planId: S.String,
          definition: __S(744, __c23, 8),
          stage: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          arn: S.optional(S.String),
        }),
      ).annotate({ identifier: "Plan" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ plan: __S(745, __c23, 9) })).annotate({
        identifier: "CreatePlanResponse",
      });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          userId: S.String.pipe(T.HttpLabel("userId")),
          planId: S.optional(S.String),
          returnUrl: S.String,
          refreshUrl: S.String,
          sessionDurationSeconds: S.optional(S.Number),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/users/{userId}/checkout-sessions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateSubscriptionCheckoutSessionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          checkoutUrl: S.String,
          expiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CheckoutRedirect" });
    case 2:
      return S.suspend(() =>
        S.Struct({ effectiveAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")) }),
      ).annotate({ identifier: "SubscriptionChange" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          pricingUrl: SensitiveString,
          sessionToken: S.optional(SensitiveString),
          expiresAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "PlanSelectionRedirect" });
    case 4:
      return S.Union([
        /*@__PURE__*/ S.Struct({ paymentRequired: __S(801, __c25, 1) }),
        /*@__PURE__*/ S.Struct({ paymentNotRequired: __S(802, __c25, 2) }),
        /*@__PURE__*/ S.Struct({ planSelectionRequired: __S(803, __c25, 3) }),
      ]);
    case 5:
      return S.suspend(() => S.Struct({ outcome: __S(804, __c25, 4) })).annotate({
        identifier: "CreateSubscriptionCheckoutSessionResponse",
      });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          identifier: S.optional(S.String).pipe(T.HttpHeader("x-amz-monetization-resource-arn")),
          scope: S.optional(S.String).pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(T.Http({ method: "DELETE", uri: "/apps/{appId}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAppRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ appId: S.String, status: S.String, arn: S.optional(S.String) }),
      ).annotate({ identifier: "DeleteAppResponse" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          oneTimePriceId: S.String.pipe(T.HttpLabel("oneTimePriceId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/apps/{appId}/one-time-price/{oneTimePriceId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteOneTimePriceRequest" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "DeleteOneTimePriceResponse" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          costId: S.String.pipe(T.HttpLabel("costId")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/apps/{appId}/third-party-cost/{costId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteThirdPartyCostRequest" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          identifier: S.optional(S.String).pipe(T.HttpHeader("x-amz-monetization-resource-arn")),
          scope: S.optional(S.String).pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/apps/{appId}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAppRequest" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          startedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          endedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          costType: S.String,
          groupBy: S.optional(S.String),
          filterBy: S.optional(__S(1024, __c32, 0)),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/analytics/infra-cost" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAppInfraCostSummaryRequest" });
    case 1:
      return S.suspend(() => S.Struct({ key: S.String, cost: S.String })).annotate({
        identifier: "CostGroup",
      });
    case 2:
      return S.Array(__S(993, __c31, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          appId: S.String,
          costType: S.String,
          currency: S.String,
          groupBy: S.String,
          total: S.String,
          groups: __S(994, __c31, 2),
          startedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          endedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "GetAppInfraCostSummaryResponse" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ __S(448, __c14, 0).pipe(S.optional));
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{appId}/payment" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAppPaymentRegistrationRequest" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String,
          status: S.String,
          paymentRegistrationId: S.optional(S.String),
          paymentRegistrationStatus: S.optional(S.String),
          additionalAppEligibility: S.optional(S.String),
          legalName: S.optional(SensitiveString),
          developerAddress: S.optional(__S(352, __c11, 0)),
          taxRegistrationNumber: S.optional(SensitiveString),
          businessType: S.optional(S.String),
          email: S.optional(SensitiveString),
          supportEmail: S.optional(SensitiveString),
          displayName: S.optional(SensitiveString),
          supportPhone: S.optional(SensitiveString),
          taxRegistrations: S.optional(__S(354, __c11, 2)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "AppPaymentRegistration" });
    case 1:
      return S.suspend(() => S.Struct({ appPaymentRegistration: __S(1088, __c34, 0) })).annotate({
        identifier: "GetAppPaymentRegistrationResponse",
      });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          period: S.optional(S.String),
          groupBy: S.optional(S.String),
          filterBy: S.optional(__S(1024, __c32, 0)),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/analytics/revenue" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAppRevenueSummaryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          key: S.String,
          users: S.optional(S.Number),
          subscriptionRevenue: S.String,
          usageRevenue: S.String,
          totalRevenue: S.String,
        }),
      ).annotate({ identifier: "RevenueGroup" });
    case 2:
      return S.Array(__S(1121, __c35, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          appId: S.String,
          period: S.String,
          currency: S.String,
          groupBy: S.String,
          totalRevenue: S.String,
          subscriptionRevenue: S.String,
          usageRevenue: S.String,
          groups: __S(1122, __c35, 2),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "GetAppRevenueSummaryResponse" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          groupBy: S.optional(S.String),
          filterBy: S.optional(__S(1024, __c32, 0)),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/analytics/subscription" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAppSubscriptionSummaryRequest" });
    case 1:
      return S.suspend(() => S.Struct({ key: S.String, count: S.Number })).annotate({
        identifier: "SubscriptionGroup",
      });
    case 2:
      return S.Array(__S(1153, __c36, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          appId: S.String,
          groupBy: S.String,
          totalSubscribers: S.Number,
          groups: __S(1154, __c36, 2),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "GetAppSubscriptionSummaryResponse" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          startedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          endedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          groupBy: S.optional(S.String),
          filterBy: S.optional(__S(1024, __c32, 0)),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/analytics/usage" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAppUsageSummaryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ key: S.String, metricName: S.optional(S.String), usage: S.Number }),
      ).annotate({ identifier: "UsageGroup" });
    case 2:
      return S.Array(__S(1185, __c37, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          appId: S.String,
          groupBy: S.String,
          totalEvents: S.Number,
          groups: __S(1186, __c37, 2),
          startedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          endedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "GetAppUsageSummaryResponse" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          userId: S.String,
          eventType: S.String,
          scope: S.String,
          quantity: S.String,
          properties: S.optional(__S(192, __c6, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/entitlements/check" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetEntitlementDecisionRequest" });
    case 1:
      return S.suspend(() => S.Struct({ category: S.String, code: S.String })).annotate({
        identifier: "EntitlementReason",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          metricId: S.String,
          usedQuantity: S.Number,
          includedQuantity: S.Number,
          remainingQuantity: S.Number,
        }),
      ).annotate({ identifier: "EntitlementMetricStatus" });
    case 3:
      return S.Array(__S(1218, __c38, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          decision: S.String,
          reason: __S(1217, __c38, 1),
          planId: S.optional(S.String),
          metrics: S.optional(__S(1219, __c38, 3)),
        }),
      ).annotate({ identifier: "GetEntitlementDecisionResponse" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          metricId: S.String.pipe(T.HttpLabel("metricId")),
          stage: S.optional(S.String).pipe(T.HttpQuery("stage")),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{appId}/metrics/{metricId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetMetricRequest" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          userId: S.String.pipe(T.HttpLabel("userId")),
          startedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")).pipe(
            T.HttpQuery("startedAt"),
          ),
          endedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")).pipe(
            T.HttpQuery("endedAt"),
          ),
          scope: S.String.pipe(T.HttpQuery("scope")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{appId}/users/{userId}/usage" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetMetricUsageRequest" });
    case 1:
      return S.suspend(() => S.Struct({ metricId: S.String, quantity: S.String })).annotate({
        identifier: "MetricUsage",
      });
    case 2:
      return S.Array(__S(1281, __c40, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ usage: __S(1282, __c40, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetMetricUsageResponse" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          oneTimePriceId: S.String.pipe(T.HttpLabel("oneTimePriceId")),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{appId}/one-time-price/{oneTimePriceId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOneTimePriceRequest" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          planId: S.String.pipe(T.HttpLabel("planId")),
          stage: S.optional(S.String).pipe(T.HttpQuery("stage")),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{appId}/plans/{planId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPlanRequest" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          unit: S.optional(S.String),
          unitCost: S.optional(S.Number),
          typicalMonthlyUsage: S.Number,
          minutesSaved: S.optional(S.Number),
          moneySaved: S.optional(S.Number),
          valuePerUse: S.optional(S.Number),
        }),
      ).annotate({ identifier: "BillableAction" });
    case 1:
      return S.Array(__S(1376, __c43, 0));
    case 2:
      return S.Record(S.String, /*@__PURE__*/ S.Number.pipe(S.optional));
    case 3:
      return S.suspend(() =>
        S.Struct({ appScores: __S(1378, __c43, 2), weights: S.optional(__S(1378, __c43, 2)) }),
      ).annotate({ identifier: "FeatureScores" });
    case 4:
      return S.Array(SensitiveString);
    case 5:
      return S.Array(S.Number);
    case 6:
      return S.suspend(() =>
        S.Struct({
          source: S.optional(S.String),
          unknown: S.optional(__S(1380, __c43, 4)),
          fixedMonthlyCost: S.optional(S.Number),
          margins: S.optional(__S(1381, __c43, 5)),
        }),
      ).annotate({ identifier: "CostInputs" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          url: S.String,
          mechanism: S.String,
          price: __S(608, __c19, 0),
          cap: S.optional(S.Number),
          includedUnits: S.optional(S.Number),
          overageRate: S.optional(S.Number),
          quality: S.optional(S.Number),
          features: S.optional(__S(1378, __c43, 2)),
        }),
      ).annotate({ identifier: "Comparable" });
    case 8:
      return S.Array(__S(1383, __c43, 7));
    case 9:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          monthlyCost: S.Number,
          quality: S.optional(S.Number),
          features: S.optional(__S(1378, __c43, 2)),
        }),
      ).annotate({ identifier: "OutsideOption" });
    case 10:
      return S.Array(__S(1385, __c43, 9));
    case 11:
      return S.suspend(() =>
        S.Struct({
          comparablesOptIn: S.optional(S.String),
          comparables: S.optional(__S(1384, __c43, 8)),
          outsideOptions: S.optional(__S(1386, __c43, 10)),
        }),
      ).annotate({ identifier: "AlternativeInputs" });
    case 12:
      return S.suspend(() => S.Struct({ payingUsers: S.Number, users: S.Number })).annotate({
        identifier: "MeasuredConversion",
      });
    case 13:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          share: S.Number,
          usageMultiplier: S.Number,
          valuePerUseMultiplier: S.Number,
          usageSpread: S.optional(S.String),
          featureWeights: S.optional(__S(1378, __c43, 2)),
        }),
      ).annotate({ identifier: "CustomerType" });
    case 14:
      return S.Array(__S(1389, __c43, 13));
    case 15:
      return S.suspend(() =>
        S.Struct({
          freePlan: S.optional(S.Number),
          flat: S.optional(S.Number),
          perUse: S.optional(S.Number),
          tiered: S.optional(S.Number),
        }),
      ).annotate({ identifier: "CheckoutDropOff" });
    case 16:
      return S.suspend(() =>
        S.Struct({
          expectedUsers: S.optional(S.Number),
          measuredConversion: S.optional(__S(1388, __c43, 12)),
          customerTypes: S.optional(__S(1390, __c43, 14)),
          checkoutDropOff: S.optional(__S(1391, __c43, 15)),
        }),
      ).annotate({ identifier: "MarketInputs" });
    case 17:
      return S.suspend(() =>
        S.Struct({
          planCode: S.String,
          actionName: S.optional(S.String),
          price: __S(608, __c19, 0),
        }),
      ).annotate({ identifier: "PlanPrice" });
    case 18:
      return S.Array(__S(1393, __c43, 17));
    case 19:
      return S.suspend(() =>
        S.Struct({
          pricingModelPreference: S.optional(S.String),
          freeTierInclusion: S.optional(S.String),
          maxTierInclusion: S.optional(S.String),
          annualPlanInclusion: S.optional(S.String),
          creditPackInclusion: S.optional(S.String),
          planPrices: S.optional(__S(1394, __c43, 18)),
          publishedPrice: S.optional(__S(608, __c19, 0)),
        }),
      ).annotate({ identifier: "PlanOptions" });
    case 20:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 21:
      return S.Record(S.String, /*@__PURE__*/ SensitiveString.pipe(S.optional));
    case 22:
      return S.suspend(() =>
        S.Struct({
          nonAwsCostsNote: S.optional(SensitiveString),
          valueBasis: S.optional(SensitiveString),
          expectedUsersBasis: S.optional(SensitiveString),
          usageSources: S.optional(__S(1396, __c43, 20)),
          customerTypeDescriptions: S.optional(__S(1397, __c43, 21)),
        }),
      ).annotate({ identifier: "RequestContext" });
    case 23:
      return S.suspend(() =>
        S.Struct({
          appName: S.optional(S.String),
          segment: S.String,
          appType: S.String,
          valueKind: S.optional(S.String),
          actions: __S(1377, __c43, 1),
          hourlyRate: S.optional(S.Number),
          valueShare: S.optional(S.Number),
          features: S.optional(__S(1379, __c43, 3)),
          costs: S.optional(__S(1382, __c43, 6)),
          alternatives: S.optional(__S(1387, __c43, 11)),
          market: S.optional(__S(1392, __c43, 16)),
          planOptions: S.optional(__S(1395, __c43, 19)),
          context: S.optional(__S(1398, __c43, 22)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/plan-recommendation" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPlanRecommendationRequest" });
    case 24:
      return S.suspend(() =>
        S.Struct({ low: __S(608, __c19, 0), high: __S(608, __c19, 0) }),
      ).annotate({ identifier: "PriceRange" });
    case 25:
      return S.suspend(() =>
        S.Struct({ actionName: S.String, price: __S(608, __c19, 0) }),
      ).annotate({ identifier: "UnitPrice" });
    case 26:
      return S.Array(__S(1401, __c43, 25));
    case 27:
      return S.suspend(() =>
        S.Struct({
          actionName: S.String,
          includedQuantity: S.Number,
          overagePolicy: S.String,
          overagePrice: S.optional(__S(608, __c19, 0)),
        }),
      ).annotate({ identifier: "RecommendedQuota" });
    case 28:
      return S.Array(__S(1403, __c43, 27));
    case 29:
      return S.suspend(() =>
        S.Struct({
          planCode: S.String,
          name: S.String,
          billingCycle: S.String,
          price: __S(608, __c19, 0),
          includedQuotas: __S(1404, __c43, 28),
          upgradePlanCodes: __S(448, __c14, 0),
          downgradePlanCodes: __S(448, __c14, 0),
        }),
      ).annotate({ identifier: "RecommendedPlan" });
    case 30:
      return S.Array(__S(1405, __c43, 29));
    case 31:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          actionName: S.String,
          quantity: S.Number,
          price: __S(608, __c19, 0),
        }),
      ).annotate({ identifier: "RecommendedCreditPack" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(1407, __c43, 31));
    case 1:
      return S.suspend(() => S.Struct({ margin: S.Number, price: __S(608, __c19, 0) })).annotate({
        identifier: "CostCover",
      });
    case 2:
      return S.Array(__S(1409, __c44, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ costPerPayer: __S(608, __c19, 0), payers: S.Number }),
      ).annotate({ identifier: "BreakEvenPoint" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          expected: __S(1411, __c44, 3),
          low: __S(1411, __c44, 3),
          high: __S(1411, __c44, 3),
        }),
      ).annotate({ identifier: "BreakEvenRange" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          status: S.String,
          coverStatus: S.String,
          coverPrices: __S(1410, __c44, 2),
          breakEven: S.optional(__S(1412, __c44, 4)),
          impliedMargin: S.optional(S.Number),
        }),
      ).annotate({ identifier: "CostOutcome" });
    case 6:
      return S.suspend(() =>
        S.Struct({ name: S.String, price: __S(608, __c19, 0), reason: SensitiveString }),
      ).annotate({ identifier: "DroppedComparable" });
    case 7:
      return S.Array(__S(1414, __c44, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ comparablesUsed: __S(448, __c14, 0), comparablesDropped: __S(1415, __c44, 7) }),
      ).annotate({ identifier: "AlternativesOutcome" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          status: S.String,
          statusSource: S.optional(S.String),
          trialDays: S.optional(S.Number),
          freeUsers: S.optional(S.Number),
          conversion: S.optional(S.Number),
          monthlyCost: S.optional(__S(608, __c19, 0)),
        }),
      ).annotate({ identifier: "FreeTierOutcome" });
    case 10:
      return S.suspend(() =>
        S.Struct({ status: S.String, price: S.optional(__S(608, __c19, 0)) }),
      ).annotate({ identifier: "MaxTierOutcome" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          planCode: S.String,
          price: __S(608, __c19, 0),
          monthlyProfit: S.String,
          paidShare: S.Number,
          verdict: S.String,
          plans: S.optional(__S(1406, __c43, 30)),
          creditPacks: S.optional(__S(1408, __c44, 0)),
        }),
      ).annotate({ identifier: "EvaluatedPlanPrice" });
    case 12:
      return S.Array(__S(1419, __c44, 11));
    case 13:
      return S.suspend(() =>
        S.Struct({
          preferenceOutcome: S.String,
          freeTier: S.optional(__S(1417, __c44, 9)),
          maxTier: S.optional(__S(1418, __c44, 10)),
          evaluatedPlanPrices: __S(1420, __c44, 12),
        }),
      ).annotate({ identifier: "PlanOptionsOutcome" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          pricingModel: S.String,
          monthlyProfit: S.String,
          monthlyRevenue: __S(608, __c19, 0),
          margin: S.optional(S.Number),
          paidShare: S.Number,
        }),
      ).annotate({ identifier: "ModelComparison" });
    case 15:
      return S.Array(__S(1422, __c44, 14));
    case 16:
      return S.Array(S.String);
    case 17:
      return S.suspend(() =>
        S.Struct({
          modelComparison: __S(1423, __c44, 15),
          pricingModelCaveats: __S(1424, __c44, 16),
          frictionAlternative: S.optional(S.String),
        }),
      ).annotate({ identifier: "PricingAnalysis" });
    case 18:
      return S.suspend(() =>
        S.Struct({
          pricingModel: S.String,
          recommendedPrice: S.optional(__S(608, __c19, 0)),
          recommendedPriceRange: S.optional(__S(1400, __c43, 24)),
          unitPrices: S.optional(__S(1402, __c43, 26)),
          plans: __S(1406, __c43, 30),
          creditPacks: __S(1408, __c44, 0),
          verdict: S.String,
          confidence: S.String,
          confidenceReason: SensitiveString,
          basis: SensitiveString,
          costs: __S(1413, __c44, 5),
          alternatives: __S(1416, __c44, 8),
          planOptions: __S(1421, __c44, 13),
          analysis: __S(1425, __c44, 17),
          recommendationVersion: S.String,
          summary: SensitiveString,
          details: SensitiveString,
        }),
      ).annotate({ identifier: "GetPlanRecommendationResponse" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          userId: S.String.pipe(T.HttpLabel("userId")),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{appId}/subscriptions/{userId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSubscriptionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          planId: S.optional(S.String),
          planName: S.optional(S.String),
          effectiveAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "PendingChange" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          subscription: __S(128, __c4, 0),
          pendingChange: S.optional(__S(1441, __c45, 1)),
          currentPeriodEndsAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetSubscriptionResponse" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          userId: S.String.pipe(T.HttpLabel("userId")),
          effectiveAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("effectiveAfter"),
          ),
          effectiveBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("effectiveBefore"),
          ),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{appId}/subscriptions/{userId}/history" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSubscriptionHistoryRequest" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(128, __c4, 0));
    case 1:
      return S.suspend(() =>
        S.Struct({ items: __S(1504, __c47, 0), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetSubscriptionHistoryResponse" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          costId: S.String.pipe(T.HttpLabel("costId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{appId}/third-party-cost/{costId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetThirdPartyCostRequest" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String,
          costId: S.String,
          label: S.String,
          amount: S.String,
          frequency: S.String,
          currency: S.String,
          description: S.optional(S.String),
          effectiveFrom: S.optional(S.String),
          effectiveTo: S.optional(S.String),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "ThirdPartyCostItem" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ item: __S(1568, __c49, 0) })).annotate({
        identifier: "GetThirdPartyCostResponse",
      });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/apps" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAppsRequest" });
    case 1:
      return S.Array(__S(224, __c7, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ apps: __S(1633, __c51, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAppsResponse" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          stage: S.optional(S.String).pipe(T.HttpQuery("stage")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{appId}/metrics" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListMetricsRequest" });
    case 1:
      return S.Array(__S(483, __c15, 3));
    case 2:
      return S.suspend(() =>
        S.Struct({ metrics: __S(1665, __c52, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListMetricsResponse" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          stage: S.optional(S.String).pipe(T.HttpQuery("stage")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{appId}/one-time-price" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListOneTimePricesRequest" });
    case 1:
      return S.Array(__S(641, __c20, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({ oneTimePrices: __S(1697, __c53, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListOneTimePricesResponse" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          stage: S.optional(S.String).pipe(T.HttpQuery("stage")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{appId}/plans" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPlansRequest" });
    case 1:
      return S.Array(__S(745, __c23, 9));
    case 2:
      return S.suspend(() =>
        S.Struct({ plans: __S(1729, __c54, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPlansResponse" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{appId}/subscriptions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListSubscriptionsRequest" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String.pipe(T.HttpLabel("resourceArn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/tags/{resourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ tags: __S(192, __c6, 0) })).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{appId}/third-party-cost" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListThirdPartyCostsRequest" });
    case 1:
      return S.Array(__S(1568, __c49, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ items: __S(1825, __c57, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListThirdPartyCostsResponse" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ appId: S.String.pipe(T.HttpLabel("appId")) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/publish" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PublishDraftRequest" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          userId: S.String,
          service: S.String,
          operation: S.String,
          quantity: S.optional(S.String),
          timestamp: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          awsRegion: S.optional(S.String),
          properties: S.optional(__S(192, __c6, 0)),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/service-events" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutAwsServiceEventRequest" });
    case 1:
      return S.suspend(() => S.Struct({ eventId: S.String, status: S.String })).annotate({
        identifier: "PutAwsServiceEventResponse",
      });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          chargeId: S.String,
          description: S.String,
          amount: S.String,
          currency: S.String,
          metricId: S.optional(S.String),
          taxCode: S.optional(S.String),
        }),
      ).annotate({ identifier: "CustomCharge" });
    case 1:
      return S.Array(__S(1920, __c60, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          userId: S.String.pipe(T.HttpLabel("userId")),
          charges: __S(1921, __c60, 1),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/apps/{appId}/users/{userId}/custom-charges" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutCustomChargesRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          billingPeriodStartAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          billingPeriodEndAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "PutCustomChargesResponse" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          userId: S.String,
          eventType: S.String,
          quantity: S.String,
          timestamp: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          properties: S.optional(__S(192, __c6, 0)),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/events" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutEventRequest" });
    case 1:
      return S.suspend(() => S.Struct({ eventId: S.String, status: S.String })).annotate({
        identifier: "PutEventResponse",
      });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          costId: S.optional(S.String),
          label: S.String,
          amount: S.String,
          frequency: S.optional(S.String),
          currency: S.optional(S.String),
          description: S.optional(S.String),
          effectiveFrom: S.optional(S.String),
          effectiveTo: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{appId}/third-party-cost" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutThirdPartyCostRequest" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tags: __S(192, __c6, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/tags/{resourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tagKeys: __S(448, __c14, 0).pipe(T.HttpQuery("tagKeys")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/tags/{resourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          name: S.optional(S.String),
          description: S.optional(S.String),
          identifier: S.optional(S.String).pipe(T.HttpHeader("x-amz-monetization-resource-arn")),
          scope: S.optional(S.String).pipe(T.HttpQuery("scope")),
          costTracking: S.optional(__S(288, __c9, 0)),
        }).pipe(
          T.all(T.Http({ method: "PUT", uri: "/apps/{appId}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateAppRequest" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          paymentRegistrationId: S.optional(S.String),
          legalName: S.optional(SensitiveString),
          developerAddress: S.optional(__S(352, __c11, 0)),
          taxRegistrationNumber: S.optional(SensitiveString),
          email: S.optional(SensitiveString),
          supportEmail: S.optional(SensitiveString),
          displayName: S.optional(SensitiveString),
          supportPhone: S.optional(SensitiveString),
          invoiceLogo: S.optional(SensitiveBlob),
          taxRegistrations: S.optional(__S(354, __c11, 2)),
          scope: S.String.pipe(T.HttpQuery("scope")),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/apps/{appId}/payment" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAppPaymentRegistrationRequest" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          metricId: S.String.pipe(T.HttpLabel("metricId")),
          name: S.optional(S.String),
          description: S.optional(S.String),
          eventType: S.optional(S.String),
          unitName: S.optional(S.String),
          definition: S.optional(__S(482, __c15, 2)),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/apps/{appId}/metrics/{metricId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateMetricRequest" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          oneTimePriceId: S.String.pipe(T.HttpLabel("oneTimePriceId")),
          definition: __S(640, __c20, 0),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/apps/{appId}/one-time-price/{oneTimePriceId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateOneTimePriceRequest" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          appId: S.String.pipe(T.HttpLabel("appId")),
          planId: S.String.pipe(T.HttpLabel("planId")),
          definition: __S(744, __c23, 8),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/apps/{appId}/plans/{planId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdatePlanRequest" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
