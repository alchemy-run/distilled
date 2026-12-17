import * as API from "@distilled.cloud/core/api";
import * as S from "@distilled.cloud/core/schema-lite";
import * as __L from "@distilled.cloud/core/schema-lite";
import * as TxXray from "@distilled.cloud/core/telemetry-xray";
import type * as HttpClient from "effect/http/HttpClient";
import * as C from "../category.ts";
import type { Credentials } from "../credentials.ts";
import type { CommonErrors } from "../errors.ts";
import { AwsServiceErrors } from "../errors.ts";
import { AwsProtocol } from "../protocol.ts";
import type { RegionInput } from "../region.ts";
import { Retry } from "../retry.ts";
import * as T from "../traits.ts";
// Schema table, filled on first reach (see __S at the end).
const __s: any[] = [];
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "Marketplace Catalog",
  serviceShapeName: "AWSMPSeymour",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "aws-marketplace" });
const ver = /*@__PURE__*/ T.ServiceVersion("2018-09-17");
const proto = /*@__PURE__*/ T.AwsProtocolsRestJson1();
const rules = /*@__PURE__*/ T.EndpointResolver((p, _) => {
  const { UseDualStack = false, UseFIPS = false, Endpoint, Region } = p;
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
    if (UseDualStack === true) {
      return err("Invalid Configuration: Dualstack and custom endpoint are not supported");
    }
    return e(Endpoint);
  }
  if (Region != null) {
    {
      const PartitionResult = _.partition(Region);
      if (PartitionResult != null && PartitionResult !== false) {
        if (Region === "us-east-1" && UseFIPS === false && UseDualStack === true) {
          return e(
            `https://catalog-marketplace.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
        if (UseFIPS === true && UseDualStack === true) {
          if (
            true === _.getAttr(PartitionResult, "supportsFIPS") &&
            true === _.getAttr(PartitionResult, "supportsDualStack")
          ) {
            return e(
              `https://catalog.marketplace-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true && UseDualStack === false) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(
              `https://catalog.marketplace-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseFIPS === false && UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://catalog.marketplace.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(
          `https://catalog.marketplace.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
        );
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://catalog.marketplace.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "MarketplaceCatalog",
  service: "MarketplaceCatalog",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class InternalServiceException
  extends /*@__PURE__*/ S.TaggedError<InternalServiceException>()(
    "InternalServiceException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ResourceInUseException
  extends /*@__PURE__*/ S.TaggedError<ResourceInUseException>()(
    "ResourceInUseException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(423),
  ) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withBadRequestError) {}
export class ResourceNotSupportedException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotSupportedException>()(
    "ResourceNotSupportedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(415),
  ).pipe(C.withBadRequestError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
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
      ValidationExceptionFieldList: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(673, __c21, 1)).annotate({
          identifier: "ValidationExceptionFieldList",
        }),
      ),
    },
    /*@__PURE__*/ T.HttpError(422),
  ).pipe(C.withBadRequestError) {}
export type Catalog = string;
export type EntityId = string;
export interface EntityRequest {
  Catalog: string;
  EntityId: string;
}
export type EntityRequestList = EntityRequest[];
export interface BatchDescribeEntitiesRequest {
  EntityRequestList: EntityRequest[];
}
export type EntityType = string;
export type ARN = string;
export type Identifier = string;
export type DateTimeISO8601 = string;
export type JsonDocumentType = unknown;
export interface EntityDetail {
  EntityType?: string | undefined;
  EntityArn?: string | undefined;
  EntityIdentifier?: string | undefined;
  LastModifiedDate?: string | undefined;
  DetailsDocument?: any | undefined;
}
export type EntityDetails = { [key: string]: EntityDetail | undefined };
export type BatchDescribeErrorCodeString = string;
export type BatchDescribeErrorMessageContent = string;
export interface BatchDescribeErrorDetail {
  ErrorCode?: string | undefined;
  ErrorMessage?: string | undefined;
}
export type Errors = { [key: string]: BatchDescribeErrorDetail | undefined };
export interface BatchDescribeEntitiesResponse {
  EntityDetails?: { [key: string]: EntityDetail | undefined } | undefined;
  Errors?: { [key: string]: BatchDescribeErrorDetail | undefined } | undefined;
}
export type ResourceId = string;
export interface CancelChangeSetRequest {
  Catalog: string;
  ChangeSetId: string;
}
export interface CancelChangeSetResponse {
  ChangeSetId?: string | undefined;
  ChangeSetArn?: string | undefined;
}
export type ResourceARN = string;
export interface DeleteResourcePolicyRequest {
  ResourceArn: string;
}
export interface DeleteResourcePolicyResponse {}
export type AssessmentIdentifier = string;
export type DescribeAssessmentMaxResultInteger = number;
export type NextToken = string;
export interface DescribeAssessmentRequest {
  Catalog: string;
  AssessmentIdentifier: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type VersionedFrameworkId = string;
export interface AssessmentTargetSummary {
  EntityId?: string | undefined;
  ChangeSetId?: string | undefined;
}
export interface AMISecuritySummary {
  DeliveryOptionId?: string | undefined;
}
export interface ContainerSecuritySummary {
  DeliveryOptionId?: string | undefined;
}
export type ListingQualityTier =
  | "NEEDS_IMPROVEMENT"
  | "BASIC"
  | "STRONG"
  | "EXCELLENT"
  | (string & {});
export type EntityRevision = string;
export interface ListingQualitySummary {
  Tier: ListingQualityTier;
  EntityRevision?: string | undefined;
}
export interface ListingRecommendationsSummary {
  Tier: ListingQualityTier;
  EntityRevision?: string | undefined;
}
export type FrameworkSummary =
  | {
      AMISecuritySummary: AMISecuritySummary;
      ContainerSecuritySummary?: undefined;
      ListingQualitySummary?: undefined;
      ListingRecommendationsSummary?: undefined;
    }
  | {
      AMISecuritySummary?: undefined;
      ContainerSecuritySummary: ContainerSecuritySummary;
      ListingQualitySummary?: undefined;
      ListingRecommendationsSummary?: undefined;
    }
  | {
      AMISecuritySummary?: undefined;
      ContainerSecuritySummary?: undefined;
      ListingQualitySummary: ListingQualitySummary;
      ListingRecommendationsSummary?: undefined;
    }
  | {
      AMISecuritySummary?: undefined;
      ContainerSecuritySummary?: undefined;
      ListingQualitySummary?: undefined;
      ListingRecommendationsSummary: ListingRecommendationsSummary;
    };
export type AssessmentResult = "PASS" | "FAIL" | (string & {});
export type ControlAssessmentResult =
  | "PASS"
  | "FAIL"
  | "NOT_EXECUTED"
  | "EXEMPTION_PASS"
  | (string & {});
export type VerificationSource = "AWS_VERIFIED" | "SELF_ATTESTED" | (string & {});
export type ErrorCode = string;
export type ErrorMessage = string;
export type ScopeName = string;
export type ScopeValue = string;
export interface ErrorScope {
  Name?: string | undefined;
  Value?: string | undefined;
}
export type ErrorScopeList = ErrorScope[];
export interface ControlError {
  Code?: string | undefined;
  Message?: string | undefined;
  Scope?: ErrorScope[] | undefined;
}
export type ControlErrorList = ControlError[];
export type ContentRecommendationStatus = "GENERATED" | "INSUFFICIENT_CONTEXT" | (string & {});
export type FieldText = string;
export type Rationale = string;
export interface TextAlternative {
  Value: string;
  Rationale: string;
}
export type TextAlternativeList = TextAlternative[];
export type FieldTextItem = string;
export type FieldTextList = string[];
export interface TextListAlternative {
  Value: string[];
  Rationale: string;
}
export type TextListAlternativeList = TextListAlternative[];
export type ResourceType = string;
export type ResourceText = string;
export type ResourceUrl = string;
export interface AdditionalResource {
  Type: string;
  Text: string;
  Url: string;
}
export type AdditionalResourceList = AdditionalResource[];
export interface AdditionalResourcesAlternative {
  Value: AdditionalResource[];
  Rationale: string;
}
export type AdditionalResourcesAlternativeList = AdditionalResourcesAlternative[];
export type UseCaseId = string;
export type UseCaseRank = number;
export type UseCaseTaxonomyValue = string;
export type UseCaseDetails = string;
export interface ListingUseCase {
  Id: string;
  Rank: number;
  Name: string;
  Group: string;
  Subgroup: string;
  UseCaseDetails?: string | undefined;
  Rationale: string;
}
export type UseCaseList = ListingUseCase[];
export interface UseCasesAlternative {
  Value: ListingUseCase[];
  Rationale: string;
}
export type UseCasesAlternativeList = UseCasesAlternative[];
export type CaseStudyTitle = string;
export interface ListingCaseStudy {
  Id: string;
  Title: string;
  Rationale: string;
}
export type CaseStudyList = ListingCaseStudy[];
export interface CaseStudiesAlternative {
  Value: ListingCaseStudy[];
  Rationale: string;
}
export type CaseStudiesAlternativeList = CaseStudiesAlternative[];
export type ContentAlternatives =
  | {
      Text: TextAlternative[];
      TextList?: undefined;
      AdditionalResources?: undefined;
      UseCases?: undefined;
      CaseStudies?: undefined;
    }
  | {
      Text?: undefined;
      TextList: TextListAlternative[];
      AdditionalResources?: undefined;
      UseCases?: undefined;
      CaseStudies?: undefined;
    }
  | {
      Text?: undefined;
      TextList?: undefined;
      AdditionalResources: AdditionalResourcesAlternative[];
      UseCases?: undefined;
      CaseStudies?: undefined;
    }
  | {
      Text?: undefined;
      TextList?: undefined;
      AdditionalResources?: undefined;
      UseCases: UseCasesAlternative[];
      CaseStudies?: undefined;
    }
  | {
      Text?: undefined;
      TextList?: undefined;
      AdditionalResources?: undefined;
      UseCases?: undefined;
      CaseStudies: CaseStudiesAlternative[];
    };
export type FollowUpQuestionText = string;
export type FollowUpQuestionJustification = string;
export interface FollowUpQuestion {
  Question: string;
  Justification: string;
}
export type FollowUpQuestionList = FollowUpQuestion[];
export type RecommendedAction = string;
export type FindingDescription = string;
export type RecommendationSeverity = "BLOCKING" | "ADVISORY" | (string & {});
export type ListingFindingStatus = "PASS" | "FAIL" | (string & {});
export interface ListingFinding {
  Action: string;
  Description: string;
  Severity: RecommendationSeverity;
  Status: ListingFindingStatus;
}
export type FindingList = ListingFinding[];
export interface ContentRecommendation {
  Status: ContentRecommendationStatus;
  Alternatives: ContentAlternatives;
  FollowUpQuestions: FollowUpQuestion[];
  Findings: ListingFinding[];
}
export type CitationUrl = string;
export interface RecommendationCitation {
  Url: string;
}
export type CitationList = RecommendationCitation[];
export interface ProductContentRecommendations {
  ProductTitle?: ContentRecommendation | undefined;
  ShortDescription?: ContentRecommendation | undefined;
  LongDescription?: ContentRecommendation | undefined;
  SupportDescription?: ContentRecommendation | undefined;
  Highlights?: ContentRecommendation | undefined;
  SearchKeywords?: ContentRecommendation | undefined;
  Categories?: ContentRecommendation | undefined;
  AdditionalResources?: ContentRecommendation | undefined;
  Citations: RecommendationCitation[];
}
export interface SolutionContentRecommendations {
  Title?: ContentRecommendation | undefined;
  ShortDescription?: ContentRecommendation | undefined;
  LongDescription?: ContentRecommendation | undefined;
  IntegrationDetails?: ContentRecommendation | undefined;
  AdditionalResources?: ContentRecommendation | undefined;
  UseCases?: ContentRecommendation | undefined;
  CaseStudies?: ContentRecommendation | undefined;
  Citations: RecommendationCitation[];
}
export type RecommendedFeatureId =
  | "REQUEST_PRIVATE_OFFER"
  | "REQUEST_A_DEMO"
  | "PROMOTIONAL_MEDIA"
  | "FREE_TRIAL"
  | "QUICK_LAUNCH"
  | (string & {});
export type RecommendedFeatureStatus = "PASS" | "FAIL" | (string & {});
export interface FeatureRecommendation {
  FeatureId: RecommendedFeatureId;
  Action: string;
  Rationale: string;
  Severity: RecommendationSeverity;
  Status: RecommendedFeatureStatus;
}
export type FeatureRecommendationList = FeatureRecommendation[];
export interface FeatureRecommendations {
  Recommendations: FeatureRecommendation[];
}
export type ListingRecommendations =
  | {
      ProductContentRecommendations: ProductContentRecommendations;
      SolutionContentRecommendations?: undefined;
      FeatureRecommendations?: undefined;
    }
  | {
      ProductContentRecommendations?: undefined;
      SolutionContentRecommendations: SolutionContentRecommendations;
      FeatureRecommendations?: undefined;
    }
  | {
      ProductContentRecommendations?: undefined;
      SolutionContentRecommendations?: undefined;
      FeatureRecommendations: FeatureRecommendations;
    };
export type ControlSummary = { ListingRecommendations: ListingRecommendations };
export interface ControlAssessment {
  ControlId?: string | undefined;
  ControlAssessmentResult?: ControlAssessmentResult | undefined;
  VerificationSource?: VerificationSource | undefined;
  Errors?: ControlError[] | undefined;
  ControlSummary?: ControlSummary | undefined;
}
export type ControlAssessmentList = ControlAssessment[];
export interface DescribeAssessmentResponse {
  AssessmentArn?: string | undefined;
  AssessmentId?: string | undefined;
  FrameworkId?: string | undefined;
  AssessmentTargetSummary?: AssessmentTargetSummary | undefined;
  FrameworkSummary?: FrameworkSummary | undefined;
  AssessmentResult?: AssessmentResult | undefined;
  CreatedAt?: string | undefined;
  ExpiresAt?: string | undefined;
  ControlAssessments?: ControlAssessment[] | undefined;
  NextToken?: string | undefined;
}
export interface DescribeChangeSetRequest {
  Catalog: string;
  ChangeSetId: string;
}
export type ChangeSetName = string;
export type Intent = "VALIDATE" | "APPLY" | (string & {});
export type ChangeStatus =
  | "PREPARING"
  | "APPLYING"
  | "SUCCEEDED"
  | "CANCELLED"
  | "FAILED"
  | (string & {});
export type FailureCode = "CLIENT_ERROR" | "SERVER_FAULT" | (string & {});
export type ExceptionMessageContent = string;
export type ChangeType = string;
export interface Entity {
  Type: string;
  Identifier?: string | undefined;
}
export type Json = string;
export type ErrorCodeString = string;
export interface ErrorDetail {
  ErrorCode?: string | undefined;
  ErrorMessage?: string | undefined;
}
export type ErrorDetailList = ErrorDetail[];
export type ChangeName = string;
export interface ChangeSummary {
  ChangeType?: string | undefined;
  Entity?: Entity | undefined;
  Details?: string | undefined;
  DetailsDocument?: any | undefined;
  ErrorDetailList?: ErrorDetail[] | undefined;
  ChangeName?: string | undefined;
}
export type ChangeSetDescription = ChangeSummary[];
export interface DescribeChangeSetResponse {
  ChangeSetId?: string | undefined;
  ChangeSetArn?: string | undefined;
  ChangeSetName?: string | undefined;
  Intent?: Intent | undefined;
  StartTime?: string | undefined;
  EndTime?: string | undefined;
  Status?: ChangeStatus | undefined;
  FailureCode?: FailureCode | undefined;
  FailureDescription?: string | undefined;
  ChangeSet?: ChangeSummary[] | undefined;
}
export interface DescribeEntityRequest {
  Catalog: string;
  EntityId: string;
}
export interface DescribeEntityResponse {
  EntityType?: string | undefined;
  EntityIdentifier?: string | undefined;
  EntityArn?: string | undefined;
  LastModifiedDate?: string | undefined;
  Details?: string | undefined;
  DetailsDocument?: any | undefined;
}
export interface GetResourcePolicyRequest {
  ResourceArn: string;
}
export type ResourcePolicyJson = string;
export interface GetResourcePolicyResponse {
  Policy?: string | undefined;
}
export type FrameworkId = string;
export type EntityIdList = string[];
export interface AssessmentTargetFilter {
  EntityId?: string | undefined;
  ChangeSetId?: string | undefined;
  EntityIds?: string[] | undefined;
}
export interface AMISecurityFilters {
  DeliveryOptionId?: string | undefined;
}
export interface ContainerSecurityFilters {
  DeliveryOptionId?: string | undefined;
}
export type FrameworkFilters =
  | { AMISecurityFilters: AMISecurityFilters; ContainerSecurityFilters?: undefined }
  | { AMISecurityFilters?: undefined; ContainerSecurityFilters: ContainerSecurityFilters };
export type ListAssessmentsMaxResultInteger = number;
export interface ListAssessmentsRequest {
  Catalog: string;
  FrameworkId?: string | undefined;
  AssessmentTargetFilter?: AssessmentTargetFilter | undefined;
  FrameworkFilters?: FrameworkFilters | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface AssessmentSummary {
  AssessmentArn?: string | undefined;
  AssessmentId?: string | undefined;
  FrameworkId?: string | undefined;
  AssessmentTargetSummary?: AssessmentTargetSummary | undefined;
  FrameworkSummary?: FrameworkSummary | undefined;
  AssessmentResult?: AssessmentResult | undefined;
  CreatedAt?: string | undefined;
  ExpiresAt?: string | undefined;
}
export type AssessmentSummaryList = AssessmentSummary[];
export interface ListAssessmentsResponse {
  AssessmentSummaryList?: AssessmentSummary[] | undefined;
  NextToken?: string | undefined;
}
export type FilterName = string;
export type FilterValueContent = string;
export type ValueList = string[];
export interface Filter {
  Name?: string | undefined;
  ValueList?: string[] | undefined;
}
export type FilterList = Filter[];
export type SortBy = string;
export type SortOrder = "ASCENDING" | "DESCENDING" | (string & {});
export interface Sort {
  SortBy?: string | undefined;
  SortOrder?: SortOrder | undefined;
}
export type ListChangeSetsMaxResultInteger = number;
export interface ListChangeSetsRequest {
  Catalog: string;
  FilterList?: Filter[] | undefined;
  Sort?: Sort | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ResourceIdList = string[];
export interface ChangeSetSummaryListItem {
  ChangeSetId?: string | undefined;
  ChangeSetArn?: string | undefined;
  ChangeSetName?: string | undefined;
  StartTime?: string | undefined;
  EndTime?: string | undefined;
  Status?: ChangeStatus | undefined;
  EntityIdList?: string[] | undefined;
  FailureCode?: FailureCode | undefined;
}
export type ChangeSetSummaryList = ChangeSetSummaryListItem[];
export interface ListChangeSetsResponse {
  ChangeSetSummaryList?: ChangeSetSummaryListItem[] | undefined;
  NextToken?: string | undefined;
}
export type ListEntitiesMaxResultInteger = number;
export type OwnershipType = "SELF" | "SHARED" | (string & {});
export type DataProductEntityIdString = string;
export type DataProductEntityIdFilterValueList = string[];
export interface DataProductEntityIdFilter {
  ValueList?: string[] | undefined;
}
export type DataProductTitleString = string;
export type DataProductTitleFilterValueList = string[];
export interface DataProductTitleFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export type DataProductVisibilityString =
  | "Limited"
  | "Public"
  | "Restricted"
  | "Unavailable"
  | "Draft"
  | (string & {});
export type DataProductVisibilityFilterValueList = DataProductVisibilityString[];
export interface DataProductVisibilityFilter {
  ValueList?: DataProductVisibilityString[] | undefined;
}
export interface DataProductLastModifiedDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface DataProductLastModifiedDateFilter {
  DateRange?: DataProductLastModifiedDateFilterDateRange | undefined;
}
export interface DataProductFilters {
  EntityId?: DataProductEntityIdFilter | undefined;
  ProductTitle?: DataProductTitleFilter | undefined;
  Visibility?: DataProductVisibilityFilter | undefined;
  LastModifiedDate?: DataProductLastModifiedDateFilter | undefined;
}
export type SaaSProductEntityIdString = string;
export type SaaSProductEntityIdFilterValueList = string[];
export interface SaaSProductEntityIdFilter {
  ValueList?: string[] | undefined;
}
export type SaaSProductTitleString = string;
export type SaaSProductTitleFilterValueList = string[];
export interface SaaSProductTitleFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export type SaaSProductVisibilityString =
  | "Limited"
  | "Public"
  | "Restricted"
  | "Draft"
  | (string & {});
export type SaaSProductVisibilityFilterValueList = SaaSProductVisibilityString[];
export interface SaaSProductVisibilityFilter {
  ValueList?: SaaSProductVisibilityString[] | undefined;
}
export interface SaaSProductLastModifiedDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface SaaSProductLastModifiedDateFilter {
  DateRange?: SaaSProductLastModifiedDateFilterDateRange | undefined;
}
export interface SaaSProductFilters {
  EntityId?: SaaSProductEntityIdFilter | undefined;
  ProductTitle?: SaaSProductTitleFilter | undefined;
  Visibility?: SaaSProductVisibilityFilter | undefined;
  LastModifiedDate?: SaaSProductLastModifiedDateFilter | undefined;
}
export type AmiProductEntityIdString = string;
export type AmiProductEntityIdFilterValueList = string[];
export interface AmiProductEntityIdFilter {
  ValueList?: string[] | undefined;
}
export interface AmiProductLastModifiedDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface AmiProductLastModifiedDateFilter {
  DateRange?: AmiProductLastModifiedDateFilterDateRange | undefined;
}
export type AmiProductTitleString = string;
export type AmiProductTitleFilterValueList = string[];
export interface AmiProductTitleFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export type AmiProductVisibilityString =
  | "Limited"
  | "Public"
  | "Restricted"
  | "Draft"
  | (string & {});
export type AmiProductVisibilityFilterValueList = AmiProductVisibilityString[];
export interface AmiProductVisibilityFilter {
  ValueList?: AmiProductVisibilityString[] | undefined;
}
export interface AmiProductFilters {
  EntityId?: AmiProductEntityIdFilter | undefined;
  LastModifiedDate?: AmiProductLastModifiedDateFilter | undefined;
  ProductTitle?: AmiProductTitleFilter | undefined;
  Visibility?: AmiProductVisibilityFilter | undefined;
}
export type OfferEntityIdString = string;
export type OfferEntityIdFilterValueList = string[];
export interface OfferEntityIdFilter {
  ValueList?: string[] | undefined;
}
export type OfferNameString = string;
export type OfferNameFilterValueList = string[];
export interface OfferNameFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export type OfferProductIdString = string;
export type OfferProductIdFilterValueList = string[];
export interface OfferProductIdFilter {
  ValueList?: string[] | undefined;
}
export type OfferResaleAuthorizationIdString = string;
export type OfferResaleAuthorizationIdFilterValueList = string[];
export interface OfferResaleAuthorizationIdFilter {
  ValueList?: string[] | undefined;
}
export type OfferSubsidiaryAuthorizationIdString = string;
export type OfferSubsidiaryAuthorizationIdFilterValueList = string[];
export interface OfferSubsidiaryAuthorizationIdFilter {
  ValueList?: string[] | undefined;
}
export interface OfferReleaseDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface OfferReleaseDateFilter {
  DateRange?: OfferReleaseDateFilterDateRange | undefined;
}
export interface OfferAvailabilityEndDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface OfferAvailabilityEndDateFilter {
  DateRange?: OfferAvailabilityEndDateFilterDateRange | undefined;
}
export type OfferBuyerAccountsFilterWildcard = string;
export interface OfferBuyerAccountsFilter {
  WildCardValue?: string | undefined;
}
export type OfferStateString = "Draft" | "Released" | (string & {});
export type OfferStateFilterValueList = OfferStateString[];
export interface OfferStateFilter {
  ValueList?: OfferStateString[] | undefined;
}
export type OfferTargetingString =
  | "BuyerAccounts"
  | "ParticipatingPrograms"
  | "CountryCodes"
  | "None"
  | (string & {});
export type OfferTargetingFilterValueList = OfferTargetingString[];
export interface OfferTargetingFilter {
  ValueList?: OfferTargetingString[] | undefined;
}
export interface OfferLastModifiedDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface OfferLastModifiedDateFilter {
  DateRange?: OfferLastModifiedDateFilterDateRange | undefined;
}
export type OfferSetIdString = string;
export type OfferSetIdFilterValueList = string[];
export interface OfferSetIdFilter {
  ValueList?: string[] | undefined;
}
export type OfferTargetAgreementIdString = string;
export type OfferTargetAgreementIdFilterValueList = string[];
export interface OfferTargetAgreementIdFilter {
  ValueList?: string[] | undefined;
}
export type OfferTargetAgreementIntentString = "Renew" | "Amend" | (string & {});
export type OfferTargetAgreementIntentFilterValueList = OfferTargetAgreementIntentString[];
export interface OfferTargetAgreementIntentFilter {
  ValueList?: OfferTargetAgreementIntentString[] | undefined;
}
export type OfferCreatedBySourceString = "Seller" | "AwsMarketplace" | (string & {});
export type OfferCreatedBySourceFilterValueList = OfferCreatedBySourceString[];
export interface OfferCreatedBySourceFilter {
  ValueList?: OfferCreatedBySourceString[] | undefined;
}
export interface OfferFilters {
  EntityId?: OfferEntityIdFilter | undefined;
  Name?: OfferNameFilter | undefined;
  ProductId?: OfferProductIdFilter | undefined;
  ResaleAuthorizationId?: OfferResaleAuthorizationIdFilter | undefined;
  SubsidiaryAuthorizationId?: OfferSubsidiaryAuthorizationIdFilter | undefined;
  ReleaseDate?: OfferReleaseDateFilter | undefined;
  AvailabilityEndDate?: OfferAvailabilityEndDateFilter | undefined;
  BuyerAccounts?: OfferBuyerAccountsFilter | undefined;
  State?: OfferStateFilter | undefined;
  Targeting?: OfferTargetingFilter | undefined;
  LastModifiedDate?: OfferLastModifiedDateFilter | undefined;
  OfferSetId?: OfferSetIdFilter | undefined;
  TargetAgreementId?: OfferTargetAgreementIdFilter | undefined;
  TargetAgreementIntent?: OfferTargetAgreementIntentFilter | undefined;
  CreatedBySource?: OfferCreatedBySourceFilter | undefined;
}
export type PrincipalOfferEntityIdString = string;
export type PrincipalOfferEntityIdFilterValueList = string[];
export interface PrincipalOfferEntityIdFilter {
  ValueList?: string[] | undefined;
}
export type PrincipalOfferNameString = string;
export type PrincipalOfferNameFilterValueList = string[];
export interface PrincipalOfferNameFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export interface PrincipalOfferReleaseDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface PrincipalOfferReleaseDateFilter {
  DateRange?: PrincipalOfferReleaseDateFilterDateRange | undefined;
}
export interface PrincipalOfferAvailabilityEndDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface PrincipalOfferAvailabilityEndDateFilter {
  DateRange?: PrincipalOfferAvailabilityEndDateFilterDateRange | undefined;
}
export type PrincipalOfferBuyerAccountsFilterWildcard = string;
export interface PrincipalOfferBuyerAccountsFilter {
  WildCardValue?: string | undefined;
}
export type PrincipalOfferStateString = "Draft" | "Released" | (string & {});
export type PrincipalOfferStateFilterValueList = PrincipalOfferStateString[];
export interface PrincipalOfferStateFilter {
  ValueList?: PrincipalOfferStateString[] | undefined;
}
export interface PrincipalOfferLastModifiedDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface PrincipalOfferLastModifiedDateFilter {
  DateRange?: PrincipalOfferLastModifiedDateFilterDateRange | undefined;
}
export type PrincipalOfferTargetAgreementIdString = string;
export type PrincipalOfferTargetAgreementIdFilterValueList = string[];
export interface PrincipalOfferTargetAgreementIdFilter {
  ValueList?: string[] | undefined;
}
export type PrincipalOfferTargetAgreementIntentString = "Amend" | (string & {});
export type PrincipalOfferTargetAgreementIntentFilterValueList =
  PrincipalOfferTargetAgreementIntentString[];
export interface PrincipalOfferTargetAgreementIntentFilter {
  ValueList?: PrincipalOfferTargetAgreementIntentString[] | undefined;
}
export type PrincipalOfferAcceptanceStrategyString = "AutoAcceptance" | (string & {});
export type PrincipalOfferAcceptanceStrategyFilterValueList =
  PrincipalOfferAcceptanceStrategyString[];
export interface PrincipalOfferAcceptanceStrategyFilter {
  ValueList?: PrincipalOfferAcceptanceStrategyString[] | undefined;
}
export interface PrincipalOfferFilters {
  EntityId?: PrincipalOfferEntityIdFilter | undefined;
  Name?: PrincipalOfferNameFilter | undefined;
  ReleaseDate?: PrincipalOfferReleaseDateFilter | undefined;
  AvailabilityEndDate?: PrincipalOfferAvailabilityEndDateFilter | undefined;
  BuyerAccounts?: PrincipalOfferBuyerAccountsFilter | undefined;
  State?: PrincipalOfferStateFilter | undefined;
  LastModifiedDate?: PrincipalOfferLastModifiedDateFilter | undefined;
  TargetAgreementId?: PrincipalOfferTargetAgreementIdFilter | undefined;
  TargetAgreementIntent?: PrincipalOfferTargetAgreementIntentFilter | undefined;
  AcceptanceStrategy?: PrincipalOfferAcceptanceStrategyFilter | undefined;
}
export type ContainerProductEntityIdString = string;
export type ContainerProductEntityIdFilterValueList = string[];
export interface ContainerProductEntityIdFilter {
  ValueList?: string[] | undefined;
}
export interface ContainerProductLastModifiedDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface ContainerProductLastModifiedDateFilter {
  DateRange?: ContainerProductLastModifiedDateFilterDateRange | undefined;
}
export type ContainerProductTitleString = string;
export type ContainerProductTitleFilterValueList = string[];
export interface ContainerProductTitleFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export type ContainerProductVisibilityString =
  | "Limited"
  | "Public"
  | "Restricted"
  | "Draft"
  | (string & {});
export type ContainerProductVisibilityFilterValueList = ContainerProductVisibilityString[];
export interface ContainerProductVisibilityFilter {
  ValueList?: ContainerProductVisibilityString[] | undefined;
}
export interface ContainerProductFilters {
  EntityId?: ContainerProductEntityIdFilter | undefined;
  LastModifiedDate?: ContainerProductLastModifiedDateFilter | undefined;
  ProductTitle?: ContainerProductTitleFilter | undefined;
  Visibility?: ContainerProductVisibilityFilter | undefined;
}
export type ResaleAuthorizationEntityIdString = string;
export type ResaleAuthorizationEntityIdFilterValueList = string[];
export interface ResaleAuthorizationEntityIdFilter {
  ValueList?: string[] | undefined;
}
export type ResaleAuthorizationNameString = string;
export type ResaleAuthorizationNameFilterValueList = string[];
export type ResaleAuthorizationNameFilterWildcard = string;
export interface ResaleAuthorizationNameFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export type ResaleAuthorizationProductIdString = string;
export type ResaleAuthorizationProductIdFilterValueList = string[];
export type ResaleAuthorizationProductIdFilterWildcard = string;
export interface ResaleAuthorizationProductIdFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export interface ResaleAuthorizationCreatedDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export type ResaleAuthorizationCreatedDateFilterValueList = string[];
export interface ResaleAuthorizationCreatedDateFilter {
  DateRange?: ResaleAuthorizationCreatedDateFilterDateRange | undefined;
  ValueList?: string[] | undefined;
}
export interface ResaleAuthorizationAvailabilityEndDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export type ResaleAuthorizationAvailabilityEndDateFilterValueList = string[];
export interface ResaleAuthorizationAvailabilityEndDateFilter {
  DateRange?: ResaleAuthorizationAvailabilityEndDateFilterDateRange | undefined;
  ValueList?: string[] | undefined;
}
export type ResaleAuthorizationManufacturerAccountIdString = string;
export type ResaleAuthorizationManufacturerAccountIdFilterValueList = string[];
export type ResaleAuthorizationManufacturerAccountIdFilterWildcard = string;
export interface ResaleAuthorizationManufacturerAccountIdFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export type ResaleAuthorizationProductNameString = string;
export type ResaleAuthorizationProductNameFilterValueList = string[];
export type ResaleAuthorizationProductNameFilterWildcard = string;
export interface ResaleAuthorizationProductNameFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export type ResaleAuthorizationManufacturerLegalNameString = string;
export type ResaleAuthorizationManufacturerLegalNameFilterValueList = string[];
export type ResaleAuthorizationManufacturerLegalNameFilterWildcard = string;
export interface ResaleAuthorizationManufacturerLegalNameFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export type ResaleAuthorizationResellerAccountIDString = string;
export type ResaleAuthorizationResellerAccountIDFilterValueList = string[];
export type ResaleAuthorizationResellerAccountIDFilterWildcard = string;
export interface ResaleAuthorizationResellerAccountIDFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export type ResaleAuthorizationResellerLegalNameString = string;
export type ResaleAuthorizationResellerLegalNameFilterValueList = string[];
export type ResaleAuthorizationResellerLegalNameFilterWildcard = string;
export interface ResaleAuthorizationResellerLegalNameFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export type ResaleAuthorizationStatusString = "Draft" | "Active" | "Restricted" | (string & {});
export type ResaleAuthorizationStatusFilterValueList = ResaleAuthorizationStatusString[];
export interface ResaleAuthorizationStatusFilter {
  ValueList?: ResaleAuthorizationStatusString[] | undefined;
}
export type ResaleAuthorizationOfferExtendedStatusString = string;
export type ResaleAuthorizationOfferExtendedStatusFilterValueList = string[];
export interface ResaleAuthorizationOfferExtendedStatusFilter {
  ValueList?: string[] | undefined;
}
export interface ResaleAuthorizationLastModifiedDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface ResaleAuthorizationLastModifiedDateFilter {
  DateRange?: ResaleAuthorizationLastModifiedDateFilterDateRange | undefined;
}
export type ResaleAuthorizationResellerRoleString =
  | "ChannelPartner"
  | "Distributor"
  | (string & {});
export type ResaleAuthorizationResellerRoleFilterValueList =
  ResaleAuthorizationResellerRoleString[];
export interface ResaleAuthorizationResellerRoleFilter {
  ValueList?: ResaleAuthorizationResellerRoleString[] | undefined;
}
export type ResaleAuthorizationSourceAuthorizationString = string;
export type ResaleAuthorizationSourceAuthorizationFilterValueList = string[];
export interface ResaleAuthorizationSourceAuthorizationFilter {
  ValueList?: string[] | undefined;
}
export type ResaleAuthorizationIssuerAccountIdString = string;
export type ResaleAuthorizationIssuerAccountIdFilterValueList = string[];
export interface ResaleAuthorizationIssuerAccountIdFilter {
  ValueList?: string[] | undefined;
}
export interface ResaleAuthorizationFilters {
  EntityId?: ResaleAuthorizationEntityIdFilter | undefined;
  Name?: ResaleAuthorizationNameFilter | undefined;
  ProductId?: ResaleAuthorizationProductIdFilter | undefined;
  CreatedDate?: ResaleAuthorizationCreatedDateFilter | undefined;
  AvailabilityEndDate?: ResaleAuthorizationAvailabilityEndDateFilter | undefined;
  ManufacturerAccountId?: ResaleAuthorizationManufacturerAccountIdFilter | undefined;
  ProductName?: ResaleAuthorizationProductNameFilter | undefined;
  ManufacturerLegalName?: ResaleAuthorizationManufacturerLegalNameFilter | undefined;
  ResellerAccountID?: ResaleAuthorizationResellerAccountIDFilter | undefined;
  ResellerLegalName?: ResaleAuthorizationResellerLegalNameFilter | undefined;
  Status?: ResaleAuthorizationStatusFilter | undefined;
  OfferExtendedStatus?: ResaleAuthorizationOfferExtendedStatusFilter | undefined;
  LastModifiedDate?: ResaleAuthorizationLastModifiedDateFilter | undefined;
  ResellerRole?: ResaleAuthorizationResellerRoleFilter | undefined;
  SourceAuthorization?: ResaleAuthorizationSourceAuthorizationFilter | undefined;
  IssuerAccountId?: ResaleAuthorizationIssuerAccountIdFilter | undefined;
}
export type MachineLearningProductEntityIdString = string;
export type MachineLearningProductEntityIdFilterValueList = string[];
export interface MachineLearningProductEntityIdFilter {
  ValueList?: string[] | undefined;
}
export interface MachineLearningProductLastModifiedDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface MachineLearningProductLastModifiedDateFilter {
  DateRange?: MachineLearningProductLastModifiedDateFilterDateRange | undefined;
}
export type MachineLearningProductTitleString = string;
export type MachineLearningProductTitleFilterValueList = string[];
export interface MachineLearningProductTitleFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export type MachineLearningProductVisibilityString =
  | "Limited"
  | "Public"
  | "Restricted"
  | "Draft"
  | (string & {});
export type MachineLearningProductVisibilityFilterValueList =
  MachineLearningProductVisibilityString[];
export interface MachineLearningProductVisibilityFilter {
  ValueList?: MachineLearningProductVisibilityString[] | undefined;
}
export interface MachineLearningProductFilters {
  EntityId?: MachineLearningProductEntityIdFilter | undefined;
  LastModifiedDate?: MachineLearningProductLastModifiedDateFilter | undefined;
  ProductTitle?: MachineLearningProductTitleFilter | undefined;
  Visibility?: MachineLearningProductVisibilityFilter | undefined;
}
export type OfferSetEntityIdString = string;
export type OfferSetEntityIdFilterValueList = string[];
export interface OfferSetEntityIdFilter {
  ValueList?: string[] | undefined;
}
export type OfferSetNameString = string;
export type OfferSetNameFilterValueList = string[];
export interface OfferSetNameFilter {
  ValueList?: string[] | undefined;
}
export type OfferSetStateString = "Draft" | "Released" | (string & {});
export type OfferSetStateFilterValueList = OfferSetStateString[];
export interface OfferSetStateFilter {
  ValueList?: OfferSetStateString[] | undefined;
}
export interface OfferSetReleaseDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface OfferSetReleaseDateFilter {
  DateRange?: OfferSetReleaseDateFilterDateRange | undefined;
}
export type OfferSetAssociatedOfferIdsString = string;
export type OfferSetAssociatedOfferIdsFilterValueList = string[];
export interface OfferSetAssociatedOfferIdsFilter {
  ValueList?: string[] | undefined;
}
export type OfferSetSolutionIdString = string;
export type OfferSetSolutionIdFilterValueList = string[];
export interface OfferSetSolutionIdFilter {
  ValueList?: string[] | undefined;
}
export interface OfferSetLastModifiedDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface OfferSetLastModifiedDateFilter {
  DateRange?: OfferSetLastModifiedDateFilterDateRange | undefined;
}
export interface OfferSetFilters {
  EntityId?: OfferSetEntityIdFilter | undefined;
  Name?: OfferSetNameFilter | undefined;
  State?: OfferSetStateFilter | undefined;
  ReleaseDate?: OfferSetReleaseDateFilter | undefined;
  AssociatedOfferIds?: OfferSetAssociatedOfferIdsFilter | undefined;
  SolutionId?: OfferSetSolutionIdFilter | undefined;
  LastModifiedDate?: OfferSetLastModifiedDateFilter | undefined;
}
export type ExpressPrivateOfferConfigurationEntityIdString = string;
export type ExpressPrivateOfferConfigurationEntityIdFilterValueList = string[];
export interface ExpressPrivateOfferConfigurationEntityIdFilter {
  ValueList?: string[] | undefined;
}
export type ExpressPrivateOfferConfigurationProductIdString = string;
export type ExpressPrivateOfferConfigurationProductIdFilterValueList = string[];
export interface ExpressPrivateOfferConfigurationProductIdFilter {
  ValueList?: string[] | undefined;
}
export type ExpressPrivateOfferConfigurationStateString = "ACTIVE" | "INACTIVE" | (string & {});
export type ExpressPrivateOfferConfigurationStateFilterValueList =
  ExpressPrivateOfferConfigurationStateString[];
export interface ExpressPrivateOfferConfigurationStateFilter {
  ValueList?: ExpressPrivateOfferConfigurationStateString[] | undefined;
}
export interface ExpressPrivateOfferConfigurationFilters {
  EntityId?: ExpressPrivateOfferConfigurationEntityIdFilter | undefined;
  ProductId?: ExpressPrivateOfferConfigurationProductIdFilter | undefined;
  State?: ExpressPrivateOfferConfigurationStateFilter | undefined;
}
export type SubsidiaryAuthorizationEntityIdString = string;
export type SubsidiaryAuthorizationEntityIdFilterValueList = string[];
export interface SubsidiaryAuthorizationEntityIdFilter {
  ValueList?: string[] | undefined;
}
export type SubsidiaryAuthorizationStatusString = "Draft" | "Active" | "Restricted" | (string & {});
export type SubsidiaryAuthorizationStatusFilterValueList = SubsidiaryAuthorizationStatusString[];
export interface SubsidiaryAuthorizationStatusFilter {
  ValueList?: SubsidiaryAuthorizationStatusString[] | undefined;
}
export type SubsidiaryAuthorizationResourceIdString = string;
export type SubsidiaryAuthorizationResourceIdFilterValueList = string[];
export interface SubsidiaryAuthorizationResourceIdFilter {
  ValueList?: string[] | undefined;
}
export type SubsidiaryAuthorizationResourceNameString = string;
export type SubsidiaryAuthorizationResourceNameFilterValueList = string[];
export type SubsidiaryAuthorizationResourceNameFilterWildcard = string;
export interface SubsidiaryAuthorizationResourceNameFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export type SubsidiaryAuthorizationNameString = string;
export type SubsidiaryAuthorizationNameFilterValueList = string[];
export type SubsidiaryAuthorizationNameFilterWildcard = string;
export interface SubsidiaryAuthorizationNameFilter {
  ValueList?: string[] | undefined;
  WildCardValue?: string | undefined;
}
export type SubsidiaryAuthorizationSubsidiaryAccountIdString = string;
export type SubsidiaryAuthorizationSubsidiaryAccountIdFilterValueList = string[];
export interface SubsidiaryAuthorizationSubsidiaryAccountIdFilter {
  ValueList?: string[] | undefined;
}
export interface SubsidiaryAuthorizationCreatedDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface SubsidiaryAuthorizationCreatedDateFilter {
  DateRange?: SubsidiaryAuthorizationCreatedDateFilterDateRange | undefined;
}
export interface SubsidiaryAuthorizationLastModifiedDateFilterDateRange {
  AfterValue?: string | undefined;
  BeforeValue?: string | undefined;
}
export interface SubsidiaryAuthorizationLastModifiedDateFilter {
  DateRange?: SubsidiaryAuthorizationLastModifiedDateFilterDateRange | undefined;
}
export interface SubsidiaryAuthorizationFilters {
  EntityId?: SubsidiaryAuthorizationEntityIdFilter | undefined;
  Status?: SubsidiaryAuthorizationStatusFilter | undefined;
  ResourceId?: SubsidiaryAuthorizationResourceIdFilter | undefined;
  ResourceName?: SubsidiaryAuthorizationResourceNameFilter | undefined;
  Name?: SubsidiaryAuthorizationNameFilter | undefined;
  SubsidiaryAccountId?: SubsidiaryAuthorizationSubsidiaryAccountIdFilter | undefined;
  CreatedDate?: SubsidiaryAuthorizationCreatedDateFilter | undefined;
  LastModifiedDate?: SubsidiaryAuthorizationLastModifiedDateFilter | undefined;
}
export type EntityTypeFilters =
  | {
      DataProductFilters: DataProductFilters;
      SaaSProductFilters?: undefined;
      AmiProductFilters?: undefined;
      OfferFilters?: undefined;
      PrincipalOfferFilters?: undefined;
      ContainerProductFilters?: undefined;
      ResaleAuthorizationFilters?: undefined;
      MachineLearningProductFilters?: undefined;
      OfferSetFilters?: undefined;
      ExpressPrivateOfferConfigurationFilters?: undefined;
      SubsidiaryAuthorizationFilters?: undefined;
    }
  | {
      DataProductFilters?: undefined;
      SaaSProductFilters: SaaSProductFilters;
      AmiProductFilters?: undefined;
      OfferFilters?: undefined;
      PrincipalOfferFilters?: undefined;
      ContainerProductFilters?: undefined;
      ResaleAuthorizationFilters?: undefined;
      MachineLearningProductFilters?: undefined;
      OfferSetFilters?: undefined;
      ExpressPrivateOfferConfigurationFilters?: undefined;
      SubsidiaryAuthorizationFilters?: undefined;
    }
  | {
      DataProductFilters?: undefined;
      SaaSProductFilters?: undefined;
      AmiProductFilters: AmiProductFilters;
      OfferFilters?: undefined;
      PrincipalOfferFilters?: undefined;
      ContainerProductFilters?: undefined;
      ResaleAuthorizationFilters?: undefined;
      MachineLearningProductFilters?: undefined;
      OfferSetFilters?: undefined;
      ExpressPrivateOfferConfigurationFilters?: undefined;
      SubsidiaryAuthorizationFilters?: undefined;
    }
  | {
      DataProductFilters?: undefined;
      SaaSProductFilters?: undefined;
      AmiProductFilters?: undefined;
      OfferFilters: OfferFilters;
      PrincipalOfferFilters?: undefined;
      ContainerProductFilters?: undefined;
      ResaleAuthorizationFilters?: undefined;
      MachineLearningProductFilters?: undefined;
      OfferSetFilters?: undefined;
      ExpressPrivateOfferConfigurationFilters?: undefined;
      SubsidiaryAuthorizationFilters?: undefined;
    }
  | {
      DataProductFilters?: undefined;
      SaaSProductFilters?: undefined;
      AmiProductFilters?: undefined;
      OfferFilters?: undefined;
      PrincipalOfferFilters: PrincipalOfferFilters;
      ContainerProductFilters?: undefined;
      ResaleAuthorizationFilters?: undefined;
      MachineLearningProductFilters?: undefined;
      OfferSetFilters?: undefined;
      ExpressPrivateOfferConfigurationFilters?: undefined;
      SubsidiaryAuthorizationFilters?: undefined;
    }
  | {
      DataProductFilters?: undefined;
      SaaSProductFilters?: undefined;
      AmiProductFilters?: undefined;
      OfferFilters?: undefined;
      PrincipalOfferFilters?: undefined;
      ContainerProductFilters: ContainerProductFilters;
      ResaleAuthorizationFilters?: undefined;
      MachineLearningProductFilters?: undefined;
      OfferSetFilters?: undefined;
      ExpressPrivateOfferConfigurationFilters?: undefined;
      SubsidiaryAuthorizationFilters?: undefined;
    }
  | {
      DataProductFilters?: undefined;
      SaaSProductFilters?: undefined;
      AmiProductFilters?: undefined;
      OfferFilters?: undefined;
      PrincipalOfferFilters?: undefined;
      ContainerProductFilters?: undefined;
      ResaleAuthorizationFilters: ResaleAuthorizationFilters;
      MachineLearningProductFilters?: undefined;
      OfferSetFilters?: undefined;
      ExpressPrivateOfferConfigurationFilters?: undefined;
      SubsidiaryAuthorizationFilters?: undefined;
    }
  | {
      DataProductFilters?: undefined;
      SaaSProductFilters?: undefined;
      AmiProductFilters?: undefined;
      OfferFilters?: undefined;
      PrincipalOfferFilters?: undefined;
      ContainerProductFilters?: undefined;
      ResaleAuthorizationFilters?: undefined;
      MachineLearningProductFilters: MachineLearningProductFilters;
      OfferSetFilters?: undefined;
      ExpressPrivateOfferConfigurationFilters?: undefined;
      SubsidiaryAuthorizationFilters?: undefined;
    }
  | {
      DataProductFilters?: undefined;
      SaaSProductFilters?: undefined;
      AmiProductFilters?: undefined;
      OfferFilters?: undefined;
      PrincipalOfferFilters?: undefined;
      ContainerProductFilters?: undefined;
      ResaleAuthorizationFilters?: undefined;
      MachineLearningProductFilters?: undefined;
      OfferSetFilters: OfferSetFilters;
      ExpressPrivateOfferConfigurationFilters?: undefined;
      SubsidiaryAuthorizationFilters?: undefined;
    }
  | {
      DataProductFilters?: undefined;
      SaaSProductFilters?: undefined;
      AmiProductFilters?: undefined;
      OfferFilters?: undefined;
      PrincipalOfferFilters?: undefined;
      ContainerProductFilters?: undefined;
      ResaleAuthorizationFilters?: undefined;
      MachineLearningProductFilters?: undefined;
      OfferSetFilters?: undefined;
      ExpressPrivateOfferConfigurationFilters: ExpressPrivateOfferConfigurationFilters;
      SubsidiaryAuthorizationFilters?: undefined;
    }
  | {
      DataProductFilters?: undefined;
      SaaSProductFilters?: undefined;
      AmiProductFilters?: undefined;
      OfferFilters?: undefined;
      PrincipalOfferFilters?: undefined;
      ContainerProductFilters?: undefined;
      ResaleAuthorizationFilters?: undefined;
      MachineLearningProductFilters?: undefined;
      OfferSetFilters?: undefined;
      ExpressPrivateOfferConfigurationFilters?: undefined;
      SubsidiaryAuthorizationFilters: SubsidiaryAuthorizationFilters;
    };
export type DataProductSortBy =
  | "EntityId"
  | "ProductTitle"
  | "Visibility"
  | "LastModifiedDate"
  | (string & {});
export interface DataProductSort {
  SortBy?: DataProductSortBy | undefined;
  SortOrder?: SortOrder | undefined;
}
export type SaaSProductSortBy =
  | "EntityId"
  | "ProductTitle"
  | "Visibility"
  | "LastModifiedDate"
  | "DeliveryOptionTypes"
  | (string & {});
export interface SaaSProductSort {
  SortBy?: SaaSProductSortBy | undefined;
  SortOrder?: SortOrder | undefined;
}
export type AmiProductSortBy =
  | "EntityId"
  | "LastModifiedDate"
  | "ProductTitle"
  | "Visibility"
  | (string & {});
export interface AmiProductSort {
  SortBy?: AmiProductSortBy | undefined;
  SortOrder?: SortOrder | undefined;
}
export type OfferSortBy =
  | "EntityId"
  | "Name"
  | "ProductId"
  | "ResaleAuthorizationId"
  | "SubsidiaryAuthorizationId"
  | "ReleaseDate"
  | "AvailabilityEndDate"
  | "BuyerAccounts"
  | "State"
  | "Targeting"
  | "LastModifiedDate"
  | "OfferSetId"
  | "TargetAgreementId"
  | "TargetAgreementIntent"
  | "CreatedBySource"
  | (string & {});
export interface OfferSort {
  SortBy?: OfferSortBy | undefined;
  SortOrder?: SortOrder | undefined;
}
export type PrincipalOfferSortBy =
  | "EntityId"
  | "Name"
  | "ReleaseDate"
  | "AvailabilityEndDate"
  | "BuyerAccounts"
  | "State"
  | "LastModifiedDate"
  | "TargetAgreementId"
  | "TargetAgreementIntent"
  | "AcceptanceStrategy"
  | (string & {});
export interface PrincipalOfferSort {
  SortBy?: PrincipalOfferSortBy | undefined;
  SortOrder?: SortOrder | undefined;
}
export type ContainerProductSortBy =
  | "EntityId"
  | "LastModifiedDate"
  | "ProductTitle"
  | "Visibility"
  | "CompatibleAWSServices"
  | (string & {});
export interface ContainerProductSort {
  SortBy?: ContainerProductSortBy | undefined;
  SortOrder?: SortOrder | undefined;
}
export type ResaleAuthorizationSortBy =
  | "EntityId"
  | "Name"
  | "ProductId"
  | "ProductName"
  | "ManufacturerAccountId"
  | "ManufacturerLegalName"
  | "ResellerAccountID"
  | "ResellerLegalName"
  | "Status"
  | "OfferExtendedStatus"
  | "CreatedDate"
  | "AvailabilityEndDate"
  | "LastModifiedDate"
  | "ResellerRole"
  | "SourceAuthorization"
  | "IssuerAccountId"
  | (string & {});
export interface ResaleAuthorizationSort {
  SortBy?: ResaleAuthorizationSortBy | undefined;
  SortOrder?: SortOrder | undefined;
}
export type MachineLearningProductSortBy =
  | "EntityId"
  | "LastModifiedDate"
  | "ProductTitle"
  | "Visibility"
  | (string & {});
export interface MachineLearningProductSort {
  SortBy?: MachineLearningProductSortBy | undefined;
  SortOrder?: SortOrder | undefined;
}
export type OfferSetSortBy =
  | "Name"
  | "State"
  | "ReleaseDate"
  | "SolutionId"
  | "EntityId"
  | "LastModifiedDate"
  | (string & {});
export interface OfferSetSort {
  SortBy?: OfferSetSortBy | undefined;
  SortOrder?: SortOrder | undefined;
}
export type ExpressPrivateOfferConfigurationSortBy =
  | "EntityId"
  | "LastModifiedDate"
  | "ProductId"
  | "State"
  | (string & {});
export interface ExpressPrivateOfferConfigurationSort {
  SortBy?: ExpressPrivateOfferConfigurationSortBy | undefined;
  SortOrder?: SortOrder | undefined;
}
export type SubsidiaryAuthorizationSortBy =
  | "EntityId"
  | "Status"
  | "ResourceId"
  | "SubsidiaryAccountId"
  | "CreatedDate"
  | "LastModifiedDate"
  | (string & {});
export interface SubsidiaryAuthorizationSort {
  SortBy?: SubsidiaryAuthorizationSortBy | undefined;
  SortOrder?: SortOrder | undefined;
}
export type EntityTypeSort =
  | {
      DataProductSort: DataProductSort;
      SaaSProductSort?: undefined;
      AmiProductSort?: undefined;
      OfferSort?: undefined;
      PrincipalOfferSort?: undefined;
      ContainerProductSort?: undefined;
      ResaleAuthorizationSort?: undefined;
      MachineLearningProductSort?: undefined;
      OfferSetSort?: undefined;
      ExpressPrivateOfferConfigurationSort?: undefined;
      SubsidiaryAuthorizationSort?: undefined;
    }
  | {
      DataProductSort?: undefined;
      SaaSProductSort: SaaSProductSort;
      AmiProductSort?: undefined;
      OfferSort?: undefined;
      PrincipalOfferSort?: undefined;
      ContainerProductSort?: undefined;
      ResaleAuthorizationSort?: undefined;
      MachineLearningProductSort?: undefined;
      OfferSetSort?: undefined;
      ExpressPrivateOfferConfigurationSort?: undefined;
      SubsidiaryAuthorizationSort?: undefined;
    }
  | {
      DataProductSort?: undefined;
      SaaSProductSort?: undefined;
      AmiProductSort: AmiProductSort;
      OfferSort?: undefined;
      PrincipalOfferSort?: undefined;
      ContainerProductSort?: undefined;
      ResaleAuthorizationSort?: undefined;
      MachineLearningProductSort?: undefined;
      OfferSetSort?: undefined;
      ExpressPrivateOfferConfigurationSort?: undefined;
      SubsidiaryAuthorizationSort?: undefined;
    }
  | {
      DataProductSort?: undefined;
      SaaSProductSort?: undefined;
      AmiProductSort?: undefined;
      OfferSort: OfferSort;
      PrincipalOfferSort?: undefined;
      ContainerProductSort?: undefined;
      ResaleAuthorizationSort?: undefined;
      MachineLearningProductSort?: undefined;
      OfferSetSort?: undefined;
      ExpressPrivateOfferConfigurationSort?: undefined;
      SubsidiaryAuthorizationSort?: undefined;
    }
  | {
      DataProductSort?: undefined;
      SaaSProductSort?: undefined;
      AmiProductSort?: undefined;
      OfferSort?: undefined;
      PrincipalOfferSort: PrincipalOfferSort;
      ContainerProductSort?: undefined;
      ResaleAuthorizationSort?: undefined;
      MachineLearningProductSort?: undefined;
      OfferSetSort?: undefined;
      ExpressPrivateOfferConfigurationSort?: undefined;
      SubsidiaryAuthorizationSort?: undefined;
    }
  | {
      DataProductSort?: undefined;
      SaaSProductSort?: undefined;
      AmiProductSort?: undefined;
      OfferSort?: undefined;
      PrincipalOfferSort?: undefined;
      ContainerProductSort: ContainerProductSort;
      ResaleAuthorizationSort?: undefined;
      MachineLearningProductSort?: undefined;
      OfferSetSort?: undefined;
      ExpressPrivateOfferConfigurationSort?: undefined;
      SubsidiaryAuthorizationSort?: undefined;
    }
  | {
      DataProductSort?: undefined;
      SaaSProductSort?: undefined;
      AmiProductSort?: undefined;
      OfferSort?: undefined;
      PrincipalOfferSort?: undefined;
      ContainerProductSort?: undefined;
      ResaleAuthorizationSort: ResaleAuthorizationSort;
      MachineLearningProductSort?: undefined;
      OfferSetSort?: undefined;
      ExpressPrivateOfferConfigurationSort?: undefined;
      SubsidiaryAuthorizationSort?: undefined;
    }
  | {
      DataProductSort?: undefined;
      SaaSProductSort?: undefined;
      AmiProductSort?: undefined;
      OfferSort?: undefined;
      PrincipalOfferSort?: undefined;
      ContainerProductSort?: undefined;
      ResaleAuthorizationSort?: undefined;
      MachineLearningProductSort: MachineLearningProductSort;
      OfferSetSort?: undefined;
      ExpressPrivateOfferConfigurationSort?: undefined;
      SubsidiaryAuthorizationSort?: undefined;
    }
  | {
      DataProductSort?: undefined;
      SaaSProductSort?: undefined;
      AmiProductSort?: undefined;
      OfferSort?: undefined;
      PrincipalOfferSort?: undefined;
      ContainerProductSort?: undefined;
      ResaleAuthorizationSort?: undefined;
      MachineLearningProductSort?: undefined;
      OfferSetSort: OfferSetSort;
      ExpressPrivateOfferConfigurationSort?: undefined;
      SubsidiaryAuthorizationSort?: undefined;
    }
  | {
      DataProductSort?: undefined;
      SaaSProductSort?: undefined;
      AmiProductSort?: undefined;
      OfferSort?: undefined;
      PrincipalOfferSort?: undefined;
      ContainerProductSort?: undefined;
      ResaleAuthorizationSort?: undefined;
      MachineLearningProductSort?: undefined;
      OfferSetSort?: undefined;
      ExpressPrivateOfferConfigurationSort: ExpressPrivateOfferConfigurationSort;
      SubsidiaryAuthorizationSort?: undefined;
    }
  | {
      DataProductSort?: undefined;
      SaaSProductSort?: undefined;
      AmiProductSort?: undefined;
      OfferSort?: undefined;
      PrincipalOfferSort?: undefined;
      ContainerProductSort?: undefined;
      ResaleAuthorizationSort?: undefined;
      MachineLearningProductSort?: undefined;
      OfferSetSort?: undefined;
      ExpressPrivateOfferConfigurationSort?: undefined;
      SubsidiaryAuthorizationSort: SubsidiaryAuthorizationSort;
    };
export interface ListEntitiesRequest {
  Catalog: string;
  EntityType: string;
  FilterList?: Filter[] | undefined;
  Sort?: Sort | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  OwnershipType?: OwnershipType | undefined;
  EntityTypeFilters?: EntityTypeFilters | undefined;
  EntityTypeSort?: EntityTypeSort | undefined;
}
export type EntityNameString = string;
export type VisibilityValue = string;
export interface AmiProductSummary {
  ProductTitle?: string | undefined;
  Visibility?: AmiProductVisibilityString | undefined;
}
export interface ContainerProductSummary {
  ProductTitle?: string | undefined;
  Visibility?: ContainerProductVisibilityString | undefined;
}
export interface DataProductSummary {
  ProductTitle?: string | undefined;
  Visibility?: DataProductVisibilityString | undefined;
}
export interface SaaSProductSummary {
  ProductTitle?: string | undefined;
  Visibility?: SaaSProductVisibilityString | undefined;
}
export type OfferBuyerAccountsString = string;
export type OfferBuyerAccountsList = string[];
export type OfferTargetingList = OfferTargetingString[];
export interface OfferSummary {
  Name?: string | undefined;
  ProductId?: string | undefined;
  ResaleAuthorizationId?: string | undefined;
  SubsidiaryAuthorizationId?: string | undefined;
  ReleaseDate?: string | undefined;
  AvailabilityEndDate?: string | undefined;
  BuyerAccounts?: string[] | undefined;
  State?: OfferStateString | undefined;
  Targeting?: OfferTargetingString[] | undefined;
  OfferSetId?: string | undefined;
  TargetAgreementId?: string | undefined;
  TargetAgreementIntent?: OfferTargetAgreementIntentString | undefined;
  CreatedBySource?: OfferCreatedBySourceString | undefined;
}
export type PrincipalOfferBuyerAccountsString = string;
export type PrincipalOfferBuyerAccountsList = string[];
export interface PrincipalOfferSummary {
  Name?: string | undefined;
  ReleaseDate?: string | undefined;
  AvailabilityEndDate?: string | undefined;
  BuyerAccounts?: string[] | undefined;
  State?: PrincipalOfferStateString | undefined;
  TargetAgreementId?: string | undefined;
  TargetAgreementIntent?: PrincipalOfferTargetAgreementIntentString | undefined;
  AcceptanceStrategy?: PrincipalOfferAcceptanceStrategyString | undefined;
}
export interface ResaleAuthorizationSummary {
  Name?: string | undefined;
  ProductId?: string | undefined;
  ProductName?: string | undefined;
  ManufacturerAccountId?: string | undefined;
  ManufacturerLegalName?: string | undefined;
  ResellerAccountID?: string | undefined;
  ResellerLegalName?: string | undefined;
  Status?: ResaleAuthorizationStatusString | undefined;
  OfferExtendedStatus?: string | undefined;
  CreatedDate?: string | undefined;
  AvailabilityEndDate?: string | undefined;
  ResellerRole?: ResaleAuthorizationResellerRoleString | undefined;
  SourceAuthorization?: string | undefined;
  IssuerAccountId?: string | undefined;
}
export interface MachineLearningProductSummary {
  ProductTitle?: string | undefined;
  Visibility?: MachineLearningProductVisibilityString | undefined;
}
export type OfferSetAssociatedOfferIdsList = string[];
export interface OfferSetSummary {
  Name?: string | undefined;
  State?: OfferSetStateString | undefined;
  ReleaseDate?: string | undefined;
  AssociatedOfferIds?: string[] | undefined;
  SolutionId?: string | undefined;
}
export interface ExpressPrivateOfferConfigurationSummary {
  ProductId?: string | undefined;
  State?: ExpressPrivateOfferConfigurationStateString | undefined;
}
export type SubsidiaryAuthorizationSummaryNameString = string;
export type SubsidiaryAuthorizationSummaryStatusString = string;
export type SubsidiaryAuthorizationSummaryResourceIdString = string;
export type SubsidiaryAuthorizationSummaryResourceNameString = string;
export type SubsidiaryAuthorizationSummarySubsidiaryAccountIdString = string;
export interface SubsidiaryAuthorizationSummary {
  Name?: string | undefined;
  Status?: string | undefined;
  ResourceId?: string | undefined;
  ResourceName?: string | undefined;
  SubsidiaryAccountId?: string | undefined;
  CreatedDate?: string | undefined;
}
export interface EntitySummary {
  Name?: string | undefined;
  EntityType?: string | undefined;
  EntityId?: string | undefined;
  EntityArn?: string | undefined;
  LastModifiedDate?: string | undefined;
  Visibility?: string | undefined;
  AmiProductSummary?: AmiProductSummary | undefined;
  ContainerProductSummary?: ContainerProductSummary | undefined;
  DataProductSummary?: DataProductSummary | undefined;
  SaaSProductSummary?: SaaSProductSummary | undefined;
  OfferSummary?: OfferSummary | undefined;
  PrincipalOfferSummary?: PrincipalOfferSummary | undefined;
  ResaleAuthorizationSummary?: ResaleAuthorizationSummary | undefined;
  MachineLearningProductSummary?: MachineLearningProductSummary | undefined;
  OfferSetSummary?: OfferSetSummary | undefined;
  ExpressPrivateOfferConfigurationSummary?: ExpressPrivateOfferConfigurationSummary | undefined;
  SubsidiaryAuthorizationSummary?: SubsidiaryAuthorizationSummary | undefined;
}
export type EntitySummaryList = EntitySummary[];
export interface ListEntitiesResponse {
  EntitySummaryList?: EntitySummary[] | undefined;
  NextToken?: string | undefined;
}
export interface ListTagsForResourceRequest {
  ResourceArn: string;
}
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  Key: string;
  Value: string;
}
export type TagList = Tag[];
export interface ListTagsForResourceResponse {
  ResourceArn?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface PutResourcePolicyRequest {
  ResourceArn: string;
  Policy: string;
}
export interface PutResourcePolicyResponse {}
export type ClientRequestToken = string;
export interface ControlInput {
  ControlId: string;
  Input?: any | undefined;
}
export type ControlInputList = ControlInput[];
export type TagMap = { [key: string]: string | undefined };
export interface StartAssessmentRequest {
  Catalog: string;
  ClientToken?: string | undefined;
  FrameworkId: string;
  EntityId: string;
  Controls?: ControlInput[] | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export interface StartAssessmentResponse {
  AssessmentId?: string | undefined;
}
export interface Change {
  ChangeType: string;
  Entity: Entity;
  EntityTags?: Tag[] | undefined;
  Details?: string | undefined;
  DetailsDocument?: any | undefined;
  ChangeName?: string | undefined;
}
export type RequestedChangeList = Change[];
export interface StartChangeSetRequest {
  Catalog: string;
  ChangeSet: Change[];
  ChangeSetName?: string | undefined;
  ClientRequestToken?: string | undefined;
  ChangeSetTags?: Tag[] | undefined;
  Intent?: Intent | undefined;
}
export interface StartChangeSetResponse {
  ChangeSetId?: string | undefined;
  ChangeSetArn?: string | undefined;
}
export interface TagResourceRequest {
  ResourceArn: string;
  Tags: Tag[];
}
export interface TagResourceResponse {}
export type TagKeyList = string[];
export interface UntagResourceRequest {
  ResourceArn: string;
  TagKeys: string[];
}
export interface UntagResourceResponse {}
export type ValidationExceptionReason =
  | "UnknownOperation"
  | "CannotParse"
  | "FieldValidationFailed"
  | "Other"
  | (string & {});
export type FieldName = string;
export interface ValidationExceptionField {
  Reason?: ValidationExceptionReason | undefined;
  EntityType?: string | undefined;
  EntityId?: string | undefined;
  ChangeType?: string | undefined;
  Field?: string | undefined;
  Message?: string | undefined;
}
export type ValidationExceptionFieldList = ValidationExceptionField[];
export type BatchDescribeEntitiesError =
  | AccessDeniedException
  | InternalServiceException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns metadata and content for multiple entities. This is the Batch version of the `DescribeEntity` API and uses the same IAM permission action as `DescribeEntity` API.
 */
export const batchDescribeEntities: API.OperationMethod<
  BatchDescribeEntitiesRequest & RegionInput,
  BatchDescribeEntitiesResponse,
  BatchDescribeEntitiesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(706, __c22, 2) as any as S.Schema<BatchDescribeEntitiesRequest>,
  output: __S(710, __c22, 6) as any as S.Schema<BatchDescribeEntitiesResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchDescribeEntities",
  telemetry: TELEMETRY,
  span: "BatchDescribeEntities",
}));

export type CancelChangeSetError =
  | AccessDeniedException
  | InternalServiceException
  | ResourceInUseException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Used to cancel an open change request. Must be sent before the status of the request
 * changes to `APPLYING`, the final stage of completing your change request. You
 * can describe a change during the 60-day request history retention period for API
 * calls.
 */
export const cancelChangeSet: API.OperationMethod<
  CancelChangeSetRequest & RegionInput,
  CancelChangeSetResponse,
  CancelChangeSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c24, 0) as any as S.Schema<CancelChangeSetRequest>,
  output: __S(800, __c25, 0) as any as S.Schema<CancelChangeSetResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    ResourceInUseException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelChangeSet",
  telemetry: TELEMETRY,
  span: "CancelChangeSet",
}));

export type DeleteResourcePolicyError =
  | AccessDeniedException
  | InternalServiceException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a resource-based policy on an entity that is identified by its resource
 * ARN.
 */
export const deleteResourcePolicy: API.OperationMethod<
  DeleteResourcePolicyRequest & RegionInput,
  DeleteResourcePolicyResponse,
  DeleteResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<DeleteResourcePolicyRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<DeleteResourcePolicyResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteResourcePolicy",
  telemetry: TELEMETRY,
  span: "DeleteResourcePolicy",
}));

export type DescribeAssessmentError =
  | AccessDeniedException
  | InternalServiceException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the metadata and detailed results of a single assessment, including the
 * framework that was evaluated, the overall assessment result, and a paginated list of
 * individual control evaluation results.
 *
 * To list available assessments before describing one, use the
 * `ListAssessments` action.
 */
export const describeAssessment: API.PaginatedOperationMethod<
  DescribeAssessmentRequest & RegionInput,
  DescribeAssessmentResponse,
  DescribeAssessmentError,
  Credentials | HttpClient.HttpClient,
  ControlAssessment
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(64, __c2, 0) as any as S.Schema<DescribeAssessmentRequest>,
  output: __S(102, __c3, 6) as any as S.Schema<DescribeAssessmentResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeAssessment",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ControlAssessments",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeAssessment",
})) as any;

export type DescribeChangeSetError =
  | AccessDeniedException
  | InternalServiceException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Provides information about a given change set.
 */
export const describeChangeSet: API.OperationMethod<
  DescribeChangeSetRequest & RegionInput,
  DescribeChangeSetResponse,
  DescribeChangeSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c6, 0) as any as S.Schema<DescribeChangeSetRequest>,
  output: __S(196, __c6, 4) as any as S.Schema<DescribeChangeSetResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeChangeSet",
  telemetry: TELEMETRY,
  span: "DescribeChangeSet",
}));

export type DescribeEntityError =
  | AccessDeniedException
  | InternalServiceException
  | ResourceNotFoundException
  | ResourceNotSupportedException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the metadata and content of the entity.
 */
export const describeEntity: API.OperationMethod<
  DescribeEntityRequest & RegionInput,
  DescribeEntityResponse,
  DescribeEntityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c8, 0) as any as S.Schema<DescribeEntityRequest>,
  output: __S(257, __c8, 1) as any as S.Schema<DescribeEntityResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    ResourceNotFoundException,
    ResourceNotSupportedException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeEntity",
  telemetry: TELEMETRY,
  span: "DescribeEntity",
}));

export type GetResourcePolicyError =
  | AccessDeniedException
  | InternalServiceException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets a resource-based policy of an entity that is identified by its resource
 * ARN.
 */
export const getResourcePolicy: API.OperationMethod<
  GetResourcePolicyRequest & RegionInput,
  GetResourcePolicyResponse,
  GetResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c9, 0) as any as S.Schema<GetResourcePolicyRequest>,
  output: __S(289, __c9, 1) as any as S.Schema<GetResourcePolicyResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResourcePolicy",
  telemetry: TELEMETRY,
  span: "GetResourcePolicy",
}));

export type ListAssessmentsError =
  | AccessDeniedException
  | InternalServiceException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a paginated list of assessments associated with an entity or change set in
 * AWS Marketplace. An *assessment* is the result of evaluating a
 * product or change set against a framework, such as AMI Security or Container
 * Security.
 *
 * Use the `AssessmentTargetFilter` to scope results to a specific entity or
 * change set, and use `FrameworkFilters` to scope results to a single
 * framework. To retrieve detailed control-level results for an individual assessment, use
 * the `DescribeAssessment` action.
 *
 * Results are sorted by assessment creation time in descending order.
 */
export const listAssessments: API.PaginatedOperationMethod<
  ListAssessmentsRequest & RegionInput,
  ListAssessmentsResponse,
  ListAssessmentsError,
  Credentials | HttpClient.HttpClient,
  AssessmentSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(322, __c10, 2) as any as S.Schema<ListAssessmentsRequest>,
  output: __S(325, __c10, 5) as any as S.Schema<ListAssessmentsResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssessments",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AssessmentSummaryList",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssessments",
})) as any;

export type ListChangeSetsError =
  | AccessDeniedException
  | InternalServiceException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the list of change sets owned by the account being used to make the call. You
 * can filter this list by providing any combination of `entityId`,
 * `ChangeSetName`, and status. If you provide more than one filter, the API
 * operation applies a logical AND between the filters.
 *
 * You can describe a change during the 60-day request history retention period for API
 * calls.
 */
export const listChangeSets: API.PaginatedOperationMethod<
  ListChangeSetsRequest & RegionInput,
  ListChangeSetsResponse,
  ListChangeSetsError,
  Credentials | HttpClient.HttpClient,
  ChangeSetSummaryListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(352, __c11, 0) as any as S.Schema<ListChangeSetsRequest>,
  output: __S(355, __c11, 3) as any as S.Schema<ListChangeSetsResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListChangeSets",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ChangeSetSummaryList",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListChangeSets",
})) as any;

export type ListEntitiesError =
  | AccessDeniedException
  | InternalServiceException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Provides the list of entities of a given type.
 */
export const listEntities: API.PaginatedOperationMethod<
  ListEntitiesRequest & RegionInput,
  ListEntitiesResponse,
  ListEntitiesError,
  Credentials | HttpClient.HttpClient,
  EntitySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(435, __c13, 19) as any as S.Schema<ListEntitiesRequest>,
  output: __S(445, __c13, 29) as any as S.Schema<ListEntitiesResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListEntities",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "EntitySummaryList",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListEntities",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | InternalServiceException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all tags that have been added to a resource (either an entity or change set).
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c14, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(449, __c14, 1) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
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

export type PutResourcePolicyError =
  | AccessDeniedException
  | InternalServiceException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Attaches a resource-based policy to an entity. Examples of an entity include:
 * `AmiProduct` and `ContainerProduct`.
 */
export const putResourcePolicy: API.OperationMethod<
  PutResourcePolicyRequest & RegionInput,
  PutResourcePolicyResponse,
  PutResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c16, 0) as any as S.Schema<PutResourcePolicyRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<PutResourcePolicyResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutResourcePolicy",
  telemetry: TELEMETRY,
  span: "PutResourcePolicy",
}));

export type StartAssessmentError =
  | AccessDeniedException
  | InternalServiceException
  | ResourceInUseException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts an assessment of a product entity against a framework. An
 * *assessment* is the result of evaluating an entity against the
 * controls of a framework. You choose the controls to run and provide the input that each
 * control needs.
 *
 * The assessment runs asynchronously. This action returns the ID of the assessment
 * immediately. To get its status and the results of each control, use the
 * `DescribeAssessment` action. To find assessments that you started earlier,
 * use the `ListAssessments` action.
 */
export const startAssessment: API.OperationMethod<
  StartAssessmentRequest & RegionInput,
  StartAssessmentResponse,
  StartAssessmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(547, __c17, 3) as any as S.Schema<StartAssessmentRequest>,
  output: __S(548, __c17, 4) as any as S.Schema<StartAssessmentResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    ResourceInUseException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartAssessment",
  telemetry: TELEMETRY,
  span: "StartAssessment",
}));

export type StartChangeSetError =
  | AccessDeniedException
  | InternalServiceException
  | ResourceInUseException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Allows you to request changes for your entities. Within a single
 * `ChangeSet`, you can't start the same change type against the same entity
 * multiple times. Additionally, when a `ChangeSet` is running, all the entities
 * targeted by the different changes are locked until the change set has completed (either
 * succeeded, cancelled, or failed). If you try to start a change set containing a change
 * against an entity that is already locked, you will receive a
 * `ResourceInUseException` error.
 *
 * For example, you can't start the `ChangeSet` described in the example later in this topic because it contains two changes to run the same
 * change type (`AddRevisions`) against the same entity
 * (`entity-id@1`).
 *
 * For more information about working with change sets, see Working with change sets. For information about change types for
 * single-AMI products, see Working with single-AMI products. Also, for more information about change
 * types available for container-based products, see Working with container products.
 *
 * To download "DetailsDocument" shapes, see Python
 * and Java shapes on GitHub.
 */
export const startChangeSet: API.OperationMethod<
  StartChangeSetRequest & RegionInput,
  StartChangeSetResponse,
  StartChangeSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(578, __c18, 2) as any as S.Schema<StartChangeSetRequest>,
  output: __S(800, __c25, 0) as any as S.Schema<StartChangeSetResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
    ResourceInUseException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartChangeSet",
  telemetry: TELEMETRY,
  span: "StartChangeSet",
}));

export type TagResourceError =
  | AccessDeniedException
  | InternalServiceException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Tags a resource (either an entity or change set).
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c19, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<TagResourceResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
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
  | InternalServiceException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes a tag or list of tags from a resource (either an entity or change set).
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(640, __c20, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [
    AccessDeniedException,
    InternalServiceException,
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

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String.pipe(T.HttpQuery("resourceArn")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/DeleteResourcePolicy" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteResourcePolicyRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "DeleteResourcePolicyResponse" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          AssessmentIdentifier: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DescribeAssessment" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeAssessmentRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "ErrorScope" });
    case 2:
      return S.Array(__S(65, __c2, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Code: S.optional(S.String),
          Message: S.optional(S.String),
          Scope: S.optional(__S(66, __c2, 2)),
        }),
      ).annotate({ identifier: "ControlError" });
    case 4:
      return S.Array(__S(67, __c2, 3));
    case 5:
      return S.suspend(() => S.Struct({ Value: S.String, Rationale: S.String })).annotate({
        identifier: "TextAlternative",
      });
    case 6:
      return S.Array(__S(69, __c2, 5));
    case 7:
      return S.suspend(() => S.Struct({ Value: __S(160, __c5, 0), Rationale: S.String })).annotate({
        identifier: "TextListAlternative",
      });
    case 8:
      return S.Array(__S(71, __c2, 7));
    case 9:
      return S.suspend(() => S.Struct({ Type: S.String, Text: S.String, Url: S.String })).annotate({
        identifier: "AdditionalResource",
      });
    case 10:
      return S.Array(__S(73, __c2, 9));
    case 11:
      return S.suspend(() => S.Struct({ Value: __S(74, __c2, 10), Rationale: S.String })).annotate({
        identifier: "AdditionalResourcesAlternative",
      });
    case 12:
      return S.Array(__S(75, __c2, 11));
    case 13:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Rank: S.Number,
          Name: S.String,
          Group: S.String,
          Subgroup: S.String,
          UseCaseDetails: S.optional(S.String),
          Rationale: S.String,
        }),
      ).annotate({ identifier: "ListingUseCase" });
    case 14:
      return S.Array(__S(77, __c2, 13));
    case 15:
      return S.suspend(() => S.Struct({ Value: __S(78, __c2, 14), Rationale: S.String })).annotate({
        identifier: "UseCasesAlternative",
      });
    case 16:
      return S.Array(__S(79, __c2, 15));
    case 17:
      return S.suspend(() =>
        S.Struct({ Id: S.String, Title: S.String, Rationale: S.String }),
      ).annotate({ identifier: "ListingCaseStudy" });
    case 18:
      return S.Array(__S(81, __c2, 17));
    case 19:
      return S.suspend(() => S.Struct({ Value: __S(82, __c2, 18), Rationale: S.String })).annotate({
        identifier: "CaseStudiesAlternative",
      });
    case 20:
      return S.Array(__S(83, __c2, 19));
    case 21:
      return S.Union([
        /*@__PURE__*/ S.Struct({ Text: __S(70, __c2, 6) }),
        /*@__PURE__*/ S.Struct({ TextList: __S(72, __c2, 8) }),
        /*@__PURE__*/ S.Struct({ AdditionalResources: __S(76, __c2, 12) }),
        /*@__PURE__*/ S.Struct({ UseCases: __S(80, __c2, 16) }),
        /*@__PURE__*/ S.Struct({ CaseStudies: __S(84, __c2, 20) }),
      ]);
    case 22:
      return S.suspend(() => S.Struct({ Question: S.String, Justification: S.String })).annotate({
        identifier: "FollowUpQuestion",
      });
    case 23:
      return S.Array(__S(86, __c2, 22));
    case 24:
      return S.suspend(() =>
        S.Struct({ Action: S.String, Description: S.String, Severity: S.String, Status: S.String }),
      ).annotate({ identifier: "ListingFinding" });
    case 25:
      return S.Array(__S(88, __c2, 24));
    case 26:
      return S.suspend(() =>
        S.Struct({
          Status: S.String,
          Alternatives: __S(85, __c2, 21),
          FollowUpQuestions: __S(87, __c2, 23),
          Findings: __S(89, __c2, 25),
        }),
      ).annotate({ identifier: "ContentRecommendation" });
    case 27:
      return S.suspend(() => S.Struct({ Url: S.String })).annotate({
        identifier: "RecommendationCitation",
      });
    case 28:
      return S.Array(__S(91, __c2, 27));
    case 29:
      return S.suspend(() =>
        S.Struct({
          ProductTitle: S.optional(__S(90, __c2, 26)),
          ShortDescription: S.optional(__S(90, __c2, 26)),
          LongDescription: S.optional(__S(90, __c2, 26)),
          SupportDescription: S.optional(__S(90, __c2, 26)),
          Highlights: S.optional(__S(90, __c2, 26)),
          SearchKeywords: S.optional(__S(90, __c2, 26)),
          Categories: S.optional(__S(90, __c2, 26)),
          AdditionalResources: S.optional(__S(90, __c2, 26)),
          Citations: __S(92, __c2, 28),
        }),
      ).annotate({ identifier: "ProductContentRecommendations" });
    case 30:
      return S.suspend(() =>
        S.Struct({
          Title: S.optional(__S(90, __c2, 26)),
          ShortDescription: S.optional(__S(90, __c2, 26)),
          LongDescription: S.optional(__S(90, __c2, 26)),
          IntegrationDetails: S.optional(__S(90, __c2, 26)),
          AdditionalResources: S.optional(__S(90, __c2, 26)),
          UseCases: S.optional(__S(90, __c2, 26)),
          CaseStudies: S.optional(__S(90, __c2, 26)),
          Citations: __S(92, __c2, 28),
        }),
      ).annotate({ identifier: "SolutionContentRecommendations" });
    case 31:
      return S.suspend(() =>
        S.Struct({
          FeatureId: S.String,
          Action: S.String,
          Rationale: S.String,
          Severity: S.String,
          Status: S.String,
        }),
      ).annotate({ identifier: "FeatureRecommendation" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(95, __c2, 31));
    case 1:
      return S.suspend(() => S.Struct({ Recommendations: __S(96, __c3, 0) })).annotate({
        identifier: "FeatureRecommendations",
      });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ ProductContentRecommendations: __S(93, __c2, 29) }),
        /*@__PURE__*/ S.Struct({ SolutionContentRecommendations: __S(94, __c2, 30) }),
        /*@__PURE__*/ S.Struct({ FeatureRecommendations: __S(97, __c3, 1) }),
      ]);
    case 3:
      return S.Union([/*@__PURE__*/ S.Struct({ ListingRecommendations: __S(98, __c3, 2) })]);
    case 4:
      return S.suspend(() =>
        S.Struct({
          ControlId: S.optional(S.String),
          ControlAssessmentResult: S.optional(S.String),
          VerificationSource: S.optional(S.String),
          Errors: S.optional(__S(68, __c2, 4)),
          ControlSummary: S.optional(__S(99, __c3, 3)),
        }),
      ).annotate({ identifier: "ControlAssessment" });
    case 5:
      return S.Array(__S(100, __c3, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          AssessmentArn: S.optional(S.String),
          AssessmentId: S.optional(S.String),
          FrameworkId: S.optional(S.String),
          AssessmentTargetSummary: S.optional(__S(128, __c4, 0)),
          FrameworkSummary: S.optional(__S(131, __c4, 3)),
          AssessmentResult: S.optional(S.String),
          CreatedAt: S.optional(S.String),
          ExpiresAt: S.optional(S.String),
          ControlAssessments: S.optional(__S(101, __c3, 5)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "DescribeAssessmentResponse" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ EntityId: S.optional(S.String), ChangeSetId: S.optional(S.String) }),
      ).annotate({ identifier: "AssessmentTargetSummary" });
    case 1:
      return S.suspend(() => S.Struct({ DeliveryOptionId: S.optional(S.String) })).annotate({
        identifier: "AMISecuritySummary",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({ Tier: S.String, EntityRevision: S.optional(S.String) }),
      ).annotate({ identifier: "ListingQualitySummary" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ AMISecuritySummary: __S(129, __c4, 1) }),
        /*@__PURE__*/ S.Struct({ ContainerSecuritySummary: __S(129, __c4, 1) }),
        /*@__PURE__*/ S.Struct({ ListingQualitySummary: __S(130, __c4, 2) }),
        /*@__PURE__*/ S.Struct({ ListingRecommendationsSummary: __S(130, __c4, 2) }),
      ]);
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String.pipe(T.HttpQuery("catalog")),
          ChangeSetId: S.String.pipe(T.HttpQuery("changeSetId")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/DescribeChangeSet" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeChangeSetRequest" });
    case 1:
      return S.Array(__S(736, __c23, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ChangeType: S.optional(S.String),
          Entity: S.optional(__S(224, __c7, 0)),
          Details: S.optional(S.String),
          DetailsDocument: S.optional(S.Any),
          ErrorDetailList: S.optional(__S(193, __c6, 1)),
          ChangeName: S.optional(S.String),
        }),
      ).annotate({ identifier: "ChangeSummary" });
    case 3:
      return S.Array(__S(194, __c6, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          ChangeSetId: S.optional(S.String),
          ChangeSetArn: S.optional(S.String),
          ChangeSetName: S.optional(S.String),
          Intent: S.optional(S.String),
          StartTime: S.optional(S.String),
          EndTime: S.optional(S.String),
          Status: S.optional(S.String),
          FailureCode: S.optional(S.String),
          FailureDescription: S.optional(S.String),
          ChangeSet: S.optional(__S(195, __c6, 3)),
        }),
      ).annotate({ identifier: "DescribeChangeSetResponse" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Type: S.String, Identifier: S.optional(S.String) }),
      ).annotate({ identifier: "Entity" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String.pipe(T.HttpQuery("catalog")),
          EntityId: S.String.pipe(T.HttpQuery("entityId")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/DescribeEntity" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeEntityRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          EntityType: S.optional(S.String),
          EntityIdentifier: S.optional(S.String),
          EntityArn: S.optional(S.String),
          LastModifiedDate: S.optional(S.String),
          Details: S.optional(S.String),
          DetailsDocument: S.optional(S.Any),
        }),
      ).annotate({ identifier: "DescribeEntityResponse" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String.pipe(T.HttpQuery("resourceArn")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/GetResourcePolicy" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetResourcePolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Policy: S.optional(S.String) })).annotate({
        identifier: "GetResourcePolicyResponse",
      });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          EntityId: S.optional(S.String),
          ChangeSetId: S.optional(S.String),
          EntityIds: S.optional(__S(160, __c5, 0)),
        }),
      ).annotate({ identifier: "AssessmentTargetFilter" });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ AMISecurityFilters: __S(129, __c4, 1) }),
        /*@__PURE__*/ S.Struct({ ContainerSecurityFilters: __S(129, __c4, 1) }),
      ]);
    case 2:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          FrameworkId: S.optional(S.String),
          AssessmentTargetFilter: S.optional(__S(320, __c10, 0)),
          FrameworkFilters: S.optional(__S(321, __c10, 1)),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListAssessments" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListAssessmentsRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          AssessmentArn: S.optional(S.String),
          AssessmentId: S.optional(S.String),
          FrameworkId: S.optional(S.String),
          AssessmentTargetSummary: S.optional(__S(128, __c4, 0)),
          FrameworkSummary: S.optional(__S(131, __c4, 3)),
          AssessmentResult: S.optional(S.String),
          CreatedAt: S.optional(S.String),
          ExpiresAt: S.optional(S.String),
        }),
      ).annotate({ identifier: "AssessmentSummary" });
    case 4:
      return S.Array(__S(323, __c10, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          AssessmentSummaryList: S.optional(__S(324, __c10, 4)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListAssessmentsResponse" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          FilterList: S.optional(__S(385, __c12, 1)),
          Sort: S.optional(__S(386, __c12, 2)),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListChangeSets" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListChangeSetsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ChangeSetId: S.optional(S.String),
          ChangeSetArn: S.optional(S.String),
          ChangeSetName: S.optional(S.String),
          StartTime: S.optional(S.String),
          EndTime: S.optional(S.String),
          Status: S.optional(S.String),
          EntityIdList: S.optional(__S(160, __c5, 0)),
          FailureCode: S.optional(S.String),
        }),
      ).annotate({ identifier: "ChangeSetSummaryListItem" });
    case 2:
      return S.Array(__S(353, __c11, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ChangeSetSummaryList: S.optional(__S(354, __c11, 2)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListChangeSetsResponse" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), ValueList: S.optional(__S(160, __c5, 0)) }),
      ).annotate({ identifier: "Filter" });
    case 1:
      return S.Array(__S(384, __c12, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ SortBy: S.optional(S.String), SortOrder: S.optional(S.String) }),
      ).annotate({ identifier: "Sort" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ ValueList: S.optional(__S(160, __c5, 0)) })).annotate({
        identifier: "DataProductEntityIdFilter",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ ValueList: S.optional(__S(160, __c5, 0)), WildCardValue: S.optional(S.String) }),
      ).annotate({ identifier: "DataProductTitleFilter" });
    case 2:
      return S.Array(S.String);
    case 3:
      return S.suspend(() => S.Struct({ ValueList: S.optional(__S(418, __c13, 2)) })).annotate({
        identifier: "DataProductVisibilityFilter",
      });
    case 4:
      return S.suspend(() =>
        S.Struct({ AfterValue: S.optional(S.String), BeforeValue: S.optional(S.String) }),
      ).annotate({ identifier: "DataProductLastModifiedDateFilterDateRange" });
    case 5:
      return S.suspend(() => S.Struct({ DateRange: S.optional(__S(420, __c13, 4)) })).annotate({
        identifier: "DataProductLastModifiedDateFilter",
      });
    case 6:
      return S.suspend(() =>
        S.Struct({
          EntityId: S.optional(__S(416, __c13, 0)),
          ProductTitle: S.optional(__S(417, __c13, 1)),
          Visibility: S.optional(__S(419, __c13, 3)),
          LastModifiedDate: S.optional(__S(421, __c13, 5)),
        }),
      ).annotate({ identifier: "DataProductFilters" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          EntityId: S.optional(__S(416, __c13, 0)),
          LastModifiedDate: S.optional(__S(421, __c13, 5)),
          ProductTitle: S.optional(__S(417, __c13, 1)),
          Visibility: S.optional(__S(419, __c13, 3)),
        }),
      ).annotate({ identifier: "AmiProductFilters" });
    case 8:
      return S.suspend(() => S.Struct({ WildCardValue: S.optional(S.String) })).annotate({
        identifier: "OfferBuyerAccountsFilter",
      });
    case 9:
      return S.suspend(() =>
        S.Struct({
          EntityId: S.optional(__S(416, __c13, 0)),
          Name: S.optional(__S(417, __c13, 1)),
          ProductId: S.optional(__S(416, __c13, 0)),
          ResaleAuthorizationId: S.optional(__S(416, __c13, 0)),
          SubsidiaryAuthorizationId: S.optional(__S(416, __c13, 0)),
          ReleaseDate: S.optional(__S(421, __c13, 5)),
          AvailabilityEndDate: S.optional(__S(421, __c13, 5)),
          BuyerAccounts: S.optional(__S(424, __c13, 8)),
          State: S.optional(__S(419, __c13, 3)),
          Targeting: S.optional(__S(419, __c13, 3)),
          LastModifiedDate: S.optional(__S(421, __c13, 5)),
          OfferSetId: S.optional(__S(416, __c13, 0)),
          TargetAgreementId: S.optional(__S(416, __c13, 0)),
          TargetAgreementIntent: S.optional(__S(419, __c13, 3)),
          CreatedBySource: S.optional(__S(419, __c13, 3)),
        }),
      ).annotate({ identifier: "OfferFilters" });
    case 10:
      return S.suspend(() =>
        S.Struct({
          EntityId: S.optional(__S(416, __c13, 0)),
          Name: S.optional(__S(417, __c13, 1)),
          ReleaseDate: S.optional(__S(421, __c13, 5)),
          AvailabilityEndDate: S.optional(__S(421, __c13, 5)),
          BuyerAccounts: S.optional(__S(424, __c13, 8)),
          State: S.optional(__S(419, __c13, 3)),
          LastModifiedDate: S.optional(__S(421, __c13, 5)),
          TargetAgreementId: S.optional(__S(416, __c13, 0)),
          TargetAgreementIntent: S.optional(__S(419, __c13, 3)),
          AcceptanceStrategy: S.optional(__S(419, __c13, 3)),
        }),
      ).annotate({ identifier: "PrincipalOfferFilters" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          DateRange: S.optional(__S(420, __c13, 4)),
          ValueList: S.optional(__S(160, __c5, 0)),
        }),
      ).annotate({ identifier: "ResaleAuthorizationCreatedDateFilter" });
    case 12:
      return S.suspend(() =>
        S.Struct({
          EntityId: S.optional(__S(416, __c13, 0)),
          Name: S.optional(__S(417, __c13, 1)),
          ProductId: S.optional(__S(417, __c13, 1)),
          CreatedDate: S.optional(__S(427, __c13, 11)),
          AvailabilityEndDate: S.optional(__S(427, __c13, 11)),
          ManufacturerAccountId: S.optional(__S(417, __c13, 1)),
          ProductName: S.optional(__S(417, __c13, 1)),
          ManufacturerLegalName: S.optional(__S(417, __c13, 1)),
          ResellerAccountID: S.optional(__S(417, __c13, 1)),
          ResellerLegalName: S.optional(__S(417, __c13, 1)),
          Status: S.optional(__S(419, __c13, 3)),
          OfferExtendedStatus: S.optional(__S(416, __c13, 0)),
          LastModifiedDate: S.optional(__S(421, __c13, 5)),
          ResellerRole: S.optional(__S(419, __c13, 3)),
          SourceAuthorization: S.optional(__S(416, __c13, 0)),
          IssuerAccountId: S.optional(__S(416, __c13, 0)),
        }),
      ).annotate({ identifier: "ResaleAuthorizationFilters" });
    case 13:
      return S.suspend(() =>
        S.Struct({
          EntityId: S.optional(__S(416, __c13, 0)),
          Name: S.optional(__S(416, __c13, 0)),
          State: S.optional(__S(419, __c13, 3)),
          ReleaseDate: S.optional(__S(421, __c13, 5)),
          AssociatedOfferIds: S.optional(__S(416, __c13, 0)),
          SolutionId: S.optional(__S(416, __c13, 0)),
          LastModifiedDate: S.optional(__S(421, __c13, 5)),
        }),
      ).annotate({ identifier: "OfferSetFilters" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          EntityId: S.optional(__S(416, __c13, 0)),
          ProductId: S.optional(__S(416, __c13, 0)),
          State: S.optional(__S(419, __c13, 3)),
        }),
      ).annotate({ identifier: "ExpressPrivateOfferConfigurationFilters" });
    case 15:
      return S.suspend(() =>
        S.Struct({
          EntityId: S.optional(__S(416, __c13, 0)),
          Status: S.optional(__S(419, __c13, 3)),
          ResourceId: S.optional(__S(416, __c13, 0)),
          ResourceName: S.optional(__S(417, __c13, 1)),
          Name: S.optional(__S(417, __c13, 1)),
          SubsidiaryAccountId: S.optional(__S(416, __c13, 0)),
          CreatedDate: S.optional(__S(421, __c13, 5)),
          LastModifiedDate: S.optional(__S(421, __c13, 5)),
        }),
      ).annotate({ identifier: "SubsidiaryAuthorizationFilters" });
    case 16:
      return S.Union([
        /*@__PURE__*/ S.Struct({ DataProductFilters: __S(422, __c13, 6) }),
        /*@__PURE__*/ S.Struct({ SaaSProductFilters: __S(422, __c13, 6) }),
        /*@__PURE__*/ S.Struct({ AmiProductFilters: __S(423, __c13, 7) }),
        /*@__PURE__*/ S.Struct({ OfferFilters: __S(425, __c13, 9) }),
        /*@__PURE__*/ S.Struct({ PrincipalOfferFilters: __S(426, __c13, 10) }),
        /*@__PURE__*/ S.Struct({ ContainerProductFilters: __S(423, __c13, 7) }),
        /*@__PURE__*/ S.Struct({ ResaleAuthorizationFilters: __S(428, __c13, 12) }),
        /*@__PURE__*/ S.Struct({ MachineLearningProductFilters: __S(423, __c13, 7) }),
        /*@__PURE__*/ S.Struct({ OfferSetFilters: __S(429, __c13, 13) }),
        /*@__PURE__*/ S.Struct({ ExpressPrivateOfferConfigurationFilters: __S(430, __c13, 14) }),
        /*@__PURE__*/ S.Struct({ SubsidiaryAuthorizationFilters: __S(431, __c13, 15) }),
      ]);
    case 17:
      return S.suspend(() =>
        S.Struct({ SortBy: S.optional(S.String), SortOrder: S.optional(S.String) }),
      ).annotate({ identifier: "DataProductSort" });
    case 18:
      return S.Union([
        /*@__PURE__*/ S.Struct({ DataProductSort: __S(433, __c13, 17) }),
        /*@__PURE__*/ S.Struct({ SaaSProductSort: __S(433, __c13, 17) }),
        /*@__PURE__*/ S.Struct({ AmiProductSort: __S(433, __c13, 17) }),
        /*@__PURE__*/ S.Struct({ OfferSort: __S(433, __c13, 17) }),
        /*@__PURE__*/ S.Struct({ PrincipalOfferSort: __S(433, __c13, 17) }),
        /*@__PURE__*/ S.Struct({ ContainerProductSort: __S(433, __c13, 17) }),
        /*@__PURE__*/ S.Struct({ ResaleAuthorizationSort: __S(433, __c13, 17) }),
        /*@__PURE__*/ S.Struct({ MachineLearningProductSort: __S(433, __c13, 17) }),
        /*@__PURE__*/ S.Struct({ OfferSetSort: __S(433, __c13, 17) }),
        /*@__PURE__*/ S.Struct({ ExpressPrivateOfferConfigurationSort: __S(433, __c13, 17) }),
        /*@__PURE__*/ S.Struct({ SubsidiaryAuthorizationSort: __S(433, __c13, 17) }),
      ]);
    case 19:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          EntityType: S.String,
          FilterList: S.optional(__S(385, __c12, 1)),
          Sort: S.optional(__S(386, __c12, 2)),
          NextToken: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          OwnershipType: S.optional(S.String),
          EntityTypeFilters: S.optional(__S(432, __c13, 16)),
          EntityTypeSort: S.optional(__S(434, __c13, 18)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListEntities" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListEntitiesRequest" });
    case 20:
      return S.suspend(() =>
        S.Struct({ ProductTitle: S.optional(S.String), Visibility: S.optional(S.String) }),
      ).annotate({ identifier: "AmiProductSummary" });
    case 21:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          ProductId: S.optional(S.String),
          ResaleAuthorizationId: S.optional(S.String),
          SubsidiaryAuthorizationId: S.optional(S.String),
          ReleaseDate: S.optional(S.String),
          AvailabilityEndDate: S.optional(S.String),
          BuyerAccounts: S.optional(__S(160, __c5, 0)),
          State: S.optional(S.String),
          Targeting: S.optional(__S(418, __c13, 2)),
          OfferSetId: S.optional(S.String),
          TargetAgreementId: S.optional(S.String),
          TargetAgreementIntent: S.optional(S.String),
          CreatedBySource: S.optional(S.String),
        }),
      ).annotate({ identifier: "OfferSummary" });
    case 22:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          ReleaseDate: S.optional(S.String),
          AvailabilityEndDate: S.optional(S.String),
          BuyerAccounts: S.optional(__S(160, __c5, 0)),
          State: S.optional(S.String),
          TargetAgreementId: S.optional(S.String),
          TargetAgreementIntent: S.optional(S.String),
          AcceptanceStrategy: S.optional(S.String),
        }),
      ).annotate({ identifier: "PrincipalOfferSummary" });
    case 23:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          ProductId: S.optional(S.String),
          ProductName: S.optional(S.String),
          ManufacturerAccountId: S.optional(S.String),
          ManufacturerLegalName: S.optional(S.String),
          ResellerAccountID: S.optional(S.String),
          ResellerLegalName: S.optional(S.String),
          Status: S.optional(S.String),
          OfferExtendedStatus: S.optional(S.String),
          CreatedDate: S.optional(S.String),
          AvailabilityEndDate: S.optional(S.String),
          ResellerRole: S.optional(S.String),
          SourceAuthorization: S.optional(S.String),
          IssuerAccountId: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResaleAuthorizationSummary" });
    case 24:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          State: S.optional(S.String),
          ReleaseDate: S.optional(S.String),
          AssociatedOfferIds: S.optional(__S(160, __c5, 0)),
          SolutionId: S.optional(S.String),
        }),
      ).annotate({ identifier: "OfferSetSummary" });
    case 25:
      return S.suspend(() =>
        S.Struct({ ProductId: S.optional(S.String), State: S.optional(S.String) }),
      ).annotate({ identifier: "ExpressPrivateOfferConfigurationSummary" });
    case 26:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          Status: S.optional(S.String),
          ResourceId: S.optional(S.String),
          ResourceName: S.optional(S.String),
          SubsidiaryAccountId: S.optional(S.String),
          CreatedDate: S.optional(S.String),
        }),
      ).annotate({ identifier: "SubsidiaryAuthorizationSummary" });
    case 27:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          EntityType: S.optional(S.String),
          EntityId: S.optional(S.String),
          EntityArn: S.optional(S.String),
          LastModifiedDate: S.optional(S.String),
          Visibility: S.optional(S.String),
          AmiProductSummary: S.optional(__S(436, __c13, 20)),
          ContainerProductSummary: S.optional(__S(436, __c13, 20)),
          DataProductSummary: S.optional(__S(436, __c13, 20)),
          SaaSProductSummary: S.optional(__S(436, __c13, 20)),
          OfferSummary: S.optional(__S(437, __c13, 21)),
          PrincipalOfferSummary: S.optional(__S(438, __c13, 22)),
          ResaleAuthorizationSummary: S.optional(__S(439, __c13, 23)),
          MachineLearningProductSummary: S.optional(__S(436, __c13, 20)),
          OfferSetSummary: S.optional(__S(440, __c13, 24)),
          ExpressPrivateOfferConfigurationSummary: S.optional(__S(441, __c13, 25)),
          SubsidiaryAuthorizationSummary: S.optional(__S(442, __c13, 26)),
        }),
      ).annotate({ identifier: "EntitySummary" });
    case 28:
      return S.Array(__S(443, __c13, 27));
    case 29:
      return S.suspend(() =>
        S.Struct({
          EntitySummaryList: S.optional(__S(444, __c13, 28)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListEntitiesResponse" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListTagsForResource" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.optional(S.String), Tags: S.optional(__S(481, __c15, 1)) }),
      ).annotate({ identifier: "ListTagsForResourceResponse" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Key: S.String, Value: S.String })).annotate({
        identifier: "Tag",
      });
    case 1:
      return S.Array(__S(480, __c15, 0));
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String, Policy: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/PutResourcePolicy" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutResourcePolicyRequest" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ ControlId: S.String, Input: S.optional(S.Any) })).annotate({
        identifier: "ControlInput",
      });
    case 1:
      return S.Array(__S(544, __c17, 0));
    case 2:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          FrameworkId: S.String,
          EntityId: S.String,
          Controls: S.optional(__S(545, __c17, 1)),
          Tags: S.optional(__S(546, __c17, 2)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/StartAssessment" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartAssessmentRequest" });
    case 4:
      return S.suspend(() => S.Struct({ AssessmentId: S.optional(S.String) })).annotate({
        identifier: "StartAssessmentResponse",
      });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ChangeType: S.String,
          Entity: __S(224, __c7, 0),
          EntityTags: S.optional(__S(481, __c15, 1)),
          Details: S.optional(S.String),
          DetailsDocument: S.optional(S.Any),
          ChangeName: S.optional(S.String),
        }),
      ).annotate({ identifier: "Change" });
    case 1:
      return S.Array(__S(576, __c18, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          ChangeSet: __S(577, __c18, 1),
          ChangeSetName: S.optional(S.String),
          ClientRequestToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          ChangeSetTags: S.optional(__S(481, __c15, 1)),
          Intent: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/StartChangeSet" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartChangeSetRequest" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String, Tags: __S(481, __c15, 1) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/TagResource" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String, TagKeys: __S(160, __c5, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/UntagResource" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Reason: S.optional(S.String),
          EntityType: S.optional(S.String),
          EntityId: S.optional(S.String),
          ChangeType: S.optional(S.String),
          Field: S.optional(S.String),
          Message: S.optional(S.String),
        }),
      ).annotate({ identifier: "ValidationExceptionField" });
    case 1:
      return S.Array(__S(672, __c21, 0));
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Catalog: S.String, EntityId: S.String })).annotate({
        identifier: "EntityRequest",
      });
    case 1:
      return S.Array(__S(704, __c22, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ EntityRequestList: __S(705, __c22, 1) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/BatchDescribeEntities" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchDescribeEntitiesRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          EntityType: S.optional(S.String),
          EntityArn: S.optional(S.String),
          EntityIdentifier: S.optional(S.String),
          LastModifiedDate: S.optional(S.String),
          DetailsDocument: S.optional(S.Any),
        }),
      ).annotate({ identifier: "EntityDetail" });
    case 4:
      return S.Record(S.String, /*@__PURE__*/ __S(707, __c22, 3).pipe(S.optional));
    case 5:
      return S.Record(S.String, /*@__PURE__*/ __S(736, __c23, 0).pipe(S.optional));
    case 6:
      return S.suspend(() =>
        S.Struct({
          EntityDetails: S.optional(__S(708, __c22, 4)),
          Errors: S.optional(__S(709, __c22, 5)),
        }),
      ).annotate({ identifier: "BatchDescribeEntitiesResponse" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ErrorCode: S.optional(S.String), ErrorMessage: S.optional(S.String) }),
      ).annotate({ identifier: "BatchDescribeErrorDetail" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String.pipe(T.HttpQuery("catalog")),
          ChangeSetId: S.String.pipe(T.HttpQuery("changeSetId")),
        }).pipe(
          T.all(T.Http({ method: "PATCH", uri: "/CancelChangeSet" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CancelChangeSetRequest" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ChangeSetId: S.optional(S.String), ChangeSetArn: S.optional(S.String) }),
      ).annotate({ identifier: "CancelChangeSetResponse" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
