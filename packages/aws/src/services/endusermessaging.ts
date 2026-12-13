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
  sdkId: "EndUserMessaging",
  serviceShapeName: "EndUserMessaging",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "end-user-messaging" });
const ver = /*@__PURE__*/ T.ServiceVersion("2026-09-21");
const proto = /*@__PURE__*/ T.AwsProtocolsRestJson1();
const rules = /*@__PURE__*/ T.EndpointResolver((p, _) => {
  const { Region, UseDualStack = false, UseFIPS = false, Endpoint } = p;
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
        if (UseFIPS === true && UseDualStack === true) {
          if (
            true === _.getAttr(PartitionResult, "supportsFIPS") &&
            true === _.getAttr(PartitionResult, "supportsDualStack")
          ) {
            return e(
              `https://end-user-messaging-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(
              `https://end-user-messaging-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://end-user-messaging.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://end-user-messaging.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://end-user-messaging.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "EndUserMessaging",
  service: "EndUserMessaging",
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
      resourceId: /*@__PURE__*/ S.optional(S.String),
      resourceType: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withBadRequestError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.HttpError(429),
      /*@__PURE__*/ T.Retryable({ throttling: true }),
    ),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()("ValidationException", {
    message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
    fieldList: /*@__PURE__*/ S.optional(
      /*@__PURE__*/ S.suspend(() => __S(321, __c40, 1)).annotate({
        identifier: "ValidationExceptionFieldList",
      }),
    ),
  }) {}
export type AgreementName = string;
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  key: string;
  value: string;
}
export type TagList = Tag[];
export interface CreateAgreementAcceptanceInput {
  agreementName: string;
  tags?: Tag[] | undefined;
}
export type AcceptanceIdOrArn = string;
export type AmazonResourceName = string;
export type AwsAccountId = string;
export type AwsRegion = string;
export type AcceptanceStatus = "ACCEPTED" | "WITHDRAWN" | "REVOKED" | (string & {});
export type AgreementVersion = string;
export type AgreementUrl = string | redacted.Redacted<string>;
export type AgreementStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED" | (string & {});
export interface Agreement {
  agreementName: string;
  agreementVersion: string;
  agreementUrl?: string | redacted.Redacted<string> | undefined;
  agreementStatus: AgreementStatus;
  archivedAt?: Date | undefined;
  effectiveAt?: Date | undefined;
  expiresAt?: Date | undefined;
}
export interface AgreementAcceptance {
  acceptanceId: string;
  acceptanceArn: string;
  accountId: string;
  homeRegion?: string | undefined;
  acceptanceStatus: AcceptanceStatus;
  agreementName: string;
  acceptedAgreementVersion: string;
  agreement?: Agreement | undefined;
  createdAt: Date;
  updatedAt?: Date | undefined;
  tags?: Tag[] | undefined;
}
export interface CreateAgreementAcceptanceOutput {
  agreementAcceptance: AgreementAcceptance;
}
export type BrandProfileName = string;
export type ClientToken = string | redacted.Redacted<string>;
export interface CreateBrandProfileInput {
  brandProfileName: string;
  clientToken?: string | redacted.Redacted<string> | undefined;
  deletionProtectionEnabled?: boolean | undefined;
  tags?: Tag[] | undefined;
}
export type BrandProfileIdOrArn = string;
export type Status = "ACTIVE" | "BLOCKED" | "PAUSED" | "CANCELLED" | "FAILED" | (string & {});
export interface CreateBrandProfileOutput {
  brandProfileId: string;
  brandProfileArn: string;
  brandProfileName: string;
  status: Status;
  deletionProtectionEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
  attributesCreated: number;
}
export type BrandProfileAttributeName = string | redacted.Redacted<string>;
export type BrandProfileAttributeType = "TEXT" | "IMAGE" | "DOCUMENT" | (string & {});
export type BrandProfileAttributeValue = string | redacted.Redacted<string>;
export type AttachmentBody = Uint8Array | redacted.Redacted<Uint8Array>;
export type BrandProfileAttributeDescription = string | redacted.Redacted<string>;
export type BrandProfileAttributeCategory = string;
export interface BrandProfileAttributeInput {
  attributeName: string | redacted.Redacted<string>;
  attributeType: BrandProfileAttributeType;
  attributeValue?: string | redacted.Redacted<string> | undefined;
  attachmentBody?: Uint8Array | redacted.Redacted<Uint8Array> | undefined;
  description?: string | redacted.Redacted<string> | undefined;
  category?: string | undefined;
}
export type BrandProfileAttributeInputList = BrandProfileAttributeInput[];
export interface CreateBrandProfileAttributesInput {
  brandProfileId: string;
  attributes: BrandProfileAttributeInput[];
  clientToken?: string | redacted.Redacted<string> | undefined;
}
export type MediaDownloadUrl = string | redacted.Redacted<string>;
export interface BrandProfileAttributeOutput {
  attributeName: string | redacted.Redacted<string>;
  attributeType: BrandProfileAttributeType;
  mediaDownloadUrl?: string | redacted.Redacted<string> | undefined;
}
export type BrandProfileAttributeOutputList = BrandProfileAttributeOutput[];
export interface CreateBrandProfileAttributesOutput {
  attributes: BrandProfileAttributeOutput[];
}
export type RegistrationIdOrArn = string;
export interface CreateBrandProfileFromRegistrationInput {
  registrationId: string;
  brandProfileName: string;
  smartMatch?: boolean | undefined;
  tags?: Tag[] | undefined;
  clientToken?: string | redacted.Redacted<string> | undefined;
}
export type JobId = string;
export type JobResourceIdentifier = string;
export interface JobResult {
  jobId: string;
  resourceIdentifier: string;
}
export type JobResults = JobResult[];
export interface CreateBrandProfileFromRegistrationOutput {
  results: JobResult[];
}
export type NotifyCodeConfigurationName = string;
export type CodeType = "NUMERIC" | "ALPHA" | "ALPHANUMERIC" | (string & {});
export type CodeLength = number;
export type ValidityPeriodMinutes = number;
export type MaxVerificationAttempts = number;
export interface CodeConfigurationParameters {
  codeType?: CodeType | undefined;
  codeLength?: number | undefined;
  validityPeriodMinutes?: number | undefined;
  maxAttempts?: number | undefined;
}
export type InlineTemplateBody = string | redacted.Redacted<string>;
export type DestinationCountryParameterKey = string;
export type DestinationCountryParameterValue = string | redacted.Redacted<string>;
export type DestinationCountryParameters = {
  [key: string]: string | redacted.Redacted<string> | undefined;
};
export interface TextParameters {
  inlineTemplateBody?: string | redacted.Redacted<string> | undefined;
  destinationCountryParameters?:
    | { [key: string]: string | redacted.Redacted<string> | undefined }
    | undefined;
}
export type LanguageCode = string;
export type VoiceId = string;
export type VoiceMessageBodyTextType = "TEXT" | "SSML" | (string & {});
export interface VoiceParameters {
  inlineTemplateBody?: string | redacted.Redacted<string> | undefined;
  languageCode?: string | undefined;
  voiceId?: string | undefined;
  voiceMessageBodyTextType?: VoiceMessageBodyTextType | undefined;
}
export type NotifyTemplateId = string;
export interface NotifyParameters {
  notifyTemplateId?: string | undefined;
  voiceId?: string | undefined;
}
export type WhatsAppTemplateName = string;
export interface WhatsAppParameters {
  whatsAppTemplateName?: string | undefined;
  languageCode?: string | undefined;
}
export interface ChannelParameters {
  text?: TextParameters | undefined;
  voice?: VoiceParameters | undefined;
  notify?: NotifyParameters | undefined;
  whatsApp?: WhatsAppParameters | undefined;
}
export interface CreateNotifyCodeConfigurationInput {
  notifyCodeConfigurationName: string;
  codeConfigurationParameters?: CodeConfigurationParameters | undefined;
  channelParameters?: ChannelParameters | undefined;
  deletionProtectionEnabled?: boolean | undefined;
  clientToken?: string | redacted.Redacted<string> | undefined;
  tags?: Tag[] | undefined;
}
export type NotifyCodeConfigurationId = string;
export interface NotifyCodeConfiguration {
  notifyCodeConfigurationId: string;
  notifyCodeConfigurationArn: string;
  notifyCodeConfigurationName: string;
  codeConfigurationParameters?: CodeConfigurationParameters | undefined;
  channelParameters?: ChannelParameters | undefined;
  deletionProtectionEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}
export interface CreateNotifyCodeConfigurationOutput {
  notifyCodeConfiguration: NotifyCodeConfiguration;
}
export type RegistrationType = string;
export type RegistrationTypeList = string[];
export interface CreateRegistrationsFromBrandProfileInput {
  brandProfileId: string;
  registrationTypes: string[];
  smartMatch?: boolean | undefined;
  clientToken?: string | redacted.Redacted<string> | undefined;
}
export interface CreateRegistrationsFromBrandProfileOutput {
  results: JobResult[];
}
export interface DeleteAgreementAcceptanceInput {
  acceptanceId: string;
}
export interface DeleteAgreementAcceptanceOutput {}
export interface DeleteBrandProfileInput {
  brandProfileId: string;
}
export interface DeleteBrandProfileOutput {
  brandProfileId: string;
  brandProfileArn: string;
}
export interface DeleteBrandProfileAttributeInput {
  brandProfileId: string;
  attributeName: string | redacted.Redacted<string>;
}
export interface DeleteBrandProfileAttributeOutput {
  brandProfileId: string;
  attributeName: string | redacted.Redacted<string>;
}
export type NotifyCodeConfigurationIdOrArn = string;
export interface DeleteNotifyCodeConfigurationInput {
  notifyCodeConfigurationId: string;
}
export interface DeleteNotifyCodeConfigurationOutput {}
export interface GetAgreementInput {
  agreementName: string;
  agreementVersion?: string | undefined;
}
export interface GetAgreementOutput {
  agreement: Agreement;
}
export interface GetAgreementAcceptanceInput {
  acceptanceId: string;
  includeAgreement?: boolean | undefined;
}
export interface GetAgreementAcceptanceOutput {
  agreementAcceptance: AgreementAcceptance;
}
export interface GetBrandProfileInput {
  brandProfileId: string;
}
export interface GetBrandProfileOutput {
  brandProfileId: string;
  brandProfileArn: string;
  brandProfileName: string;
  status: Status;
  deletionProtectionEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}
export interface GetBrandProfileAttributeInput {
  brandProfileId: string;
  attributeName: string | redacted.Redacted<string>;
}
export interface GetBrandProfileAttributeOutput {
  attributeName: string | redacted.Redacted<string>;
  attributeType: BrandProfileAttributeType;
  attributeValue?: string | redacted.Redacted<string> | undefined;
  description?: string | redacted.Redacted<string> | undefined;
  category?: string | undefined;
  mediaContentType?: string | undefined;
  mediaSizeBytes?: number | undefined;
  mediaDownloadUrl?: string | redacted.Redacted<string> | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export interface GetJobInput {
  jobId: string;
}
export type JobStatus = "SUCCESS" | "PROCESSING" | "FAILED" | (string & {});
export type JobOperationType = string;
export type JobErrorCode = string;
export type JobErrorMessage = string;
export type JobResourceType = "REGISTRATION" | "BRAND_PROFILE" | (string & {});
export type JobResourceId = string;
export interface JobResource {
  resourceType: JobResourceType;
  resourceId: string;
  resourceArn: string;
}
export type JobResourceList = JobResource[];
export interface Job {
  jobId: string;
  status: JobStatus;
  operationType: string;
  createdAt: Date;
  updatedAt: Date;
  brandProfileId?: string | undefined;
  errorCode?: string | undefined;
  errorMessage?: string | undefined;
  resources?: JobResource[] | undefined;
}
export interface GetNotifyCodeConfigurationInput {
  notifyCodeConfigurationId: string;
}
export interface GetNotifyCodeConfigurationOutput {
  notifyCodeConfiguration: NotifyCodeConfiguration;
}
export type MaxResults = number;
export type NextToken = string;
export type FilterName = string;
export type FilterValue = string;
export type FilterValueList = string[];
export interface Filter {
  name: string;
  values: string[];
}
export type FilterList = Filter[];
export interface ListAgreementAcceptancesInput {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  filters?: Filter[] | undefined;
}
export type AgreementAcceptanceList = AgreementAcceptance[];
export interface ListAgreementAcceptancesOutput {
  agreementAcceptances: AgreementAcceptance[];
  nextToken?: string | undefined;
}
export interface ListAgreementsInput {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  filters?: Filter[] | undefined;
}
export type AgreementList = Agreement[];
export interface ListAgreementsOutput {
  agreements: Agreement[];
  nextToken?: string | undefined;
}
export interface ListBrandProfileAttributesInput {
  brandProfileId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface BrandProfileAttributeSummary {
  attributeName: string | redacted.Redacted<string>;
  attributeType: BrandProfileAttributeType;
  description?: string | redacted.Redacted<string> | undefined;
  category?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export type BrandProfileAttributeSummaryList = BrandProfileAttributeSummary[];
export interface ListBrandProfileAttributesOutput {
  brandProfileAttributes: BrandProfileAttributeSummary[];
  nextToken?: string | undefined;
}
export interface ListBrandProfilesInput {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface BrandProfileInfo {
  brandProfileId: string;
  brandProfileArn: string;
  brandProfileName: string;
  status: Status;
  deletionProtectionEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}
export type BrandProfileInfoList = BrandProfileInfo[];
export interface ListBrandProfilesOutput {
  brandProfiles: BrandProfileInfo[];
  nextToken?: string | undefined;
}
export interface ListJobsInput {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  status?: JobStatus | undefined;
  brandProfileId?: string | undefined;
  operationType?: string | undefined;
}
export interface JobSummary {
  jobId: string;
  status: JobStatus;
  operationType: string;
  createdAt: Date;
  updatedAt: Date;
  brandProfileId?: string | undefined;
  errorCode?: string | undefined;
  errorMessage?: string | undefined;
  resources?: JobResource[] | undefined;
}
export type JobSummaryList = JobSummary[];
export interface ListJobsOutput {
  jobs: JobSummary[];
  nextToken?: string | undefined;
}
export interface ListNotifyCodeConfigurationsInput {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type NotifyCodeConfigurationList = NotifyCodeConfiguration[];
export interface ListNotifyCodeConfigurationsOutput {
  notifyCodeConfigurations: NotifyCodeConfiguration[];
  nextToken?: string | undefined;
}
export interface ListRegistrationsFromBrandProfileInput {
  brandProfileId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type RegistrationId = string;
export interface RegistrationAssociationSummary {
  registrationId: string;
  registrationType: string;
  createdAt: Date;
  smartMatchUsed: boolean;
}
export type RegistrationAssociationSummaryList = RegistrationAssociationSummary[];
export interface ListRegistrationsFromBrandProfileOutput {
  registrationAssociations: RegistrationAssociationSummary[];
  nextToken?: string | undefined;
}
export interface ListTagsForResourceInput {
  resourceArn: string;
}
export interface ListTagsForResourceOutput {
  tags?: Tag[] | undefined;
}
export type NotifyChannel = "TEXT" | "VOICE" | "WHATSAPP" | (string & {});
export type DestinationIdentity = string | redacted.Redacted<string>;
export type OriginationIdentity = string;
export type ConfigurationSetName = string;
export type ContextKey = string | redacted.Redacted<string>;
export type ContextValue = string | redacted.Redacted<string>;
export type ContextMap = { [key: string]: string | redacted.Redacted<string> | undefined };
export type ReferenceId = string;
export interface SendNotifyCodeVerificationInput {
  channel: NotifyChannel;
  destinationIdentity: string | redacted.Redacted<string>;
  originationIdentity: string;
  notifyCodeConfiguration?: string | undefined;
  overrideChannelParameters?: ChannelParameters | undefined;
  overrideCodeConfigurationParameters?: CodeConfigurationParameters | undefined;
  configurationSetName?: string | undefined;
  context?: { [key: string]: string | redacted.Redacted<string> | undefined } | undefined;
  referenceId?: string | undefined;
}
export type VerificationId = string;
export type MessageId = string;
export interface SendNotifyCodeVerificationOutput {
  verificationId: string;
  messageId: string;
}
export interface TagResourceInput {
  resourceArn: string;
  tags: Tag[];
}
export interface TagResourceOutput {}
export type TagKeyList = string[];
export interface UntagResourceInput {
  resourceArn: string;
  tagKeys: string[];
}
export interface UntagResourceOutput {}
export interface UpdateAgreementAcceptanceInput {
  acceptanceId: string;
  acceptanceStatus?: AcceptanceStatus | undefined;
  acceptedAgreementVersion?: string | undefined;
}
export interface UpdateAgreementAcceptanceOutput {
  agreementAcceptance: AgreementAcceptance;
}
export interface UpdateBrandProfileInput {
  brandProfileId: string;
  brandProfileName?: string | undefined;
  deletionProtectionEnabled?: boolean | undefined;
}
export interface UpdateBrandProfileOutput {
  brandProfileId: string;
  brandProfileArn: string;
  brandProfileName: string;
  status: Status;
  deletionProtectionEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}
export interface UpdateBrandProfileAttributeInput {
  brandProfileId: string;
  attributeName: string | redacted.Redacted<string>;
  attributeValue?: string | redacted.Redacted<string> | undefined;
  attachmentBody?: Uint8Array | undefined;
  description?: string | redacted.Redacted<string> | undefined;
  category?: string | undefined;
}
export interface UpdateBrandProfileAttributeOutput {
  attributeName: string | redacted.Redacted<string>;
  attributeType: BrandProfileAttributeType;
  attributeValue?: string | redacted.Redacted<string> | undefined;
  description?: string | redacted.Redacted<string> | undefined;
  category?: string | undefined;
  mediaContentType?: string | undefined;
  mediaSizeBytes?: number | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export type OnAttributeConflict = "REPLACE" | "PRESERVE" | (string & {});
export interface UpdateBrandProfileFromRegistrationInput {
  brandProfileId: string;
  registrationId: string;
  smartMatch?: boolean | undefined;
  onAttributeConflict?: OnAttributeConflict | undefined;
  clientToken?: string | redacted.Redacted<string> | undefined;
}
export interface UpdateBrandProfileFromRegistrationOutput {
  results: JobResult[];
}
export interface UpdateCodeConfigurationParameters {
  codeType?: CodeType | undefined;
  codeLength?: number | undefined;
  validityPeriodMinutes?: number | undefined;
  maxAttempts?: number | undefined;
}
export type UpdateInlineTemplateBody = string | redacted.Redacted<string>;
export type UpdateDestinationCountryParameters = {
  [key: string]: string | redacted.Redacted<string> | undefined;
};
export interface UpdateTextParameters {
  inlineTemplateBody?: string | redacted.Redacted<string> | undefined;
  destinationCountryParameters?:
    | { [key: string]: string | redacted.Redacted<string> | undefined }
    | undefined;
}
export type UpdateLanguageCode = string;
export type UpdateVoiceId = string;
export interface UpdateVoiceParameters {
  inlineTemplateBody?: string | redacted.Redacted<string> | undefined;
  languageCode?: string | undefined;
  voiceId?: string | undefined;
  voiceMessageBodyTextType?: VoiceMessageBodyTextType | undefined;
}
export type UpdateNotifyTemplateId = string;
export interface UpdateNotifyParameters {
  notifyTemplateId?: string | undefined;
  voiceId?: string | undefined;
}
export type UpdateWhatsAppTemplateName = string;
export interface UpdateWhatsAppParameters {
  whatsAppTemplateName?: string | undefined;
  languageCode?: string | undefined;
}
export interface UpdateChannelParameters {
  text?: UpdateTextParameters | undefined;
  voice?: UpdateVoiceParameters | undefined;
  notify?: UpdateNotifyParameters | undefined;
  whatsApp?: UpdateWhatsAppParameters | undefined;
}
export interface UpdateNotifyCodeConfigurationInput {
  notifyCodeConfigurationId: string;
  notifyCodeConfigurationName?: string | undefined;
  codeConfigurationParameters?: UpdateCodeConfigurationParameters | undefined;
  channelParameters?: UpdateChannelParameters | undefined;
  deletionProtectionEnabled?: boolean | undefined;
}
export interface UpdateNotifyCodeConfigurationOutput {
  notifyCodeConfiguration: NotifyCodeConfiguration;
}
export type RegistrationIdList = string[];
export interface UpdateRegistrationsFromBrandProfileInput {
  brandProfileId: string;
  registrationIds: string[];
  smartMatch?: boolean | undefined;
  onAttributeConflict?: OnAttributeConflict | undefined;
  clientToken?: string | redacted.Redacted<string> | undefined;
}
export interface UpdateRegistrationsFromBrandProfileOutput {
  results: JobResult[];
}
export type VerificationCode = string | redacted.Redacted<string>;
export interface ValidateNotifyCodeVerificationInput {
  destinationIdentity: string | redacted.Redacted<string>;
  referenceId?: string | undefined;
  code: string | redacted.Redacted<string>;
}
export type VerificationStatus = "VALID" | "INVALID" | (string & {});
export interface ValidateNotifyCodeVerificationOutput {
  status: VerificationStatus;
}
export interface ValidationExceptionField {
  path: string;
  message: string;
}
export type ValidationExceptionFieldList = ValidationExceptionField[];
export type CreateAgreementAcceptanceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Accepts an agreement for your account. An account has at most one agreement acceptance for each agreement, in any status. If you withdrew an acceptance, use UpdateAgreementAcceptance to accept again. If AWS revoked your acceptance, you can't create a new one.
 */
export const createAgreementAcceptance: API.OperationMethod<
  CreateAgreementAcceptanceInput & RegionInput,
  CreateAgreementAcceptanceOutput,
  CreateAgreementAcceptanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(328, __c41, 0) as any as S.Schema<CreateAgreementAcceptanceInput>,
  output: __S(352, __c44, 0) as any as S.Schema<CreateAgreementAcceptanceOutput>,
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
  operationName: "CreateAgreementAcceptance",
  telemetry: TELEMETRY,
  span: "CreateAgreementAcceptance",
}));

export type CreateBrandProfileError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a brand profile. A brand profile is a lightweight container that holds your brand identity information as flexible attributes. After you create a brand profile, use the CreateBrandProfileAttributes operation to add company information, addresses, compliance documents, and logos.
 */
export const createBrandProfile: API.OperationMethod<
  CreateBrandProfileInput & RegionInput,
  CreateBrandProfileOutput,
  CreateBrandProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(368, __c46, 0) as any as S.Schema<CreateBrandProfileInput>,
  output: __S(369, __c46, 1) as any as S.Schema<CreateBrandProfileOutput>,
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
  operationName: "CreateBrandProfile",
  telemetry: TELEMETRY,
  span: "CreateBrandProfile",
}));

export type CreateBrandProfileAttributesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates up to 10 attributes for a brand profile in a single request. For attributes of type IMAGE or DOCUMENT, the response includes a presigned Amazon S3 URL that you use to upload the media. This operation is atomic: either all of the attributes are created, or none of them are.
 */
export const createBrandProfileAttributes: API.OperationMethod<
  CreateBrandProfileAttributesInput & RegionInput,
  CreateBrandProfileAttributesOutput,
  CreateBrandProfileAttributesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(378, __c47, 2) as any as S.Schema<CreateBrandProfileAttributesInput>,
  output: __S(381, __c47, 5) as any as S.Schema<CreateBrandProfileAttributesOutput>,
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
  operationName: "CreateBrandProfileAttributes",
  telemetry: TELEMETRY,
  span: "CreateBrandProfileAttributes",
}));

export type CreateBrandProfileFromRegistrationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a brand profile and populates its attributes from an existing registration. This operation runs asynchronously. Use the GetJob operation to track its progress.
 */
export const createBrandProfileFromRegistration: API.OperationMethod<
  CreateBrandProfileFromRegistrationInput & RegionInput,
  CreateBrandProfileFromRegistrationOutput,
  CreateBrandProfileFromRegistrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<CreateBrandProfileFromRegistrationInput>,
  output: __S(10, __c1, 2) as any as S.Schema<CreateBrandProfileFromRegistrationOutput>,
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
  operationName: "CreateBrandProfileFromRegistration",
  telemetry: TELEMETRY,
  span: "CreateBrandProfileFromRegistration",
}));

export type CreateNotifyCodeConfigurationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a notify code configuration. A notify code configuration is a reusable policy that defines how one-time passcodes are generated and rendered, including the code type, length, validity period, maximum number of attempts, and channel templates.
 */
export const createNotifyCodeConfiguration: API.OperationMethod<
  CreateNotifyCodeConfigurationInput & RegionInput,
  CreateNotifyCodeConfigurationOutput,
  CreateNotifyCodeConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c2, 0) as any as S.Schema<CreateNotifyCodeConfigurationInput>,
  output: __S(40, __c5, 0) as any as S.Schema<CreateNotifyCodeConfigurationOutput>,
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
  operationName: "CreateNotifyCodeConfiguration",
  telemetry: TELEMETRY,
  span: "CreateNotifyCodeConfiguration",
}));

export type CreateRegistrationsFromBrandProfileError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates one or more registrations in the DRAFT state and prefills their fields from the attributes of a brand profile. This operation runs asynchronously. Use the GetJob operation to track its progress.
 */
export const createRegistrationsFromBrandProfile: API.OperationMethod<
  CreateRegistrationsFromBrandProfileInput & RegionInput,
  CreateRegistrationsFromBrandProfileOutput,
  CreateRegistrationsFromBrandProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(48, __c6, 0) as any as S.Schema<CreateRegistrationsFromBrandProfileInput>,
  output: __S(10, __c1, 2) as any as S.Schema<CreateRegistrationsFromBrandProfileOutput>,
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
  operationName: "CreateRegistrationsFromBrandProfile",
  telemetry: TELEMETRY,
  span: "CreateRegistrationsFromBrandProfile",
}));

export type DeleteAgreementAcceptanceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an agreement acceptance. A later CreateAgreementAcceptance returns a new ID. You can't delete an agreement acceptance while its status is REVOKED. To withdraw your acceptance but keep the record visible, use UpdateAgreementAcceptance with an acceptanceStatus of WITHDRAWN.
 */
export const deleteAgreementAcceptance: API.OperationMethod<
  DeleteAgreementAcceptanceInput & RegionInput,
  DeleteAgreementAcceptanceOutput,
  DeleteAgreementAcceptanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c8, 0) as any as S.Schema<DeleteAgreementAcceptanceInput>,
  output: __S(72, __c9, 0) as any as S.Schema<DeleteAgreementAcceptanceOutput>,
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
  operationName: "DeleteAgreementAcceptance",
  telemetry: TELEMETRY,
  span: "DeleteAgreementAcceptance",
}));

export type DeleteBrandProfileError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a brand profile. This operation also deletes the attributes of the profile and any associated media. The request fails if deletion protection is enabled for the profile.
 */
export const deleteBrandProfile: API.OperationMethod<
  DeleteBrandProfileInput & RegionInput,
  DeleteBrandProfileOutput,
  DeleteBrandProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(80, __c10, 0) as any as S.Schema<DeleteBrandProfileInput>,
  output: __S(81, __c10, 1) as any as S.Schema<DeleteBrandProfileOutput>,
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
  operationName: "DeleteBrandProfile",
  telemetry: TELEMETRY,
  span: "DeleteBrandProfile",
}));

export type DeleteBrandProfileAttributeError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a brand profile attribute. If the attribute stores media, this operation also deletes the associated media.
 */
export const deleteBrandProfileAttribute: API.OperationMethod<
  DeleteBrandProfileAttributeInput & RegionInput,
  DeleteBrandProfileAttributeOutput,
  DeleteBrandProfileAttributeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(88, __c11, 0) as any as S.Schema<DeleteBrandProfileAttributeInput>,
  output: __S(89, __c11, 1) as any as S.Schema<DeleteBrandProfileAttributeOutput>,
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
  operationName: "DeleteBrandProfileAttribute",
  telemetry: TELEMETRY,
  span: "DeleteBrandProfileAttribute",
}));

export type DeleteNotifyCodeConfigurationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a notify code configuration. Verifications that are already in progress are not affected, because they capture the policy at the time that the passcode was sent.
 */
export const deleteNotifyCodeConfiguration: API.OperationMethod<
  DeleteNotifyCodeConfigurationInput & RegionInput,
  DeleteNotifyCodeConfigurationOutput,
  DeleteNotifyCodeConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c12, 0) as any as S.Schema<DeleteNotifyCodeConfigurationInput>,
  output: __S(72, __c9, 0) as any as S.Schema<DeleteNotifyCodeConfigurationOutput>,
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
  operationName: "DeleteNotifyCodeConfiguration",
  telemetry: TELEMETRY,
  span: "DeleteNotifyCodeConfiguration",
}));

export type GetAgreementError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves an agreement, including a presigned URL for its document. If the agreement name or version doesn't exist, the operation returns a ValidationException. The operation also returns agreements that aren't active, so that you can preview upcoming features.
 */
export const getAgreement: API.OperationMethod<
  GetAgreementInput & RegionInput,
  GetAgreementOutput,
  GetAgreementError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(104, __c13, 0) as any as S.Schema<GetAgreementInput>,
  output: __S(105, __c13, 1) as any as S.Schema<GetAgreementOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAgreement",
  telemetry: TELEMETRY,
  span: "GetAgreement",
}));

export type GetAgreementAcceptanceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves an agreement acceptance.
 */
export const getAgreementAcceptance: API.OperationMethod<
  GetAgreementAcceptanceInput & RegionInput,
  GetAgreementAcceptanceOutput,
  GetAgreementAcceptanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(112, __c14, 0) as any as S.Schema<GetAgreementAcceptanceInput>,
  output: __S(352, __c44, 0) as any as S.Schema<GetAgreementAcceptanceOutput>,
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
  operationName: "GetAgreementAcceptance",
  telemetry: TELEMETRY,
  span: "GetAgreementAcceptance",
}));

export type GetBrandProfileError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the metadata for a brand profile, including its name, status, deletion protection setting, and timestamps. To retrieve the attributes of the profile, use the ListBrandProfileAttributes operation.
 */
export const getBrandProfile: API.OperationMethod<
  GetBrandProfileInput & RegionInput,
  GetBrandProfileOutput,
  GetBrandProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(120, __c15, 0) as any as S.Schema<GetBrandProfileInput>,
  output: __S(128, __c16, 0) as any as S.Schema<GetBrandProfileOutput>,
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
  operationName: "GetBrandProfile",
  telemetry: TELEMETRY,
  span: "GetBrandProfile",
}));

export type GetBrandProfileAttributeError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a single brand profile attribute.
 */
export const getBrandProfileAttribute: API.OperationMethod<
  GetBrandProfileAttributeInput & RegionInput,
  GetBrandProfileAttributeOutput,
  GetBrandProfileAttributeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(136, __c17, 0) as any as S.Schema<GetBrandProfileAttributeInput>,
  output: __S(137, __c17, 1) as any as S.Schema<GetBrandProfileAttributeOutput>,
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
  operationName: "GetBrandProfileAttribute",
  telemetry: TELEMETRY,
  span: "GetBrandProfileAttribute",
}));

export type GetJobError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the current state of an asynchronous job, including its status and any resources that it created or updated.
 */
export const getJob: API.OperationMethod<
  GetJobInput & RegionInput,
  Job,
  GetJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(144, __c18, 0) as any as S.Schema<GetJobInput>,
  output: __S(154, __c19, 2) as any as S.Schema<Job>,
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
  operationName: "GetJob",
  telemetry: TELEMETRY,
  span: "GetJob",
}));

export type GetNotifyCodeConfigurationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a notify code configuration.
 */
export const getNotifyCodeConfiguration: API.OperationMethod<
  GetNotifyCodeConfigurationInput & RegionInput,
  GetNotifyCodeConfigurationOutput,
  GetNotifyCodeConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c20, 0) as any as S.Schema<GetNotifyCodeConfigurationInput>,
  output: __S(40, __c5, 0) as any as S.Schema<GetNotifyCodeConfigurationOutput>,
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
  operationName: "GetNotifyCodeConfiguration",
  telemetry: TELEMETRY,
  span: "GetNotifyCodeConfiguration",
}));

export type ListAgreementAcceptancesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a paginated list of the agreement acceptances in your account. The response doesn't include the agreements. Use the nextToken parameter to retrieve additional results. You can filter by the agreementName and acceptanceStatus names.
 */
export const listAgreementAcceptances: API.PaginatedOperationMethod<
  ListAgreementAcceptancesInput & RegionInput,
  ListAgreementAcceptancesOutput,
  ListAgreementAcceptancesError,
  Credentials | HttpClient.HttpClient,
  AgreementAcceptance
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(168, __c21, 0) as any as S.Schema<ListAgreementAcceptancesInput>,
  output: __S(170, __c21, 2) as any as S.Schema<ListAgreementAcceptancesOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAgreementAcceptances",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "agreementAcceptances",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAgreementAcceptances",
})) as any;

export type ListAgreementsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a paginated list of agreements. The response doesn't include the agreementUrl of each agreement. To retrieve the document, use GetAgreement. Use the nextToken parameter to retrieve additional results. You can filter by the agreementName and agreementStatus names.
 */
export const listAgreements: API.PaginatedOperationMethod<
  ListAgreementsInput & RegionInput,
  ListAgreementsOutput,
  ListAgreementsError,
  Credentials | HttpClient.HttpClient,
  Agreement
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(184, __c23, 0) as any as S.Schema<ListAgreementsInput>,
  output: __S(186, __c23, 2) as any as S.Schema<ListAgreementsOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAgreements",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "agreements",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAgreements",
})) as any;

export type ListBrandProfileAttributesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a paginated list of the attributes for a brand profile.
 */
export const listBrandProfileAttributes: API.PaginatedOperationMethod<
  ListBrandProfileAttributesInput & RegionInput,
  ListBrandProfileAttributesOutput,
  ListBrandProfileAttributesError,
  Credentials | HttpClient.HttpClient,
  BrandProfileAttributeSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(192, __c24, 0) as any as S.Schema<ListBrandProfileAttributesInput>,
  output: __S(195, __c24, 3) as any as S.Schema<ListBrandProfileAttributesOutput>,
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
  operationName: "ListBrandProfileAttributes",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "brandProfileAttributes",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBrandProfileAttributes",
})) as any;

export type ListBrandProfilesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a paginated list of the brand profiles in your account. Use the nextToken parameter to retrieve additional results.
 */
export const listBrandProfiles: API.PaginatedOperationMethod<
  ListBrandProfilesInput & RegionInput,
  ListBrandProfilesOutput,
  ListBrandProfilesError,
  Credentials | HttpClient.HttpClient,
  BrandProfileInfo
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(200, __c25, 0) as any as S.Schema<ListBrandProfilesInput>,
  output: __S(202, __c25, 2) as any as S.Schema<ListBrandProfilesOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListBrandProfiles",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "brandProfiles",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBrandProfiles",
})) as any;

export type ListJobsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a paginated list of the asynchronous jobs in your account. You can filter the results by status, brand profile, or operation type.
 */
export const listJobs: API.PaginatedOperationMethod<
  ListJobsInput & RegionInput,
  ListJobsOutput,
  ListJobsError,
  Credentials | HttpClient.HttpClient,
  JobSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(208, __c26, 0) as any as S.Schema<ListJobsInput>,
  output: __S(210, __c26, 2) as any as S.Schema<ListJobsOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListJobs",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "jobs",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListJobs",
})) as any;

export type ListNotifyCodeConfigurationsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a paginated list of the notify code configurations in your account.
 */
export const listNotifyCodeConfigurations: API.PaginatedOperationMethod<
  ListNotifyCodeConfigurationsInput & RegionInput,
  ListNotifyCodeConfigurationsOutput,
  ListNotifyCodeConfigurationsError,
  Credentials | HttpClient.HttpClient,
  NotifyCodeConfiguration
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(216, __c27, 0) as any as S.Schema<ListNotifyCodeConfigurationsInput>,
  output: __S(218, __c27, 2) as any as S.Schema<ListNotifyCodeConfigurationsOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNotifyCodeConfigurations",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "notifyCodeConfigurations",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNotifyCodeConfigurations",
})) as any;

export type ListRegistrationsFromBrandProfileError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a paginated list of the registrations that were created from a brand profile through the synchronization operations.
 */
export const listRegistrationsFromBrandProfile: API.PaginatedOperationMethod<
  ListRegistrationsFromBrandProfileInput & RegionInput,
  ListRegistrationsFromBrandProfileOutput,
  ListRegistrationsFromBrandProfileError,
  Credentials | HttpClient.HttpClient,
  RegistrationAssociationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(224, __c28, 0) as any as S.Schema<ListRegistrationsFromBrandProfileInput>,
  output: __S(227, __c28, 3) as any as S.Schema<ListRegistrationsFromBrandProfileOutput>,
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
  operationName: "ListRegistrationsFromBrandProfile",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "registrationAssociations",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRegistrationsFromBrandProfile",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the tags that are associated with a resource.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceInput & RegionInput,
  ListTagsForResourceOutput,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(232, __c29, 0) as any as S.Schema<ListTagsForResourceInput>,
  output: __S(233, __c29, 1) as any as S.Schema<ListTagsForResourceOutput>,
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

export type SendNotifyCodeVerificationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Generates a one-time passcode and delivers it to a recipient over the requested channel. The passcode policy is captured from the referenced notify code configuration at the time of the request, so later updates to the configuration do not affect verifications that are already in progress.
 */
export const sendNotifyCodeVerification: API.OperationMethod<
  SendNotifyCodeVerificationInput & RegionInput,
  SendNotifyCodeVerificationOutput,
  SendNotifyCodeVerificationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(240, __c30, 0) as any as S.Schema<SendNotifyCodeVerificationInput>,
  output: __S(241, __c30, 1) as any as S.Schema<SendNotifyCodeVerificationOutput>,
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
  operationName: "SendNotifyCodeVerification",
  telemetry: TELEMETRY,
  span: "SendNotifyCodeVerification",
}));

export type TagResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Adds or overwrites the tags on a resource.
 */
export const tagResource: API.OperationMethod<
  TagResourceInput & RegionInput,
  TagResourceOutput,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(248, __c31, 0) as any as S.Schema<TagResourceInput>,
  output: __S(72, __c9, 0) as any as S.Schema<TagResourceOutput>,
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
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes the specified tags from a resource.
 */
export const untagResource: API.OperationMethod<
  UntagResourceInput & RegionInput,
  UntagResourceOutput,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c32, 0) as any as S.Schema<UntagResourceInput>,
  output: __S(72, __c9, 0) as any as S.Schema<UntagResourceOutput>,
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
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateAgreementAcceptanceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Withdraws an agreement acceptance, accepts again after a withdrawal, or accepts the latest version of the agreement. You can't update an agreement acceptance while its status is REVOKED.
 */
export const updateAgreementAcceptance: API.OperationMethod<
  UpdateAgreementAcceptanceInput & RegionInput,
  UpdateAgreementAcceptanceOutput,
  UpdateAgreementAcceptanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(264, __c33, 0) as any as S.Schema<UpdateAgreementAcceptanceInput>,
  output: __S(352, __c44, 0) as any as S.Schema<UpdateAgreementAcceptanceOutput>,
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
  operationName: "UpdateAgreementAcceptance",
  telemetry: TELEMETRY,
  span: "UpdateAgreementAcceptance",
}));

export type UpdateBrandProfileError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the name or the deletion protection setting of a brand profile. To change the information that is stored in the profile, use the brand profile attribute operations.
 */
export const updateBrandProfile: API.OperationMethod<
  UpdateBrandProfileInput & RegionInput,
  UpdateBrandProfileOutput,
  UpdateBrandProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(272, __c34, 0) as any as S.Schema<UpdateBrandProfileInput>,
  output: __S(128, __c16, 0) as any as S.Schema<UpdateBrandProfileOutput>,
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
  operationName: "UpdateBrandProfile",
  telemetry: TELEMETRY,
  span: "UpdateBrandProfile",
}));

export type UpdateBrandProfileAttributeError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the value, description, or category of an existing brand profile attribute.
 */
export const updateBrandProfileAttribute: API.OperationMethod<
  UpdateBrandProfileAttributeInput & RegionInput,
  UpdateBrandProfileAttributeOutput,
  UpdateBrandProfileAttributeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(280, __c35, 0) as any as S.Schema<UpdateBrandProfileAttributeInput>,
  output: __S(281, __c35, 1) as any as S.Schema<UpdateBrandProfileAttributeOutput>,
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
  operationName: "UpdateBrandProfileAttribute",
  telemetry: TELEMETRY,
  span: "UpdateBrandProfileAttribute",
}));

export type UpdateBrandProfileFromRegistrationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Imports or refreshes the attributes of an existing brand profile from an existing registration. This operation runs asynchronously. Use the GetJob operation to track its progress.
 */
export const updateBrandProfileFromRegistration: API.OperationMethod<
  UpdateBrandProfileFromRegistrationInput & RegionInput,
  UpdateBrandProfileFromRegistrationOutput,
  UpdateBrandProfileFromRegistrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c36, 0) as any as S.Schema<UpdateBrandProfileFromRegistrationInput>,
  output: __S(10, __c1, 2) as any as S.Schema<UpdateBrandProfileFromRegistrationOutput>,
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
  operationName: "UpdateBrandProfileFromRegistration",
  telemetry: TELEMETRY,
  span: "UpdateBrandProfileFromRegistration",
}));

export type UpdateNotifyCodeConfigurationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the mutable fields of a notify code configuration. Only the fields that you supply are changed. For the template and language fields, supplying an empty value clears the currently stored value.
 */
export const updateNotifyCodeConfiguration: API.OperationMethod<
  UpdateNotifyCodeConfigurationInput & RegionInput,
  UpdateNotifyCodeConfigurationOutput,
  UpdateNotifyCodeConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(296, __c37, 0) as any as S.Schema<UpdateNotifyCodeConfigurationInput>,
  output: __S(40, __c5, 0) as any as S.Schema<UpdateNotifyCodeConfigurationOutput>,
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
  operationName: "UpdateNotifyCodeConfiguration",
  telemetry: TELEMETRY,
  span: "UpdateNotifyCodeConfiguration",
}));

export type UpdateRegistrationsFromBrandProfileError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Repushes the attributes of a brand profile into existing DRAFT registrations. This operation runs asynchronously. Use the GetJob operation to track its progress.
 */
export const updateRegistrationsFromBrandProfile: API.OperationMethod<
  UpdateRegistrationsFromBrandProfileInput & RegionInput,
  UpdateRegistrationsFromBrandProfileOutput,
  UpdateRegistrationsFromBrandProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(304, __c38, 0) as any as S.Schema<UpdateRegistrationsFromBrandProfileInput>,
  output: __S(10, __c1, 2) as any as S.Schema<UpdateRegistrationsFromBrandProfileOutput>,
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
  operationName: "UpdateRegistrationsFromBrandProfile",
  telemetry: TELEMETRY,
  span: "UpdateRegistrationsFromBrandProfile",
}));

export type ValidateNotifyCodeVerificationError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Validates a one-time passcode that a recipient submitted. Validation succeeds when the passcode matches, the validity period has not elapsed, and the maximum number of attempts has not been exceeded.
 */
export const validateNotifyCodeVerification: API.OperationMethod<
  ValidateNotifyCodeVerificationInput & RegionInput,
  ValidateNotifyCodeVerificationOutput,
  ValidateNotifyCodeVerificationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(312, __c39, 0) as any as S.Schema<ValidateNotifyCodeVerificationInput>,
  output: __S(313, __c39, 1) as any as S.Schema<ValidateNotifyCodeVerificationOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ValidateNotifyCodeVerification",
  telemetry: TELEMETRY,
  span: "ValidateNotifyCodeVerification",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registrationId: S.String,
          brandProfileName: S.String,
          smartMatch: S.optional(S.Boolean),
          tags: S.optional(__S(361, __c45, 1)),
          clientToken: S.optional(SensitiveString).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/brand-profiles/create-from-registration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateBrandProfileFromRegistrationInput" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ jobId: S.String, resourceIdentifier: S.String })).annotate({
        identifier: "JobResult",
      });
    case 1:
      return S.Array(__S(8, __c1, 0));
    case 2:
      return S.suspend(() => S.Struct({ results: __S(9, __c1, 1) })).annotate({
        identifier: "CreateBrandProfileFromRegistrationOutput",
      });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          notifyCodeConfigurationName: S.String,
          codeConfigurationParameters: S.optional(__S(24, __c3, 0)),
          channelParameters: S.optional(__S(30, __c3, 6)),
          deletionProtectionEnabled: S.optional(S.Boolean),
          clientToken: S.optional(SensitiveString).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(361, __c45, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/notify-code-configurations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateNotifyCodeConfigurationInput" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          codeType: S.optional(S.String),
          codeLength: S.optional(S.Number),
          validityPeriodMinutes: S.optional(S.Number),
          maxAttempts: S.optional(S.Number),
        }),
      ).annotate({ identifier: "CodeConfigurationParameters" });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ SensitiveString.pipe(S.optional));
    case 2:
      return S.suspend(() =>
        S.Struct({
          inlineTemplateBody: S.optional(SensitiveString),
          destinationCountryParameters: S.optional(__S(25, __c3, 1)),
        }),
      ).annotate({ identifier: "TextParameters" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          inlineTemplateBody: S.optional(SensitiveString),
          languageCode: S.optional(S.String),
          voiceId: S.optional(S.String),
          voiceMessageBodyTextType: S.optional(S.String),
        }),
      ).annotate({ identifier: "VoiceParameters" });
    case 4:
      return S.suspend(() =>
        S.Struct({ notifyTemplateId: S.optional(S.String), voiceId: S.optional(S.String) }),
      ).annotate({ identifier: "NotifyParameters" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          whatsAppTemplateName: S.optional(S.String),
          languageCode: S.optional(S.String),
        }),
      ).annotate({ identifier: "WhatsAppParameters" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          text: S.optional(__S(26, __c3, 2)),
          voice: S.optional(__S(27, __c3, 3)),
          notify: S.optional(__S(28, __c3, 4)),
          whatsApp: S.optional(__S(29, __c3, 5)),
        }),
      ).annotate({ identifier: "ChannelParameters" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          notifyCodeConfigurationId: S.String,
          notifyCodeConfigurationArn: S.String,
          notifyCodeConfigurationName: S.String,
          codeConfigurationParameters: S.optional(__S(24, __c3, 0)),
          channelParameters: S.optional(__S(30, __c3, 6)),
          deletionProtectionEnabled: S.Boolean,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "NotifyCodeConfiguration" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ notifyCodeConfiguration: __S(32, __c4, 0) })).annotate({
        identifier: "CreateNotifyCodeConfigurationOutput",
      });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          brandProfileId: S.String.pipe(T.HttpLabel("brandProfileId")),
          registrationTypes: __S(56, __c7, 0),
          smartMatch: S.optional(S.Boolean),
          clientToken: S.optional(SensitiveString).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/v1/brand-profiles/{brandProfileId}/create-registrations",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateRegistrationsFromBrandProfileInput" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ acceptanceId: S.String.pipe(T.HttpLabel("acceptanceId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/v1/agreement-acceptances/{acceptanceId+}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAgreementAcceptanceInput" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({
        identifier: "DeleteAgreementAcceptanceOutput",
      });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ brandProfileId: S.String.pipe(T.HttpLabel("brandProfileId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/v1/brand-profiles/{brandProfileId+}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteBrandProfileInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ brandProfileId: S.String, brandProfileArn: S.String }),
      ).annotate({ identifier: "DeleteBrandProfileOutput" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          brandProfileId: S.String.pipe(T.HttpLabel("brandProfileId")),
          attributeName: SensitiveString.pipe(T.HttpLabel("attributeName")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/v1/brand-profiles/{brandProfileId}/attributes/{attributeName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteBrandProfileAttributeInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ brandProfileId: S.String, attributeName: SensitiveString }),
      ).annotate({ identifier: "DeleteBrandProfileAttributeOutput" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          notifyCodeConfigurationId: S.String.pipe(T.HttpLabel("notifyCodeConfigurationId")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/v1/notify-code-configurations/{notifyCodeConfigurationId+}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteNotifyCodeConfigurationInput" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agreementName: S.String.pipe(T.HttpLabel("agreementName")),
          agreementVersion: S.optional(S.String).pipe(T.HttpQuery("agreementVersion")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v1/agreements/{agreementName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAgreementInput" });
    case 1:
      return S.suspend(() => S.Struct({ agreement: __S(336, __c42, 0) })).annotate({
        identifier: "GetAgreementOutput",
      });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          acceptanceId: S.String.pipe(T.HttpLabel("acceptanceId")),
          includeAgreement: S.optional(S.Boolean).pipe(T.HttpQuery("includeAgreement")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v1/agreement-acceptances/{acceptanceId+}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAgreementAcceptanceInput" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ brandProfileId: S.String.pipe(T.HttpLabel("brandProfileId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v1/brand-profiles/{brandProfileId+}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBrandProfileInput" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          brandProfileId: S.String,
          brandProfileArn: S.String,
          brandProfileName: S.String,
          status: S.String,
          deletionProtectionEnabled: S.Boolean,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "GetBrandProfileOutput" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          brandProfileId: S.String.pipe(T.HttpLabel("brandProfileId")),
          attributeName: SensitiveString.pipe(T.HttpLabel("attributeName")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/v1/brand-profiles/{brandProfileId}/attributes/{attributeName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBrandProfileAttributeInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          attributeName: SensitiveString,
          attributeType: S.String,
          attributeValue: S.optional(SensitiveString),
          description: S.optional(SensitiveString),
          category: S.optional(S.String),
          mediaContentType: S.optional(S.String),
          mediaSizeBytes: S.optional(S.Number),
          mediaDownloadUrl: S.optional(SensitiveString),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "GetBrandProfileAttributeOutput" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ jobId: S.String.pipe(T.HttpLabel("jobId")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/v1/jobs/{jobId}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetJobInput" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceType: S.String, resourceId: S.String, resourceArn: S.String }),
      ).annotate({ identifier: "JobResource" });
    case 1:
      return S.Array(__S(152, __c19, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          jobId: S.String,
          status: S.String,
          operationType: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          brandProfileId: S.optional(S.String),
          errorCode: S.optional(S.String),
          errorMessage: S.optional(S.String),
          resources: S.optional(__S(153, __c19, 1)),
        }),
      ).annotate({ identifier: "Job" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          notifyCodeConfigurationId: S.String.pipe(T.HttpLabel("notifyCodeConfigurationId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/v1/notify-code-configurations/{notifyCodeConfigurationId+}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetNotifyCodeConfigurationInput" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          filters: S.optional(__S(177, __c22, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/agreement-acceptances/list" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAgreementAcceptancesInput" });
    case 1:
      return S.Array(__S(344, __c43, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ agreementAcceptances: __S(169, __c21, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAgreementAcceptancesOutput" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ name: S.String, values: __S(56, __c7, 0) })).annotate({
        identifier: "Filter",
      });
    case 1:
      return S.Array(__S(176, __c22, 0));
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          filters: S.optional(__S(177, __c22, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/agreements/list" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAgreementsInput" });
    case 1:
      return S.Array(__S(336, __c42, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ agreements: __S(185, __c23, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAgreementsOutput" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          brandProfileId: S.String.pipe(T.HttpLabel("brandProfileId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v1/brand-profiles/{brandProfileId}/attributes" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListBrandProfileAttributesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          attributeName: SensitiveString,
          attributeType: S.String,
          description: S.optional(SensitiveString),
          category: S.optional(S.String),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "BrandProfileAttributeSummary" });
    case 2:
      return S.Array(__S(193, __c24, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ brandProfileAttributes: __S(194, __c24, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListBrandProfileAttributesOutput" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/v1/brand-profiles" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListBrandProfilesInput" });
    case 1:
      return S.Array(__S(128, __c16, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ brandProfiles: __S(201, __c25, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListBrandProfilesOutput" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          status: S.optional(S.String).pipe(T.HttpQuery("status")),
          brandProfileId: S.optional(S.String).pipe(T.HttpQuery("brandProfileId")),
          operationType: S.optional(S.String).pipe(T.HttpQuery("operationType")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/v1/jobs" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListJobsInput" });
    case 1:
      return S.Array(__S(154, __c19, 2));
    case 2:
      return S.suspend(() =>
        S.Struct({ jobs: __S(209, __c26, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListJobsOutput" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v1/notify-code-configurations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNotifyCodeConfigurationsInput" });
    case 1:
      return S.Array(__S(32, __c4, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ notifyCodeConfigurations: __S(217, __c27, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNotifyCodeConfigurationsOutput" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          brandProfileId: S.String.pipe(T.HttpLabel("brandProfileId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v1/brand-profiles/{brandProfileId}/registrations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListRegistrationsFromBrandProfileInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          registrationId: S.String,
          registrationType: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          smartMatchUsed: S.Boolean,
        }),
      ).annotate({ identifier: "RegistrationAssociationSummary" });
    case 2:
      return S.Array(__S(225, __c28, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ registrationAssociations: __S(226, __c28, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListRegistrationsFromBrandProfileOutput" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String.pipe(T.HttpLabel("resourceArn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v1/tags/{resourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTagsForResourceInput" });
    case 1:
      return S.suspend(() => S.Struct({ tags: S.optional(__S(361, __c45, 1)) })).annotate({
        identifier: "ListTagsForResourceOutput",
      });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          channel: S.String,
          destinationIdentity: SensitiveString,
          originationIdentity: S.String,
          notifyCodeConfiguration: S.optional(S.String),
          overrideChannelParameters: S.optional(__S(30, __c3, 6)),
          overrideCodeConfigurationParameters: S.optional(__S(24, __c3, 0)),
          configurationSetName: S.optional(S.String),
          context: S.optional(__S(25, __c3, 1)),
          referenceId: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/notify-code-verifications/send" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SendNotifyCodeVerificationInput" });
    case 1:
      return S.suspend(() => S.Struct({ verificationId: S.String, messageId: S.String })).annotate({
        identifier: "SendNotifyCodeVerificationOutput",
      });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tags: __S(361, __c45, 1),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/tags/{resourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "TagResourceInput" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tagKeys: __S(56, __c7, 0).pipe(T.HttpQuery("tagKeys")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/v1/tags/{resourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UntagResourceInput" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          acceptanceId: S.String.pipe(T.HttpLabel("acceptanceId")),
          acceptanceStatus: S.optional(S.String),
          acceptedAgreementVersion: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/v1/agreement-acceptances/{acceptanceId+}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAgreementAcceptanceInput" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          brandProfileId: S.String.pipe(T.HttpLabel("brandProfileId")),
          brandProfileName: S.optional(S.String),
          deletionProtectionEnabled: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/v1/brand-profiles/{brandProfileId+}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateBrandProfileInput" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          brandProfileId: S.String.pipe(T.HttpLabel("brandProfileId")),
          attributeName: SensitiveString.pipe(T.HttpLabel("attributeName")),
          attributeValue: S.optional(SensitiveString),
          attachmentBody: S.optional(T.Blob),
          description: S.optional(SensitiveString),
          category: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "PUT",
              uri: "/v1/brand-profiles/{brandProfileId}/attributes/{attributeName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateBrandProfileAttributeInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          attributeName: SensitiveString,
          attributeType: S.String,
          attributeValue: S.optional(SensitiveString),
          description: S.optional(SensitiveString),
          category: S.optional(S.String),
          mediaContentType: S.optional(S.String),
          mediaSizeBytes: S.optional(S.Number),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "UpdateBrandProfileAttributeOutput" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          brandProfileId: S.String.pipe(T.HttpLabel("brandProfileId")),
          registrationId: S.String,
          smartMatch: S.optional(S.Boolean),
          onAttributeConflict: S.optional(S.String),
          clientToken: S.optional(SensitiveString).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/v1/brand-profiles/{brandProfileId}/update-from-registration",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateBrandProfileFromRegistrationInput" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          notifyCodeConfigurationId: S.String.pipe(T.HttpLabel("notifyCodeConfigurationId")),
          notifyCodeConfigurationName: S.optional(S.String),
          codeConfigurationParameters: S.optional(__S(24, __c3, 0)),
          channelParameters: S.optional(__S(30, __c3, 6)),
          deletionProtectionEnabled: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({
              method: "PUT",
              uri: "/v1/notify-code-configurations/{notifyCodeConfigurationId+}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateNotifyCodeConfigurationInput" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          brandProfileId: S.String.pipe(T.HttpLabel("brandProfileId")),
          registrationIds: __S(56, __c7, 0),
          smartMatch: S.optional(S.Boolean),
          onAttributeConflict: S.optional(S.String),
          clientToken: S.optional(SensitiveString).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/v1/brand-profiles/{brandProfileId}/update-registrations",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateRegistrationsFromBrandProfileInput" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          destinationIdentity: SensitiveString,
          referenceId: S.optional(S.String),
          code: SensitiveString,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/notify-code-verifications/validate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ValidateNotifyCodeVerificationInput" });
    case 1:
      return S.suspend(() => S.Struct({ status: S.String })).annotate({
        identifier: "ValidateNotifyCodeVerificationOutput",
      });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ path: S.String, message: S.String })).annotate({
        identifier: "ValidationExceptionField",
      });
    case 1:
      return S.Array(__S(320, __c40, 0));
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ agreementName: S.String, tags: S.optional(__S(361, __c45, 1)) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/agreement-acceptances" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateAgreementAcceptanceInput" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agreementName: S.String,
          agreementVersion: S.String,
          agreementUrl: S.optional(SensitiveString),
          agreementStatus: S.String,
          archivedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          effectiveAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          expiresAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "Agreement" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          acceptanceId: S.String,
          acceptanceArn: S.String,
          accountId: S.String,
          homeRegion: S.optional(S.String),
          acceptanceStatus: S.String,
          agreementName: S.String,
          acceptedAgreementVersion: S.String,
          agreement: S.optional(__S(336, __c42, 0)),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          tags: S.optional(__S(361, __c45, 1)),
        }),
      ).annotate({ identifier: "AgreementAcceptance" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ agreementAcceptance: __S(344, __c43, 0) })).annotate({
        identifier: "CreateAgreementAcceptanceOutput",
      });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ key: S.String, value: S.String })).annotate({
        identifier: "Tag",
      });
    case 1:
      return S.Array(__S(360, __c45, 0));
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          brandProfileName: S.String,
          clientToken: S.optional(SensitiveString).pipe(T.IdempotencyToken()),
          deletionProtectionEnabled: S.optional(S.Boolean),
          tags: S.optional(__S(361, __c45, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/brand-profiles" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateBrandProfileInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          brandProfileId: S.String,
          brandProfileArn: S.String,
          brandProfileName: S.String,
          status: S.String,
          deletionProtectionEnabled: S.Boolean,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          attributesCreated: S.Number,
        }),
      ).annotate({ identifier: "CreateBrandProfileOutput" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          attributeName: SensitiveString,
          attributeType: S.String,
          attributeValue: S.optional(SensitiveString),
          attachmentBody: S.optional(SensitiveBlob),
          description: S.optional(SensitiveString),
          category: S.optional(S.String),
        }),
      ).annotate({ identifier: "BrandProfileAttributeInput" });
    case 1:
      return S.Array(__S(376, __c47, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          brandProfileId: S.String.pipe(T.HttpLabel("brandProfileId")),
          attributes: __S(377, __c47, 1),
          clientToken: S.optional(SensitiveString).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v1/brand-profiles/{brandProfileId}/attributes" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateBrandProfileAttributesInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          attributeName: SensitiveString,
          attributeType: S.String,
          mediaDownloadUrl: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "BrandProfileAttributeOutput" });
    case 4:
      return S.Array(__S(379, __c47, 3));
    case 5:
      return S.suspend(() => S.Struct({ attributes: __S(380, __c47, 4) })).annotate({
        identifier: "CreateBrandProfileAttributesOutput",
      });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
