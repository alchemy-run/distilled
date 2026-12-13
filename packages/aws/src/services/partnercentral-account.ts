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
import { SensitiveString } from "../sensitive.ts";
import * as T from "../traits.ts";
// Schema table, filled on first reach (see __S at the end).
const __s: any[] = [];
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "PartnerCentral Account",
  serviceShapeName: "PartnerCentralAccount",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "partnercentral-account" });
const ver = /*@__PURE__*/ T.ServiceVersion("2025-04-04");
const proto = /*@__PURE__*/ T.AwsProtocolsAwsJson1_0();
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
              `https://partnercentral-account-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://partnercentral-account.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://partnercentral-account.{R}.api.aws","properties":{},"headers":{}}',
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
  prefix: "PartnerCentralAccount",
  service: "PartnerCentralAccount",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      Reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "AccessDeniedExceptionReason",
      }),
    },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()(
    "ConflictException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      Reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "ConflictExceptionReason",
      }),
    },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(500), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      Reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "ResourceNotFoundExceptionReason",
      }),
    },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withBadRequestError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      Reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "ServiceQuotaExceededExceptionReason",
      }),
    },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      ServiceCode: /*@__PURE__*/ S.optional(S.String),
      QuotaCode: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(429), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      Reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "ValidationExceptionReason",
      }),
      ErrorDetails: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(555, __c69, 3)).annotate({
          identifier: "ValidationErrorList",
        }),
      ),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type Catalog = string;
export type ConnectionInvitationId = string;
export type ClientToken = string;
export interface AcceptConnectionInvitationRequest {
  Catalog: string;
  Identifier: string;
  ClientToken?: string | undefined;
}
export type ConnectionId = string;
export type ConnectionArn = string;
export type AwsAccountId = string;
export type ConnectionType = "OPPORTUNITY_COLLABORATION" | "SUBSIDIARY" | (string & {});
export type Email = string;
export type SensitiveUnicodeString = string | redacted.Redacted<string>;
export type ConnectionTypeStatus = "ACTIVE" | "CANCELED" | (string & {});
export type PartnerProfileId = string;
export type UnicodeString = string;
export interface PartnerProfileSummary {
  Id: string;
  Name: string;
}
export type SellerProfileId = string;
export interface SellerProfileSummary {
  Id: string;
  Name: string;
}
export interface AccountSummary {
  Name: string;
}
export type Participant =
  | { PartnerProfile: PartnerProfileSummary; SellerProfile?: undefined; Account?: undefined }
  | { PartnerProfile?: undefined; SellerProfile: SellerProfileSummary; Account?: undefined }
  | { PartnerProfile?: undefined; SellerProfile?: undefined; Account: AccountSummary };
export interface ConnectionTypeDetail {
  CreatedAt: Date;
  InviterEmail: string;
  InviterName: string | redacted.Redacted<string>;
  Status: ConnectionTypeStatus;
  CanceledAt?: Date | undefined;
  CanceledBy?: string | undefined;
  OtherParticipant: Participant;
}
export type ConnectionTypeDetailMap = {
  [key in ConnectionType]?: ConnectionTypeDetail | undefined;
};
export interface Connection {
  Catalog: string;
  Id: string;
  Arn: string;
  OtherParticipantAccountId: string;
  UpdatedAt: Date;
  ConnectionTypes: { [key: string]: ConnectionTypeDetail | undefined };
}
export interface AcceptConnectionInvitationResponse {
  Connection: Connection;
}
export type PartnerIdentifier = string;
export type EmailVerificationCode = string | redacted.Redacted<string>;
export interface AssociateAwsTrainingCertificationEmailDomainRequest {
  Catalog: string;
  Identifier: string;
  ClientToken?: string | undefined;
  Email: string;
  EmailVerificationCode: string | redacted.Redacted<string>;
}
export interface AssociateAwsTrainingCertificationEmailDomainResponse {}
export type BusinessPlanIdentifier = string;
export type BusinessPlanItemId = string;
export type AssociationResourceIdentifier = string;
export interface AssociateBusinessPlanRequest {
  Catalog: string;
  PlanIdentifier: string;
  PlanItemId: string;
  AssociationResourceIdentifier: string;
}
export interface AssociateBusinessPlanResponse {}
export interface CancelBusinessPlanRequest {
  Catalog: string;
  Identifier: string;
  ClientToken?: string | undefined;
}
export type BusinessPlanId = string;
export type BusinessPlanArn = string;
export type BusinessPlanName = string;
export type BusinessPlanLocation =
  | "GLOBAL"
  | "ASIA_PACIFIC_AND_JAPAN"
  | "EUROPE_MIDDLE_EAST_AND_AFRICA"
  | "GREATER_CHINA"
  | "LATIN_AMERICA"
  | "NORTH_AMERICA"
  | "AUSTRALIA_AND_NEW_ZEALAND"
  | "BRAZIL_SUB_REGION"
  | "CANADA_SUB_REGION"
  | "CHINA_MAINLAND_AND_HONG_KONG"
  | "EUROPE_CENTRAL"
  | "EUROPE_NORTH"
  | "EUROPE_SOUTH"
  | "FRANCE_SUB_REGION"
  | "GERMANY_SUB_REGION"
  | "INDIA_SUB_REGION"
  | "ISRAEL_SUB_REGION"
  | "JAPAN_SUB_REGION"
  | "KOREA_SUB_REGION"
  | "MEXICO_SUB_REGION"
  | "MIDDLE_EAST_NORTH_AFRICA_AND_TURKEY"
  | "NORTHERN_LATIN_AMERICA"
  | "SOUTHEAST_ASIA"
  | "SOUTHERN_LATIN_AMERICA"
  | "SUB_SAHARAN_AFRICA"
  | "TAIWAN_SUB_REGION"
  | "UNITED_KINGDOM_AND_IRELAND"
  | "UNITED_STATES_SUB_REGION"
  | "AD"
  | "AE"
  | "AF"
  | "AG"
  | "AI"
  | "AL"
  | "AM"
  | "AO"
  | "AQ"
  | "AR"
  | "AS"
  | "AT"
  | "AU"
  | "AW"
  | "AX"
  | "AZ"
  | "BA"
  | "BB"
  | "BD"
  | "BE"
  | "BF"
  | "BG"
  | "BH"
  | "BI"
  | "BJ"
  | "BL"
  | "BM"
  | "BN"
  | "BO"
  | "BQ"
  | "BR"
  | "BS"
  | "BT"
  | "BV"
  | "BW"
  | "BY"
  | "BZ"
  | "CA"
  | "CD"
  | "CF"
  | "CG"
  | "CH"
  | "CI"
  | "CL"
  | "CM"
  | "CN"
  | "CO"
  | "CR"
  | "CU"
  | "CV"
  | "CW"
  | "CY"
  | "CZ"
  | "DE"
  | "DJ"
  | "DK"
  | "DM"
  | "DO"
  | "DZ"
  | "EC"
  | "EE"
  | "EG"
  | "EH"
  | "ER"
  | "ES"
  | "ET"
  | "FI"
  | "FJ"
  | "FK"
  | "FM"
  | "FO"
  | "FR"
  | "GA"
  | "GB"
  | "GD"
  | "GE"
  | "GF"
  | "GG"
  | "GH"
  | "GI"
  | "GL"
  | "GM"
  | "GN"
  | "GP"
  | "GQ"
  | "GR"
  | "GS"
  | "GT"
  | "GU"
  | "GW"
  | "GY"
  | "HK"
  | "HN"
  | "HR"
  | "HT"
  | "HU"
  | "ID"
  | "IE"
  | "IL"
  | "IM"
  | "IN"
  | "IO"
  | "IQ"
  | "IR"
  | "IS"
  | "IT"
  | "JE"
  | "JM"
  | "JO"
  | "JP"
  | "KE"
  | "KG"
  | "KH"
  | "KI"
  | "KM"
  | "KN"
  | "KR"
  | "KW"
  | "KY"
  | "KZ"
  | "LA"
  | "LB"
  | "LC"
  | "LI"
  | "LK"
  | "LR"
  | "LS"
  | "LT"
  | "LU"
  | "LV"
  | "LY"
  | "MA"
  | "MC"
  | "MD"
  | "ME"
  | "MF"
  | "MG"
  | "MH"
  | "MK"
  | "ML"
  | "MM"
  | "MN"
  | "MO"
  | "MP"
  | "MQ"
  | "MR"
  | "MS"
  | "MT"
  | "MU"
  | "MV"
  | "MW"
  | "MX"
  | "MY"
  | "MZ"
  | "NA"
  | "NC"
  | "NE"
  | "NF"
  | "NG"
  | "NI"
  | "NL"
  | "NO"
  | "NP"
  | "NR"
  | "NU"
  | "NZ"
  | "OM"
  | "PA"
  | "PE"
  | "PF"
  | "PG"
  | "PH"
  | "PK"
  | "PL"
  | "PM"
  | "PN"
  | "PR"
  | "PS"
  | "PT"
  | "PW"
  | "PY"
  | "QA"
  | "RE"
  | "RO"
  | "RS"
  | "RU"
  | "RW"
  | "SA"
  | "SB"
  | "SC"
  | "SD"
  | "SE"
  | "SG"
  | "SH"
  | "SI"
  | "SK"
  | "SL"
  | "SM"
  | "SN"
  | "SO"
  | "SR"
  | "SS"
  | "ST"
  | "SV"
  | "SX"
  | "SY"
  | "SZ"
  | "TC"
  | "TD"
  | "TF"
  | "TG"
  | "TH"
  | "TJ"
  | "TK"
  | "TL"
  | "TM"
  | "TN"
  | "TO"
  | "TR"
  | "TT"
  | "TV"
  | "TW"
  | "TZ"
  | "UA"
  | "UG"
  | "UM"
  | "US"
  | "UY"
  | "UZ"
  | "VA"
  | "VC"
  | "VE"
  | "VG"
  | "VI"
  | "VN"
  | "VU"
  | "WF"
  | "XK"
  | "YE"
  | "YT"
  | "ZA"
  | "ZM"
  | "ZW"
  | (string & {});
export type AnalysisDocument = string | redacted.Redacted<string>;
export type BusinessPlanStatus =
  | "DRAFT"
  | "ACTIVE"
  | "CANCELED"
  | "COMPLETED"
  | "IN_REVIEW"
  | (string & {});
export interface CancelBusinessPlanResponse {
  Id: string;
  Arn: string;
  Catalog: string;
  Name: string;
  EndedAt: Date;
  Location: BusinessPlanLocation;
  AnalysisDocument: string | redacted.Redacted<string>;
  Status: BusinessPlanStatus;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export type BusinessPlanSubmissionTaskId = string;
export interface CancelBusinessPlanSubmissionTaskRequest {
  Catalog: string;
  PlanIdentifier: string;
  ClientToken?: string | undefined;
  TaskId: string;
}
export type BusinessPlanSubmissionTaskStatus =
  | "IN_PROGRESS"
  | "SUCCEEDED"
  | "FAILED"
  | "CANCELED"
  | (string & {});
export type BusinessValidationCode =
  | "INCOMPATIBLE_CONNECTION_INVITATION_REQUEST"
  | "INCOMPATIBLE_LEGAL_NAME"
  | "INCOMPATIBLE_KNOW_YOUR_BUSINESS_STATUS"
  | "INCOMPATIBLE_IDENTITY_VERIFICATION_STATUS"
  | "INVALID_ACCOUNT_LINKING_STATUS"
  | "INVALID_ACCOUNT_STATE"
  | "INCOMPATIBLE_DOMAIN"
  | "INELIGIBLE_ACCOUNT_TIER"
  | "MISSING_ACTIVE_SUBSIDIARY_CONNECTION"
  | "INCOMPATIBLE_SUBSIDIARY_CONNECTION"
  | "INCOMPATIBLE_PRIMARY_PARTNER"
  | "QUALIFICATIONS_ASSOCIATION_LIMIT_EXCEEDED"
  | "QUALIFICATIONS_ASSOCIATION_NOT_FOUND"
  | "QUALIFICATIONS_ASSOCIATION_EXISTS"
  | "INCOMPATIBLE_SUBSIDIARY_AUTHORIZATION"
  | "INCOMPATIBLE_BUSINESS_PLAN_DATE"
  | "INVALID_VALUE"
  | "INCOMPATIBLE_CATALOG"
  | "INCOMPATIBLE_LOCATION"
  | "INCOMPATIBLE_BUSINESS_PLAN_PARENT_ITEM"
  | "INCOMPATIBLE_BUSINESS_PLAN_LINKED_ITEM"
  | "INCOMPATIBLE_BUSINESS_PLAN_ITEM"
  | "INCOMPATIBLE_ASSOCIATION_RESOURCE"
  | "INCOMPATIBLE_ANALYSIS_DOCUMENT"
  | "INCOMPATIBLE_BUSINESS_PLAN_ASSOCIATION"
  | "INTERNAL_PROCESSING_ERROR"
  | "REWORK_NEEDED"
  | (string & {});
export interface BusinessPlanErrorDetail {
  Reason: BusinessValidationCode;
  Name?: string | undefined;
  Message: string;
}
export type BusinessPlanErrorDetailList = BusinessPlanErrorDetail[];
export interface CancelBusinessPlanSubmissionTaskResponse {
  Id: string;
  Arn: string;
  Catalog: string;
  TaskId: string;
  Status: BusinessPlanSubmissionTaskStatus;
  StartedAt: Date;
  EndedAt?: Date | undefined;
  ErrorDetailList?: BusinessPlanErrorDetail[] | undefined;
}
export interface CancelConnectionRequest {
  Catalog: string;
  Identifier: string;
  ConnectionType: ConnectionType;
  Reason: string;
  ClientToken?: string | undefined;
}
export interface CancelConnectionResponse {
  Catalog: string;
  Id: string;
  Arn: string;
  OtherParticipantAccountId: string;
  UpdatedAt: Date;
  ConnectionTypes: { [key: string]: ConnectionTypeDetail | undefined };
}
export interface CancelConnectionInvitationRequest {
  Catalog: string;
  Identifier: string;
  ClientToken?: string | undefined;
}
export type ConnectionInvitationArn = string;
export type ParticipantIdentifier = string;
export type ParticipantType = "SENDER" | "RECEIVER" | (string & {});
export type InvitationStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "CANCELED"
  | "EXPIRED"
  | (string & {});
export type UnicodeStringIncludingNewLine = string;
export interface CancelConnectionInvitationResponse {
  Catalog: string;
  Id: string;
  Arn: string;
  ConnectionId?: string | undefined;
  ConnectionType: ConnectionType;
  CreatedAt: Date;
  UpdatedAt: Date;
  ExpiresAt?: Date | undefined;
  OtherParticipantIdentifier: string;
  ParticipantType: ParticipantType;
  Status: InvitationStatus;
  InvitationMessage: string;
  InviterEmail: string;
  InviterName: string | redacted.Redacted<string>;
}
export type ProfileTaskId = string;
export interface CancelProfileUpdateTaskRequest {
  Catalog: string;
  Identifier: string;
  ClientToken?: string | undefined;
  TaskId: string;
}
export type PartnerArn = string;
export type PartnerId = string;
export type Url = string;
export type PrimarySolutionType =
  | "SOFTWARE_PRODUCTS"
  | "CONSULTING_SERVICES"
  | "PROFESSIONAL_SERVICES"
  | "MANAGED_SERVICES"
  | "HARDWARE_PRODUCTS"
  | "COMMUNICATION_SERVICES"
  | "VALUE_ADDED_RESALE_AWS_SERVICES"
  | "TRAINING_SERVICES"
  | (string & {});
export type IndustrySegment =
  | "AGRICULTURE_MINING"
  | "BIOTECHNOLOGY"
  | "BUSINESS_CONSUMER_SERVICES"
  | "BUSINESS_SERV"
  | "COMMUNICATIONS"
  | "COMPUTER_HARDWARE"
  | "COMPUTERS_ELECTRONICS"
  | "COMPUTER_SOFTWARE"
  | "CONSUMER_GOODS"
  | "CONSUMER_RELATED"
  | "EDUCATION"
  | "ENERGY_UTILITIES"
  | "FINANCIAL_SERVICES"
  | "GAMING"
  | "GOVERNMENT"
  | "GOVERNMENT_EDUCATION_PUBLIC_SERVICES"
  | "HEALTHCARE"
  | "HEALTHCARE_PHARMACEUTICALS_BIOTECH"
  | "INDUSTRIAL_ENERGY"
  | "INTERNET_SPECIFIC"
  | "LIFE_SCIENCES"
  | "MANUFACTURING"
  | "MEDIA_ENTERTAINMENT_LEISURE"
  | "MEDIA_ENTERTAINMENT"
  | "MEDICAL_HEALTH"
  | "NON_PROFIT_ORGANIZATION"
  | "OTHER"
  | "PROFESSIONAL_SERVICES"
  | "REAL_ESTATE_CONSTRUCTION"
  | "RETAIL"
  | "RETAIL_WHOLESALE_DISTRIBUTION"
  | "SEMICONDUCTOR_ELECTR"
  | "SOFTWARE_INTERNET"
  | "TELECOMMUNICATIONS"
  | "TRANSPORTATION_LOGISTICS"
  | "TRAVEL_HOSPITALITY"
  | "WHOLESALE_DISTRIBUTION"
  | (string & {});
export type IndustrySegmentList = IndustrySegment[];
export type Locale = string;
export interface LocalizedContent {
  DisplayName: string;
  Description: string;
  WebsiteUrl: string;
  LogoUrl: string;
  Locale: string;
}
export type LocalizedContentList = LocalizedContent[];
export type CountryCode = string;
export type SubdivisionCode = string;
export interface Headquarters {
  CountryCode: string;
  SubdivisionCode: string;
}
export interface TaskDetails {
  DisplayName: string;
  Description: string;
  WebsiteUrl: string;
  LogoUrl: string;
  PrimarySolutionType: PrimarySolutionType;
  IndustrySegments: IndustrySegment[];
  TranslationSourceLocale: string;
  LocalizedContents?: LocalizedContent[] | undefined;
  Headquarters?: Headquarters | undefined;
}
export type ProfileTaskStatus = "IN_PROGRESS" | "CANCELED" | "SUCCEEDED" | "FAILED" | (string & {});
export type ProfileValidationErrorReason =
  | "INVALID_CONTENT"
  | "DUPLICATE_PROFILE"
  | "INVALID_LOGO"
  | "INVALID_LOGO_URL"
  | "INVALID_LOGO_FILE"
  | "INVALID_LOGO_SIZE"
  | "INVALID_WEBSITE_URL"
  | (string & {});
export interface ErrorDetail {
  Locale: string;
  Message: string;
  Reason: ProfileValidationErrorReason;
}
export type ErrorDetailList = ErrorDetail[];
export interface CancelProfileUpdateTaskResponse {
  Catalog: string;
  Arn: string;
  Id: string;
  TaskId: string;
  TaskDetails: TaskDetails;
  StartedAt: Date;
  Status: ProfileTaskStatus;
  EndedAt?: Date | undefined;
  ErrorDetailList?: ErrorDetail[] | undefined;
}
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  Key: string;
  Value: string;
}
export type TagList = Tag[];
export interface CreateBusinessPlanRequest {
  Catalog: string;
  ClientToken?: string | undefined;
  Name: string;
  EndedAt?: Date | undefined;
  Location: BusinessPlanLocation;
  AnalysisDocument?: string | redacted.Redacted<string> | undefined;
  Tags?: Tag[] | undefined;
}
export interface CreateBusinessPlanResponse {
  Id: string;
  Arn: string;
  Catalog: string;
  Name: string;
  EndedAt: Date;
  Location: BusinessPlanLocation;
  AnalysisDocument: string | redacted.Redacted<string>;
  Status: BusinessPlanStatus;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export type BusinessPlanItemType =
  | "GOAL"
  | "KPI"
  | "INITIATIVE"
  | "ACTIVITY"
  | "PARTNERSHIP_GOAL"
  | "STRATEGIC_GOAL"
  | (string & {});
export type BusinessPlanItemName = string;
export type BusinessPlanItemStatus =
  | "NOT_STARTED"
  | "ON_TRACK"
  | "AT_RISK"
  | "DROPPED"
  | "COMPLETED"
  | "MISSED"
  | "NOT_COMPLETE"
  | (string & {});
export type BusinessPlanItemOwner = string | redacted.Redacted<string>;
export type BusinessPlanItemStage = "BUILD" | "MARKET" | "SELL" | "ONBOARD" | (string & {});
export type BusinessPlanItemIdList = string[];
export type BusinessPlanItemKeyword = string;
export type BusinessPlanItemKeywordList = string[];
export type BusinessPlanItemDetail = unknown;
export interface CreateBusinessPlanItemRequest {
  Catalog: string;
  PlanIdentifier: string;
  Type: BusinessPlanItemType;
  Name: string;
  Status?: BusinessPlanItemStatus | undefined;
  Owner?: string | redacted.Redacted<string> | undefined;
  Location?: BusinessPlanLocation | undefined;
  Stage?: BusinessPlanItemStage | undefined;
  DueAt?: Date | undefined;
  ParentItemId?: string | undefined;
  ContributesToItemIds?: string[] | undefined;
  Keywords?: string[] | undefined;
  Detail: any;
  ClientToken?: string | undefined;
}
export type CompletionStatus = "COMPLETED" | "DID_NOT_MEET" | (string & {});
export interface CreateBusinessPlanItemResponse {
  PlanId: string;
  PlanArn: string;
  PlanItemId: string;
  Catalog: string;
  Type: BusinessPlanItemType;
  Name?: string | undefined;
  Owner?: string | redacted.Redacted<string> | undefined;
  Status: BusinessPlanItemStatus;
  CompletionStatus?: CompletionStatus | undefined;
  Stage?: BusinessPlanItemStage | undefined;
  DueAt?: Date | undefined;
  Location?: BusinessPlanLocation | undefined;
  ParentItemId?: string | undefined;
  ContributesToItemIds?: string[] | undefined;
  Keywords?: string[] | undefined;
  Detail: any;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export interface CreateConnectionInvitationRequest {
  Catalog: string;
  ClientToken?: string | undefined;
  ConnectionType: ConnectionType;
  Email: string;
  Message: string;
  Name: string | redacted.Redacted<string>;
  ReceiverIdentifier: string;
}
export interface CreateConnectionInvitationResponse {
  Catalog: string;
  Id: string;
  Arn: string;
  ConnectionId?: string | undefined;
  ConnectionType: ConnectionType;
  CreatedAt: Date;
  UpdatedAt: Date;
  ExpiresAt?: Date | undefined;
  OtherParticipantIdentifier: string;
  ParticipantType: ParticipantType;
  Status: InvitationStatus;
  InvitationMessage: string;
  InviterEmail: string;
  InviterName: string | redacted.Redacted<string>;
}
export interface AllianceLeadContact {
  FirstName: string | redacted.Redacted<string>;
  LastName: string | redacted.Redacted<string>;
  Email: string;
  BusinessTitle: string | redacted.Redacted<string>;
}
export interface CreatePartnerRequest {
  Catalog: string;
  ClientToken?: string | undefined;
  LegalName: string | redacted.Redacted<string>;
  PrimarySolutionType: PrimarySolutionType;
  AllianceLeadContact: AllianceLeadContact;
  EmailVerificationCode: string | redacted.Redacted<string>;
  Tags?: Tag[] | undefined;
}
export interface PartnerProfile {
  DisplayName: string;
  Description: string;
  WebsiteUrl: string;
  LogoUrl: string;
  PrimarySolutionType: PrimarySolutionType;
  IndustrySegments: IndustrySegment[];
  TranslationSourceLocale: string;
  LocalizedContents?: LocalizedContent[] | undefined;
  Headquarters?: Headquarters | undefined;
  ProfileId?: string | undefined;
}
export type DomainName = string;
export interface PartnerDomain {
  DomainName: string;
  RegisteredAt: Date;
}
export type PartnerDomainList = PartnerDomain[];
export interface CreatePartnerResponse {
  Catalog: string;
  Arn: string;
  Id: string;
  LegalName: string | redacted.Redacted<string>;
  CreatedAt: Date;
  Profile: PartnerProfile;
  AwsTrainingCertificationEmailDomains?: PartnerDomain[] | undefined;
  AllianceLeadContact: AllianceLeadContact;
}
export type FileName = string;
export interface DeleteBusinessPlanAttachmentRequest {
  Catalog: string;
  PlanIdentifier: string;
  FileName: string;
  ClientToken?: string | undefined;
}
export type AttachmentSource = "AWS" | "PARTNER" | (string & {});
export type AttachmentSize = number;
export type ContentType = string;
export interface AttachmentSummary {
  PlanId?: string | undefined;
  PlanArn?: string | undefined;
  Catalog?: string | undefined;
  FileName: string;
  Source: AttachmentSource;
  PlanItemId?: string | undefined;
  SizeBytes?: number | undefined;
  ContentType?: string | undefined;
  CreatedAt: Date;
}
export interface DeleteBusinessPlanAttachmentResponse {
  Id: string;
  Arn: string;
  Catalog: string;
  Attachment: AttachmentSummary;
}
export interface DeleteBusinessPlanItemRequest {
  Catalog: string;
  PlanIdentifier: string;
  PlanItemId: string;
}
export interface DeleteBusinessPlanItemResponse {}
export interface DisassociateAwsTrainingCertificationEmailDomainRequest {
  Catalog: string;
  Identifier: string;
  ClientToken?: string | undefined;
  DomainName: string;
}
export interface DisassociateAwsTrainingCertificationEmailDomainResponse {}
export interface DisassociateBusinessPlanRequest {
  Catalog: string;
  PlanIdentifier: string;
  PlanItemId: string;
  AssociationResourceIdentifier: string;
}
export interface DisassociateBusinessPlanResponse {}
export interface GetAllianceLeadContactRequest {
  Catalog: string;
  Identifier: string;
}
export interface GetAllianceLeadContactResponse {
  Catalog: string;
  Arn: string;
  Id: string;
  AllianceLeadContact: AllianceLeadContact;
}
export interface GetBusinessPlanRequest {
  Catalog: string;
  Identifier: string;
}
export interface GetBusinessPlanResponse {
  Id: string;
  Arn: string;
  Catalog: string;
  Name: string;
  EndedAt: Date;
  Location: BusinessPlanLocation;
  AnalysisDocument: string | redacted.Redacted<string>;
  Status: BusinessPlanStatus;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export interface GetBusinessPlanAttachmentRequest {
  Catalog: string;
  PlanIdentifier: string;
  FileName: string;
}
export interface AttachmentDetail {
  FileName: string;
  Source: AttachmentSource;
  PlanItemId?: string | undefined;
  SizeBytes?: number | undefined;
  ContentType?: string | undefined;
  CreatedAt: Date;
}
export type AttachmentDownloadUrl = string | redacted.Redacted<string>;
export interface GetBusinessPlanAttachmentResponse {
  Id: string;
  Arn: string;
  Catalog: string;
  Attachment: AttachmentDetail;
  DownloadUrl: string | redacted.Redacted<string>;
}
export type BusinessPlanAttachmentImportTaskId = string;
export interface GetBusinessPlanAttachmentImportTaskRequest {
  Catalog: string;
  PlanIdentifier: string;
  TaskId: string;
}
export type BusinessPlanAttachmentImportTaskStatus =
  | "IN_PROGRESS"
  | "SUCCEEDED"
  | "FAILED"
  | "CANCELED"
  | (string & {});
export interface GetBusinessPlanAttachmentImportTaskResponse {
  Id: string;
  Arn: string;
  Catalog: string;
  TaskId: string;
  Status: BusinessPlanAttachmentImportTaskStatus;
  FileName: string;
  PlanItemId?: string | undefined;
  StartedAt: Date;
  EndedAt?: Date | undefined;
  ErrorDetailList?: BusinessPlanErrorDetail[] | undefined;
}
export interface GetBusinessPlanItemRequest {
  Catalog: string;
  PlanIdentifier: string;
  PlanItemId: string;
}
export interface GetBusinessPlanItemResponse {
  PlanId: string;
  PlanArn: string;
  PlanItemId: string;
  Catalog: string;
  Type: BusinessPlanItemType;
  Name?: string | undefined;
  Owner?: string | redacted.Redacted<string> | undefined;
  Status: BusinessPlanItemStatus;
  CompletionStatus?: CompletionStatus | undefined;
  Stage?: BusinessPlanItemStage | undefined;
  DueAt?: Date | undefined;
  Location?: BusinessPlanLocation | undefined;
  ParentItemId?: string | undefined;
  ContributesToItemIds?: string[] | undefined;
  Keywords?: string[] | undefined;
  Detail: any;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export interface GetBusinessPlanItemSchemaRequest {
  Catalog: string;
  PlanIdentifier: string;
}
export type BusinessPlanItemSchema = unknown;
export interface GetBusinessPlanItemSchemaResponse {
  PlanId: string;
  PlanArn: string;
  Catalog: string;
  Schema: any;
}
export interface GetBusinessPlanSettingsRequest {
  Catalog: string;
}
export type AwsEngagement = "ENABLED" | "DISABLED" | (string & {});
export interface GetBusinessPlanSettingsResponse {
  AllowAwsEngagement: AwsEngagement;
  UpdatedAt?: Date | undefined;
}
export interface GetBusinessPlanSubmissionTaskRequest {
  Catalog: string;
  PlanIdentifier: string;
  TaskId: string;
}
export interface GetBusinessPlanSubmissionTaskResponse {
  Id: string;
  Arn: string;
  Catalog: string;
  TaskId: string;
  Status: BusinessPlanSubmissionTaskStatus;
  StartedAt: Date;
  EndedAt?: Date | undefined;
  ErrorDetailList?: BusinessPlanErrorDetail[] | undefined;
}
export interface GetConnectionRequest {
  Catalog: string;
  Identifier: string;
}
export interface GetConnectionResponse {
  Catalog: string;
  Id: string;
  Arn: string;
  OtherParticipantAccountId: string;
  UpdatedAt: Date;
  ConnectionTypes: { [key: string]: ConnectionTypeDetail | undefined };
}
export interface GetConnectionInvitationRequest {
  Catalog: string;
  Identifier: string;
}
export interface GetConnectionInvitationResponse {
  Catalog: string;
  Id: string;
  Arn: string;
  ConnectionId?: string | undefined;
  ConnectionType: ConnectionType;
  CreatedAt: Date;
  UpdatedAt: Date;
  ExpiresAt?: Date | undefined;
  OtherParticipantIdentifier: string;
  ParticipantType: ParticipantType;
  Status: InvitationStatus;
  InvitationMessage: string;
  InviterEmail: string;
  InviterName: string | redacted.Redacted<string>;
}
export interface GetConnectionPreferencesRequest {
  Catalog: string;
}
export type ConnectionPreferencesArn = string;
export type AccessType = "ALLOW_ALL" | "DENY_ALL" | "ALLOW_BY_DEFAULT_DENY_SOME" | (string & {});
export type ParticipantIdentifierList = string[];
export type Revision = number;
export interface GetConnectionPreferencesResponse {
  Catalog: string;
  Arn: string;
  AccessType: AccessType;
  ExcludedParticipantIds?: string[] | undefined;
  UpdatedAt: Date;
  Revision: number;
}
export interface GetPartnerRequest {
  Catalog: string;
  Identifier: string;
}
export interface GetPartnerResponse {
  Catalog: string;
  Arn: string;
  Id: string;
  LegalName: string | redacted.Redacted<string>;
  CreatedAt: Date;
  Profile: PartnerProfile;
  AwsTrainingCertificationEmailDomains?: PartnerDomain[] | undefined;
}
export interface GetProfileUpdateTaskRequest {
  Catalog: string;
  Identifier: string;
}
export interface GetProfileUpdateTaskResponse {
  Catalog: string;
  Arn: string;
  Id: string;
  TaskId: string;
  TaskDetails: TaskDetails;
  StartedAt: Date;
  Status: ProfileTaskStatus;
  EndedAt?: Date | undefined;
  ErrorDetailList?: ErrorDetail[] | undefined;
}
export interface GetProfileVisibilityRequest {
  Catalog: string;
  Identifier: string;
}
export type ProfileVisibility = "PRIVATE" | "PUBLIC" | (string & {});
export interface GetProfileVisibilityResponse {
  Catalog: string;
  Arn: string;
  Id: string;
  Visibility: ProfileVisibility;
  ProfileId: string;
}
export interface GetQualificationsAssociationDetailsRequest {
  Catalog: string;
  Identifier: string;
}
export type QualificationsAssociationStatus = "ASSOCIATED" | "NOT_ASSOCIATED" | (string & {});
export interface QualificationsAssociationPartner {
  ProfileId?: string | undefined;
  AccountId?: string | undefined;
}
export type AssociatedPartnerList = QualificationsAssociationPartner[];
export interface GetQualificationsAssociationDetailsResponse {
  Catalog: string;
  Arn: string;
  Id: string;
  Status: QualificationsAssociationStatus;
  PrimaryPartner?: QualificationsAssociationPartner | undefined;
  AssociatedPartners?: QualificationsAssociationPartner[] | undefined;
  UpdatedAt?: Date | undefined;
}
export interface GetQualificationsAssociationTaskRequest {
  Catalog: string;
  Identifier: string;
}
export type QualificationsAssociationTaskId = string;
export type QualificationsAssociationTaskStatus = "IN_PROGRESS" | "SUCCEEDED" | (string & {});
export interface GetQualificationsAssociationTaskResponse {
  Catalog: string;
  Arn: string;
  Id: string;
  TaskId: string;
  Status: QualificationsAssociationTaskStatus;
  PrimaryPartner: QualificationsAssociationPartner;
  StartedAt: Date;
  EndedAt?: Date | undefined;
}
export interface GetQualificationsDisassociationTaskRequest {
  Catalog: string;
  Identifier: string;
}
export type QualificationsDisassociationTaskId = string;
export type QualificationsDisassociationTaskStatus = "IN_PROGRESS" | "SUCCEEDED" | (string & {});
export interface GetQualificationsDisassociationTaskResponse {
  Catalog: string;
  Arn: string;
  Id: string;
  TaskId: string;
  Status: QualificationsDisassociationTaskStatus;
  AssociatedPartner: QualificationsAssociationPartner;
  StartedAt: Date;
  EndedAt?: Date | undefined;
}
export type VerificationType = "BUSINESS_VERIFICATION" | "REGISTRANT_VERIFICATION" | (string & {});
export interface GetVerificationRequest {
  VerificationType: VerificationType;
}
export type VerificationStatus =
  | "PENDING_CUSTOMER_ACTION"
  | "IN_PROGRESS"
  | "FAILED"
  | "SUCCEEDED"
  | "REJECTED"
  | (string & {});
export type VerificationStatusReason = string;
export type LegalName = string | redacted.Redacted<string>;
export type RegistrationId = string | redacted.Redacted<string>;
export type JurisdictionCode = string;
export interface BusinessVerificationDetails {
  LegalName: string | redacted.Redacted<string>;
  RegistrationId: string | redacted.Redacted<string>;
  CountryCode: string;
  JurisdictionOfIncorporation?: string | undefined;
}
export type CompletionUrl = string;
export interface BusinessVerificationResponse {
  BusinessVerificationDetails: BusinessVerificationDetails;
  CompletionUrl?: string | undefined;
  CompletionUrlExpiresAt?: Date | undefined;
}
export interface RegistrantVerificationResponse {
  CompletionUrl: string;
  CompletionUrlExpiresAt: Date;
}
export type VerificationResponseDetails =
  | {
      BusinessVerificationResponse: BusinessVerificationResponse;
      RegistrantVerificationResponse?: undefined;
    }
  | {
      BusinessVerificationResponse?: undefined;
      RegistrantVerificationResponse: RegistrantVerificationResponse;
    };
export interface GetVerificationResponse {
  VerificationType: VerificationType;
  VerificationStatus: VerificationStatus;
  VerificationStatusReason?: string | undefined;
  VerificationResponseDetails: VerificationResponseDetails;
  StartedAt: Date;
  CompletedAt?: Date | undefined;
}
export type MaxResults = number;
export type NextToken = string;
export interface ListBusinessPlanAssociationsRequest {
  Catalog: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  PlanIdentifier?: string | undefined;
  AssociationResourceIdentifier?: string | undefined;
}
export interface AssociationSummary {
  Catalog: string;
  PlanId: string;
  PlanItemId: string;
  AssociationResourceArn: string;
  AssociatedAt: Date;
}
export type AssociationSummaryList = AssociationSummary[];
export interface ListBusinessPlanAssociationsResponse {
  Associations: AssociationSummary[];
  NextToken?: string | undefined;
}
export interface ListBusinessPlanAttachmentImportTasksRequest {
  Catalog: string;
  PlanIdentifier: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface BusinessPlanAttachmentImportTask {
  Id: string;
  Arn: string;
  Catalog: string;
  TaskId: string;
  Status: BusinessPlanAttachmentImportTaskStatus;
  FileName: string;
  PlanItemId?: string | undefined;
  StartedAt: Date;
  EndedAt?: Date | undefined;
  ErrorDetailList?: BusinessPlanErrorDetail[] | undefined;
}
export type BusinessPlanAttachmentImportTaskList = BusinessPlanAttachmentImportTask[];
export interface ListBusinessPlanAttachmentImportTasksResponse {
  Tasks: BusinessPlanAttachmentImportTask[];
  NextToken?: string | undefined;
}
export interface ListBusinessPlanAttachmentsRequest {
  Catalog: string;
  PlanIdentifier: string;
  PlanItemId?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type AttachmentSummaryList = AttachmentSummary[];
export interface ListBusinessPlanAttachmentsResponse {
  AttachmentSummaryList: AttachmentSummary[];
  NextToken?: string | undefined;
}
export type BusinessPlanHistoryScope = "PLAN" | "ITEM" | (string & {});
export interface ListBusinessPlanHistoryRequest {
  Catalog: string;
  PlanIdentifier: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  Scope?: BusinessPlanHistoryScope | undefined;
  PlanItemId?: string | undefined;
  Type?: BusinessPlanItemType | undefined;
}
export type BusinessPlanHistoryEntryId = string;
export type BusinessPlanHistoryAction = "CREATE" | "UPDATE" | "DELETE" | (string & {});
export type BusinessPlanHistoryChangeActor = "PARTNER" | "AWS" | (string & {});
export type BusinessPlanHistoryAttributeName = string;
export type BusinessPlanHistoryAttributeValue = unknown;
export interface BusinessPlanHistoryAttributeChange {
  AttributeName: string;
  OldValue?: any | undefined;
  NewValue?: any | undefined;
}
export type BusinessPlanHistoryAttributeChangeList = BusinessPlanHistoryAttributeChange[];
export interface BusinessPlanHistoryEntry {
  Id: string;
  Scope: BusinessPlanHistoryScope;
  Action: BusinessPlanHistoryAction;
  PlanId: string;
  PlanArn: string;
  PlanItemId?: string | undefined;
  Catalog: string;
  Type?: BusinessPlanItemType | undefined;
  ChangedBy: BusinessPlanHistoryChangeActor;
  ChangedAt: Date;
  Changes: BusinessPlanHistoryAttributeChange[];
}
export type BusinessPlanHistoryEntryList = BusinessPlanHistoryEntry[];
export interface ListBusinessPlanHistoryResponse {
  Entries: BusinessPlanHistoryEntry[];
  NextToken?: string | undefined;
}
export interface ListBusinessPlanItemsRequest {
  Catalog: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  PlanIdentifier?: string | undefined;
  Type?: BusinessPlanItemType | undefined;
  Status?: BusinessPlanItemStatus | undefined;
  Location?: BusinessPlanLocation | undefined;
  ParentItemId?: string | undefined;
  ContributionByItemId?: string | undefined;
  ContributionToItemId?: string | undefined;
}
export type BusinessPlanItemDisplayName = string;
export interface BusinessPlanItemSummary {
  PlanItemId: string;
  PlanId: string;
  PlanArn: string;
  Catalog: string;
  Type: BusinessPlanItemType;
  Name?: string | undefined;
  DisplayName?: string | undefined;
  Owner?: string | redacted.Redacted<string> | undefined;
  Status: BusinessPlanItemStatus;
  Stage?: BusinessPlanItemStage | undefined;
  Location?: BusinessPlanLocation | undefined;
  ParentItemId?: string | undefined;
  UpdatedAt: Date;
}
export type BusinessPlanItemSummaryList = BusinessPlanItemSummary[];
export interface ListBusinessPlanItemsResponse {
  BusinessPlanItemSummaryList: BusinessPlanItemSummary[];
  NextToken?: string | undefined;
}
export interface ListBusinessPlansRequest {
  Catalog: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  Status?: BusinessPlanStatus | undefined;
  Name?: string | undefined;
  Location?: BusinessPlanLocation | undefined;
  EndedAfter?: Date | undefined;
  EndedBefore?: Date | undefined;
}
export interface BusinessPlanSummary {
  Id: string;
  Arn: string;
  Catalog: string;
  Name: string;
  Status: BusinessPlanStatus;
  Location: BusinessPlanLocation;
  EndedAt?: Date | undefined;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export type BusinessPlanSummaryList = BusinessPlanSummary[];
export interface ListBusinessPlansResponse {
  BusinessPlanSummaryList: BusinessPlanSummary[];
  NextToken?: string | undefined;
}
export interface ListBusinessPlanSubmissionTasksRequest {
  Catalog: string;
  PlanIdentifier: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface BusinessPlanSubmissionTask {
  Id: string;
  Arn: string;
  Catalog: string;
  TaskId: string;
  Status: BusinessPlanSubmissionTaskStatus;
  StartedAt: Date;
  EndedAt?: Date | undefined;
  ErrorDetailList?: BusinessPlanErrorDetail[] | undefined;
}
export type BusinessPlanSubmissionTaskList = BusinessPlanSubmissionTask[];
export interface ListBusinessPlanSubmissionTasksResponse {
  Tasks: BusinessPlanSubmissionTask[];
  NextToken?: string | undefined;
}
export interface ListConnectionInvitationsRequest {
  Catalog: string;
  NextToken?: string | undefined;
  ConnectionType?: ConnectionType | undefined;
  MaxResults?: number | undefined;
  OtherParticipantIdentifiers?: string[] | undefined;
  ParticipantType?: ParticipantType | undefined;
  Status?: InvitationStatus | undefined;
}
export interface ConnectionInvitationSummary {
  Catalog: string;
  Id: string;
  Arn: string;
  ConnectionId?: string | undefined;
  ConnectionType: ConnectionType;
  CreatedAt: Date;
  UpdatedAt: Date;
  ExpiresAt?: Date | undefined;
  OtherParticipantIdentifier: string;
  ParticipantType: ParticipantType;
  Status: InvitationStatus;
}
export type ConnectionInvitationSummaryList = ConnectionInvitationSummary[];
export interface ListConnectionInvitationsResponse {
  ConnectionInvitationSummaries: ConnectionInvitationSummary[];
  NextToken?: string | undefined;
}
export type ConnectionTypeFilter = string;
export interface ListConnectionsRequest {
  Catalog: string;
  NextToken?: string | undefined;
  ConnectionType?: string | undefined;
  MaxResults?: number | undefined;
  OtherParticipantIdentifiers?: string[] | undefined;
}
export interface ConnectionTypeSummary {
  Status: ConnectionTypeStatus;
  OtherParticipant: Participant;
}
export type ConnectionTypeSummaryMap = {
  [key in ConnectionType]?: ConnectionTypeSummary | undefined;
};
export interface ConnectionSummary {
  Catalog: string;
  Id: string;
  Arn: string;
  OtherParticipantAccountId: string;
  UpdatedAt: Date;
  ConnectionTypes: { [key: string]: ConnectionTypeSummary | undefined };
}
export type ConnectionSummaryList = ConnectionSummary[];
export interface ListConnectionsResponse {
  ConnectionSummaries: ConnectionSummary[];
  NextToken?: string | undefined;
}
export interface ListPartnersRequest {
  Catalog: string;
  NextToken?: string | undefined;
}
export interface PartnerSummary {
  Catalog: string;
  Arn: string;
  Id: string;
  LegalName: string | redacted.Redacted<string>;
  CreatedAt: Date;
}
export type PartnerSummaryList = PartnerSummary[];
export interface ListPartnersResponse {
  PartnerSummaryList: PartnerSummary[];
  NextToken?: string | undefined;
}
export type TaggableResourceArn = string;
export interface ListTagsForResourceRequest {
  ResourceArn: string;
}
export interface ListTagsForResourceResponse {
  ResourceArn: string;
  Tags?: Tag[] | undefined;
}
export interface PutAllianceLeadContactRequest {
  Catalog: string;
  Identifier: string;
  AllianceLeadContact: AllianceLeadContact;
  EmailVerificationCode?: string | redacted.Redacted<string> | undefined;
}
export interface PutAllianceLeadContactResponse {
  Catalog: string;
  Arn: string;
  Id: string;
  AllianceLeadContact: AllianceLeadContact;
}
export interface PutBusinessPlanSettingsRequest {
  Catalog: string;
  AllowAwsEngagement?: AwsEngagement | undefined;
  ClientToken?: string | undefined;
}
export interface PutBusinessPlanSettingsResponse {
  AllowAwsEngagement: AwsEngagement;
  UpdatedAt?: Date | undefined;
}
export interface PutProfileVisibilityRequest {
  Catalog: string;
  Identifier: string;
  Visibility: ProfileVisibility;
}
export interface PutProfileVisibilityResponse {
  Catalog: string;
  Arn: string;
  Id: string;
  Visibility: ProfileVisibility;
  ProfileId: string;
}
export interface RejectConnectionInvitationRequest {
  Catalog: string;
  Identifier: string;
  ClientToken?: string | undefined;
  Reason?: string | undefined;
}
export interface RejectConnectionInvitationResponse {
  Catalog: string;
  Id: string;
  Arn: string;
  ConnectionId?: string | undefined;
  ConnectionType: ConnectionType;
  CreatedAt: Date;
  UpdatedAt: Date;
  ExpiresAt?: Date | undefined;
  OtherParticipantIdentifier: string;
  ParticipantType: ParticipantType;
  Status: InvitationStatus;
  InvitationMessage: string;
  InviterEmail: string;
  InviterName: string | redacted.Redacted<string>;
}
export interface SendEmailVerificationCodeRequest {
  Catalog: string;
  Email: string;
}
export interface SendEmailVerificationCodeResponse {}
export type FileUrl = string | redacted.Redacted<string>;
export interface StartBusinessPlanAttachmentImportTaskRequest {
  Catalog: string;
  PlanIdentifier: string;
  FileUrl: string | redacted.Redacted<string>;
  PlanItemId?: string | undefined;
  ClientToken?: string | undefined;
}
export interface StartBusinessPlanAttachmentImportTaskResponse {
  Id: string;
  Arn: string;
  Catalog: string;
  TaskId: string;
  Status: BusinessPlanAttachmentImportTaskStatus;
  FileName: string;
  PlanItemId?: string | undefined;
  StartedAt: Date;
  EndedAt?: Date | undefined;
  ErrorDetailList?: BusinessPlanErrorDetail[] | undefined;
}
export interface StartBusinessPlanSubmissionTaskRequest {
  Catalog: string;
  PlanIdentifier: string;
  ClientToken?: string | undefined;
}
export interface StartBusinessPlanSubmissionTaskResponse {
  Id: string;
  Arn: string;
  Catalog: string;
  TaskId: string;
  Status: BusinessPlanSubmissionTaskStatus;
  StartedAt: Date;
  EndedAt?: Date | undefined;
  ErrorDetailList?: BusinessPlanErrorDetail[] | undefined;
}
export interface StartProfileUpdateTaskRequest {
  Catalog: string;
  Identifier: string;
  ClientToken?: string | undefined;
  TaskDetails: TaskDetails;
}
export interface StartProfileUpdateTaskResponse {
  Catalog: string;
  Arn: string;
  Id: string;
  TaskId: string;
  TaskDetails: TaskDetails;
  StartedAt: Date;
  Status: ProfileTaskStatus;
  EndedAt?: Date | undefined;
  ErrorDetailList?: ErrorDetail[] | undefined;
}
export interface StartQualificationsAssociationTaskRequest {
  Catalog: string;
  Identifier: string;
  ClientToken?: string | undefined;
  PrimaryPartner: QualificationsAssociationPartner;
}
export interface StartQualificationsAssociationTaskResponse {
  Catalog: string;
  Arn: string;
  Id: string;
  TaskId: string;
  Status: QualificationsAssociationTaskStatus;
  PrimaryPartner: QualificationsAssociationPartner;
  StartedAt: Date;
}
export interface StartQualificationsDisassociationTaskRequest {
  Catalog: string;
  Identifier: string;
  ClientToken?: string | undefined;
  AssociatedPartner: QualificationsAssociationPartner;
}
export interface StartQualificationsDisassociationTaskResponse {
  Catalog: string;
  Arn: string;
  Id: string;
  TaskId: string;
  Status: QualificationsDisassociationTaskStatus;
  AssociatedPartner: QualificationsAssociationPartner;
  StartedAt: Date;
}
export interface RegistrantVerificationDetails {}
export type VerificationDetails =
  | {
      BusinessVerificationDetails: BusinessVerificationDetails;
      RegistrantVerificationDetails?: undefined;
    }
  | {
      BusinessVerificationDetails?: undefined;
      RegistrantVerificationDetails: RegistrantVerificationDetails;
    };
export interface StartVerificationRequest {
  ClientToken?: string | undefined;
  VerificationDetails?: VerificationDetails | undefined;
}
export interface StartVerificationResponse {
  VerificationType: VerificationType;
  VerificationStatus: VerificationStatus;
  VerificationStatusReason?: string | undefined;
  VerificationResponseDetails: VerificationResponseDetails;
  StartedAt: Date;
  CompletedAt?: Date | undefined;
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
export interface UpdateBusinessPlanRequest {
  Catalog: string;
  Identifier: string;
  Name?: string | undefined;
  EndedAt?: Date | undefined;
  Location?: BusinessPlanLocation | undefined;
  AnalysisDocument?: string | redacted.Redacted<string> | undefined;
}
export interface UpdateBusinessPlanResponse {
  Id: string;
  Arn: string;
  Catalog: string;
  Name: string;
  EndedAt: Date;
  Location: BusinessPlanLocation;
  AnalysisDocument: string | redacted.Redacted<string>;
  Status: BusinessPlanStatus;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export interface UpdateBusinessPlanItemRequest {
  Catalog: string;
  PlanIdentifier: string;
  Type?: BusinessPlanItemType | undefined;
  Name: string;
  Status?: BusinessPlanItemStatus | undefined;
  Owner?: string | redacted.Redacted<string> | undefined;
  Location?: BusinessPlanLocation | undefined;
  Stage?: BusinessPlanItemStage | undefined;
  DueAt?: Date | undefined;
  ParentItemId?: string | undefined;
  ContributesToItemIds?: string[] | undefined;
  Keywords?: string[] | undefined;
  Detail?: any | undefined;
  PlanItemId: string;
}
export interface UpdateBusinessPlanItemResponse {
  PlanId: string;
  PlanArn: string;
  PlanItemId: string;
  Catalog: string;
  Type: BusinessPlanItemType;
  Name?: string | undefined;
  Owner?: string | redacted.Redacted<string> | undefined;
  Status: BusinessPlanItemStatus;
  CompletionStatus?: CompletionStatus | undefined;
  Stage?: BusinessPlanItemStage | undefined;
  DueAt?: Date | undefined;
  Location?: BusinessPlanLocation | undefined;
  ParentItemId?: string | undefined;
  ContributesToItemIds?: string[] | undefined;
  Keywords?: string[] | undefined;
  Detail: any;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export interface UpdateConnectionPreferencesRequest {
  Catalog: string;
  Revision: number;
  AccessType: AccessType;
  ExcludedParticipantIdentifiers?: string[] | undefined;
}
export interface UpdateConnectionPreferencesResponse {
  Catalog: string;
  Arn: string;
  AccessType: AccessType;
  ExcludedParticipantIds?: string[] | undefined;
  UpdatedAt: Date;
  Revision: number;
}
export type AccessDeniedExceptionReason =
  | "ACCESS_DENIED"
  | "INCOMPATIBLE_BENEFIT_AWS_PARTNER_STATE"
  | "INCOMPATIBLE_PARTNER_STATE"
  | (string & {});
export type ConflictExceptionReason =
  | "CONFLICT_CLIENT_TOKEN"
  | "DUPLICATE_PARTNER"
  | "INCOMPATIBLE_PROFILE_STATE"
  | "INCOMPATIBLE_PARTNER_PROFILE_TASK_STATE"
  | "DUPLICATE_CONNECTION_INVITATION"
  | "INCOMPATIBLE_CONNECTION_INVITATION_STATE"
  | "INCOMPATIBLE_CONNECTION_INVITATION_RECEIVER"
  | "DUPLICATE_CONNECTION"
  | "INCOMPATIBLE_CONNECTION_STATE"
  | "INCOMPATIBLE_CONNECTION_PREFERENCES_REVISION"
  | "ACCOUNT_ALREADY_VERIFIED"
  | "VERIFICATION_ALREADY_IN_PROGRESS"
  | "INCOMPATIBLE_QUALIFICATIONS_ASSOCIATION_TASK_STATE"
  | "DUPLICATE_METRIC_NAME"
  | "INCOMPATIBLE_TASK_STATE"
  | "DUPLICATE_BUSINESS_PLAN_NAME"
  | "INCOMPATIBLE_BUSINESS_PLAN_STATE"
  | "INCOMPATIBLE_BUSINESS_PLAN_LINKED_ITEM"
  | (string & {});
export type ResourceNotFoundExceptionReason =
  | "PARTNER_NOT_FOUND"
  | "PARTNER_PROFILE_NOT_FOUND"
  | "PARTNER_PROFILE_TASK_NOT_FOUND"
  | "PARTNER_DOMAIN_NOT_FOUND"
  | "SENDER_PROFILE_NOT_FOUND"
  | "RECEIVER_PROFILE_NOT_FOUND"
  | "CONNECTION_INVITATION_NOT_FOUND"
  | "CONNECTION_NOT_FOUND"
  | "VERIFICATION_NOT_FOUND"
  | "QUALIFICATIONS_ASSOCIATION_TASK_NOT_FOUND"
  | "QUALIFICATIONS_DISASSOCIATION_TASK_NOT_FOUND"
  | "BUSINESS_PLAN_NOT_FOUND"
  | "BUSINESS_PLAN_ITEM_NOT_FOUND"
  | "BUSINESS_PLAN_ATTACHMENT_NOT_FOUND"
  | "BUSINESS_PLAN_SUBMISSION_TASK_NOT_FOUND"
  | "BUSINESS_PLAN_ATTACHMENT_IMPORT_TASK_NOT_FOUND"
  | (string & {});
export type ServiceQuotaExceededExceptionReason =
  | "LIMIT_EXCEEDED_NUMBER_OF_EMAIL"
  | "LIMIT_EXCEEDED_NUMBER_OF_DOMAIN"
  | "LIMIT_EXCEEDED_NUMBER_OF_CONNECTION_INVITATION_PER_DAY"
  | "LIMIT_EXCEEDED_NUMBER_OF_ACTIVE_CONNECTION"
  | "LIMIT_EXCEEDED_NUMBER_OF_OPEN_CONNECTION_INVITATION"
  | "LIMIT_EXCEEDED_NUMBER_OF_PROFILE_UPDATE_PER_DAY"
  | "LIMIT_EXCEEDED_NUMBER_OF_PROFILE_VISIBILITY_UPDATE_PER_DAY"
  | "LIMIT_EXCEEDED_NUMBER_OF_ITEM_PER_BUSINESS_PLAN"
  | "LIMIT_EXCEEDED_NUMBER_OF_ATTACHMENT_PER_BUSINESS_PLAN"
  | "LIMIT_EXCEEDED_NUMBER_OF_BUSINESS_PLAN_PER_YEAR"
  | (string & {});
export type ValidationExceptionReason =
  | "REQUEST_VALIDATION_FAILED"
  | "BUSINESS_VALIDATION_FAILED"
  | (string & {});
export type FieldValidationCode =
  | "REQUIRED_FIELD_MISSING"
  | "DUPLICATE_VALUE"
  | "INVALID_VALUE"
  | "INVALID_STRING_FORMAT"
  | "TOO_MANY_VALUES"
  | "ACTION_NOT_PERMITTED"
  | "INVALID_ENUM_VALUE"
  | "INVALID_DATE_RANGE"
  | (string & {});
export interface FieldValidationError {
  Name: string;
  Message: string;
  Code: FieldValidationCode;
}
export interface BusinessValidationError {
  Message: string;
  Code: BusinessValidationCode;
}
export type ValidationError =
  | { FieldValidationError: FieldValidationError; BusinessValidationError?: undefined }
  | { FieldValidationError?: undefined; BusinessValidationError: BusinessValidationError };
export type ValidationErrorList = ValidationError[];
export type AcceptConnectionInvitationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Accepts a connection invitation from another partner, establishing a formal partnership connection between the two parties.
 */
export const acceptConnectionInvitation: API.OperationMethod<
  AcceptConnectionInvitationRequest & RegionInput,
  AcceptConnectionInvitationResponse,
  AcceptConnectionInvitationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(624, __c78, 0) as any as S.Schema<AcceptConnectionInvitationRequest>,
  output: __S(625, __c78, 1) as any as S.Schema<AcceptConnectionInvitationResponse>,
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
  operationName: "AcceptConnectionInvitation",
  telemetry: TELEMETRY,
  span: "AcceptConnectionInvitation",
}));

export type AssociateAwsTrainingCertificationEmailDomainError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates an email domain with AWS training and certification for the partner account, enabling automatic verification of employee certifications.
 */
export const associateAwsTrainingCertificationEmailDomain: API.OperationMethod<
  AssociateAwsTrainingCertificationEmailDomainRequest & RegionInput,
  AssociateAwsTrainingCertificationEmailDomainResponse,
  AssociateAwsTrainingCertificationEmailDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(648, __c81, 0) as any as S.Schema<AssociateAwsTrainingCertificationEmailDomainRequest>,
  output: __S(
    656,
    __c82,
    0,
  ) as any as S.Schema<AssociateAwsTrainingCertificationEmailDomainResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateAwsTrainingCertificationEmailDomain",
  telemetry: TELEMETRY,
  span: "AssociateAwsTrainingCertificationEmailDomain",
}));

export type AssociateBusinessPlanError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Links an item in a business plan to an opportunity or a campaign in AWS Partner Central. If the link already exists, the request succeeds without changing anything. You can link items in a plan of any status, and each item can have up to 20 associations.
 */
export const associateBusinessPlan: API.OperationMethod<
  AssociateBusinessPlanRequest & RegionInput,
  AssociateBusinessPlanResponse,
  AssociateBusinessPlanError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(664, __c83, 0) as any as S.Schema<AssociateBusinessPlanRequest>,
  output: __S(656, __c82, 0) as any as S.Schema<AssociateBusinessPlanResponse>,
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
  operationName: "AssociateBusinessPlan",
  telemetry: TELEMETRY,
  span: "AssociateBusinessPlan",
}));

export type CancelBusinessPlanError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Cancels a business plan in `DRAFT`, `IN_REVIEW`, or `ACTIVE` status and returns the canceled plan. You can't undo this action. Canceling an `IN_REVIEW` plan also cancels its open submission task.
 */
export const cancelBusinessPlan: API.OperationMethod<
  CancelBusinessPlanRequest & RegionInput,
  CancelBusinessPlanResponse,
  CancelBusinessPlanError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<CancelBusinessPlanRequest>,
  output: __S(8, __c1, 0) as any as S.Schema<CancelBusinessPlanResponse>,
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
  operationName: "CancelBusinessPlan",
  telemetry: TELEMETRY,
  span: "CancelBusinessPlan",
}));

export type CancelBusinessPlanSubmissionTaskError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Cancels the open submission task of a business plan, which withdraws the plan from review. The task status changes to `CANCELED`, and the plan returns from `IN_REVIEW` to `DRAFT` status. You can cancel only the plan's most recent submission task, and only while its status is `IN_PROGRESS`.
 */
export const cancelBusinessPlanSubmissionTask: API.OperationMethod<
  CancelBusinessPlanSubmissionTaskRequest & RegionInput,
  CancelBusinessPlanSubmissionTaskResponse,
  CancelBusinessPlanSubmissionTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c2, 0) as any as S.Schema<CancelBusinessPlanSubmissionTaskRequest>,
  output: __S(32, __c4, 0) as any as S.Schema<CancelBusinessPlanSubmissionTaskResponse>,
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
  operationName: "CancelBusinessPlanSubmissionTask",
  telemetry: TELEMETRY,
  span: "CancelBusinessPlanSubmissionTask",
}));

export type CancelConnectionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Cancels an existing connection between partners, terminating the partnership relationship.
 */
export const cancelConnection: API.OperationMethod<
  CancelConnectionRequest & RegionInput,
  CancelConnectionResponse,
  CancelConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(40, __c5, 0) as any as S.Schema<CancelConnectionRequest>,
  output: __S(634, __c79, 2) as any as S.Schema<CancelConnectionResponse>,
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
  operationName: "CancelConnection",
  telemetry: TELEMETRY,
  span: "CancelConnection",
}));

export type CancelConnectionInvitationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Cancels a pending connection invitation before it has been accepted or rejected.
 */
export const cancelConnectionInvitation: API.OperationMethod<
  CancelConnectionInvitationRequest & RegionInput,
  CancelConnectionInvitationResponse,
  CancelConnectionInvitationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(48, __c6, 0) as any as S.Schema<CancelConnectionInvitationRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<CancelConnectionInvitationResponse>,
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
  operationName: "CancelConnectionInvitation",
  telemetry: TELEMETRY,
  span: "CancelConnectionInvitation",
}));

export type CancelProfileUpdateTaskError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Cancels an in-progress profile update task, stopping any pending changes to the partner profile.
 */
export const cancelProfileUpdateTask: API.OperationMethod<
  CancelProfileUpdateTaskRequest & RegionInput,
  CancelProfileUpdateTaskResponse,
  CancelProfileUpdateTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c8, 0) as any as S.Schema<CancelProfileUpdateTaskRequest>,
  output: __S(83, __c10, 3) as any as S.Schema<CancelProfileUpdateTaskResponse>,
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
  operationName: "CancelProfileUpdateTask",
  telemetry: TELEMETRY,
  span: "CancelProfileUpdateTask",
}));

export type CreateBusinessPlanError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a business plan in `DRAFT` status. The UTC calendar year of `EndedAt` is the plan year, and it must be the current year or the next year. Plan names must be unique in your account for each catalog. If you don't provide an `AnalysisDocument`, the plan starts with a narrative template.
 *
 * The *Rate of business plans per account per year* quota limits how many business plans you can create each year. For more information, see Quotas for the AWS Partner Central Account API. For more information about business plans, see Working with business plans in the *AWS Partner Central Developer Guide*.
 */
export const createBusinessPlan: API.OperationMethod<
  CreateBusinessPlanRequest & RegionInput,
  CreateBusinessPlanResponse,
  CreateBusinessPlanError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(88, __c11, 0) as any as S.Schema<CreateBusinessPlanRequest>,
  output: __S(8, __c1, 0) as any as S.Schema<CreateBusinessPlanResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateBusinessPlan",
  telemetry: TELEMETRY,
  span: "CreateBusinessPlan",
}));

export type CreateBusinessPlanItemError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an item in a business plan. An item is a goal, key performance indicator (KPI), initiative, or activity. The plan must be in `DRAFT` or `ACTIVE` status.
 *
 * The item's `Detail` must follow the plan's item schema. To get the schema, call `GetBusinessPlanItemSchema`. The *Items per business plan* quota limits how many items a plan can contain. For more information, see Quotas for the AWS Partner Central Account API.
 */
export const createBusinessPlanItem: API.OperationMethod<
  CreateBusinessPlanItemRequest & RegionInput,
  CreateBusinessPlanItemResponse,
  CreateBusinessPlanItemError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(104, __c13, 0) as any as S.Schema<CreateBusinessPlanItemRequest>,
  output: __S(120, __c15, 0) as any as S.Schema<CreateBusinessPlanItemResponse>,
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
  operationName: "CreateBusinessPlanItem",
  telemetry: TELEMETRY,
  span: "CreateBusinessPlanItem",
}));

export type CreateConnectionInvitationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new connection invitation to establish a partnership with another organization.
 */
export const createConnectionInvitation: API.OperationMethod<
  CreateConnectionInvitationRequest & RegionInput,
  CreateConnectionInvitationResponse,
  CreateConnectionInvitationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c16, 0) as any as S.Schema<CreateConnectionInvitationRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<CreateConnectionInvitationResponse>,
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
  operationName: "CreateConnectionInvitation",
  telemetry: TELEMETRY,
  span: "CreateConnectionInvitation",
}));

export type CreatePartnerError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new partner account in the AWS Partner Network with the specified details and configuration.
 */
export const createPartner: API.OperationMethod<
  CreatePartnerRequest & RegionInput,
  CreatePartnerResponse,
  CreatePartnerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(136, __c17, 0) as any as S.Schema<CreatePartnerRequest>,
  output: __S(137, __c17, 1) as any as S.Schema<CreatePartnerResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePartner",
  telemetry: TELEMETRY,
  span: "CreatePartner",
}));

export type DeleteBusinessPlanAttachmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an attachment from a business plan and returns the details of the deleted attachment. The plan must be in `DRAFT` or `ACTIVE` status. You can't delete an attachment while an attachment import task for it is in progress.
 */
export const deleteBusinessPlanAttachment: API.OperationMethod<
  DeleteBusinessPlanAttachmentRequest & RegionInput,
  DeleteBusinessPlanAttachmentResponse,
  DeleteBusinessPlanAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c20, 0) as any as S.Schema<DeleteBusinessPlanAttachmentRequest>,
  output: __S(161, __c20, 1) as any as S.Schema<DeleteBusinessPlanAttachmentResponse>,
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
  operationName: "DeleteBusinessPlanAttachment",
  telemetry: TELEMETRY,
  span: "DeleteBusinessPlanAttachment",
}));

export type DeleteBusinessPlanItemError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Permanently deletes an item from a business plan. The plan must be in `DRAFT` status.
 *
 * Before you delete an item, remove its child activities, contribution links, and associations.
 *
 * To stop working on an item without deleting it, call `UpdateBusinessPlanItem` and set its `Status` to `DROPPED`.
 */
export const deleteBusinessPlanItem: API.OperationMethod<
  DeleteBusinessPlanItemRequest & RegionInput,
  DeleteBusinessPlanItemResponse,
  DeleteBusinessPlanItemError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(176, __c22, 0) as any as S.Schema<DeleteBusinessPlanItemRequest>,
  output: __S(656, __c82, 0) as any as S.Schema<DeleteBusinessPlanItemResponse>,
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
  operationName: "DeleteBusinessPlanItem",
  telemetry: TELEMETRY,
  span: "DeleteBusinessPlanItem",
}));

export type DisassociateAwsTrainingCertificationEmailDomainError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes the association between an email domain and AWS training and certification for the partner account.
 */
export const disassociateAwsTrainingCertificationEmailDomain: API.OperationMethod<
  DisassociateAwsTrainingCertificationEmailDomainRequest & RegionInput,
  DisassociateAwsTrainingCertificationEmailDomainResponse,
  DisassociateAwsTrainingCertificationEmailDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(
    184,
    __c23,
    0,
  ) as any as S.Schema<DisassociateAwsTrainingCertificationEmailDomainRequest>,
  output: __S(
    656,
    __c82,
    0,
  ) as any as S.Schema<DisassociateAwsTrainingCertificationEmailDomainResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateAwsTrainingCertificationEmailDomain",
  telemetry: TELEMETRY,
  span: "DisassociateAwsTrainingCertificationEmailDomain",
}));

export type DisassociateBusinessPlanError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes the link between an item in a business plan and an opportunity or a campaign. If the link doesn't exist, the request succeeds without changing anything.
 */
export const disassociateBusinessPlan: API.OperationMethod<
  DisassociateBusinessPlanRequest & RegionInput,
  DisassociateBusinessPlanResponse,
  DisassociateBusinessPlanError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c24, 0) as any as S.Schema<DisassociateBusinessPlanRequest>,
  output: __S(656, __c82, 0) as any as S.Schema<DisassociateBusinessPlanResponse>,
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
  operationName: "DisassociateBusinessPlan",
  telemetry: TELEMETRY,
  span: "DisassociateBusinessPlan",
}));

export type GetAllianceLeadContactError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the alliance lead contact information for a partner account.
 */
export const getAllianceLeadContact: API.OperationMethod<
  GetAllianceLeadContactRequest & RegionInput,
  GetAllianceLeadContactResponse,
  GetAllianceLeadContactError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(200, __c25, 0) as any as S.Schema<GetAllianceLeadContactRequest>,
  output: __S(208, __c26, 0) as any as S.Schema<GetAllianceLeadContactResponse>,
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
  operationName: "GetAllianceLeadContact",
  telemetry: TELEMETRY,
  span: "GetAllianceLeadContact",
}));

export type GetBusinessPlanError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the details of a business plan. To get the plan's items, attachments, and change history, call `ListBusinessPlanItems`, `ListBusinessPlanAttachments`, and `ListBusinessPlanHistory`.
 */
export const getBusinessPlan: API.OperationMethod<
  GetBusinessPlanRequest & RegionInput,
  GetBusinessPlanResponse,
  GetBusinessPlanError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(216, __c27, 0) as any as S.Schema<GetBusinessPlanRequest>,
  output: __S(8, __c1, 0) as any as S.Schema<GetBusinessPlanResponse>,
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
  operationName: "GetBusinessPlan",
  telemetry: TELEMETRY,
  span: "GetBusinessPlan",
}));

export type GetBusinessPlanAttachmentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the details of an attachment in a business plan and a presigned URL that you can use to download the file. You can get an attachment only after its attachment import task succeeds.
 */
export const getBusinessPlanAttachment: API.OperationMethod<
  GetBusinessPlanAttachmentRequest & RegionInput,
  GetBusinessPlanAttachmentResponse,
  GetBusinessPlanAttachmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c28, 0) as any as S.Schema<GetBusinessPlanAttachmentRequest>,
  output: __S(226, __c28, 2) as any as S.Schema<GetBusinessPlanAttachmentResponse>,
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
  operationName: "GetBusinessPlanAttachment",
  telemetry: TELEMETRY,
  span: "GetBusinessPlanAttachment",
}));

export type GetBusinessPlanAttachmentImportTaskError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the details of an attachment import task. If the task status is `FAILED`, `ErrorDetailList` describes why the file wasn't attached.
 */
export const getBusinessPlanAttachmentImportTask: API.OperationMethod<
  GetBusinessPlanAttachmentImportTaskRequest & RegionInput,
  GetBusinessPlanAttachmentImportTaskResponse,
  GetBusinessPlanAttachmentImportTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(232, __c29, 0) as any as S.Schema<GetBusinessPlanAttachmentImportTaskRequest>,
  output: __S(240, __c30, 0) as any as S.Schema<GetBusinessPlanAttachmentImportTaskResponse>,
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
  operationName: "GetBusinessPlanAttachmentImportTask",
  telemetry: TELEMETRY,
  span: "GetBusinessPlanAttachmentImportTask",
}));

export type GetBusinessPlanItemError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the details of an item in a business plan, including its `Detail`. You can get the items of a plan in any status.
 */
export const getBusinessPlanItem: API.OperationMethod<
  GetBusinessPlanItemRequest & RegionInput,
  GetBusinessPlanItemResponse,
  GetBusinessPlanItemError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(248, __c31, 0) as any as S.Schema<GetBusinessPlanItemRequest>,
  output: __S(120, __c15, 0) as any as S.Schema<GetBusinessPlanItemResponse>,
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
  operationName: "GetBusinessPlanItem",
  telemetry: TELEMETRY,
  span: "GetBusinessPlanItem",
}));

export type GetBusinessPlanItemSchemaError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the JSON Schema (draft-07) that the items of a business plan must follow. Use the schema to build the `Detail` of each item. A plan keeps the schema that it was created with.
 */
export const getBusinessPlanItemSchema: API.OperationMethod<
  GetBusinessPlanItemSchemaRequest & RegionInput,
  GetBusinessPlanItemSchemaResponse,
  GetBusinessPlanItemSchemaError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c32, 0) as any as S.Schema<GetBusinessPlanItemSchemaRequest>,
  output: __S(257, __c32, 1) as any as S.Schema<GetBusinessPlanItemSchemaResponse>,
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
  operationName: "GetBusinessPlanItemSchema",
  telemetry: TELEMETRY,
  span: "GetBusinessPlanItemSchema",
}));

export type GetBusinessPlanSettingsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns your business plan settings for a catalog, including whether you allow AWS to make changes to your business plans. If you have never turned on AWS engagement in the catalog, `AllowAwsEngagement` is `DISABLED`.
 */
export const getBusinessPlanSettings: API.OperationMethod<
  GetBusinessPlanSettingsRequest & RegionInput,
  GetBusinessPlanSettingsResponse,
  GetBusinessPlanSettingsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(264, __c33, 0) as any as S.Schema<GetBusinessPlanSettingsRequest>,
  output: __S(272, __c34, 0) as any as S.Schema<GetBusinessPlanSettingsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetBusinessPlanSettings",
  telemetry: TELEMETRY,
  span: "GetBusinessPlanSettings",
}));

export type GetBusinessPlanSubmissionTaskError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the details of a submission task. When AWS approves the plan, the task status is `SUCCEEDED` and the plan status is `ACTIVE`. When AWS asks for changes, the task status is `FAILED`, `ErrorDetailList` contains the reason `REWORK_NEEDED`, and the plan returns to `DRAFT` status.
 */
export const getBusinessPlanSubmissionTask: API.OperationMethod<
  GetBusinessPlanSubmissionTaskRequest & RegionInput,
  GetBusinessPlanSubmissionTaskResponse,
  GetBusinessPlanSubmissionTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(280, __c35, 0) as any as S.Schema<GetBusinessPlanSubmissionTaskRequest>,
  output: __S(32, __c4, 0) as any as S.Schema<GetBusinessPlanSubmissionTaskResponse>,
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
  operationName: "GetBusinessPlanSubmissionTask",
  telemetry: TELEMETRY,
  span: "GetBusinessPlanSubmissionTask",
}));

export type GetConnectionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves detailed information about a specific connection between partners.
 */
export const getConnection: API.OperationMethod<
  GetConnectionRequest & RegionInput,
  GetConnectionResponse,
  GetConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c36, 0) as any as S.Schema<GetConnectionRequest>,
  output: __S(634, __c79, 2) as any as S.Schema<GetConnectionResponse>,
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
  operationName: "GetConnection",
  telemetry: TELEMETRY,
  span: "GetConnection",
}));

export type GetConnectionInvitationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves detailed information about a specific connection invitation.
 */
export const getConnectionInvitation: API.OperationMethod<
  GetConnectionInvitationRequest & RegionInput,
  GetConnectionInvitationResponse,
  GetConnectionInvitationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(296, __c37, 0) as any as S.Schema<GetConnectionInvitationRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<GetConnectionInvitationResponse>,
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
  operationName: "GetConnectionInvitation",
  telemetry: TELEMETRY,
  span: "GetConnectionInvitation",
}));

export type GetConnectionPreferencesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the connection preferences for a partner account, including access settings and exclusions.
 */
export const getConnectionPreferences: API.OperationMethod<
  GetConnectionPreferencesRequest & RegionInput,
  GetConnectionPreferencesResponse,
  GetConnectionPreferencesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(304, __c38, 0) as any as S.Schema<GetConnectionPreferencesRequest>,
  output: __S(312, __c39, 0) as any as S.Schema<GetConnectionPreferencesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetConnectionPreferences",
  telemetry: TELEMETRY,
  span: "GetConnectionPreferences",
}));

export type GetPartnerError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves detailed information about a specific partner account.
 */
export const getPartner: API.OperationMethod<
  GetPartnerRequest & RegionInput,
  GetPartnerResponse,
  GetPartnerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(320, __c40, 0) as any as S.Schema<GetPartnerRequest>,
  output: __S(321, __c40, 1) as any as S.Schema<GetPartnerResponse>,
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
  operationName: "GetPartner",
  telemetry: TELEMETRY,
  span: "GetPartner",
}));

export type GetProfileUpdateTaskError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a specific profile update task.
 */
export const getProfileUpdateTask: API.OperationMethod<
  GetProfileUpdateTaskRequest & RegionInput,
  GetProfileUpdateTaskResponse,
  GetProfileUpdateTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(328, __c41, 0) as any as S.Schema<GetProfileUpdateTaskRequest>,
  output: __S(83, __c10, 3) as any as S.Schema<GetProfileUpdateTaskResponse>,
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
  operationName: "GetProfileUpdateTask",
  telemetry: TELEMETRY,
  span: "GetProfileUpdateTask",
}));

export type GetProfileVisibilityError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the visibility settings for a partner profile, determining who can see the profile information.
 */
export const getProfileVisibility: API.OperationMethod<
  GetProfileVisibilityRequest & RegionInput,
  GetProfileVisibilityResponse,
  GetProfileVisibilityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(336, __c42, 0) as any as S.Schema<GetProfileVisibilityRequest>,
  output: __S(344, __c43, 0) as any as S.Schema<GetProfileVisibilityResponse>,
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
  operationName: "GetProfileVisibility",
  telemetry: TELEMETRY,
  span: "GetProfileVisibility",
}));

export type GetQualificationsAssociationDetailsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns your current qualifications association status, the primary partner, and the full list of partners associated under the primary partner.
 */
export const getQualificationsAssociationDetails: API.OperationMethod<
  GetQualificationsAssociationDetailsRequest & RegionInput,
  GetQualificationsAssociationDetailsResponse,
  GetQualificationsAssociationDetailsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c44, 0) as any as S.Schema<GetQualificationsAssociationDetailsRequest>,
  output: __S(354, __c44, 2) as any as S.Schema<GetQualificationsAssociationDetailsResponse>,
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
  operationName: "GetQualificationsAssociationDetails",
  telemetry: TELEMETRY,
  span: "GetQualificationsAssociationDetails",
}));

export type GetQualificationsAssociationTaskError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the status and details of the most recent qualifications association task for your partner account. Use this operation to poll the progress of an association task initiated by `StartQualificationsAssociationTask`.
 */
export const getQualificationsAssociationTask: API.OperationMethod<
  GetQualificationsAssociationTaskRequest & RegionInput,
  GetQualificationsAssociationTaskResponse,
  GetQualificationsAssociationTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(368, __c46, 0) as any as S.Schema<GetQualificationsAssociationTaskRequest>,
  output: __S(369, __c46, 1) as any as S.Schema<GetQualificationsAssociationTaskResponse>,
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
  operationName: "GetQualificationsAssociationTask",
  telemetry: TELEMETRY,
  span: "GetQualificationsAssociationTask",
}));

export type GetQualificationsDisassociationTaskError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the status and details of the most recent qualifications disassociation task for your partner account. Use this operation to poll the progress of a disassociation task initiated by `StartQualificationsDisassociationTask`.
 */
export const getQualificationsDisassociationTask: API.OperationMethod<
  GetQualificationsDisassociationTaskRequest & RegionInput,
  GetQualificationsDisassociationTaskResponse,
  GetQualificationsDisassociationTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(376, __c47, 0) as any as S.Schema<GetQualificationsDisassociationTaskRequest>,
  output: __S(377, __c47, 1) as any as S.Schema<GetQualificationsDisassociationTaskResponse>,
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
  operationName: "GetQualificationsDisassociationTask",
  telemetry: TELEMETRY,
  span: "GetQualificationsDisassociationTask",
}));

export type GetVerificationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the current status and details of a verification process for a partner account. This operation allows partners to check the progress and results of business or registrant verification processes.
 */
export const getVerification: API.OperationMethod<
  GetVerificationRequest & RegionInput,
  GetVerificationResponse,
  GetVerificationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c48, 0) as any as S.Schema<GetVerificationRequest>,
  output: __S(396, __c49, 4) as any as S.Schema<GetVerificationResponse>,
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
  operationName: "GetVerification",
  telemetry: TELEMETRY,
  span: "GetVerification",
}));

export type ListBusinessPlanAssociationsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the associations between your business plan items and opportunities or campaigns, newest first. To narrow the results, filter by plan, by associated resource, or by both. Without filters, the operation lists the associations of all your plans in the catalog. If the response includes `NextToken`, call the operation again with that token to get the next page.
 */
export const listBusinessPlanAssociations: API.PaginatedOperationMethod<
  ListBusinessPlanAssociationsRequest & RegionInput,
  ListBusinessPlanAssociationsResponse,
  ListBusinessPlanAssociationsError,
  Credentials | HttpClient.HttpClient,
  AssociationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(400, __c50, 0) as any as S.Schema<ListBusinessPlanAssociationsRequest>,
  output: __S(403, __c50, 3) as any as S.Schema<ListBusinessPlanAssociationsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListBusinessPlanAssociations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Associations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBusinessPlanAssociations",
})) as any;

export type ListBusinessPlanAttachmentImportTasksError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the attachment import tasks of a business plan, newest first. If the response includes `NextToken`, call the operation again with that token to get the next page.
 */
export const listBusinessPlanAttachmentImportTasks: API.PaginatedOperationMethod<
  ListBusinessPlanAttachmentImportTasksRequest & RegionInput,
  ListBusinessPlanAttachmentImportTasksResponse,
  ListBusinessPlanAttachmentImportTasksError,
  Credentials | HttpClient.HttpClient,
  BusinessPlanAttachmentImportTask
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(408, __c51, 0) as any as S.Schema<ListBusinessPlanAttachmentImportTasksRequest>,
  output: __S(410, __c51, 2) as any as S.Schema<ListBusinessPlanAttachmentImportTasksResponse>,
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
  operationName: "ListBusinessPlanAttachmentImportTasks",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Tasks",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBusinessPlanAttachmentImportTasks",
})) as any;

export type ListBusinessPlanAttachmentsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the attachments of a business plan in file name order. The list includes only attachments whose import task succeeded.
 *
 * A page can contain fewer results than `MaxResults`, or none, while more results remain. If the response includes `NextToken`, call the operation again with that token to get the next page. To download a file, call `GetBusinessPlanAttachment`.
 */
export const listBusinessPlanAttachments: API.PaginatedOperationMethod<
  ListBusinessPlanAttachmentsRequest & RegionInput,
  ListBusinessPlanAttachmentsResponse,
  ListBusinessPlanAttachmentsError,
  Credentials | HttpClient.HttpClient,
  AttachmentSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(416, __c52, 0) as any as S.Schema<ListBusinessPlanAttachmentsRequest>,
  output: __S(418, __c52, 2) as any as S.Schema<ListBusinessPlanAttachmentsResponse>,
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
  operationName: "ListBusinessPlanAttachments",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AttachmentSummaryList",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBusinessPlanAttachments",
})) as any;

export type ListBusinessPlanHistoryError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the change history of a business plan and its items, newest first. Each entry lists the attributes that one change modified, and whether you or AWS made the change. If the response includes `NextToken`, call the operation again with that token to get the next page.
 */
export const listBusinessPlanHistory: API.PaginatedOperationMethod<
  ListBusinessPlanHistoryRequest & RegionInput,
  ListBusinessPlanHistoryResponse,
  ListBusinessPlanHistoryError,
  Credentials | HttpClient.HttpClient,
  BusinessPlanHistoryEntry
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(424, __c53, 0) as any as S.Schema<ListBusinessPlanHistoryRequest>,
  output: __S(429, __c53, 5) as any as S.Schema<ListBusinessPlanHistoryResponse>,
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
  operationName: "ListBusinessPlanHistory",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Entries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBusinessPlanHistory",
})) as any;

export type ListBusinessPlanItemsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists business plan items, most recently updated first. To list the items of one plan, provide `PlanIdentifier`. If you don't, the operation lists the items of all your plans in the catalog. If the response includes `NextToken`, call the operation again with that token to get the next page.
 *
 * The filters match item fields such as `Type` and `Status`, not the fields in an item's `Detail`. Use `ParentItemId` to list an initiative's activities, `ContributionByItemId` to list the goals and key performance indicators (KPIs) that an item contributes to, and `ContributionToItemId` to list the items that contribute to a goal or KPI.
 */
export const listBusinessPlanItems: API.PaginatedOperationMethod<
  ListBusinessPlanItemsRequest & RegionInput,
  ListBusinessPlanItemsResponse,
  ListBusinessPlanItemsError,
  Credentials | HttpClient.HttpClient,
  BusinessPlanItemSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(432, __c54, 0) as any as S.Schema<ListBusinessPlanItemsRequest>,
  output: __S(435, __c54, 3) as any as S.Schema<ListBusinessPlanItemsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListBusinessPlanItems",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "BusinessPlanItemSummaryList",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBusinessPlanItems",
})) as any;

export type ListBusinessPlansError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists your business plans in a catalog, most recently updated first. You can filter the results by status, name, location, and end date. If the response includes `NextToken`, call the operation again with that token to get the next page.
 */
export const listBusinessPlans: API.PaginatedOperationMethod<
  ListBusinessPlansRequest & RegionInput,
  ListBusinessPlansResponse,
  ListBusinessPlansError,
  Credentials | HttpClient.HttpClient,
  BusinessPlanSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(440, __c55, 0) as any as S.Schema<ListBusinessPlansRequest>,
  output: __S(443, __c55, 3) as any as S.Schema<ListBusinessPlansResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListBusinessPlans",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "BusinessPlanSummaryList",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBusinessPlans",
})) as any;

export type ListBusinessPlanSubmissionTasksError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the submission tasks of a business plan, newest first. The list includes every time that the plan was submitted for review. If the response includes `NextToken`, call the operation again with that token to get the next page.
 */
export const listBusinessPlanSubmissionTasks: API.PaginatedOperationMethod<
  ListBusinessPlanSubmissionTasksRequest & RegionInput,
  ListBusinessPlanSubmissionTasksResponse,
  ListBusinessPlanSubmissionTasksError,
  Credentials | HttpClient.HttpClient,
  BusinessPlanSubmissionTask
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(448, __c56, 0) as any as S.Schema<ListBusinessPlanSubmissionTasksRequest>,
  output: __S(450, __c56, 2) as any as S.Schema<ListBusinessPlanSubmissionTasksResponse>,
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
  operationName: "ListBusinessPlanSubmissionTasks",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Tasks",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBusinessPlanSubmissionTasks",
})) as any;

export type ListConnectionInvitationsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists connection invitations for the partner account, with optional filtering by status, type, and other criteria.
 */
export const listConnectionInvitations: API.PaginatedOperationMethod<
  ListConnectionInvitationsRequest & RegionInput,
  ListConnectionInvitationsResponse,
  ListConnectionInvitationsError,
  Credentials | HttpClient.HttpClient,
  ConnectionInvitationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(456, __c57, 0) as any as S.Schema<ListConnectionInvitationsRequest>,
  output: __S(459, __c57, 3) as any as S.Schema<ListConnectionInvitationsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListConnectionInvitations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ConnectionInvitationSummaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListConnectionInvitations",
})) as any;

export type ListConnectionsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists active connections for the partner account, with optional filtering by connection type and participant.
 */
export const listConnections: API.PaginatedOperationMethod<
  ListConnectionsRequest & RegionInput,
  ListConnectionsResponse,
  ListConnectionsError,
  Credentials | HttpClient.HttpClient,
  ConnectionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(464, __c58, 0) as any as S.Schema<ListConnectionsRequest>,
  output: __S(469, __c58, 5) as any as S.Schema<ListConnectionsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListConnections",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ConnectionSummaries",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListConnections",
})) as any;

export type ListPartnersError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists partner accounts in the catalog, providing a summary view of all partners.
 */
export const listPartners: API.PaginatedOperationMethod<
  ListPartnersRequest & RegionInput,
  ListPartnersResponse,
  ListPartnersError,
  Credentials | HttpClient.HttpClient,
  PartnerSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(472, __c59, 0) as any as S.Schema<ListPartnersRequest>,
  output: __S(475, __c59, 3) as any as S.Schema<ListPartnersResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPartners",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "PartnerSummaryList",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPartners",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all tags associated with a specific AWS Partner Central Account resource.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c60, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(481, __c60, 1) as any as S.Schema<ListTagsForResourceResponse>,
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

export type PutAllianceLeadContactError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates or updates the alliance lead contact information for a partner account.
 */
export const putAllianceLeadContact: API.OperationMethod<
  PutAllianceLeadContactRequest & RegionInput,
  PutAllianceLeadContactResponse,
  PutAllianceLeadContactError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(488, __c61, 0) as any as S.Schema<PutAllianceLeadContactRequest>,
  output: __S(208, __c26, 0) as any as S.Schema<PutAllianceLeadContactResponse>,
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
  operationName: "PutAllianceLeadContact",
  telemetry: TELEMETRY,
  span: "PutAllianceLeadContact",
}));

export type PutBusinessPlanSettingsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates your business plan settings for a catalog. To allow AWS to make changes to your business plans in the catalog, set `AllowAwsEngagement` to `ENABLED`. To stop allowing changes, set it to `DISABLED`. The setting doesn't affect AWS access to view your plans.
 *
 * AWS can make changes only when your account also has the `AWSServiceRoleForPartnerCentralAccount` service-linked role. This operation doesn't create the role. For more information, see Managing service-linked roles for business plans in the *AWS Partner Central Getting Started Guide*.
 */
export const putBusinessPlanSettings: API.OperationMethod<
  PutBusinessPlanSettingsRequest & RegionInput,
  PutBusinessPlanSettingsResponse,
  PutBusinessPlanSettingsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(496, __c62, 0) as any as S.Schema<PutBusinessPlanSettingsRequest>,
  output: __S(272, __c34, 0) as any as S.Schema<PutBusinessPlanSettingsResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutBusinessPlanSettings",
  telemetry: TELEMETRY,
  span: "PutBusinessPlanSettings",
}));

export type PutProfileVisibilityError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Sets the visibility level for a partner profile, controlling who can view the profile information.
 */
export const putProfileVisibility: API.OperationMethod<
  PutProfileVisibilityRequest & RegionInput,
  PutProfileVisibilityResponse,
  PutProfileVisibilityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(504, __c63, 0) as any as S.Schema<PutProfileVisibilityRequest>,
  output: __S(344, __c43, 0) as any as S.Schema<PutProfileVisibilityResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutProfileVisibility",
  telemetry: TELEMETRY,
  span: "PutProfileVisibility",
}));

export type RejectConnectionInvitationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Rejects a connection invitation from another partner, declining the partnership request.
 */
export const rejectConnectionInvitation: API.OperationMethod<
  RejectConnectionInvitationRequest & RegionInput,
  RejectConnectionInvitationResponse,
  RejectConnectionInvitationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c64, 0) as any as S.Schema<RejectConnectionInvitationRequest>,
  output: __S(56, __c7, 0) as any as S.Schema<RejectConnectionInvitationResponse>,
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
  operationName: "RejectConnectionInvitation",
  telemetry: TELEMETRY,
  span: "RejectConnectionInvitation",
}));

export type SendEmailVerificationCodeError =
  | AccessDeniedException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Sends an email verification code to the specified email address for account verification purposes.
 */
export const sendEmailVerificationCode: API.OperationMethod<
  SendEmailVerificationCodeRequest & RegionInput,
  SendEmailVerificationCodeResponse,
  SendEmailVerificationCodeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(520, __c65, 0) as any as S.Schema<SendEmailVerificationCodeRequest>,
  output: __S(656, __c82, 0) as any as S.Schema<SendEmailVerificationCodeResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SendEmailVerificationCode",
  telemetry: TELEMETRY,
  span: "SendEmailVerificationCode",
}));

export type StartBusinessPlanAttachmentImportTaskError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a task that attaches a file to a business plan. In `FileUrl`, provide an HTTPS URL for the file. The plan must be in `DRAFT` or `ACTIVE` status.
 *
 * The attachment's file name is the last segment of the URL path. If the plan already has an attachment with that name, the new file replaces it. To check whether the file was attached, call `GetBusinessPlanAttachmentImportTask`. The *Attachments per business plan* quota limits how many attachments a plan can contain, including imports in progress. For more information, see Quotas for the AWS Partner Central Account API.
 */
export const startBusinessPlanAttachmentImportTask: API.OperationMethod<
  StartBusinessPlanAttachmentImportTaskRequest & RegionInput,
  StartBusinessPlanAttachmentImportTaskResponse,
  StartBusinessPlanAttachmentImportTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(528, __c66, 0) as any as S.Schema<StartBusinessPlanAttachmentImportTaskRequest>,
  output: __S(240, __c30, 0) as any as S.Schema<StartBusinessPlanAttachmentImportTaskResponse>,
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
  operationName: "StartBusinessPlanAttachmentImportTask",
  telemetry: TELEMETRY,
  span: "StartBusinessPlanAttachmentImportTask",
}));

export type StartBusinessPlanSubmissionTaskError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Submits a business plan in `DRAFT` status for AWS review. The plan status changes to `IN_REVIEW`, and the task status is `IN_PROGRESS`. To get the result of the review, call `GetBusinessPlanSubmissionTask`.
 *
 * The plan must contain the content that its item schema requires. A plan can have only one open submission task. For more information, see Working with business plans in the *AWS Partner Central Developer Guide*.
 */
export const startBusinessPlanSubmissionTask: API.OperationMethod<
  StartBusinessPlanSubmissionTaskRequest & RegionInput,
  StartBusinessPlanSubmissionTaskResponse,
  StartBusinessPlanSubmissionTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(536, __c67, 0) as any as S.Schema<StartBusinessPlanSubmissionTaskRequest>,
  output: __S(32, __c4, 0) as any as S.Schema<StartBusinessPlanSubmissionTaskResponse>,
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
  operationName: "StartBusinessPlanSubmissionTask",
  telemetry: TELEMETRY,
  span: "StartBusinessPlanSubmissionTask",
}));

export type StartProfileUpdateTaskError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Initiates a profile update task to modify partner profile information asynchronously.
 */
export const startProfileUpdateTask: API.OperationMethod<
  StartProfileUpdateTaskRequest & RegionInput,
  StartProfileUpdateTaskResponse,
  StartProfileUpdateTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c68, 0) as any as S.Schema<StartProfileUpdateTaskRequest>,
  output: __S(83, __c10, 3) as any as S.Schema<StartProfileUpdateTaskResponse>,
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
  operationName: "StartProfileUpdateTask",
  telemetry: TELEMETRY,
  span: "StartProfileUpdateTask",
}));

export type StartQualificationsAssociationTaskError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Initiates an asynchronous task to associate your partner qualifications with a primary account. You must be a subsidiary of the primary account with an active subsidiary connection. Use `GetQualificationsAssociationTask` to monitor task progress.
 */
export const startQualificationsAssociationTask: API.OperationMethod<
  StartQualificationsAssociationTaskRequest & RegionInput,
  StartQualificationsAssociationTaskResponse,
  StartQualificationsAssociationTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(560, __c70, 0) as any as S.Schema<StartQualificationsAssociationTaskRequest>,
  output: __S(561, __c70, 1) as any as S.Schema<StartQualificationsAssociationTaskResponse>,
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
  operationName: "StartQualificationsAssociationTask",
  telemetry: TELEMETRY,
  span: "StartQualificationsAssociationTask",
}));

export type StartQualificationsDisassociationTaskError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Initiates an asynchronous task to disassociate your partner qualifications from a primary account. You must currently be associated and cannot disassociate if you are the primary partner. Use `GetQualificationsDisassociationTask` to monitor task progress.
 */
export const startQualificationsDisassociationTask: API.OperationMethod<
  StartQualificationsDisassociationTaskRequest & RegionInput,
  StartQualificationsDisassociationTaskResponse,
  StartQualificationsDisassociationTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(568, __c71, 0) as any as S.Schema<StartQualificationsDisassociationTaskRequest>,
  output: __S(569, __c71, 1) as any as S.Schema<StartQualificationsDisassociationTaskResponse>,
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
  operationName: "StartQualificationsDisassociationTask",
  telemetry: TELEMETRY,
  span: "StartQualificationsDisassociationTask",
}));

export type StartVerificationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Initiates a new verification process for a partner account. This operation begins the verification workflow for either business registration or individual registrant identity verification as required by AWS Partner Central.
 */
export const startVerification: API.OperationMethod<
  StartVerificationRequest & RegionInput,
  StartVerificationResponse,
  StartVerificationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(577, __c72, 1) as any as S.Schema<StartVerificationRequest>,
  output: __S(396, __c49, 4) as any as S.Schema<StartVerificationResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartVerification",
  telemetry: TELEMETRY,
  span: "StartVerification",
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
 * Adds or updates tags for a specified AWS Partner Central Account resource.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(584, __c73, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(656, __c82, 0) as any as S.Schema<TagResourceResponse>,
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
 * Removes specified tags from an AWS Partner Central Account resource.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(592, __c74, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(656, __c82, 0) as any as S.Schema<UntagResourceResponse>,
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

export type UpdateBusinessPlanError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a business plan and returns the updated plan. Only the fields that you provide change. The plan must be in `DRAFT` or `ACTIVE` status. If you change `EndedAt`, the new end date must be in the same UTC calendar year as the current one.
 */
export const updateBusinessPlan: API.OperationMethod<
  UpdateBusinessPlanRequest & RegionInput,
  UpdateBusinessPlanResponse,
  UpdateBusinessPlanError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(600, __c75, 0) as any as S.Schema<UpdateBusinessPlanRequest>,
  output: __S(8, __c1, 0) as any as S.Schema<UpdateBusinessPlanResponse>,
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
  operationName: "UpdateBusinessPlan",
  telemetry: TELEMETRY,
  span: "UpdateBusinessPlan",
}));

export type UpdateBusinessPlanItemError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an item in a business plan and returns the updated item. Only the fields that you provide change. `ContributesToItemIds` and `Keywords` are exceptions: a list that you provide replaces the current list. The plan must be in `DRAFT` or `ACTIVE` status, and you can't change the item's `Type`.
 *
 * You must provide `Name` in every update, even one that changes only the `Status`. To stop working on an item without deleting it, set its `Status` to `DROPPED`.
 */
export const updateBusinessPlanItem: API.OperationMethod<
  UpdateBusinessPlanItemRequest & RegionInput,
  UpdateBusinessPlanItemResponse,
  UpdateBusinessPlanItemError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c76, 0) as any as S.Schema<UpdateBusinessPlanItemRequest>,
  output: __S(120, __c15, 0) as any as S.Schema<UpdateBusinessPlanItemResponse>,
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
  operationName: "UpdateBusinessPlanItem",
  telemetry: TELEMETRY,
  span: "UpdateBusinessPlanItem",
}));

export type UpdateConnectionPreferencesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the connection preferences for a partner account, modifying access settings and exclusions.
 */
export const updateConnectionPreferences: API.OperationMethod<
  UpdateConnectionPreferencesRequest & RegionInput,
  UpdateConnectionPreferencesResponse,
  UpdateConnectionPreferencesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(616, __c77, 0) as any as S.Schema<UpdateConnectionPreferencesRequest>,
  output: __S(312, __c39, 0) as any as S.Schema<UpdateConnectionPreferencesResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateConnectionPreferences",
  telemetry: TELEMETRY,
  span: "UpdateConnectionPreferences",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Identifier: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CancelBusinessPlanRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Arn: S.String,
          Catalog: S.String,
          Name: S.String,
          EndedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          Location: S.String,
          AnalysisDocument: SensitiveString,
          Status: S.String,
          CreatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          UpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "CancelBusinessPlanResponse" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          PlanIdentifier: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          TaskId: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CancelBusinessPlanSubmissionTaskRequest" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Reason: S.String, Name: S.optional(S.String), Message: S.String }),
      ).annotate({ identifier: "BusinessPlanErrorDetail" });
    case 1:
      return S.Array(__S(24, __c3, 0));
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Arn: S.String,
          Catalog: S.String,
          TaskId: S.String,
          Status: S.String,
          StartedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          EndedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ErrorDetailList: S.optional(__S(25, __c3, 1)),
        }),
      ).annotate({ identifier: "CancelBusinessPlanSubmissionTaskResponse" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Identifier: S.String,
          ConnectionType: S.String,
          Reason: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CancelConnectionRequest" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Identifier: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CancelConnectionInvitationRequest" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Id: S.String,
          Arn: S.String,
          ConnectionId: S.optional(S.String),
          ConnectionType: S.String,
          CreatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          UpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ExpiresAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          OtherParticipantIdentifier: S.String,
          ParticipantType: S.String,
          Status: S.String,
          InvitationMessage: S.String,
          InviterEmail: S.String,
          InviterName: SensitiveString,
        }),
      ).annotate({ identifier: "CancelConnectionInvitationResponse" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Identifier: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          TaskId: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CancelProfileUpdateTaskRequest" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          DisplayName: S.String,
          Description: S.String,
          WebsiteUrl: S.String,
          LogoUrl: S.String,
          Locale: S.String,
        }),
      ).annotate({ identifier: "LocalizedContent" });
    case 2:
      return S.Array(__S(73, __c9, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ CountryCode: S.String, SubdivisionCode: S.String }),
      ).annotate({ identifier: "Headquarters" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DisplayName: S.String,
          Description: S.String,
          WebsiteUrl: S.String,
          LogoUrl: S.String,
          PrimarySolutionType: S.String,
          IndustrySegments: __S(72, __c9, 0),
          TranslationSourceLocale: S.String,
          LocalizedContents: S.optional(__S(74, __c9, 2)),
          Headquarters: S.optional(__S(75, __c9, 3)),
        }),
      ).annotate({ identifier: "TaskDetails" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Locale: S.String, Message: S.String, Reason: S.String }),
      ).annotate({ identifier: "ErrorDetail" });
    case 2:
      return S.Array(__S(81, __c10, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Arn: S.String,
          Id: S.String,
          TaskId: S.String,
          TaskDetails: __S(80, __c10, 0),
          StartedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          Status: S.String,
          EndedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ErrorDetailList: S.optional(__S(82, __c10, 2)),
        }),
      ).annotate({ identifier: "CancelProfileUpdateTaskResponse" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          Name: S.String,
          EndedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Location: S.String,
          AnalysisDocument: S.optional(SensitiveString),
          Tags: S.optional(__S(97, __c12, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateBusinessPlanRequest" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Key: S.String, Value: S.String })).annotate({
        identifier: "Tag",
      });
    case 1:
      return S.Array(__S(96, __c12, 0));
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          PlanIdentifier: S.String,
          Type: S.String,
          Name: S.String,
          Status: S.optional(S.String),
          Owner: S.optional(SensitiveString),
          Location: S.optional(S.String),
          Stage: S.optional(S.String),
          DueAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ParentItemId: S.optional(S.String),
          ContributesToItemIds: S.optional(__S(112, __c14, 0)),
          Keywords: S.optional(__S(112, __c14, 0)),
          Detail: S.Any,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateBusinessPlanItemRequest" });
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
        S.Struct({
          PlanId: S.String,
          PlanArn: S.String,
          PlanItemId: S.String,
          Catalog: S.String,
          Type: S.String,
          Name: S.optional(S.String),
          Owner: S.optional(SensitiveString),
          Status: S.String,
          CompletionStatus: S.optional(S.String),
          Stage: S.optional(S.String),
          DueAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Location: S.optional(S.String),
          ParentItemId: S.optional(S.String),
          ContributesToItemIds: S.optional(__S(112, __c14, 0)),
          Keywords: S.optional(__S(112, __c14, 0)),
          Detail: S.Any,
          CreatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          UpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "CreateBusinessPlanItemResponse" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          ConnectionType: S.String,
          Email: S.String,
          Message: S.String,
          Name: SensitiveString,
          ReceiverIdentifier: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateConnectionInvitationRequest" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          LegalName: SensitiveString,
          PrimarySolutionType: S.String,
          AllianceLeadContact: __S(144, __c18, 0),
          EmailVerificationCode: SensitiveString,
          Tags: S.optional(__S(97, __c12, 1)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreatePartnerRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Arn: S.String,
          Id: S.String,
          LegalName: SensitiveString,
          CreatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          Profile: __S(152, __c19, 0),
          AwsTrainingCertificationEmailDomains: S.optional(__S(154, __c19, 2)),
          AllianceLeadContact: __S(144, __c18, 0),
        }),
      ).annotate({ identifier: "CreatePartnerResponse" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          FirstName: SensitiveString,
          LastName: SensitiveString,
          Email: S.String,
          BusinessTitle: SensitiveString,
        }),
      ).annotate({ identifier: "AllianceLeadContact" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DisplayName: S.String,
          Description: S.String,
          WebsiteUrl: S.String,
          LogoUrl: S.String,
          PrimarySolutionType: S.String,
          IndustrySegments: __S(72, __c9, 0),
          TranslationSourceLocale: S.String,
          LocalizedContents: S.optional(__S(74, __c9, 2)),
          Headquarters: S.optional(__S(75, __c9, 3)),
          ProfileId: S.optional(S.String),
        }),
      ).annotate({ identifier: "PartnerProfile" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String,
          RegisteredAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "PartnerDomain" });
    case 2:
      return S.Array(__S(153, __c19, 1));
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          PlanIdentifier: S.String,
          FileName: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteBusinessPlanAttachmentRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Arn: S.String,
          Catalog: S.String,
          Attachment: __S(168, __c21, 0),
        }),
      ).annotate({ identifier: "DeleteBusinessPlanAttachmentResponse" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PlanId: S.optional(S.String),
          PlanArn: S.optional(S.String),
          Catalog: S.optional(S.String),
          FileName: S.String,
          Source: S.String,
          PlanItemId: S.optional(S.String),
          SizeBytes: S.optional(S.Number),
          ContentType: S.optional(S.String),
          CreatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "AttachmentSummary" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, PlanIdentifier: S.String, PlanItemId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteBusinessPlanItemRequest" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Identifier: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          DomainName: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DisassociateAwsTrainingCertificationEmailDomainRequest" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          PlanIdentifier: S.String,
          PlanItemId: S.String,
          AssociationResourceIdentifier: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DisassociateBusinessPlanRequest" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, Identifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAllianceLeadContactRequest" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Arn: S.String,
          Id: S.String,
          AllianceLeadContact: __S(144, __c18, 0),
        }),
      ).annotate({ identifier: "GetAllianceLeadContactResponse" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, Identifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetBusinessPlanRequest" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, PlanIdentifier: S.String, FileName: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetBusinessPlanAttachmentRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          FileName: S.String,
          Source: S.String,
          PlanItemId: S.optional(S.String),
          SizeBytes: S.optional(S.Number),
          ContentType: S.optional(S.String),
          CreatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "AttachmentDetail" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Arn: S.String,
          Catalog: S.String,
          Attachment: __S(225, __c28, 1),
          DownloadUrl: SensitiveString,
        }),
      ).annotate({ identifier: "GetBusinessPlanAttachmentResponse" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, PlanIdentifier: S.String, TaskId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetBusinessPlanAttachmentImportTaskRequest" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Arn: S.String,
          Catalog: S.String,
          TaskId: S.String,
          Status: S.String,
          FileName: S.String,
          PlanItemId: S.optional(S.String),
          StartedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          EndedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ErrorDetailList: S.optional(__S(25, __c3, 1)),
        }),
      ).annotate({ identifier: "GetBusinessPlanAttachmentImportTaskResponse" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, PlanIdentifier: S.String, PlanItemId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetBusinessPlanItemRequest" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, PlanIdentifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetBusinessPlanItemSchemaRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ PlanId: S.String, PlanArn: S.String, Catalog: S.String, Schema: S.Any }),
      ).annotate({ identifier: "GetBusinessPlanItemSchemaResponse" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetBusinessPlanSettingsRequest" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AllowAwsEngagement: S.String,
          UpdatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "GetBusinessPlanSettingsResponse" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, PlanIdentifier: S.String, TaskId: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetBusinessPlanSubmissionTaskRequest" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, Identifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetConnectionRequest" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, Identifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetConnectionInvitationRequest" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetConnectionPreferencesRequest" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Arn: S.String,
          AccessType: S.String,
          ExcludedParticipantIds: S.optional(__S(112, __c14, 0)),
          UpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          Revision: S.Number,
        }),
      ).annotate({ identifier: "GetConnectionPreferencesResponse" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, Identifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetPartnerRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Arn: S.String,
          Id: S.String,
          LegalName: SensitiveString,
          CreatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          Profile: __S(152, __c19, 0),
          AwsTrainingCertificationEmailDomains: S.optional(__S(154, __c19, 2)),
        }),
      ).annotate({ identifier: "GetPartnerResponse" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, Identifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetProfileUpdateTaskRequest" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, Identifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetProfileVisibilityRequest" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Arn: S.String,
          Id: S.String,
          Visibility: S.String,
          ProfileId: S.String,
        }),
      ).annotate({ identifier: "GetProfileVisibilityResponse" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, Identifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetQualificationsAssociationDetailsRequest" });
    case 1:
      return S.Array(__S(360, __c45, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Arn: S.String,
          Id: S.String,
          Status: S.String,
          PrimaryPartner: S.optional(__S(360, __c45, 0)),
          AssociatedPartners: S.optional(__S(353, __c44, 1)),
          UpdatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "GetQualificationsAssociationDetailsResponse" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ProfileId: S.optional(S.String), AccountId: S.optional(S.String) }),
      ).annotate({ identifier: "QualificationsAssociationPartner" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, Identifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetQualificationsAssociationTaskRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Arn: S.String,
          Id: S.String,
          TaskId: S.String,
          Status: S.String,
          PrimaryPartner: __S(360, __c45, 0),
          StartedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          EndedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "GetQualificationsAssociationTaskResponse" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, Identifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetQualificationsDisassociationTaskRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Arn: S.String,
          Id: S.String,
          TaskId: S.String,
          Status: S.String,
          AssociatedPartner: __S(360, __c45, 0),
          StartedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          EndedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "GetQualificationsDisassociationTaskResponse" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ VerificationType: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetVerificationRequest" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LegalName: SensitiveString,
          RegistrationId: SensitiveString,
          CountryCode: S.String,
          JurisdictionOfIncorporation: S.optional(S.String),
        }),
      ).annotate({ identifier: "BusinessVerificationDetails" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          BusinessVerificationDetails: __S(392, __c49, 0),
          CompletionUrl: S.optional(S.String),
          CompletionUrlExpiresAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "BusinessVerificationResponse" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          CompletionUrl: S.String,
          CompletionUrlExpiresAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "RegistrantVerificationResponse" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ BusinessVerificationResponse: __S(393, __c49, 1) }),
        /*@__PURE__*/ S.Struct({ RegistrantVerificationResponse: __S(394, __c49, 2) }),
      ]);
    case 4:
      return S.suspend(() =>
        S.Struct({
          VerificationType: S.String,
          VerificationStatus: S.String,
          VerificationStatusReason: S.optional(S.String),
          VerificationResponseDetails: __S(395, __c49, 3),
          StartedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          CompletedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "GetVerificationResponse" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          PlanIdentifier: S.optional(S.String),
          AssociationResourceIdentifier: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListBusinessPlanAssociationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          PlanId: S.String,
          PlanItemId: S.String,
          AssociationResourceArn: S.String,
          AssociatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "AssociationSummary" });
    case 2:
      return S.Array(__S(401, __c50, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Associations: __S(402, __c50, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListBusinessPlanAssociationsResponse" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          PlanIdentifier: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListBusinessPlanAttachmentImportTasksRequest" });
    case 1:
      return S.Array(__S(240, __c30, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ Tasks: __S(409, __c51, 1), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListBusinessPlanAttachmentImportTasksResponse" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          PlanIdentifier: S.String,
          PlanItemId: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListBusinessPlanAttachmentsRequest" });
    case 1:
      return S.Array(__S(168, __c21, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ AttachmentSummaryList: __S(417, __c52, 1), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListBusinessPlanAttachmentsResponse" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          PlanIdentifier: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          Scope: S.optional(S.String),
          PlanItemId: S.optional(S.String),
          Type: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListBusinessPlanHistoryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AttributeName: S.String,
          OldValue: S.optional(S.Any),
          NewValue: S.optional(S.Any),
        }),
      ).annotate({ identifier: "BusinessPlanHistoryAttributeChange" });
    case 2:
      return S.Array(__S(425, __c53, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Scope: S.String,
          Action: S.String,
          PlanId: S.String,
          PlanArn: S.String,
          PlanItemId: S.optional(S.String),
          Catalog: S.String,
          Type: S.optional(S.String),
          ChangedBy: S.String,
          ChangedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          Changes: __S(426, __c53, 2),
        }),
      ).annotate({ identifier: "BusinessPlanHistoryEntry" });
    case 4:
      return S.Array(__S(427, __c53, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ Entries: __S(428, __c53, 4), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListBusinessPlanHistoryResponse" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          PlanIdentifier: S.optional(S.String),
          Type: S.optional(S.String),
          Status: S.optional(S.String),
          Location: S.optional(S.String),
          ParentItemId: S.optional(S.String),
          ContributionByItemId: S.optional(S.String),
          ContributionToItemId: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListBusinessPlanItemsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PlanItemId: S.String,
          PlanId: S.String,
          PlanArn: S.String,
          Catalog: S.String,
          Type: S.String,
          Name: S.optional(S.String),
          DisplayName: S.optional(S.String),
          Owner: S.optional(SensitiveString),
          Status: S.String,
          Stage: S.optional(S.String),
          Location: S.optional(S.String),
          ParentItemId: S.optional(S.String),
          UpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "BusinessPlanItemSummary" });
    case 2:
      return S.Array(__S(433, __c54, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          BusinessPlanItemSummaryList: __S(434, __c54, 2),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListBusinessPlanItemsResponse" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
          Status: S.optional(S.String),
          Name: S.optional(S.String),
          Location: S.optional(S.String),
          EndedAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          EndedBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListBusinessPlansRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Id: S.String,
          Arn: S.String,
          Catalog: S.String,
          Name: S.String,
          Status: S.String,
          Location: S.String,
          EndedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          CreatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          UpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "BusinessPlanSummary" });
    case 2:
      return S.Array(__S(441, __c55, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ BusinessPlanSummaryList: __S(442, __c55, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListBusinessPlansResponse" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          PlanIdentifier: S.String,
          MaxResults: S.optional(S.Number),
          NextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListBusinessPlanSubmissionTasksRequest" });
    case 1:
      return S.Array(__S(32, __c4, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ Tasks: __S(449, __c56, 1), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListBusinessPlanSubmissionTasksResponse" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          NextToken: S.optional(S.String),
          ConnectionType: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          OtherParticipantIdentifiers: S.optional(__S(112, __c14, 0)),
          ParticipantType: S.optional(S.String),
          Status: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListConnectionInvitationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Id: S.String,
          Arn: S.String,
          ConnectionId: S.optional(S.String),
          ConnectionType: S.String,
          CreatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          UpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ExpiresAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          OtherParticipantIdentifier: S.String,
          ParticipantType: S.String,
          Status: S.String,
        }),
      ).annotate({ identifier: "ConnectionInvitationSummary" });
    case 2:
      return S.Array(__S(457, __c57, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ConnectionInvitationSummaries: __S(458, __c57, 2),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListConnectionInvitationsResponse" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          NextToken: S.optional(S.String),
          ConnectionType: S.optional(S.String),
          MaxResults: S.optional(S.Number),
          OtherParticipantIdentifiers: S.optional(__S(112, __c14, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListConnectionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Status: S.String, OtherParticipant: __S(642, __c80, 2) }),
      ).annotate({ identifier: "ConnectionTypeSummary" });
    case 2:
      return S.Record(S.String, /*@__PURE__*/ __S(465, __c58, 1).pipe(S.optional));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Id: S.String,
          Arn: S.String,
          OtherParticipantAccountId: S.String,
          UpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ConnectionTypes: __S(466, __c58, 2),
        }),
      ).annotate({ identifier: "ConnectionSummary" });
    case 4:
      return S.Array(__S(467, __c58, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ ConnectionSummaries: __S(468, __c58, 4), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListConnectionsResponse" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, NextToken: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListPartnersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Arn: S.String,
          Id: S.String,
          LegalName: SensitiveString,
          CreatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "PartnerSummary" });
    case 2:
      return S.Array(__S(473, __c59, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ PartnerSummaryList: __S(474, __c59, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPartnersResponse" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String, Tags: S.optional(__S(97, __c12, 1)) }),
      ).annotate({ identifier: "ListTagsForResourceResponse" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Identifier: S.String,
          AllianceLeadContact: __S(144, __c18, 0),
          EmailVerificationCode: S.optional(SensitiveString),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PutAllianceLeadContactRequest" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          AllowAwsEngagement: S.optional(S.String),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PutBusinessPlanSettingsRequest" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, Identifier: S.String, Visibility: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutProfileVisibilityRequest" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Identifier: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          Reason: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RejectConnectionInvitationRequest" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Catalog: S.String, Email: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "SendEmailVerificationCodeRequest" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          PlanIdentifier: S.String,
          FileUrl: SensitiveString,
          PlanItemId: S.optional(S.String),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartBusinessPlanAttachmentImportTaskRequest" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          PlanIdentifier: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartBusinessPlanSubmissionTaskRequest" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Identifier: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          TaskDetails: __S(80, __c10, 0),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartProfileUpdateTaskRequest" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String, Message: S.String, Code: S.String }),
      ).annotate({ identifier: "FieldValidationError" });
    case 1:
      return S.suspend(() => S.Struct({ Message: S.String, Code: S.String })).annotate({
        identifier: "BusinessValidationError",
      });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ FieldValidationError: __S(552, __c69, 0) }),
        /*@__PURE__*/ S.Struct({ BusinessValidationError: __S(553, __c69, 1) }),
      ]);
    case 3:
      return S.Array(__S(554, __c69, 2));
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Identifier: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          PrimaryPartner: __S(360, __c45, 0),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartQualificationsAssociationTaskRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Arn: S.String,
          Id: S.String,
          TaskId: S.String,
          Status: S.String,
          PrimaryPartner: __S(360, __c45, 0),
          StartedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "StartQualificationsAssociationTaskResponse" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Identifier: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          AssociatedPartner: __S(360, __c45, 0),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartQualificationsDisassociationTaskRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Arn: S.String,
          Id: S.String,
          TaskId: S.String,
          Status: S.String,
          AssociatedPartner: __S(360, __c45, 0),
          StartedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "StartQualificationsDisassociationTaskResponse" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ BusinessVerificationDetails: __S(392, __c49, 0) }),
        /*@__PURE__*/ S.Struct({ RegistrantVerificationDetails: __S(656, __c82, 0) }),
      ]);
    case 1:
      return S.suspend(() =>
        S.Struct({
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          VerificationDetails: S.optional(__S(576, __c72, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartVerificationRequest" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String, Tags: __S(97, __c12, 1) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String, TagKeys: __S(112, __c14, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Identifier: S.String,
          Name: S.optional(S.String),
          EndedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          Location: S.optional(S.String),
          AnalysisDocument: S.optional(SensitiveString),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateBusinessPlanRequest" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          PlanIdentifier: S.String,
          Type: S.optional(S.String),
          Name: S.String,
          Status: S.optional(S.String),
          Owner: S.optional(SensitiveString),
          Location: S.optional(S.String),
          Stage: S.optional(S.String),
          DueAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          ParentItemId: S.optional(S.String),
          ContributesToItemIds: S.optional(__S(112, __c14, 0)),
          Keywords: S.optional(__S(112, __c14, 0)),
          Detail: S.optional(S.Any),
          PlanItemId: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateBusinessPlanItemRequest" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Revision: S.Number,
          AccessType: S.String,
          ExcludedParticipantIdentifiers: S.optional(__S(112, __c14, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateConnectionPreferencesRequest" });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Identifier: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AcceptConnectionInvitationRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Connection: __S(634, __c79, 2) })).annotate({
        identifier: "AcceptConnectionInvitationResponse",
      });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CreatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          InviterEmail: S.String,
          InviterName: SensitiveString,
          Status: S.String,
          CanceledAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          CanceledBy: S.optional(S.String),
          OtherParticipant: __S(642, __c80, 2),
        }),
      ).annotate({ identifier: "ConnectionTypeDetail" });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ __S(632, __c79, 0).pipe(S.optional));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Id: S.String,
          Arn: S.String,
          OtherParticipantAccountId: S.String,
          UpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ConnectionTypes: __S(633, __c79, 1),
        }),
      ).annotate({ identifier: "Connection" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Id: S.String, Name: S.String })).annotate({
        identifier: "PartnerProfileSummary",
      });
    case 1:
      return S.suspend(() => S.Struct({ Name: S.String })).annotate({
        identifier: "AccountSummary",
      });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ PartnerProfile: __S(640, __c80, 0) }),
        /*@__PURE__*/ S.Struct({ SellerProfile: __S(640, __c80, 0) }),
        /*@__PURE__*/ S.Struct({ Account: __S(641, __c80, 1) }),
      ]);
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          Identifier: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          Email: S.String,
          EmailVerificationCode: SensitiveString,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AssociateAwsTrainingCertificationEmailDomainRequest" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({
        identifier: "AssociateAwsTrainingCertificationEmailDomainResponse",
      });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Catalog: S.String,
          PlanIdentifier: S.String,
          PlanItemId: S.String,
          AssociationResourceIdentifier: S.String,
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AssociateBusinessPlanRequest" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
