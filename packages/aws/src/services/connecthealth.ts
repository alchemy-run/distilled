import * as API from "@distilled.cloud/core/api";
import * as S from "@distilled.cloud/core/schema-lite";
import * as __L from "@distilled.cloud/core/schema-lite";
import * as TxXray from "@distilled.cloud/core/telemetry-xray";
import type * as HttpClient from "effect/http/HttpClient";
import type * as redacted from "effect/Redacted";
import type * as stream from "effect/Stream";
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
  sdkId: "ConnectHealth",
  serviceShapeName: "ConnectHealth",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "health-agent" });
const ver = /*@__PURE__*/ T.ServiceVersion("2025-01-29");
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
              `https://health-agent-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://health-agent.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://health-agent.{R}.api.aws","properties":{},"headers":{}}',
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
  prefix: "ConnectHealth",
  service: "ConnectHealth",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(401),
  ).pipe(C.withAuthError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()(
    "ConflictException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(500), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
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
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.HttpError(429),
      /*@__PURE__*/ T.Retryable({ throttling: true }),
    ),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type DomainId = string;
export type SubscriptionId = string;
export interface ActivateSubscriptionInput {
  domainId: string;
  subscriptionId: string;
}
export type SubscriptionArn = string;
export type SubscriptionStatus = "ACTIVE" | "INACTIVE" | "DELETED" | (string & {});
export interface SubscriptionDescription {
  domainId: string;
  subscriptionId: string;
  arn: string;
  status: SubscriptionStatus;
  createdAt: Date;
  lastUpdatedAt: Date;
  activatedAt?: Date | undefined;
  deactivatedAt?: Date | undefined;
}
export interface ActivateSubscriptionOutput {
  subscription?: SubscriptionDescription | undefined;
}
export type BoundedSafeString = string;
export type S3Uri = string;
export interface MedicalCodingDatasetConfig {
  s3InputPath: string;
  s3OutputPath: string;
}
export type DatasetConfig = { medicalCoding: MedicalCodingDatasetConfig };
export interface CreateDatasetInput {
  domainId: string;
  name: string;
  config: DatasetConfig;
  clientToken?: string | undefined;
}
export type DatasetArn = string;
export type DatasetId = string;
export type DatasetType = "MEDICAL_CODING" | (string & {});
export type DatasetStatus =
  | "CREATING"
  | "ACTIVE"
  | "CREATE_FAILED"
  | "DELETING"
  | "DELETE_FAILED"
  | "DELETED"
  | (string & {});
export interface CreateDatasetOutput {
  arn: string;
  datasetId: string;
  type: DatasetType;
  status: DatasetStatus;
  createdAt: Date;
}
export type DomainName = string;
export type KmsKeyArn = string;
export interface CreateWebAppConfiguration {
  ehrRole: string;
  idcInstanceId: string;
  idcRegion: string;
}
export type TagKey = string;
export type TagValue = string;
export type TagMap = { [key: string]: string | undefined };
export interface CreateDomainInput {
  name: string;
  kmsKeyArn?: string | undefined;
  webAppSetupConfiguration?: CreateWebAppConfiguration | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type DomainArn = string;
export type EncryptionType = "AWS_OWNED_KEY" | "CUSTOMER_MANAGED_KEY" | (string & {});
export interface EncryptionContext {
  encryptionType: EncryptionType;
  kmsKeyArn?: string | undefined;
}
export type DomainStatus = "ACTIVE" | "DELETING" | "DELETED" | (string & {});
export type WebAppUrl = string;
export interface WebAppConfiguration {
  ehrRole: string;
  idcApplicationId: string;
  idcRegion: string;
}
export interface CreateDomainOutput {
  domainId: string;
  arn: string;
  name: string;
  kmsKeyArn?: string | undefined;
  encryptionContext?: EncryptionContext | undefined;
  status: DomainStatus;
  webAppUrl?: string | undefined;
  webAppConfiguration?: WebAppConfiguration | undefined;
  createdAt: Date;
}
export interface CreateSubscriptionInput {
  domainId: string;
}
export interface CreateSubscriptionOutput {
  domainId: string;
  subscriptionId: string;
  arn: string;
  status: SubscriptionStatus;
  createdAt: Date;
  lastUpdatedAt: Date;
  activatedAt?: Date | undefined;
  deactivatedAt?: Date | undefined;
}
export interface DeactivateSubscriptionInput {
  domainId: string;
  subscriptionId: string;
}
export interface DeactivateSubscriptionOutput {
  subscription?: SubscriptionDescription | undefined;
}
export interface DeleteDatasetInput {
  domainId: string;
  datasetId: string;
}
export interface DeleteDatasetOutput {
  arn: string;
  datasetId: string;
  status: DatasetStatus;
}
export interface DeleteDomainInput {
  domainId: string;
}
export interface DeleteDomainOutput {
  domainId: string;
  arn: string;
  status: DomainStatus;
}
export interface GetDatasetInput {
  domainId: string;
  datasetId: string;
}
export interface MedicalCodingDatasetArtifacts {
  evaluationS3Uri?: string | undefined;
}
export type DatasetArtifacts = { medicalCoding: MedicalCodingDatasetArtifacts };
export interface GetDatasetOutput {
  arn: string;
  datasetId: string;
  name: string;
  type: DatasetType;
  config: DatasetConfig;
  status: DatasetStatus;
  statusDetails?: string | undefined;
  artifacts?: DatasetArtifacts | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export interface GetDomainInput {
  domainId: string;
}
export interface GetDomainOutput {
  domainId: string;
  arn: string;
  name: string;
  kmsKeyArn?: string | undefined;
  encryptionContext?: EncryptionContext | undefined;
  status: DomainStatus;
  webAppUrl?: string | undefined;
  webAppConfiguration?: WebAppConfiguration | undefined;
  createdAt: Date;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type JobId = string;
export interface GetMedicalCodingJobRequest {
  domainId: string;
  jobId: string;
}
export type MedicalCodingJobArn = string;
export type JobStatus = "SUBMITTED" | "IN_PROGRESS" | "FAILED" | "SUCCEEDED" | (string & {});
export type SensitiveNonEmptyString = redacted.Redacted<string>;
export type Sex = "MALE" | "FEMALE" | "NON_BINARY" | "UNKNOWN" | (string & {});
export type PatientStatus = "NEW" | "ESTABLISHED" | (string & {});
export type SensitiveIsoDateString = redacted.Redacted<string>;
export interface MedicalCodesPatientContext {
  sex?: Sex | undefined;
  status?: PatientStatus | undefined;
  dateOfBirth?: redacted.Redacted<string> | undefined;
  insurance?: redacted.Redacted<string> | undefined;
}
export type EncounterType = "TELEHEALTH" | "IN_PERSON" | (string & {});
export type SensitiveNonNegativeInteger = number;
export interface MedicalCodesEncounterContext {
  encounterType?: EncounterType | undefined;
  encounterReason?: redacted.Redacted<string> | undefined;
  afterHours?: boolean | undefined;
  encounterDate?: redacted.Redacted<string> | undefined;
  encounterDurationMinutes?: number | undefined;
}
export interface MedicalCodingOutputDataConfig {
  s3OutputPath: string;
}
export interface MedicalCodingOutput {
  uri: string;
}
export type NonEmptyString = string;
export interface GetMedicalCodingJobResponse {
  jobId: string;
  jobArn: string;
  jobStatus: JobStatus;
  creationTime?: Date | undefined;
  updatedTime?: Date | undefined;
  text: redacted.Redacted<string>;
  patientContext?: MedicalCodesPatientContext | undefined;
  encounterContext?: MedicalCodesEncounterContext | undefined;
  outputDataConfig: MedicalCodingOutputDataConfig;
  datasetId?: string | undefined;
  medicalCodingOutput?: MedicalCodingOutput | undefined;
  statusDetails?: string | undefined;
}
export type ScribeSessionId = string;
export interface GetMedicalScribeListeningSessionInput {
  sessionId: string;
  domainId: string;
  subscriptionId: string;
}
export type MedicalScribeLanguageCode = "en-US" | "multi" | (string & {});
export type MedicalScribeMediaSampleRateHertz = number;
export type MedicalScribeMediaEncoding = "pcm" | "flac" | (string & {});
export type MedicalScribeChannelId = number;
export type MedicalScribeParticipantRole = "PATIENT" | "CLINICIAN" | (string & {});
export interface MedicalScribeChannelDefinition {
  channelId: number;
  participantRole: MedicalScribeParticipantRole;
}
export type MedicalScribeChannelDefinitions = MedicalScribeChannelDefinition[];
export type ManagedNoteTemplate =
  | "HISTORY_AND_PHYSICAL"
  | "GIRPP"
  | "DAP"
  | "SIRP"
  | "BIRP"
  | "BEHAVIORAL_SOAP"
  | "PHYSICAL_SOAP"
  | (string & {});
export interface ManagedTemplateResponse {
  templateType?: ManagedNoteTemplate | undefined;
}
export type CustomTemplateBase =
  | "HISTORY_AND_PHYSICAL"
  | "GIRPP"
  | "DAP"
  | "SIRP"
  | "BIRP"
  | "BEHAVIORAL_SOAP"
  | (string & {});
export interface CustomTemplateResponse {
  templateType?: CustomTemplateBase | undefined;
}
export type NoteTemplateSettingsResponse =
  | { managedTemplate: ManagedTemplateResponse; customTemplate?: undefined }
  | { managedTemplate?: undefined; customTemplate: CustomTemplateResponse };
export interface ClinicalNoteGenerationSettingsResponse {
  noteTemplateSettings?: NoteTemplateSettingsResponse | undefined;
}
export type NonNullBoolean = boolean;
export interface MedicalCodeGenerationSettingsResponse {
  enabled?: boolean | undefined;
}
export interface MedicalScribePostStreamActionSettingsResponse {
  outputS3Uri: string;
  clinicalNoteGenerationSettings: ClinicalNoteGenerationSettingsResponse;
  medicalCodeGenerationSettings?: MedicalCodeGenerationSettingsResponse | undefined;
}
export type Uri = string;
export type PostStreamArtifactGenerationStatus =
  | "IN_PROGRESS"
  | "FAILED"
  | "COMPLETED"
  | "PENDING"
  | "SKIPPED"
  | (string & {});
export type ErrorMessage = string;
export interface ArtifactDetails {
  outputLocation?: string | undefined;
  status?: PostStreamArtifactGenerationStatus | undefined;
  failureReason?: string | undefined;
}
export interface ClinicalNoteGenerationResult {
  noteResult?: ArtifactDetails | undefined;
  transcriptResult?: ArtifactDetails | undefined;
  afterVisitSummaryResult?: ArtifactDetails | undefined;
}
export interface MedicalCodeGenerationResult {
  medicalCodesResult?: ArtifactDetails | undefined;
  jobId?: string | undefined;
}
export interface MedicalScribePostStreamActionsResult {
  clinicalNoteGenerationResult?: ClinicalNoteGenerationResult | undefined;
  medicalCodeGenerationResult?: MedicalCodeGenerationResult | undefined;
}
export type MedicalScribeStreamStatus =
  | "IN_PROGRESS"
  | "PAUSED"
  | "FAILED"
  | "COMPLETED"
  | (string & {});
export interface MedicalScribeListeningSessionDetails {
  sessionId?: string | undefined;
  domainId?: string | undefined;
  subscriptionId?: string | undefined;
  languageCode?: MedicalScribeLanguageCode | undefined;
  mediaSampleRateHertz?: number | undefined;
  mediaEncoding?: MedicalScribeMediaEncoding | undefined;
  channelDefinitions?: MedicalScribeChannelDefinition[] | undefined;
  postStreamActionSettings?: MedicalScribePostStreamActionSettingsResponse | undefined;
  postStreamActionResult?: MedicalScribePostStreamActionsResult | undefined;
  encounterContextProvided?: boolean | undefined;
  medicalCodingContextProvided?: boolean | undefined;
  streamStatus?: MedicalScribeStreamStatus | undefined;
  streamCreationTime?: Date | undefined;
  streamEndTime?: Date | undefined;
}
export interface GetMedicalScribeListeningSessionOutput {
  medicalScribeListeningSessionDetails?: MedicalScribeListeningSessionDetails | undefined;
}
export interface GetPatientInsightsJobRequest {
  domainId: string;
  jobId: string;
}
export type JobArn = string;
export interface InsightsOutput {
  uri: string;
}
export type Pronouns = "HE_HIM" | "SHE_HER" | "THEY_THEM" | (string & {});
export interface PatientInsightsPatientContext {
  patientId: redacted.Redacted<string>;
  dateOfBirth?: redacted.Redacted<string> | undefined;
  pronouns?: Pronouns | undefined;
}
export type InsightsType = "PRE_VISIT" | (string & {});
export interface InsightsContext {
  insightsType: InsightsType;
}
export interface PatientInsightsEncounterContext {
  encounterReason: redacted.Redacted<string>;
}
export type ProviderRole = "CLINICIAN" | (string & {});
export type Specialty = "PRIMARY_CARE" | (string & {});
export interface UserContext {
  role: ProviderRole;
  userId: redacted.Redacted<string>;
  specialty?: Specialty | undefined;
}
export interface FHIRServer {
  fhirEndpoint: string;
  oauthToken?: redacted.Redacted<string> | undefined;
}
export interface S3Source {
  uri: string;
}
export type S3Sources = S3Source[];
export interface InputDataConfig {
  fhirServer?: FHIRServer | undefined;
  s3Sources?: S3Source[] | undefined;
}
export interface OutputDataConfig {
  s3OutputPath: string;
}
export interface GetPatientInsightsJobResponse {
  jobId: string;
  jobArn: string;
  jobStatus: JobStatus;
  creationTime?: Date | undefined;
  updatedTime?: Date | undefined;
  insightsOutput?: InsightsOutput | undefined;
  statusDetails?: string | undefined;
  patientContext: PatientInsightsPatientContext;
  insightsContext: InsightsContext;
  encounterContext: PatientInsightsEncounterContext;
  userContext: UserContext;
  inputDataConfig: InputDataConfig;
  outputDataConfig: OutputDataConfig;
}
export interface GetSubscriptionInput {
  domainId: string;
  subscriptionId: string;
}
export interface GetSubscriptionOutput {
  subscription?: SubscriptionDescription | undefined;
}
export interface ListDatasetsInput {
  domainId: string;
  type?: DatasetType | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface DatasetSummary {
  arn: string;
  datasetId: string;
  name: string;
  type: DatasetType;
  status: DatasetStatus;
  statusDetails?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export type DatasetSummaryList = DatasetSummary[];
export interface ListDatasetsOutput {
  items: DatasetSummary[];
  nextToken?: string | undefined;
}
export interface ListDomainsInput {
  status?: DomainStatus | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface DomainSummary {
  domainId: string;
  arn: string;
  name: string;
  status: DomainStatus;
  createdAt: Date;
}
export type DomainSummaryList = DomainSummary[];
export interface ListDomainsOutput {
  domains: DomainSummary[];
  nextToken?: string | undefined;
}
export interface ListSubscriptionsInput {
  domainId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type SubscriptionList = SubscriptionDescription[];
export interface ListSubscriptionsOutput {
  subscriptions: SubscriptionDescription[];
  nextToken?: string | undefined;
}
export interface ListTagsForResourceInput {
  resourceArn: string;
}
export interface ListTagsForResourceOutput {
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface StartMedicalCodingJobRequest {
  domainId: string;
  text: redacted.Redacted<string>;
  patientContext?: MedicalCodesPatientContext | undefined;
  encounterContext?: MedicalCodesEncounterContext | undefined;
  outputDataConfig: MedicalCodingOutputDataConfig;
  datasetId?: string | undefined;
  clientToken?: string | undefined;
}
export interface StartMedicalCodingJobResponse {
  jobArn: string;
  jobId: string;
  creationTime?: Date | undefined;
}
export type AudioChunk = Uint8Array;
export interface MedicalScribeAudioEvent {
  audioChunk: Uint8Array;
}
export interface MedicalScribeBinaryAudioEvent {
  audioChunk: Uint8Array;
}
export type MedicalScribeSessionControlEventType = "END_OF_SESSION" | (string & {});
export interface MedicalScribeSessionControlEvent {
  type?: MedicalScribeSessionControlEventType | undefined;
}
export interface ManagedTemplate {
  templateType: ManagedNoteTemplate;
}
export type SensitiveSectionHeaderString = redacted.Redacted<string>;
export type SensitiveMarkdownString = redacted.Redacted<string>;
export interface TemplateSectionInstruction {
  sectionHeader: redacted.Redacted<string>;
  sectionInstruction: redacted.Redacted<string>;
}
export type TemplateInstructions = TemplateSectionInstruction[];
export interface AllBaseSections {}
export type BaseSectionName =
  | "CHIEF_COMPLAINT"
  | "HISTORY_OF_PRESENT_ILLNESS"
  | "REVIEW_OF_SYSTEMS"
  | "PAST_MEDICAL_HISTORY"
  | "PAST_FAMILY_HISTORY"
  | "PAST_SOCIAL_HISTORY"
  | "PHYSICAL_EXAMINATION"
  | "DIAGNOSTIC_TESTING"
  | "ASSESSMENT"
  | "PLAN"
  | "DATA"
  | "GOAL"
  | "PROGRESS"
  | "INTERVENTION"
  | "RESPONSE"
  | "SITUATION"
  | "BEHAVIOR"
  | "SUBJECTIVE"
  | "OBJECTIVE"
  | (string & {});
export type SectionNameList = BaseSectionName[];
export type BaseSectionSelection =
  | { allSections: AllBaseSections; sectionNames?: undefined }
  | { allSections?: undefined; sectionNames: BaseSectionName[] };
export interface CustomTemplate {
  templateType: CustomTemplateBase;
  templateInstructions?: TemplateSectionInstruction[] | undefined;
  baseSectionsToInclude?: BaseSectionSelection | undefined;
}
export type NoteTemplateSettings =
  | { managedTemplate: ManagedTemplate; customTemplate?: undefined }
  | { managedTemplate?: undefined; customTemplate: CustomTemplate };
export interface ClinicalNoteGenerationSettings {
  noteTemplateSettings: NoteTemplateSettings;
}
export interface MedicalCodeGenerationSettings {
  enabled: boolean;
}
export interface MedicalScribePostStreamActionSettings {
  outputS3Uri: string;
  clinicalNoteGenerationSettings: ClinicalNoteGenerationSettings;
  medicalCodeGenerationSettings?: MedicalCodeGenerationSettings | undefined;
}
export interface MedicalCodingContext {
  sex?: Sex | undefined;
  status?: PatientStatus | undefined;
  dateOfBirth?: redacted.Redacted<string> | undefined;
  encounterType?: EncounterType | undefined;
  encounterReason?: redacted.Redacted<string> | undefined;
  afterHours?: boolean | undefined;
  encounterDate?: redacted.Redacted<string> | undefined;
}
export interface EncounterContext {
  unstructuredContext?: redacted.Redacted<string> | undefined;
  medicalCodingContext?: MedicalCodingContext | undefined;
}
export interface MedicalScribeConfigurationEvent {
  postStreamActionSettings: MedicalScribePostStreamActionSettings;
  channelDefinitions?: MedicalScribeChannelDefinition[] | undefined;
  encounterContext?: EncounterContext | undefined;
}
export type MedicalScribeInputStream =
  | {
      audioEvent: MedicalScribeAudioEvent;
      binaryAudioEvent?: undefined;
      sessionControlEvent?: undefined;
      configurationEvent?: undefined;
    }
  | {
      audioEvent?: undefined;
      binaryAudioEvent: MedicalScribeBinaryAudioEvent;
      sessionControlEvent?: undefined;
      configurationEvent?: undefined;
    }
  | {
      audioEvent?: undefined;
      binaryAudioEvent?: undefined;
      sessionControlEvent: MedicalScribeSessionControlEvent;
      configurationEvent?: undefined;
    }
  | {
      audioEvent?: undefined;
      binaryAudioEvent?: undefined;
      sessionControlEvent?: undefined;
      configurationEvent: MedicalScribeConfigurationEvent;
    };
export interface StartMedicalScribeListeningSessionInput {
  sessionId: string;
  domainId: string;
  subscriptionId: string;
  languageCode: MedicalScribeLanguageCode;
  mediaSampleRateHertz: number;
  mediaEncoding: MedicalScribeMediaEncoding;
  inputStream?: stream.Stream<MedicalScribeInputStream, Error, never> | undefined;
}
export type RequestId = string;
export type AudioOffset = number;
export interface MedicalScribeTranscriptSegment {
  segmentId?: string | undefined;
  audioBeginOffset?: number | undefined;
  audioEndOffset?: number | undefined;
  isPartial?: boolean | undefined;
  channelId?: string | undefined;
  content?: string | undefined;
}
export interface MedicalScribeTranscriptEvent {
  transcriptSegment?: MedicalScribeTranscriptSegment | undefined;
}
export type PeriodontalToothNumber = number;
export type PeriodontalGrade = number;
export type PeriodontalSiteName = "DB" | "B" | "MB" | "DL" | "L" | "ML" | (string & {});
export type PeriodontalProbingDepthMillimeters = number;
export type PeriodontalRecessionMillimeters = number;
export interface PeriodontalSite {
  site: PeriodontalSiteName;
  probingDepth?: number | undefined;
  recession?: number | undefined;
  bleeding?: boolean | undefined;
  suppuration?: boolean | undefined;
}
export type PeriodontalSiteList = PeriodontalSite[];
export interface PeriodontalTooth {
  toothNumber: number;
  missing: boolean;
  mobility?: number | undefined;
  furcation?: number | undefined;
  sites?: PeriodontalSite[] | undefined;
}
export type PeriodontalToothList = PeriodontalTooth[];
export type PeriodontalReviewReason =
  | "SITE_NOT_CHARTED"
  | "VALUE_NOT_CHARTED"
  | "READING_COUNT_MISMATCH"
  | "LINE_UNCLEAR"
  | "TOOTH_UNCLEAR"
  | "MISSING_TOOTH_CONFLICT"
  | "MEASUREMENT_NOT_CHARTED"
  | "SESSION_ISSUE"
  | (string & {});
export type PeriodontalSiteNameList = PeriodontalSiteName[];
export interface PeriodontalReview {
  reason: PeriodontalReviewReason;
  toothNumber?: number | undefined;
  sites?: PeriodontalSiteName[] | undefined;
}
export type PeriodontalReviewList = PeriodontalReview[];
export interface MedicalScribePeriodontalChartEvent {
  snapshotVersion: number;
  teeth: PeriodontalTooth[];
  reviewItems?: PeriodontalReview[] | undefined;
}
export type ChecklistId = string;
export type ChecklistItemKey = redacted.Redacted<string>;
export type ChecklistItemStatus =
  | "DISCUSSED"
  | "PARTIALLY_DISCUSSED"
  | "NOT_DISCUSSED"
  | (string & {});
export interface ChecklistItem {
  itemKey: redacted.Redacted<string>;
  status: ChecklistItemStatus;
}
export type ChecklistItemList = ChecklistItem[];
export interface Checklist {
  checklistId: string;
  items: ChecklistItem[];
}
export type ChecklistList = Checklist[];
export interface MedicalScribeChecklistEvent {
  snapshotVersion: number;
  checklists: Checklist[];
}
export type MedicalScribeOutputStream =
  | {
      transcriptEvent: MedicalScribeTranscriptEvent;
      internalFailureException?: undefined;
      validationException?: undefined;
      periodontalChartEvent?: undefined;
      checklistEvent?: undefined;
    }
  | {
      transcriptEvent?: undefined;
      internalFailureException: InternalServerException;
      validationException?: undefined;
      periodontalChartEvent?: undefined;
      checklistEvent?: undefined;
    }
  | {
      transcriptEvent?: undefined;
      internalFailureException?: undefined;
      validationException: ValidationException;
      periodontalChartEvent?: undefined;
      checklistEvent?: undefined;
    }
  | {
      transcriptEvent?: undefined;
      internalFailureException?: undefined;
      validationException?: undefined;
      periodontalChartEvent: MedicalScribePeriodontalChartEvent;
      checklistEvent?: undefined;
    }
  | {
      transcriptEvent?: undefined;
      internalFailureException?: undefined;
      validationException?: undefined;
      periodontalChartEvent?: undefined;
      checklistEvent: MedicalScribeChecklistEvent;
    };
export interface StartMedicalScribeListeningSessionOutput {
  sessionId?: string | undefined;
  domainId?: string | undefined;
  subscriptionId?: string | undefined;
  requestId?: string | undefined;
  languageCode?: MedicalScribeLanguageCode | undefined;
  mediaSampleRateHertz?: number | undefined;
  mediaEncoding?: MedicalScribeMediaEncoding | undefined;
  responseStream?: stream.Stream<MedicalScribeOutputStream, Error, never> | undefined;
}
export interface StartPatientInsightsJobRequest {
  domainId: string;
  patientContext: PatientInsightsPatientContext;
  insightsContext: InsightsContext;
  encounterContext: PatientInsightsEncounterContext;
  userContext: UserContext;
  inputDataConfig: InputDataConfig;
  outputDataConfig: OutputDataConfig;
  clientToken?: string | undefined;
}
export interface StartPatientInsightsJobResponse {
  jobArn: string;
  jobId: string;
  creationTime?: Date | undefined;
}
export type ArtifactSourceId = string;
export type FeedbackArtifactType = "CLINICAL_DOC" | "MEDICAL_CODES" | (string & {});
export type FeedbackComments = redacted.Redacted<string>;
export type IdempotencyToken = string;
export interface SubmitFeedbackRequest {
  domainId: string;
  artifactSourceId: string;
  subscriptionId?: string | undefined;
  artifactType: FeedbackArtifactType;
  signedArtifactS3Uri: string;
  generatedArtifactS3Uri?: string | undefined;
  comments?: redacted.Redacted<string> | undefined;
  clientToken?: string | undefined;
}
export interface SubmitFeedbackResponse {}
export interface TagResourceInput {
  resourceArn: string;
  tags: { [key: string]: string | undefined };
}
export interface TagResourceResponse {}
export type TagKeyList = string[];
export interface UntagResourceInput {
  resourceArn: string;
  tagKeys: string[];
}
export interface UntagResourceResponse {}
export type ActivateSubscriptionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Activates a Subscription to enable billing for a user.
 */
export const activateSubscription: API.OperationMethod<
  ActivateSubscriptionInput & RegionInput,
  ActivateSubscriptionOutput,
  ActivateSubscriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c28, 0) as any as S.Schema<ActivateSubscriptionInput>,
  output: __S(960, __c30, 0) as any as S.Schema<ActivateSubscriptionOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ActivateSubscription",
  telemetry: TELEMETRY,
  span: "ActivateSubscription",
}));

export type CreateDatasetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a Dataset in a Domain and starts building it. A new dataset has the status CREATING. When it's ready to use, its status changes to ACTIVE, or to CREATE_FAILED if it fails to build. To check the status, call GetDataset.
 *
 * This operation is idempotent: if you retry a request with the same clientToken, it returns the dataset that the first request created.
 *
 * For a medical coding dataset, Amazon Connect Health uses the coded examples that are in the s3InputPath when you create the dataset, and writes evaluation scores to the s3OutputPath. Later changes to the s3InputPath don't change the dataset. To use this operation, you must have s3:GetObject and s3:ListBucket permissions for the input location and s3:PutObject permission for the output location, and kms:Decrypt and kms:GenerateDataKey permissions if you encrypt the locations with an AWS KMS key.
 *
 * Datasets are in preview release and are subject to change.
 */
export const createDataset: API.OperationMethod<
  CreateDatasetInput & RegionInput,
  CreateDatasetOutput,
  CreateDatasetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c31, 0) as any as S.Schema<CreateDatasetInput>,
  output: __S(993, __c31, 1) as any as S.Schema<CreateDatasetOutput>,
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
  operationName: "CreateDataset",
  telemetry: TELEMETRY,
  span: "CreateDataset",
}));

export type CreateDomainError = ServiceQuotaExceededException | CommonErrors;
/**
 * Creates a new Domain for managing HealthAgent resources.
 */
export const createDomain: API.OperationMethod<
  CreateDomainInput & RegionInput,
  CreateDomainOutput,
  CreateDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1057, __c33, 1) as any as S.Schema<CreateDomainInput>,
  output: __S(1058, __c33, 2) as any as S.Schema<CreateDomainOutput>,
  errors: [ServiceQuotaExceededException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDomain",
  telemetry: TELEMETRY,
  span: "CreateDomain",
}));

export type CreateSubscriptionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new Subscription within a Domain for billing and user management.
 */
export const createSubscription: API.OperationMethod<
  CreateSubscriptionInput & RegionInput,
  CreateSubscriptionOutput,
  CreateSubscriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<CreateSubscriptionInput>,
  output: __S(928, __c29, 0) as any as S.Schema<CreateSubscriptionOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateSubscription",
  telemetry: TELEMETRY,
  span: "CreateSubscription",
}));

export type DeactivateSubscriptionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deactivates a Subscription to stop billing for a user.
 */
export const deactivateSubscription: API.OperationMethod<
  DeactivateSubscriptionInput & RegionInput,
  DeactivateSubscriptionOutput,
  DeactivateSubscriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c1, 0) as any as S.Schema<DeactivateSubscriptionInput>,
  output: __S(960, __c30, 0) as any as S.Schema<DeactivateSubscriptionOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeactivateSubscription",
  telemetry: TELEMETRY,
  span: "DeactivateSubscription",
}));

export type DeleteDatasetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts deleting a Dataset and the resources that Amazon Connect Health built for it. You can delete a dataset whose status is ACTIVE, CREATE_FAILED, or DELETE_FAILED. The dataset moves to DELETING, and then to DELETED. If the delete fails, the dataset moves to DELETE_FAILED, and you can call DeleteDataset again.
 *
 * Medical coding jobs that already use the dataset finish. Amazon Connect Health rejects new requests that specify the dataset.
 *
 * Datasets are in preview release and are subject to change.
 */
export const deleteDataset: API.OperationMethod<
  DeleteDatasetInput & RegionInput,
  DeleteDatasetOutput,
  DeleteDatasetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c2, 0) as any as S.Schema<DeleteDatasetInput>,
  output: __S(65, __c2, 1) as any as S.Schema<DeleteDatasetOutput>,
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
  operationName: "DeleteDataset",
  telemetry: TELEMETRY,
  span: "DeleteDataset",
}));

export type DeleteDomainError = ResourceNotFoundException | CommonErrors;
/**
 * Deletes a Domain and all associated resources.
 */
export const deleteDomain: API.OperationMethod<
  DeleteDomainInput & RegionInput,
  DeleteDomainOutput,
  DeleteDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c3, 0) as any as S.Schema<DeleteDomainInput>,
  output: __S(97, __c3, 1) as any as S.Schema<DeleteDomainOutput>,
  errors: [ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDomain",
  telemetry: TELEMETRY,
  span: "DeleteDomain",
}));

export type GetDatasetError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a Dataset, including its status and, after it is built, its results. A dataset whose status is DELETED returns ResourceNotFoundException.
 *
 * Datasets are in preview release and are subject to change.
 */
export const getDataset: API.OperationMethod<
  GetDatasetInput & RegionInput,
  GetDatasetOutput,
  GetDatasetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c4, 0) as any as S.Schema<GetDatasetInput>,
  output: __S(131, __c4, 3) as any as S.Schema<GetDatasetOutput>,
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
  operationName: "GetDataset",
  telemetry: TELEMETRY,
  span: "GetDataset",
}));

export type GetDomainError = ResourceNotFoundException | CommonErrors;
/**
 * Retrieves information about a Domain.
 */
export const getDomain: API.OperationMethod<
  GetDomainInput & RegionInput,
  GetDomainOutput,
  GetDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c5, 0) as any as S.Schema<GetDomainInput>,
  output: __S(161, __c5, 1) as any as S.Schema<GetDomainOutput>,
  errors: [ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDomain",
  telemetry: TELEMETRY,
  span: "GetDomain",
}));

export type GetMedicalCodingJobError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a medical coding job, including its status and, when it succeeds, the location of its results.
 *
 * Medical coding jobs are in preview release and are subject to change.
 */
export const getMedicalCodingJob: API.OperationMethod<
  GetMedicalCodingJobRequest & RegionInput,
  GetMedicalCodingJobResponse,
  GetMedicalCodingJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c6, 0) as any as S.Schema<GetMedicalCodingJobRequest>,
  output: __S(193, __c6, 1) as any as S.Schema<GetMedicalCodingJobResponse>,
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
  operationName: "GetMedicalCodingJob",
  endpointHostPrefix: "runtime.",
  telemetry: TELEMETRY,
  span: "GetMedicalCodingJob",
}));

export type GetMedicalScribeListeningSessionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves details about an existing Medical Scribe listening session
 */
export const getMedicalScribeListeningSession: API.OperationMethod<
  GetMedicalScribeListeningSessionInput & RegionInput,
  GetMedicalScribeListeningSessionOutput,
  GetMedicalScribeListeningSessionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(320, __c10, 0) as any as S.Schema<GetMedicalScribeListeningSessionInput>,
  output: __S(331, __c10, 11) as any as S.Schema<GetMedicalScribeListeningSessionOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetMedicalScribeListeningSession",
  endpointHostPrefix: "streaming.",
  telemetry: TELEMETRY,
  span: "GetMedicalScribeListeningSession",
}));

export type GetPatientInsightsJobError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Get details of a started patient insights job.
 */
export const getPatientInsightsJob: API.OperationMethod<
  GetPatientInsightsJobRequest & RegionInput,
  GetPatientInsightsJobResponse,
  GetPatientInsightsJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c12, 0) as any as S.Schema<GetPatientInsightsJobRequest>,
  output: __S(385, __c12, 1) as any as S.Schema<GetPatientInsightsJobResponse>,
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
  operationName: "GetPatientInsightsJob",
  endpointHostPrefix: "runtime.",
  telemetry: TELEMETRY,
  span: "GetPatientInsightsJob",
}));

export type GetSubscriptionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a Subscription.
 */
export const getSubscription: API.OperationMethod<
  GetSubscriptionInput & RegionInput,
  GetSubscriptionOutput,
  GetSubscriptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c14, 0) as any as S.Schema<GetSubscriptionInput>,
  output: __S(960, __c30, 0) as any as S.Schema<GetSubscriptionOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSubscription",
  telemetry: TELEMETRY,
  span: "GetSubscription",
}));

export type ListDatasetsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the Datasets in a Domain. You can list only the datasets of one type. The operation doesn't return datasets whose status is DELETED, and the order of the results isn't specified. We recommend using pagination to ensure that the operation returns quickly and successfully.
 *
 * Datasets are in preview release and are subject to change.
 */
export const listDatasets: API.PaginatedOperationMethod<
  ListDatasetsInput & RegionInput,
  ListDatasetsOutput,
  ListDatasetsError,
  Credentials | HttpClient.HttpClient,
  DatasetSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(480, __c15, 0) as any as S.Schema<ListDatasetsInput>,
  output: __S(483, __c15, 3) as any as S.Schema<ListDatasetsOutput>,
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
  operationName: "ListDatasets",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDatasets",
})) as any;

export type ListDomainsError = CommonErrors;
/**
 * Lists Domains for a given account.
 */
export const listDomains: API.PaginatedOperationMethod<
  ListDomainsInput & RegionInput,
  ListDomainsOutput,
  ListDomainsError,
  Credentials | HttpClient.HttpClient,
  DomainSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(512, __c16, 0) as any as S.Schema<ListDomainsInput>,
  output: __S(515, __c16, 3) as any as S.Schema<ListDomainsOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDomains",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "domains",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDomains",
})) as any;

export type ListSubscriptionsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists all Subscriptions within a Domain.
 */
export const listSubscriptions: API.PaginatedOperationMethod<
  ListSubscriptionsInput & RegionInput,
  ListSubscriptionsOutput,
  ListSubscriptionsError,
  Credentials | HttpClient.HttpClient,
  SubscriptionDescription
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(544, __c17, 0) as any as S.Schema<ListSubscriptionsInput>,
  output: __S(546, __c17, 2) as any as S.Schema<ListSubscriptionsOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSubscriptions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "subscriptions",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSubscriptions",
})) as any;

export type ListTagsForResourceError = CommonErrors;
/**
 * Lists the tags associated with the specified resource
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceInput & RegionInput,
  ListTagsForResourceOutput,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(576, __c18, 0) as any as S.Schema<ListTagsForResourceInput>,
  output: __S(577, __c18, 1) as any as S.Schema<ListTagsForResourceOutput>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type StartMedicalCodingJobError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts an asynchronous job that generates medical codes (ICD-10 and CPT) for clinical text. Call GetMedicalCodingJob to check the status of the job. When the job succeeds, Amazon Connect Health writes the results to the output Amazon S3 location.
 *
 * To tailor the codes to your organization, specify an ACTIVE medical coding dataset in the Domain. If you don't specify a dataset, the job uses the general medical coding knowledge base.
 *
 * Medical coding jobs are in preview release and are subject to change.
 */
export const startMedicalCodingJob: API.OperationMethod<
  StartMedicalCodingJobRequest & RegionInput,
  StartMedicalCodingJobResponse,
  StartMedicalCodingJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c19, 0) as any as S.Schema<StartMedicalCodingJobRequest>,
  output: __S(640, __c20, 0) as any as S.Schema<StartMedicalCodingJobResponse>,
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
  operationName: "StartMedicalCodingJob",
  endpointHostPrefix: "runtime.",
  telemetry: TELEMETRY,
  span: "StartMedicalCodingJob",
}));

export type StartMedicalScribeListeningSessionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a new Medical Scribe listening session for real-time audio transcription
 */
export const startMedicalScribeListeningSession: API.OperationMethod<
  StartMedicalScribeListeningSessionInput & RegionInput,
  StartMedicalScribeListeningSessionOutput,
  StartMedicalScribeListeningSessionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(689, __c21, 17) as any as S.Schema<StartMedicalScribeListeningSessionInput>,
  output: __S(705, __c22, 1) as any as S.Schema<StartMedicalScribeListeningSessionOutput>,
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
  operationName: "StartMedicalScribeListeningSession",
  endpointHostPrefix: "streaming.",
  telemetry: TELEMETRY,
  span: "StartMedicalScribeListeningSession",
}));

export type StartPatientInsightsJobError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a new patient insights job.
 */
export const startPatientInsightsJob: API.OperationMethod<
  StartPatientInsightsJobRequest & RegionInput,
  StartPatientInsightsJobResponse,
  StartPatientInsightsJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c24, 0) as any as S.Schema<StartPatientInsightsJobRequest>,
  output: __S(640, __c20, 0) as any as S.Schema<StartPatientInsightsJobResponse>,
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
  operationName: "StartPatientInsightsJob",
  endpointHostPrefix: "runtime.",
  telemetry: TELEMETRY,
  span: "StartPatientInsightsJob",
}));

export type SubmitFeedbackError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Submits feedback on a clinical document or a set of medical codes that Amazon Connect Health generated.
 */
export const submitFeedback: API.OperationMethod<
  SubmitFeedbackRequest & RegionInput,
  SubmitFeedbackResponse,
  SubmitFeedbackError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c25, 0) as any as S.Schema<SubmitFeedbackRequest>,
  output: __S(736, __c23, 0) as any as S.Schema<SubmitFeedbackResponse>,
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
  operationName: "SubmitFeedback",
  endpointHostPrefix: "runtime.",
  telemetry: TELEMETRY,
  span: "SubmitFeedback",
}));

export type TagResourceError = CommonErrors;
/**
 * Associates the specified tags with the specified resource
 */
export const tagResource: API.OperationMethod<
  TagResourceInput & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(832, __c26, 0) as any as S.Schema<TagResourceInput>,
  output: __S(736, __c23, 0) as any as S.Schema<TagResourceResponse>,
  errors: [],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError = CommonErrors;
/**
 * Removes the specified tags from the specified resource
 */
export const untagResource: API.OperationMethod<
  UntagResourceInput & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(865, __c27, 1) as any as S.Schema<UntagResourceInput>,
  output: __S(736, __c23, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [],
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
        S.Struct({ domainId: S.String.pipe(T.HttpLabel("domainId")) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/domains/{domainId}/subscriptions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateSubscriptionInput" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String.pipe(T.HttpLabel("domainId")),
          subscriptionId: S.String.pipe(T.HttpLabel("subscriptionId")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/domains/{domainId}/subscriptions/{subscriptionId}/deactivate",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeactivateSubscriptionInput" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String.pipe(T.HttpLabel("domainId")),
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/domains/{domainId}/datasets/{datasetId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDatasetInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ arn: S.String, datasetId: S.String, status: S.String }),
      ).annotate({ identifier: "DeleteDatasetOutput" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ domainId: S.String.pipe(T.HttpLabel("domainId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/domain/{domainId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDomainInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ domainId: S.String, arn: S.String, status: S.String }),
      ).annotate({ identifier: "DeleteDomainOutput" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String.pipe(T.HttpLabel("domainId")),
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/domains/{domainId}/datasets/{datasetId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDatasetInput" });
    case 1:
      return S.suspend(() => S.Struct({ evaluationS3Uri: S.optional(S.String) })).annotate({
        identifier: "MedicalCodingDatasetArtifacts",
      });
    case 2:
      return S.Union([/*@__PURE__*/ S.Struct({ medicalCoding: __S(129, __c4, 1) })]);
    case 3:
      return S.suspend(() =>
        S.Struct({
          arn: S.String,
          datasetId: S.String,
          name: S.String,
          type: S.String,
          config: __S(1025, __c32, 1),
          status: S.String,
          statusDetails: S.optional(S.String),
          artifacts: S.optional(__S(130, __c4, 2)),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "GetDatasetOutput" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ domainId: S.String.pipe(T.HttpLabel("domainId")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/domain/{domainId}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetDomainInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String,
          arn: S.String,
          name: S.String,
          kmsKeyArn: S.optional(S.String),
          encryptionContext: S.optional(__S(1088, __c34, 0)),
          status: S.String,
          webAppUrl: S.optional(S.String),
          webAppConfiguration: S.optional(__S(1089, __c34, 1)),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          tags: S.optional(__S(1120, __c35, 0)),
        }),
      ).annotate({ identifier: "GetDomainOutput" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String.pipe(T.HttpLabel("domainId")),
          jobId: S.String.pipe(T.HttpLabel("jobId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/domain/{domainId}/medical-coding-job/{jobId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetMedicalCodingJobRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          jobId: S.String,
          jobArn: S.String,
          jobStatus: S.String,
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          text: SensitiveString,
          patientContext: S.optional(__S(288, __c9, 0)),
          encounterContext: S.optional(__S(289, __c9, 1)),
          outputDataConfig: __S(224, __c7, 0),
          datasetId: S.optional(S.String),
          medicalCodingOutput: S.optional(__S(256, __c8, 0)),
          statusDetails: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetMedicalCodingJobResponse" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ s3OutputPath: S.String })).annotate({
        identifier: "MedicalCodingOutputDataConfig",
      });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ uri: S.String })).annotate({
        identifier: "MedicalCodingOutput",
      });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sex: S.optional(S.String),
          status: S.optional(S.String),
          dateOfBirth: S.optional(SensitiveString),
          insurance: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "MedicalCodesPatientContext" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          encounterType: S.optional(S.String),
          encounterReason: S.optional(SensitiveString),
          afterHours: S.optional(S.Boolean),
          encounterDate: S.optional(SensitiveString),
          encounterDurationMinutes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "MedicalCodesEncounterContext" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sessionId: S.String.pipe(T.HttpLabel("sessionId")),
          domainId: S.String.pipe(T.HttpLabel("domainId")),
          subscriptionId: S.String.pipe(T.HttpLabel("subscriptionId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/medical-scribe-stream/domain/{domainId}/subscription/{subscriptionId}/session/{sessionId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetMedicalScribeListeningSessionInput" });
    case 1:
      return S.suspend(() => S.Struct({ templateType: S.optional(S.String) })).annotate({
        identifier: "ManagedTemplateResponse",
      });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ managedTemplate: __S(321, __c10, 1) }),
        /*@__PURE__*/ S.Struct({ customTemplate: __S(321, __c10, 1) }),
      ]);
    case 3:
      return S.suspend(() =>
        S.Struct({ noteTemplateSettings: S.optional(__S(322, __c10, 2)) }),
      ).annotate({ identifier: "ClinicalNoteGenerationSettingsResponse" });
    case 4:
      return S.suspend(() => S.Struct({ enabled: S.optional(S.Boolean) })).annotate({
        identifier: "MedicalCodeGenerationSettingsResponse",
      });
    case 5:
      return S.suspend(() =>
        S.Struct({
          outputS3Uri: S.String,
          clinicalNoteGenerationSettings: __S(323, __c10, 3),
          medicalCodeGenerationSettings: S.optional(__S(324, __c10, 4)),
        }),
      ).annotate({ identifier: "MedicalScribePostStreamActionSettingsResponse" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          outputLocation: S.optional(S.String),
          status: S.optional(S.String),
          failureReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "ArtifactDetails" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          noteResult: S.optional(__S(326, __c10, 6)),
          transcriptResult: S.optional(__S(326, __c10, 6)),
          afterVisitSummaryResult: S.optional(__S(326, __c10, 6)),
        }),
      ).annotate({ identifier: "ClinicalNoteGenerationResult" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          medicalCodesResult: S.optional(__S(326, __c10, 6)),
          jobId: S.optional(S.String),
        }),
      ).annotate({ identifier: "MedicalCodeGenerationResult" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          clinicalNoteGenerationResult: S.optional(__S(327, __c10, 7)),
          medicalCodeGenerationResult: S.optional(__S(328, __c10, 8)),
        }),
      ).annotate({ identifier: "MedicalScribePostStreamActionsResult" });
    case 10:
      return S.suspend(() =>
        S.Struct({
          sessionId: S.optional(S.String),
          domainId: S.optional(S.String),
          subscriptionId: S.optional(S.String),
          languageCode: S.optional(S.String),
          mediaSampleRateHertz: S.optional(S.Number),
          mediaEncoding: S.optional(S.String),
          channelDefinitions: S.optional(__S(353, __c11, 1)),
          postStreamActionSettings: S.optional(__S(325, __c10, 5)),
          postStreamActionResult: S.optional(__S(329, __c10, 9)),
          encounterContextProvided: S.optional(S.Boolean),
          medicalCodingContextProvided: S.optional(S.Boolean),
          streamStatus: S.optional(S.String),
          streamCreationTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          streamEndTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "MedicalScribeListeningSessionDetails" });
    case 11:
      return S.suspend(() =>
        S.Struct({ medicalScribeListeningSessionDetails: S.optional(__S(330, __c10, 10)) }),
      ).annotate({ identifier: "GetMedicalScribeListeningSessionOutput" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ channelId: S.Number, participantRole: S.String })).annotate(
        { identifier: "MedicalScribeChannelDefinition" },
      );
    case 1:
      return S.Array(__S(352, __c11, 0));
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String.pipe(T.HttpLabel("domainId")),
          jobId: S.String.pipe(T.HttpLabel("jobId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/domain/{domainId}/patient-insights-job/{jobId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPatientInsightsJobRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          jobId: S.String,
          jobArn: S.String,
          jobStatus: S.String,
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          insightsOutput: S.optional(__S(256, __c8, 0)),
          statusDetails: S.optional(S.String),
          patientContext: __S(416, __c13, 0),
          insightsContext: __S(417, __c13, 1),
          encounterContext: __S(418, __c13, 2),
          userContext: __S(419, __c13, 3),
          inputDataConfig: __S(422, __c13, 6),
          outputDataConfig: __S(224, __c7, 0),
        }),
      ).annotate({ identifier: "GetPatientInsightsJobResponse" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          patientId: SensitiveString,
          dateOfBirth: S.optional(SensitiveString),
          pronouns: S.optional(S.String),
        }),
      ).annotate({ identifier: "PatientInsightsPatientContext" });
    case 1:
      return S.suspend(() => S.Struct({ insightsType: S.String })).annotate({
        identifier: "InsightsContext",
      });
    case 2:
      return S.suspend(() => S.Struct({ encounterReason: SensitiveString })).annotate({
        identifier: "PatientInsightsEncounterContext",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({ role: S.String, userId: SensitiveString, specialty: S.optional(S.String) }),
      ).annotate({ identifier: "UserContext" });
    case 4:
      return S.suspend(() =>
        S.Struct({ fhirEndpoint: S.String, oauthToken: S.optional(SensitiveString) }),
      ).annotate({ identifier: "FHIRServer" });
    case 5:
      return S.Array(__S(256, __c8, 0));
    case 6:
      return S.suspend(() =>
        S.Struct({
          fhirServer: S.optional(__S(420, __c13, 4)),
          s3Sources: S.optional(__S(421, __c13, 5)),
        }),
      ).annotate({ identifier: "InputDataConfig" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String.pipe(T.HttpLabel("domainId")),
          subscriptionId: S.String.pipe(T.HttpLabel("subscriptionId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/domains/{domainId}/subscriptions/{subscriptionId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSubscriptionInput" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String.pipe(T.HttpLabel("domainId")),
          type: S.optional(S.String).pipe(T.HttpQuery("type")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/domains/{domainId}/datasets" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDatasetsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.String,
          datasetId: S.String,
          name: S.String,
          type: S.String,
          status: S.String,
          statusDetails: S.optional(S.String),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "DatasetSummary" });
    case 2:
      return S.Array(__S(481, __c15, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(482, __c15, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDatasetsOutput" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          status: S.optional(S.String).pipe(T.HttpQuery("status")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/domain" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListDomainsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String,
          arn: S.String,
          name: S.String,
          status: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "DomainSummary" });
    case 2:
      return S.Array(__S(513, __c16, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ domains: __S(514, __c16, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDomainsOutput" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String.pipe(T.HttpLabel("domainId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/domains/{domainId}/subscriptions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListSubscriptionsInput" });
    case 1:
      return S.Array(__S(928, __c29, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ subscriptions: __S(545, __c17, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListSubscriptionsOutput" });
  }
}
function __c18(j: number): any {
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
      ).annotate({ identifier: "ListTagsForResourceInput" });
    case 1:
      return S.suspend(() => S.Struct({ tags: S.optional(__S(1120, __c35, 0)) })).annotate({
        identifier: "ListTagsForResourceOutput",
      });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String.pipe(T.HttpLabel("domainId")),
          text: SensitiveString,
          patientContext: S.optional(__S(288, __c9, 0)),
          encounterContext: S.optional(__S(289, __c9, 1)),
          outputDataConfig: __S(224, __c7, 0),
          datasetId: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/domain/{domainId}/medical-coding-job" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartMedicalCodingJobRequest" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          jobArn: S.String,
          jobId: S.String,
          creationTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "StartMedicalCodingJobResponse" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ audioChunk: T.Blob })).annotate({
        identifier: "MedicalScribeAudioEvent",
      });
    case 1:
      return S.suspend(() => S.Struct({ audioChunk: T.Blob.pipe(T.EventPayload()) })).annotate({
        identifier: "MedicalScribeBinaryAudioEvent",
      });
    case 2:
      return S.suspend(() => S.Struct({ type: S.optional(S.String) })).annotate({
        identifier: "MedicalScribeSessionControlEvent",
      });
    case 3:
      return S.suspend(() => S.Struct({ templateType: S.String })).annotate({
        identifier: "ManagedTemplate",
      });
    case 4:
      return S.suspend(() =>
        S.Struct({ sectionHeader: SensitiveString, sectionInstruction: SensitiveString }),
      ).annotate({ identifier: "TemplateSectionInstruction" });
    case 5:
      return S.Array(__S(676, __c21, 4));
    case 6:
      return S.Array(S.String);
    case 7:
      return S.Union([
        /*@__PURE__*/ S.Struct({ allSections: __S(736, __c23, 0) }),
        /*@__PURE__*/ S.Struct({ sectionNames: __S(678, __c21, 6) }),
      ]);
    case 8:
      return S.suspend(() =>
        S.Struct({
          templateType: S.String,
          templateInstructions: S.optional(__S(677, __c21, 5)),
          baseSectionsToInclude: S.optional(__S(679, __c21, 7)),
        }),
      ).annotate({ identifier: "CustomTemplate" });
    case 9:
      return S.Union([
        /*@__PURE__*/ S.Struct({ managedTemplate: __S(675, __c21, 3) }),
        /*@__PURE__*/ S.Struct({ customTemplate: __S(680, __c21, 8) }),
      ]);
    case 10:
      return S.suspend(() => S.Struct({ noteTemplateSettings: __S(681, __c21, 9) })).annotate({
        identifier: "ClinicalNoteGenerationSettings",
      });
    case 11:
      return S.suspend(() => S.Struct({ enabled: S.Boolean })).annotate({
        identifier: "MedicalCodeGenerationSettings",
      });
    case 12:
      return S.suspend(() =>
        S.Struct({
          outputS3Uri: S.String,
          clinicalNoteGenerationSettings: __S(682, __c21, 10),
          medicalCodeGenerationSettings: S.optional(__S(683, __c21, 11)),
        }),
      ).annotate({ identifier: "MedicalScribePostStreamActionSettings" });
    case 13:
      return S.suspend(() =>
        S.Struct({
          sex: S.optional(S.String),
          status: S.optional(S.String),
          dateOfBirth: S.optional(SensitiveString),
          encounterType: S.optional(S.String),
          encounterReason: S.optional(SensitiveString),
          afterHours: S.optional(S.Boolean),
          encounterDate: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "MedicalCodingContext" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          unstructuredContext: S.optional(SensitiveString),
          medicalCodingContext: S.optional(__S(685, __c21, 13)),
        }),
      ).annotate({ identifier: "EncounterContext" });
    case 15:
      return S.suspend(() =>
        S.Struct({
          postStreamActionSettings: __S(684, __c21, 12),
          channelDefinitions: S.optional(__S(353, __c11, 1)),
          encounterContext: S.optional(__S(686, __c21, 14)),
        }),
      ).annotate({ identifier: "MedicalScribeConfigurationEvent" });
    case 16:
      return T.InputEventStream(
        /*@__PURE__*/ S.Union([
          /*@__PURE__*/ S.Struct({ audioEvent: __S(672, __c21, 0) }),
          /*@__PURE__*/ S.Struct({ binaryAudioEvent: __S(673, __c21, 1) }),
          /*@__PURE__*/ S.Struct({ sessionControlEvent: __S(674, __c21, 2) }),
          /*@__PURE__*/ S.Struct({ configurationEvent: __S(687, __c21, 15) }),
        ]),
      );
    case 17:
      return S.suspend(() =>
        S.Struct({
          sessionId: S.String.pipe(T.HttpHeader("x-amzn-medscribe-session-id")),
          domainId: S.String.pipe(T.HttpHeader("x-amzn-medscribe-domain-id")),
          subscriptionId: S.String.pipe(T.HttpHeader("x-amzn-medscribe-subscription-id")),
          languageCode: S.String.pipe(T.HttpHeader("x-amzn-medscribe-language-code")),
          mediaSampleRateHertz: S.Number.pipe(T.HttpHeader("x-amzn-medscribe-sample-rate")),
          mediaEncoding: S.String.pipe(T.HttpHeader("x-amzn-medscribe-media-encoding")),
          inputStream: S.optional(__S(688, __c21, 16)).pipe(T.HttpPayload()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/medical-scribe-stream/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartMedicalScribeListeningSessionInput" });
    case 18:
      return S.suspend(() =>
        S.Struct({
          segmentId: S.optional(S.String),
          audioBeginOffset: S.optional(S.Number),
          audioEndOffset: S.optional(S.Number),
          isPartial: S.optional(S.Boolean),
          channelId: S.optional(S.String),
          content: S.optional(S.String),
        }),
      ).annotate({ identifier: "MedicalScribeTranscriptSegment" });
    case 19:
      return S.suspend(() =>
        S.Struct({ transcriptSegment: S.optional(__S(690, __c21, 18)) }),
      ).annotate({ identifier: "MedicalScribeTranscriptEvent" });
    case 20:
      return S.suspend(() =>
        S.Struct({
          site: S.String,
          probingDepth: S.optional(S.Number),
          recession: S.optional(S.Number),
          bleeding: S.optional(S.Boolean),
          suppuration: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "PeriodontalSite" });
    case 21:
      return S.Array(__S(692, __c21, 20));
    case 22:
      return S.suspend(() =>
        S.Struct({
          toothNumber: S.Number,
          missing: S.Boolean,
          mobility: S.optional(S.Number),
          furcation: S.optional(S.Number),
          sites: S.optional(__S(693, __c21, 21)),
        }),
      ).annotate({ identifier: "PeriodontalTooth" });
    case 23:
      return S.Array(__S(694, __c21, 22));
    case 24:
      return S.suspend(() =>
        S.Struct({
          reason: S.String,
          toothNumber: S.optional(S.Number),
          sites: S.optional(__S(678, __c21, 6)),
        }),
      ).annotate({ identifier: "PeriodontalReview" });
    case 25:
      return S.Array(__S(696, __c21, 24));
    case 26:
      return S.suspend(() =>
        S.Struct({
          snapshotVersion: S.Number,
          teeth: __S(695, __c21, 23),
          reviewItems: S.optional(__S(697, __c21, 25)),
        }),
      ).annotate({ identifier: "MedicalScribePeriodontalChartEvent" });
    case 27:
      return S.suspend(() => S.Struct({ itemKey: SensitiveString, status: S.String })).annotate({
        identifier: "ChecklistItem",
      });
    case 28:
      return S.Array(__S(699, __c21, 27));
    case 29:
      return S.suspend(() =>
        S.Struct({ checklistId: S.String, items: __S(700, __c21, 28) }),
      ).annotate({ identifier: "Checklist" });
    case 30:
      return S.Array(__S(701, __c21, 29));
    case 31:
      return S.suspend(() =>
        S.Struct({ snapshotVersion: S.Number, checklists: __S(702, __c21, 30) }),
      ).annotate({ identifier: "MedicalScribeChecklistEvent" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return T.EventStream(
        /*@__PURE__*/ S.Union([
          /*@__PURE__*/ S.Struct({ transcriptEvent: __S(691, __c21, 19) }),
          /*@__PURE__*/ S.Struct({
            internalFailureException: /*@__PURE__*/ S.suspend(
              () => InternalServerException,
            ).annotate({ identifier: "InternalServerException" }),
          }),
          /*@__PURE__*/ S.Struct({
            validationException: /*@__PURE__*/ S.suspend(() => ValidationException).annotate({
              identifier: "ValidationException",
            }),
          }),
          /*@__PURE__*/ S.Struct({ periodontalChartEvent: __S(698, __c21, 26) }),
          /*@__PURE__*/ S.Struct({ checklistEvent: __S(703, __c21, 31) }),
        ]),
      );
    case 1:
      return S.suspend(() =>
        S.Struct({
          sessionId: S.optional(S.String).pipe(T.HttpHeader("x-amzn-medscribe-session-id")),
          domainId: S.optional(S.String).pipe(T.HttpHeader("x-amzn-medscribe-domain-id")),
          subscriptionId: S.optional(S.String).pipe(
            T.HttpHeader("x-amzn-medscribe-subscription-id"),
          ),
          requestId: S.optional(S.String).pipe(T.HttpHeader("x-amzn-request-id")),
          languageCode: S.optional(S.String).pipe(T.HttpHeader("x-amzn-medscribe-language-code")),
          mediaSampleRateHertz: S.optional(S.Number).pipe(
            T.HttpHeader("x-amzn-medscribe-sample-rate"),
          ),
          mediaEncoding: S.optional(S.String).pipe(T.HttpHeader("x-amzn-medscribe-media-encoding")),
          responseStream: S.optional(__S(704, __c22, 0)).pipe(T.HttpPayload()),
        }),
      ).annotate({ identifier: "StartMedicalScribeListeningSessionOutput" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "AllBaseSections" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String.pipe(T.HttpLabel("domainId")),
          patientContext: __S(416, __c13, 0),
          insightsContext: __S(417, __c13, 1),
          encounterContext: __S(418, __c13, 2),
          userContext: __S(419, __c13, 3),
          inputDataConfig: __S(422, __c13, 6),
          outputDataConfig: __S(224, __c7, 0),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/domain/{domainId}/patient-insights-job" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartPatientInsightsJobRequest" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String.pipe(T.HttpLabel("domainId")),
          artifactSourceId: S.String,
          subscriptionId: S.optional(S.String),
          artifactType: S.String,
          signedArtifactS3Uri: S.String,
          generatedArtifactS3Uri: S.optional(S.String),
          comments: S.optional(SensitiveString),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/domain/{domainId}/feedback" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SubmitFeedbackRequest" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tags: __S(1120, __c35, 0),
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
      ).annotate({ identifier: "TagResourceInput" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tagKeys: __S(864, __c27, 0).pipe(T.HttpQuery("tagKeys")),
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
      ).annotate({ identifier: "UntagResourceInput" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String.pipe(T.HttpLabel("domainId")),
          subscriptionId: S.String.pipe(T.HttpLabel("subscriptionId")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/domains/{domainId}/subscriptions/{subscriptionId}/activate",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ActivateSubscriptionInput" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String,
          subscriptionId: S.String,
          arn: S.String,
          status: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lastUpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          activatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          deactivatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "SubscriptionDescription" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ subscription: S.optional(__S(928, __c29, 0)) })).annotate({
        identifier: "ActivateSubscriptionOutput",
      });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String.pipe(T.HttpLabel("domainId")),
          name: S.String,
          config: __S(1025, __c32, 1),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/domains/{domainId}/datasets" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDatasetInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.String,
          datasetId: S.String,
          type: S.String,
          status: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CreateDatasetOutput" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ s3InputPath: S.String, s3OutputPath: S.String })).annotate({
        identifier: "MedicalCodingDatasetConfig",
      });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ medicalCoding: __S(1024, __c32, 0) })]);
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ehrRole: S.String, idcInstanceId: S.String, idcRegion: S.String }),
      ).annotate({ identifier: "CreateWebAppConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          kmsKeyArn: S.optional(S.String),
          webAppSetupConfiguration: S.optional(__S(1056, __c33, 0)),
          tags: S.optional(__S(1120, __c35, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/domain" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDomainInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          domainId: S.String,
          arn: S.String,
          name: S.String,
          kmsKeyArn: S.optional(S.String),
          encryptionContext: S.optional(__S(1088, __c34, 0)),
          status: S.String,
          webAppUrl: S.optional(S.String),
          webAppConfiguration: S.optional(__S(1089, __c34, 1)),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CreateDomainOutput" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ encryptionType: S.String, kmsKeyArn: S.optional(S.String) }),
      ).annotate({ identifier: "EncryptionContext" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ehrRole: S.String, idcApplicationId: S.String, idcRegion: S.String }),
      ).annotate({ identifier: "WebAppConfiguration" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
