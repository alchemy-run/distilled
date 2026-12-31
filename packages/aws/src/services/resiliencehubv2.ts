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
  sdkId: "resiliencehubv2",
  serviceShapeName: "NGRHServiceCore",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "resiliencehub" });
const ver = /*@__PURE__*/ T.ServiceVersion("2026-02-17");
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
              `https://resiliencehub-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(
              `https://resiliencehub-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://resiliencehub.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://resiliencehub.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://resiliencehub.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "resiliencehubv2",
  service: "resiliencehubv2",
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
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(500),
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
  ).pipe(C.withNotFoundError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      retryAfterSeconds: /*@__PURE__*/ S.optional(S.Number),
    },
    /*@__PURE__*/ T.HttpError(429),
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
        /*@__PURE__*/ S.suspend(() => __S(2433, __c76, 1)).annotate({
          identifier: "ValidationExceptionFieldList",
        }),
      ),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type Arn = string;
export type AssertionText = string;
export type ClientToken = string;
export interface CreateAssertionRequest {
  serviceArn: string;
  text: string;
  clientToken?: string | undefined;
}
export type Uuid = string;
export type AssertionSource = "AI_GENERATED" | "USER" | (string & {});
export interface Assertion {
  serviceArn: string;
  assertionId: string;
  text: string;
  source: AssertionSource;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export interface CreateAssertionResponse {
  assertion: Assertion;
}
export type TagKey = string;
export type TagValue = string;
export type TagValueList = string[];
export interface ResourceTag {
  key: string;
  values: string[];
}
export type ResourceTagList = ResourceTag[];
export type S3Url = string;
export type EksNamespace = string;
export type EksNamespaceList = string[];
export type EksLabelKey = string;
export type EksLabelValue = string;
export type EksLabelMap = { [key: string]: redacted.Redacted<string> | undefined };
export type EksLabelSelectorOperator =
  | "IN"
  | "NOT_IN"
  | "EXISTS"
  | "DOES_NOT_EXIST"
  | (string & {});
export type EksLabelValueList = string[];
export interface EksLabelSelectorRequirement {
  key: string;
  operator: EksLabelSelectorOperator;
  values?: string[] | undefined;
}
export type EksLabelSelectorRequirementList = EksLabelSelectorRequirement[];
export interface EksLabelSelector {
  matchLabels?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  matchExpressions?: EksLabelSelectorRequirement[] | undefined;
}
export interface EksSource {
  clusterArn: string;
  namespaces: string[];
  labelSelector?: EksLabelSelector | undefined;
}
export type ResourceConfiguration =
  | {
      resourceTags: ResourceTag[];
      cfnStackArn?: undefined;
      tfStateFileUrl?: undefined;
      eks?: undefined;
      designFileS3Url?: undefined;
    }
  | {
      resourceTags?: undefined;
      cfnStackArn: string;
      tfStateFileUrl?: undefined;
      eks?: undefined;
      designFileS3Url?: undefined;
    }
  | {
      resourceTags?: undefined;
      cfnStackArn?: undefined;
      tfStateFileUrl: string;
      eks?: undefined;
      designFileS3Url?: undefined;
    }
  | {
      resourceTags?: undefined;
      cfnStackArn?: undefined;
      tfStateFileUrl?: undefined;
      eks: EksSource;
      designFileS3Url?: undefined;
    }
  | {
      resourceTags?: undefined;
      cfnStackArn?: undefined;
      tfStateFileUrl?: undefined;
      eks?: undefined;
      designFileS3Url: string;
    };
export interface CreateInputSourceRequest {
  serviceArn: string;
  resourceConfiguration: ResourceConfiguration;
  clientToken?: string | undefined;
}
export type InputSourceId = string;
export interface CreateInputSourceResponse {
  serviceArn: string;
  inputSourceId: string;
}
export type EntityName = string;
export type LongDescription = string;
export interface AvailabilitySlo {
  target?: number | undefined;
}
export type MultiAzDisasterRecoveryApproach =
  | "ACTIVE_ACTIVE"
  | "HOT_STANDBY"
  | "WARM_STANDBY"
  | "PILOT_LIGHT"
  | "BACKUP_AND_RESTORE"
  | (string & {});
export interface MultiAzTargets {
  rtoInMinutes?: number | undefined;
  rpoInMinutes?: number | undefined;
  disasterRecoveryApproach?: MultiAzDisasterRecoveryApproach | undefined;
}
export type MultiRegionDisasterRecoveryApproach =
  | "ACTIVE_ACTIVE"
  | "HOT_STANDBY"
  | "WARM_STANDBY"
  | "PILOT_LIGHT"
  | "BACKUP_AND_RESTORE"
  | (string & {});
export interface MultiRegionTargets {
  rtoInMinutes?: number | undefined;
  rpoInMinutes?: number | undefined;
  disasterRecoveryApproach?: MultiRegionDisasterRecoveryApproach | undefined;
}
export interface DataRecoveryTargets {
  timeBetweenBackupsInMinutes?: number | undefined;
}
export type KmsKeyId = string;
export type TagMap = { [key: string]: redacted.Redacted<string> | undefined };
export interface CreatePolicyRequest {
  name: string;
  description?: string | undefined;
  availabilitySlo?: AvailabilitySlo | undefined;
  multiAz?: MultiAzTargets | undefined;
  multiRegion?: MultiRegionTargets | undefined;
  dataRecovery?: DataRecoveryTargets | undefined;
  sharingEnabled?: boolean | undefined;
  kmsKeyId?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  clientToken?: string | undefined;
}
export type OrganizationId = string;
export interface Policy {
  policyArn: string;
  name: string;
  description?: string | undefined;
  availabilitySlo?: AvailabilitySlo | undefined;
  multiAz?: MultiAzTargets | undefined;
  multiRegion?: MultiRegionTargets | undefined;
  dataRecovery?: DataRecoveryTargets | undefined;
  sharingEnabled?: boolean | undefined;
  organizationId?: string | undefined;
  kmsKeyId?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  associatedServiceCount?: number | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export interface CreatePolicyResponse {
  policy: Policy;
}
export type ReportType = "FAILURE_MODE" | "TESTING" | (string & {});
export type TestRunId = string;
export interface CreateReportRequest {
  serviceArn: string;
  reportType: ReportType;
  testRunId?: string | undefined;
  clientToken?: string | undefined;
}
export type ReportGenerationStatus = "PENDING" | "SUCCEEDED" | "FAILED" | (string & {});
export type ServiceOwnedArn = string;
export interface S3ReportOutput {
  s3ObjectKey: string;
}
export type ReportGenerationErrorCode =
  | "INSUFFICIENT_PERMISSIONS"
  | "CONFIGURATION_ERROR"
  | "INTERNAL_ERROR"
  | (string & {});
export interface FailedReportOutput {
  errorCode: ReportGenerationErrorCode;
  errorMessage?: string | undefined;
}
export type ReportOutput =
  | { s3ReportOutput: S3ReportOutput; failedReportOutput?: undefined }
  | { s3ReportOutput?: undefined; failedReportOutput: FailedReportOutput };
export interface ReportGenerationResult {
  reportType: ReportType;
  status: ReportGenerationStatus;
  serviceArn?: string | undefined;
  assessmentId?: string | undefined;
  testRunId?: string | undefined;
  testTemplateArn?: string | undefined;
  createdAt?: Date | undefined;
  reportOutput?: ReportOutput | undefined;
}
export interface CreateReportResponse {
  reportGenerationResult: ReportGenerationResult;
}
export type UserJourneyId = string;
export type UserJourneyIdList = string[];
export interface AssociatedSystem {
  systemArn: string;
  systemName?: string | undefined;
  userJourneyIds?: string[] | undefined;
}
export type AssociatedSystemList = AssociatedSystem[];
export type AwsRegion = string;
export type RegionList = string[];
export type IamRoleName = string;
export type IamRoleArn = string;
export interface CrossAccountRole {
  crossAccountRoleArn: string;
  externalId?: string | undefined;
}
export type CrossAccountRoleList = CrossAccountRole[];
export interface PermissionModel {
  invokerRoleName: string;
  crossAccountRoles?: CrossAccountRole[] | undefined;
}
export type DependencyDiscoveryInput = "ENABLED" | "DISABLED" | (string & {});
export type S3BucketPath = string;
export type AwsAccountId = string;
export interface S3ReportOutputConfiguration {
  bucketPath: string;
  bucketOwner: string;
}
export type ReportOutputConfiguration = { s3: S3ReportOutputConfiguration };
export type ReportOutputConfigurationList = ReportOutputConfiguration[];
export interface ServiceReportConfiguration {
  reportOutputs: ReportOutputConfiguration[];
}
export type DevOpsAgentSpaceArn = string;
export interface DevOpsAgentConfiguration {
  agentSpaceArn?: string | undefined;
}
export interface CreateServiceRequest {
  name: string;
  description?: string | undefined;
  associatedSystems?: AssociatedSystem[] | undefined;
  policyArn?: string | undefined;
  regions: string[];
  permissionModel: PermissionModel;
  dependencyDiscovery?: DependencyDiscoveryInput | undefined;
  reportConfiguration?: ServiceReportConfiguration | undefined;
  kmsKeyId?: string | undefined;
  devOpsAgentConfiguration?: DevOpsAgentConfiguration | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  clientToken?: string | undefined;
}
export type DependencyDiscoveryStatus = "ENABLED" | "INITIALIZING" | "DISABLED" | (string & {});
export interface DependencyDiscoveryConfig {
  status: DependencyDiscoveryStatus;
  updatedAt?: Date | undefined;
  eligibleResourceCount?: number | undefined;
  message?: string | undefined;
}
export type PolicyValueSource = "SELF" | "CROSS_ACCOUNT" | (string & {});
export interface SloSource {
  value?: number | undefined;
  policyName?: string | undefined;
  source?: PolicyValueSource | undefined;
}
export interface TargetSource {
  value?: number | undefined;
  policyName?: string | undefined;
  source?: PolicyValueSource | undefined;
}
export interface DisasterRecoverySource {
  value?: string | undefined;
  policyName?: string | undefined;
  source?: PolicyValueSource | undefined;
}
export interface EffectivePolicyValues {
  availabilitySlo?: SloSource | undefined;
  multiAzRto?: TargetSource | undefined;
  multiAzRpo?: TargetSource | undefined;
  multiAzDrApproach?: DisasterRecoverySource | undefined;
  multiRegionRto?: TargetSource | undefined;
  multiRegionRpo?: TargetSource | undefined;
  multiRegionDrApproach?: DisasterRecoverySource | undefined;
  dataRecoveryTimeBetweenBackups?: TargetSource | undefined;
}
export type AchievabilityStatus = "ACHIEVABLE" | "NOT_ACHIEVABLE" | (string & {});
export interface Achievability {
  availabilitySlo?: AchievabilityStatus | undefined;
  multiAzRtoRpo?: AchievabilityStatus | undefined;
  multiRegionRtoRpo?: AchievabilityStatus | undefined;
  dataRecoveryTimeBetweenBackups?: AchievabilityStatus | undefined;
}
export type CostCurrency = "USD" | (string & {});
export interface AssessmentCost {
  amount?: number | undefined;
  currency?: CostCurrency | undefined;
}
export type ResourceDiscoveryRunStatus =
  | "RUNNING"
  | "SUCCEEDED"
  | "FAILED"
  | "COMPLETED_WITH_FAILURES"
  | "NOT_STARTED"
  | (string & {});
export type ResourceDiscoveryErrorCode =
  | "INVALID_PERMISSIONS"
  | "STACK_NOT_FOUND"
  | "CLUSTER_NOT_FOUND"
  | "STATE_FILE_NOT_FOUND"
  | "ACCESS_DENIED"
  | "UNSUPPORTED_CLUSTER"
  | "INTERNAL_ERROR"
  | (string & {});
export interface ResourceDiscoveryStatus {
  status?: ResourceDiscoveryRunStatus | undefined;
  lastRunAt?: Date | undefined;
  errorCode?: ResourceDiscoveryErrorCode | undefined;
  errorMessage?: string | undefined;
}
export type AssessmentStatus =
  | "NOT_STARTED"
  | "PENDING"
  | "IN_PROGRESS"
  | "FAILED"
  | "SUCCESS"
  | (string & {});
export type OuId = string;
export type AccountId = string;
export type DevOpsAgentSpaceId = string;
export type DevOpsAgentRegion = string;
export type DevOpsAgentConnectionStatus =
  | "CONNECTING"
  | "CONNECTED"
  | "DISCONNECTED"
  | "FAILED"
  | (string & {});
export interface DevOpsAgentConfigurationView {
  agentSpaceArn?: string | undefined;
  agentSpaceId?: string | undefined;
  region?: string | undefined;
  status?: DevOpsAgentConnectionStatus | undefined;
  operatorAppUrl?: string | undefined;
  connectedAt?: Date | undefined;
  statusReason?: string | undefined;
}
export type ScoreBand = "GOOD" | "FAIR" | "NEEDS_ATTENTION" | (string & {});
export type ScoreSignalName =
  | "FAILURE_MODE_FINDING_SEVERITY"
  | "FAILURE_MODE_FINDING_RESOLUTION_RATE"
  | "POLICY_ACHIEVABILITY"
  | "FAILURE_MODE_ASSESSMENT_RECENCY"
  | "TEST_RUN_SUCCESS_RATE"
  | (string & {});
export type ScoreSignalStatus = "SCORED" | "INSUFFICIENT_DATA" | (string & {});
export interface FailureModeFindingSeverityDetails {
  openHighFindingCount?: number | undefined;
  openMediumFindingCount?: number | undefined;
  openLowFindingCount?: number | undefined;
}
export interface FailureModeFindingResolutionRateDetails {
  resolvedFindingCount?: number | undefined;
  totalResolutionDays?: number | undefined;
  openFindingCount?: number | undefined;
  totalOpenDays?: number | undefined;
}
export interface TestRunSuccessRateDetails {
  totalTestRunCount?: number | undefined;
  passedTestRunCount?: number | undefined;
}
export type ScoreSignalDetails =
  | {
      failureModeFindingSeverity: FailureModeFindingSeverityDetails;
      failureModeFindingResolutionRate?: undefined;
      testRunSuccessRate?: undefined;
    }
  | {
      failureModeFindingSeverity?: undefined;
      failureModeFindingResolutionRate: FailureModeFindingResolutionRateDetails;
      testRunSuccessRate?: undefined;
    }
  | {
      failureModeFindingSeverity?: undefined;
      failureModeFindingResolutionRate?: undefined;
      testRunSuccessRate: TestRunSuccessRateDetails;
    };
export interface ScoreSignal {
  name: ScoreSignalName;
  weight: number;
  status: ScoreSignalStatus;
  subScore?: number | undefined;
  details?: ScoreSignalDetails | undefined;
}
export type ScoreSignalList = ScoreSignal[];
export interface ResilienceScore {
  score?: number | undefined;
  band?: ScoreBand | undefined;
  signals?: ScoreSignal[] | undefined;
}
export interface Service {
  serviceArn: string;
  name: string;
  description?: string | undefined;
  associatedSystems?: AssociatedSystem[] | undefined;
  policyArn?: string | undefined;
  regions?: string[] | undefined;
  permissionModel?: PermissionModel | undefined;
  dependencyDiscovery?: DependencyDiscoveryConfig | undefined;
  effectivePolicyValues?: EffectivePolicyValues | undefined;
  achievability?: Achievability | undefined;
  reportConfiguration?: ServiceReportConfiguration | undefined;
  kmsKeyId?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  estimatedAssessmentCost?: AssessmentCost | undefined;
  resourceDiscovery?: ResourceDiscoveryStatus | undefined;
  assessmentStatus?: AssessmentStatus | undefined;
  rerunAssessment?: boolean | undefined;
  openFindingsCount?: number | undefined;
  resolvedFindingsCount?: number | undefined;
  organizationId?: string | undefined;
  ouId?: string | undefined;
  accountId?: string | undefined;
  devOpsAgentConfiguration?: DevOpsAgentConfigurationView | undefined;
  resilienceScore?: ResilienceScore | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export interface CreateServiceResponse {
  service: Service;
}
export type EntityLabel = string;
export type EntityDescription = string;
export type ServiceFunctionCriticality = "PRIMARY" | "SUPPLEMENTAL" | (string & {});
export interface CreateServiceFunctionRequest {
  name: string;
  serviceArn: string;
  description?: string | undefined;
  criticality: ServiceFunctionCriticality;
  clientToken?: string | undefined;
}
export type EntityId = string;
export type ServiceFunctionSource = "AI_GENERATED" | "USER" | (string & {});
export interface ServiceFunction {
  serviceArn: string;
  serviceFunctionId: string;
  name: string;
  description?: string | undefined;
  criticality: ServiceFunctionCriticality;
  resourceCount?: number | undefined;
  source?: ServiceFunctionSource | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export interface CreateServiceFunctionResponse {
  serviceFunction: ServiceFunction;
}
export type ResourceList = string[];
export interface CreateServiceFunctionResourcesRequest {
  serviceArn: string;
  serviceFunctionId: string;
  resources: string[];
}
export interface CreateServiceFunctionResourcesResponse {
  serviceArn?: string | undefined;
  serviceFunctionId?: string | undefined;
  resources?: string[] | undefined;
}
export interface CreateSystemRequest {
  name: string;
  description?: string | undefined;
  sharingEnabled?: boolean | undefined;
  kmsKeyId?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  clientToken?: string | undefined;
}
export type SystemId = string;
export interface System {
  systemArn: string;
  systemId: string;
  name: string;
  description?: string | undefined;
  sharingEnabled?: boolean | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  kmsKeyId?: string | undefined;
  organizationId?: string | undefined;
  ouId?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export interface CreateSystemResponse {
  system: System;
}
export interface LoggingConfiguration {
  s3BucketName?: string | undefined;
  cloudWatchLogGroupArn?: string | undefined;
  logSchemaVersion?: string | undefined;
}
export type StopConditionSource = "aws:cloudwatch:alarm" | "none" | (string & {});
export interface StopCondition {
  source: StopConditionSource;
  value: string;
}
export type StopConditionList = StopCondition[];
export type ParameterKey = string;
export type ParameterValue = string;
export type StringList = string[];
export type TestParameters = { [key: string]: string[] | undefined };
export type TestTemplateVersionId = string;
export interface CreateTestRequest {
  serviceArn: string;
  testTemplateArn: string;
  loggingConfiguration?: LoggingConfiguration | undefined;
  stopConditions?: StopCondition[] | undefined;
  roleName?: string | undefined;
  parameters?: { [key: string]: string[] | undefined } | undefined;
  testTemplateVersion?: string | undefined;
}
export type TestId = string;
export type TestTemplateActionName = string;
export type TestTemplateActionParamKey = string;
export type TestTemplateActionParamValue = string;
export type TestTemplateActionParameters = { [key: string]: string | undefined };
export type TestTemplateActionStartAfterList = string[];
export interface TestAction {
  actionId: string;
  description?: string | undefined;
  resourceType: string;
  actionName?: string | undefined;
  parameters?: { [key: string]: string | undefined } | undefined;
  startAfter?: string[] | undefined;
}
export type TestActionList = TestAction[];
export type TestEvaluationCriteria = "RTO" | "SUSTAINED_HEALTH" | (string & {});
export type TestBoundary = "MULTI_REGION" | "AVAILABILITY_ZONE" | "REGION" | (string & {});
export interface Test {
  testId: string;
  testTemplateArn: string;
  testTemplateVersion?: string | undefined;
  serviceArn: string;
  name: string;
  actions?: TestAction[] | undefined;
  loggingConfiguration?: LoggingConfiguration | undefined;
  stopConditions?: StopCondition[] | undefined;
  roleName?: string | undefined;
  parameters?: { [key: string]: string[] | undefined } | undefined;
  evaluationCriteria?: TestEvaluationCriteria | undefined;
  testBoundary?: TestBoundary | undefined;
  maxDurationInMinutes?: number | undefined;
  totalTestRuns: number;
  successfulTestRuns: number;
  creationTime: Date;
}
export interface CreateTestResponse {
  test: Test;
}
export type TestTemplateTestBoundary =
  | "MULTI_REGION"
  | "AVAILABILITY_ZONE"
  | "REGION"
  | (string & {});
export type TestTemplateEvaluationCriteria = "RTO" | "SUSTAINED_HEALTH" | (string & {});
export type TestTemplateActionId = string;
export interface TestTemplateActionInput {
  actionName: string;
  actionId: string;
  parameters?: { [key: string]: string | undefined } | undefined;
  startAfter?: string[] | undefined;
}
export type TestTemplateActionInputsList = TestTemplateActionInput[];
export interface CreateTestTemplateRequest {
  name: string;
  description: string;
  testBoundary: TestTemplateTestBoundary;
  evaluationCriteria: TestTemplateEvaluationCriteria;
  actions: TestTemplateActionInput[];
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  sharingEnabled?: boolean | undefined;
  clientToken?: string | undefined;
}
export type ParameterType = "STRING" | "STRING_LIST" | "INTEGER" | (string & {});
export interface TestTemplateParameter {
  name: string;
  description?: string | undefined;
  type: ParameterType;
  required: boolean;
  defaultValue?: string | undefined;
  maxValues?: number | undefined;
}
export type TestTemplateParameterList = TestTemplateParameter[];
export interface TestTemplate {
  testTemplateArn: string;
  name: string;
  testBoundary?: TestTemplateTestBoundary | undefined;
  evaluationCriteria?: TestTemplateEvaluationCriteria | undefined;
  description?: string | undefined;
  versionDescription?: string | undefined;
  parameters?: TestTemplateParameter[] | undefined;
  actions?: TestAction[] | undefined;
  maxDurationInMinutes?: number | undefined;
  version?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  versionCreatedAt?: Date | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  sharingEnabled?: boolean | undefined;
  organizationId?: string | undefined;
}
export interface CreateTestTemplateResponse {
  testTemplate: TestTemplate;
}
export interface CreateTestTemplateVersionRequest {
  testTemplateArn: string;
  evaluationCriteria?: TestTemplateEvaluationCriteria | undefined;
  actions?: TestTemplateActionInput[] | undefined;
  versionDescription?: string | undefined;
  clientToken?: string | undefined;
}
export interface CreateTestTemplateVersionResponse {
  testTemplate: TestTemplate;
}
export interface CreateUserJourneyRequest {
  systemArn: string;
  name: string;
  description?: string | undefined;
  policyArn?: string | undefined;
  clientToken?: string | undefined;
}
export interface UserJourney {
  userJourneyId: string;
  name: string;
  description?: string | undefined;
  policyArn?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export interface CreateUserJourneyResponse {
  userJourney: UserJourney;
}
export interface DeleteAssertionRequest {
  serviceArn: string;
  assertionId: string;
}
export interface DeleteAssertionResponse {
  assertionId?: string | undefined;
}
export interface DeleteInputSourceRequest {
  serviceArn: string;
  inputSourceId: string;
}
export interface DeleteInputSourceResponse {
  serviceArn: string;
  inputSourceId: string;
}
export interface DeletePolicyRequest {
  policyArn: string;
}
export interface DeletePolicyResponse {
  policyArn: string;
}
export interface DeleteServiceRequest {
  serviceArn: string;
}
export interface DeleteServiceResponse {
  serviceArn: string;
}
export interface DeleteServiceFunctionRequest {
  serviceArn: string;
  serviceFunctionId: string;
}
export interface DeleteServiceFunctionResponse {
  serviceFunctionId?: string | undefined;
}
export interface DeleteServiceFunctionResourcesRequest {
  serviceArn: string;
  serviceFunctionId: string;
  resources: string[];
}
export interface DeleteServiceFunctionResourcesResponse {
  serviceArn?: string | undefined;
  serviceFunctionId?: string | undefined;
  resources?: string[] | undefined;
}
export interface DeleteSystemRequest {
  systemArn: string;
}
export interface DeleteSystemResponse {
  systemArn: string;
}
export interface DeleteTestRequest {
  testId: string;
  serviceArn: string;
}
export interface DeleteTestResponse {
  testId: string;
}
export type CloudWatchAlarmArn = string;
export interface SuccessCriteriaAlarmInput {
  alarmArn: string;
}
export interface ObservabilityAlarmInput {
  alarmArn: string;
}
export type TestSourceInput =
  | { successCriteriaAlarm: SuccessCriteriaAlarmInput; observabilityAlarm?: undefined }
  | { successCriteriaAlarm?: undefined; observabilityAlarm: ObservabilityAlarmInput };
export type TestSourceInputList = TestSourceInput[];
export interface DeleteTestSourcesRequest {
  testId: string;
  serviceArn: string;
  testSources: TestSourceInput[];
}
export interface DeleteTestSourcesResponse {}
export interface DeleteTestTemplateRequest {
  testTemplateArn: string;
}
export interface DeleteTestTemplateResponse {
  testTemplateArn: string;
}
export interface DeleteUserJourneyRequest {
  systemArn: string;
  userJourneyId: string;
}
export interface DeleteUserJourneyResponse {
  userJourneyId: string;
}
export interface GetDependencyInsightsRequest {
  serviceArn: string;
}
export type InsightsCategory =
  | "CROSS_REGION"
  | "NEW_DEPENDENCY"
  | "THIRD_PARTY"
  | "UNEVEN_USAGE"
  | "AWS_SERVICE"
  | (string & {});
export interface DependencyInsight {
  category: InsightsCategory;
  description: string;
}
export type DependencyInsightsList = DependencyInsight[];
export type DependencyInsightsStatus = "IN_PROGRESS" | "COMPLETED" | "FAILED" | (string & {});
export type DependencyInsightsErrorCode =
  | "INSUFFICIENT_DATA"
  | "LLM_GENERATION_FAILED"
  | "INTERNAL_ERROR"
  | (string & {});
export interface GetDependencyInsightsResponse {
  overview?: string | undefined;
  insights?: DependencyInsight[] | undefined;
  status: DependencyInsightsStatus;
  createdAt?: Date | undefined;
  errorCode?: DependencyInsightsErrorCode | undefined;
  errorMessage?: string | undefined;
}
export interface GetFailureModeFindingRequest {
  findingId: string;
  serviceArn: string;
}
export type FailureCategory =
  | "SHARED_FATE"
  | "EXCESSIVE_LOAD"
  | "EXCESSIVE_LATENCY"
  | "MISCONFIGURATION_AND_BUGS"
  | "SINGLE_POINT_OF_FAILURE"
  | (string & {});
export type FindingStatus = "OPEN" | "RESOLVED" | "IRRELEVANT" | (string & {});
export type FindingSeverity = "LOW" | "MEDIUM" | "HIGH" | (string & {});
export type FunctionsList = string[];
export type PolicyComponent =
  | "AVAILABILITY_SLO"
  | "MULTI_AZ_DISASTER_RECOVERY"
  | "MULTI_REGION_DISASTER_RECOVERY"
  | "DATA_RECOVERY"
  | (string & {});
export type SuggestedChangesList = string[];
export interface InfrastructureAndCodeRecommendation {
  suggestedChanges?: string[] | undefined;
}
export type InfrastructureAndCodeRecommendationsList = InfrastructureAndCodeRecommendation[];
export interface ObservabilityRecommendation {
  suggestedChanges?: string[] | undefined;
}
export type ObservabilityRecommendationsList = ObservabilityRecommendation[];
export interface TestingRecommendation {
  suggestedChanges?: string[] | undefined;
}
export type TestingRecommendationsList = TestingRecommendation[];
export interface Finding {
  findingId?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  failureCategory?: FailureCategory | undefined;
  status?: FindingStatus | undefined;
  reasoning?: string | undefined;
  comment?: string | undefined;
  severity?: FindingSeverity | undefined;
  serviceFunctions?: string[] | undefined;
  policyComponent?: PolicyComponent | undefined;
  infrastructureAndCodeRecommendations?: InfrastructureAndCodeRecommendation[] | undefined;
  observabilityRecommendations?: ObservabilityRecommendation[] | undefined;
  testingRecommendations?: TestingRecommendation[] | undefined;
  updatedAt?: Date | undefined;
  investigationDeepLink?: string | undefined;
}
export interface GetFailureModeFindingResponse {
  finding?: Finding | undefined;
}
export interface GetPolicyRequest {
  policyArn: string;
}
export interface GetPolicyResponse {
  policy: Policy;
}
export type EnablementStatus = "ENABLED" | "DISABLED" | (string & {});
export type SignalWeight = number;
export interface FailureModeFindingSeveritySignal {
  status?: EnablementStatus | undefined;
  weight?: number | undefined;
}
export type SignalDays = number;
export interface FailureModeFindingResolutionRateSignal {
  status?: EnablementStatus | undefined;
  weight?: number | undefined;
  resolutionTargetDays?: number | undefined;
}
export interface PolicyAchievabilitySignal {
  status?: EnablementStatus | undefined;
  weight?: number | undefined;
}
export interface FailureModeAssessmentRecencySignal {
  status?: EnablementStatus | undefined;
  weight?: number | undefined;
  stalenessThresholdDays?: number | undefined;
}
export interface FailureModeAssessmentSignals {
  failureModeFindingSeverity?: FailureModeFindingSeveritySignal | undefined;
  failureModeFindingResolutionRate?: FailureModeFindingResolutionRateSignal | undefined;
  policyAchievability?: PolicyAchievabilitySignal | undefined;
  failureModeAssessmentRecency?: FailureModeAssessmentRecencySignal | undefined;
}
export interface TestRunSuccessRateSignal {
  status?: EnablementStatus | undefined;
  weight?: number | undefined;
}
export interface ResilienceTestingSignals {
  testRunSuccessRate?: TestRunSuccessRateSignal | undefined;
}
export interface ScoringSignals {
  failureModeAssessment?: FailureModeAssessmentSignals | undefined;
  resilienceTesting?: ResilienceTestingSignals | undefined;
}
export interface ScoreThresholds {
  good?: number | undefined;
  fair?: number | undefined;
}
export interface GetResilienceScoreRequest {
  serviceArn: string;
  signals?: ScoringSignals | undefined;
  scoreThresholds?: ScoreThresholds | undefined;
}
export interface GetResilienceScoreResponse {
  serviceArn: string;
  resilienceScore?: ResilienceScore | undefined;
}
export interface GetScoringConfigurationRequest {}
export type ScoringConfigurationScope = "ACCOUNT" | "ORG_STANDARD" | (string & {});
export type ScoringConfigurationSource = "SELF" | "ORG" | (string & {});
export interface ScoringConfiguration {
  status: EnablementStatus;
  scope?: ScoringConfigurationScope | undefined;
  source?: ScoringConfigurationSource | undefined;
  signals?: ScoringSignals | undefined;
  scoreThresholds?: ScoreThresholds | undefined;
  updatedAt?: Date | undefined;
}
export interface GetScoringConfigurationResponse {
  scoringConfiguration: ScoringConfiguration;
}
export interface GetServiceRequest {
  serviceArn: string;
}
export interface GetServiceResponse {
  service: Service;
}
export interface GetSystemRequest {
  systemArn: string;
}
export interface GetSystemResponse {
  system: System;
}
export interface GetTestRequest {
  testId: string;
  serviceArn: string;
}
export interface GetTestResponse {
  test: Test;
}
export interface GetTestRunRequest {
  testRunId: string;
  serviceArn: string;
}
export type TestRunStatus =
  | "INITIALIZING"
  | "RUNNING"
  | "STOPPING"
  | "PASSED"
  | "FAILED"
  | "STOPPED"
  | "ERROR"
  | "FAILED_TO_COMPLETE"
  | (string & {});
export interface ExperimentDetails {
  experimentArn: string;
  details?: string | undefined;
}
export type ExperimentDetailsList = ExperimentDetails[];
export type TestRunReasonCode =
  | "SUCCESS_CRITERIA_NOT_MET"
  | "PERMISSION_DENIED"
  | "INVALID_CONFIGURATION"
  | "STOP_CONDITION_NOT_OK"
  | "TARGET_NOT_FOUND"
  | "QUOTA_EXCEEDED"
  | "POLICY_NOT_CONFIGURED"
  | "POLICY_RTO_MISMATCH"
  | "TIMEOUT"
  | "INTERNAL_ERROR"
  | (string & {});
export interface TestRunReportConfiguration {
  reportOutput: ReportOutputConfiguration[];
}
export interface TestRunPolicySnapshot {
  policyArn?: string | undefined;
  name?: string | undefined;
  availabilitySlo?: AvailabilitySlo | undefined;
  multiAz?: MultiAzTargets | undefined;
  multiRegion?: MultiRegionTargets | undefined;
  dataRecovery?: DataRecoveryTargets | undefined;
}
export interface TestRunEffectivePolicyValues {
  availabilitySlo?: SloSource | undefined;
  multiAzRto?: TargetSource | undefined;
  multiAzRpo?: TargetSource | undefined;
  multiAzDrApproach?: DisasterRecoverySource | undefined;
  multiRegionRto?: TargetSource | undefined;
  multiRegionRpo?: TargetSource | undefined;
  multiRegionDrApproach?: DisasterRecoverySource | undefined;
  dataRecoveryTimeBetweenBackups?: TargetSource | undefined;
}
export type RegionSwitchExecutionId = string;
export type AccountTargeting = "SINGLE_ACCOUNT" | "MULTI_ACCOUNT" | (string & {});
export type DevOpsAgentVerdict = "PASS" | "FAIL" | (string & {});
export type DevOpsAgentConfidence = "HIGH" | "MEDIUM" | "LOW" | (string & {});
export type DevOpsAgentInvestigationStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "FAILED"
  | "TIMED_OUT"
  | "CANCELED"
  | (string & {});
export interface DevOpsAgentInvestigation {
  verdict?: DevOpsAgentVerdict | undefined;
  confidence?: DevOpsAgentConfidence | undefined;
  deepLink?: string | undefined;
  status?: DevOpsAgentInvestigationStatus | undefined;
  summary?: string | undefined;
}
export interface TestRun {
  testRunId: string;
  testId: string;
  status: TestRunStatus;
  serviceArn?: string | undefined;
  startedAt: Date;
  endedAt?: Date | undefined;
  experiments?: ExperimentDetails[] | undefined;
  eventCount?: number | undefined;
  parameters?: { [key: string]: string[] | undefined } | undefined;
  maxDurationInMinutes?: number | undefined;
  errorMessage?: string | undefined;
  reasonCode?: TestRunReasonCode | undefined;
  stopConditions?: StopCondition[] | undefined;
  loggingConfiguration?: LoggingConfiguration | undefined;
  roleName?: string | undefined;
  testTemplateArn: string;
  testTemplateVersion?: string | undefined;
  reportConfiguration?: TestRunReportConfiguration | undefined;
  policy?: TestRunPolicySnapshot | undefined;
  effectivePolicyValues?: TestRunEffectivePolicyValues | undefined;
  reportOutput?: ReportGenerationResult | undefined;
  regionSwitchPlanArn?: string | undefined;
  regionSwitchExecutionId?: string | undefined;
  permissionModel?: PermissionModel | undefined;
  regions?: string[] | undefined;
  accountTargeting?: AccountTargeting | undefined;
  devOpsAgentInvestigation?: DevOpsAgentInvestigation | undefined;
}
export interface GetTestRunResponse {
  testRun: TestRun;
}
export interface GetTestTemplateRequest {
  testTemplateArn: string;
  testTemplateVersion?: string | undefined;
}
export interface GetTestTemplateResponse {
  testTemplate: TestTemplate;
}
export interface GetUserJourneyRequest {
  systemArn: string;
  userJourneyId: string;
}
export interface GetUserJourneyResponse {
  userJourney: UserJourney;
}
export interface ImportAppRequest {
  v1AppArn: string;
  policyArn?: string | undefined;
  kmsKeyId?: string | undefined;
  skipManuallyAddedResources?: boolean | undefined;
  associatedSystems?: AssociatedSystem[] | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  clientToken?: string | undefined;
}
export interface ImportAppResponse {
  service: Service;
}
export interface ImportPolicyRequest {
  v1PolicyArn: string;
  kmsKeyId?: string | undefined;
  availabilitySlo?: AvailabilitySlo | undefined;
  multiAzDisasterRecoveryApproach?: MultiAzDisasterRecoveryApproach | undefined;
  multiRegionDisasterRecoveryApproach?: MultiRegionDisasterRecoveryApproach | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  clientToken?: string | undefined;
}
export interface ImportPolicyResponse {
  policy: Policy;
}
export type MaxResults = number;
export type NextToken = string;
export interface ListAssertionsRequest {
  serviceArn: string;
  source?: AssertionSource | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type AssertionList = Assertion[];
export interface ListAssertionsResponse {
  assertions: Assertion[];
  nextToken?: string | undefined;
}
export type QueryGranularity = "HOURLY" | "DAILY" | (string & {});
export interface ListDependenciesRequest {
  serviceArn?: string | undefined;
  queryRangeStartTime?: Date | undefined;
  queryRangeEndTime?: Date | undefined;
  queryRangeGranularity?: QueryGranularity | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface QueryDataPoint {
  timestamp: Date;
  queryCount: number;
  attributedResourceCount?: number | undefined;
}
export type QueryDataPointList = QueryDataPoint[];
export interface QueryRange {
  startTime: Date;
  endTime: Date;
  granularity: QueryGranularity;
  dataPoints: QueryDataPoint[];
}
export type DependencyCriticality = "HARD" | "SOFT" | "UNKNOWN" | (string & {});
export interface AttributedResource {
  identifier: string;
  resourceType: string;
  awsRegion: string;
  name?: string | undefined;
  queryCount: number;
}
export type TopAttributedResourceList = AttributedResource[];
export interface DependencySummary {
  dependencyId: string;
  serviceArn: string;
  dependencyName: string;
  dnsName: string;
  location: string;
  lastDetectedTime: Date;
  sourceRegions: string[];
  provider?: string | undefined;
  queryRange: QueryRange;
  criticality: DependencyCriticality;
  comment?: string | undefined;
  topAttributedResources?: AttributedResource[] | undefined;
  attributedResourceCount?: number | undefined;
}
export type DependencySummaryList = DependencySummary[];
export interface ListDependenciesResponse {
  dependencySummaries: DependencySummary[];
  nextToken?: string | undefined;
}
export type AssessmentStatusList = AssessmentStatus[];
export type AssessmentSortField = "STARTED_AT" | (string & {});
export type SortOrder = "ASC" | "DESC" | (string & {});
export interface ListFailureModeAssessmentsRequest {
  serviceArn: string;
  assessmentStatuses?: AssessmentStatus[] | undefined;
  startedAfter?: Date | undefined;
  endedBefore?: Date | undefined;
  sortBy?: AssessmentSortField | undefined;
  sortOrder?: SortOrder | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type AssessmentStep =
  | "TOPOLOGY_GENERATION"
  | "INPUT_VALIDATION"
  | "DESIGN_ANALYSIS"
  | "TOPOLOGY_ENHANCEMENT"
  | "SERVICE_FUNCTION_GENERATION"
  | "POLICY_VALIDATION"
  | "RESILIENCE_ASSESSMENT"
  | "FAILURE_MODE_FINDINGS_CONSOLIDATION"
  | "FAILURE_MODE_FINDINGS_ENRICHMENT"
  | (string & {});
export type AssessmentErrorCode =
  | "INVALID_PERMISSIONS"
  | "CMK_ACCESS_DENIED"
  | "AGENT_ERROR"
  | "INTERNAL_ERROR"
  | "DESIGN_FILE_ACCESS_DENIED"
  | (string & {});
export interface AssessmentSummary {
  assessmentId: string;
  serviceArn: string;
  assessmentStatus?: AssessmentStatus | undefined;
  assessmentStep?: AssessmentStep | undefined;
  totalFindings?: number | undefined;
  startedAt?: Date | undefined;
  endedAt?: Date | undefined;
  errorMessage?: string | undefined;
  errorCode?: AssessmentErrorCode | undefined;
  assessmentCost?: AssessmentCost | undefined;
  billableAssessmentUnitCount?: number | undefined;
  achievability?: Achievability | undefined;
}
export type AssessmentSummaryList = AssessmentSummary[];
export interface ListFailureModeAssessmentsResponse {
  assessmentSummaries: AssessmentSummary[];
  nextToken?: string | undefined;
}
export interface ListFailureModeFindingsRequest {
  serviceArn: string;
  severity?: FindingSeverity | undefined;
  failureCategory?: FailureCategory | undefined;
  status?: FindingStatus | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface FindingSummary {
  serviceArn?: string | undefined;
  findingId?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  failureCategory?: FailureCategory | undefined;
  severity?: FindingSeverity | undefined;
  status?: FindingStatus | undefined;
  policyComponent?: PolicyComponent | undefined;
  updatedAt?: Date | undefined;
  investigationDeepLink?: string | undefined;
}
export type FindingsList = FindingSummary[];
export interface ListFailureModeFindingsResponse {
  findingsSummary: FindingSummary[];
  nextToken?: string | undefined;
}
export type InputSourceType =
  | "CFN_STACK"
  | "TAGS"
  | "EKS"
  | "TERRAFORM"
  | "DESIGN_FILE"
  | "MONITORING"
  | (string & {});
export interface ListInputSourcesRequest {
  serviceArn: string;
  type?: InputSourceType | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface InputSourceSummary {
  inputSourceId: string;
  type?: InputSourceType | undefined;
  resourceTags?: ResourceTag[] | undefined;
  cfnStackArn?: string | undefined;
  tfStateFileUrl?: string | undefined;
  eks?: EksSource | undefined;
  designFileS3Url?: string | undefined;
  createdAt?: Date | undefined;
}
export type InputSourceSummaryList = InputSourceSummary[];
export interface ListInputSourcesResponse {
  inputSourceSummaries: InputSourceSummary[];
  nextToken?: string | undefined;
}
export interface ListPoliciesRequest {
  accountId?: string | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface PolicySummary {
  policyArn: string;
  name: string;
  availabilitySlo?: AvailabilitySlo | undefined;
  multiAz?: MultiAzTargets | undefined;
  multiRegion?: MultiRegionTargets | undefined;
  dataRecovery?: DataRecoveryTargets | undefined;
  sharingEnabled?: boolean | undefined;
  organizationId?: string | undefined;
  associatedServiceCount?: number | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type PolicySummaryList = PolicySummary[];
export interface ListPoliciesResponse {
  policySummaries: PolicySummary[];
  nextToken?: string | undefined;
}
export type PolicyEventType =
  | "POLICY_ATTACHED_TO_SERVICE"
  | "POLICY_DETACHED_FROM_SERVICE"
  | "POLICY_SHARING_REVOKED"
  | "POLICY_DELETED"
  | (string & {});
export type PolicyEventTypeList = PolicyEventType[];
export interface ListPolicyEventsRequest {
  policyArn: string;
  eventTypes?: PolicyEventType[] | undefined;
  startTime?: Date | undefined;
  endTime?: Date | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type ActorType = "USER" | "SYSTEM" | (string & {});
export interface EventActor {
  type: ActorType;
  principalId: string;
  accountId?: string | undefined;
  userName?: string | undefined;
}
export interface PolicyAttachedToServiceMetadata {
  serviceArn?: string | undefined;
  accountId?: string | undefined;
}
export interface PolicyDetachedFromServiceMetadata {
  serviceArn?: string | undefined;
  accountId?: string | undefined;
}
export interface PolicySharingRevokedMetadata {
  affectedServiceCount?: number | undefined;
}
export interface PolicyDeletedMetadata {
  affectedServiceCount?: number | undefined;
}
export type PolicyEventMetadata =
  | {
      policyAttachedToService: PolicyAttachedToServiceMetadata;
      policyDetachedFromService?: undefined;
      policySharingRevoked?: undefined;
      policyDeleted?: undefined;
    }
  | {
      policyAttachedToService?: undefined;
      policyDetachedFromService: PolicyDetachedFromServiceMetadata;
      policySharingRevoked?: undefined;
      policyDeleted?: undefined;
    }
  | {
      policyAttachedToService?: undefined;
      policyDetachedFromService?: undefined;
      policySharingRevoked: PolicySharingRevokedMetadata;
      policyDeleted?: undefined;
    }
  | {
      policyAttachedToService?: undefined;
      policyDetachedFromService?: undefined;
      policySharingRevoked?: undefined;
      policyDeleted: PolicyDeletedMetadata;
    };
export interface PolicyEventDetails {
  title: string;
  description: string;
  eventMetadata?: PolicyEventMetadata | undefined;
}
export interface PolicyEvent {
  eventId: string;
  timestamp: Date;
  eventType: PolicyEventType;
  policyArn: string;
  actor: EventActor;
  eventDetails: PolicyEventDetails;
}
export type PolicyEventList = PolicyEvent[];
export interface ListPolicyEventsResponse {
  events: PolicyEvent[];
  nextToken?: string | undefined;
}
export interface ListReportsRequest {
  serviceArn?: string | undefined;
  reportType?: ReportType | undefined;
  testRunId?: string | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type ReportGenerationResultList = ReportGenerationResult[];
export interface ListReportsResponse {
  reportGenerationResults: ReportGenerationResult[];
  nextToken?: string | undefined;
}
export interface ListResolvedTestRunTargetResourcesRequest {
  testRunId: string;
  serviceArn: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type ResolvedTargetInformationKey = string;
export type ResolvedTargetInformationValue = string;
export type ResolvedTargetInformation = { [key: string]: string | undefined };
export interface ResolvedTargetResource {
  resourceType: string;
  targetName: string;
  targetInformation: { [key: string]: string | undefined };
}
export type ResolvedTargetResourceList = ResolvedTargetResource[];
export interface ListResolvedTestRunTargetResourcesResponse {
  resolvedTargetResources: ResolvedTargetResource[];
  nextToken?: string | undefined;
}
export type ResourceTypeFilter = string;
export type ResourceTypeFilterList = string[];
export interface ListResourcesRequest {
  serviceArn: string;
  serviceFunctionId?: string | undefined;
  awsRegion?: string | undefined;
  resourceTypes?: string[] | undefined;
  billable?: boolean | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface InputSource {
  identifier: string;
  type: InputSourceType;
}
export interface Resource {
  identifier: string;
  awsRegion?: string | undefined;
  awsAccountId?: string | undefined;
  resourceType?: string | undefined;
  availabilityZoneId?: string | undefined;
  availabilityZoneName?: string | undefined;
  containmentParentId?: string | undefined;
  logicalResourceGroupId?: string | undefined;
}
export interface ServiceResource {
  resourceIdentifier: string;
  inputSource?: InputSource | undefined;
  resource: Resource;
}
export type ServiceResourceList = ServiceResource[];
export interface ListResourcesResponse {
  serviceFunctionId?: string | undefined;
  serviceResources?: ServiceResource[] | undefined;
  nextToken?: string | undefined;
}
export type ServiceEventType =
  | "SERVICE_CREATED"
  | "SERVICE_DELETED"
  | "SERVICE_SYSTEM_ASSOCIATED"
  | "SERVICE_SYSTEM_DISASSOCIATED"
  | "SERVICE_RESOURCES_ASSOCIATED"
  | "SERVICE_RESOURCES_DISASSOCIATED"
  | "SERVICE_WORKFLOW_UPDATED"
  | "SERVICE_INPUT_SOURCES_UPDATED"
  | "SERVICE_POLICY_ASSOCIATED"
  | "SERVICE_POLICY_DISASSOCIATED"
  | "SERVICE_FUNCTION_CREATED"
  | "SERVICE_FUNCTION_UPDATED"
  | "SERVICE_FUNCTION_DELETED"
  | "SERVICE_FUNCTION_RESOURCES_ADDED"
  | "SERVICE_FUNCTION_RESOURCES_REMOVED"
  | "SERVICE_ACHIEVABILITY_UPDATED"
  | "ASSERTION_CREATED"
  | "ASSERTION_UPDATED"
  | "ASSERTION_DELETED"
  | (string & {});
export type ServiceEventTypeList = ServiceEventType[];
export interface ListServiceEventsRequest {
  serviceArn: string;
  eventTypes?: ServiceEventType[] | undefined;
  startTime?: Date | undefined;
  endTime?: Date | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ServiceCreatedMetadata {}
export interface ServiceDeletedMetadata {}
export interface ServiceSystemAssociatedMetadata {
  systemName?: string | undefined;
  systemArn?: string | undefined;
}
export interface ServiceSystemDisassociatedMetadata {
  systemId?: string | undefined;
  systemName?: string | undefined;
  systemArn?: string | undefined;
}
export type ResourceTypeList = string[];
export interface ServiceResourcesAssociatedMetadata {
  resourceCount?: number | undefined;
  resourceTypes?: string[] | undefined;
}
export interface ServiceResourcesDisassociatedMetadata {
  resourceCount?: number | undefined;
  resourceTypes?: string[] | undefined;
}
export interface ServiceWorkflowUpdatedMetadata {
  serviceFunctionId?: string | undefined;
  serviceFunctionName?: string | undefined;
}
export interface ServiceInputSourcesUpdatedMetadata {}
export interface ServicePolicyAssociatedMetadata {
  policyName?: string | undefined;
  policyArn?: string | undefined;
  policyOwnerAccountId?: string | undefined;
  policySource?: PolicyValueSource | undefined;
}
export type PolicyDisassociationReason =
  | "REPLACED_BY_UPDATE"
  | "SHARING_REVOKED"
  | "POLICY_DELETED"
  | (string & {});
export interface ServicePolicyDisassociatedMetadata {
  policyName?: string | undefined;
  policyArn?: string | undefined;
  policyOwnerAccountId?: string | undefined;
  policySource?: PolicyValueSource | undefined;
  reason?: PolicyDisassociationReason | undefined;
}
export interface ServiceFunctionCreatedMetadata {
  serviceFunctionId?: string | undefined;
  serviceFunctionName?: string | undefined;
}
export type ArnList = string[];
export interface ServiceFunctionUpdatedMetadata {
  serviceFunctionId?: string | undefined;
  serviceFunctionName?: string | undefined;
  resourcesAdded?: string[] | undefined;
  resourcesRemoved?: string[] | undefined;
}
export interface ServiceFunctionDeletedMetadata {
  serviceFunctionId?: string | undefined;
  serviceFunctionName?: string | undefined;
}
export interface ServiceFunctionResourcesAddedMetadata {
  serviceFunctionId?: string | undefined;
  serviceFunctionName?: string | undefined;
  resourcesAdded?: string[] | undefined;
}
export interface ServiceFunctionResourcesRemovedMetadata {
  serviceFunctionId?: string | undefined;
  serviceFunctionName?: string | undefined;
  resourcesRemoved?: string[] | undefined;
}
export interface ServiceAchievabilityUpdatedMetadata {
  assessmentId?: string | undefined;
  availabilitySlo?: string | undefined;
  multiAzRtoRpo?: string | undefined;
  multiRegionRtoRpo?: string | undefined;
  dataRecoveryTimeBetweenBackups?: string | undefined;
}
export interface AssertionCreatedMetadata {
  assertionId?: string | undefined;
  assertionName?: string | undefined;
}
export interface AssertionUpdatedMetadata {
  assertionId?: string | undefined;
  assertionName?: string | undefined;
}
export interface AssertionDeletedMetadata {
  assertionId?: string | undefined;
  assertionName?: string | undefined;
}
export type ServiceEventMetadata =
  | {
      serviceCreated: ServiceCreatedMetadata;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted: ServiceDeletedMetadata;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated: ServiceSystemAssociatedMetadata;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated: ServiceSystemDisassociatedMetadata;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated: ServiceResourcesAssociatedMetadata;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated: ServiceResourcesDisassociatedMetadata;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated: ServiceWorkflowUpdatedMetadata;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated: ServiceInputSourcesUpdatedMetadata;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated: ServicePolicyAssociatedMetadata;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated: ServicePolicyDisassociatedMetadata;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated: ServiceFunctionCreatedMetadata;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated: ServiceFunctionUpdatedMetadata;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted: ServiceFunctionDeletedMetadata;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded: ServiceFunctionResourcesAddedMetadata;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved: ServiceFunctionResourcesRemovedMetadata;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated: ServiceAchievabilityUpdatedMetadata;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated: AssertionCreatedMetadata;
      assertionUpdated?: undefined;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated: AssertionUpdatedMetadata;
      assertionDeleted?: undefined;
    }
  | {
      serviceCreated?: undefined;
      serviceDeleted?: undefined;
      serviceSystemAssociated?: undefined;
      serviceSystemDisassociated?: undefined;
      serviceResourcesAssociated?: undefined;
      serviceResourcesDisassociated?: undefined;
      serviceWorkflowUpdated?: undefined;
      serviceInputSourcesUpdated?: undefined;
      servicePolicyAssociated?: undefined;
      servicePolicyDisassociated?: undefined;
      serviceFunctionCreated?: undefined;
      serviceFunctionUpdated?: undefined;
      serviceFunctionDeleted?: undefined;
      serviceFunctionResourcesAdded?: undefined;
      serviceFunctionResourcesRemoved?: undefined;
      serviceAchievabilityUpdated?: undefined;
      assertionCreated?: undefined;
      assertionUpdated?: undefined;
      assertionDeleted: AssertionDeletedMetadata;
    };
export interface ServiceEventDetails {
  title: string;
  description: string;
  eventMetadata?: ServiceEventMetadata | undefined;
}
export interface ServiceEvent {
  eventId: string;
  timestamp: Date;
  eventType: ServiceEventType;
  serviceArn: string;
  actor: EventActor;
  eventDetails: ServiceEventDetails;
}
export type ServiceEventList = ServiceEvent[];
export interface ListServiceEventsResponse {
  events: ServiceEvent[];
  nextToken?: string | undefined;
}
export interface ListServiceFunctionsRequest {
  serviceArn: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type ServiceFunctionList = ServiceFunction[];
export interface ListServiceFunctionsResponse {
  serviceFunctions: ServiceFunction[];
  nextToken?: string | undefined;
}
export interface ListServicesRequest {
  systemArn?: string | undefined;
  userJourneyId?: string | undefined;
  ouId?: string | undefined;
  accountId?: string | undefined;
  assessmentStatus?: AssessmentStatus | undefined;
  policyArn?: string | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ResilienceScoreSummary {
  score?: number | undefined;
  band?: ScoreBand | undefined;
}
export interface ServiceSummary {
  serviceArn: string;
  name: string;
  associatedSystems?: AssociatedSystem[] | undefined;
  regions?: string[] | undefined;
  policyArn?: string | undefined;
  assessmentStatus?: AssessmentStatus | undefined;
  devOpsAgentStatus?: DevOpsAgentConnectionStatus | undefined;
  devOpsAgentSpaceArn?: string | undefined;
  openFindingsCount?: number | undefined;
  resolvedFindingsCount?: number | undefined;
  dependencyDiscovery?: DependencyDiscoveryConfig | undefined;
  achievability?: Achievability | undefined;
  organizationId?: string | undefined;
  ouId?: string | undefined;
  accountId?: string | undefined;
  resilienceScore?: ResilienceScoreSummary | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type ServiceSummaryList = ServiceSummary[];
export interface ListServicesResponse {
  serviceSummaries: ServiceSummary[];
  nextToken?: string | undefined;
}
export interface ListServiceScoreEventsRequest {
  serviceArn: string;
  startTime?: Date | undefined;
  endTime?: Date | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type ServiceScoreEventType =
  | "FAILURE_MODE_ASSESSMENT_COMPLETED"
  | "FAILURE_MODE_FINDING_CHANGED"
  | "TEST_RUN_COMPLETED"
  | "FAILURE_MODE_ASSESSMENT_RECENCY_THRESHOLD_CROSSED"
  | "SCORING_CONFIGURATION_CHANGED"
  | (string & {});
export interface ServiceScoreEventDetails {
  title: string;
  description?: string | undefined;
}
export interface ServiceScoreEvent {
  eventId: string;
  timestamp: Date;
  serviceArn: string;
  eventType: ServiceScoreEventType;
  oldScore?: number | undefined;
  newScore?: number | undefined;
  band?: ScoreBand | undefined;
  eventDetails?: ServiceScoreEventDetails | undefined;
}
export type ServiceScoreEventList = ServiceScoreEvent[];
export interface ListServiceScoreEventsResponse {
  events: ServiceScoreEvent[];
  nextToken?: string | undefined;
}
export interface ListServiceTopologyEdgesRequest {
  serviceArn: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type TopologyType =
  | "CONTAINMENT"
  | "DATA_FLOW"
  | "OBSERVABILITY"
  | "PERMISSIONS"
  | (string & {});
export interface EdgePropertySummary {
  topologyType?: TopologyType | undefined;
  label?: string | undefined;
}
export type EdgePropertyList = EdgePropertySummary[];
export interface ServiceTopologyEdgeSummary {
  sourceResourceIdentifier: string;
  destinationResourceIdentifier: string;
  sourceRegion?: string | undefined;
  destinationRegion?: string | undefined;
  sourceAccount?: string | undefined;
  destinationAccount?: string | undefined;
  properties?: EdgePropertySummary[] | undefined;
}
export type ServiceTopologyEdgeSummaryList = ServiceTopologyEdgeSummary[];
export interface ListServiceTopologyEdgesResponse {
  serviceTopologyEdgeSummaries?: ServiceTopologyEdgeSummary[] | undefined;
  nextToken?: string | undefined;
}
export type SystemEventType =
  | "SYSTEM_CREATED"
  | "SYSTEM_DELETED"
  | "SYSTEM_USER_JOURNEY_CREATED"
  | "SYSTEM_USER_JOURNEY_UPDATED"
  | "SYSTEM_USER_JOURNEY_DELETED"
  | "SYSTEM_SERVICE_ASSOCIATED"
  | "SYSTEM_SERVICE_DISASSOCIATED"
  | "SYSTEM_POLICY_ASSOCIATED"
  | "SYSTEM_POLICY_DISASSOCIATED"
  | (string & {});
export type SystemEventTypeList = SystemEventType[];
export interface ListSystemEventsRequest {
  systemArn: string;
  eventTypes?: SystemEventType[] | undefined;
  startTime?: Date | undefined;
  endTime?: Date | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface SystemCreatedMetadata {}
export interface SystemDeletedMetadata {}
export interface ServiceReference {
  serviceId?: string | undefined;
  serviceName?: string | undefined;
}
export type ServiceReferenceList = ServiceReference[];
export interface SystemUserJourneyCreatedMetadata {
  userJourneyName?: string | undefined;
  associatedServices?: ServiceReference[] | undefined;
}
export interface StringChange {
  oldValue?: string | undefined;
  newValue?: string | undefined;
}
export interface ServiceReferenceChanges {
  added?: ServiceReference[] | undefined;
  removed?: ServiceReference[] | undefined;
}
export interface UserJourneyChanges {
  journeyDescription?: StringChange | undefined;
  associatedServices?: ServiceReferenceChanges | undefined;
}
export interface SystemUserJourneyUpdatedMetadata {
  userJourneyName?: string | undefined;
  changes?: UserJourneyChanges | undefined;
}
export interface SystemUserJourneyDeletedMetadata {
  userJourneyName?: string | undefined;
  associatedServicesAtDeletion?: ServiceReference[] | undefined;
}
export type UserJourneyNameList = string[];
export interface SystemServiceAssociatedMetadata {
  serviceName?: string | undefined;
  serviceArn?: string | undefined;
  userJourneys?: string[] | undefined;
}
export interface SystemServiceDisassociatedMetadata {
  serviceName?: string | undefined;
  serviceArn?: string | undefined;
  userJourneysAffected?: string[] | undefined;
  comment?: string | undefined;
}
export interface SystemPolicyAssociatedMetadata {
  policyName?: string | undefined;
  policyArn?: string | undefined;
}
export interface SystemPolicyDisassociatedMetadata {
  policyName?: string | undefined;
  policyArn?: string | undefined;
}
export type SystemEventMetadata =
  | {
      systemCreated: SystemCreatedMetadata;
      systemDeleted?: undefined;
      systemUserJourneyCreated?: undefined;
      systemUserJourneyUpdated?: undefined;
      systemUserJourneyDeleted?: undefined;
      systemServiceAssociated?: undefined;
      systemServiceDisassociated?: undefined;
      systemPolicyAssociated?: undefined;
      systemPolicyDisassociated?: undefined;
    }
  | {
      systemCreated?: undefined;
      systemDeleted: SystemDeletedMetadata;
      systemUserJourneyCreated?: undefined;
      systemUserJourneyUpdated?: undefined;
      systemUserJourneyDeleted?: undefined;
      systemServiceAssociated?: undefined;
      systemServiceDisassociated?: undefined;
      systemPolicyAssociated?: undefined;
      systemPolicyDisassociated?: undefined;
    }
  | {
      systemCreated?: undefined;
      systemDeleted?: undefined;
      systemUserJourneyCreated: SystemUserJourneyCreatedMetadata;
      systemUserJourneyUpdated?: undefined;
      systemUserJourneyDeleted?: undefined;
      systemServiceAssociated?: undefined;
      systemServiceDisassociated?: undefined;
      systemPolicyAssociated?: undefined;
      systemPolicyDisassociated?: undefined;
    }
  | {
      systemCreated?: undefined;
      systemDeleted?: undefined;
      systemUserJourneyCreated?: undefined;
      systemUserJourneyUpdated: SystemUserJourneyUpdatedMetadata;
      systemUserJourneyDeleted?: undefined;
      systemServiceAssociated?: undefined;
      systemServiceDisassociated?: undefined;
      systemPolicyAssociated?: undefined;
      systemPolicyDisassociated?: undefined;
    }
  | {
      systemCreated?: undefined;
      systemDeleted?: undefined;
      systemUserJourneyCreated?: undefined;
      systemUserJourneyUpdated?: undefined;
      systemUserJourneyDeleted: SystemUserJourneyDeletedMetadata;
      systemServiceAssociated?: undefined;
      systemServiceDisassociated?: undefined;
      systemPolicyAssociated?: undefined;
      systemPolicyDisassociated?: undefined;
    }
  | {
      systemCreated?: undefined;
      systemDeleted?: undefined;
      systemUserJourneyCreated?: undefined;
      systemUserJourneyUpdated?: undefined;
      systemUserJourneyDeleted?: undefined;
      systemServiceAssociated: SystemServiceAssociatedMetadata;
      systemServiceDisassociated?: undefined;
      systemPolicyAssociated?: undefined;
      systemPolicyDisassociated?: undefined;
    }
  | {
      systemCreated?: undefined;
      systemDeleted?: undefined;
      systemUserJourneyCreated?: undefined;
      systemUserJourneyUpdated?: undefined;
      systemUserJourneyDeleted?: undefined;
      systemServiceAssociated?: undefined;
      systemServiceDisassociated: SystemServiceDisassociatedMetadata;
      systemPolicyAssociated?: undefined;
      systemPolicyDisassociated?: undefined;
    }
  | {
      systemCreated?: undefined;
      systemDeleted?: undefined;
      systemUserJourneyCreated?: undefined;
      systemUserJourneyUpdated?: undefined;
      systemUserJourneyDeleted?: undefined;
      systemServiceAssociated?: undefined;
      systemServiceDisassociated?: undefined;
      systemPolicyAssociated: SystemPolicyAssociatedMetadata;
      systemPolicyDisassociated?: undefined;
    }
  | {
      systemCreated?: undefined;
      systemDeleted?: undefined;
      systemUserJourneyCreated?: undefined;
      systemUserJourneyUpdated?: undefined;
      systemUserJourneyDeleted?: undefined;
      systemServiceAssociated?: undefined;
      systemServiceDisassociated?: undefined;
      systemPolicyAssociated?: undefined;
      systemPolicyDisassociated: SystemPolicyDisassociatedMetadata;
    };
export interface SystemEventDetails {
  title: string;
  description: string;
  eventMetadata?: SystemEventMetadata | undefined;
}
export interface SystemEvent {
  eventId: string;
  timestamp: Date;
  eventType: SystemEventType;
  systemArn: string;
  actor: EventActor;
  eventDetails: SystemEventDetails;
}
export type SystemEventList = SystemEvent[];
export interface ListSystemEventsResponse {
  events: SystemEvent[];
  nextToken?: string | undefined;
}
export interface ListSystemsRequest {
  ouId?: string | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface SystemSummary {
  systemId: string;
  name: string;
  systemArn?: string | undefined;
  userJourneysCount?: number | undefined;
  servicesCount?: number | undefined;
  organizationId?: string | undefined;
  ouId?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type SystemSummaryList = SystemSummary[];
export interface ListSystemsResponse {
  systemSummaries: SystemSummary[];
  nextToken?: string | undefined;
}
export interface ListTagsForResourceRequest {
  resourceArn: string;
}
export interface ListTagsForResourceResponse {
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export interface ListTestRunDependenciesRequest {
  testRunId: string;
  serviceArn: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type TestRunDependencySource = "DISCOVERED" | "MANUAL" | (string & {});
export interface TestRunDependencySummary {
  dependencyId?: string | undefined;
  dependencyName: string;
  dnsName: string;
  criticality: DependencyCriticality;
  source: TestRunDependencySource;
  location?: string | undefined;
  sourceRegions?: string[] | undefined;
  provider?: string | undefined;
}
export type TestRunDependencySummaryList = TestRunDependencySummary[];
export interface ListTestRunDependenciesResponse {
  dependencies: TestRunDependencySummary[];
  nextToken?: string | undefined;
}
export interface ListTestRunEventsRequest {
  testRunId: string;
  serviceArn: string;
  startedAt?: Date | undefined;
  endedAt?: Date | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type TestRunEventAttributeKey = string;
export type TestRunEventAttributeValue = string;
export type TestRunEventAttributes = { [key: string]: string | undefined };
export interface TestRunEvent {
  eventId: string;
  eventType: string;
  message: string;
  timestamp: Date;
  attributes?: { [key: string]: string | undefined } | undefined;
}
export type TestRunEventList = TestRunEvent[];
export interface ListTestRunEventsResponse {
  events: TestRunEvent[];
  nextToken?: string | undefined;
}
export interface ListTestRunsRequest {
  serviceArn: string;
  testId?: string | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface TestRunSummary {
  testRunId: string;
  status: TestRunStatus;
  startedAt: Date;
  endedAt?: Date | undefined;
  testTemplateArn: string;
  testTemplateVersion?: string | undefined;
  serviceArn?: string | undefined;
  errorMessage?: string | undefined;
  reasonCode?: TestRunReasonCode | undefined;
  accountTargeting?: AccountTargeting | undefined;
}
export type TestRunSummaryList = TestRunSummary[];
export interface ListTestRunsResponse {
  testRuns: TestRunSummary[];
  nextToken?: string | undefined;
}
export type TestRunSourceArn = string;
export interface ListTestRunSourceEventsRequest {
  testRunId: string;
  serviceArn: string;
  sourceArn: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type TestRunSourceEventType = "ALARM" | (string & {});
export type AlarmState = "OK" | "ALARM" | "INSUFFICIENT_DATA" | (string & {});
export interface AlarmStateChangeDetail {
  state: AlarmState;
  previousState?: AlarmState | undefined;
  reason?: string | undefined;
}
export type TestRunSourceEventErrorCode = "ACCESS_DENIED" | "INTERNAL_ERROR" | (string & {});
export interface TestRunSourceEventError {
  errorCode: TestRunSourceEventErrorCode;
  errorMessage: string;
}
export type TestRunSourceEventDetail =
  | { alarmStateChange: AlarmStateChangeDetail; error?: undefined }
  | { alarmStateChange?: undefined; error: TestRunSourceEventError };
export interface TestRunSourceEvent {
  timestamp: Date;
  sourceArn: string;
  eventType: TestRunSourceEventType;
  detail: TestRunSourceEventDetail;
}
export type TestRunSourceEventList = TestRunSourceEvent[];
export interface ListTestRunSourceEventsResponse {
  testRunSourceEvents: TestRunSourceEvent[];
  nextToken?: string | undefined;
}
export type TestRunSourceType = "SUCCESS_CRITERIA" | "OBSERVABILITY" | (string & {});
export interface ListTestRunSourcesRequest {
  testRunId: string;
  serviceArn: string;
  type?: TestRunSourceType | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type TestSourceOutcome = "PASSED" | "FAILED" | "ERROR" | (string & {});
export interface TestRunSuccessCriteriaAlarmSummary {
  alarmArn: string;
  alarmName: string;
  region: string;
  accountId: string;
  outcome?: TestSourceOutcome | undefined;
  outcomeReason?: string | undefined;
}
export interface TestRunObservabilityAlarmSummary {
  alarmArn: string;
  alarmName: string;
  region: string;
  accountId: string;
}
export type TestRunSourceSummary =
  | { successCriteriaAlarm: TestRunSuccessCriteriaAlarmSummary; observabilityAlarm?: undefined }
  | { successCriteriaAlarm?: undefined; observabilityAlarm: TestRunObservabilityAlarmSummary };
export type TestRunSourceSummaryList = TestRunSourceSummary[];
export interface ListTestRunSourcesResponse {
  testRunSources: TestRunSourceSummary[];
  nextToken?: string | undefined;
}
export interface ListTestsRequest {
  serviceArn: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface TestSummary {
  testId: string;
  testTemplateArn: string;
  testTemplateVersion?: string | undefined;
  serviceArn: string;
  totalTestRuns: number;
  successfulTestRuns: number;
  creationTime: Date;
}
export type TestSummaryList = TestSummary[];
export interface ListTestsResponse {
  tests: TestSummary[];
  nextToken?: string | undefined;
}
export type TestSourceType = "SUCCESS_CRITERIA" | "OBSERVABILITY" | (string & {});
export interface ListTestSourcesRequest {
  testId: string;
  serviceArn: string;
  type?: TestSourceType | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface SuccessCriteriaAlarmSummary {
  alarmArn: string;
  alarmName: string;
  region: string;
  accountId: string;
  createdAt?: Date | undefined;
}
export interface ObservabilityAlarmSummary {
  alarmArn: string;
  alarmName: string;
  region: string;
  accountId: string;
  createdAt?: Date | undefined;
}
export type TestSourceSummary =
  | { successCriteriaAlarm: SuccessCriteriaAlarmSummary; observabilityAlarm?: undefined }
  | { successCriteriaAlarm?: undefined; observabilityAlarm: ObservabilityAlarmSummary };
export type TestSourceSummaryList = TestSourceSummary[];
export interface ListTestSourcesResponse {
  testSources: TestSourceSummary[];
  nextToken?: string | undefined;
}
export type TestTemplateSource = "AWS" | "SELF" | "CROSS_ACCOUNT" | (string & {});
export interface ListTestTemplatesRequest {
  source?: TestTemplateSource | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface TestTemplateSummary {
  testTemplateArn: string;
  name: string;
  description: string;
  testBoundary?: TestTemplateTestBoundary | undefined;
  latestVersion?: string | undefined;
  source?: TestTemplateSource | undefined;
  createdAt?: Date | undefined;
  sharingEnabled?: boolean | undefined;
  organizationId?: string | undefined;
}
export type TestTemplateSummaryList = TestTemplateSummary[];
export interface ListTestTemplatesResponse {
  testTemplates: TestTemplateSummary[];
  nextToken?: string | undefined;
}
export interface ListTestTemplateVersionsRequest {
  testTemplateArn: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface TestTemplateVersionSummary {
  testTemplateArn: string;
  name: string;
  description?: string | undefined;
  versionDescription?: string | undefined;
  versionCreatedAt?: Date | undefined;
  version?: string | undefined;
}
export type TestTemplateVersionSummaryList = TestTemplateVersionSummary[];
export interface ListTestTemplateVersionsResponse {
  testTemplateVersions: TestTemplateVersionSummary[];
  nextToken?: string | undefined;
}
export interface ListUserJourneysRequest {
  systemArn: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface UserJourneySummary {
  userJourneyId: string;
  name: string;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type UserJourneySummaryList = UserJourneySummary[];
export interface ListUserJourneysResponse {
  userJourneySummaries: UserJourneySummary[];
  nextToken?: string | undefined;
}
export interface PutScoringConfigurationRequest {
  status: EnablementStatus;
  scope: ScoringConfigurationScope;
  signals?: ScoringSignals | undefined;
  scoreThresholds?: ScoreThresholds | undefined;
}
export interface PutScoringConfigurationResponse {
  scoringConfiguration: ScoringConfiguration;
}
export interface PutTestSourcesRequest {
  testId: string;
  serviceArn: string;
  testSources: TestSourceInput[];
}
export interface PutTestSourcesResponse {}
export interface StartDependencyInsightsRequest {
  serviceArn: string;
  clientToken?: string | undefined;
}
export interface StartDependencyInsightsResponse {
  status: DependencyInsightsStatus;
}
export interface StartFailureModeAssessmentRequest {
  serviceArn: string;
  clientToken?: string | undefined;
}
export interface StartFailureModeAssessmentResponse {
  assessmentId?: string | undefined;
  serviceArn?: string | undefined;
  assessmentStatus?: AssessmentStatus | undefined;
  startedAt?: Date | undefined;
}
export interface StartTestRunRequest {
  testId: string;
  serviceArn: string;
}
export type ExperimentArnList = string[];
export interface StartTestRunResponse {
  testRunId: string;
  status: TestRunStatus;
  experimentArns: string[];
}
export interface StopTestRunRequest {
  testRunId: string;
  serviceArn: string;
}
export interface StopTestRunResponse {
  testRunId: string;
  status: TestRunStatus;
}
export interface TagResourceRequest {
  resourceArn: string;
  tags: { [key: string]: redacted.Redacted<string> | undefined };
}
export interface TagResourceResponse {}
export type TagKeyList = redacted.Redacted<string>[];
export interface UntagResourceRequest {
  resourceArn: string;
  tagKeys: redacted.Redacted<string>[];
}
export interface UntagResourceResponse {}
export interface UpdateAssertionRequest {
  serviceArn: string;
  assertionId: string;
  text?: string | undefined;
}
export interface UpdateAssertionResponse {
  assertion: Assertion;
}
export interface UpdateDependencyRequest {
  serviceArn: string;
  dependencyId: string;
  criticality?: DependencyCriticality | undefined;
  comment?: string | undefined;
}
export interface UpdateDependencyResponse {
  dependencyId: string;
  dependencyName: string;
  location: string;
  criticality: DependencyCriticality;
  comment?: string | undefined;
  provider?: string | undefined;
  updatedAt: Date;
}
export interface UpdateFailureModeFindingRequest {
  findingId: string;
  status: FindingStatus;
  serviceArn: string;
  comment?: string | undefined;
}
export interface UpdateFailureModeFindingResponse {
  finding?: Finding | undefined;
}
export interface UpdatePolicyRequest {
  policyArn: string;
  description?: string | undefined;
  availabilitySlo?: AvailabilitySlo | undefined;
  multiAz?: MultiAzTargets | undefined;
  multiRegion?: MultiRegionTargets | undefined;
  dataRecovery?: DataRecoveryTargets | undefined;
  sharingEnabled?: boolean | undefined;
}
export interface UpdatePolicyResponse {
  policy: Policy;
}
export interface UpdateServiceRequest {
  serviceArn: string;
  description?: string | undefined;
  associatedSystems?: AssociatedSystem[] | undefined;
  policyArn?: string | undefined;
  regions?: string[] | undefined;
  permissionModel?: PermissionModel | undefined;
  dependencyDiscovery?: DependencyDiscoveryInput | undefined;
  reportConfiguration?: ServiceReportConfiguration | undefined;
  devOpsAgentConfiguration?: DevOpsAgentConfiguration | undefined;
}
export interface UpdateServiceResponse {
  service: Service;
}
export interface UpdateServiceFunctionRequest {
  serviceArn: string;
  serviceFunctionId: string;
  name?: string | undefined;
  description?: string | undefined;
  criticality?: ServiceFunctionCriticality | undefined;
}
export interface UpdateServiceFunctionResponse {
  serviceFunction: ServiceFunction;
}
export interface UpdateSystemRequest {
  systemArn: string;
  description?: string | undefined;
  sharingEnabled?: boolean | undefined;
}
export interface UpdateSystemResponse {
  system: System;
}
export interface UpdateTestRequest {
  testId: string;
  serviceArn: string;
  loggingConfiguration?: LoggingConfiguration | undefined;
  stopConditions?: StopCondition[] | undefined;
  roleName?: string | undefined;
  parameters?: { [key: string]: string[] | undefined } | undefined;
  testTemplateVersion?: string | undefined;
}
export interface UpdateTestResponse {
  test: Test;
}
export interface UpdateTestTemplateRequest {
  testTemplateArn: string;
  description?: string | undefined;
  sharingEnabled?: boolean | undefined;
}
export interface UpdateTestTemplateResponse {
  testTemplate: TestTemplate;
}
export interface UpdateUserJourneyRequest {
  systemArn: string;
  userJourneyId: string;
  name?: string | undefined;
  description?: string | undefined;
  policyArn?: string | undefined;
}
export interface UpdateUserJourneyResponse {
  userJourney: UserJourney;
}
export type ValidationExceptionReason =
  | "INVALID_FIELD_VALUE"
  | "DUPLICATE_VALUE"
  | "MISSING_REQUIRED_FIELD"
  | "OTHER"
  | (string & {});
export interface ValidationExceptionField {
  name: string;
  message: string;
}
export type ValidationExceptionFieldList = ValidationExceptionField[];
export type CreateAssertionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Creates a resilience assertion for a service.
 */
export const createAssertion: API.OperationMethod<
  CreateAssertionRequest & RegionInput,
  CreateAssertionResponse,
  CreateAssertionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2784, __c87, 0) as any as S.Schema<CreateAssertionRequest>,
  output: __S(2848, __c89, 0) as any as S.Schema<CreateAssertionResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAssertion",
  telemetry: TELEMETRY,
  span: "CreateAssertion",
}));

export type CreateInputSourceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Creates an input source for a service.
 */
export const createInputSource: API.OperationMethod<
  CreateInputSourceRequest & RegionInput,
  CreateInputSourceResponse,
  CreateInputSourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3201, __c100, 1) as any as S.Schema<CreateInputSourceRequest>,
  output: __S(3264, __c102, 0) as any as S.Schema<CreateInputSourceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateInputSource",
  telemetry: TELEMETRY,
  span: "CreateInputSource",
}));

export type CreatePolicyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Creates a resilience policy that defines availability and disaster recovery requirements.
 */
export const createPolicy: API.OperationMethod<
  CreatePolicyRequest & RegionInput,
  CreatePolicyResponse,
  CreatePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3648, __c114, 0) as any as S.Schema<CreatePolicyRequest>,
  output: __S(3713, __c116, 1) as any as S.Schema<CreatePolicyResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePolicy",
  telemetry: TELEMETRY,
  span: "CreatePolicy",
}));

export type CreateReportError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * On-demand report creation. Idempotent -- duplicate requests with same clientToken return existing result.
 */
export const createReport: API.OperationMethod<
  CreateReportRequest & RegionInput,
  CreateReportResponse,
  CreateReportError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<CreateReportRequest>,
  output: __S(1, __c0, 1) as any as S.Schema<CreateReportResponse>,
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
  operationName: "CreateReport",
  telemetry: TELEMETRY,
  span: "CreateReport",
}));

export type CreateServiceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Creates a service.
 */
export const createService: API.OperationMethod<
  CreateServiceRequest & RegionInput,
  CreateServiceResponse,
  CreateServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c2, 0) as any as S.Schema<CreateServiceRequest>,
  output: __S(260, __c8, 4) as any as S.Schema<CreateServiceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateService",
  telemetry: TELEMETRY,
  span: "CreateService",
}));

export type CreateServiceFunctionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Creates a service function within a service.
 */
export const createServiceFunction: API.OperationMethod<
  CreateServiceFunctionRequest & RegionInput,
  CreateServiceFunctionResponse,
  CreateServiceFunctionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(320, __c10, 0) as any as S.Schema<CreateServiceFunctionRequest>,
  output: __S(384, __c12, 0) as any as S.Schema<CreateServiceFunctionResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateServiceFunction",
  telemetry: TELEMETRY,
  span: "CreateServiceFunction",
}));

export type CreateServiceFunctionResourcesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Associates resources with a service function.
 */
export const createServiceFunctionResources: API.OperationMethod<
  CreateServiceFunctionResourcesRequest & RegionInput,
  CreateServiceFunctionResourcesResponse,
  CreateServiceFunctionResourcesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c13, 0) as any as S.Schema<CreateServiceFunctionResourcesRequest>,
  output: __S(448, __c14, 0) as any as S.Schema<CreateServiceFunctionResourcesResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateServiceFunctionResources",
  telemetry: TELEMETRY,
  span: "CreateServiceFunctionResources",
}));

export type CreateSystemError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Creates a system that represents a logical grouping of services.
 */
export const createSystem: API.OperationMethod<
  CreateSystemRequest & RegionInput,
  CreateSystemResponse,
  CreateSystemError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c15, 0) as any as S.Schema<CreateSystemRequest>,
  output: __S(513, __c16, 1) as any as S.Schema<CreateSystemResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateSystem",
  telemetry: TELEMETRY,
  span: "CreateSystem",
}));

export type CreateTestError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Creates a test for a service by configuring a test template. Each service has one test per template.
 */
export const createTest: API.OperationMethod<
  CreateTestRequest & RegionInput,
  CreateTestResponse,
  CreateTestError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c17, 0) as any as S.Schema<CreateTestRequest>,
  output: __S(673, __c21, 1) as any as S.Schema<CreateTestResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateTest",
  telemetry: TELEMETRY,
  span: "CreateTest",
}));

export type CreateTestTemplateError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * The `CreateTestTemplate` operation creates a custom test template in AWS Resilience Hub. A custom test template defines the fault actions to run, the order to run them in, the test boundary, and the evaluation criteria. You can then create tests for your services from the template. The new template starts at version 1.
 *
 * You don't specify a test duration. The maximum duration of a test run is the duration of the longest chain of actions in the template, up to 720 minutes. Each account has a quota of 100 test templates. If you exceed this quota, the operation fails with a `ServiceQuotaExceededException`.
 */
export const createTestTemplate: API.OperationMethod<
  CreateTestTemplateRequest & RegionInput,
  CreateTestTemplateResponse,
  CreateTestTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c22, 0) as any as S.Schema<CreateTestTemplateRequest>,
  output: __S(771, __c24, 3) as any as S.Schema<CreateTestTemplateResponse>,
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
  operationName: "CreateTestTemplate",
  telemetry: TELEMETRY,
  span: "CreateTestTemplate",
}));

export type CreateTestTemplateVersionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new version of a custom test template. You must specify at least one of `evaluationCriteria`, `actions`, or `versionDescription`. Every request creates a new version, even if it matches the previous version. The new version becomes the latest version of the template, and fields that you don't specify keep their values from the previous latest version.
 *
 * Tests that you pinned to an earlier version keep using that version until you update them. You can't create versions of recommended test templates.
 */
export const createTestTemplateVersion: API.OperationMethod<
  CreateTestTemplateVersionRequest & RegionInput,
  CreateTestTemplateVersionResponse,
  CreateTestTemplateVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c25, 0) as any as S.Schema<CreateTestTemplateVersionRequest>,
  output: __S(771, __c24, 3) as any as S.Schema<CreateTestTemplateVersionResponse>,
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
  operationName: "CreateTestTemplateVersion",
  telemetry: TELEMETRY,
  span: "CreateTestTemplateVersion",
}));

export type CreateUserJourneyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Creates a user journey within a system.
 */
export const createUserJourney: API.OperationMethod<
  CreateUserJourneyRequest & RegionInput,
  CreateUserJourneyResponse,
  CreateUserJourneyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(832, __c26, 0) as any as S.Schema<CreateUserJourneyRequest>,
  output: __S(865, __c27, 1) as any as S.Schema<CreateUserJourneyResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateUserJourney",
  telemetry: TELEMETRY,
  span: "CreateUserJourney",
}));

export type DeleteAssertionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a resilience assertion from a service.
 */
export const deleteAssertion: API.OperationMethod<
  DeleteAssertionRequest & RegionInput,
  DeleteAssertionResponse,
  DeleteAssertionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c28, 0) as any as S.Schema<DeleteAssertionRequest>,
  output: __S(897, __c28, 1) as any as S.Schema<DeleteAssertionResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAssertion",
  telemetry: TELEMETRY,
  span: "DeleteAssertion",
}));

export type DeleteInputSourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an input source.
 */
export const deleteInputSource: API.OperationMethod<
  DeleteInputSourceRequest & RegionInput,
  DeleteInputSourceResponse,
  DeleteInputSourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(928, __c29, 0) as any as S.Schema<DeleteInputSourceRequest>,
  output: __S(3264, __c102, 0) as any as S.Schema<DeleteInputSourceResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteInputSource",
  telemetry: TELEMETRY,
  span: "DeleteInputSource",
}));

export type DeletePolicyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a resilience policy.
 */
export const deletePolicy: API.OperationMethod<
  DeletePolicyRequest & RegionInput,
  DeletePolicyResponse,
  DeletePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(960, __c30, 0) as any as S.Schema<DeletePolicyRequest>,
  output: __S(961, __c30, 1) as any as S.Schema<DeletePolicyResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePolicy",
  telemetry: TELEMETRY,
  span: "DeletePolicy",
}));

export type DeleteServiceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a service.
 */
export const deleteService: API.OperationMethod<
  DeleteServiceRequest & RegionInput,
  DeleteServiceResponse,
  DeleteServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c31, 0) as any as S.Schema<DeleteServiceRequest>,
  output: __S(993, __c31, 1) as any as S.Schema<DeleteServiceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteService",
  telemetry: TELEMETRY,
  span: "DeleteService",
}));

export type DeleteServiceFunctionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a service function.
 */
export const deleteServiceFunction: API.OperationMethod<
  DeleteServiceFunctionRequest & RegionInput,
  DeleteServiceFunctionResponse,
  DeleteServiceFunctionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c32, 0) as any as S.Schema<DeleteServiceFunctionRequest>,
  output: __S(1025, __c32, 1) as any as S.Schema<DeleteServiceFunctionResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteServiceFunction",
  telemetry: TELEMETRY,
  span: "DeleteServiceFunction",
}));

export type DeleteServiceFunctionResourcesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Removes resources from a service function.
 */
export const deleteServiceFunctionResources: API.OperationMethod<
  DeleteServiceFunctionResourcesRequest & RegionInput,
  DeleteServiceFunctionResourcesResponse,
  DeleteServiceFunctionResourcesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1056, __c33, 0) as any as S.Schema<DeleteServiceFunctionResourcesRequest>,
  output: __S(448, __c14, 0) as any as S.Schema<DeleteServiceFunctionResourcesResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteServiceFunctionResources",
  telemetry: TELEMETRY,
  span: "DeleteServiceFunctionResources",
}));

export type DeleteSystemError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a system.
 */
export const deleteSystem: API.OperationMethod<
  DeleteSystemRequest & RegionInput,
  DeleteSystemResponse,
  DeleteSystemError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c34, 0) as any as S.Schema<DeleteSystemRequest>,
  output: __S(1089, __c34, 1) as any as S.Schema<DeleteSystemResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSystem",
  telemetry: TELEMETRY,
  span: "DeleteSystem",
}));

export type DeleteTestError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a test.
 */
export const deleteTest: API.OperationMethod<
  DeleteTestRequest & RegionInput,
  DeleteTestResponse,
  DeleteTestError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1120, __c35, 0) as any as S.Schema<DeleteTestRequest>,
  output: __S(1121, __c35, 1) as any as S.Schema<DeleteTestResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteTest",
  telemetry: TELEMETRY,
  span: "DeleteTest",
}));

export type DeleteTestSourcesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Removes monitoring sources from a test. The operation is transactional and idempotent -- removing a source that is not attached is a no-op.
 */
export const deleteTestSources: API.OperationMethod<
  DeleteTestSourcesRequest & RegionInput,
  DeleteTestSourcesResponse,
  DeleteTestSourcesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1152, __c36, 0) as any as S.Schema<DeleteTestSourcesRequest>,
  output: __S(1184, __c37, 0) as any as S.Schema<DeleteTestSourcesResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteTestSources",
  telemetry: TELEMETRY,
  span: "DeleteTestSources",
}));

export type DeleteTestTemplateError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a custom test template and all of its versions. You can't delete recommended test templates.
 */
export const deleteTestTemplate: API.OperationMethod<
  DeleteTestTemplateRequest & RegionInput,
  DeleteTestTemplateResponse,
  DeleteTestTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1248, __c39, 0) as any as S.Schema<DeleteTestTemplateRequest>,
  output: __S(1249, __c39, 1) as any as S.Schema<DeleteTestTemplateResponse>,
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
  operationName: "DeleteTestTemplate",
  telemetry: TELEMETRY,
  span: "DeleteTestTemplate",
}));

export type DeleteUserJourneyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a user journey.
 */
export const deleteUserJourney: API.OperationMethod<
  DeleteUserJourneyRequest & RegionInput,
  DeleteUserJourneyResponse,
  DeleteUserJourneyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1280, __c40, 0) as any as S.Schema<DeleteUserJourneyRequest>,
  output: __S(1281, __c40, 1) as any as S.Schema<DeleteUserJourneyResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteUserJourney",
  telemetry: TELEMETRY,
  span: "DeleteUserJourney",
}));

export type GetDependencyInsightsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the dependency insights generated for a service. The response reports the current generation status; insights are populated once generation has completed. If generation failed, the response includes an error code, whose possible values are listed under the response's errorCode field, and a message describing the cause. To use this operation, you must have the `resiliencehub:GetDependencyInsights` permission on the service.
 */
export const getDependencyInsights: API.OperationMethod<
  GetDependencyInsightsRequest & RegionInput,
  GetDependencyInsightsResponse,
  GetDependencyInsightsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1312, __c41, 0) as any as S.Schema<GetDependencyInsightsRequest>,
  output: __S(1315, __c41, 3) as any as S.Schema<GetDependencyInsightsResponse>,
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
  operationName: "GetDependencyInsights",
  telemetry: TELEMETRY,
  span: "GetDependencyInsights",
}));

export type GetFailureModeFindingError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a finding by findingId.
 */
export const getFailureModeFinding: API.OperationMethod<
  GetFailureModeFindingRequest & RegionInput,
  GetFailureModeFindingResponse,
  GetFailureModeFindingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1344, __c42, 0) as any as S.Schema<GetFailureModeFindingRequest>,
  output: __S(1379, __c43, 3) as any as S.Schema<GetFailureModeFindingResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetFailureModeFinding",
  telemetry: TELEMETRY,
  span: "GetFailureModeFinding",
}));

export type GetPolicyError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a resilience policy by ARN.
 */
export const getPolicy: API.OperationMethod<
  GetPolicyRequest & RegionInput,
  GetPolicyResponse,
  GetPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1408, __c44, 0) as any as S.Schema<GetPolicyRequest>,
  output: __S(3713, __c116, 1) as any as S.Schema<GetPolicyResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPolicy",
  telemetry: TELEMETRY,
  span: "GetPolicy",
}));

export type GetResilienceScoreError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the resilience score of a service, or previews it under a proposed scoring configuration.
 */
export const getResilienceScore: API.OperationMethod<
  GetResilienceScoreRequest & RegionInput,
  GetResilienceScoreResponse,
  GetResilienceScoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1440, __c45, 0) as any as S.Schema<GetResilienceScoreRequest>,
  output: __S(1441, __c45, 1) as any as S.Schema<GetResilienceScoreResponse>,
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
  operationName: "GetResilienceScore",
  telemetry: TELEMETRY,
  span: "GetResilienceScore",
}));

export type GetScoringConfigurationError =
  | AccessDeniedException
  | InternalServerException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the active resilience scoring configuration for your account.
 */
export const getScoringConfiguration: API.OperationMethod<
  GetScoringConfigurationRequest & RegionInput,
  GetScoringConfigurationResponse,
  GetScoringConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1504, __c47, 0) as any as S.Schema<GetScoringConfigurationRequest>,
  output: __S(1537, __c48, 1) as any as S.Schema<GetScoringConfigurationResponse>,
  errors: [AccessDeniedException, InternalServerException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetScoringConfiguration",
  telemetry: TELEMETRY,
  span: "GetScoringConfiguration",
}));

export type GetServiceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a service by ARN.
 */
export const getService: API.OperationMethod<
  GetServiceRequest & RegionInput,
  GetServiceResponse,
  GetServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1568, __c49, 0) as any as S.Schema<GetServiceRequest>,
  output: __S(260, __c8, 4) as any as S.Schema<GetServiceResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetService",
  telemetry: TELEMETRY,
  span: "GetService",
}));

export type GetSystemError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a system by ARN.
 */
export const getSystem: API.OperationMethod<
  GetSystemRequest & RegionInput,
  GetSystemResponse,
  GetSystemError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1600, __c50, 0) as any as S.Schema<GetSystemRequest>,
  output: __S(513, __c16, 1) as any as S.Schema<GetSystemResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSystem",
  telemetry: TELEMETRY,
  span: "GetSystem",
}));

export type GetTestError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a test by ID.
 */
export const getTest: API.OperationMethod<
  GetTestRequest & RegionInput,
  GetTestResponse,
  GetTestError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1632, __c51, 0) as any as S.Schema<GetTestRequest>,
  output: __S(673, __c21, 1) as any as S.Schema<GetTestResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTest",
  telemetry: TELEMETRY,
  span: "GetTest",
}));

export type GetTestRunError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a test run by ID, including its status, results, and the configuration snapshotted when the run started.
 */
export const getTestRun: API.OperationMethod<
  GetTestRunRequest & RegionInput,
  GetTestRunResponse,
  GetTestRunError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1664, __c52, 0) as any as S.Schema<GetTestRunRequest>,
  output: __S(1671, __c52, 7) as any as S.Schema<GetTestRunResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTestRun",
  telemetry: TELEMETRY,
  span: "GetTestRun",
}));

export type GetTestTemplateError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a resilience test template by ARN, including the parameters it accepts and the fault actions it runs.
 */
export const getTestTemplate: API.OperationMethod<
  GetTestTemplateRequest & RegionInput,
  GetTestTemplateResponse,
  GetTestTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1696, __c53, 0) as any as S.Schema<GetTestTemplateRequest>,
  output: __S(771, __c24, 3) as any as S.Schema<GetTestTemplateResponse>,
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
  operationName: "GetTestTemplate",
  telemetry: TELEMETRY,
  span: "GetTestTemplate",
}));

export type GetUserJourneyError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a user journey.
 */
export const getUserJourney: API.OperationMethod<
  GetUserJourneyRequest & RegionInput,
  GetUserJourneyResponse,
  GetUserJourneyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1728, __c54, 0) as any as S.Schema<GetUserJourneyRequest>,
  output: __S(865, __c27, 1) as any as S.Schema<GetUserJourneyResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetUserJourney",
  telemetry: TELEMETRY,
  span: "GetUserJourney",
}));

export type ImportAppError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Imports a V1 app into the V2 resource model, creating a service with the same name.
 */
export const importApp: API.OperationMethod<
  ImportAppRequest & RegionInput,
  ImportAppResponse,
  ImportAppError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1760, __c55, 0) as any as S.Schema<ImportAppRequest>,
  output: __S(260, __c8, 4) as any as S.Schema<ImportAppResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ImportApp",
  telemetry: TELEMETRY,
  span: "ImportApp",
}));

export type ImportPolicyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Imports a V1 policy into V2, mapping RTO/RPO values from V1 scenarios.
 */
export const importPolicy: API.OperationMethod<
  ImportPolicyRequest & RegionInput,
  ImportPolicyResponse,
  ImportPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1792, __c56, 0) as any as S.Schema<ImportPolicyRequest>,
  output: __S(3713, __c116, 1) as any as S.Schema<ImportPolicyResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ImportPolicy",
  telemetry: TELEMETRY,
  span: "ImportPolicy",
}));

export type ListAssertionsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists resilience assertions for a service.
 */
export const listAssertions: API.PaginatedOperationMethod<
  ListAssertionsRequest & RegionInput,
  ListAssertionsResponse,
  ListAssertionsError,
  Credentials | HttpClient.HttpClient,
  Assertion
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1824, __c57, 0) as any as S.Schema<ListAssertionsRequest>,
  output: __S(1826, __c57, 2) as any as S.Schema<ListAssertionsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssertions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "assertions",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssertions",
})) as any;

export type ListDependenciesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists dependencies discovered for services.
 */
export const listDependencies: API.PaginatedOperationMethod<
  ListDependenciesRequest & RegionInput,
  ListDependenciesResponse,
  ListDependenciesError,
  Credentials | HttpClient.HttpClient,
  DependencySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1856, __c58, 0) as any as S.Schema<ListDependenciesRequest>,
  output: __S(1864, __c58, 8) as any as S.Schema<ListDependenciesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDependencies",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "dependencySummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDependencies",
})) as any;

export type ListFailureModeAssessmentsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists failure mode assessments.
 */
export const listFailureModeAssessments: API.PaginatedOperationMethod<
  ListFailureModeAssessmentsRequest & RegionInput,
  ListFailureModeAssessmentsResponse,
  ListFailureModeAssessmentsError,
  Credentials | HttpClient.HttpClient,
  AssessmentSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1888, __c59, 0) as any as S.Schema<ListFailureModeAssessmentsRequest>,
  output: __S(1891, __c59, 3) as any as S.Schema<ListFailureModeAssessmentsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListFailureModeAssessments",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "assessmentSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListFailureModeAssessments",
})) as any;

export type ListFailureModeFindingsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * List findings.
 */
export const listFailureModeFindings: API.PaginatedOperationMethod<
  ListFailureModeFindingsRequest & RegionInput,
  ListFailureModeFindingsResponse,
  ListFailureModeFindingsError,
  Credentials | HttpClient.HttpClient,
  FindingSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1952, __c61, 0) as any as S.Schema<ListFailureModeFindingsRequest>,
  output: __S(1955, __c61, 3) as any as S.Schema<ListFailureModeFindingsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListFailureModeFindings",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "findingsSummary",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListFailureModeFindings",
})) as any;

export type ListInputSourcesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists input sources for a service.
 */
export const listInputSources: API.PaginatedOperationMethod<
  ListInputSourcesRequest & RegionInput,
  ListInputSourcesResponse,
  ListInputSourcesError,
  Credentials | HttpClient.HttpClient,
  InputSourceSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1984, __c62, 0) as any as S.Schema<ListInputSourcesRequest>,
  output: __S(1987, __c62, 3) as any as S.Schema<ListInputSourcesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListInputSources",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "inputSourceSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListInputSources",
})) as any;

export type ListPoliciesError =
  | AccessDeniedException
  | InternalServerException
  | ValidationException
  | CommonErrors;
/**
 * Lists resilience policies.
 */
export const listPolicies: API.PaginatedOperationMethod<
  ListPoliciesRequest & RegionInput,
  ListPoliciesResponse,
  ListPoliciesError,
  Credentials | HttpClient.HttpClient,
  PolicySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2016, __c63, 0) as any as S.Schema<ListPoliciesRequest>,
  output: __S(2019, __c63, 3) as any as S.Schema<ListPoliciesResponse>,
  errors: [AccessDeniedException, InternalServerException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPolicies",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "policySummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPolicies",
})) as any;

export type ListPolicyEventsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists events for a resilience policy, including services that started or stopped using it, changes to cross-account sharing, and deletion of the policy.
 */
export const listPolicyEvents: API.PaginatedOperationMethod<
  ListPolicyEventsRequest & RegionInput,
  ListPolicyEventsResponse,
  ListPolicyEventsError,
  Credentials | HttpClient.HttpClient,
  PolicyEvent
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2048, __c64, 0) as any as S.Schema<ListPolicyEventsRequest>,
  output: __S(2055, __c64, 7) as any as S.Schema<ListPolicyEventsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPolicyEvents",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "events",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPolicyEvents",
})) as any;

export type ListReportsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * List reports for a service, or all reports owned by the account if serviceArn is not provided.
 */
export const listReports: API.PaginatedOperationMethod<
  ListReportsRequest & RegionInput,
  ListReportsResponse,
  ListReportsError,
  Credentials | HttpClient.HttpClient,
  ReportGenerationResult
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2112, __c66, 0) as any as S.Schema<ListReportsRequest>,
  output: __S(2114, __c66, 2) as any as S.Schema<ListReportsResponse>,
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
  operationName: "ListReports",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "reportGenerationResults",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListReports",
})) as any;

export type ListResolvedTestRunTargetResourcesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the AWS resources that AWS Fault Injection Service (AWS FIS) resolved as targets for a test run.
 */
export const listResolvedTestRunTargetResources: API.PaginatedOperationMethod<
  ListResolvedTestRunTargetResourcesRequest & RegionInput,
  ListResolvedTestRunTargetResourcesResponse,
  ListResolvedTestRunTargetResourcesError,
  Credentials | HttpClient.HttpClient,
  ResolvedTargetResource
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2144, __c67, 0) as any as S.Schema<ListResolvedTestRunTargetResourcesRequest>,
  output: __S(2147, __c67, 3) as any as S.Schema<ListResolvedTestRunTargetResourcesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResolvedTestRunTargetResources",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "resolvedTargetResources",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResolvedTestRunTargetResources",
})) as any;

export type ListResourcesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * List resources.
 */
export const listResources: API.PaginatedOperationMethod<
  ListResourcesRequest & RegionInput,
  ListResourcesResponse,
  ListResourcesError,
  Credentials | HttpClient.HttpClient,
  ServiceResource
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2176, __c68, 0) as any as S.Schema<ListResourcesRequest>,
  output: __S(2181, __c68, 5) as any as S.Schema<ListResourcesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResources",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "serviceResources",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResources",
})) as any;

export type ListServiceEventsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists events for a service.
 */
export const listServiceEvents: API.PaginatedOperationMethod<
  ListServiceEventsRequest & RegionInput,
  ListServiceEventsResponse,
  ListServiceEventsError,
  Credentials | HttpClient.HttpClient,
  ServiceEvent
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2208, __c69, 0) as any as S.Schema<ListServiceEventsRequest>,
  output: __S(2224, __c69, 16) as any as S.Schema<ListServiceEventsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListServiceEvents",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "events",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListServiceEvents",
})) as any;

export type ListServiceFunctionsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists service functions for a service.
 */
export const listServiceFunctions: API.PaginatedOperationMethod<
  ListServiceFunctionsRequest & RegionInput,
  ListServiceFunctionsResponse,
  ListServiceFunctionsError,
  Credentials | HttpClient.HttpClient,
  ServiceFunction
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2240, __c70, 0) as any as S.Schema<ListServiceFunctionsRequest>,
  output: __S(2242, __c70, 2) as any as S.Schema<ListServiceFunctionsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListServiceFunctions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "serviceFunctions",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListServiceFunctions",
})) as any;

export type ListServicesError =
  | AccessDeniedException
  | InternalServerException
  | ValidationException
  | CommonErrors;
/**
 * Lists services.
 */
export const listServices: API.PaginatedOperationMethod<
  ListServicesRequest & RegionInput,
  ListServicesResponse,
  ListServicesError,
  Credentials | HttpClient.HttpClient,
  ServiceSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2272, __c71, 0) as any as S.Schema<ListServicesRequest>,
  output: __S(2276, __c71, 4) as any as S.Schema<ListServicesResponse>,
  errors: [AccessDeniedException, InternalServerException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListServices",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "serviceSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListServices",
})) as any;

export type ListServiceScoreEventsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists score events for a service.
 */
export const listServiceScoreEvents: API.PaginatedOperationMethod<
  ListServiceScoreEventsRequest & RegionInput,
  ListServiceScoreEventsResponse,
  ListServiceScoreEventsError,
  Credentials | HttpClient.HttpClient,
  ServiceScoreEvent
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2304, __c72, 0) as any as S.Schema<ListServiceScoreEventsRequest>,
  output: __S(2308, __c72, 4) as any as S.Schema<ListServiceScoreEventsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListServiceScoreEvents",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "events",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListServiceScoreEvents",
})) as any;

export type ListServiceTopologyEdgesError =
  | AccessDeniedException
  | InternalServerException
  | ValidationException
  | CommonErrors;
/**
 * Lists topology edges for a service.
 */
export const listServiceTopologyEdges: API.PaginatedOperationMethod<
  ListServiceTopologyEdgesRequest & RegionInput,
  ListServiceTopologyEdgesResponse,
  ListServiceTopologyEdgesError,
  Credentials | HttpClient.HttpClient,
  ServiceTopologyEdgeSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2336, __c73, 0) as any as S.Schema<ListServiceTopologyEdgesRequest>,
  output: __S(2341, __c73, 5) as any as S.Schema<ListServiceTopologyEdgesResponse>,
  errors: [AccessDeniedException, InternalServerException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListServiceTopologyEdges",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "serviceTopologyEdgeSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListServiceTopologyEdges",
})) as any;

export type ListSystemEventsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists events for a system.
 */
export const listSystemEvents: API.PaginatedOperationMethod<
  ListSystemEventsRequest & RegionInput,
  ListSystemEventsResponse,
  ListSystemEventsError,
  Credentials | HttpClient.HttpClient,
  SystemEvent
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2368, __c74, 0) as any as S.Schema<ListSystemEventsRequest>,
  output: __S(2384, __c74, 16) as any as S.Schema<ListSystemEventsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSystemEvents",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "events",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSystemEvents",
})) as any;

export type ListSystemsError =
  | AccessDeniedException
  | InternalServerException
  | ValidationException
  | CommonErrors;
/**
 * Lists systems.
 */
export const listSystems: API.PaginatedOperationMethod<
  ListSystemsRequest & RegionInput,
  ListSystemsResponse,
  ListSystemsError,
  Credentials | HttpClient.HttpClient,
  SystemSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2400, __c75, 0) as any as S.Schema<ListSystemsRequest>,
  output: __S(2403, __c75, 3) as any as S.Schema<ListSystemsResponse>,
  errors: [AccessDeniedException, InternalServerException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSystems",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "systemSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSystems",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the tags for a resource.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2464, __c77, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(2465, __c77, 1) as any as S.Schema<ListTagsForResourceResponse>,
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

export type ListTestRunDependenciesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the dependencies that a test run blocked. Each dependency reflects the discovered classification captured when the run started, so results do not change if a dependency is reclassified after the run.
 */
export const listTestRunDependencies: API.PaginatedOperationMethod<
  ListTestRunDependenciesRequest & RegionInput,
  ListTestRunDependenciesResponse,
  ListTestRunDependenciesError,
  Credentials | HttpClient.HttpClient,
  TestRunDependencySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2496, __c78, 0) as any as S.Schema<ListTestRunDependenciesRequest>,
  output: __S(2499, __c78, 3) as any as S.Schema<ListTestRunDependenciesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTestRunDependencies",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "dependencies",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTestRunDependencies",
})) as any;

export type ListTestRunEventsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the events in a test run's timeline.
 */
export const listTestRunEvents: API.PaginatedOperationMethod<
  ListTestRunEventsRequest & RegionInput,
  ListTestRunEventsResponse,
  ListTestRunEventsError,
  Credentials | HttpClient.HttpClient,
  TestRunEvent
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2528, __c79, 0) as any as S.Schema<ListTestRunEventsRequest>,
  output: __S(2531, __c79, 3) as any as S.Schema<ListTestRunEventsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTestRunEvents",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "events",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTestRunEvents",
})) as any;

export type ListTestRunsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the runs of a test, or all test runs for a service.
 */
export const listTestRuns: API.PaginatedOperationMethod<
  ListTestRunsRequest & RegionInput,
  ListTestRunsResponse,
  ListTestRunsError,
  Credentials | HttpClient.HttpClient,
  TestRunSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2560, __c80, 0) as any as S.Schema<ListTestRunsRequest>,
  output: __S(2563, __c80, 3) as any as S.Schema<ListTestRunsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTestRuns",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "testRuns",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTestRuns",
})) as any;

export type ListTestRunSourceEventsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the state-change events observed for a test run monitoring source. Events are returned for one source per call, in chronological order.
 */
export const listTestRunSourceEvents: API.PaginatedOperationMethod<
  ListTestRunSourceEventsRequest & RegionInput,
  ListTestRunSourceEventsResponse,
  ListTestRunSourceEventsError,
  Credentials | HttpClient.HttpClient,
  TestRunSourceEvent
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2592, __c81, 0) as any as S.Schema<ListTestRunSourceEventsRequest>,
  output: __S(2598, __c81, 6) as any as S.Schema<ListTestRunSourceEventsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTestRunSourceEvents",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "testRunSourceEvents",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTestRunSourceEvents",
})) as any;

export type ListTestRunSourcesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the monitoring source snapshots captured for a test run, optionally filtered by type.
 */
export const listTestRunSources: API.PaginatedOperationMethod<
  ListTestRunSourcesRequest & RegionInput,
  ListTestRunSourcesResponse,
  ListTestRunSourcesError,
  Credentials | HttpClient.HttpClient,
  TestRunSourceSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2624, __c82, 0) as any as S.Schema<ListTestRunSourcesRequest>,
  output: __S(2629, __c82, 5) as any as S.Schema<ListTestRunSourcesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTestRunSources",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "testRunSources",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTestRunSources",
})) as any;

export type ListTestsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the tests configured for a service.
 */
export const listTests: API.PaginatedOperationMethod<
  ListTestsRequest & RegionInput,
  ListTestsResponse,
  ListTestsError,
  Credentials | HttpClient.HttpClient,
  TestSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2656, __c83, 0) as any as S.Schema<ListTestsRequest>,
  output: __S(2659, __c83, 3) as any as S.Schema<ListTestsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTests",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "tests",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTests",
})) as any;

export type ListTestSourcesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the monitoring sources attached to a test, optionally filtered by type.
 */
export const listTestSources: API.PaginatedOperationMethod<
  ListTestSourcesRequest & RegionInput,
  ListTestSourcesResponse,
  ListTestSourcesError,
  Credentials | HttpClient.HttpClient,
  TestSourceSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2688, __c84, 0) as any as S.Schema<ListTestSourcesRequest>,
  output: __S(2692, __c84, 4) as any as S.Schema<ListTestSourcesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTestSources",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "testSources",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTestSources",
})) as any;

export type ListTestTemplatesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the available resilience test templates. A test template is a pre-configured, AWS recommended test that defines which resilience capability to validate.
 */
export const listTestTemplates: API.PaginatedOperationMethod<
  ListTestTemplatesRequest & RegionInput,
  ListTestTemplatesResponse,
  ListTestTemplatesError,
  Credentials | HttpClient.HttpClient,
  TestTemplateSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2720, __c85, 0) as any as S.Schema<ListTestTemplatesRequest>,
  output: __S(2723, __c85, 3) as any as S.Schema<ListTestTemplatesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTestTemplates",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "testTemplates",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTestTemplates",
})) as any;

export type ListTestTemplateVersionsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the versions of a test template. We recommend using pagination to ensure that the operation returns quickly and successfully.
 */
export const listTestTemplateVersions: API.PaginatedOperationMethod<
  ListTestTemplateVersionsRequest & RegionInput,
  ListTestTemplateVersionsResponse,
  ListTestTemplateVersionsError,
  Credentials | HttpClient.HttpClient,
  TestTemplateVersionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2752, __c86, 0) as any as S.Schema<ListTestTemplateVersionsRequest>,
  output: __S(2755, __c86, 3) as any as S.Schema<ListTestTemplateVersionsResponse>,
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
  operationName: "ListTestTemplateVersions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "testTemplateVersions",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTestTemplateVersions",
})) as any;

export type ListUserJourneysError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists user journeys for a system.
 */
export const listUserJourneys: API.PaginatedOperationMethod<
  ListUserJourneysRequest & RegionInput,
  ListUserJourneysResponse,
  ListUserJourneysError,
  Credentials | HttpClient.HttpClient,
  UserJourneySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2880, __c90, 0) as any as S.Schema<ListUserJourneysRequest>,
  output: __S(2883, __c90, 3) as any as S.Schema<ListUserJourneysResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListUserJourneys",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "userJourneySummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListUserJourneys",
})) as any;

export type PutScoringConfigurationError =
  | AccessDeniedException
  | InternalServerException
  | ValidationException
  | CommonErrors;
/**
 * Sets the resilience scoring configuration for your account.
 */
export const putScoringConfiguration: API.OperationMethod<
  PutScoringConfigurationRequest & RegionInput,
  PutScoringConfigurationResponse,
  PutScoringConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2912, __c91, 0) as any as S.Schema<PutScoringConfigurationRequest>,
  output: __S(1537, __c48, 1) as any as S.Schema<PutScoringConfigurationResponse>,
  errors: [AccessDeniedException, InternalServerException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutScoringConfiguration",
  telemetry: TELEMETRY,
  span: "PutScoringConfiguration",
}));

export type PutTestSourcesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Adds or updates the monitoring sources on a test. The operation is transactional -- either every source is written or the call fails and nothing is written.
 */
export const putTestSources: API.OperationMethod<
  PutTestSourcesRequest & RegionInput,
  PutTestSourcesResponse,
  PutTestSourcesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2944, __c92, 0) as any as S.Schema<PutTestSourcesRequest>,
  output: __S(1184, __c37, 0) as any as S.Schema<PutTestSourcesResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutTestSources",
  telemetry: TELEMETRY,
  span: "PutTestSources",
}));

export type StartDependencyInsightsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts generating dependency insights for a service. Generation runs asynchronously; the response returns the initial status, and you retrieve the results with GetDependencyInsights. To use this operation, you must have the `resiliencehub:StartDependencyInsights` permission on the service.
 */
export const startDependencyInsights: API.OperationMethod<
  StartDependencyInsightsRequest & RegionInput,
  StartDependencyInsightsResponse,
  StartDependencyInsightsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2976, __c93, 0) as any as S.Schema<StartDependencyInsightsRequest>,
  output: __S(2977, __c93, 1) as any as S.Schema<StartDependencyInsightsResponse>,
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
  operationName: "StartDependencyInsights",
  telemetry: TELEMETRY,
  span: "StartDependencyInsights",
}));

export type StartFailureModeAssessmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a failure mode assessment.
 */
export const startFailureModeAssessment: API.OperationMethod<
  StartFailureModeAssessmentRequest & RegionInput,
  StartFailureModeAssessmentResponse,
  StartFailureModeAssessmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3008, __c94, 0) as any as S.Schema<StartFailureModeAssessmentRequest>,
  output: __S(3009, __c94, 1) as any as S.Schema<StartFailureModeAssessmentResponse>,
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
  operationName: "StartFailureModeAssessment",
  telemetry: TELEMETRY,
  span: "StartFailureModeAssessment",
}));

export type StartTestRunError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Starts a run of a test. Each run scopes to the current resources in the service and produces a pass or fail outcome.
 */
export const startTestRun: API.OperationMethod<
  StartTestRunRequest & RegionInput,
  StartTestRunResponse,
  StartTestRunError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3040, __c95, 0) as any as S.Schema<StartTestRunRequest>,
  output: __S(3041, __c95, 1) as any as S.Schema<StartTestRunResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartTestRun",
  telemetry: TELEMETRY,
  span: "StartTestRun",
}));

export type StopTestRunError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Stops an in-progress test run.
 */
export const stopTestRun: API.OperationMethod<
  StopTestRunRequest & RegionInput,
  StopTestRunResponse,
  StopTestRunError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3072, __c96, 0) as any as S.Schema<StopTestRunRequest>,
  output: __S(3073, __c96, 1) as any as S.Schema<StopTestRunResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopTestRun",
  telemetry: TELEMETRY,
  span: "StopTestRun",
}));

export type TagResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Adds tags to a resource.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3104, __c97, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(1184, __c37, 0) as any as S.Schema<TagResourceResponse>,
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
 * Removes tags from a resource.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3137, __c98, 1) as any as S.Schema<UntagResourceRequest>,
  output: __S(1184, __c37, 0) as any as S.Schema<UntagResourceResponse>,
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

export type UpdateAssertionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates a resilience assertion.
 */
export const updateAssertion: API.OperationMethod<
  UpdateAssertionRequest & RegionInput,
  UpdateAssertionResponse,
  UpdateAssertionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3168, __c99, 0) as any as S.Schema<UpdateAssertionRequest>,
  output: __S(2848, __c89, 0) as any as S.Schema<UpdateAssertionResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAssertion",
  telemetry: TELEMETRY,
  span: "UpdateAssertion",
}));

export type UpdateDependencyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates a dependency classification.
 */
export const updateDependency: API.OperationMethod<
  UpdateDependencyRequest & RegionInput,
  UpdateDependencyResponse,
  UpdateDependencyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3360, __c105, 0) as any as S.Schema<UpdateDependencyRequest>,
  output: __S(3361, __c105, 1) as any as S.Schema<UpdateDependencyResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDependency",
  telemetry: TELEMETRY,
  span: "UpdateDependency",
}));

export type UpdateFailureModeFindingError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing finding.
 */
export const updateFailureModeFinding: API.OperationMethod<
  UpdateFailureModeFindingRequest & RegionInput,
  UpdateFailureModeFindingResponse,
  UpdateFailureModeFindingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3392, __c106, 0) as any as S.Schema<UpdateFailureModeFindingRequest>,
  output: __S(1379, __c43, 3) as any as S.Schema<UpdateFailureModeFindingResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateFailureModeFinding",
  telemetry: TELEMETRY,
  span: "UpdateFailureModeFinding",
}));

export type UpdatePolicyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing resilience policy.
 */
export const updatePolicy: API.OperationMethod<
  UpdatePolicyRequest & RegionInput,
  UpdatePolicyResponse,
  UpdatePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3424, __c107, 0) as any as S.Schema<UpdatePolicyRequest>,
  output: __S(3713, __c116, 1) as any as S.Schema<UpdatePolicyResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdatePolicy",
  telemetry: TELEMETRY,
  span: "UpdatePolicy",
}));

export type UpdateServiceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing service.
 */
export const updateService: API.OperationMethod<
  UpdateServiceRequest & RegionInput,
  UpdateServiceResponse,
  UpdateServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3456, __c108, 0) as any as S.Schema<UpdateServiceRequest>,
  output: __S(260, __c8, 4) as any as S.Schema<UpdateServiceResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateService",
  telemetry: TELEMETRY,
  span: "UpdateService",
}));

export type UpdateServiceFunctionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates a service function.
 */
export const updateServiceFunction: API.OperationMethod<
  UpdateServiceFunctionRequest & RegionInput,
  UpdateServiceFunctionResponse,
  UpdateServiceFunctionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3488, __c109, 0) as any as S.Schema<UpdateServiceFunctionRequest>,
  output: __S(384, __c12, 0) as any as S.Schema<UpdateServiceFunctionResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateServiceFunction",
  telemetry: TELEMETRY,
  span: "UpdateServiceFunction",
}));

export type UpdateSystemError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing system.
 */
export const updateSystem: API.OperationMethod<
  UpdateSystemRequest & RegionInput,
  UpdateSystemResponse,
  UpdateSystemError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3520, __c110, 0) as any as S.Schema<UpdateSystemRequest>,
  output: __S(513, __c16, 1) as any as S.Schema<UpdateSystemResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSystem",
  telemetry: TELEMETRY,
  span: "UpdateSystem",
}));

export type UpdateTestError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates the configuration of an existing test.
 */
export const updateTest: API.OperationMethod<
  UpdateTestRequest & RegionInput,
  UpdateTestResponse,
  UpdateTestError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3552, __c111, 0) as any as S.Schema<UpdateTestRequest>,
  output: __S(673, __c21, 1) as any as S.Schema<UpdateTestResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateTest",
  telemetry: TELEMETRY,
  span: "UpdateTest",
}));

export type UpdateTestTemplateError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the description and organization sharing of a custom test template. These settings apply to the template as a whole and don't create a new version. To change the actions or evaluation criteria, use `CreateTestTemplateVersion`.
 */
export const updateTestTemplate: API.OperationMethod<
  UpdateTestTemplateRequest & RegionInput,
  UpdateTestTemplateResponse,
  UpdateTestTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3584, __c112, 0) as any as S.Schema<UpdateTestTemplateRequest>,
  output: __S(771, __c24, 3) as any as S.Schema<UpdateTestTemplateResponse>,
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
  operationName: "UpdateTestTemplate",
  telemetry: TELEMETRY,
  span: "UpdateTestTemplate",
}));

export type UpdateUserJourneyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing user journey.
 */
export const updateUserJourney: API.OperationMethod<
  UpdateUserJourneyRequest & RegionInput,
  UpdateUserJourneyResponse,
  UpdateUserJourneyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3616, __c113, 0) as any as S.Schema<UpdateUserJourneyRequest>,
  output: __S(865, __c27, 1) as any as S.Schema<UpdateUserJourneyResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateUserJourney",
  telemetry: TELEMETRY,
  span: "UpdateUserJourney",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          reportType: S.String,
          testRunId: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/v2/create-report" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateReportRequest" });
    case 1:
      return S.suspend(() => S.Struct({ reportGenerationResult: __S(35, __c1, 3) })).annotate({
        identifier: "CreateReportResponse",
      });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ s3ObjectKey: S.String })).annotate({
        identifier: "S3ReportOutput",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ errorCode: S.String, errorMessage: S.optional(S.String) }),
      ).annotate({ identifier: "FailedReportOutput" });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ s3ReportOutput: __S(32, __c1, 0) }),
        /*@__PURE__*/ S.Struct({ failedReportOutput: __S(33, __c1, 1) }),
      ]);
    case 3:
      return S.suspend(() =>
        S.Struct({
          reportType: S.String,
          status: S.String,
          serviceArn: S.optional(S.String),
          assessmentId: S.optional(S.String),
          testRunId: S.optional(S.String),
          testTemplateArn: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          reportOutput: S.optional(__S(34, __c1, 2)),
        }),
      ).annotate({ identifier: "ReportGenerationResult" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          associatedSystems: S.optional(__S(225, __c7, 1)),
          policyArn: S.optional(S.String),
          regions: __S(3232, __c101, 0),
          permissionModel: __S(130, __c4, 2),
          dependencyDiscovery: S.optional(S.String),
          reportConfiguration: S.optional(__S(256, __c8, 0)),
          kmsKeyId: S.optional(S.String),
          devOpsAgentConfiguration: S.optional(__S(288, __c9, 0)),
          tags: S.optional(__S(3328, __c104, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/create-service" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateServiceRequest" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          openHighFindingCount: S.optional(S.Number),
          openMediumFindingCount: S.optional(S.Number),
          openLowFindingCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "FailureModeFindingSeverityDetails" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          resolvedFindingCount: S.optional(S.Number),
          totalResolutionDays: S.optional(S.Number),
          openFindingCount: S.optional(S.Number),
          totalOpenDays: S.optional(S.Number),
        }),
      ).annotate({ identifier: "FailureModeFindingResolutionRateDetails" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          totalTestRunCount: S.optional(S.Number),
          passedTestRunCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "TestRunSuccessRateDetails" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ failureModeFindingSeverity: __S(96, __c3, 0) }),
        /*@__PURE__*/ S.Struct({ failureModeFindingResolutionRate: __S(97, __c3, 1) }),
        /*@__PURE__*/ S.Struct({ testRunSuccessRate: __S(98, __c3, 2) }),
      ]);
    case 4:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          weight: S.Number,
          status: S.String,
          subScore: S.optional(S.Number),
          details: S.optional(__S(99, __c3, 3)),
        }),
      ).annotate({ identifier: "ScoreSignal" });
    case 5:
      return S.Array(__S(100, __c3, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          score: S.optional(S.Number),
          band: S.optional(S.String),
          signals: S.optional(__S(101, __c3, 5)),
        }),
      ).annotate({ identifier: "ResilienceScore" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ crossAccountRoleArn: S.String, externalId: S.optional(S.String) }),
      ).annotate({ identifier: "CrossAccountRole" });
    case 1:
      return S.Array(__S(128, __c4, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ invokerRoleName: S.String, crossAccountRoles: S.optional(__S(129, __c4, 1)) }),
      ).annotate({ identifier: "PermissionModel" });
    case 3:
      return S.suspend(() => S.Struct({ bucketPath: S.String, bucketOwner: S.String })).annotate({
        identifier: "S3ReportOutputConfiguration",
      });
    case 4:
      return S.Union([/*@__PURE__*/ S.Struct({ s3: __S(131, __c4, 3) })]);
    case 5:
      return S.Array(__S(132, __c4, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          value: S.optional(S.Number),
          policyName: S.optional(S.String),
          source: S.optional(S.String),
        }),
      ).annotate({ identifier: "SloSource" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          value: S.optional(S.String),
          policyName: S.optional(S.String),
          source: S.optional(S.String),
        }),
      ).annotate({ identifier: "DisasterRecoverySource" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          availabilitySlo: S.optional(__S(134, __c4, 6)),
          multiAzRto: S.optional(__S(134, __c4, 6)),
          multiAzRpo: S.optional(__S(134, __c4, 6)),
          multiAzDrApproach: S.optional(__S(135, __c4, 7)),
          multiRegionRto: S.optional(__S(134, __c4, 6)),
          multiRegionRpo: S.optional(__S(134, __c4, 6)),
          multiRegionDrApproach: S.optional(__S(135, __c4, 7)),
          dataRecoveryTimeBetweenBackups: S.optional(__S(134, __c4, 6)),
        }),
      ).annotate({ identifier: "EffectivePolicyValues" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          availabilitySlo: S.optional(S.String),
          multiAzRtoRpo: S.optional(S.String),
          multiRegionRtoRpo: S.optional(S.String),
          dataRecoveryTimeBetweenBackups: S.optional(S.String),
        }),
      ).annotate({ identifier: "Achievability" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ amount: S.optional(S.Number), currency: S.optional(S.String) }),
      ).annotate({ identifier: "AssessmentCost" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          systemArn: S.String,
          systemName: S.optional(S.String),
          userJourneyIds: S.optional(__S(3232, __c101, 0)),
        }),
      ).annotate({ identifier: "AssociatedSystem" });
    case 1:
      return S.Array(__S(224, __c7, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          status: S.String,
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          eligibleResourceCount: S.optional(S.Number),
          message: S.optional(S.String),
        }),
      ).annotate({ identifier: "DependencyDiscoveryConfig" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ reportOutputs: __S(133, __c4, 5) })).annotate({
        identifier: "ServiceReportConfiguration",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          status: S.optional(S.String),
          lastRunAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          errorCode: S.optional(S.String),
          errorMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResourceDiscoveryStatus" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          agentSpaceArn: S.optional(S.String),
          agentSpaceId: S.optional(S.String),
          region: S.optional(S.String),
          status: S.optional(S.String),
          operatorAppUrl: S.optional(S.String),
          connectedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          statusReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "DevOpsAgentConfigurationView" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          name: S.String,
          description: S.optional(S.String),
          associatedSystems: S.optional(__S(225, __c7, 1)),
          policyArn: S.optional(S.String),
          regions: S.optional(__S(3232, __c101, 0)),
          permissionModel: S.optional(__S(130, __c4, 2)),
          dependencyDiscovery: S.optional(__S(226, __c7, 2)),
          effectivePolicyValues: S.optional(__S(136, __c4, 8)),
          achievability: S.optional(__S(160, __c5, 0)),
          reportConfiguration: S.optional(__S(256, __c8, 0)),
          kmsKeyId: S.optional(S.String),
          tags: S.optional(__S(3328, __c104, 0)),
          estimatedAssessmentCost: S.optional(__S(192, __c6, 0)),
          resourceDiscovery: S.optional(__S(257, __c8, 1)),
          assessmentStatus: S.optional(S.String),
          rerunAssessment: S.optional(S.Boolean),
          openFindingsCount: S.optional(S.Number),
          resolvedFindingsCount: S.optional(S.Number),
          organizationId: S.optional(S.String),
          ouId: S.optional(S.String),
          accountId: S.optional(S.String),
          devOpsAgentConfiguration: S.optional(__S(258, __c8, 2)),
          resilienceScore: S.optional(__S(102, __c3, 6)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "Service" });
    case 4:
      return S.suspend(() => S.Struct({ service: __S(259, __c8, 3) })).annotate({
        identifier: "CreateServiceResponse",
      });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ agentSpaceArn: S.optional(S.String) })).annotate({
        identifier: "DevOpsAgentConfiguration",
      });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          serviceArn: S.String,
          description: S.optional(S.String),
          criticality: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/create-service-function" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateServiceFunctionRequest" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          serviceFunctionId: S.String,
          name: S.String,
          description: S.optional(S.String),
          criticality: S.String,
          resourceCount: S.optional(S.Number),
          source: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ServiceFunction" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ serviceFunction: __S(352, __c11, 0) })).annotate({
        identifier: "CreateServiceFunctionResponse",
      });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          serviceFunctionId: S.String,
          resources: __S(3232, __c101, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/create-service-function-resources" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateServiceFunctionResourcesRequest" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.optional(S.String),
          serviceFunctionId: S.optional(S.String),
          resources: S.optional(__S(3232, __c101, 0)),
        }),
      ).annotate({ identifier: "CreateServiceFunctionResourcesResponse" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          sharingEnabled: S.optional(S.Boolean),
          kmsKeyId: S.optional(S.String),
          tags: S.optional(__S(3328, __c104, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/v2/create-system" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateSystemRequest" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          systemArn: S.String,
          systemId: S.String,
          name: S.String,
          description: S.optional(S.String),
          sharingEnabled: S.optional(S.Boolean),
          tags: S.optional(__S(3328, __c104, 0)),
          kmsKeyId: S.optional(S.String),
          organizationId: S.optional(S.String),
          ouId: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "System" });
    case 1:
      return S.suspend(() => S.Struct({ system: __S(512, __c16, 0) })).annotate({
        identifier: "CreateSystemResponse",
      });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          testTemplateArn: S.String,
          loggingConfiguration: S.optional(__S(640, __c20, 0)),
          stopConditions: S.optional(__S(642, __c20, 2)),
          roleName: S.optional(S.String),
          parameters: S.optional(__S(643, __c20, 3)),
          testTemplateVersion: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/v2/create-test" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateTestRequest" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          actionId: S.String,
          description: S.optional(S.String),
          resourceType: S.String,
          actionName: S.optional(S.String),
          parameters: S.optional(__S(576, __c18, 0)),
          startAfter: S.optional(__S(3232, __c101, 0)),
        }),
      ).annotate({ identifier: "TestAction" });
    case 1:
      return S.Array(__S(608, __c19, 0));
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          s3BucketName: S.optional(S.String),
          cloudWatchLogGroupArn: S.optional(S.String),
          logSchemaVersion: S.optional(S.String),
        }),
      ).annotate({ identifier: "LoggingConfiguration" });
    case 1:
      return S.suspend(() => S.Struct({ source: S.String, value: S.String })).annotate({
        identifier: "StopCondition",
      });
    case 2:
      return S.Array(__S(641, __c20, 1));
    case 3:
      return S.Record(S.String, /*@__PURE__*/ __S(3232, __c101, 0).pipe(S.optional));
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          testId: S.String,
          testTemplateArn: S.String,
          testTemplateVersion: S.optional(S.String),
          serviceArn: S.String,
          name: S.String,
          actions: S.optional(__S(609, __c19, 1)),
          loggingConfiguration: S.optional(__S(640, __c20, 0)),
          stopConditions: S.optional(__S(642, __c20, 2)),
          roleName: S.optional(S.String),
          parameters: S.optional(__S(643, __c20, 3)),
          evaluationCriteria: S.optional(S.String),
          testBoundary: S.optional(S.String),
          maxDurationInMinutes: S.optional(S.Number),
          totalTestRuns: S.Number,
          successfulTestRuns: S.Number,
          creationTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "Test" });
    case 1:
      return S.suspend(() => S.Struct({ test: __S(672, __c21, 0) })).annotate({
        identifier: "CreateTestResponse",
      });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.String,
          testBoundary: S.String,
          evaluationCriteria: S.String,
          actions: __S(737, __c23, 1),
          tags: S.optional(__S(3328, __c104, 0)),
          sharingEnabled: S.optional(S.Boolean),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/create-test-template" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateTestTemplateRequest" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          actionName: S.String,
          actionId: S.String,
          parameters: S.optional(__S(576, __c18, 0)),
          startAfter: S.optional(__S(3232, __c101, 0)),
        }),
      ).annotate({ identifier: "TestTemplateActionInput" });
    case 1:
      return S.Array(__S(736, __c23, 0));
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          type: S.String,
          required: S.Boolean,
          defaultValue: S.optional(S.String),
          maxValues: S.optional(S.Number),
        }),
      ).annotate({ identifier: "TestTemplateParameter" });
    case 1:
      return S.Array(__S(768, __c24, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          testTemplateArn: S.String,
          name: S.String,
          testBoundary: S.optional(S.String),
          evaluationCriteria: S.optional(S.String),
          description: S.optional(S.String),
          versionDescription: S.optional(S.String),
          parameters: S.optional(__S(769, __c24, 1)),
          actions: S.optional(__S(609, __c19, 1)),
          maxDurationInMinutes: S.optional(S.Number),
          version: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          versionCreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          tags: S.optional(__S(3328, __c104, 0)),
          sharingEnabled: S.optional(S.Boolean),
          organizationId: S.optional(S.String),
        }),
      ).annotate({ identifier: "TestTemplate" });
    case 3:
      return S.suspend(() => S.Struct({ testTemplate: __S(770, __c24, 2) })).annotate({
        identifier: "CreateTestTemplateResponse",
      });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          testTemplateArn: S.String,
          evaluationCriteria: S.optional(S.String),
          actions: S.optional(__S(737, __c23, 1)),
          versionDescription: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/create-test-template-version" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateTestTemplateVersionRequest" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          systemArn: S.String,
          name: S.String,
          description: S.optional(S.String),
          policyArn: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/create-user-journey" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateUserJourneyRequest" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          userJourneyId: S.String,
          name: S.String,
          description: S.optional(S.String),
          policyArn: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "UserJourney" });
    case 1:
      return S.suspend(() => S.Struct({ userJourney: __S(864, __c27, 0) })).annotate({
        identifier: "CreateUserJourneyResponse",
      });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceArn: S.String, assertionId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/delete-assertion" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAssertionRequest" });
    case 1:
      return S.suspend(() => S.Struct({ assertionId: S.optional(S.String) })).annotate({
        identifier: "DeleteAssertionResponse",
      });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceArn: S.String, inputSourceId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/delete-input-source" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteInputSourceRequest" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ policyArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/v2/delete-policy" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeletePolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({ policyArn: S.String })).annotate({
        identifier: "DeletePolicyResponse",
      });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/delete-service" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteServiceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ serviceArn: S.String })).annotate({
        identifier: "DeleteServiceResponse",
      });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceArn: S.String, serviceFunctionId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/delete-function" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteServiceFunctionRequest" });
    case 1:
      return S.suspend(() => S.Struct({ serviceFunctionId: S.optional(S.String) })).annotate({
        identifier: "DeleteServiceFunctionResponse",
      });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          serviceFunctionId: S.String,
          resources: __S(3232, __c101, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/delete-service-function-resources" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteServiceFunctionResourcesRequest" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ systemArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/v2/delete-system" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteSystemRequest" });
    case 1:
      return S.suspend(() => S.Struct({ systemArn: S.String })).annotate({
        identifier: "DeleteSystemResponse",
      });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ testId: S.String, serviceArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/v2/delete-test" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteTestRequest" });
    case 1:
      return S.suspend(() => S.Struct({ testId: S.String })).annotate({
        identifier: "DeleteTestResponse",
      });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ testId: S.String, serviceArn: S.String, testSources: __S(1218, __c38, 2) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/delete-test-sources" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteTestSourcesRequest" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "DeleteTestSourcesResponse" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ alarmArn: S.String })).annotate({
        identifier: "SuccessCriteriaAlarmInput",
      });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ successCriteriaAlarm: __S(1216, __c38, 0) }),
        /*@__PURE__*/ S.Struct({ observabilityAlarm: __S(1216, __c38, 0) }),
      ]);
    case 2:
      return S.Array(__S(1217, __c38, 1));
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ testTemplateArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/delete-test-template" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteTestTemplateRequest" });
    case 1:
      return S.suspend(() => S.Struct({ testTemplateArn: S.String })).annotate({
        identifier: "DeleteTestTemplateResponse",
      });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ systemArn: S.String, userJourneyId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/delete-user-journey" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteUserJourneyRequest" });
    case 1:
      return S.suspend(() => S.Struct({ userJourneyId: S.String })).annotate({
        identifier: "DeleteUserJourneyResponse",
      });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceArn: S.String.pipe(T.HttpQuery("serviceArn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/get-dependency-insights" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDependencyInsightsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ category: S.String, description: S.String })).annotate({
        identifier: "DependencyInsight",
      });
    case 2:
      return S.Array(__S(1313, __c41, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          overview: S.optional(S.String),
          insights: S.optional(__S(1314, __c41, 2)),
          status: S.String,
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          errorCode: S.optional(S.String),
          errorMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetDependencyInsightsResponse" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          findingId: S.String.pipe(T.HttpQuery("findingId")),
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/get-failure-mode-finding" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetFailureModeFindingRequest" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ suggestedChanges: S.optional(__S(3232, __c101, 0)) }),
      ).annotate({ identifier: "InfrastructureAndCodeRecommendation" });
    case 1:
      return S.Array(__S(1376, __c43, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          findingId: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          failureCategory: S.optional(S.String),
          status: S.optional(S.String),
          reasoning: S.optional(S.String),
          comment: S.optional(S.String),
          severity: S.optional(S.String),
          serviceFunctions: S.optional(__S(3232, __c101, 0)),
          policyComponent: S.optional(S.String),
          infrastructureAndCodeRecommendations: S.optional(__S(1377, __c43, 1)),
          observabilityRecommendations: S.optional(__S(1377, __c43, 1)),
          testingRecommendations: S.optional(__S(1377, __c43, 1)),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          investigationDeepLink: S.optional(S.String),
        }),
      ).annotate({ identifier: "Finding" });
    case 3:
      return S.suspend(() => S.Struct({ finding: S.optional(__S(1378, __c43, 2)) })).annotate({
        identifier: "GetFailureModeFindingResponse",
      });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ policyArn: S.String.pipe(T.HttpQuery("policyArn")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/v2/get-policy" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetPolicyRequest" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          signals: S.optional(__S(1477, __c46, 5)),
          scoreThresholds: S.optional(__S(1478, __c46, 6)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/get-resilience-score" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetResilienceScoreRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ serviceArn: S.String, resilienceScore: S.optional(__S(102, __c3, 6)) }),
      ).annotate({ identifier: "GetResilienceScoreResponse" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ status: S.optional(S.String), weight: S.optional(S.Number) }),
      ).annotate({ identifier: "FailureModeFindingSeveritySignal" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          status: S.optional(S.String),
          weight: S.optional(S.Number),
          resolutionTargetDays: S.optional(S.Number),
        }),
      ).annotate({ identifier: "FailureModeFindingResolutionRateSignal" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          status: S.optional(S.String),
          weight: S.optional(S.Number),
          stalenessThresholdDays: S.optional(S.Number),
        }),
      ).annotate({ identifier: "FailureModeAssessmentRecencySignal" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          failureModeFindingSeverity: S.optional(__S(1472, __c46, 0)),
          failureModeFindingResolutionRate: S.optional(__S(1473, __c46, 1)),
          policyAchievability: S.optional(__S(1472, __c46, 0)),
          failureModeAssessmentRecency: S.optional(__S(1474, __c46, 2)),
        }),
      ).annotate({ identifier: "FailureModeAssessmentSignals" });
    case 4:
      return S.suspend(() =>
        S.Struct({ testRunSuccessRate: S.optional(__S(1472, __c46, 0)) }),
      ).annotate({ identifier: "ResilienceTestingSignals" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          failureModeAssessment: S.optional(__S(1475, __c46, 3)),
          resilienceTesting: S.optional(__S(1476, __c46, 4)),
        }),
      ).annotate({ identifier: "ScoringSignals" });
    case 6:
      return S.suspend(() =>
        S.Struct({ good: S.optional(S.Number), fair: S.optional(S.Number) }),
      ).annotate({ identifier: "ScoreThresholds" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/get-scoring-configuration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetScoringConfigurationRequest" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          status: S.String,
          scope: S.optional(S.String),
          source: S.optional(S.String),
          signals: S.optional(__S(1477, __c46, 5)),
          scoreThresholds: S.optional(__S(1478, __c46, 6)),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ScoringConfiguration" });
    case 1:
      return S.suspend(() => S.Struct({ scoringConfiguration: __S(1536, __c48, 0) })).annotate({
        identifier: "GetScoringConfigurationResponse",
      });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceArn: S.String.pipe(T.HttpQuery("serviceArn")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/v2/get-service" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetServiceRequest" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ systemArn: S.String.pipe(T.HttpQuery("systemArn")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/v2/get-system" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetSystemRequest" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          testId: S.String.pipe(T.HttpQuery("testId")),
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/v2/get-test" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetTestRequest" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          testRunId: S.String.pipe(T.HttpQuery("testRunId")),
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/v2/get-test-run" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetTestRunRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ experimentArn: S.String, details: S.optional(S.String) }),
      ).annotate({ identifier: "ExperimentDetails" });
    case 2:
      return S.Array(__S(1665, __c52, 1));
    case 3:
      return S.suspend(() => S.Struct({ reportOutput: __S(133, __c4, 5) })).annotate({
        identifier: "TestRunReportConfiguration",
      });
    case 4:
      return S.suspend(() =>
        S.Struct({
          policyArn: S.optional(S.String),
          name: S.optional(S.String),
          availabilitySlo: S.optional(__S(3680, __c115, 0)),
          multiAz: S.optional(__S(3681, __c115, 1)),
          multiRegion: S.optional(__S(3681, __c115, 1)),
          dataRecovery: S.optional(__S(3682, __c115, 2)),
        }),
      ).annotate({ identifier: "TestRunPolicySnapshot" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          verdict: S.optional(S.String),
          confidence: S.optional(S.String),
          deepLink: S.optional(S.String),
          status: S.optional(S.String),
          summary: S.optional(S.String),
        }),
      ).annotate({ identifier: "DevOpsAgentInvestigation" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          testRunId: S.String,
          testId: S.String,
          status: S.String,
          serviceArn: S.optional(S.String),
          startedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          endedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          experiments: S.optional(__S(1666, __c52, 2)),
          eventCount: S.optional(S.Number),
          parameters: S.optional(__S(643, __c20, 3)),
          maxDurationInMinutes: S.optional(S.Number),
          errorMessage: S.optional(S.String),
          reasonCode: S.optional(S.String),
          stopConditions: S.optional(__S(642, __c20, 2)),
          loggingConfiguration: S.optional(__S(640, __c20, 0)),
          roleName: S.optional(S.String),
          testTemplateArn: S.String,
          testTemplateVersion: S.optional(S.String),
          reportConfiguration: S.optional(__S(1667, __c52, 3)),
          policy: S.optional(__S(1668, __c52, 4)),
          effectivePolicyValues: S.optional(__S(136, __c4, 8)),
          reportOutput: S.optional(__S(35, __c1, 3)),
          regionSwitchPlanArn: S.optional(S.String),
          regionSwitchExecutionId: S.optional(S.String),
          permissionModel: S.optional(__S(130, __c4, 2)),
          regions: S.optional(__S(3232, __c101, 0)),
          accountTargeting: S.optional(S.String),
          devOpsAgentInvestigation: S.optional(__S(1669, __c52, 5)),
        }),
      ).annotate({ identifier: "TestRun" });
    case 7:
      return S.suspend(() => S.Struct({ testRun: __S(1670, __c52, 6) })).annotate({
        identifier: "GetTestRunResponse",
      });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          testTemplateArn: S.String.pipe(T.HttpQuery("testTemplateArn")),
          testTemplateVersion: S.optional(S.String).pipe(T.HttpQuery("testTemplateVersion")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/get-test-template" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetTestTemplateRequest" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          systemArn: S.String.pipe(T.HttpQuery("systemArn")),
          userJourneyId: S.String.pipe(T.HttpQuery("userJourneyId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/get-user-journey" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetUserJourneyRequest" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          v1AppArn: S.String,
          policyArn: S.optional(S.String),
          kmsKeyId: S.optional(S.String),
          skipManuallyAddedResources: S.optional(S.Boolean),
          associatedSystems: S.optional(__S(225, __c7, 1)),
          tags: S.optional(__S(3328, __c104, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/v2/import-app" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ImportAppRequest" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          v1PolicyArn: S.String,
          kmsKeyId: S.optional(S.String),
          availabilitySlo: S.optional(__S(3680, __c115, 0)),
          multiAzDisasterRecoveryApproach: S.optional(S.String),
          multiRegionDisasterRecoveryApproach: S.optional(S.String),
          tags: S.optional(__S(3328, __c104, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/v2/import-policy" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ImportPolicyRequest" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          source: S.optional(S.String).pipe(T.HttpQuery("source")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/list-assertions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAssertionsRequest" });
    case 1:
      return S.Array(__S(2816, __c88, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ assertions: __S(1825, __c57, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAssertionsResponse" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.optional(S.String).pipe(T.HttpQuery("serviceArn")),
          queryRangeStartTime: S.optional(
            T.DateFromString.pipe(T.TimestampFormat("date-time")),
          ).pipe(T.HttpQuery("queryRangeStartTime")),
          queryRangeEndTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("queryRangeEndTime"),
          ),
          queryRangeGranularity: S.optional(S.String).pipe(T.HttpQuery("queryRangeGranularity")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/list-dependencies" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDependenciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          timestamp: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          queryCount: S.Number,
          attributedResourceCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "QueryDataPoint" });
    case 2:
      return S.Array(__S(1857, __c58, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          startTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          endTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          granularity: S.String,
          dataPoints: __S(1858, __c58, 2),
        }),
      ).annotate({ identifier: "QueryRange" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          identifier: S.String,
          resourceType: S.String,
          awsRegion: S.String,
          name: S.optional(S.String),
          queryCount: S.Number,
        }),
      ).annotate({ identifier: "AttributedResource" });
    case 5:
      return S.Array(__S(1860, __c58, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          dependencyId: S.String,
          serviceArn: S.String,
          dependencyName: S.String,
          dnsName: S.String,
          location: S.String,
          lastDetectedTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          sourceRegions: __S(3232, __c101, 0),
          provider: S.optional(S.String),
          queryRange: __S(1859, __c58, 3),
          criticality: S.String,
          comment: S.optional(S.String),
          topAttributedResources: S.optional(__S(1861, __c58, 5)),
          attributedResourceCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "DependencySummary" });
    case 7:
      return S.Array(__S(1862, __c58, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ dependencySummaries: __S(1863, __c58, 7), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDependenciesResponse" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          assessmentStatuses: S.optional(__S(1920, __c60, 0)).pipe(
            T.HttpQuery("assessmentStatuses"),
          ),
          startedAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("startedAfter"),
          ),
          endedBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("endedBefore"),
          ),
          sortBy: S.optional(S.String).pipe(T.HttpQuery("sortBy")),
          sortOrder: S.optional(S.String).pipe(T.HttpQuery("sortOrder")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/list-failure-mode-assessments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListFailureModeAssessmentsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          assessmentId: S.String,
          serviceArn: S.String,
          assessmentStatus: S.optional(S.String),
          assessmentStep: S.optional(S.String),
          totalFindings: S.optional(S.Number),
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          endedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          errorMessage: S.optional(S.String),
          errorCode: S.optional(S.String),
          assessmentCost: S.optional(__S(192, __c6, 0)),
          billableAssessmentUnitCount: S.optional(S.Number),
          achievability: S.optional(__S(160, __c5, 0)),
        }),
      ).annotate({ identifier: "AssessmentSummary" });
    case 2:
      return S.Array(__S(1889, __c59, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ assessmentSummaries: __S(1890, __c59, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListFailureModeAssessmentsResponse" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          severity: S.optional(S.String).pipe(T.HttpQuery("severity")),
          failureCategory: S.optional(S.String).pipe(T.HttpQuery("failureCategory")),
          status: S.optional(S.String).pipe(T.HttpQuery("status")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/list-failure-mode-findings" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListFailureModeFindingsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.optional(S.String),
          findingId: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          failureCategory: S.optional(S.String),
          severity: S.optional(S.String),
          status: S.optional(S.String),
          policyComponent: S.optional(S.String),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          investigationDeepLink: S.optional(S.String),
        }),
      ).annotate({ identifier: "FindingSummary" });
    case 2:
      return S.Array(__S(1953, __c61, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ findingsSummary: __S(1954, __c61, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListFailureModeFindingsResponse" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          type: S.optional(S.String).pipe(T.HttpQuery("type")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/list-input-sources" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListInputSourcesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          inputSourceId: S.String,
          type: S.optional(S.String),
          resourceTags: S.optional(__S(3297, __c103, 1)),
          cfnStackArn: S.optional(S.String),
          tfStateFileUrl: S.optional(S.String),
          eks: S.optional(__S(3301, __c103, 5)),
          designFileS3Url: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "InputSourceSummary" });
    case 2:
      return S.Array(__S(1985, __c62, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ inputSourceSummaries: __S(1986, __c62, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListInputSourcesResponse" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          accountId: S.optional(S.String).pipe(T.HttpQuery("accountId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/v2/list-policies" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListPoliciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          policyArn: S.String,
          name: S.String,
          availabilitySlo: S.optional(__S(3680, __c115, 0)),
          multiAz: S.optional(__S(3681, __c115, 1)),
          multiRegion: S.optional(__S(3681, __c115, 1)),
          dataRecovery: S.optional(__S(3682, __c115, 2)),
          sharingEnabled: S.optional(S.Boolean),
          organizationId: S.optional(S.String),
          associatedServiceCount: S.optional(S.Number),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "PolicySummary" });
    case 2:
      return S.Array(__S(2017, __c63, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ policySummaries: __S(2018, __c63, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPoliciesResponse" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyArn: S.String.pipe(T.HttpQuery("policyArn")),
          eventTypes: S.optional(__S(1920, __c60, 0)).pipe(T.HttpQuery("eventTypes")),
          startTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("startTime"),
          ),
          endTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("endTime"),
          ),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/list-policy-events" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPolicyEventsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ serviceArn: S.optional(S.String), accountId: S.optional(S.String) }),
      ).annotate({ identifier: "PolicyAttachedToServiceMetadata" });
    case 2:
      return S.suspend(() => S.Struct({ affectedServiceCount: S.optional(S.Number) })).annotate({
        identifier: "PolicySharingRevokedMetadata",
      });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ policyAttachedToService: __S(2049, __c64, 1) }),
        /*@__PURE__*/ S.Struct({ policyDetachedFromService: __S(2049, __c64, 1) }),
        /*@__PURE__*/ S.Struct({ policySharingRevoked: __S(2050, __c64, 2) }),
        /*@__PURE__*/ S.Struct({ policyDeleted: __S(2050, __c64, 2) }),
      ]);
    case 4:
      return S.suspend(() =>
        S.Struct({
          title: S.String,
          description: S.String,
          eventMetadata: S.optional(__S(2051, __c64, 3)),
        }),
      ).annotate({ identifier: "PolicyEventDetails" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          eventId: S.String,
          timestamp: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          eventType: S.String,
          policyArn: S.String,
          actor: __S(2080, __c65, 0),
          eventDetails: __S(2052, __c64, 4),
        }),
      ).annotate({ identifier: "PolicyEvent" });
    case 6:
      return S.Array(__S(2053, __c64, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({ events: __S(2054, __c64, 6), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPolicyEventsResponse" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          type: S.String,
          principalId: S.String,
          accountId: S.optional(S.String),
          userName: S.optional(S.String),
        }),
      ).annotate({ identifier: "EventActor" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.optional(S.String).pipe(T.HttpQuery("serviceArn")),
          reportType: S.optional(S.String).pipe(T.HttpQuery("reportType")),
          testRunId: S.optional(S.String).pipe(T.HttpQuery("testRunId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/v2/list-reports" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListReportsRequest" });
    case 1:
      return S.Array(__S(35, __c1, 3));
    case 2:
      return S.suspend(() =>
        S.Struct({ reportGenerationResults: __S(2113, __c66, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListReportsResponse" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          testRunId: S.String.pipe(T.HttpLabel("testRunId")),
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/test-runs/{testRunId}/resolved-target-resources" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListResolvedTestRunTargetResourcesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          resourceType: S.String,
          targetName: S.String,
          targetInformation: __S(576, __c18, 0),
        }),
      ).annotate({ identifier: "ResolvedTargetResource" });
    case 2:
      return S.Array(__S(2145, __c67, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ resolvedTargetResources: __S(2146, __c67, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListResolvedTestRunTargetResourcesResponse" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          serviceFunctionId: S.optional(S.String).pipe(T.HttpQuery("serviceFunctionId")),
          awsRegion: S.optional(S.String).pipe(T.HttpQuery("awsRegion")),
          resourceTypes: S.optional(__S(3232, __c101, 0)).pipe(T.HttpQuery("resourceTypes")),
          billable: S.optional(S.Boolean).pipe(T.HttpQuery("billable")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/v2/list-resources" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListResourcesRequest" });
    case 1:
      return S.suspend(() => S.Struct({ identifier: S.String, type: S.String })).annotate({
        identifier: "InputSource",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          identifier: S.String,
          awsRegion: S.optional(S.String),
          awsAccountId: S.optional(S.String),
          resourceType: S.optional(S.String),
          availabilityZoneId: S.optional(S.String),
          availabilityZoneName: S.optional(S.String),
          containmentParentId: S.optional(S.String),
          logicalResourceGroupId: S.optional(S.String),
        }),
      ).annotate({ identifier: "Resource" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          resourceIdentifier: S.String,
          inputSource: S.optional(__S(2177, __c68, 1)),
          resource: __S(2178, __c68, 2),
        }),
      ).annotate({ identifier: "ServiceResource" });
    case 4:
      return S.Array(__S(2179, __c68, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          serviceFunctionId: S.optional(S.String),
          serviceResources: S.optional(__S(2180, __c68, 4)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListResourcesResponse" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          eventTypes: S.optional(__S(1920, __c60, 0)).pipe(T.HttpQuery("eventTypes")),
          startTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("startTime"),
          ),
          endTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("endTime"),
          ),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/list-service-events" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListServiceEventsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ systemName: S.optional(S.String), systemArn: S.optional(S.String) }),
      ).annotate({ identifier: "ServiceSystemAssociatedMetadata" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          systemId: S.optional(S.String),
          systemName: S.optional(S.String),
          systemArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "ServiceSystemDisassociatedMetadata" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          resourceCount: S.optional(S.Number),
          resourceTypes: S.optional(__S(3232, __c101, 0)),
        }),
      ).annotate({ identifier: "ServiceResourcesAssociatedMetadata" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          serviceFunctionId: S.optional(S.String),
          serviceFunctionName: S.optional(S.String),
        }),
      ).annotate({ identifier: "ServiceWorkflowUpdatedMetadata" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          policyName: S.optional(S.String),
          policyArn: S.optional(S.String),
          policyOwnerAccountId: S.optional(S.String),
          policySource: S.optional(S.String),
        }),
      ).annotate({ identifier: "ServicePolicyAssociatedMetadata" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          policyName: S.optional(S.String),
          policyArn: S.optional(S.String),
          policyOwnerAccountId: S.optional(S.String),
          policySource: S.optional(S.String),
          reason: S.optional(S.String),
        }),
      ).annotate({ identifier: "ServicePolicyDisassociatedMetadata" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          serviceFunctionId: S.optional(S.String),
          serviceFunctionName: S.optional(S.String),
          resourcesAdded: S.optional(__S(3232, __c101, 0)),
          resourcesRemoved: S.optional(__S(3232, __c101, 0)),
        }),
      ).annotate({ identifier: "ServiceFunctionUpdatedMetadata" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          serviceFunctionId: S.optional(S.String),
          serviceFunctionName: S.optional(S.String),
          resourcesAdded: S.optional(__S(3232, __c101, 0)),
        }),
      ).annotate({ identifier: "ServiceFunctionResourcesAddedMetadata" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          serviceFunctionId: S.optional(S.String),
          serviceFunctionName: S.optional(S.String),
          resourcesRemoved: S.optional(__S(3232, __c101, 0)),
        }),
      ).annotate({ identifier: "ServiceFunctionResourcesRemovedMetadata" });
    case 10:
      return S.suspend(() =>
        S.Struct({
          assessmentId: S.optional(S.String),
          availabilitySlo: S.optional(S.String),
          multiAzRtoRpo: S.optional(S.String),
          multiRegionRtoRpo: S.optional(S.String),
          dataRecoveryTimeBetweenBackups: S.optional(S.String),
        }),
      ).annotate({ identifier: "ServiceAchievabilityUpdatedMetadata" });
    case 11:
      return S.suspend(() =>
        S.Struct({ assertionId: S.optional(S.String), assertionName: S.optional(S.String) }),
      ).annotate({ identifier: "AssertionCreatedMetadata" });
    case 12:
      return S.Union([
        /*@__PURE__*/ S.Struct({ serviceCreated: __S(1184, __c37, 0) }),
        /*@__PURE__*/ S.Struct({ serviceDeleted: __S(1184, __c37, 0) }),
        /*@__PURE__*/ S.Struct({ serviceSystemAssociated: __S(2209, __c69, 1) }),
        /*@__PURE__*/ S.Struct({ serviceSystemDisassociated: __S(2210, __c69, 2) }),
        /*@__PURE__*/ S.Struct({ serviceResourcesAssociated: __S(2211, __c69, 3) }),
        /*@__PURE__*/ S.Struct({ serviceResourcesDisassociated: __S(2211, __c69, 3) }),
        /*@__PURE__*/ S.Struct({ serviceWorkflowUpdated: __S(2212, __c69, 4) }),
        /*@__PURE__*/ S.Struct({ serviceInputSourcesUpdated: __S(1184, __c37, 0) }),
        /*@__PURE__*/ S.Struct({ servicePolicyAssociated: __S(2213, __c69, 5) }),
        /*@__PURE__*/ S.Struct({ servicePolicyDisassociated: __S(2214, __c69, 6) }),
        /*@__PURE__*/ S.Struct({ serviceFunctionCreated: __S(2212, __c69, 4) }),
        /*@__PURE__*/ S.Struct({ serviceFunctionUpdated: __S(2215, __c69, 7) }),
        /*@__PURE__*/ S.Struct({ serviceFunctionDeleted: __S(2212, __c69, 4) }),
        /*@__PURE__*/ S.Struct({ serviceFunctionResourcesAdded: __S(2216, __c69, 8) }),
        /*@__PURE__*/ S.Struct({ serviceFunctionResourcesRemoved: __S(2217, __c69, 9) }),
        /*@__PURE__*/ S.Struct({ serviceAchievabilityUpdated: __S(2218, __c69, 10) }),
        /*@__PURE__*/ S.Struct({ assertionCreated: __S(2219, __c69, 11) }),
        /*@__PURE__*/ S.Struct({ assertionUpdated: __S(2219, __c69, 11) }),
        /*@__PURE__*/ S.Struct({ assertionDeleted: __S(2219, __c69, 11) }),
      ]);
    case 13:
      return S.suspend(() =>
        S.Struct({
          title: S.String,
          description: S.String,
          eventMetadata: S.optional(__S(2220, __c69, 12)),
        }),
      ).annotate({ identifier: "ServiceEventDetails" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          eventId: S.String,
          timestamp: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          eventType: S.String,
          serviceArn: S.String,
          actor: __S(2080, __c65, 0),
          eventDetails: __S(2221, __c69, 13),
        }),
      ).annotate({ identifier: "ServiceEvent" });
    case 15:
      return S.Array(__S(2222, __c69, 14));
    case 16:
      return S.suspend(() =>
        S.Struct({ events: __S(2223, __c69, 15), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListServiceEventsResponse" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/v2/list-functions" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListServiceFunctionsRequest" });
    case 1:
      return S.Array(__S(352, __c11, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ serviceFunctions: __S(2241, __c70, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListServiceFunctionsResponse" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          systemArn: S.optional(S.String).pipe(T.HttpQuery("systemArn")),
          userJourneyId: S.optional(S.String).pipe(T.HttpQuery("userJourneyId")),
          ouId: S.optional(S.String).pipe(T.HttpQuery("ouId")),
          accountId: S.optional(S.String).pipe(T.HttpQuery("accountId")),
          assessmentStatus: S.optional(S.String).pipe(T.HttpQuery("assessmentStatus")),
          policyArn: S.optional(S.String).pipe(T.HttpQuery("policyArn")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/v2/list-services" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListServicesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ score: S.optional(S.Number), band: S.optional(S.String) }),
      ).annotate({ identifier: "ResilienceScoreSummary" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          name: S.String,
          associatedSystems: S.optional(__S(225, __c7, 1)),
          regions: S.optional(__S(3232, __c101, 0)),
          policyArn: S.optional(S.String),
          assessmentStatus: S.optional(S.String),
          devOpsAgentStatus: S.optional(S.String),
          devOpsAgentSpaceArn: S.optional(S.String),
          openFindingsCount: S.optional(S.Number),
          resolvedFindingsCount: S.optional(S.Number),
          dependencyDiscovery: S.optional(__S(226, __c7, 2)),
          achievability: S.optional(__S(160, __c5, 0)),
          organizationId: S.optional(S.String),
          ouId: S.optional(S.String),
          accountId: S.optional(S.String),
          resilienceScore: S.optional(__S(2273, __c71, 1)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ServiceSummary" });
    case 3:
      return S.Array(__S(2274, __c71, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ serviceSummaries: __S(2275, __c71, 3), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListServicesResponse" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          startTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("startTime"),
          ),
          endTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("endTime"),
          ),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/list-service-score-events" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListServiceScoreEventsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ title: S.String, description: S.optional(S.String) }),
      ).annotate({ identifier: "ServiceScoreEventDetails" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          eventId: S.String,
          timestamp: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          serviceArn: S.String,
          eventType: S.String,
          oldScore: S.optional(S.Number),
          newScore: S.optional(S.Number),
          band: S.optional(S.String),
          eventDetails: S.optional(__S(2305, __c72, 1)),
        }),
      ).annotate({ identifier: "ServiceScoreEvent" });
    case 3:
      return S.Array(__S(2306, __c72, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ events: __S(2307, __c72, 3), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListServiceScoreEventsResponse" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/list-service-topology-edges" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListServiceTopologyEdgesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ topologyType: S.optional(S.String), label: S.optional(S.String) }),
      ).annotate({ identifier: "EdgePropertySummary" });
    case 2:
      return S.Array(__S(2337, __c73, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          sourceResourceIdentifier: S.String,
          destinationResourceIdentifier: S.String,
          sourceRegion: S.optional(S.String),
          destinationRegion: S.optional(S.String),
          sourceAccount: S.optional(S.String),
          destinationAccount: S.optional(S.String),
          properties: S.optional(__S(2338, __c73, 2)),
        }),
      ).annotate({ identifier: "ServiceTopologyEdgeSummary" });
    case 4:
      return S.Array(__S(2339, __c73, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          serviceTopologyEdgeSummaries: S.optional(__S(2340, __c73, 4)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListServiceTopologyEdgesResponse" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          systemArn: S.String.pipe(T.HttpQuery("systemArn")),
          eventTypes: S.optional(__S(1920, __c60, 0)).pipe(T.HttpQuery("eventTypes")),
          startTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("startTime"),
          ),
          endTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("endTime"),
          ),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/list-system-events" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListSystemEventsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ serviceId: S.optional(S.String), serviceName: S.optional(S.String) }),
      ).annotate({ identifier: "ServiceReference" });
    case 2:
      return S.Array(__S(2369, __c74, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          userJourneyName: S.optional(S.String),
          associatedServices: S.optional(__S(2370, __c74, 2)),
        }),
      ).annotate({ identifier: "SystemUserJourneyCreatedMetadata" });
    case 4:
      return S.suspend(() =>
        S.Struct({ oldValue: S.optional(S.String), newValue: S.optional(S.String) }),
      ).annotate({ identifier: "StringChange" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          added: S.optional(__S(2370, __c74, 2)),
          removed: S.optional(__S(2370, __c74, 2)),
        }),
      ).annotate({ identifier: "ServiceReferenceChanges" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          journeyDescription: S.optional(__S(2372, __c74, 4)),
          associatedServices: S.optional(__S(2373, __c74, 5)),
        }),
      ).annotate({ identifier: "UserJourneyChanges" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          userJourneyName: S.optional(S.String),
          changes: S.optional(__S(2374, __c74, 6)),
        }),
      ).annotate({ identifier: "SystemUserJourneyUpdatedMetadata" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          userJourneyName: S.optional(S.String),
          associatedServicesAtDeletion: S.optional(__S(2370, __c74, 2)),
        }),
      ).annotate({ identifier: "SystemUserJourneyDeletedMetadata" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          serviceName: S.optional(S.String),
          serviceArn: S.optional(S.String),
          userJourneys: S.optional(__S(3232, __c101, 0)),
        }),
      ).annotate({ identifier: "SystemServiceAssociatedMetadata" });
    case 10:
      return S.suspend(() =>
        S.Struct({
          serviceName: S.optional(S.String),
          serviceArn: S.optional(S.String),
          userJourneysAffected: S.optional(__S(3232, __c101, 0)),
          comment: S.optional(S.String),
        }),
      ).annotate({ identifier: "SystemServiceDisassociatedMetadata" });
    case 11:
      return S.suspend(() =>
        S.Struct({ policyName: S.optional(S.String), policyArn: S.optional(S.String) }),
      ).annotate({ identifier: "SystemPolicyAssociatedMetadata" });
    case 12:
      return S.Union([
        /*@__PURE__*/ S.Struct({ systemCreated: __S(1184, __c37, 0) }),
        /*@__PURE__*/ S.Struct({ systemDeleted: __S(1184, __c37, 0) }),
        /*@__PURE__*/ S.Struct({ systemUserJourneyCreated: __S(2371, __c74, 3) }),
        /*@__PURE__*/ S.Struct({ systemUserJourneyUpdated: __S(2375, __c74, 7) }),
        /*@__PURE__*/ S.Struct({ systemUserJourneyDeleted: __S(2376, __c74, 8) }),
        /*@__PURE__*/ S.Struct({ systemServiceAssociated: __S(2377, __c74, 9) }),
        /*@__PURE__*/ S.Struct({ systemServiceDisassociated: __S(2378, __c74, 10) }),
        /*@__PURE__*/ S.Struct({ systemPolicyAssociated: __S(2379, __c74, 11) }),
        /*@__PURE__*/ S.Struct({ systemPolicyDisassociated: __S(2379, __c74, 11) }),
      ]);
    case 13:
      return S.suspend(() =>
        S.Struct({
          title: S.String,
          description: S.String,
          eventMetadata: S.optional(__S(2380, __c74, 12)),
        }),
      ).annotate({ identifier: "SystemEventDetails" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          eventId: S.String,
          timestamp: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          eventType: S.String,
          systemArn: S.String,
          actor: __S(2080, __c65, 0),
          eventDetails: __S(2381, __c74, 13),
        }),
      ).annotate({ identifier: "SystemEvent" });
    case 15:
      return S.Array(__S(2382, __c74, 14));
    case 16:
      return S.suspend(() =>
        S.Struct({ events: __S(2383, __c74, 15), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListSystemEventsResponse" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ouId: S.optional(S.String).pipe(T.HttpQuery("ouId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/v2/list-systems" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListSystemsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          systemId: S.String,
          name: S.String,
          systemArn: S.optional(S.String),
          userJourneysCount: S.optional(S.Number),
          servicesCount: S.optional(S.Number),
          organizationId: S.optional(S.String),
          ouId: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "SystemSummary" });
    case 2:
      return S.Array(__S(2401, __c75, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ systemSummaries: __S(2402, __c75, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListSystemsResponse" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ name: S.String, message: S.String })).annotate({
        identifier: "ValidationExceptionField",
      });
    case 1:
      return S.Array(__S(2432, __c76, 0));
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String.pipe(T.HttpLabel("resourceArn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/tags/{resourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ tags: S.optional(__S(3328, __c104, 0)) })).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          testRunId: S.String.pipe(T.HttpLabel("testRunId")),
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/test-runs/{testRunId}/dependencies" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTestRunDependenciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          dependencyId: S.optional(S.String),
          dependencyName: S.String,
          dnsName: S.String,
          criticality: S.String,
          source: S.String,
          location: S.optional(S.String),
          sourceRegions: S.optional(__S(3232, __c101, 0)),
          provider: S.optional(S.String),
        }),
      ).annotate({ identifier: "TestRunDependencySummary" });
    case 2:
      return S.Array(__S(2497, __c78, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ dependencies: __S(2498, __c78, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTestRunDependenciesResponse" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          testRunId: S.String.pipe(T.HttpLabel("testRunId")),
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          startedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("startedAt"),
          ),
          endedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("endedAt"),
          ),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/test-runs/{testRunId}/events" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTestRunEventsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          eventId: S.String,
          eventType: S.String,
          message: S.String,
          timestamp: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          attributes: S.optional(__S(576, __c18, 0)),
        }),
      ).annotate({ identifier: "TestRunEvent" });
    case 2:
      return S.Array(__S(2529, __c79, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ events: __S(2530, __c79, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTestRunEventsResponse" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          testId: S.optional(S.String).pipe(T.HttpQuery("testId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/v2/list-test-runs" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListTestRunsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          testRunId: S.String,
          status: S.String,
          startedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          endedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          testTemplateArn: S.String,
          testTemplateVersion: S.optional(S.String),
          serviceArn: S.optional(S.String),
          errorMessage: S.optional(S.String),
          reasonCode: S.optional(S.String),
          accountTargeting: S.optional(S.String),
        }),
      ).annotate({ identifier: "TestRunSummary" });
    case 2:
      return S.Array(__S(2561, __c80, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ testRuns: __S(2562, __c80, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTestRunsResponse" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          testRunId: S.String.pipe(T.HttpLabel("testRunId")),
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          sourceArn: S.String.pipe(T.HttpQuery("sourceArn")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/test-runs/{testRunId}/source-events" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTestRunSourceEventsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          state: S.String,
          previousState: S.optional(S.String),
          reason: S.optional(S.String),
        }),
      ).annotate({ identifier: "AlarmStateChangeDetail" });
    case 2:
      return S.suspend(() => S.Struct({ errorCode: S.String, errorMessage: S.String })).annotate({
        identifier: "TestRunSourceEventError",
      });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ alarmStateChange: __S(2593, __c81, 1) }),
        /*@__PURE__*/ S.Struct({ error: __S(2594, __c81, 2) }),
      ]);
    case 4:
      return S.suspend(() =>
        S.Struct({
          timestamp: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          sourceArn: S.String,
          eventType: S.String,
          detail: __S(2595, __c81, 3),
        }),
      ).annotate({ identifier: "TestRunSourceEvent" });
    case 5:
      return S.Array(__S(2596, __c81, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({ testRunSourceEvents: __S(2597, __c81, 5), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTestRunSourceEventsResponse" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          testRunId: S.String.pipe(T.HttpLabel("testRunId")),
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          type: S.optional(S.String).pipe(T.HttpQuery("type")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/test-runs/{testRunId}/sources" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTestRunSourcesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          alarmArn: S.String,
          alarmName: S.String,
          region: S.String,
          accountId: S.String,
          outcome: S.optional(S.String),
          outcomeReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "TestRunSuccessCriteriaAlarmSummary" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          alarmArn: S.String,
          alarmName: S.String,
          region: S.String,
          accountId: S.String,
        }),
      ).annotate({ identifier: "TestRunObservabilityAlarmSummary" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ successCriteriaAlarm: __S(2625, __c82, 1) }),
        /*@__PURE__*/ S.Struct({ observabilityAlarm: __S(2626, __c82, 2) }),
      ]);
    case 4:
      return S.Array(__S(2627, __c82, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ testRunSources: __S(2628, __c82, 4), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTestRunSourcesResponse" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/v2/list-tests" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListTestsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          testId: S.String,
          testTemplateArn: S.String,
          testTemplateVersion: S.optional(S.String),
          serviceArn: S.String,
          totalTestRuns: S.Number,
          successfulTestRuns: S.Number,
          creationTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "TestSummary" });
    case 2:
      return S.Array(__S(2657, __c83, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ tests: __S(2658, __c83, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTestsResponse" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          testId: S.String.pipe(T.HttpLabel("testId")),
          serviceArn: S.String.pipe(T.HttpQuery("serviceArn")),
          type: S.optional(S.String).pipe(T.HttpQuery("type")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/tests/{testId}/sources" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTestSourcesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          alarmArn: S.String,
          alarmName: S.String,
          region: S.String,
          accountId: S.String,
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "SuccessCriteriaAlarmSummary" });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ successCriteriaAlarm: __S(2689, __c84, 1) }),
        /*@__PURE__*/ S.Struct({ observabilityAlarm: __S(2689, __c84, 1) }),
      ]);
    case 3:
      return S.Array(__S(2690, __c84, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ testSources: __S(2691, __c84, 3), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTestSourcesResponse" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          source: S.optional(S.String).pipe(T.HttpQuery("source")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/list-test-templates" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTestTemplatesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          testTemplateArn: S.String,
          name: S.String,
          description: S.String,
          testBoundary: S.optional(S.String),
          latestVersion: S.optional(S.String),
          source: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          sharingEnabled: S.optional(S.Boolean),
          organizationId: S.optional(S.String),
        }),
      ).annotate({ identifier: "TestTemplateSummary" });
    case 2:
      return S.Array(__S(2721, __c85, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ testTemplates: __S(2722, __c85, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTestTemplatesResponse" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          testTemplateArn: S.String.pipe(T.HttpQuery("testTemplateArn")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/list-test-template-versions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTestTemplateVersionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          testTemplateArn: S.String,
          name: S.String,
          description: S.optional(S.String),
          versionDescription: S.optional(S.String),
          versionCreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          version: S.optional(S.String),
        }),
      ).annotate({ identifier: "TestTemplateVersionSummary" });
    case 2:
      return S.Array(__S(2753, __c86, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ testTemplateVersions: __S(2754, __c86, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTestTemplateVersionsResponse" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          text: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/create-assertion" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateAssertionRequest" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          assertionId: S.String,
          text: S.String,
          source: S.String,
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "Assertion" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ assertion: __S(2816, __c88, 0) })).annotate({
        identifier: "CreateAssertionResponse",
      });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          systemArn: S.String.pipe(T.HttpQuery("systemArn")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/v2/list-user-journeys" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListUserJourneysRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          userJourneyId: S.String,
          name: S.String,
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "UserJourneySummary" });
    case 2:
      return S.Array(__S(2881, __c90, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ userJourneySummaries: __S(2882, __c90, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListUserJourneysResponse" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          status: S.String,
          scope: S.String,
          signals: S.optional(__S(1477, __c46, 5)),
          scoreThresholds: S.optional(__S(1478, __c46, 6)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/put-scoring-configuration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutScoringConfigurationRequest" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ testId: S.String, serviceArn: S.String, testSources: __S(1218, __c38, 2) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/put-test-sources" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutTestSourcesRequest" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/start-dependency-insights" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartDependencyInsightsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ status: S.String })).annotate({
        identifier: "StartDependencyInsightsResponse",
      });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/start-failure-mode-assessment" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartFailureModeAssessmentRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          assessmentId: S.optional(S.String),
          serviceArn: S.optional(S.String),
          assessmentStatus: S.optional(S.String),
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "StartFailureModeAssessmentResponse" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ testId: S.String, serviceArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/start-test-run" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartTestRunRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ testRunId: S.String, status: S.String, experimentArns: __S(3232, __c101, 0) }),
      ).annotate({ identifier: "StartTestRunResponse" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ testRunId: S.String, serviceArn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/v2/stop-test-run" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StopTestRunRequest" });
    case 1:
      return S.suspend(() => S.Struct({ testRunId: S.String, status: S.String })).annotate({
        identifier: "StopTestRunResponse",
      });
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tags: __S(3328, __c104, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/tags/{resourceArn}" }),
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
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.Array(SensitiveString);
    case 1:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tagKeys: __S(3136, __c98, 0).pipe(T.HttpQuery("tagKeys")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/v2/tags/{resourceArn}" }),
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
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceArn: S.String, assertionId: S.String, text: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/update-assertion" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAssertionRequest" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ resourceTags: __S(3297, __c103, 1) }),
        /*@__PURE__*/ S.Struct({ cfnStackArn: S.String }),
        /*@__PURE__*/ S.Struct({ tfStateFileUrl: S.String }),
        /*@__PURE__*/ S.Struct({ eks: __S(3301, __c103, 5) }),
        /*@__PURE__*/ S.Struct({ designFileS3Url: S.String }),
      ]);
    case 1:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          resourceConfiguration: __S(3200, __c100, 0),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/create-input-source" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateInputSourceRequest" });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ serviceArn: S.String, inputSourceId: S.String })).annotate({
        identifier: "CreateInputSourceResponse",
      });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ key: S.String, values: __S(3232, __c101, 0) })).annotate({
        identifier: "ResourceTag",
      });
    case 1:
      return S.Array(__S(3296, __c103, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ key: S.String, operator: S.String, values: S.optional(__S(3232, __c101, 0)) }),
      ).annotate({ identifier: "EksLabelSelectorRequirement" });
    case 3:
      return S.Array(__S(3298, __c103, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          matchLabels: S.optional(__S(3328, __c104, 0)),
          matchExpressions: S.optional(__S(3299, __c103, 3)),
        }),
      ).annotate({ identifier: "EksLabelSelector" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          clusterArn: S.String,
          namespaces: __S(3232, __c101, 0),
          labelSelector: S.optional(__S(3300, __c103, 4)),
        }),
      ).annotate({ identifier: "EksSource" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ SensitiveString.pipe(S.optional));
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          dependencyId: S.String,
          criticality: S.optional(S.String),
          comment: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/update-dependency" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateDependencyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          dependencyId: S.String,
          dependencyName: S.String,
          location: S.String,
          criticality: S.String,
          comment: S.optional(S.String),
          provider: S.optional(S.String),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "UpdateDependencyResponse" });
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          findingId: S.String,
          status: S.String,
          serviceArn: S.String,
          comment: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/update-failure-mode-finding" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateFailureModeFindingRequest" });
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyArn: S.String,
          description: S.optional(S.String),
          availabilitySlo: S.optional(__S(3680, __c115, 0)),
          multiAz: S.optional(__S(3681, __c115, 1)),
          multiRegion: S.optional(__S(3681, __c115, 1)),
          dataRecovery: S.optional(__S(3682, __c115, 2)),
          sharingEnabled: S.optional(S.Boolean),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/v2/update-policy" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdatePolicyRequest" });
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          description: S.optional(S.String),
          associatedSystems: S.optional(__S(225, __c7, 1)),
          policyArn: S.optional(S.String),
          regions: S.optional(__S(3232, __c101, 0)),
          permissionModel: S.optional(__S(130, __c4, 2)),
          dependencyDiscovery: S.optional(S.String),
          reportConfiguration: S.optional(__S(256, __c8, 0)),
          devOpsAgentConfiguration: S.optional(__S(288, __c9, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/update-service" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateServiceRequest" });
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          serviceFunctionId: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          criticality: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/update-function" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateServiceFunctionRequest" });
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          systemArn: S.String,
          description: S.optional(S.String),
          sharingEnabled: S.optional(S.Boolean),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/v2/update-system" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateSystemRequest" });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          testId: S.String,
          serviceArn: S.String,
          loggingConfiguration: S.optional(__S(640, __c20, 0)),
          stopConditions: S.optional(__S(642, __c20, 2)),
          roleName: S.optional(S.String),
          parameters: S.optional(__S(643, __c20, 3)),
          testTemplateVersion: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/v2/update-test" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateTestRequest" });
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          testTemplateArn: S.String,
          description: S.optional(S.String),
          sharingEnabled: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/update-test-template" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateTestTemplateRequest" });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          systemArn: S.String,
          userJourneyId: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          policyArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/v2/update-user-journey" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateUserJourneyRequest" });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          availabilitySlo: S.optional(__S(3680, __c115, 0)),
          multiAz: S.optional(__S(3681, __c115, 1)),
          multiRegion: S.optional(__S(3681, __c115, 1)),
          dataRecovery: S.optional(__S(3682, __c115, 2)),
          sharingEnabled: S.optional(S.Boolean),
          kmsKeyId: S.optional(S.String),
          tags: S.optional(__S(3328, __c104, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/v2/create-policy" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreatePolicyRequest" });
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ target: S.optional(S.Number) })).annotate({
        identifier: "AvailabilitySlo",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          rtoInMinutes: S.optional(S.Number),
          rpoInMinutes: S.optional(S.Number),
          disasterRecoveryApproach: S.optional(S.String),
        }),
      ).annotate({ identifier: "MultiAzTargets" });
    case 2:
      return S.suspend(() =>
        S.Struct({ timeBetweenBackupsInMinutes: S.optional(S.Number) }),
      ).annotate({ identifier: "DataRecoveryTargets" });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyArn: S.String,
          name: S.String,
          description: S.optional(S.String),
          availabilitySlo: S.optional(__S(3680, __c115, 0)),
          multiAz: S.optional(__S(3681, __c115, 1)),
          multiRegion: S.optional(__S(3681, __c115, 1)),
          dataRecovery: S.optional(__S(3682, __c115, 2)),
          sharingEnabled: S.optional(S.Boolean),
          organizationId: S.optional(S.String),
          kmsKeyId: S.optional(S.String),
          tags: S.optional(__S(3328, __c104, 0)),
          associatedServiceCount: S.optional(S.Number),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "Policy" });
    case 1:
      return S.suspend(() => S.Struct({ policy: __S(3712, __c116, 0) })).annotate({
        identifier: "CreatePolicyResponse",
      });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
