import * as API from "@distilled.cloud/core/api";
import * as S from "@distilled.cloud/core/schema-lite";
import * as __L from "@distilled.cloud/core/schema-lite";
import * as TxXray from "@distilled.cloud/core/telemetry-xray";
import type * as HttpClient from "effect/http/HttpClient";
import * as C from "../category.ts";
import type { Credentials } from "../credentials.ts";
import type { CommonErrors } from "../errors.ts";
import { awsServiceErrorsWith } from "../errors.ts";
import { AwsProtocol } from "../protocol.ts";
import type { RegionInput } from "../region.ts";
import { Retry } from "../retry.ts";
import * as T from "../traits.ts";
// Schema table, filled on first reach (see __S at the end).
const __s: any[] = [];
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "Marketplace Discovery",
  serviceShapeName: "AWSMarketplaceDiscovery",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "aws-marketplace" });
const ver = /*@__PURE__*/ T.ServiceVersion("2026-02-05");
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
              `https://discovery-marketplace-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://discovery-marketplace.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://discovery-marketplace.{R}.api.aws","properties":{},"headers":{}}',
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
  prefix: "MarketplaceDiscovery",
  service: "MarketplaceDiscovery",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withBadRequestError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(429),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => S.String).annotate({
          identifier: "ValidationExceptionReason",
        }),
      ),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type Locale = string;
export type OfferId = string;
export interface BatchGetOfferRequestEntry {
  locale?: string | undefined;
  offerId: string;
}
export type BatchGetOfferRequestEntryList = BatchGetOfferRequestEntry[];
export interface BatchGetOfferInput {
  requests: BatchGetOfferRequestEntry[];
}
export type Catalog = string;
export type NullableString = string;
export type SellerProfileId = string;
export type NonEmptyString = string;
export interface SellerInformation {
  sellerProfileId: string;
  displayName: string;
}
export type ProductId = string;
export interface ProductInformation {
  productId: string;
  productName: string;
  manufacturer: SellerInformation;
}
export type OfferSetId = string;
export interface OfferSetInformation {
  offerSetId: string;
  sellerOfRecord: SellerInformation;
}
export interface OfferAssociatedEntity {
  product: ProductInformation;
  offerSet?: OfferSetInformation | undefined;
}
export type OfferAssociatedEntityList = OfferAssociatedEntity[];
export type AgreementResourceId = string;
export type PricingModelType = "USAGE" | "CONTRACT" | "BYOL" | "FREE" | (string & {});
export interface PricingModel {
  pricingModelType: PricingModelType;
  displayName: string;
}
export type PurchaseOptionBadgeType =
  | "PRIVATE_PRICING"
  | "FUTURE_DATED"
  | "REPLACEMENT_OFFER"
  | "AUTO_RENEW"
  | "AMENDMENT"
  | (string & {});
export interface PurchaseOptionBadge {
  displayName: string;
  badgeType: PurchaseOptionBadgeType;
}
export type PurchaseOptionBadgeList = PurchaseOptionBadge[];
export type CountryCode = string;
export type ResourceContentType = "EMAIL" | "PHONE_NUMBER" | "LINK" | "OTHER" | (string & {});
export type SellerComplianceDocumentType =
  | "IN_NO_PERMANENT_ESTABLISHMENT_DECLARATION"
  | "IN_TAX_RESIDENCY_CERTIFICATE"
  | "IN_FORM_41"
  | (string & {});
export interface SellerComplianceDocument {
  contentType: ResourceContentType;
  value: string;
  displayName?: string | undefined;
  documentType: SellerComplianceDocumentType;
}
export type SellerComplianceDocumentList = SellerComplianceDocument[];
export type SellerComplianceDocumentMap = { [key: string]: SellerComplianceDocument[] | undefined };
export interface GetOfferResult {
  locale?: string | undefined;
  offerId: string;
  catalog: string;
  offerName?: string | undefined;
  expirationTime?: Date | undefined;
  availableFromTime?: Date | undefined;
  sellerOfRecord: SellerInformation;
  associatedEntities: OfferAssociatedEntity[];
  agreementProposalId: string;
  replacementAgreementId?: string | undefined;
  amendmentAgreementId?: string | undefined;
  pricingModel: PricingModel;
  badges: PurchaseOptionBadge[];
  sellerComplianceDocuments?: { [key: string]: SellerComplianceDocument[] | undefined } | undefined;
}
export type BatchGetOfferResultList = GetOfferResult[];
export type BatchGetErrorCode = "RESOURCE_NOT_FOUND" | "INTERNAL_SERVICE_ERROR" | (string & {});
export interface BatchGetError {
  identifier: string;
  code: BatchGetErrorCode;
  message: string;
}
export type BatchGetErrorList = BatchGetError[];
export interface BatchGetOfferOutput {
  offers: GetOfferResult[];
  errors: BatchGetError[];
}
export interface BatchGetProductRequestEntry {
  locale?: string | undefined;
  productId: string;
}
export type BatchGetProductRequestEntryList = BatchGetProductRequestEntry[];
export interface BatchGetProductInput {
  requests: BatchGetProductRequestEntry[];
}
export type DeployedOnAwsStatus = "DEPLOYED" | "NOT_DEPLOYED" | "NOT_APPLICABLE" | (string & {});
export type URL = string;
export type FulfillmentOptionType =
  | "AMAZON_MACHINE_IMAGE"
  | "API"
  | "CLOUDFORMATION_TEMPLATE"
  | "CONTAINER"
  | "HELM"
  | "EKS_ADD_ON"
  | "EC2_IMAGE_BUILDER_COMPONENT"
  | "DATA_EXCHANGE"
  | "PROFESSIONAL_SERVICES"
  | "SAAS"
  | "SAGEMAKER_ALGORITHM"
  | "SAGEMAKER_MODEL"
  | "RTB_MODULE"
  | "ECR_PUBLIC"
  | "DATA_AS_A_SERVICE"
  | "AWS_VPC_SSE_CONNECT"
  | (string & {});
export interface FulfillmentOptionSummary {
  fulfillmentOptionType: FulfillmentOptionType;
  displayName: string;
}
export type FulfillmentOptionSummaryList = FulfillmentOptionSummary[];
export interface Category {
  categoryId: string;
  displayName: string;
}
export type CategoryList = Category[];
export type HighlightList = string[];
export interface PromotionalEmbeddedImage {
  title: string;
  url: string;
  description?: string | undefined;
}
export interface PromotionalEmbeddedVideo {
  title: string;
  url: string;
  preview: string;
  thumbnail: string;
  description?: string | undefined;
}
export type PromotionalMedia =
  | { embeddedImage: PromotionalEmbeddedImage; embeddedVideo?: undefined }
  | { embeddedImage?: undefined; embeddedVideo: PromotionalEmbeddedVideo };
export type PromotionalMediaList = PromotionalMedia[];
export type ResourceType = "MANUFACTURER_SUPPORT" | "MANUFACTURER_INSTRUCTIONS" | (string & {});
export interface Resource {
  resourceType: ResourceType;
  contentType: ResourceContentType;
  value: string;
  displayName?: string | undefined;
}
export type ResourceList = Resource[];
export type SellerEngagementType =
  | "REQUEST_FOR_PRIVATE_OFFER"
  | "REQUEST_FOR_DEMO"
  | "EXPRESS_PRIVATE_OFFER"
  | "BUY_NOW"
  | "TRY_FOR_FREE"
  | (string & {});
export type SellerEngagementContentType = "LINK" | (string & {});
export interface SellerEngagement {
  engagementType: SellerEngagementType;
  contentType: SellerEngagementContentType;
  value: string;
}
export type SellerEngagementList = SellerEngagement[];
export type ListingId = string;
export type PurchaseIndicatorType =
  | "NOT_AVAILABLE_FOR_SUBSCRIPTION"
  | "AVAILABLE_FOR_USE_WITHOUT_SUBSCRIPTION"
  | (string & {});
export interface PurchaseIndicator {
  indicatorType: PurchaseIndicatorType;
}
export type PurchaseIndicatorList = PurchaseIndicator[];
export interface GetProductResult {
  locale?: string | undefined;
  productId: string;
  catalog: string;
  productName: string;
  manufacturer: SellerInformation;
  deployedOnAws: DeployedOnAwsStatus;
  shortDescription: string;
  longDescription: string;
  logoThumbnailUrl: string;
  fulfillmentOptionSummaries: FulfillmentOptionSummary[];
  categories: Category[];
  highlights: string[];
  promotionalMedia: PromotionalMedia[];
  resources: Resource[];
  sellerEngagements: SellerEngagement[];
  listingId: string;
  purchaseIndicators: PurchaseIndicator[];
}
export type BatchGetProductResultList = GetProductResult[];
export interface BatchGetProductOutput {
  products: GetProductResult[];
  errors: BatchGetError[];
}
export interface GetListingInput {
  locale?: string | undefined;
  listingId: string;
}
export interface OfferInformation {
  offerId: string;
  offerName?: string | undefined;
  sellerOfRecord: SellerInformation;
}
export interface ListingAssociatedEntity {
  product?: ProductInformation | undefined;
  offer?: OfferInformation | undefined;
}
export type ListingAssociatedEntityList = ListingAssociatedEntity[];
export type ListingBadgeType =
  | "AWS_FREE_TIER"
  | "FREE_TRIAL"
  | "DEPLOYED_ON_AWS"
  | "QUICK_LAUNCH"
  | "MULTI_PRODUCT"
  | (string & {});
export interface ListingBadge {
  displayName: string;
  badgeType: ListingBadgeType;
}
export type ListingBadgeList = ListingBadge[];
export type PricingModelList = PricingModel[];
export type PricingUnitType =
  | "USERS"
  | "HOSTS"
  | "BANDWIDTH"
  | "DATA"
  | "TIERS"
  | "REQUESTS"
  | "UNITS"
  | (string & {});
export interface PricingUnit {
  pricingUnitType: PricingUnitType;
  displayName: string;
}
export type PricingUnitList = PricingUnit[];
export type ReviewSourceId = "AWS_MARKETPLACE" | "G2" | "PEERSPOT" | (string & {});
export type NonNegativeCount = number;
export interface ReviewSourceSummary {
  sourceName: string;
  sourceId: ReviewSourceId;
  sourceUrl?: string | undefined;
  averageRating: string;
  totalReviews: number;
}
export type ReviewSourceSummaryList = ReviewSourceSummary[];
export interface ReviewSummary {
  reviewSourceSummaries: ReviewSourceSummary[];
}
export interface UseCase {
  description: string;
  displayName: string;
  value: string;
}
export interface UseCaseEntry {
  useCase: UseCase;
}
export type UseCaseList = UseCaseEntry[];
export interface GetListingOutput {
  locale?: string | undefined;
  associatedEntities: ListingAssociatedEntity[];
  badges: ListingBadge[];
  catalog: string;
  categories: Category[];
  fulfillmentOptionSummaries: FulfillmentOptionSummary[];
  highlights: string[];
  integrationGuide?: string | undefined;
  listingId: string;
  listingName: string;
  logoThumbnailUrl: string;
  longDescription: string;
  pricingModels: PricingModel[];
  pricingUnits: PricingUnit[];
  promotionalMedia: PromotionalMedia[];
  publisher: SellerInformation;
  resources: Resource[];
  reviewSummary?: ReviewSummary | undefined;
  sellerEngagements: SellerEngagement[];
  shortDescription: string;
  useCases: UseCaseEntry[];
  purchaseIndicators: PurchaseIndicator[];
}
export interface GetOfferInput {
  locale?: string | undefined;
  offerId: string;
}
export interface GetOfferOutput {
  locale?: string | undefined;
  offerId: string;
  catalog: string;
  offerName?: string | undefined;
  expirationTime?: Date | undefined;
  availableFromTime?: Date | undefined;
  sellerOfRecord: SellerInformation;
  associatedEntities: OfferAssociatedEntity[];
  agreementProposalId: string;
  replacementAgreementId?: string | undefined;
  amendmentAgreementId?: string | undefined;
  pricingModel: PricingModel;
  badges: PurchaseOptionBadge[];
  sellerComplianceDocuments?: { [key: string]: SellerComplianceDocument[] | undefined } | undefined;
}
export interface GetOfferSetInput {
  locale?: string | undefined;
  offerSetId: string;
}
export interface OfferSetAssociatedEntity {
  product: ProductInformation;
  offer: OfferInformation;
}
export type OfferSetAssociatedEntityList = OfferSetAssociatedEntity[];
export interface GetOfferSetOutput {
  locale?: string | undefined;
  offerSetId: string;
  catalog: string;
  offerSetName?: string | undefined;
  availableFromTime?: Date | undefined;
  expirationTime?: Date | undefined;
  buyerNotes?: string | undefined;
  sellerOfRecord: SellerInformation;
  badges: PurchaseOptionBadge[];
  associatedEntities: OfferSetAssociatedEntity[];
}
export type NextToken = string;
export interface GetOfferTermsInput {
  locale?: string | undefined;
  offerId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type TermId = string;
export type TermType =
  | "ByolPricingTerm"
  | "ConfigurableUpfrontPricingTerm"
  | "FixedUpfrontPricingTerm"
  | "UsageBasedPricingTerm"
  | "FreeTrialPricingTerm"
  | "LegalTerm"
  | "PaymentScheduleTerm"
  | "RecurringPaymentTerm"
  | "RenewalTerm"
  | "SupportTerm"
  | "ValidityTerm"
  | "VariablePaymentTerm"
  | "NetPaymentTerm"
  | "DiscountPricingTerm"
  | "CommitmentTerm"
  | (string & {});
export interface ByolPricingTerm {
  id: string;
  type: TermType;
}
export type CurrencyCode = string;
export type SelectorType = "Duration" | (string & {});
export type BoundedString = string;
export interface Selector {
  type: SelectorType;
  value: string;
}
export type RateCardConstraintType = "Allowed" | "Disallowed" | (string & {});
export interface Constraints {
  multipleDimensionSelection: RateCardConstraintType;
  quantityConfiguration: RateCardConstraintType;
}
export type DimensionLabelType = "Region" | "SagemakerOption" | (string & {});
export interface DimensionLabel {
  labelType: DimensionLabelType;
  labelValue: string;
  displayName?: string | undefined;
}
export type DimensionLabelList = DimensionLabel[];
export interface RegionalPrice {
  region: string;
  displayName: string;
  price: string;
}
export type RegionalPriceList = RegionalPrice[];
export interface RateCardItem {
  dimensionKey: string;
  displayName: string;
  description?: string | undefined;
  dimensionLabels?: DimensionLabel[] | undefined;
  unit: string;
  price: string;
  regionalPrices: RegionalPrice[];
}
export type RateCardList = RateCardItem[];
export interface ConfigurableUpfrontRateCardItem {
  selector: Selector;
  constraints: Constraints;
  rateCard: RateCardItem[];
}
export type ConfigurableUpfrontRateCardList = ConfigurableUpfrontRateCardItem[];
export interface ConfigurableUpfrontPricingTerm {
  id: string;
  type: TermType;
  currencyCode: string;
  rateCards?: ConfigurableUpfrontRateCardItem[] | undefined;
}
export interface GrantItem {
  dimensionKey: string;
  displayName: string;
  description?: string | undefined;
  dimensionLabels?: DimensionLabel[] | undefined;
  unit: string;
  maxQuantity?: number | undefined;
}
export type GrantList = GrantItem[];
export interface FixedUpfrontPricingTerm {
  id: string;
  type: TermType;
  currencyCode: string;
  duration?: string | undefined;
  price: string;
  grants: GrantItem[];
}
export interface FreeTrialPricingTerm {
  id: string;
  type: TermType;
  duration?: string | undefined;
  grants: GrantItem[];
}
export type LegalDocumentType =
  | "CustomEula"
  | "CustomDsa"
  | "EnterpriseEula"
  | "StandardEula"
  | "StandardDsa"
  | (string & {});
export interface DocumentItem {
  type: LegalDocumentType;
  url: string;
  version?: string | undefined;
}
export type DocumentList = DocumentItem[];
export interface LegalTerm {
  id: string;
  type: TermType;
  documents: DocumentItem[];
}
export interface ScheduleItem {
  chargeDate: Date;
  chargeAmount: string;
}
export type ScheduleList = ScheduleItem[];
export interface PaymentScheduleTerm {
  id: string;
  type: TermType;
  currencyCode: string;
  schedule: ScheduleItem[];
}
export type BillingPeriodType = "Monthly" | (string & {});
export interface RecurringPaymentTerm {
  id: string;
  type: TermType;
  currencyCode: string;
  billingPeriod: BillingPeriodType;
  price: string;
}
export interface FixedPercentage {
  percentageValue: string;
}
export interface PercentageRange {
  minimumValue: string;
  maximumValue: string;
  defaultValue: string;
}
export type PriceIncrease =
  | { fixedPercentage: FixedPercentage; percentageRange?: undefined }
  | { fixedPercentage?: undefined; percentageRange: PercentageRange };
export interface PaymentScheduleEntry {
  chargeDateOffset: string;
  chargePercentage: string;
  dayOfMonth?: number | undefined;
}
export type PaymentScheduleEntryList = PaymentScheduleEntry[];
export interface PaymentScheduleTermTemplate {
  schedule: PaymentScheduleEntry[];
}
export type TermTemplate = { paymentScheduleTermTemplate: PaymentScheduleTermTemplate };
export type TermTemplateList = TermTemplate[];
export interface RenewalTerm {
  id: string;
  type: TermType;
  maxRenewals?: number | undefined;
  lockoutPeriod?: string | undefined;
  adjustmentDeadline?: string | undefined;
  priceIncrease?: PriceIncrease | undefined;
  termTemplates?: TermTemplate[] | undefined;
}
export interface SupportTerm {
  id: string;
  type: TermType;
  refundPolicy: string;
}
export interface UsageBasedRateCardItem {
  rateCard: RateCardItem[];
}
export type UsageBasedRateCardList = UsageBasedRateCardItem[];
export interface UsageBasedPricingTerm {
  id: string;
  type: TermType;
  currencyCode: string;
  rateCards: UsageBasedRateCardItem[];
}
export interface ValidityTerm {
  id: string;
  type: TermType;
  agreementDuration?: string | undefined;
  agreementEndDate?: Date | undefined;
  agreementStartDate?: Date | undefined;
}
export type VariablePaymentRequestApprovalStrategy =
  | "AUTO_APPROVE_ON_CREATION"
  | "AUTO_APPROVE_ON_EXPIRATION"
  | "WAIT_FOR_APPROVAL"
  | (string & {});
export type VariablePaymentRequestApprovalStrategyList = VariablePaymentRequestApprovalStrategy[];
export interface VariablePaymentTerm {
  id: string;
  type: TermType;
  currencyCode: string;
  maxTotalChargeAmount: string;
  paymentRequestApprovalStrategies: VariablePaymentRequestApprovalStrategy[];
}
export interface NetPaymentTerm {
  id: string;
  type: TermType;
  paymentDuePeriod: string;
}
export interface CommitmentTerm {
  id: string;
  type: TermType;
  currencyCode: string;
  totalAmount: string;
}
export type OfferTerm =
  | {
      byolPricingTerm: ByolPricingTerm;
      configurableUpfrontPricingTerm?: undefined;
      fixedUpfrontPricingTerm?: undefined;
      freeTrialPricingTerm?: undefined;
      legalTerm?: undefined;
      paymentScheduleTerm?: undefined;
      recurringPaymentTerm?: undefined;
      renewalTerm?: undefined;
      supportTerm?: undefined;
      usageBasedPricingTerm?: undefined;
      validityTerm?: undefined;
      variablePaymentTerm?: undefined;
      netPaymentTerm?: undefined;
      commitmentTerm?: undefined;
    }
  | {
      byolPricingTerm?: undefined;
      configurableUpfrontPricingTerm: ConfigurableUpfrontPricingTerm;
      fixedUpfrontPricingTerm?: undefined;
      freeTrialPricingTerm?: undefined;
      legalTerm?: undefined;
      paymentScheduleTerm?: undefined;
      recurringPaymentTerm?: undefined;
      renewalTerm?: undefined;
      supportTerm?: undefined;
      usageBasedPricingTerm?: undefined;
      validityTerm?: undefined;
      variablePaymentTerm?: undefined;
      netPaymentTerm?: undefined;
      commitmentTerm?: undefined;
    }
  | {
      byolPricingTerm?: undefined;
      configurableUpfrontPricingTerm?: undefined;
      fixedUpfrontPricingTerm: FixedUpfrontPricingTerm;
      freeTrialPricingTerm?: undefined;
      legalTerm?: undefined;
      paymentScheduleTerm?: undefined;
      recurringPaymentTerm?: undefined;
      renewalTerm?: undefined;
      supportTerm?: undefined;
      usageBasedPricingTerm?: undefined;
      validityTerm?: undefined;
      variablePaymentTerm?: undefined;
      netPaymentTerm?: undefined;
      commitmentTerm?: undefined;
    }
  | {
      byolPricingTerm?: undefined;
      configurableUpfrontPricingTerm?: undefined;
      fixedUpfrontPricingTerm?: undefined;
      freeTrialPricingTerm: FreeTrialPricingTerm;
      legalTerm?: undefined;
      paymentScheduleTerm?: undefined;
      recurringPaymentTerm?: undefined;
      renewalTerm?: undefined;
      supportTerm?: undefined;
      usageBasedPricingTerm?: undefined;
      validityTerm?: undefined;
      variablePaymentTerm?: undefined;
      netPaymentTerm?: undefined;
      commitmentTerm?: undefined;
    }
  | {
      byolPricingTerm?: undefined;
      configurableUpfrontPricingTerm?: undefined;
      fixedUpfrontPricingTerm?: undefined;
      freeTrialPricingTerm?: undefined;
      legalTerm: LegalTerm;
      paymentScheduleTerm?: undefined;
      recurringPaymentTerm?: undefined;
      renewalTerm?: undefined;
      supportTerm?: undefined;
      usageBasedPricingTerm?: undefined;
      validityTerm?: undefined;
      variablePaymentTerm?: undefined;
      netPaymentTerm?: undefined;
      commitmentTerm?: undefined;
    }
  | {
      byolPricingTerm?: undefined;
      configurableUpfrontPricingTerm?: undefined;
      fixedUpfrontPricingTerm?: undefined;
      freeTrialPricingTerm?: undefined;
      legalTerm?: undefined;
      paymentScheduleTerm: PaymentScheduleTerm;
      recurringPaymentTerm?: undefined;
      renewalTerm?: undefined;
      supportTerm?: undefined;
      usageBasedPricingTerm?: undefined;
      validityTerm?: undefined;
      variablePaymentTerm?: undefined;
      netPaymentTerm?: undefined;
      commitmentTerm?: undefined;
    }
  | {
      byolPricingTerm?: undefined;
      configurableUpfrontPricingTerm?: undefined;
      fixedUpfrontPricingTerm?: undefined;
      freeTrialPricingTerm?: undefined;
      legalTerm?: undefined;
      paymentScheduleTerm?: undefined;
      recurringPaymentTerm: RecurringPaymentTerm;
      renewalTerm?: undefined;
      supportTerm?: undefined;
      usageBasedPricingTerm?: undefined;
      validityTerm?: undefined;
      variablePaymentTerm?: undefined;
      netPaymentTerm?: undefined;
      commitmentTerm?: undefined;
    }
  | {
      byolPricingTerm?: undefined;
      configurableUpfrontPricingTerm?: undefined;
      fixedUpfrontPricingTerm?: undefined;
      freeTrialPricingTerm?: undefined;
      legalTerm?: undefined;
      paymentScheduleTerm?: undefined;
      recurringPaymentTerm?: undefined;
      renewalTerm: RenewalTerm;
      supportTerm?: undefined;
      usageBasedPricingTerm?: undefined;
      validityTerm?: undefined;
      variablePaymentTerm?: undefined;
      netPaymentTerm?: undefined;
      commitmentTerm?: undefined;
    }
  | {
      byolPricingTerm?: undefined;
      configurableUpfrontPricingTerm?: undefined;
      fixedUpfrontPricingTerm?: undefined;
      freeTrialPricingTerm?: undefined;
      legalTerm?: undefined;
      paymentScheduleTerm?: undefined;
      recurringPaymentTerm?: undefined;
      renewalTerm?: undefined;
      supportTerm: SupportTerm;
      usageBasedPricingTerm?: undefined;
      validityTerm?: undefined;
      variablePaymentTerm?: undefined;
      netPaymentTerm?: undefined;
      commitmentTerm?: undefined;
    }
  | {
      byolPricingTerm?: undefined;
      configurableUpfrontPricingTerm?: undefined;
      fixedUpfrontPricingTerm?: undefined;
      freeTrialPricingTerm?: undefined;
      legalTerm?: undefined;
      paymentScheduleTerm?: undefined;
      recurringPaymentTerm?: undefined;
      renewalTerm?: undefined;
      supportTerm?: undefined;
      usageBasedPricingTerm: UsageBasedPricingTerm;
      validityTerm?: undefined;
      variablePaymentTerm?: undefined;
      netPaymentTerm?: undefined;
      commitmentTerm?: undefined;
    }
  | {
      byolPricingTerm?: undefined;
      configurableUpfrontPricingTerm?: undefined;
      fixedUpfrontPricingTerm?: undefined;
      freeTrialPricingTerm?: undefined;
      legalTerm?: undefined;
      paymentScheduleTerm?: undefined;
      recurringPaymentTerm?: undefined;
      renewalTerm?: undefined;
      supportTerm?: undefined;
      usageBasedPricingTerm?: undefined;
      validityTerm: ValidityTerm;
      variablePaymentTerm?: undefined;
      netPaymentTerm?: undefined;
      commitmentTerm?: undefined;
    }
  | {
      byolPricingTerm?: undefined;
      configurableUpfrontPricingTerm?: undefined;
      fixedUpfrontPricingTerm?: undefined;
      freeTrialPricingTerm?: undefined;
      legalTerm?: undefined;
      paymentScheduleTerm?: undefined;
      recurringPaymentTerm?: undefined;
      renewalTerm?: undefined;
      supportTerm?: undefined;
      usageBasedPricingTerm?: undefined;
      validityTerm?: undefined;
      variablePaymentTerm: VariablePaymentTerm;
      netPaymentTerm?: undefined;
      commitmentTerm?: undefined;
    }
  | {
      byolPricingTerm?: undefined;
      configurableUpfrontPricingTerm?: undefined;
      fixedUpfrontPricingTerm?: undefined;
      freeTrialPricingTerm?: undefined;
      legalTerm?: undefined;
      paymentScheduleTerm?: undefined;
      recurringPaymentTerm?: undefined;
      renewalTerm?: undefined;
      supportTerm?: undefined;
      usageBasedPricingTerm?: undefined;
      validityTerm?: undefined;
      variablePaymentTerm?: undefined;
      netPaymentTerm: NetPaymentTerm;
      commitmentTerm?: undefined;
    }
  | {
      byolPricingTerm?: undefined;
      configurableUpfrontPricingTerm?: undefined;
      fixedUpfrontPricingTerm?: undefined;
      freeTrialPricingTerm?: undefined;
      legalTerm?: undefined;
      paymentScheduleTerm?: undefined;
      recurringPaymentTerm?: undefined;
      renewalTerm?: undefined;
      supportTerm?: undefined;
      usageBasedPricingTerm?: undefined;
      validityTerm?: undefined;
      variablePaymentTerm?: undefined;
      netPaymentTerm?: undefined;
      commitmentTerm: CommitmentTerm;
    };
export type OfferTermsList = OfferTerm[];
export interface GetOfferTermsOutput {
  locale?: string | undefined;
  offerTerms: OfferTerm[];
  nextToken?: string | undefined;
}
export type PrincipalOfferId = string;
export interface GetPrincipalOfferInput {
  locale?: string | undefined;
  principalOfferId: string;
}
export interface GetPrincipalOfferOutput {
  locale?: string | undefined;
  principalOfferId: string;
  catalog: string;
  principalOfferName?: string | undefined;
  availableFromTime?: Date | undefined;
  expirationTime?: Date | undefined;
  sellerOfRecord: SellerInformation;
  agreementProposalId: string;
  badges: PurchaseOptionBadge[];
}
export interface GetPrincipalOfferTermsInput {
  locale?: string | undefined;
  principalOfferId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface DiscountProduct {
  id: string;
  productName: string;
}
export type ProductList = DiscountProduct[];
export interface DiscountAppliesTo {
  products: DiscountProduct[];
}
export interface DimensionDiscount {
  dimensionKey: string;
  displayName: string;
  discountPercentage: string;
}
export type DimensionDiscountList = DimensionDiscount[];
export type PriceProtection = "Enabled" | "Disabled" | (string & {});
export interface DiscountRule {
  appliesTo: DiscountAppliesTo;
  dimensionDiscounts: DimensionDiscount[];
  priceProtection: PriceProtection;
}
export type DiscountRuleList = DiscountRule[];
export interface DiscountPricingTerm {
  id: string;
  type: TermType;
  discounts: DiscountRule[];
}
export type PrincipalOfferTerm =
  | { discountPricingTerm: DiscountPricingTerm; validityTerm?: undefined; legalTerm?: undefined }
  | { discountPricingTerm?: undefined; validityTerm: ValidityTerm; legalTerm?: undefined }
  | { discountPricingTerm?: undefined; validityTerm?: undefined; legalTerm: LegalTerm };
export type PrincipalOfferTermsList = PrincipalOfferTerm[];
export interface GetPrincipalOfferTermsOutput {
  locale?: string | undefined;
  terms: PrincipalOfferTerm[];
  nextToken?: string | undefined;
}
export interface GetProductInput {
  locale?: string | undefined;
  productId: string;
}
export interface GetProductOutput {
  locale?: string | undefined;
  productId: string;
  catalog: string;
  productName: string;
  manufacturer: SellerInformation;
  deployedOnAws: DeployedOnAwsStatus;
  shortDescription: string;
  longDescription: string;
  logoThumbnailUrl: string;
  fulfillmentOptionSummaries: FulfillmentOptionSummary[];
  categories: Category[];
  highlights: string[];
  promotionalMedia: PromotionalMedia[];
  resources: Resource[];
  sellerEngagements: SellerEngagement[];
  listingId: string;
  purchaseIndicators: PurchaseIndicator[];
}
export interface ListFulfillmentOptionsInput {
  locale?: string | undefined;
  productId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface AmazonMachineImageOperatingSystem {
  operatingSystemFamilyName: string;
  operatingSystemName: string;
  operatingSystemVersion?: string | undefined;
}
export type AmazonMachineImageOperatingSystemList = AmazonMachineImageOperatingSystem[];
export type AmazonMachineImageCidrIpAddressList = string[];
export interface AmazonMachineImageSecurityGroup {
  protocol: string;
  fromPort: number;
  toPort: number;
  cidrIpAddresses: string[];
}
export type AmazonMachineImageSecurityGroupList = AmazonMachineImageSecurityGroup[];
export interface AmazonMachineImageRecommendation {
  instanceType: string;
  securityGroups?: AmazonMachineImageSecurityGroup[] | undefined;
}
export type AmazonMachineImageEbsVolumeTypeList = string[];
export interface AmazonMachineImageEbsVolume {
  volumeTypes: string[];
  iops?: number | undefined;
}
export interface AmazonMachineImageFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionName: string;
  fulfillmentOptionVersion?: string | undefined;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
  operatingSystems: AmazonMachineImageOperatingSystem[];
  recommendation?: AmazonMachineImageRecommendation | undefined;
  releaseNotes?: string | undefined;
  usageInstructions?: string | undefined;
  availableFromTime?: Date | undefined;
  accessUrlTemplate?: string | undefined;
  architecture: string;
  amiAlias?: string | undefined;
  ebsVolume?: AmazonMachineImageEbsVolume | undefined;
  shortDescription?: string | undefined;
}
export interface AwsSupportedService {
  supportedServiceType: string;
  displayName: string;
  description: string;
}
export type AwsSupportedServiceList = AwsSupportedService[];
export type ApiType =
  | "AGENT"
  | "GUARDRAIL"
  | "KNOWLEDGE_BASE"
  | "MCP_SERVER"
  | "OTHER"
  | (string & {});
export type ApiQuickLaunchStatus = "ENABLED" | "DISABLED" | (string & {});
export type ApiEndpointType = "STATIC" | "DYNAMIC" | (string & {});
export type ApiAuthorizationType = "API_KEY" | "OAUTH2" | "PAYMENT_TOKEN" | (string & {});
export type ApiAuthorizationTypeList = ApiAuthorizationType[];
export type ApiIntegrationProtocolType = "A2A" | "MCP" | (string & {});
export interface ApiIntegrationProtocol {
  integrationProtocolType: ApiIntegrationProtocolType;
  usageInstructions: string;
}
export type ApiIntegrationProtocolList = ApiIntegrationProtocol[];
export type ApiEndpointSchemaType = "OPEN_API" | "SMITHY_AST" | (string & {});
export interface ApiEndpointSchema {
  endpointSchemaType: ApiEndpointSchemaType;
  schemaUrl: string;
}
export type ApiEndpointSchemaList = ApiEndpointSchema[];
export interface ApiEndpointUrlParameter {
  name: string;
  description?: string | undefined;
  defaultValue?: string | undefined;
}
export type ApiEndpointUrlParameterList = ApiEndpointUrlParameter[];
export interface ApiEndpoint {
  name?: string | undefined;
  endpointType?: ApiEndpointType | undefined;
  endpointUrl?: string | undefined;
  description?: string | undefined;
  authorizationTypes?: ApiAuthorizationType[] | undefined;
  integrationProtocols?: ApiIntegrationProtocol[] | undefined;
  schemas?: ApiEndpointSchema[] | undefined;
  endpointUrlParameters?: ApiEndpointUrlParameter[] | undefined;
  estimatedCostDescription?: string | undefined;
}
export type ApiEndpointList = ApiEndpoint[];
export interface ApiRegistrationWithSellerConfiguration {
  fulfillmentUrl: string;
}
export type ApiPaymentProtocol = "X402" | (string & {});
export type ApiPaymentProtocolList = ApiPaymentProtocol[];
export interface ApiJwksKeySource {
  jwksUri: string;
}
export type KmsAliasArn = string;
export type IamRoleArn = string;
export interface ApiKmsKeySource {
  aliasArn: string;
  roleArn: string;
}
export type ApiPublicKeySource =
  | { jwksKeySource: ApiJwksKeySource; kmsKeySource?: undefined }
  | { jwksKeySource?: undefined; kmsKeySource: ApiKmsKeySource };
export interface ApiAgenticCommerceConfiguration {
  paymentProtocols: ApiPaymentProtocol[];
  publicKeySource: ApiPublicKeySource;
}
export type ApiAccessConfiguration =
  | { registrationWithSeller: ApiRegistrationWithSellerConfiguration; agenticCommerce?: undefined }
  | { registrationWithSeller?: undefined; agenticCommerce: ApiAgenticCommerceConfiguration };
export type ApiAccessConfigurationList = ApiAccessConfiguration[];
export interface ApiFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
  usageInstructions?: string | undefined;
  awsSupportedServices: AwsSupportedService[];
  availableFromTime?: Date | undefined;
  apiType?: ApiType | undefined;
  quickLaunch?: ApiQuickLaunchStatus | undefined;
  endpoints: ApiEndpoint[];
  accessModels: ApiAccessConfiguration[];
}
export interface CloudFormationFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionName: string;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
  fulfillmentOptionVersion?: string | undefined;
  releaseNotes?: string | undefined;
  usageInstructions?: string | undefined;
  availableFromTime?: Date | undefined;
  architectureDiagramUrl?: string | undefined;
  deploymentTemplateUrl?: string | undefined;
  shortDescription?: string | undefined;
  longDescription?: string | undefined;
}
export interface ContainerOperatingSystem {
  operatingSystemFamilyName: string;
  operatingSystemName: string;
}
export type ContainerOperatingSystemList = ContainerOperatingSystem[];
export interface ContainerFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionName: string;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
  fulfillmentOptionVersion?: string | undefined;
  operatingSystems?: ContainerOperatingSystem[] | undefined;
  awsSupportedServices?: AwsSupportedService[] | undefined;
  releaseNotes?: string | undefined;
  usageInstructions?: string | undefined;
}
export interface HelmOperatingSystem {
  operatingSystemFamilyName: string;
  operatingSystemName: string;
}
export type HelmOperatingSystemList = HelmOperatingSystem[];
export interface HelmFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionName: string;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
  fulfillmentOptionVersion?: string | undefined;
  operatingSystems?: HelmOperatingSystem[] | undefined;
  releaseNotes?: string | undefined;
  awsSupportedServices?: AwsSupportedService[] | undefined;
  usageInstructions?: string | undefined;
}
export interface EksAddOnOperatingSystem {
  operatingSystemFamilyName: string;
  operatingSystemName: string;
}
export type EksAddOnOperatingSystemList = EksAddOnOperatingSystem[];
export interface EksAddOnFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionName: string;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
  fulfillmentOptionVersion?: string | undefined;
  operatingSystems?: EksAddOnOperatingSystem[] | undefined;
  releaseNotes?: string | undefined;
  usageInstructions?: string | undefined;
  awsSupportedServices?: AwsSupportedService[] | undefined;
}
export interface Ec2ImageBuilderComponentFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionName: string;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
  fulfillmentOptionVersion?: string | undefined;
  operatingSystems?: ContainerOperatingSystem[] | undefined;
  awsSupportedServices?: AwsSupportedService[] | undefined;
  releaseNotes?: string | undefined;
  usageInstructions?: string | undefined;
}
export interface DataArtifact {
  description?: string | undefined;
  resourceArn?: string | undefined;
  resourceType: string;
  dataClassification: string;
}
export type DataArtifactList = DataArtifact[];
export interface DataExchangeFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
  dataArtifacts?: DataArtifact[] | undefined;
}
export interface ProfessionalServicesFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
}
export type SaasQuickLaunchStatus = "ENABLED" | "DISABLED" | (string & {});
export interface SaasCloudFormationDeploymentTemplate {
  templateName: string;
  description?: string | undefined;
  defaultStackName: string;
  templateUrl: string;
  iamPolicy: string;
}
export type SaasDeploymentTemplate = {
  cloudFormationDeploymentTemplate: SaasCloudFormationDeploymentTemplate;
};
export type SaasDeploymentTemplateList = SaasDeploymentTemplate[];
export interface SaasFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
  fulfillmentUrl?: string | undefined;
  usageInstructions?: string | undefined;
  availableFromTime?: Date | undefined;
  launchUrl?: string | undefined;
  quickLaunch: SaasQuickLaunchStatus;
  deploymentTemplates: SaasDeploymentTemplate[];
}
export interface SageMakerAlgorithmRecommendation {
  recommendedBatchTransformInstanceType: string;
  recommendedRealtimeInferenceInstanceType?: string | undefined;
  recommendedTrainingInstanceType: string;
}
export interface SageMakerAlgorithmFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
  fulfillmentOptionVersion?: string | undefined;
  releaseNotes?: string | undefined;
  usageInstructions?: string | undefined;
  recommendation?: SageMakerAlgorithmRecommendation | undefined;
}
export interface SageMakerModelRecommendation {
  recommendedBatchTransformInstanceType: string;
  recommendedRealtimeInferenceInstanceType?: string | undefined;
}
export type SageMakerModelContentTypeList = string[];
export type SageMakerModelResponseMimeTypeList = string[];
export interface SageMakerModelFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
  fulfillmentOptionVersion?: string | undefined;
  releaseNotes?: string | undefined;
  usageInstructions?: string | undefined;
  recommendation?: SageMakerModelRecommendation | undefined;
  supportedContentTypes?: string[] | undefined;
  supportedResponseMimeTypes?: string[] | undefined;
}
export interface RtbModuleFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
  usageInstructions?: string | undefined;
  fulfillmentUrl?: string | undefined;
}
export interface EcrPublicFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
  usageInstructions?: string | undefined;
  fulfillmentUrl?: string | undefined;
}
export interface DataAsAServiceFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
  usageInstructions?: string | undefined;
  fulfillmentUrl?: string | undefined;
}
export interface AwsVpcSseConnectFulfillmentOption {
  fulfillmentOptionId: string;
  fulfillmentOptionType: FulfillmentOptionType;
  fulfillmentOptionDisplayName: string;
  usageInstructions?: string | undefined;
  fulfillmentUrl?: string | undefined;
}
export type FulfillmentOption =
  | {
      amazonMachineImageFulfillmentOption: AmazonMachineImageFulfillmentOption;
      apiFulfillmentOption?: undefined;
      cloudFormationFulfillmentOption?: undefined;
      containerFulfillmentOption?: undefined;
      helmFulfillmentOption?: undefined;
      eksAddOnFulfillmentOption?: undefined;
      ec2ImageBuilderComponentFulfillmentOption?: undefined;
      dataExchangeFulfillmentOption?: undefined;
      professionalServicesFulfillmentOption?: undefined;
      saasFulfillmentOption?: undefined;
      sageMakerAlgorithmFulfillmentOption?: undefined;
      sageMakerModelFulfillmentOption?: undefined;
      rtbModuleFulfillmentOption?: undefined;
      ecrPublicFulfillmentOption?: undefined;
      dataAsAServiceFulfillmentOption?: undefined;
      awsVpcSseConnectFulfillmentOption?: undefined;
    }
  | {
      amazonMachineImageFulfillmentOption?: undefined;
      apiFulfillmentOption: ApiFulfillmentOption;
      cloudFormationFulfillmentOption?: undefined;
      containerFulfillmentOption?: undefined;
      helmFulfillmentOption?: undefined;
      eksAddOnFulfillmentOption?: undefined;
      ec2ImageBuilderComponentFulfillmentOption?: undefined;
      dataExchangeFulfillmentOption?: undefined;
      professionalServicesFulfillmentOption?: undefined;
      saasFulfillmentOption?: undefined;
      sageMakerAlgorithmFulfillmentOption?: undefined;
      sageMakerModelFulfillmentOption?: undefined;
      rtbModuleFulfillmentOption?: undefined;
      ecrPublicFulfillmentOption?: undefined;
      dataAsAServiceFulfillmentOption?: undefined;
      awsVpcSseConnectFulfillmentOption?: undefined;
    }
  | {
      amazonMachineImageFulfillmentOption?: undefined;
      apiFulfillmentOption?: undefined;
      cloudFormationFulfillmentOption: CloudFormationFulfillmentOption;
      containerFulfillmentOption?: undefined;
      helmFulfillmentOption?: undefined;
      eksAddOnFulfillmentOption?: undefined;
      ec2ImageBuilderComponentFulfillmentOption?: undefined;
      dataExchangeFulfillmentOption?: undefined;
      professionalServicesFulfillmentOption?: undefined;
      saasFulfillmentOption?: undefined;
      sageMakerAlgorithmFulfillmentOption?: undefined;
      sageMakerModelFulfillmentOption?: undefined;
      rtbModuleFulfillmentOption?: undefined;
      ecrPublicFulfillmentOption?: undefined;
      dataAsAServiceFulfillmentOption?: undefined;
      awsVpcSseConnectFulfillmentOption?: undefined;
    }
  | {
      amazonMachineImageFulfillmentOption?: undefined;
      apiFulfillmentOption?: undefined;
      cloudFormationFulfillmentOption?: undefined;
      containerFulfillmentOption: ContainerFulfillmentOption;
      helmFulfillmentOption?: undefined;
      eksAddOnFulfillmentOption?: undefined;
      ec2ImageBuilderComponentFulfillmentOption?: undefined;
      dataExchangeFulfillmentOption?: undefined;
      professionalServicesFulfillmentOption?: undefined;
      saasFulfillmentOption?: undefined;
      sageMakerAlgorithmFulfillmentOption?: undefined;
      sageMakerModelFulfillmentOption?: undefined;
      rtbModuleFulfillmentOption?: undefined;
      ecrPublicFulfillmentOption?: undefined;
      dataAsAServiceFulfillmentOption?: undefined;
      awsVpcSseConnectFulfillmentOption?: undefined;
    }
  | {
      amazonMachineImageFulfillmentOption?: undefined;
      apiFulfillmentOption?: undefined;
      cloudFormationFulfillmentOption?: undefined;
      containerFulfillmentOption?: undefined;
      helmFulfillmentOption: HelmFulfillmentOption;
      eksAddOnFulfillmentOption?: undefined;
      ec2ImageBuilderComponentFulfillmentOption?: undefined;
      dataExchangeFulfillmentOption?: undefined;
      professionalServicesFulfillmentOption?: undefined;
      saasFulfillmentOption?: undefined;
      sageMakerAlgorithmFulfillmentOption?: undefined;
      sageMakerModelFulfillmentOption?: undefined;
      rtbModuleFulfillmentOption?: undefined;
      ecrPublicFulfillmentOption?: undefined;
      dataAsAServiceFulfillmentOption?: undefined;
      awsVpcSseConnectFulfillmentOption?: undefined;
    }
  | {
      amazonMachineImageFulfillmentOption?: undefined;
      apiFulfillmentOption?: undefined;
      cloudFormationFulfillmentOption?: undefined;
      containerFulfillmentOption?: undefined;
      helmFulfillmentOption?: undefined;
      eksAddOnFulfillmentOption: EksAddOnFulfillmentOption;
      ec2ImageBuilderComponentFulfillmentOption?: undefined;
      dataExchangeFulfillmentOption?: undefined;
      professionalServicesFulfillmentOption?: undefined;
      saasFulfillmentOption?: undefined;
      sageMakerAlgorithmFulfillmentOption?: undefined;
      sageMakerModelFulfillmentOption?: undefined;
      rtbModuleFulfillmentOption?: undefined;
      ecrPublicFulfillmentOption?: undefined;
      dataAsAServiceFulfillmentOption?: undefined;
      awsVpcSseConnectFulfillmentOption?: undefined;
    }
  | {
      amazonMachineImageFulfillmentOption?: undefined;
      apiFulfillmentOption?: undefined;
      cloudFormationFulfillmentOption?: undefined;
      containerFulfillmentOption?: undefined;
      helmFulfillmentOption?: undefined;
      eksAddOnFulfillmentOption?: undefined;
      ec2ImageBuilderComponentFulfillmentOption: Ec2ImageBuilderComponentFulfillmentOption;
      dataExchangeFulfillmentOption?: undefined;
      professionalServicesFulfillmentOption?: undefined;
      saasFulfillmentOption?: undefined;
      sageMakerAlgorithmFulfillmentOption?: undefined;
      sageMakerModelFulfillmentOption?: undefined;
      rtbModuleFulfillmentOption?: undefined;
      ecrPublicFulfillmentOption?: undefined;
      dataAsAServiceFulfillmentOption?: undefined;
      awsVpcSseConnectFulfillmentOption?: undefined;
    }
  | {
      amazonMachineImageFulfillmentOption?: undefined;
      apiFulfillmentOption?: undefined;
      cloudFormationFulfillmentOption?: undefined;
      containerFulfillmentOption?: undefined;
      helmFulfillmentOption?: undefined;
      eksAddOnFulfillmentOption?: undefined;
      ec2ImageBuilderComponentFulfillmentOption?: undefined;
      dataExchangeFulfillmentOption: DataExchangeFulfillmentOption;
      professionalServicesFulfillmentOption?: undefined;
      saasFulfillmentOption?: undefined;
      sageMakerAlgorithmFulfillmentOption?: undefined;
      sageMakerModelFulfillmentOption?: undefined;
      rtbModuleFulfillmentOption?: undefined;
      ecrPublicFulfillmentOption?: undefined;
      dataAsAServiceFulfillmentOption?: undefined;
      awsVpcSseConnectFulfillmentOption?: undefined;
    }
  | {
      amazonMachineImageFulfillmentOption?: undefined;
      apiFulfillmentOption?: undefined;
      cloudFormationFulfillmentOption?: undefined;
      containerFulfillmentOption?: undefined;
      helmFulfillmentOption?: undefined;
      eksAddOnFulfillmentOption?: undefined;
      ec2ImageBuilderComponentFulfillmentOption?: undefined;
      dataExchangeFulfillmentOption?: undefined;
      professionalServicesFulfillmentOption: ProfessionalServicesFulfillmentOption;
      saasFulfillmentOption?: undefined;
      sageMakerAlgorithmFulfillmentOption?: undefined;
      sageMakerModelFulfillmentOption?: undefined;
      rtbModuleFulfillmentOption?: undefined;
      ecrPublicFulfillmentOption?: undefined;
      dataAsAServiceFulfillmentOption?: undefined;
      awsVpcSseConnectFulfillmentOption?: undefined;
    }
  | {
      amazonMachineImageFulfillmentOption?: undefined;
      apiFulfillmentOption?: undefined;
      cloudFormationFulfillmentOption?: undefined;
      containerFulfillmentOption?: undefined;
      helmFulfillmentOption?: undefined;
      eksAddOnFulfillmentOption?: undefined;
      ec2ImageBuilderComponentFulfillmentOption?: undefined;
      dataExchangeFulfillmentOption?: undefined;
      professionalServicesFulfillmentOption?: undefined;
      saasFulfillmentOption: SaasFulfillmentOption;
      sageMakerAlgorithmFulfillmentOption?: undefined;
      sageMakerModelFulfillmentOption?: undefined;
      rtbModuleFulfillmentOption?: undefined;
      ecrPublicFulfillmentOption?: undefined;
      dataAsAServiceFulfillmentOption?: undefined;
      awsVpcSseConnectFulfillmentOption?: undefined;
    }
  | {
      amazonMachineImageFulfillmentOption?: undefined;
      apiFulfillmentOption?: undefined;
      cloudFormationFulfillmentOption?: undefined;
      containerFulfillmentOption?: undefined;
      helmFulfillmentOption?: undefined;
      eksAddOnFulfillmentOption?: undefined;
      ec2ImageBuilderComponentFulfillmentOption?: undefined;
      dataExchangeFulfillmentOption?: undefined;
      professionalServicesFulfillmentOption?: undefined;
      saasFulfillmentOption?: undefined;
      sageMakerAlgorithmFulfillmentOption: SageMakerAlgorithmFulfillmentOption;
      sageMakerModelFulfillmentOption?: undefined;
      rtbModuleFulfillmentOption?: undefined;
      ecrPublicFulfillmentOption?: undefined;
      dataAsAServiceFulfillmentOption?: undefined;
      awsVpcSseConnectFulfillmentOption?: undefined;
    }
  | {
      amazonMachineImageFulfillmentOption?: undefined;
      apiFulfillmentOption?: undefined;
      cloudFormationFulfillmentOption?: undefined;
      containerFulfillmentOption?: undefined;
      helmFulfillmentOption?: undefined;
      eksAddOnFulfillmentOption?: undefined;
      ec2ImageBuilderComponentFulfillmentOption?: undefined;
      dataExchangeFulfillmentOption?: undefined;
      professionalServicesFulfillmentOption?: undefined;
      saasFulfillmentOption?: undefined;
      sageMakerAlgorithmFulfillmentOption?: undefined;
      sageMakerModelFulfillmentOption: SageMakerModelFulfillmentOption;
      rtbModuleFulfillmentOption?: undefined;
      ecrPublicFulfillmentOption?: undefined;
      dataAsAServiceFulfillmentOption?: undefined;
      awsVpcSseConnectFulfillmentOption?: undefined;
    }
  | {
      amazonMachineImageFulfillmentOption?: undefined;
      apiFulfillmentOption?: undefined;
      cloudFormationFulfillmentOption?: undefined;
      containerFulfillmentOption?: undefined;
      helmFulfillmentOption?: undefined;
      eksAddOnFulfillmentOption?: undefined;
      ec2ImageBuilderComponentFulfillmentOption?: undefined;
      dataExchangeFulfillmentOption?: undefined;
      professionalServicesFulfillmentOption?: undefined;
      saasFulfillmentOption?: undefined;
      sageMakerAlgorithmFulfillmentOption?: undefined;
      sageMakerModelFulfillmentOption?: undefined;
      rtbModuleFulfillmentOption: RtbModuleFulfillmentOption;
      ecrPublicFulfillmentOption?: undefined;
      dataAsAServiceFulfillmentOption?: undefined;
      awsVpcSseConnectFulfillmentOption?: undefined;
    }
  | {
      amazonMachineImageFulfillmentOption?: undefined;
      apiFulfillmentOption?: undefined;
      cloudFormationFulfillmentOption?: undefined;
      containerFulfillmentOption?: undefined;
      helmFulfillmentOption?: undefined;
      eksAddOnFulfillmentOption?: undefined;
      ec2ImageBuilderComponentFulfillmentOption?: undefined;
      dataExchangeFulfillmentOption?: undefined;
      professionalServicesFulfillmentOption?: undefined;
      saasFulfillmentOption?: undefined;
      sageMakerAlgorithmFulfillmentOption?: undefined;
      sageMakerModelFulfillmentOption?: undefined;
      rtbModuleFulfillmentOption?: undefined;
      ecrPublicFulfillmentOption: EcrPublicFulfillmentOption;
      dataAsAServiceFulfillmentOption?: undefined;
      awsVpcSseConnectFulfillmentOption?: undefined;
    }
  | {
      amazonMachineImageFulfillmentOption?: undefined;
      apiFulfillmentOption?: undefined;
      cloudFormationFulfillmentOption?: undefined;
      containerFulfillmentOption?: undefined;
      helmFulfillmentOption?: undefined;
      eksAddOnFulfillmentOption?: undefined;
      ec2ImageBuilderComponentFulfillmentOption?: undefined;
      dataExchangeFulfillmentOption?: undefined;
      professionalServicesFulfillmentOption?: undefined;
      saasFulfillmentOption?: undefined;
      sageMakerAlgorithmFulfillmentOption?: undefined;
      sageMakerModelFulfillmentOption?: undefined;
      rtbModuleFulfillmentOption?: undefined;
      ecrPublicFulfillmentOption?: undefined;
      dataAsAServiceFulfillmentOption: DataAsAServiceFulfillmentOption;
      awsVpcSseConnectFulfillmentOption?: undefined;
    }
  | {
      amazonMachineImageFulfillmentOption?: undefined;
      apiFulfillmentOption?: undefined;
      cloudFormationFulfillmentOption?: undefined;
      containerFulfillmentOption?: undefined;
      helmFulfillmentOption?: undefined;
      eksAddOnFulfillmentOption?: undefined;
      ec2ImageBuilderComponentFulfillmentOption?: undefined;
      dataExchangeFulfillmentOption?: undefined;
      professionalServicesFulfillmentOption?: undefined;
      saasFulfillmentOption?: undefined;
      sageMakerAlgorithmFulfillmentOption?: undefined;
      sageMakerModelFulfillmentOption?: undefined;
      rtbModuleFulfillmentOption?: undefined;
      ecrPublicFulfillmentOption?: undefined;
      dataAsAServiceFulfillmentOption?: undefined;
      awsVpcSseConnectFulfillmentOption: AwsVpcSseConnectFulfillmentOption;
    };
export type FulfillmentOptionsList = FulfillmentOption[];
export interface ListFulfillmentOptionsOutput {
  locale?: string | undefined;
  fulfillmentOptions: FulfillmentOption[];
  nextToken?: string | undefined;
}
export type ListingAttributeType =
  | "CASE_STUDY"
  | "SPECIALIZATION_DETAIL"
  | "TRUST_CENTER_SOURCE"
  | "TRUST_CENTER_CERTIFICATION"
  | "TRUST_CENTER_DOCUMENT"
  | "TRUST_CENTER_CONTROL"
  | "TRUST_CENTER_FAQ"
  | "TRUST_CENTER_UPDATE"
  | (string & {});
export type ListingAttributeTypeList = ListingAttributeType[];
export type MaxResults = number;
export interface ListListingAttributesInput {
  locale?: string | undefined;
  listingId: string;
  attributeTypes: ListingAttributeType[];
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type CaseStudyId = string;
export interface EngagementDates {
  startDate: Date;
  completionDate?: Date | undefined;
}
export type CaseStudyResourceType = "CASE_STUDY_WEBSITE" | (string & {});
export interface CaseStudyResource {
  contentType: ResourceContentType;
  value: string;
  displayName?: string | undefined;
  resourceType: CaseStudyResourceType;
}
export type CaseStudyResourceList = CaseStudyResource[];
export interface CaseStudy {
  caseStudyId: string;
  caseStudyName: string;
  shortDescription: string;
  engagementDates?: EngagementDates | undefined;
  challenge?: string | undefined;
  resolution?: string | undefined;
  implementationApproach?: string | undefined;
  outcome?: string | undefined;
  resources?: CaseStudyResource[] | undefined;
}
export type SpecializationId = string;
export type SpecializationType = "USE_CASE" | "INDUSTRY" | "SERVICES" | (string & {});
export interface SpecializationTypeDetail {
  specializationType: SpecializationType;
  displayName: string;
}
export type SpecializationTypeList = SpecializationTypeDetail[];
export type CaseStudyIdList = string[];
export interface Specialization {
  specializationId: string;
  specializationName: string;
  description?: string | undefined;
  specializationTypes: SpecializationTypeDetail[];
  caseStudyIds?: string[] | undefined;
}
export interface SpecializationCategory {
  specializationCategoryId: string;
  specializationCategoryName: string;
  parentSpecializationId: string;
}
export type SpecializationDetail =
  | { specialization: Specialization; specializationCategory?: undefined }
  | { specialization?: undefined; specializationCategory: SpecializationCategory };
export type TrustCenterProvider = "DRATA" | "VANTA" | "OTHER" | (string & {});
export interface TrustCenterSource {
  contentType: ResourceContentType;
  value: string;
  displayName?: string | undefined;
  provider: TrustCenterProvider;
}
export interface TrustCenterCertificationAttribute {
  certificationType: string;
  displayName: string;
  logoUrl: string;
}
export type TrustCenterDocumentAccessType = "DOWNLOAD" | "VIEW" | "REQUEST_ACCESS" | (string & {});
export interface TrustCenterDocumentAttribute {
  contentType: ResourceContentType;
  value: string;
  displayName?: string | undefined;
  subjectArea?: string | undefined;
  accessType: TrustCenterDocumentAccessType;
}
export type TrustCenterControlDomain = "SECURITY" | "AI_GOVERNANCE" | "RESILIENCE" | (string & {});
export type TrustCenterControlDomainList = TrustCenterControlDomain[];
export interface TrustCenterControl {
  name: string;
  description?: string | undefined;
  domains: TrustCenterControlDomain[];
}
export interface TrustCenterFaqAttribute {
  question: string;
  answer: string;
  subjectArea?: string | undefined;
}
export interface TrustCenterUpdateAttribute {
  title: string;
  description: string;
  publishedTime: Date;
}
export type ListingAttributeResults =
  | {
      caseStudy: CaseStudy;
      specializationDetail?: undefined;
      trustCenterSource?: undefined;
      trustCenterCertification?: undefined;
      trustCenterDocument?: undefined;
      trustCenterControl?: undefined;
      trustCenterFaq?: undefined;
      trustCenterUpdate?: undefined;
    }
  | {
      caseStudy?: undefined;
      specializationDetail: SpecializationDetail;
      trustCenterSource?: undefined;
      trustCenterCertification?: undefined;
      trustCenterDocument?: undefined;
      trustCenterControl?: undefined;
      trustCenterFaq?: undefined;
      trustCenterUpdate?: undefined;
    }
  | {
      caseStudy?: undefined;
      specializationDetail?: undefined;
      trustCenterSource: TrustCenterSource;
      trustCenterCertification?: undefined;
      trustCenterDocument?: undefined;
      trustCenterControl?: undefined;
      trustCenterFaq?: undefined;
      trustCenterUpdate?: undefined;
    }
  | {
      caseStudy?: undefined;
      specializationDetail?: undefined;
      trustCenterSource?: undefined;
      trustCenterCertification: TrustCenterCertificationAttribute;
      trustCenterDocument?: undefined;
      trustCenterControl?: undefined;
      trustCenterFaq?: undefined;
      trustCenterUpdate?: undefined;
    }
  | {
      caseStudy?: undefined;
      specializationDetail?: undefined;
      trustCenterSource?: undefined;
      trustCenterCertification?: undefined;
      trustCenterDocument: TrustCenterDocumentAttribute;
      trustCenterControl?: undefined;
      trustCenterFaq?: undefined;
      trustCenterUpdate?: undefined;
    }
  | {
      caseStudy?: undefined;
      specializationDetail?: undefined;
      trustCenterSource?: undefined;
      trustCenterCertification?: undefined;
      trustCenterDocument?: undefined;
      trustCenterControl: TrustCenterControl;
      trustCenterFaq?: undefined;
      trustCenterUpdate?: undefined;
    }
  | {
      caseStudy?: undefined;
      specializationDetail?: undefined;
      trustCenterSource?: undefined;
      trustCenterCertification?: undefined;
      trustCenterDocument?: undefined;
      trustCenterControl?: undefined;
      trustCenterFaq: TrustCenterFaqAttribute;
      trustCenterUpdate?: undefined;
    }
  | {
      caseStudy?: undefined;
      specializationDetail?: undefined;
      trustCenterSource?: undefined;
      trustCenterCertification?: undefined;
      trustCenterDocument?: undefined;
      trustCenterControl?: undefined;
      trustCenterFaq?: undefined;
      trustCenterUpdate: TrustCenterUpdateAttribute;
    };
export type ListingAttributeResultsList = ListingAttributeResults[];
export interface ListListingAttributesOutput {
  locale?: string | undefined;
  listingAttributes: ListingAttributeResults[];
  nextToken?: string | undefined;
}
export type PurchaseOptionFilterType =
  | "PRODUCT_ID"
  | "SELLER_OF_RECORD_PROFILE_ID"
  | "PURCHASE_OPTION_TYPE"
  | "VISIBILITY_SCOPE"
  | "AVAILABILITY_STATUS"
  | (string & {});
export type PurchaseOptionFilterValue = string;
export type PurchaseOptionFilterValueList = string[];
export interface PurchaseOptionFilter {
  filterType: PurchaseOptionFilterType;
  filterValues: string[];
}
export type PurchaseOptionFilterList = PurchaseOptionFilter[];
export interface ListPurchaseOptionsInput {
  locale?: string | undefined;
  filters?: PurchaseOptionFilter[] | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type PurchaseOptionType = "OFFER" | "OFFERSET" | "PRINCIPAL_OFFER" | (string & {});
export interface PurchaseOptionAssociatedEntity {
  product: ProductInformation;
  offer: OfferInformation;
  offerSet?: OfferSetInformation | undefined;
}
export type PurchaseOptionAssociatedEntityList = PurchaseOptionAssociatedEntity[];
export interface PurchaseOptionSummary {
  purchaseOptionId: string;
  catalog: string;
  purchaseOptionType: PurchaseOptionType;
  purchaseOptionName?: string | undefined;
  availableFromTime?: Date | undefined;
  expirationTime?: Date | undefined;
  sellerOfRecord: SellerInformation;
  badges?: PurchaseOptionBadge[] | undefined;
  associatedEntities: PurchaseOptionAssociatedEntity[];
}
export type PurchaseOptionSummaryList = PurchaseOptionSummary[];
export interface ListPurchaseOptionsOutput {
  purchaseOptions?: PurchaseOptionSummary[] | undefined;
  nextToken?: string | undefined;
}
export type SearchText = string;
export type SearchFilterType =
  | "MIN_AVERAGE_CUSTOMER_RATING"
  | "MAX_AVERAGE_CUSTOMER_RATING"
  | "CATEGORY"
  | "PUBLISHER"
  | "FULFILLMENT_OPTION_TYPE"
  | "PRICING_MODEL"
  | "PRICING_UNIT"
  | "DEPLOYED_ON_AWS"
  | "NUMBER_OF_PRODUCTS"
  | "CERTIFICATES"
  | "PRODUCT_ID"
  | "SPECIALIZATION"
  | "SPECIALIZATION_CATEGORY"
  | "SELLER_ENGAGEMENT"
  | "PAYMENT_PROTOCOL"
  | "TRUST_CENTER"
  | (string & {});
export type SearchFilterValue = string;
export type SearchFilterValueList = string[];
export interface SearchFilter {
  filterType: SearchFilterType;
  filterValues: string[];
}
export type SearchFilterList = SearchFilter[];
export type SearchFacetType =
  | "AVERAGE_CUSTOMER_RATING"
  | "CATEGORY"
  | "PUBLISHER"
  | "FULFILLMENT_OPTION_TYPE"
  | "PRICING_MODEL"
  | "PRICING_UNIT"
  | "DEPLOYED_ON_AWS"
  | "NUMBER_OF_PRODUCTS"
  | "CERTIFICATES"
  | "SPECIALIZATION"
  | "SPECIALIZATION_CATEGORY"
  | "SELLER_ENGAGEMENT"
  | "PAYMENT_PROTOCOL"
  | "TRUST_CENTER"
  | (string & {});
export type FacetTypeList = SearchFacetType[];
export interface SearchFacetsInput {
  locale?: string | undefined;
  searchText?: string | undefined;
  filters?: SearchFilter[] | undefined;
  facetTypes?: SearchFacetType[] | undefined;
  nextToken?: string | undefined;
}
export interface ListingFacet {
  value: string;
  displayName: string;
  parent?: string | undefined;
  count: number;
}
export type ListingFacetList = ListingFacet[];
export type TypeToFacetMap = { [key in SearchFacetType]?: ListingFacet[] | undefined };
export interface SearchFacetsOutput {
  totalResults: number;
  listingFacets: { [key: string]: ListingFacet[] | undefined };
  nextToken?: string | undefined;
}
export type SearchListingsSortBy = "RELEVANCE" | "AVERAGE_CUSTOMER_RATING" | (string & {});
export type SearchListingsSortOrder = "DESCENDING" | "ASCENDING" | (string & {});
export interface SearchListingsInput {
  locale?: string | undefined;
  searchText?: string | undefined;
  filters?: SearchFilter[] | undefined;
  maxResults?: number | undefined;
  sortBy?: SearchListingsSortBy | undefined;
  sortOrder?: SearchListingsSortOrder | undefined;
  nextToken?: string | undefined;
}
export interface ListingSummaryAssociatedEntity {
  product?: ProductInformation | undefined;
}
export type ListingSummaryAssociatedEntityList = ListingSummaryAssociatedEntity[];
export interface TrustCenterSourceSummary {
  contentType: ResourceContentType;
  value: string;
  displayName?: string | undefined;
  provider: TrustCenterProvider;
}
export type TrustCenterSourceSummaryList = TrustCenterSourceSummary[];
export interface TrustCenterCertificationSummary {
  certificationType: string;
  displayName: string;
  logoUrl: string;
}
export type TrustCenterCertificationSummaryList = TrustCenterCertificationSummary[];
export interface TrustCenterSummary {
  sourceSummaries: TrustCenterSourceSummary[];
  certificationSummaries: TrustCenterCertificationSummary[];
  totalCertificationCount: number;
}
export interface CaseStudiesSummary {
  caseStudyCount: number;
}
export interface UseCaseInformation {
  displayName: string;
  value: string;
}
export interface UseCaseSummaryEntry {
  useCase: UseCaseInformation;
}
export type UseCaseSummaryList = UseCaseSummaryEntry[];
export interface UseCaseSummary {
  useCases: UseCaseSummaryEntry[];
}
export type PaymentProtocolType = "X402" | (string & {});
export interface PaymentProtocol {
  paymentProtocolType: PaymentProtocolType;
  displayName: string;
}
export type PaymentProtocolList = PaymentProtocol[];
export interface ListingSummary {
  listingId: string;
  listingName: string;
  publisher: SellerInformation;
  fulfillmentOptionSummaries: FulfillmentOptionSummary[];
  catalog: string;
  shortDescription: string;
  logoThumbnailUrl: string;
  categories: Category[];
  badges: ListingBadge[];
  reviewSummary: ReviewSummary;
  pricingModels: PricingModel[];
  pricingUnits: PricingUnit[];
  associatedEntities: ListingSummaryAssociatedEntity[];
  trustCenterSummary?: TrustCenterSummary | undefined;
  caseStudiesSummary?: CaseStudiesSummary | undefined;
  useCaseSummary?: UseCaseSummary | undefined;
  sellerEngagements?: SellerEngagement[] | undefined;
  paymentProtocols?: PaymentProtocol[] | undefined;
}
export type ListingSummaryList = ListingSummary[];
export interface SearchListingsOutput {
  totalResults: number;
  listingSummaries: ListingSummary[];
  nextToken?: string | undefined;
}
export type ExceptionMessage = string;
export type ValidationExceptionReason =
  | "INVALID_PAGINATION_TOKEN"
  | "MALFORMED_REQUEST_PARAMETERS"
  | "PAGINATION_LIMIT_EXCEEDED"
  | (string & {});
export type BatchGetOfferError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves multiple offers in one call. The operation returns partial results: the offers that were found are in `offers`, and failures for individual offer IDs are in `errors`. An empty `errors` list means that every requested offer was returned.
 */
export const batchGetOffer: API.OperationMethod<
  BatchGetOfferInput & RegionInput,
  BatchGetOfferOutput,
  BatchGetOfferError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(482, __c15, 2) as any as S.Schema<BatchGetOfferInput>,
  output: __S(484, __c15, 4) as any as S.Schema<BatchGetOfferOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetOffer",
  telemetry: TELEMETRY,
  span: "BatchGetOffer",
}));

export type BatchGetProductError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves multiple products in one call. The operation returns partial results: the products that were found are in `products`, and failures for individual product IDs are in `errors`. An empty `errors` list means that every requested product was returned.
 */
export const batchGetProduct: API.OperationMethod<
  BatchGetProductInput & RegionInput,
  BatchGetProductOutput,
  BatchGetProductError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(738, __c23, 2) as any as S.Schema<BatchGetProductInput>,
  output: __S(740, __c23, 4) as any as S.Schema<BatchGetProductOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetProduct",
  telemetry: TELEMETRY,
  span: "BatchGetProduct",
}));

export type GetListingError =
  | ResourceNotFoundException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Provides details about a listing, such as descriptions, badges, categories, pricing model summaries, reviews, and associated products and offers.
 */
export const getListing: API.OperationMethod<
  GetListingInput & RegionInput,
  GetListingOutput,
  GetListingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c28, 0) as any as S.Schema<GetListingInput>,
  output: __S(902, __c28, 6) as any as S.Schema<GetListingOutput>,
  errors: [ResourceNotFoundException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetListing",
  telemetry: TELEMETRY,
  span: "GetListing",
}));

export type GetOfferError =
  | ResourceNotFoundException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Provides details about an offer, such as the pricing model, seller of record, availability dates, badges, and associated products.
 */
export const getOffer: API.OperationMethod<
  GetOfferInput & RegionInput,
  GetOfferOutput,
  GetOfferError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c31, 0) as any as S.Schema<GetOfferInput>,
  output: __S(677, __c21, 5) as any as S.Schema<GetOfferOutput>,
  errors: [ResourceNotFoundException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOffer",
  telemetry: TELEMETRY,
  span: "GetOffer",
}));

export type GetOfferSetError =
  | ResourceNotFoundException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Provides details about an offer set, which is a bundle of offers across multiple products. Includes the seller, availability dates, buyer notes, and associated product-offer pairs.
 */
export const getOfferSet: API.OperationMethod<
  GetOfferSetInput & RegionInput,
  GetOfferSetOutput,
  GetOfferSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c32, 0) as any as S.Schema<GetOfferSetInput>,
  output: __S(1027, __c32, 3) as any as S.Schema<GetOfferSetOutput>,
  errors: [ResourceNotFoundException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOfferSet",
  telemetry: TELEMETRY,
  span: "GetOfferSet",
}));

export type GetOfferTermsError =
  | ResourceNotFoundException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the terms attached to an offer, such as pricing terms (usage-based, contract, Bring Your Own License (BYOL), free trial), legal terms, payment schedules, validity terms, support terms, and renewal terms. The operation returns results in pages. Use `nextToken` to retrieve the next page.
 */
export const getOfferTerms: API.PaginatedOperationMethod<
  GetOfferTermsInput & RegionInput,
  GetOfferTermsOutput,
  GetOfferTermsError,
  Credentials | HttpClient.HttpClient,
  OfferTerm
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<GetOfferTermsInput>,
  output: __S(39, __c1, 7) as any as S.Schema<GetOfferTermsOutput>,
  errors: [ResourceNotFoundException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOfferTerms",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "offerTerms",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetOfferTerms",
})) as any;

export type GetPrincipalOfferError =
  | ResourceNotFoundException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Provides details about a principal offer, such as the seller of record, availability dates, and badges.
 */
export const getPrincipalOffer: API.OperationMethod<
  GetPrincipalOfferInput & RegionInput,
  GetPrincipalOfferOutput,
  GetPrincipalOfferError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c4, 0) as any as S.Schema<GetPrincipalOfferInput>,
  output: __S(129, __c4, 1) as any as S.Schema<GetPrincipalOfferOutput>,
  errors: [ResourceNotFoundException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPrincipalOffer",
  telemetry: TELEMETRY,
  span: "GetPrincipalOffer",
}));

export type GetPrincipalOfferTermsError =
  | ResourceNotFoundException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the terms attached to a principal offer, such as discount pricing terms, validity terms, and legal terms. The operation returns results in pages. Use `nextToken` to retrieve the next page.
 */
export const getPrincipalOfferTerms: API.PaginatedOperationMethod<
  GetPrincipalOfferTermsInput & RegionInput,
  GetPrincipalOfferTermsOutput,
  GetPrincipalOfferTermsError,
  Credentials | HttpClient.HttpClient,
  PrincipalOfferTerm
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(160, __c5, 0) as any as S.Schema<GetPrincipalOfferTermsInput>,
  output: __S(171, __c5, 11) as any as S.Schema<GetPrincipalOfferTermsOutput>,
  errors: [ResourceNotFoundException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPrincipalOfferTerms",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "terms",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetPrincipalOfferTerms",
})) as any;

export type GetProductError =
  | ResourceNotFoundException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Provides details about a product, such as descriptions, highlights, categories, fulfillment option summaries, promotional media, and seller engagement options.
 */
export const getProduct: API.OperationMethod<
  GetProductInput & RegionInput,
  GetProductOutput,
  GetProductError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c6, 0) as any as S.Schema<GetProductInput>,
  output: __S(768, __c24, 0) as any as S.Schema<GetProductOutput>,
  errors: [ResourceNotFoundException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetProduct",
  telemetry: TELEMETRY,
  span: "GetProduct",
}));

export type ListFulfillmentOptionsError =
  | ResourceNotFoundException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the fulfillment options available for a product, including deployment details such as version information, operating systems, usage instructions, and release notes. The operation returns results in pages. Use `nextToken` to retrieve the next page.
 */
export const listFulfillmentOptions: API.PaginatedOperationMethod<
  ListFulfillmentOptionsInput & RegionInput,
  ListFulfillmentOptionsOutput,
  ListFulfillmentOptionsError,
  Credentials | HttpClient.HttpClient,
  FulfillmentOption
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(224, __c7, 0) as any as S.Schema<ListFulfillmentOptionsInput>,
  output: __S(271, __c8, 15) as any as S.Schema<ListFulfillmentOptionsOutput>,
  errors: [ResourceNotFoundException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListFulfillmentOptions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "fulfillmentOptions",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListFulfillmentOptions",
})) as any;

export type ListListingAttributesError =
  | ResourceNotFoundException
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the requested attributes for a listing, including case studies and trust center information. The operation returns results in pages. Use `nextToken` to retrieve the next page.
 *
 * **Do not depend on the order of attribute types in the response.** The order does not follow the order of the values in `attributeTypes`. The service does not guarantee any order between attribute types, and the order can change without notice. You should identify each entry by the attribute type it contains instead of relying on its position in the list.
 */
export const listListingAttributes: API.PaginatedOperationMethod<
  ListListingAttributesInput & RegionInput,
  ListListingAttributesOutput,
  ListListingAttributesError,
  Credentials | HttpClient.HttpClient,
  ListingAttributeResults
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(288, __c9, 0) as any as S.Schema<ListListingAttributesInput>,
  output: __S(304, __c9, 16) as any as S.Schema<ListListingAttributesOutput>,
  errors: [ResourceNotFoundException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListListingAttributes",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "listingAttributes",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListListingAttributes",
})) as any;

export type ListPurchaseOptionsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the purchase options (offers, offer sets, and principal offers) available to you. You can filter results by product, seller, purchase option type, visibility scope, and availability status. The operation returns results in pages. Use `nextToken` to retrieve the next page.
 *
 * You must include at least one of the following filters in the request: a `PRODUCT_ID` filter to specify the product for which to retrieve purchase options, or a `VISIBILITY_SCOPE` filter to retrieve purchase options by visibility.
 */
export const listPurchaseOptions: API.PaginatedOperationMethod<
  ListPurchaseOptionsInput & RegionInput,
  ListPurchaseOptionsOutput,
  ListPurchaseOptionsError,
  Credentials | HttpClient.HttpClient,
  PurchaseOptionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(352, __c11, 0) as any as S.Schema<ListPurchaseOptionsInput>,
  output: __S(357, __c11, 5) as any as S.Schema<ListPurchaseOptionsOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPurchaseOptions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "purchaseOptions",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPurchaseOptions",
})) as any;

export type SearchFacetsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the available facet values for filtering listings, such as categories, pricing models, fulfillment option types, publishers, and customer ratings. Each facet value includes a count of matching listings.
 */
export const searchFacets: API.PaginatedOperationMethod<
  SearchFacetsInput & RegionInput,
  SearchFacetsOutput,
  SearchFacetsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(416, __c13, 0) as any as S.Schema<SearchFacetsInput>,
  output: __S(420, __c13, 4) as any as S.Schema<SearchFacetsOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SearchFacets",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "listingFacets",
  } as const,
  telemetry: TELEMETRY,
  span: "SearchFacets",
})) as any;

export type SearchListingsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Searches for listings that match your search criteria and filters. You can search by keyword, filter by category, pricing model, fulfillment type, and other attributes, and sort results by relevance or customer rating. The operation returns results in pages. Use `nextToken` to retrieve the next page.
 */
export const searchListings: API.PaginatedOperationMethod<
  SearchListingsInput & RegionInput,
  SearchListingsOutput,
  SearchListingsError,
  Credentials | HttpClient.HttpClient,
  ListingSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(448, __c14, 0) as any as S.Schema<SearchListingsInput>,
  output: __S(463, __c14, 15) as any as S.Schema<SearchListingsOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SearchListings",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "listingSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "SearchListings",
})) as any;

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          offerId: S.String,
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/2026-02-05/getOfferTerms" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOfferTermsInput" });
    case 1:
      return S.suspend(() => S.Struct({ id: S.String, type: S.String })).annotate({
        identifier: "ByolPricingTerm",
      });
    case 2:
      return S.suspend(() => S.Struct({ type: S.String, value: S.String })).annotate({
        identifier: "Selector",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({ multipleDimensionSelection: S.String, quantityConfiguration: S.String }),
      ).annotate({ identifier: "Constraints" });
    case 4:
      return S.suspend(() =>
        S.Struct({ labelType: S.String, labelValue: S.String, displayName: S.optional(S.String) }),
      ).annotate({ identifier: "DimensionLabel" });
    case 5:
      return S.Array(__S(4, __c0, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({ region: S.String, displayName: S.String, price: S.String }),
      ).annotate({ identifier: "RegionalPrice" });
    case 7:
      return S.Array(__S(6, __c0, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          dimensionKey: S.String,
          displayName: S.String,
          description: S.optional(S.String),
          dimensionLabels: S.optional(__S(5, __c0, 5)),
          unit: S.String,
          price: S.String,
          regionalPrices: __S(7, __c0, 7),
        }),
      ).annotate({ identifier: "RateCardItem" });
    case 9:
      return S.Array(__S(8, __c0, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({
          selector: __S(2, __c0, 2),
          constraints: __S(3, __c0, 3),
          rateCard: __S(9, __c0, 9),
        }),
      ).annotate({ identifier: "ConfigurableUpfrontRateCardItem" });
    case 11:
      return S.Array(__S(10, __c0, 10));
    case 12:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          type: S.String,
          currencyCode: S.String,
          rateCards: S.optional(__S(11, __c0, 11)),
        }),
      ).annotate({ identifier: "ConfigurableUpfrontPricingTerm" });
    case 13:
      return S.suspend(() =>
        S.Struct({
          dimensionKey: S.String,
          displayName: S.String,
          description: S.optional(S.String),
          dimensionLabels: S.optional(__S(5, __c0, 5)),
          unit: S.String,
          maxQuantity: S.optional(S.Number),
        }),
      ).annotate({ identifier: "GrantItem" });
    case 14:
      return S.Array(__S(13, __c0, 13));
    case 15:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          type: S.String,
          currencyCode: S.String,
          duration: S.optional(S.String),
          price: S.String,
          grants: __S(14, __c0, 14),
        }),
      ).annotate({ identifier: "FixedUpfrontPricingTerm" });
    case 16:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          type: S.String,
          duration: S.optional(S.String),
          grants: __S(14, __c0, 14),
        }),
      ).annotate({ identifier: "FreeTrialPricingTerm" });
    case 17:
      return S.suspend(() =>
        S.Struct({
          chargeDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          chargeAmount: S.String,
        }),
      ).annotate({ identifier: "ScheduleItem" });
    case 18:
      return S.Array(__S(17, __c0, 17));
    case 19:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          type: S.String,
          currencyCode: S.String,
          schedule: __S(18, __c0, 18),
        }),
      ).annotate({ identifier: "PaymentScheduleTerm" });
    case 20:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          type: S.String,
          currencyCode: S.String,
          billingPeriod: S.String,
          price: S.String,
        }),
      ).annotate({ identifier: "RecurringPaymentTerm" });
    case 21:
      return S.suspend(() => S.Struct({ percentageValue: S.String })).annotate({
        identifier: "FixedPercentage",
      });
    case 22:
      return S.suspend(() =>
        S.Struct({ minimumValue: S.String, maximumValue: S.String, defaultValue: S.String }),
      ).annotate({ identifier: "PercentageRange" });
    case 23:
      return S.Union([
        /*@__PURE__*/ S.Struct({ fixedPercentage: __S(21, __c0, 21) }),
        /*@__PURE__*/ S.Struct({ percentageRange: __S(22, __c0, 22) }),
      ]);
    case 24:
      return S.suspend(() =>
        S.Struct({
          chargeDateOffset: S.String,
          chargePercentage: S.String,
          dayOfMonth: S.optional(S.Number),
        }),
      ).annotate({ identifier: "PaymentScheduleEntry" });
    case 25:
      return S.Array(__S(24, __c0, 24));
    case 26:
      return S.suspend(() => S.Struct({ schedule: __S(25, __c0, 25) })).annotate({
        identifier: "PaymentScheduleTermTemplate",
      });
    case 27:
      return S.Union([/*@__PURE__*/ S.Struct({ paymentScheduleTermTemplate: __S(26, __c0, 26) })]);
    case 28:
      return S.Array(__S(27, __c0, 27));
    case 29:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          type: S.String,
          maxRenewals: S.optional(S.Number),
          lockoutPeriod: S.optional(S.String),
          adjustmentDeadline: S.optional(S.String),
          priceIncrease: S.optional(__S(23, __c0, 23)),
          termTemplates: S.optional(__S(28, __c0, 28)),
        }),
      ).annotate({ identifier: "RenewalTerm" });
    case 30:
      return S.suspend(() =>
        S.Struct({ id: S.String, type: S.String, refundPolicy: S.String }),
      ).annotate({ identifier: "SupportTerm" });
    case 31:
      return S.suspend(() => S.Struct({ rateCard: __S(9, __c0, 9) })).annotate({
        identifier: "UsageBasedRateCardItem",
      });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(31, __c0, 31));
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          type: S.String,
          currencyCode: S.String,
          rateCards: __S(32, __c1, 0),
        }),
      ).annotate({ identifier: "UsageBasedPricingTerm" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          type: S.String,
          currencyCode: S.String,
          maxTotalChargeAmount: S.String,
          paymentRequestApprovalStrategies: __S(96, __c3, 0),
        }),
      ).annotate({ identifier: "VariablePaymentTerm" });
    case 3:
      return S.suspend(() =>
        S.Struct({ id: S.String, type: S.String, paymentDuePeriod: S.String }),
      ).annotate({ identifier: "NetPaymentTerm" });
    case 4:
      return S.suspend(() =>
        S.Struct({ id: S.String, type: S.String, currencyCode: S.String, totalAmount: S.String }),
      ).annotate({ identifier: "CommitmentTerm" });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ byolPricingTerm: __S(1, __c0, 1) }),
        /*@__PURE__*/ S.Struct({ configurableUpfrontPricingTerm: __S(12, __c0, 12) }),
        /*@__PURE__*/ S.Struct({ fixedUpfrontPricingTerm: __S(15, __c0, 15) }),
        /*@__PURE__*/ S.Struct({ freeTrialPricingTerm: __S(16, __c0, 16) }),
        /*@__PURE__*/ S.Struct({ legalTerm: __S(66, __c2, 2) }),
        /*@__PURE__*/ S.Struct({ paymentScheduleTerm: __S(19, __c0, 19) }),
        /*@__PURE__*/ S.Struct({ recurringPaymentTerm: __S(20, __c0, 20) }),
        /*@__PURE__*/ S.Struct({ renewalTerm: __S(29, __c0, 29) }),
        /*@__PURE__*/ S.Struct({ supportTerm: __S(30, __c0, 30) }),
        /*@__PURE__*/ S.Struct({ usageBasedPricingTerm: __S(33, __c1, 1) }),
        /*@__PURE__*/ S.Struct({ validityTerm: __S(67, __c2, 3) }),
        /*@__PURE__*/ S.Struct({ variablePaymentTerm: __S(34, __c1, 2) }),
        /*@__PURE__*/ S.Struct({ netPaymentTerm: __S(35, __c1, 3) }),
        /*@__PURE__*/ S.Struct({ commitmentTerm: __S(36, __c1, 4) }),
      ]);
    case 6:
      return S.Array(__S(37, __c1, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          offerTerms: __S(38, __c1, 6),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetOfferTermsOutput" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ type: S.String, url: S.String, version: S.optional(S.String) }),
      ).annotate({ identifier: "DocumentItem" });
    case 1:
      return S.Array(__S(64, __c2, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ id: S.String, type: S.String, documents: __S(65, __c2, 1) }),
      ).annotate({ identifier: "LegalTerm" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          type: S.String,
          agreementDuration: S.optional(S.String),
          agreementEndDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          agreementStartDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ValidityTerm" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ locale: S.optional(S.String), principalOfferId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/2026-02-05/getPrincipalOffer" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPrincipalOfferInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          principalOfferId: S.String,
          catalog: S.String,
          principalOfferName: S.optional(S.String),
          availableFromTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          expirationTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          sellerOfRecord: __S(544, __c17, 0),
          agreementProposalId: S.String,
          badges: __S(609, __c19, 1),
        }),
      ).annotate({ identifier: "GetPrincipalOfferOutput" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          principalOfferId: S.String,
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/2026-02-05/getPrincipalOfferTerms" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPrincipalOfferTermsInput" });
    case 1:
      return S.suspend(() => S.Struct({ id: S.String, productName: S.String })).annotate({
        identifier: "DiscountProduct",
      });
    case 2:
      return S.Array(__S(161, __c5, 1));
    case 3:
      return S.suspend(() => S.Struct({ products: __S(162, __c5, 2) })).annotate({
        identifier: "DiscountAppliesTo",
      });
    case 4:
      return S.suspend(() =>
        S.Struct({ dimensionKey: S.String, displayName: S.String, discountPercentage: S.String }),
      ).annotate({ identifier: "DimensionDiscount" });
    case 5:
      return S.Array(__S(164, __c5, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          appliesTo: __S(163, __c5, 3),
          dimensionDiscounts: __S(165, __c5, 5),
          priceProtection: S.String,
        }),
      ).annotate({ identifier: "DiscountRule" });
    case 7:
      return S.Array(__S(166, __c5, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ id: S.String, type: S.String, discounts: __S(167, __c5, 7) }),
      ).annotate({ identifier: "DiscountPricingTerm" });
    case 9:
      return S.Union([
        /*@__PURE__*/ S.Struct({ discountPricingTerm: __S(168, __c5, 8) }),
        /*@__PURE__*/ S.Struct({ validityTerm: __S(67, __c2, 3) }),
        /*@__PURE__*/ S.Struct({ legalTerm: __S(66, __c2, 2) }),
      ]);
    case 10:
      return S.Array(__S(169, __c5, 9));
    case 11:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          terms: __S(170, __c5, 10),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetPrincipalOfferTermsOutput" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ locale: S.optional(S.String), productId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/2026-02-05/getProduct" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetProductInput" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          productId: S.String,
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/2026-02-05/listFulfillmentOptions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListFulfillmentOptionsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          operatingSystemFamilyName: S.String,
          operatingSystemName: S.String,
          operatingSystemVersion: S.optional(S.String),
        }),
      ).annotate({ identifier: "AmazonMachineImageOperatingSystem" });
    case 2:
      return S.Array(__S(225, __c7, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          protocol: S.String,
          fromPort: S.Number,
          toPort: S.Number,
          cidrIpAddresses: __S(832, __c26, 0),
        }),
      ).annotate({ identifier: "AmazonMachineImageSecurityGroup" });
    case 4:
      return S.Array(__S(227, __c7, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ instanceType: S.String, securityGroups: S.optional(__S(228, __c7, 4)) }),
      ).annotate({ identifier: "AmazonMachineImageRecommendation" });
    case 6:
      return S.suspend(() =>
        S.Struct({ volumeTypes: __S(832, __c26, 0), iops: S.optional(S.Number) }),
      ).annotate({ identifier: "AmazonMachineImageEbsVolume" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          fulfillmentOptionId: S.String,
          fulfillmentOptionName: S.String,
          fulfillmentOptionVersion: S.optional(S.String),
          fulfillmentOptionType: S.String,
          fulfillmentOptionDisplayName: S.String,
          operatingSystems: __S(226, __c7, 2),
          recommendation: S.optional(__S(229, __c7, 5)),
          releaseNotes: S.optional(S.String),
          usageInstructions: S.optional(S.String),
          availableFromTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          accessUrlTemplate: S.optional(S.String),
          architecture: S.String,
          amiAlias: S.optional(S.String),
          ebsVolume: S.optional(__S(230, __c7, 6)),
          shortDescription: S.optional(S.String),
        }),
      ).annotate({ identifier: "AmazonMachineImageFulfillmentOption" });
    case 8:
      return S.suspend(() =>
        S.Struct({ supportedServiceType: S.String, displayName: S.String, description: S.String }),
      ).annotate({ identifier: "AwsSupportedService" });
    case 9:
      return S.Array(__S(232, __c7, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({ integrationProtocolType: S.String, usageInstructions: S.String }),
      ).annotate({ identifier: "ApiIntegrationProtocol" });
    case 11:
      return S.Array(__S(234, __c7, 10));
    case 12:
      return S.suspend(() =>
        S.Struct({ endpointSchemaType: S.String, schemaUrl: S.String }),
      ).annotate({ identifier: "ApiEndpointSchema" });
    case 13:
      return S.Array(__S(236, __c7, 12));
    case 14:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          defaultValue: S.optional(S.String),
        }),
      ).annotate({ identifier: "ApiEndpointUrlParameter" });
    case 15:
      return S.Array(__S(238, __c7, 14));
    case 16:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          endpointType: S.optional(S.String),
          endpointUrl: S.optional(S.String),
          description: S.optional(S.String),
          authorizationTypes: S.optional(__S(96, __c3, 0)),
          integrationProtocols: S.optional(__S(235, __c7, 11)),
          schemas: S.optional(__S(237, __c7, 13)),
          endpointUrlParameters: S.optional(__S(239, __c7, 15)),
          estimatedCostDescription: S.optional(S.String),
        }),
      ).annotate({ identifier: "ApiEndpoint" });
    case 17:
      return S.Array(__S(240, __c7, 16));
    case 18:
      return S.suspend(() => S.Struct({ fulfillmentUrl: S.String })).annotate({
        identifier: "ApiRegistrationWithSellerConfiguration",
      });
    case 19:
      return S.suspend(() => S.Struct({ jwksUri: S.String })).annotate({
        identifier: "ApiJwksKeySource",
      });
    case 20:
      return S.suspend(() => S.Struct({ aliasArn: S.String, roleArn: S.String })).annotate({
        identifier: "ApiKmsKeySource",
      });
    case 21:
      return S.Union([
        /*@__PURE__*/ S.Struct({ jwksKeySource: __S(243, __c7, 19) }),
        /*@__PURE__*/ S.Struct({ kmsKeySource: __S(244, __c7, 20) }),
      ]);
    case 22:
      return S.suspend(() =>
        S.Struct({ paymentProtocols: __S(96, __c3, 0), publicKeySource: __S(245, __c7, 21) }),
      ).annotate({ identifier: "ApiAgenticCommerceConfiguration" });
    case 23:
      return S.Union([
        /*@__PURE__*/ S.Struct({ registrationWithSeller: __S(242, __c7, 18) }),
        /*@__PURE__*/ S.Struct({ agenticCommerce: __S(246, __c7, 22) }),
      ]);
    case 24:
      return S.Array(__S(247, __c7, 23));
    case 25:
      return S.suspend(() =>
        S.Struct({
          fulfillmentOptionId: S.String,
          fulfillmentOptionType: S.String,
          fulfillmentOptionDisplayName: S.String,
          usageInstructions: S.optional(S.String),
          awsSupportedServices: __S(233, __c7, 9),
          availableFromTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          apiType: S.optional(S.String),
          quickLaunch: S.optional(S.String),
          endpoints: __S(241, __c7, 17),
          accessModels: __S(248, __c7, 24),
        }),
      ).annotate({ identifier: "ApiFulfillmentOption" });
    case 26:
      return S.suspend(() =>
        S.Struct({
          fulfillmentOptionId: S.String,
          fulfillmentOptionName: S.String,
          fulfillmentOptionType: S.String,
          fulfillmentOptionDisplayName: S.String,
          fulfillmentOptionVersion: S.optional(S.String),
          releaseNotes: S.optional(S.String),
          usageInstructions: S.optional(S.String),
          availableFromTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          architectureDiagramUrl: S.optional(S.String),
          deploymentTemplateUrl: S.optional(S.String),
          shortDescription: S.optional(S.String),
          longDescription: S.optional(S.String),
        }),
      ).annotate({ identifier: "CloudFormationFulfillmentOption" });
    case 27:
      return S.suspend(() =>
        S.Struct({ operatingSystemFamilyName: S.String, operatingSystemName: S.String }),
      ).annotate({ identifier: "ContainerOperatingSystem" });
    case 28:
      return S.Array(__S(251, __c7, 27));
    case 29:
      return S.suspend(() =>
        S.Struct({
          fulfillmentOptionId: S.String,
          fulfillmentOptionName: S.String,
          fulfillmentOptionType: S.String,
          fulfillmentOptionDisplayName: S.String,
          fulfillmentOptionVersion: S.optional(S.String),
          operatingSystems: S.optional(__S(252, __c7, 28)),
          awsSupportedServices: S.optional(__S(233, __c7, 9)),
          releaseNotes: S.optional(S.String),
          usageInstructions: S.optional(S.String),
        }),
      ).annotate({ identifier: "ContainerFulfillmentOption" });
    case 30:
      return S.suspend(() =>
        S.Struct({
          fulfillmentOptionId: S.String,
          fulfillmentOptionName: S.String,
          fulfillmentOptionType: S.String,
          fulfillmentOptionDisplayName: S.String,
          fulfillmentOptionVersion: S.optional(S.String),
          operatingSystems: S.optional(__S(252, __c7, 28)),
          releaseNotes: S.optional(S.String),
          awsSupportedServices: S.optional(__S(233, __c7, 9)),
          usageInstructions: S.optional(S.String),
        }),
      ).annotate({ identifier: "HelmFulfillmentOption" });
    case 31:
      return S.suspend(() =>
        S.Struct({
          fulfillmentOptionId: S.String,
          fulfillmentOptionName: S.String,
          fulfillmentOptionType: S.String,
          fulfillmentOptionDisplayName: S.String,
          fulfillmentOptionVersion: S.optional(S.String),
          operatingSystems: S.optional(__S(252, __c7, 28)),
          releaseNotes: S.optional(S.String),
          usageInstructions: S.optional(S.String),
          awsSupportedServices: S.optional(__S(233, __c7, 9)),
        }),
      ).annotate({ identifier: "EksAddOnFulfillmentOption" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          description: S.optional(S.String),
          resourceArn: S.optional(S.String),
          resourceType: S.String,
          dataClassification: S.String,
        }),
      ).annotate({ identifier: "DataArtifact" });
    case 1:
      return S.Array(__S(256, __c8, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          fulfillmentOptionId: S.String,
          fulfillmentOptionType: S.String,
          fulfillmentOptionDisplayName: S.String,
          dataArtifacts: S.optional(__S(257, __c8, 1)),
        }),
      ).annotate({ identifier: "DataExchangeFulfillmentOption" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          fulfillmentOptionId: S.String,
          fulfillmentOptionType: S.String,
          fulfillmentOptionDisplayName: S.String,
        }),
      ).annotate({ identifier: "ProfessionalServicesFulfillmentOption" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          templateName: S.String,
          description: S.optional(S.String),
          defaultStackName: S.String,
          templateUrl: S.String,
          iamPolicy: S.String,
        }),
      ).annotate({ identifier: "SaasCloudFormationDeploymentTemplate" });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ cloudFormationDeploymentTemplate: __S(260, __c8, 4) }),
      ]);
    case 6:
      return S.Array(__S(261, __c8, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          fulfillmentOptionId: S.String,
          fulfillmentOptionType: S.String,
          fulfillmentOptionDisplayName: S.String,
          fulfillmentUrl: S.optional(S.String),
          usageInstructions: S.optional(S.String),
          availableFromTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          launchUrl: S.optional(S.String),
          quickLaunch: S.String,
          deploymentTemplates: __S(262, __c8, 6),
        }),
      ).annotate({ identifier: "SaasFulfillmentOption" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          recommendedBatchTransformInstanceType: S.String,
          recommendedRealtimeInferenceInstanceType: S.optional(S.String),
          recommendedTrainingInstanceType: S.String,
        }),
      ).annotate({ identifier: "SageMakerAlgorithmRecommendation" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          fulfillmentOptionId: S.String,
          fulfillmentOptionType: S.String,
          fulfillmentOptionDisplayName: S.String,
          fulfillmentOptionVersion: S.optional(S.String),
          releaseNotes: S.optional(S.String),
          usageInstructions: S.optional(S.String),
          recommendation: S.optional(__S(264, __c8, 8)),
        }),
      ).annotate({ identifier: "SageMakerAlgorithmFulfillmentOption" });
    case 10:
      return S.suspend(() =>
        S.Struct({
          recommendedBatchTransformInstanceType: S.String,
          recommendedRealtimeInferenceInstanceType: S.optional(S.String),
        }),
      ).annotate({ identifier: "SageMakerModelRecommendation" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          fulfillmentOptionId: S.String,
          fulfillmentOptionType: S.String,
          fulfillmentOptionDisplayName: S.String,
          fulfillmentOptionVersion: S.optional(S.String),
          releaseNotes: S.optional(S.String),
          usageInstructions: S.optional(S.String),
          recommendation: S.optional(__S(266, __c8, 10)),
          supportedContentTypes: S.optional(__S(832, __c26, 0)),
          supportedResponseMimeTypes: S.optional(__S(832, __c26, 0)),
        }),
      ).annotate({ identifier: "SageMakerModelFulfillmentOption" });
    case 12:
      return S.suspend(() =>
        S.Struct({
          fulfillmentOptionId: S.String,
          fulfillmentOptionType: S.String,
          fulfillmentOptionDisplayName: S.String,
          usageInstructions: S.optional(S.String),
          fulfillmentUrl: S.optional(S.String),
        }),
      ).annotate({ identifier: "RtbModuleFulfillmentOption" });
    case 13:
      return S.Union([
        /*@__PURE__*/ S.Struct({ amazonMachineImageFulfillmentOption: __S(231, __c7, 7) }),
        /*@__PURE__*/ S.Struct({ apiFulfillmentOption: __S(249, __c7, 25) }),
        /*@__PURE__*/ S.Struct({ cloudFormationFulfillmentOption: __S(250, __c7, 26) }),
        /*@__PURE__*/ S.Struct({ containerFulfillmentOption: __S(253, __c7, 29) }),
        /*@__PURE__*/ S.Struct({ helmFulfillmentOption: __S(254, __c7, 30) }),
        /*@__PURE__*/ S.Struct({ eksAddOnFulfillmentOption: __S(255, __c7, 31) }),
        /*@__PURE__*/ S.Struct({ ec2ImageBuilderComponentFulfillmentOption: __S(253, __c7, 29) }),
        /*@__PURE__*/ S.Struct({ dataExchangeFulfillmentOption: __S(258, __c8, 2) }),
        /*@__PURE__*/ S.Struct({ professionalServicesFulfillmentOption: __S(259, __c8, 3) }),
        /*@__PURE__*/ S.Struct({ saasFulfillmentOption: __S(263, __c8, 7) }),
        /*@__PURE__*/ S.Struct({ sageMakerAlgorithmFulfillmentOption: __S(265, __c8, 9) }),
        /*@__PURE__*/ S.Struct({ sageMakerModelFulfillmentOption: __S(267, __c8, 11) }),
        /*@__PURE__*/ S.Struct({ rtbModuleFulfillmentOption: __S(268, __c8, 12) }),
        /*@__PURE__*/ S.Struct({ ecrPublicFulfillmentOption: __S(268, __c8, 12) }),
        /*@__PURE__*/ S.Struct({ dataAsAServiceFulfillmentOption: __S(268, __c8, 12) }),
        /*@__PURE__*/ S.Struct({ awsVpcSseConnectFulfillmentOption: __S(268, __c8, 12) }),
      ]);
    case 14:
      return S.Array(__S(269, __c8, 13));
    case 15:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          fulfillmentOptions: __S(270, __c8, 14),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListFulfillmentOptionsOutput" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          listingId: S.String,
          attributeTypes: __S(96, __c3, 0),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/2026-02-05/listListingAttributes" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListListingAttributesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          startDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          completionDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "EngagementDates" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          contentType: S.String,
          value: S.String,
          displayName: S.optional(S.String),
          resourceType: S.String,
        }),
      ).annotate({ identifier: "CaseStudyResource" });
    case 3:
      return S.Array(__S(290, __c9, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          caseStudyId: S.String,
          caseStudyName: S.String,
          shortDescription: S.String,
          engagementDates: S.optional(__S(289, __c9, 1)),
          challenge: S.optional(S.String),
          resolution: S.optional(S.String),
          implementationApproach: S.optional(S.String),
          outcome: S.optional(S.String),
          resources: S.optional(__S(291, __c9, 3)),
        }),
      ).annotate({ identifier: "CaseStudy" });
    case 5:
      return S.suspend(() =>
        S.Struct({ specializationType: S.String, displayName: S.String }),
      ).annotate({ identifier: "SpecializationTypeDetail" });
    case 6:
      return S.Array(__S(293, __c9, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          specializationId: S.String,
          specializationName: S.String,
          description: S.optional(S.String),
          specializationTypes: __S(294, __c9, 6),
          caseStudyIds: S.optional(__S(832, __c26, 0)),
        }),
      ).annotate({ identifier: "Specialization" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          specializationCategoryId: S.String,
          specializationCategoryName: S.String,
          parentSpecializationId: S.String,
        }),
      ).annotate({ identifier: "SpecializationCategory" });
    case 9:
      return S.Union([
        /*@__PURE__*/ S.Struct({ specialization: __S(295, __c9, 7) }),
        /*@__PURE__*/ S.Struct({ specializationCategory: __S(296, __c9, 8) }),
      ]);
    case 10:
      return S.suspend(() =>
        S.Struct({
          contentType: S.String,
          value: S.String,
          displayName: S.optional(S.String),
          subjectArea: S.optional(S.String),
          accessType: S.String,
        }),
      ).annotate({ identifier: "TrustCenterDocumentAttribute" });
    case 11:
      return S.suspend(() =>
        S.Struct({ name: S.String, description: S.optional(S.String), domains: __S(96, __c3, 0) }),
      ).annotate({ identifier: "TrustCenterControl" });
    case 12:
      return S.suspend(() =>
        S.Struct({ question: S.String, answer: S.String, subjectArea: S.optional(S.String) }),
      ).annotate({ identifier: "TrustCenterFaqAttribute" });
    case 13:
      return S.suspend(() =>
        S.Struct({
          title: S.String,
          description: S.String,
          publishedTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "TrustCenterUpdateAttribute" });
    case 14:
      return S.Union([
        /*@__PURE__*/ S.Struct({ caseStudy: __S(292, __c9, 4) }),
        /*@__PURE__*/ S.Struct({ specializationDetail: __S(297, __c9, 9) }),
        /*@__PURE__*/ S.Struct({ trustCenterSource: __S(320, __c10, 0) }),
        /*@__PURE__*/ S.Struct({ trustCenterCertification: __S(321, __c10, 1) }),
        /*@__PURE__*/ S.Struct({ trustCenterDocument: __S(298, __c9, 10) }),
        /*@__PURE__*/ S.Struct({ trustCenterControl: __S(299, __c9, 11) }),
        /*@__PURE__*/ S.Struct({ trustCenterFaq: __S(300, __c9, 12) }),
        /*@__PURE__*/ S.Struct({ trustCenterUpdate: __S(301, __c9, 13) }),
      ]);
    case 15:
      return S.Array(__S(302, __c9, 14));
    case 16:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          listingAttributes: __S(303, __c9, 15),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListListingAttributesOutput" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          contentType: S.String,
          value: S.String,
          displayName: S.optional(S.String),
          provider: S.String,
        }),
      ).annotate({ identifier: "TrustCenterSource" });
    case 1:
      return S.suspend(() =>
        S.Struct({ certificationType: S.String, displayName: S.String, logoUrl: S.String }),
      ).annotate({ identifier: "TrustCenterCertificationAttribute" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          filters: S.optional(__S(385, __c12, 1)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/2026-02-05/listPurchaseOptions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPurchaseOptionsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          product: __S(640, __c20, 0),
          offer: __S(960, __c30, 0),
          offerSet: S.optional(__S(704, __c22, 0)),
        }),
      ).annotate({ identifier: "PurchaseOptionAssociatedEntity" });
    case 2:
      return S.Array(__S(353, __c11, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          purchaseOptionId: S.String,
          catalog: S.String,
          purchaseOptionType: S.String,
          purchaseOptionName: S.optional(S.String),
          availableFromTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          expirationTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          sellerOfRecord: __S(544, __c17, 0),
          badges: S.optional(__S(609, __c19, 1)),
          associatedEntities: __S(354, __c11, 2),
        }),
      ).annotate({ identifier: "PurchaseOptionSummary" });
    case 4:
      return S.Array(__S(355, __c11, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          purchaseOptions: S.optional(__S(356, __c11, 4)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListPurchaseOptionsOutput" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ filterType: S.String, filterValues: __S(832, __c26, 0) }),
      ).annotate({ identifier: "PurchaseOptionFilter" });
    case 1:
      return S.Array(__S(384, __c12, 0));
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          searchText: S.optional(S.String),
          filters: S.optional(__S(385, __c12, 1)),
          facetTypes: S.optional(__S(96, __c3, 0)),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/2026-02-05/searchFacets" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SearchFacetsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          value: S.String,
          displayName: S.String,
          parent: S.optional(S.String),
          count: S.Number,
        }),
      ).annotate({ identifier: "ListingFacet" });
    case 2:
      return S.Array(__S(417, __c13, 1));
    case 3:
      return S.Record(S.String, /*@__PURE__*/ __S(418, __c13, 2).pipe(S.optional));
    case 4:
      return S.suspend(() =>
        S.Struct({
          totalResults: S.Number,
          listingFacets: __S(419, __c13, 3),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "SearchFacetsOutput" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          searchText: S.optional(S.String),
          filters: S.optional(__S(385, __c12, 1)),
          maxResults: S.optional(S.Number),
          sortBy: S.optional(S.String),
          sortOrder: S.optional(S.String),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/2026-02-05/searchListings" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SearchListingsInput" });
    case 1:
      return S.suspend(() => S.Struct({ product: S.optional(__S(640, __c20, 0)) })).annotate({
        identifier: "ListingSummaryAssociatedEntity",
      });
    case 2:
      return S.Array(__S(449, __c14, 1));
    case 3:
      return S.Array(__S(320, __c10, 0));
    case 4:
      return S.Array(__S(321, __c10, 1));
    case 5:
      return S.suspend(() =>
        S.Struct({
          sourceSummaries: __S(451, __c14, 3),
          certificationSummaries: __S(452, __c14, 4),
          totalCertificationCount: S.Number,
        }),
      ).annotate({ identifier: "TrustCenterSummary" });
    case 6:
      return S.suspend(() => S.Struct({ caseStudyCount: S.Number })).annotate({
        identifier: "CaseStudiesSummary",
      });
    case 7:
      return S.suspend(() => S.Struct({ displayName: S.String, value: S.String })).annotate({
        identifier: "UseCaseInformation",
      });
    case 8:
      return S.suspend(() => S.Struct({ useCase: __S(455, __c14, 7) })).annotate({
        identifier: "UseCaseSummaryEntry",
      });
    case 9:
      return S.Array(__S(456, __c14, 8));
    case 10:
      return S.suspend(() => S.Struct({ useCases: __S(457, __c14, 9) })).annotate({
        identifier: "UseCaseSummary",
      });
    case 11:
      return S.suspend(() =>
        S.Struct({ paymentProtocolType: S.String, displayName: S.String }),
      ).annotate({ identifier: "PaymentProtocol" });
    case 12:
      return S.Array(__S(459, __c14, 11));
    case 13:
      return S.suspend(() =>
        S.Struct({
          listingId: S.String,
          listingName: S.String,
          publisher: __S(544, __c17, 0),
          fulfillmentOptionSummaries: __S(865, __c27, 1),
          catalog: S.String,
          shortDescription: S.String,
          logoThumbnailUrl: S.String,
          categories: __S(867, __c27, 3),
          badges: __S(609, __c19, 1),
          reviewSummary: __S(933, __c29, 5),
          pricingModels: __S(928, __c29, 0),
          pricingUnits: __S(930, __c29, 2),
          associatedEntities: __S(450, __c14, 2),
          trustCenterSummary: S.optional(__S(453, __c14, 5)),
          caseStudiesSummary: S.optional(__S(454, __c14, 6)),
          useCaseSummary: S.optional(__S(458, __c14, 10)),
          sellerEngagements: S.optional(__S(869, __c27, 5)),
          paymentProtocols: S.optional(__S(460, __c14, 12)),
        }),
      ).annotate({ identifier: "ListingSummary" });
    case 14:
      return S.Array(__S(461, __c14, 13));
    case 15:
      return S.suspend(() =>
        S.Struct({
          totalResults: S.Number,
          listingSummaries: __S(462, __c14, 14),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "SearchListingsOutput" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ locale: S.optional(S.String), offerId: S.String }),
      ).annotate({ identifier: "BatchGetOfferRequestEntry" });
    case 1:
      return S.Array(__S(480, __c15, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ requests: __S(481, __c15, 1) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/2026-02-05/batchGetOffer" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchGetOfferInput" });
    case 3:
      return S.Array(__S(677, __c21, 5));
    case 4:
      return S.suspend(() =>
        S.Struct({ offers: __S(483, __c15, 3), errors: __S(513, __c16, 1) }),
      ).annotate({ identifier: "BatchGetOfferOutput" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ identifier: S.String, code: S.String, message: S.String }),
      ).annotate({ identifier: "BatchGetError" });
    case 1:
      return S.Array(__S(512, __c16, 0));
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sellerProfileId: S.String, displayName: S.String }),
      ).annotate({ identifier: "SellerInformation" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pricingModelType: S.String, displayName: S.String }),
      ).annotate({ identifier: "PricingModel" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ displayName: S.String, badgeType: S.String })).annotate({
        identifier: "PurchaseOptionBadge",
      });
    case 1:
      return S.Array(__S(608, __c19, 0));
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ productId: S.String, productName: S.String, manufacturer: __S(544, __c17, 0) }),
      ).annotate({ identifier: "ProductInformation" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ product: __S(640, __c20, 0), offerSet: S.optional(__S(704, __c22, 0)) }),
      ).annotate({ identifier: "OfferAssociatedEntity" });
    case 1:
      return S.Array(__S(672, __c21, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          contentType: S.String,
          value: S.String,
          displayName: S.optional(S.String),
          documentType: S.String,
        }),
      ).annotate({ identifier: "SellerComplianceDocument" });
    case 3:
      return S.Array(__S(674, __c21, 2));
    case 4:
      return S.Record(S.String, /*@__PURE__*/ __S(675, __c21, 3).pipe(S.optional));
    case 5:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          offerId: S.String,
          catalog: S.String,
          offerName: S.optional(S.String),
          expirationTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          availableFromTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          sellerOfRecord: __S(544, __c17, 0),
          associatedEntities: __S(673, __c21, 1),
          agreementProposalId: S.String,
          replacementAgreementId: S.optional(S.String),
          amendmentAgreementId: S.optional(S.String),
          pricingModel: __S(576, __c18, 0),
          badges: __S(609, __c19, 1),
          sellerComplianceDocuments: S.optional(__S(676, __c21, 4)),
        }),
      ).annotate({ identifier: "GetOfferResult" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ offerSetId: S.String, sellerOfRecord: __S(544, __c17, 0) }),
      ).annotate({ identifier: "OfferSetInformation" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ locale: S.optional(S.String), productId: S.String }),
      ).annotate({ identifier: "BatchGetProductRequestEntry" });
    case 1:
      return S.Array(__S(736, __c23, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ requests: __S(737, __c23, 1) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/2026-02-05/batchGetProduct" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchGetProductInput" });
    case 3:
      return S.Array(__S(768, __c24, 0));
    case 4:
      return S.suspend(() =>
        S.Struct({ products: __S(739, __c23, 3), errors: __S(513, __c16, 1) }),
      ).annotate({ identifier: "BatchGetProductOutput" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          productId: S.String,
          catalog: S.String,
          productName: S.String,
          manufacturer: __S(544, __c17, 0),
          deployedOnAws: S.String,
          shortDescription: S.String,
          longDescription: S.String,
          logoThumbnailUrl: S.String,
          fulfillmentOptionSummaries: __S(865, __c27, 1),
          categories: __S(867, __c27, 3),
          highlights: __S(832, __c26, 0),
          promotionalMedia: __S(803, __c25, 3),
          resources: __S(805, __c25, 5),
          sellerEngagements: __S(869, __c27, 5),
          listingId: S.String,
          purchaseIndicators: __S(807, __c25, 7),
        }),
      ).annotate({ identifier: "GetProductResult" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ title: S.String, url: S.String, description: S.optional(S.String) }),
      ).annotate({ identifier: "PromotionalEmbeddedImage" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          title: S.String,
          url: S.String,
          preview: S.String,
          thumbnail: S.String,
          description: S.optional(S.String),
        }),
      ).annotate({ identifier: "PromotionalEmbeddedVideo" });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ embeddedImage: __S(800, __c25, 0) }),
        /*@__PURE__*/ S.Struct({ embeddedVideo: __S(801, __c25, 1) }),
      ]);
    case 3:
      return S.Array(__S(802, __c25, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          resourceType: S.String,
          contentType: S.String,
          value: S.String,
          displayName: S.optional(S.String),
        }),
      ).annotate({ identifier: "Resource" });
    case 5:
      return S.Array(__S(804, __c25, 4));
    case 6:
      return S.suspend(() => S.Struct({ indicatorType: S.String })).annotate({
        identifier: "PurchaseIndicator",
      });
    case 7:
      return S.Array(__S(806, __c25, 6));
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ fulfillmentOptionType: S.String, displayName: S.String }),
      ).annotate({ identifier: "FulfillmentOptionSummary" });
    case 1:
      return S.Array(__S(864, __c27, 0));
    case 2:
      return S.suspend(() => S.Struct({ categoryId: S.String, displayName: S.String })).annotate({
        identifier: "Category",
      });
    case 3:
      return S.Array(__S(866, __c27, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ engagementType: S.String, contentType: S.String, value: S.String }),
      ).annotate({ identifier: "SellerEngagement" });
    case 5:
      return S.Array(__S(868, __c27, 4));
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ locale: S.optional(S.String), listingId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/2026-02-05/getListing" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetListingInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          product: S.optional(__S(640, __c20, 0)),
          offer: S.optional(__S(960, __c30, 0)),
        }),
      ).annotate({ identifier: "ListingAssociatedEntity" });
    case 2:
      return S.Array(__S(897, __c28, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ description: S.String, displayName: S.String, value: S.String }),
      ).annotate({ identifier: "UseCase" });
    case 4:
      return S.suspend(() => S.Struct({ useCase: __S(899, __c28, 3) })).annotate({
        identifier: "UseCaseEntry",
      });
    case 5:
      return S.Array(__S(900, __c28, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          associatedEntities: __S(898, __c28, 2),
          badges: __S(609, __c19, 1),
          catalog: S.String,
          categories: __S(867, __c27, 3),
          fulfillmentOptionSummaries: __S(865, __c27, 1),
          highlights: __S(832, __c26, 0),
          integrationGuide: S.optional(S.String),
          listingId: S.String,
          listingName: S.String,
          logoThumbnailUrl: S.String,
          longDescription: S.String,
          pricingModels: __S(928, __c29, 0),
          pricingUnits: __S(930, __c29, 2),
          promotionalMedia: __S(803, __c25, 3),
          publisher: __S(544, __c17, 0),
          resources: __S(805, __c25, 5),
          reviewSummary: S.optional(__S(933, __c29, 5)),
          sellerEngagements: __S(869, __c27, 5),
          shortDescription: S.String,
          useCases: __S(901, __c28, 5),
          purchaseIndicators: __S(807, __c25, 7),
        }),
      ).annotate({ identifier: "GetListingOutput" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(576, __c18, 0));
    case 1:
      return S.suspend(() =>
        S.Struct({ pricingUnitType: S.String, displayName: S.String }),
      ).annotate({ identifier: "PricingUnit" });
    case 2:
      return S.Array(__S(929, __c29, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          sourceName: S.String,
          sourceId: S.String,
          sourceUrl: S.optional(S.String),
          averageRating: S.String,
          totalReviews: S.Number,
        }),
      ).annotate({ identifier: "ReviewSourceSummary" });
    case 4:
      return S.Array(__S(931, __c29, 3));
    case 5:
      return S.suspend(() => S.Struct({ reviewSourceSummaries: __S(932, __c29, 4) })).annotate({
        identifier: "ReviewSummary",
      });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          offerId: S.String,
          offerName: S.optional(S.String),
          sellerOfRecord: __S(544, __c17, 0),
        }),
      ).annotate({ identifier: "OfferInformation" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ locale: S.optional(S.String), offerId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/2026-02-05/getOffer" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOfferInput" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ locale: S.optional(S.String), offerSetId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/2026-02-05/getOfferSet" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOfferSetInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ product: __S(640, __c20, 0), offer: __S(960, __c30, 0) }),
      ).annotate({ identifier: "OfferSetAssociatedEntity" });
    case 2:
      return S.Array(__S(1025, __c32, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          locale: S.optional(S.String),
          offerSetId: S.String,
          catalog: S.String,
          offerSetName: S.optional(S.String),
          availableFromTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          expirationTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          buyerNotes: S.optional(S.String),
          sellerOfRecord: __S(544, __c17, 0),
          badges: __S(609, __c19, 1),
          associatedEntities: __S(1026, __c32, 2),
        }),
      ).annotate({ identifier: "GetOfferSetOutput" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
