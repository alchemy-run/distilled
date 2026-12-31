import * as API from "@distilled.cloud/core/api";
import * as S from "@distilled.cloud/core/schema-lite";
import * as __L from "@distilled.cloud/core/schema-lite";
import * as TxXray from "@distilled.cloud/core/telemetry-xray";
import type * as HttpClient from "effect/http/HttpClient";
import type * as redacted from "effect/Redacted";
import * as C from "../category.ts";
import type { Credentials } from "../credentials.ts";
import type { CommonErrors } from "../errors.ts";
import { awsServiceErrorsWith } from "../errors.ts";
import { AwsProtocol } from "../protocol.ts";
import type { RegionInput } from "../region.ts";
import { Retry } from "../retry.ts";
import { SensitiveString } from "../sensitive.ts";
import * as T from "../traits.ts";
// Schema table, filled on first reach (see __S at the end).
const __s: any[] = [];
const svc = /*@__PURE__*/ T.AwsApiService({ sdkId: "Continuum", serviceShapeName: "Continuum" });
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "continuum" });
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
              `https://continuum-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://continuum.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://continuum.{R}.api.aws","properties":{},"headers":{}}',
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
  prefix: "Continuum",
  service: "Continuum",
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
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(500), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      quotaCode: /*@__PURE__*/ S.optional(S.String),
      serviceCode: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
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
      /*@__PURE__*/ S.suspend(() => __S(2337, __c73, 1)).annotate({
        identifier: "ValidationExceptionFieldList",
      }),
    ),
  }) {}
export type EnvironmentId = string;
export type AssociationClientToken = string;
export type AssociationCollectorArn = string;
export type EnvironmentSourceRoleArn = string;
export interface AssociateCollectorInput {
  environmentId: string;
  clientToken?: string | undefined;
  collectorArn: string;
  collectorDataAccessRoleArn: string;
}
export type EnvironmentArn = string;
export type CollectorId = string;
export type CollectorArn = string;
export interface AssociatedCollector {
  collectorId: string;
  collectorArn: string;
}
export interface AssociateCollectorOutput {
  environmentId: string;
  environmentArn: string;
  associatedCollector: AssociatedCollector;
}
export type PentestIdList = string[];
export interface BatchDeletePentestsInput {
  pentestIds: string[];
  environmentId: string;
}
export interface PentestEndpoint {
  uri?: string | undefined;
}
export type PentestEndpointList = PentestEndpoint[];
export type UriList = string[];
export type PentestAuthenticationProviderType =
  | "SECRETS_MANAGER"
  | "AWS_LAMBDA"
  | "AWS_IAM_ROLE"
  | (string & {});
export type SensitiveAuthenticationValue = redacted.Redacted<string>;
export interface PentestAuthentication {
  providerType?: PentestAuthenticationProviderType | undefined;
  value?: redacted.Redacted<string> | undefined;
}
export type SensitiveEmailAddress = redacted.Redacted<string>;
export interface PentestActor {
  identifier?: string | undefined;
  uris?: string[] | undefined;
  authentication?: PentestAuthentication | undefined;
  description?: string | undefined;
  enableEmailMfa?: boolean | undefined;
  mfaForwardingAddress?: redacted.Redacted<string> | undefined;
}
export type PentestActorList = PentestActor[];
export interface PentestDocumentInfo {
  s3Location?: string | undefined;
}
export type PentestDocumentList = PentestDocumentInfo[];
export interface PentestSourceCodeRepository {
  s3Location?: string | undefined;
}
export type PentestSourceCodeRepositoryList = PentestSourceCodeRepository[];
export type PentestProviderResourceId = string;
export interface PentestIntegratedRepository {
  integrationId: string;
  providerResourceId: string;
  branch?: string | undefined;
}
export type PentestIntegratedRepositoryList = PentestIntegratedRepository[];
export type PentestCaCertificatePem = redacted.Redacted<string>;
export type PentestCaCertificateSource =
  | { inlinePem: redacted.Redacted<string>; s3Location?: undefined }
  | { inlinePem?: undefined; s3Location: string };
export interface PentestTrustedCaCertificate {
  source: PentestCaCertificateSource;
}
export type PentestTrustedCaCertificateList = PentestTrustedCaCertificate[];
export type PentestClientCertificateName = string;
export type PentestClientCertificateOriginList = string[];
export interface PentestClientCertificate {
  name: string;
  secretArn: string;
  origins: string[];
}
export type PentestClientCertificateList = PentestClientCertificate[];
export interface PentestAssets {
  endpoints?: PentestEndpoint[] | undefined;
  actors?: PentestActor[] | undefined;
  documents?: PentestDocumentInfo[] | undefined;
  sourceCode?: PentestSourceCodeRepository[] | undefined;
  integratedRepositories?: PentestIntegratedRepository[] | undefined;
  trustedCaCertificates?: PentestTrustedCaCertificate[] | undefined;
  clientCertificates?: PentestClientCertificate[] | undefined;
}
export type PentestRiskType =
  | "CROSS_SITE_SCRIPTING"
  | "DEFAULT_CREDENTIALS"
  | "INSECURE_DIRECT_OBJECT_REFERENCE"
  | "PRIVILEGE_ESCALATION"
  | "SERVER_SIDE_TEMPLATE_INJECTION"
  | "COMMAND_INJECTION"
  | "CODE_INJECTION"
  | "SQL_INJECTION"
  | "ARBITRARY_FILE_UPLOAD"
  | "INSECURE_DESERIALIZATION"
  | "LOCAL_FILE_INCLUSION"
  | "INFORMATION_DISCLOSURE"
  | "PATH_TRAVERSAL"
  | "SERVER_SIDE_REQUEST_FORGERY"
  | "JSON_WEB_TOKEN_VULNERABILITIES"
  | "XML_EXTERNAL_ENTITY"
  | "FILE_DELETION"
  | "OTHER"
  | "GRAPHQL_VULNERABILITIES"
  | "BUSINESS_LOGIC_VULNERABILITIES"
  | "CRYPTOGRAPHIC_VULNERABILITIES"
  | "DENIAL_OF_SERVICE"
  | "FILE_ACCESS"
  | "FILE_CREATION"
  | "DATABASE_MODIFICATION"
  | "DATABASE_ACCESS"
  | "OUTBOUND_SERVICE_REQUEST"
  | "UNKNOWN"
  | (string & {});
export type PentestRiskTypeList = PentestRiskType[];
export type PentestServiceRole = string;
export interface PentestCloudWatchLog {
  logGroup?: string | undefined;
  logStream?: string | undefined;
}
export type PentestVpcConfigVpcArn = string;
export type PentestVpcConfigSecurityGroupArn = string;
export type PentestVpcConfigSecurityGroupArns = string[];
export type PentestVpcConfigSubnetArn = string;
export type PentestVpcConfigSubnetArns = string[];
export interface PentestVpcConfig {
  vpcArn?: string | undefined;
  securityGroupArns?: string[] | undefined;
  subnetArns?: string[] | undefined;
}
export type PentestNetworkTrafficRuleEffect = "ALLOW" | "DENY" | (string & {});
export type PentestNetworkTrafficRuleType = "URL" | (string & {});
export interface PentestNetworkTrafficRule {
  effect?: PentestNetworkTrafficRuleEffect | undefined;
  pattern?: string | undefined;
  networkTrafficRuleType?: PentestNetworkTrafficRuleType | undefined;
}
export type PentestNetworkTrafficRuleList = PentestNetworkTrafficRule[];
export type SensitiveHeaderValue = redacted.Redacted<string>;
export interface PentestCustomHeader {
  name?: string | undefined;
  value?: redacted.Redacted<string> | undefined;
}
export type PentestCustomHeaderList = PentestCustomHeader[];
export interface PentestNetworkTrafficConfig {
  rules?: PentestNetworkTrafficRule[] | undefined;
  customHeaders?: PentestCustomHeader[] | undefined;
}
export type PentestCodeRemediationStrategy = "AUTOMATIC" | "DISABLED" | (string & {});
export type PentestThreatModelingStrategy = "DISABLED" | "ONCE" | "EVERY_RUN" | (string & {});
export type PentestCleanUpStrategy = "BEST_EFFORT_DELETE" | "RETAIN_ALL" | (string & {});
export type PentestSkillType = "FINDING_PERSONALIZATION" | "LOGIN_OPTIMIZATION" | (string & {});
export type PentestSkillTypeList = PentestSkillType[];
export interface Pentest {
  pentestId: string;
  title: string;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  assets: PentestAssets;
  excludeRiskTypes?: PentestRiskType[] | undefined;
  serviceRole?: string | undefined;
  logConfig?: PentestCloudWatchLog | undefined;
  vpcConfig?: PentestVpcConfig | undefined;
  environmentId: string;
  networkTrafficConfig?: PentestNetworkTrafficConfig | undefined;
  codeRemediationStrategy?: PentestCodeRemediationStrategy | undefined;
  threatModelingStrategy?: PentestThreatModelingStrategy | undefined;
  cleanUpStrategy?: PentestCleanUpStrategy | undefined;
  disableManagedSkills?: PentestSkillType[] | undefined;
  maxTaskHours?: number | undefined;
}
export type PentestList = Pentest[];
export interface DeletePentestFailure {
  pentestId?: string | undefined;
  reason?: string | undefined;
}
export type DeletePentestFailureList = DeletePentestFailure[];
export interface BatchDeletePentestsOutput {
  deleted?: Pentest[] | undefined;
  failed?: DeletePentestFailure[] | undefined;
}
export type PentestFindingIdList = string[];
export interface BatchGetPentestFindingsInput {
  environmentId: string;
  findingIds: string[];
}
export type SensitiveVulnerabilityDescription = redacted.Redacted<string>;
export type PentestFindingStatus =
  | "ACTIVE"
  | "RESOLVED"
  | "ACCEPTED"
  | "FALSE_POSITIVE"
  | (string & {});
export type PentestRiskLevel =
  | "LOW"
  | "MEDIUM"
  | "HIGH"
  | "CRITICAL"
  | "INFORMATIONAL"
  | "UNKNOWN"
  | (string & {});
export type SensitiveFindingReasoning = redacted.Redacted<string>;
export type PentestConfidenceLevel =
  | "LOW"
  | "MEDIUM"
  | "HIGH"
  | "UNCONFIRMED"
  | "FALSE_POSITIVE"
  | (string & {});
export type SensitiveExploitCode = redacted.Redacted<string>;
export type PentestCodeRemediationTaskStatus =
  | "IN_PROGRESS"
  | "COMPLETED"
  | "FAILED"
  | (string & {});
export type SensitiveCodeDiffLink = redacted.Redacted<string>;
export type PentestCodeRemediationJobStatus =
  | "IN_PROGRESS"
  | "COMPLETED"
  | "FAILED"
  | "NO_CHANGE_REQUIRED"
  | "UNKNOWN"
  | (string & {});
export interface PentestCodeRemediationTaskDetails {
  repoName?: string | undefined;
  codeDiffLink?: redacted.Redacted<string> | undefined;
  pullRequestLink?: string | undefined;
  status?: PentestCodeRemediationJobStatus | undefined;
  statusCode?: string | undefined;
  statusReason?: string | undefined;
}
export type PentestCodeRemediationTaskDetailsList = PentestCodeRemediationTaskDetails[];
export interface PentestCodeRemediationTask {
  status: PentestCodeRemediationTaskStatus;
  statusReason?: string | undefined;
  taskDetails?: PentestCodeRemediationTaskDetails[] | undefined;
}
export type SensitiveRemediationCode = redacted.Redacted<string>;
export type SensitiveCustomerNote = redacted.Redacted<string>;
export type SensitiveScriptUrl = redacted.Redacted<string>;
export type SensitiveScriptInstructions = redacted.Redacted<string>;
export type SensitiveEnvironmentVariableValue = redacted.Redacted<string>;
export interface PentestVerificationScriptEnvVar {
  name?: string | undefined;
  value?: redacted.Redacted<string> | undefined;
}
export type PentestVerificationScriptEnvVarList = PentestVerificationScriptEnvVar[];
export interface PentestVerificationScript {
  scriptType?: string | undefined;
  scriptUrl?: redacted.Redacted<string> | undefined;
  instructions?: redacted.Redacted<string> | undefined;
  envVars?: PentestVerificationScriptEnvVar[] | undefined;
}
export type PentestFindingValidationStatus =
  | "CONFIRMED"
  | "NOT_REPRODUCED"
  | "VALIDATION_FAILED"
  | "VALIDATING"
  | "NOT_VALIDATED"
  | (string & {});
export type SensitiveAlignmentRationale = redacted.Redacted<string>;
export type StringList = string[];
export interface PentestFinding {
  environmentId: string;
  findingId: string;
  pentestId?: string | undefined;
  pentestJobId?: string | undefined;
  taskId?: string | undefined;
  name?: string | undefined;
  description?: redacted.Redacted<string> | undefined;
  status?: PentestFindingStatus | undefined;
  riskType?: string | undefined;
  riskLevel?: PentestRiskLevel | undefined;
  riskScore?: string | undefined;
  reasoning?: redacted.Redacted<string> | undefined;
  confidence?: PentestConfidenceLevel | undefined;
  attackScript?: redacted.Redacted<string> | undefined;
  codeRemediationTask?: PentestCodeRemediationTask | undefined;
  lastUpdatedBy?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  remediationCode?: redacted.Redacted<string> | undefined;
  customerNote?: redacted.Redacted<string> | undefined;
  verificationScript?: PentestVerificationScript | undefined;
  validationStatus?: PentestFindingValidationStatus | undefined;
  alignmentRationale?: redacted.Redacted<string> | undefined;
  originalFindingId?: string | undefined;
  revalidationJobIds?: string[] | undefined;
}
export type PentestFindingList = PentestFinding[];
export interface BatchGetPentestFindingsOutput {
  findings?: PentestFinding[] | undefined;
  notFound?: string[] | undefined;
}
export type PentestJobIdList = string[];
export interface BatchGetPentestJobsInput {
  pentestJobIds: string[];
  environmentId: string;
}
export type PentestContextType = "ERROR" | "CLIENT_ERROR" | "WARNING" | "INFO" | (string & {});
export type SensitiveExecutionContext = redacted.Redacted<string>;
export interface PentestExecutionContext {
  contextType?: PentestContextType | undefined;
  context?: redacted.Redacted<string> | undefined;
  timestamp?: Date | undefined;
}
export type PentestExecutionContextList = PentestExecutionContext[];
export type PentestStepName =
  | "PREFLIGHT"
  | "STATIC_ANALYSIS"
  | "PENTEST"
  | "FINALIZING"
  | (string & {});
export type PentestStepStatus =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "FAILED"
  | "STOPPED"
  | (string & {});
export interface PentestStep {
  name?: PentestStepName | undefined;
  status?: PentestStepStatus | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type PentestStepList = PentestStep[];
export type PentestJobStatus =
  | "IN_PROGRESS"
  | "STOPPING"
  | "STOPPED"
  | "FAILED"
  | "COMPLETED"
  | (string & {});
export type SensitiveJobOverview = redacted.Redacted<string>;
export type PentestErrorCode =
  | "CLIENT_ERROR"
  | "INTERNAL_ERROR"
  | "STOPPED_BY_USER"
  | (string & {});
export interface PentestErrorInformation {
  code?: PentestErrorCode | undefined;
  message?: string | undefined;
}
export type PentestJobType = "FULL" | "REVALIDATION" | (string & {});
export interface PentestJob {
  endpoints?: PentestEndpoint[] | undefined;
  actors?: PentestActor[] | undefined;
  documents?: PentestDocumentInfo[] | undefined;
  sourceCode?: PentestSourceCodeRepository[] | undefined;
  executionContext?: PentestExecutionContext[] | undefined;
  trustedCaCertificates?: PentestTrustedCaCertificate[] | undefined;
  clientCertificates?: PentestClientCertificate[] | undefined;
  steps?: PentestStep[] | undefined;
  pentestJobId?: string | undefined;
  pentestId?: string | undefined;
  status?: PentestJobStatus | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  title?: string | undefined;
  excludeRiskTypes?: PentestRiskType[] | undefined;
  serviceRole?: string | undefined;
  logConfig?: PentestCloudWatchLog | undefined;
  vpcConfig?: PentestVpcConfig | undefined;
  networkTrafficConfig?: PentestNetworkTrafficConfig | undefined;
  overview?: redacted.Redacted<string> | undefined;
  errorInformation?: PentestErrorInformation | undefined;
  integratedRepositories?: PentestIntegratedRepository[] | undefined;
  codeRemediationStrategy?: PentestCodeRemediationStrategy | undefined;
  cleanUpStrategy?: PentestCleanUpStrategy | undefined;
  maxTaskHours?: number | undefined;
  disableManagedSkills?: PentestSkillType[] | undefined;
  jobType?: PentestJobType | undefined;
  selectedFindingIds?: string[] | undefined;
  pentestThreatModelRunId?: string | undefined;
}
export type PentestJobList = PentestJob[];
export interface BatchGetPentestJobsOutput {
  pentestJobs?: PentestJob[] | undefined;
  notFound?: string[] | undefined;
}
export type PentestTaskIdList = string[];
export interface BatchGetPentestJobTasksInput {
  environmentId: string;
  taskIds: string[];
}
export interface PentestCategory {
  name?: string | undefined;
  isPrimary?: boolean | undefined;
}
export type PentestCategoryList = PentestCategory[];
export type SensitiveTaskDescription = redacted.Redacted<string>;
export type PentestTaskExecutionStatus =
  | "IN_PROGRESS"
  | "ABORTED"
  | "COMPLETED"
  | "INTERNAL_ERROR"
  | "FAILED"
  | (string & {});
export type PentestLogType = "CLOUDWATCH" | (string & {});
export interface PentestLogLocation {
  logType?: PentestLogType | undefined;
  cloudWatchLog?: PentestCloudWatchLog | undefined;
}
export interface PentestTask {
  categories?: PentestCategory[] | undefined;
  taskId: string;
  environmentId?: string | undefined;
  pentestId?: string | undefined;
  pentestJobId?: string | undefined;
  title?: string | undefined;
  description?: redacted.Redacted<string> | undefined;
  riskType?: PentestRiskType | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  executionStatus?: PentestTaskExecutionStatus | undefined;
  logsLocation?: PentestLogLocation | undefined;
  taskHours?: number | undefined;
}
export type PentestTaskList = PentestTask[];
export interface BatchGetPentestJobTasksOutput {
  tasks?: PentestTask[] | undefined;
  notFound?: string[] | undefined;
}
export interface BatchGetPentestsInput {
  pentestIds: string[];
  environmentId: string;
}
export interface BatchGetPentestsOutput {
  pentests?: Pentest[] | undefined;
  notFound?: string[] | undefined;
}
export type PentestThreatModelRunIdList = string[];
export interface BatchGetPentestThreatModelRunsInput {
  pentestThreatModelRunIds: string[];
  environmentId: string;
}
export type SensitiveSystemOverview = redacted.Redacted<string>;
export interface PentestThreatModelRun {
  pentestThreatModelRunId?: string | undefined;
  pentestId?: string | undefined;
  environmentId?: string | undefined;
  title?: string | undefined;
  status?: PentestJobStatus | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  executionStartTime?: Date | undefined;
  executionEndTime?: Date | undefined;
  sourceCode?: PentestSourceCodeRepository[] | undefined;
  integratedRepositories?: PentestIntegratedRepository[] | undefined;
  documents?: PentestDocumentInfo[] | undefined;
  errorInformation?: PentestErrorInformation | undefined;
  systemOverview?: redacted.Redacted<string> | undefined;
}
export type PentestThreatModelRunList = PentestThreatModelRun[];
export interface BatchGetPentestThreatModelRunsOutput {
  pentestThreatModelRuns: PentestThreatModelRun[];
  notFound?: string[] | undefined;
}
export type PentestThreatIdList = string[];
export interface BatchGetPentestThreatsInput {
  threatIds: string[];
  environmentId: string;
}
export type SensitiveThreatText = redacted.Redacted<string>;
export type PentestThreatSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO" | (string & {});
export type PentestThreatStatus = "OPEN" | "RESOLVED" | "DISMISSED" | (string & {});
export type SensitiveThreatTextList = redacted.Redacted<string>[];
export interface PentestThreatAnchorShape {
  kind?: string | undefined;
  id?: string | undefined;
}
export interface PentestThreatEvidenceShape {
  packageId?: string | undefined;
  path?: redacted.Redacted<string> | undefined;
}
export type PentestThreatEvidenceList = PentestThreatEvidenceShape[];
export type StrideCategory =
  | "SPOOFING"
  | "TAMPERING"
  | "REPUDIATION"
  | "INFORMATION_DISCLOSURE"
  | "DENIAL_OF_SERVICE"
  | "ELEVATION_OF_PRIVILEGE"
  | (string & {});
export type StrideCategoryList = StrideCategory[];
export type PentestThreatActor = "CUSTOMER" | "AGENT" | (string & {});
export interface PentestThreat {
  threatId?: string | undefined;
  pentestThreatModelRunId?: string | undefined;
  title?: string | undefined;
  statement?: redacted.Redacted<string> | undefined;
  severity?: PentestThreatSeverity | undefined;
  status?: PentestThreatStatus | undefined;
  threatSource?: redacted.Redacted<string> | undefined;
  prerequisites?: redacted.Redacted<string> | undefined;
  threatAction?: redacted.Redacted<string> | undefined;
  threatImpact?: redacted.Redacted<string> | undefined;
  impactedAssets?: redacted.Redacted<string>[] | undefined;
  anchor?: PentestThreatAnchorShape | undefined;
  evidence?: PentestThreatEvidenceShape[] | undefined;
  stride?: StrideCategory[] | undefined;
  recommendation?: redacted.Redacted<string> | undefined;
  createdBy?: PentestThreatActor | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type PentestThreatList = PentestThreat[];
export interface BatchGetPentestThreatsOutput {
  threats: PentestThreat[];
  notFound?: string[] | undefined;
}
export type TargetDomainIdList = string[];
export interface BatchGetTargetDomainsInput {
  targetDomainIds: string[];
}
export type TargetDomainId = string;
export type TargetDomainStatus = "PENDING" | "VERIFIED" | "FAILED" | "UNREACHABLE" | (string & {});
export type DomainVerificationMethod = "DNS_TXT" | "HTTP_ROUTE" | "PRIVATE_VPC" | (string & {});
export type TargetDomainDnsRecordType = "TXT" | (string & {});
export interface TargetDomainDnsVerification {
  token?: string | undefined;
  dnsRecordName?: string | undefined;
  dnsRecordType?: TargetDomainDnsRecordType | undefined;
}
export interface TargetDomainHttpVerification {
  token?: string | undefined;
  routePath?: string | undefined;
}
export interface TargetDomainVerificationDetails {
  method?: DomainVerificationMethod | undefined;
  dnsTxt?: TargetDomainDnsVerification | undefined;
  httpRoute?: TargetDomainHttpVerification | undefined;
}
export interface TargetDomain {
  targetDomainId: string;
  domainName: string;
  createdAt?: Date | undefined;
  verifiedAt?: Date | undefined;
  verificationStatus?: TargetDomainStatus | undefined;
  verificationStatusReason?: string | undefined;
  verificationDetails?: TargetDomainVerificationDetails | undefined;
}
export type TargetDomainList = TargetDomain[];
export interface BatchGetTargetDomainsOutput {
  targetDomains?: TargetDomain[] | undefined;
  notFound?: string[] | undefined;
}
export type FindingClientToken = string;
export interface CreateCodeFindingInput {
  environmentId: string;
  ocsfDocument: any;
  clientToken?: string | undefined;
}
export type FindingId = string;
export type FindingArn = string;
export type FindingTitle = string;
export type FindingStatus =
  | "SUBMITTED"
  | "VALIDATING"
  | "CONFIRMED"
  | "DISCARDED"
  | "NOT_PURSUED"
  | (string & {});
export interface CreateCodeFindingOutput {
  findingId: string;
  findingArn: string;
  title: string;
  status: FindingStatus;
  createdAt: Date;
}
export type ScanClientToken = string;
export interface CreateCodeScanInput {
  environmentId: string;
  clientToken?: string | undefined;
}
export type ScanRunId = string;
export type ScanStatus =
  | "SUBMITTED"
  | "WAITING_FOR_BUILD"
  | "BUILDING"
  | "WAITING_FOR_SCAN"
  | "SCANNING"
  | "SUCCEEDED"
  | "FAILED"
  | (string & {});
export type ScanOrigin = "MANUAL" | "SCHEDULED" | (string & {});
export type ScanRunFailureMessage = string;
export type ScanFailureStage =
  | "SUBMITTED"
  | "WAITING_FOR_BUILD"
  | "BUILDING"
  | "WAITING_FOR_SCAN"
  | "SCANNING"
  | (string & {});
export interface CodeScanSummary {
  scanRunId: string;
  status: ScanStatus;
  origin: ScanOrigin;
  createdAt: Date;
  completedAt?: Date | undefined;
  failureMessage?: string | undefined;
  failureStage?: ScanFailureStage | undefined;
}
export interface CreateCodeScanOutput {
  scan: CodeScanSummary;
}
export type CollectorType = "AWS_COLLECTOR" | (string & {});
export type KubernetesClusterRoleArn = string;
export type KubernetesClusterExternalId = redacted.Redacted<string>;
export interface KubernetesClusterRoleConfiguration {
  roleArn: string;
  externalId?: redacted.Redacted<string> | undefined;
}
export type CollectorClientToken = string;
export type TagKey = string;
export type TagValue = string;
export type TagMap = { [key: string]: string | undefined };
export interface CreateCollectorInput {
  type?: CollectorType | undefined;
  kubernetesClusterRole?: KubernetesClusterRoleConfiguration | undefined;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type CollectorStatus = "ACTIVE" | "PENDING_DELETION" | (string & {});
export interface CreateCollectorOutput {
  collectorId: string;
  collectorArn: string;
  type: CollectorType;
  status: CollectorStatus;
  createdAt: Date;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type EnvironmentName = string;
export type IntegrationId = string;
export type EnvironmentSourcePrefix = string;
export interface EnvironmentS3IntegrationSource {
  integrationId: string;
  codePrefix?: string | undefined;
  contextPrefix?: string | undefined;
}
export type EnvironmentS3Sources = EnvironmentS3IntegrationSource[];
export type RepositoryName = string;
export type RepositoryBranch = string;
export interface EnvironmentRepositorySource {
  integrationId: string;
  repository: string;
  defaultBranch?: string | undefined;
}
export type EnvironmentRepositorySources = EnvironmentRepositorySource[];
export interface EnvironmentSourceConfiguration {
  s3Sources?: EnvironmentS3IntegrationSource[] | undefined;
  repositorySources?: EnvironmentRepositorySource[] | undefined;
}
export type DomainName = string;
export type DomainNames = string[];
export interface EnvironmentNetworkConfiguration {
  allowedDomains?: string[] | undefined;
}
export type ScanFrequency = string;
export type PatchCreationPolicy = "ENABLED" | "DISABLED" | (string & {});
export type FocusMode = "COMPREHENSIVE" | "FOCUSED" | (string & {});
export type MaxIssuesPerScan = number;
export interface IssueBudget {
  maxIssuesPerScan: number;
}
export interface EnvironmentConfiguration {
  network?: EnvironmentNetworkConfiguration | undefined;
  scanFrequency?: string | undefined;
  patchCreationPolicy?: PatchCreationPolicy | undefined;
  focusMode?: FocusMode | undefined;
  issueBudget?: IssueBudget | undefined;
}
export interface CreateCodeConfiguration {
  sourceConfiguration?: EnvironmentSourceConfiguration | undefined;
  environmentConfiguration?: EnvironmentConfiguration | undefined;
}
export type PentestVpcArn = string;
export type PentestSecurityGroupArn = string;
export type PentestSecurityGroupArns = string[];
export type PentestSubnetArn = string;
export type PentestSubnetArns = string[];
export interface PentestVpc {
  vpcArn: string;
  securityGroupArns: string[];
  subnetArns: string[];
}
export type PentestVpcs = PentestVpc[];
export type PentestLogGroupArn = string;
export type PentestLogGroupArns = string[];
export type PentestS3BucketArn = string;
export type PentestS3BucketArns = string[];
export type PentestSecretArn = string;
export type PentestSecretArns = string[];
export type PentestLambdaFunctionArn = string;
export type PentestLambdaFunctionArns = string[];
export type PentestIamRoleArn = string;
export type PentestIamRoleArns = string[];
export interface PentestAwsResources {
  vpcs?: PentestVpc[] | undefined;
  logGroups?: string[] | undefined;
  s3Buckets?: string[] | undefined;
  secretArns?: string[] | undefined;
  lambdaFunctionArns?: string[] | undefined;
  iamRoles?: string[] | undefined;
}
export type PentestTargetDomainId = string;
export type PentestTargetDomainIds = string[];
export interface PentestConfigurationInput {
  awsResources?: PentestAwsResources | undefined;
  targetDomainIds?: string[] | undefined;
}
export interface CreateEnvironmentConfiguration {
  codeConfiguration?: CreateCodeConfiguration | undefined;
  pentestConfiguration?: PentestConfigurationInput | undefined;
}
export interface CreateEnvironmentInput {
  name: string;
  configuration?: CreateEnvironmentConfiguration | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type EnvironmentStatus = "ACTIVE" | (string & {});
export interface CreateEnvironmentOutput {
  environmentId: string;
  environmentArn: string;
  status: EnvironmentStatus;
  createdAt: Date;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type IntegrationClientToken = string;
export type IntegrationName = string;
export type AuthorizationCode = redacted.Redacted<string>;
export type OAuthState = redacted.Redacted<string>;
export type RedirectUrl = redacted.Redacted<string>;
export interface GitHubAuthorizationConfiguration {
  authorizationCode: redacted.Redacted<string>;
  state: redacted.Redacted<string>;
  redirectUrl?: redacted.Redacted<string> | undefined;
}
export type GitHubOrganizationName = string;
export type GitHubAccessToken = redacted.Redacted<string>;
export interface GitHubConfiguration {
  authorization?: GitHubAuthorizationConfiguration | undefined;
  organizationName?: string | undefined;
  accessToken?: redacted.Redacted<string> | undefined;
}
export type GitLabInstanceUrl = string;
export type GitLabTargetType = "GROUP" | "PROJECT" | (string & {});
export type GitLabTargetPath = string;
export type GitLabAccessToken = redacted.Redacted<string>;
export interface GitLabConfiguration {
  instanceUrl: string;
  targetType: GitLabTargetType;
  targetPath: string;
  accessToken: redacted.Redacted<string>;
}
export type IntegrationS3BucketName = string;
export type IntegrationS3RoleArn = string;
export type IntegrationS3ExternalId = redacted.Redacted<string>;
export interface S3Configuration {
  bucket: string;
  roleArn: string;
  externalId: redacted.Redacted<string>;
}
export type ProviderConfiguration =
  | { github: GitHubConfiguration; gitlab?: undefined; s3?: undefined }
  | { github?: undefined; gitlab: GitLabConfiguration; s3?: undefined }
  | { github?: undefined; gitlab?: undefined; s3: S3Configuration };
export type KmsKeyId = string;
export interface CreateIntegrationInput {
  clientToken?: string | undefined;
  name: string;
  providerConfiguration: ProviderConfiguration;
  kmsKeyId?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type IntegrationArn = string;
export interface CreateIntegrationOutput {
  integrationId: string;
  integrationArn: string;
  createdAt: Date;
  kmsKeyId?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type PackageUrl = string;
export type ClientToken = string;
export interface CreatePackageDecisionRequest {
  purl: string;
  clientToken?: string | undefined;
}
export type DecisionId = string;
export type PackageAction = "ALLOW" | "DENY" | (string & {});
export type EnforcementMode = "NONE" | "AUDIT" | "ENFORCE" | (string & {});
export type DecisionReason =
  | "NO_DENY_MATCH"
  | "MALICIOUS_PACKAGE"
  | "POLICY_RULE_MATCHED"
  | (string & {});
export interface CreatePackageDecisionResponse {
  decisionId: string;
  canonicalPurl: string;
  evaluatedAction: PackageAction;
  enforcementAction: PackageAction;
  enforcementMode: EnforcementMode;
  reason: DecisionReason;
}
export interface CreatePentestInput {
  title: string;
  assets?: PentestAssets | undefined;
  excludeRiskTypes?: PentestRiskType[] | undefined;
  serviceRole?: string | undefined;
  logConfig?: PentestCloudWatchLog | undefined;
  environmentId: string;
  networkTrafficConfig?: PentestNetworkTrafficConfig | undefined;
  codeRemediationStrategy?: PentestCodeRemediationStrategy | undefined;
  threatModelingStrategy?: PentestThreatModelingStrategy | undefined;
  cleanUpStrategy?: PentestCleanUpStrategy | undefined;
  disableManagedSkills?: PentestSkillType[] | undefined;
  vpcConfig?: PentestVpcConfig | undefined;
  maxTaskHours?: number | undefined;
}
export interface CreatePentestOutput {
  pentestId?: string | undefined;
  title?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  assets?: PentestAssets | undefined;
  excludeRiskTypes?: PentestRiskType[] | undefined;
  logConfig?: PentestCloudWatchLog | undefined;
  serviceRole?: string | undefined;
  environmentId?: string | undefined;
  cleanUpStrategy?: PentestCleanUpStrategy | undefined;
  maxTaskHours?: number | undefined;
}
export type PolicyName = string;
export type PolicyDescription = string;
export type RuleId = string;
export type PolicyEnforcementMode = "AUDIT" | "ENFORCE" | (string & {});
export type Signal =
  | "PACKAGE_IDENTITY"
  | "INSPECTOR_SEVERITY"
  | "KEV"
  | "MALICIOUS"
  | (string & {});
export type Operator =
  | "MATCHES"
  | "AT_LEAST"
  | "EQUALS"
  | "NOT_EQUALS"
  | "IN"
  | "PRESENT"
  | (string & {});
export type Ecosystem = string;
export type PackageName = string;
export type PackageVersion = string;
export type PackageVersionRange = string;
export interface PackageIdentity {
  ecosystem: string;
  name: string;
  version?: string | undefined;
  versionRange?: string | undefined;
}
export type InspectorSeverity =
  | "LOW"
  | "MEDIUM"
  | "HIGH"
  | "CRITICAL"
  | "UNTRIAGED"
  | (string & {});
export type ConditionScalar = string;
export type ConditionStringSet = string[];
export type ConditionValue =
  | {
      packageIdentity: PackageIdentity;
      severity?: undefined;
      stringValue?: undefined;
      stringSet?: undefined;
    }
  | {
      packageIdentity?: undefined;
      severity: InspectorSeverity;
      stringValue?: undefined;
      stringSet?: undefined;
    }
  | {
      packageIdentity?: undefined;
      severity?: undefined;
      stringValue: string;
      stringSet?: undefined;
    }
  | {
      packageIdentity?: undefined;
      severity?: undefined;
      stringValue?: undefined;
      stringSet: string[];
    };
export interface Condition {
  signal: Signal;
  operator: Operator;
  value?: ConditionValue | undefined;
}
export type ConditionList = Condition[];
export interface DenyWhen {
  allOf: Condition[];
}
export interface Rule {
  ruleId: string;
  enforcementMode: PolicyEnforcementMode;
  denyWhen: DenyWhen;
}
export type RuleList = Rule[];
export interface SupplyChainPolicy {
  name: string;
  description?: string | undefined;
  rules: Rule[];
}
export interface CreateSupplyChainPolicyRequest {
  policy: SupplyChainPolicy;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export type PolicyId = string;
export type PolicyArn = string;
export interface CreateSupplyChainPolicyResponse {
  id: string;
  arn: string;
  policy: SupplyChainPolicy;
  createdAt: Date;
  updatedAt: Date;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type ExceptionName = string;
export type PolicyReferenceArn = string;
export type RuleIdList = string[];
export type Justification = string;
export interface SupplyChainPolicyException {
  name: string;
  policyArn: string;
  ruleIds: string[];
  package: PackageIdentity;
  justification: string;
  expiresAt: Date;
}
export interface CreateSupplyChainPolicyExceptionRequest {
  exception: SupplyChainPolicyException;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export type PolicyExceptionId = string;
export type PolicyExceptionArn = string;
export type ExceptionStatus = "ACTIVE" | "EXPIRED" | (string & {});
export interface CreateSupplyChainPolicyExceptionResponse {
  id: string;
  arn: string;
  exception: SupplyChainPolicyException;
  status: ExceptionStatus;
  createdAt: Date;
  updatedAt: Date;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface CreateTargetDomainInput {
  targetDomainName: string;
  verificationMethod: DomainVerificationMethod;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface CreateTargetDomainOutput {
  targetDomainId: string;
  domainName: string;
  verificationStatus: TargetDomainStatus;
  verificationStatusReason?: string | undefined;
  verificationDetails?: TargetDomainVerificationDetails | undefined;
  createdAt?: Date | undefined;
  verifiedAt?: Date | undefined;
}
export interface DeleteCollectorInput {
  collectorId: string;
}
export interface DeleteCollectorResponse {}
export interface DeleteEnvironmentInput {
  environmentId: string;
}
export interface DeleteEnvironmentResponse {}
export interface DeleteIntegrationInput {
  integrationId: string;
}
export interface DeleteIntegrationResponse {}
export interface DeleteSupplyChainPolicyRequest {
  id: string;
}
export interface DeleteSupplyChainPolicyResponse {}
export interface DeleteSupplyChainPolicyExceptionRequest {
  id: string;
}
export interface DeleteSupplyChainPolicyExceptionResponse {}
export interface DeleteTargetDomainInput {
  targetDomainId: string;
}
export interface DeleteTargetDomainOutput {
  targetDomainId?: string | undefined;
}
export interface DisassociateCollectorInput {
  environmentId: string;
  collectorArn: string;
}
export interface DisassociateCollectorResponse {}
export interface GetCodeFindingInput {
  environmentId: string;
  findingId: string;
}
export type FindingType = "CONTINUUM_CODE_VULN" | "CUSTOMER_CODE_VULN" | (string & {});
export type FindingSeverityId =
  | "UNKNOWN"
  | "INFORMATIONAL"
  | "LOW"
  | "MEDIUM"
  | "HIGH"
  | "CRITICAL"
  | "FATAL"
  | "OTHER"
  | (string & {});
export type FindingDescription = string;
export type FindingCategory = string;
export type CweId = string;
export type CweIdList = string[];
export type FindingFilePath = string;
export type CveId = string;
export type PackageManager = string;
export interface AffectedPackage {
  name: string;
  version?: string | undefined;
  fixedInVersion?: string | undefined;
  packageManager?: string | undefined;
}
export type AffectedPackageList = AffectedPackage[];
export type FindingCodeSnippet = string;
export type FindingListEntry = string;
export type FindingStringList = string[];
export type FindingVerdict =
  | "TRUE_POSITIVE"
  | "FALSE_POSITIVE"
  | "BENIGN_TRUE_POSITIVE"
  | "NEEDS_REVIEW"
  | (string & {});
export type FindingBlockingReason =
  | "UNREACHABLE"
  | "PROTECTED"
  | "MISCLASSIFIED"
  | "EXCLUDED"
  | "NOT_FEASIBLE"
  | "RISK_MITIGATED"
  | "NONE"
  | (string & {});
export type FindingSeverityAdjustment =
  | "CRITICAL"
  | "HIGH"
  | "MEDIUM"
  | "LOW"
  | "INFORMATIONAL"
  | "UNCHANGED"
  | (string & {});
export interface FindingEvidence {
  file?: string | undefined;
  line?: number | undefined;
  snippet?: string | undefined;
}
export type FindingEvidenceList = FindingEvidence[];
export interface FindingValidation {
  verdict: FindingVerdict;
  blockingReason?: FindingBlockingReason | undefined;
  confidence?: number | undefined;
  rationale?: string | undefined;
  severityAdjustment?: FindingSeverityAdjustment | undefined;
  mitigatingControls?: string[] | undefined;
  preconditions?: string[] | undefined;
  evidence?: FindingEvidence[] | undefined;
}
export type FindingOcsfClass =
  | "VULNERABILITY_FINDING"
  | "APPLICATION_SECURITY_POSTURE_FINDING"
  | (string & {});
export interface FindingLocation {
  filePath?: string | undefined;
  startLine?: number | undefined;
  endLine?: number | undefined;
}
export type FindingLocationList = FindingLocation[];
export interface FindingVulnerability {
  title?: string | undefined;
  description?: string | undefined;
  cweId?: string | undefined;
  cweCaption?: string | undefined;
  additionalCweIds?: string[] | undefined;
  cveId?: string | undefined;
  cvssBaseScore?: number | undefined;
  fixCoverage?: string | undefined;
  fixCoverageId?: number | undefined;
  locations?: FindingLocation[] | undefined;
  remediation?: string | undefined;
  remediationReferences?: string[] | undefined;
  code?: string | undefined;
  details?: string | undefined;
  affectedPackages?: AffectedPackage[] | undefined;
}
export type FindingVulnerabilityList = FindingVulnerability[];
export type FindingResourceUid = string;
export interface FindingResource {
  uid?: string | undefined;
  name?: string | undefined;
  type?: string | undefined;
  region?: string | undefined;
}
export type FindingResourceList = FindingResource[];
export interface FindingComplianceCheck {
  uid?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
}
export type FindingComplianceCheckList = FindingComplianceCheck[];
export interface FindingPosture {
  application?: string | undefined;
  applicationUid?: string | undefined;
  applicationVersion?: string | undefined;
  control?: string | undefined;
  description?: string | undefined;
  standards?: string[] | undefined;
  requirements?: string[] | undefined;
  checks?: FindingComplianceCheck[] | undefined;
  status?: string | undefined;
  statusId?: number | undefined;
  remediation?: string | undefined;
  remediationReferences?: string[] | undefined;
}
export type FindingSource = string;
export type SourceFindingId = string;
export type FindingStatusMessage = string;
export type FindingDiscardReason =
  | "SCANNER_VALIDATED_FALSE_POSITIVE"
  | "SCANNER_NEEDS_REVIEW"
  | "FALSE_POSITIVE_VALIDATED_AGAINST_CONTEXT"
  | "DUPLICATE_OF_OPEN_ISSUE"
  | "DUPLICATE_OF_CLOSED_ISSUE"
  | "COMPENSATING_CONTROL_PRESENT"
  | "OUT_OF_SCOPE"
  | "INSUFFICIENT_EVIDENCE"
  | "PROCESSING_FAILED"
  | "SOURCE_REPO_NOT_FOUND"
  | (string & {});
export type IssueId = string;
export type CodeSourceRepositoryProvider = "GITHUB" | "GITLAB" | "S3" | (string & {});
export type CodeSourceRepositoryName = string;
export type BuildRepositoryName = string;
export type DeliveryGitCommitSha = string;
export interface CodeSourceRepository {
  integrationId: string;
  provider: CodeSourceRepositoryProvider;
  repository: string;
  workspaceName: string;
  commitSha?: string | undefined;
  branch?: string | undefined;
}
export type NotPursuedReason = "FOCUS_MODE" | "ISSUE_BUDGET" | (string & {});
export interface GetCodeFindingOutput {
  type: FindingType;
  title: string;
  severity: FindingSeverityId;
  summary?: string | undefined;
  detailedDescription?: string | undefined;
  category?: string | undefined;
  subCategory?: string | undefined;
  cweIds?: string[] | undefined;
  owaspCategory?: string | undefined;
  mitigation?: string | undefined;
  filePath?: string | undefined;
  lineNumber?: number | undefined;
  cveId?: string | undefined;
  cvssBaseScore?: number | undefined;
  affectedPackages?: AffectedPackage[] | undefined;
  vulnerableCode?: string | undefined;
  relevantInputs?: string[] | undefined;
  stepsToReproduce?: string[] | undefined;
  validation?: FindingValidation | undefined;
  endLine?: number | undefined;
  mitreTechniques?: string[] | undefined;
  remediationReferences?: string[] | undefined;
  ocsfClass?: FindingOcsfClass | undefined;
  ocsfSchemaVersion?: string | undefined;
  productName?: string | undefined;
  productVendorName?: string | undefined;
  productVersion?: string | undefined;
  sourceStatus?: string | undefined;
  sourceStatusId?: number | undefined;
  firstSeenAt?: Date | undefined;
  findingTypes?: string[] | undefined;
  vulnerabilities?: FindingVulnerability[] | undefined;
  resources?: FindingResource[] | undefined;
  posture?: FindingPosture | undefined;
  findingId: string;
  findingArn: string;
  environmentId: string;
  source: string;
  sourceFindingId: string;
  reportedAt: Date;
  status: FindingStatus;
  statusUpdatedAt: Date;
  createdAt: Date;
  scanRunId?: string | undefined;
  statusMessage?: string | undefined;
  discardReason?: FindingDiscardReason | undefined;
  discardReasoning?: string | undefined;
  duplicateOfIssueId?: string | undefined;
  createdIssueId?: string | undefined;
  completedAt?: Date | undefined;
  sourceRepository?: CodeSourceRepository | undefined;
  notPursuedReason?: NotPursuedReason | undefined;
}
export interface GetCodeIssueInput {
  environmentId: string;
  issueId: string;
}
export type IssueArn = string;
export type IssueName = string;
export type IssueSynopsis = string;
export type IssueSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | (string & {});
export type IssueConfidence = number;
export type IssueSeverityReasoning = string;
export type IssueRemediationSummary = string;
export type IssueFindingIds = string[];
export type IssueStatus = "CREATED" | "IN_PROGRESS" | "COMPLETED" | "FAILED" | (string & {});
export type IssuePhase = "VALIDATION" | "PRIORITIZATION" | "REMEDIATION" | (string & {});
export type IssueStatusReason = "INTERNAL_ERROR" | "REMEDIATION_FAILED" | (string & {});
export type IssueStatusMessage = string;
export type IssueEvidenceAvailability = "NONE" | "AVAILABLE" | (string & {});
export type IssuePatchDeliveryStatus =
  | "PENDING"
  | "SUCCEEDED"
  | "FAILED"
  | "SKIPPED"
  | (string & {});
export type IssuePatchDeliveryCount = number;
export type DeliveryReason =
  | "ARTIFACT_READ_FAILED"
  | "ARTIFACT_SOURCE_MISMATCH"
  | "ARTIFACT_SOURCE_MISSING"
  | "BUILD_NOT_FOUND"
  | "BUILD_READ_FAILED"
  | "BUILD_RESULT_SCOPE_MISMATCH"
  | "DELIVERY_NOT_CONFIGURED"
  | "DELIVERY_SOURCE_KIND_CHANGED"
  | "DUPLICATE_LOGICAL_REPOSITORY"
  | "DUPLICATE_OR_INVALID_REPOSITORY"
  | "ENVIRONMENT_DELETED"
  | "ENVIRONMENT_NOT_ACTIVE"
  | "ENVIRONMENT_NOT_FOUND"
  | "ENVIRONMENT_READ_FAILED"
  | "S3_ACCESS_DENIED"
  | "S3_SOURCE_PREFIX_OVERLAP"
  | "SOURCE_INTEGRATION_UNRESOLVED"
  | "SOURCE_INTEGRATION_READ_FAILED"
  | "SOURCE_INTEGRATION_INVALID"
  | "SOURCE_INTEGRATION_CHANGED"
  | "EXPORT_CREDENTIALS_MISSING"
  | "EXPORT_CREDENTIAL_EXPIRY_INVALID"
  | "EXPORT_DESTINATION_INVALID"
  | "EXPORT_EXISTING_OBJECT_MISMATCH"
  | "EXPORT_PUT_FAILED"
  | "EXPORT_RECONCILIATION_READ_FAILED"
  | "EXPORT_ROLE_ASSUMPTION_FAILED"
  | "GITHUB_ACCESS_DENIED"
  | "GITHUB_BASE_NOT_FOUND"
  | "GITHUB_BRANCH_CONFLICT"
  | "GITHUB_NOT_FOUND"
  | "GITHUB_RATE_LIMITED"
  | "GITHUB_REPOSITORY_CHANGED"
  | "GITHUB_REPOSITORY_NOT_FOUND"
  | "GITHUB_REQUEST_FAILED"
  | "GITHUB_REQUEST_REJECTED"
  | "GITHUB_RESPONSE_INVALID"
  | "GREEN_ATTEMPT_NOT_SUCCESSFUL"
  | "GREEN_COMPLETION_NOT_OBSERVED"
  | "PATCH_NOT_SELECTED"
  | "INCOMPLETE_SOURCE_REFERENCE"
  | "INVALID_ARCHIVE_DIGEST"
  | "INVALID_ARTIFACT_SOURCE"
  | "INVALID_COMPLETED_MANIFEST"
  | "INVALID_EXPORT_RECEIPT"
  | "INVALID_GITHUB_PROVENANCE"
  | "INVALID_S3_DESTINATION"
  | "INVALID_SERVICE_RECEIPT"
  | "INVALID_SOURCE_INVENTORY"
  | "INVALID_SOURCE_MANIFEST"
  | "INVALID_SOURCE_REFERENCE"
  | "ISSUE_INTEGRITY_FAILURE"
  | "ISSUE_NOT_FOUND"
  | "MANIFEST_INVENTORY_MISMATCH"
  | "MANIFEST_PROVENANCE_CHANGED"
  | "MANIFEST_REPOSITORY_SET_MISMATCH"
  | "MANIFEST_SCOPE_OR_VERSION_MISMATCH"
  | "MISSING_BUILD_RESULT"
  | "MISSING_COMPLETED_MANIFEST"
  | "MISSING_RESULT_DIGEST"
  | "MISSING_SOURCE_MANIFEST"
  | "MISSING_SOURCE_TARGET"
  | "PATCH_NOT_APPLICABLE"
  | "PATCH_STORAGE_IDENTITY_MISSING"
  | "PATCH_UNSUPPORTED"
  | "PUBLICATION_OUTCOME_UNKNOWN_AFTER_RETRY_LIMIT"
  | "PUBLISHER_DEADLINE_EXCEEDED"
  | "RESULT_COMPLETED_MANIFEST_MISMATCH"
  | "RESULT_SOURCE_BINDING_MISMATCH"
  | "SERVICE_COPY_DIGEST_MISMATCH"
  | "SERVICE_OBJECT_READ_FAILED"
  | "SERVICE_OBJECT_TOO_LARGE"
  | "SERVICE_RECEIPT_OUTSIDE_ISSUE"
  | "SOURCE_OBJECT_DIGEST_MISMATCH"
  | "SOURCE_REFERENCE_OUTSIDE_BUILD"
  | "SOURCE_TARGET_BUILD_MISMATCH"
  | "UNKNOWN_REPOSITORY"
  | "UNKNOWN_SOURCE_PROVIDER"
  | "UNSUPPORTED_ENVIRONMENT_SCHEMA"
  | "github_destination_not_enabled"
  | "patch_creation_policy_disabled"
  | "GITHUB_ACCESS_LOST"
  | "GITHUB_INSTALLATION_NOT_FOUND"
  | "GITLAB_ACCESS_DENIED"
  | "GITLAB_BASE_NOT_FOUND"
  | "GITLAB_BRANCH_CONFLICT"
  | "GITLAB_BRANCH_PROTECTED"
  | "GITLAB_NOT_FOUND"
  | "GITLAB_PROJECT_CHANGED"
  | "GITLAB_PROJECT_NOT_FOUND"
  | "GITLAB_RATE_LIMITED"
  | "GITLAB_REQUEST_FAILED"
  | "GITLAB_REQUEST_REJECTED"
  | "GITLAB_RESPONSE_INVALID"
  | "INVALID_GITLAB_PROVENANCE"
  | "gitlab_destination_not_enabled"
  | "GITHUB_BRANCH_CREATION_REFUSED"
  | (string & {});
export type IssuePatchDeliveryFailureReasons = DeliveryReason[];
export type IssuePatchDeliverySkippedReasons = DeliveryReason[];
export interface IssuePatchDelivery {
  status: IssuePatchDeliveryStatus;
  patchCount: number;
  succeededCount: number;
  failedCount: number;
  failureReasons?: DeliveryReason[] | undefined;
  skippedReasons?: DeliveryReason[] | undefined;
}
export interface GetCodeIssueOutput {
  sourceRepository?: CodeSourceRepository | undefined;
  issueId: string;
  issueArn: string;
  name: string;
  synopsis: string;
  severity?: IssueSeverity | undefined;
  confidence?: number | undefined;
  severityReasoning?: string | undefined;
  summary?: string | undefined;
  findingIds: string[];
  status: IssueStatus;
  phase?: IssuePhase | undefined;
  statusReason?: IssueStatusReason | undefined;
  statusMessage?: string | undefined;
  statusUpdatedAt: Date;
  createdAt: Date;
  updatedAt?: Date | undefined;
  evidenceAvailability?: IssueEvidenceAvailability | undefined;
  patchDelivery?: IssuePatchDelivery | undefined;
}
export type IssueArtifactId = string;
export interface GetCodeIssueArtifactInput {
  environmentId: string;
  issueId: string;
  artifactId: string;
}
export type IssueArtifactType =
  | "EVIDENCE"
  | "AGENT_COMMUNICATION"
  | "VALIDATION_EVIDENCE"
  | "REMEDIATION_PROPOSAL"
  | "DECISION"
  | "PATCH"
  | (string & {});
export type IssueArtifactMediaType = string;
export type ExploitabilityVerdict = "EXPLOITABLE" | "NOT_EXPLOITABLE" | "UNCERTAIN" | (string & {});
export type ValidationTerminalStatus =
  | "COMPLETED"
  | "FAILED"
  | "NO_SOURCE_AVAILABLE"
  | "PARTIAL"
  | (string & {});
export type AttackFlowId = string;
export type FlowVerdictValue = "CONFIRMED" | "DENIED" | "INCONCLUSIVE" | (string & {});
export type ValidationConfidence = number;
export type ArtifactCitation = string;
export type ArtifactCitations = string[];
export interface FlowVerdict {
  flowId: string;
  verdict: FlowVerdictValue;
  confidence?: number | undefined;
  evidence?: string[] | undefined;
}
export type FlowVerdicts = FlowVerdict[];
export type AttackFlowIds = string[];
export type ArtifactText = string;
export type ArtifactHttpMethod =
  | "GET"
  | "HEAD"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "OPTIONS"
  | (string & {});
export type ArtifactHeaders = { [key: string]: string | undefined };
export type ArtifactProofBody = string;
export type ExploitEffect =
  | "DATA_LEAKED"
  | "ERROR_REVEALED"
  | "BEHAVIOR_CHANGED"
  | "NO_EFFECT"
  | (string & {});
export interface ValidationExploitArtifact {
  payload: string;
  targetUrl: string;
  httpMethod: ArtifactHttpMethod;
  headers?: { [key: string]: string | undefined } | undefined;
  responseStatus?: number | undefined;
  responseSnippet?: string | undefined;
  effect: ExploitEffect;
}
export type ValidationProofMaterialText = string;
export type ValidationProofPath = string;
export interface ValidationProofMaterial {
  content: string;
  path?: string | undefined;
}
export type ValidationProofMaterials = ValidationProofMaterial[];
export type ValidationProofCommand = string;
export type ValidationProofWorkingDirectory = string;
export interface ValidationProofCode {
  proofCode: ValidationProofMaterial[];
  command?: string | undefined;
  workingDirectory?: string | undefined;
}
export type ValidationProofConsoleOutput = string;
export interface ValidationProofOutput {
  consoleOutput: string;
}
export type ValidationProofSettingText = string;
export type ValidationProofSettingItem = string;
export type ValidationProofSettingItems = string[];
export interface ValidationProofSetting {
  testBoundary: string;
  conditions: string[];
  substitutions: string[];
}
export type ValidationProofResultPath = string;
export type ValidationProofResultChange =
  | "CREATED"
  | "MODIFIED"
  | "DELETED"
  | "UNCHANGED"
  | (string & {});
export type ValidationProofResultText = string;
export interface ValidationProofResultMaterial {
  path: string;
  change: ValidationProofResultChange;
  before?: string | undefined;
  after?: string | undefined;
}
export type ValidationProofResultMaterials = ValidationProofResultMaterial[];
export interface ValidationExecutedProof {
  code: ValidationProofCode;
  output?: ValidationProofOutput | undefined;
  observedEffect?: ExploitEffect | undefined;
  setting?: ValidationProofSetting | undefined;
  resultMaterials?: ValidationProofResultMaterial[] | undefined;
}
export type ValidationProofSummary = string;
export type ValidationSourceDiagram = string;
export type ValidationDiagramNodeId = string;
export type ValidationSourcePath = string;
export type ValidationLineNumber = number;
export type ValidationSourceExcerpt = string;
export interface ValidationSourceReference {
  nodeId: string;
  path: string;
  startLine: number;
  endLine?: number | undefined;
  excerpt: string;
}
export type ValidationSourceReferences = ValidationSourceReference[];
export interface ValidationSourceAnalysis {
  summary: string;
  inferredEffect?: ExploitEffect | undefined;
  diagram?: string | undefined;
  references?: ValidationSourceReference[] | undefined;
}
export interface ReasoningStep {
  step: number;
  claim: string;
  source: string;
  confidence?: number | undefined;
}
export type ReasoningSteps = ReasoningStep[];
export interface PerFindingResult {
  findingId: string;
  exploitable: ExploitabilityVerdict;
  confidence?: number | undefined;
  flowVerdicts?: FlowVerdict[] | undefined;
  reasoningChain?: ReasoningStep[] | undefined;
  exploitArtifact?: ValidationExploitArtifact | undefined;
}
export type PerFindingResults = PerFindingResult[];
export interface ValidationEvidenceBody {
  exploitable: ExploitabilityVerdict;
  terminalStatus?: ValidationTerminalStatus | undefined;
  flowVerdicts?: FlowVerdict[] | undefined;
  attackFlowsConfirmed?: string[] | undefined;
  exploitArtifact?: ValidationExploitArtifact | undefined;
  executedProof?: ValidationExecutedProof | undefined;
  sourceAnalysis?: ValidationSourceAnalysis | undefined;
  perFindingResults?: PerFindingResult[] | undefined;
}
export type IssueArtifactProducerName = string;
export type SignalDimension =
  | "EXPLOITABILITY"
  | "BLAST_RADIUS"
  | "NETWORK_EXPOSURE"
  | "PRECONDITION"
  | "CODE_CONTEXT"
  | "LIKELIHOOD_ASSESSMENT"
  | "IMPACT_ASSESSMENT"
  | (string & {});
export type SignalStrength = "NONE" | "WEAK" | "MODERATE" | "STRONG" | (string & {});
export interface SignalConfidenceReasoning {
  summary: string;
  factors?: string[] | undefined;
}
export type SignalBand = "VERY_LOW" | "LOW" | "MODERATE" | "HIGH" | (string & {});
export interface SignalComputation {
  likelihoodBand?: SignalBand | undefined;
  impactBand?: SignalBand | undefined;
  barriers?: number | undefined;
}
export type SignalBasis =
  | "CODE"
  | "GRAPH"
  | "FINDING"
  | "INFERRED"
  | "NO_EVIDENCE_DEFAULT"
  | (string & {});
export interface SignalPrecondition {
  value?: boolean | undefined;
  basis?: SignalBasis | undefined;
  reason?: string | undefined;
  missingInfo?: string | undefined;
}
export type SignalAccessLevel = "NONE" | "ANY_AUTHENTICATED" | "PRIVILEGED" | (string & {});
export interface SignalAccessPrecondition {
  value?: SignalAccessLevel | undefined;
  basis?: SignalBasis | undefined;
  reason?: string | undefined;
  missingInfo?: string | undefined;
}
export interface SignalPreconditions {
  reachableFromAttacker?: SignalPrecondition | undefined;
  configurationNeeded?: SignalPrecondition | undefined;
  accessLevel?: SignalAccessPrecondition | undefined;
  userInteractionRequired?: SignalPrecondition | undefined;
}
export type SignalAttackerGains =
  | "EXECUTE"
  | "MODIFY_PRIVILEGED"
  | "MODIFY_DATA"
  | "MODIFY_COSMETIC"
  | "READ"
  | "NEITHER"
  | (string & {});
export interface SignalAttackerGainsDimension {
  value?: SignalAttackerGains | undefined;
  basis?: SignalBasis | undefined;
  reason?: string | undefined;
  missingInfo?: string | undefined;
}
export type SignalBlastRadius =
  | "CROSS_TENANT"
  | "OTHER_USERS_IN_TENANT"
  | "OWN_SCOPE"
  | (string & {});
export interface SignalBlastRadiusDimension {
  value?: SignalBlastRadius | undefined;
  basis?: SignalBasis | undefined;
  reason?: string | undefined;
  missingInfo?: string | undefined;
}
export type SignalTargetValue = "HIGH" | "MEDIUM" | "LOW" | (string & {});
export interface SignalTargetValueDimension {
  value?: SignalTargetValue | undefined;
  basis?: SignalBasis | undefined;
  reason?: string | undefined;
  missingInfo?: string | undefined;
}
export interface SignalImpactDimensions {
  attackerGains?: SignalAttackerGainsDimension | undefined;
  blastRadius?: SignalBlastRadiusDimension | undefined;
  targetValue?: SignalTargetValueDimension | undefined;
}
export type ValidationConfidenceTier =
  | "SOURCE_READ"
  | "STATIC_PROVEN"
  | "BUILD_PROVEN"
  | "RUNTIME_PROVEN"
  | (string & {});
export interface SignalExploitability {
  verdict?: ExploitabilityVerdict | undefined;
  reachedCrownJewels?: boolean | undefined;
  highestLayerReached?: number | undefined;
  confidenceTier?: ValidationConfidenceTier | undefined;
  scriptable?: boolean | undefined;
  sourceValidationArtifactId?: string | undefined;
}
export interface PrevalidationSignal {
  subjectRef?: string | undefined;
  dimension?: SignalDimension | undefined;
  signalStrength?: SignalStrength | undefined;
  conclusion?: string | undefined;
  producerId?: string | undefined;
  producerVersion?: string | undefined;
  confidence?: number | undefined;
  confidenceReasoning?: SignalConfidenceReasoning | undefined;
  computed?: SignalComputation | undefined;
  preconditions?: SignalPreconditions | undefined;
  impactDimensions?: SignalImpactDimensions | undefined;
  exploitability?: SignalExploitability | undefined;
}
export type PrevalidationSignals = PrevalidationSignal[];
export interface PrevalidationSignalsBody {
  producedBy?: string | undefined;
  signals?: PrevalidationSignal[] | undefined;
}
export type IssueArtifactContent = string;
export type PatchFormat = "GIT_MAILBOX_PATCH" | "GIT_BINARY_DIFF" | "GIT_DIFF" | (string & {});
export type ArtifactSha256 = string;
export interface RemediationProposalBody {
  patch: string;
  format?: PatchFormat | undefined;
  filename?: string | undefined;
  patchSha256?: string | undefined;
}
export type DeliveryStatus =
  | "PENDING"
  | "SUCCEEDED"
  | "FAILED"
  | "SKIPPED"
  | "ABANDONED"
  | (string & {});
export type EnvironmentSourceBucketName = string;
export type DeliveryObjectKey = string;
export type DeliveryVersionId = string;
export interface S3Target {
  bucket: string;
  key: string;
  version?: string | undefined;
}
export type DeliveryGitHubName = string;
export type DeliveryPullRequestNumber = number;
export interface GitHubTarget {
  owner: string;
  repository: string;
  pullRequestNumber?: number | undefined;
  headSha?: string | undefined;
}
export type CcvGitLabTargetPath = string;
export type GitLabMergeRequestUri = string;
export interface GitLabTarget {
  projectPath: string;
  mergeRequestNumber?: number | undefined;
  mergeRequestUri?: string | undefined;
  headSha?: string | undefined;
}
export type DestinationTarget =
  | { s3: S3Target; github?: undefined; gitlab?: undefined }
  | { s3?: undefined; github: GitHubTarget; gitlab?: undefined }
  | { s3?: undefined; github?: undefined; gitlab: GitLabTarget };
export type DeliveredChangeRequestState = "OPEN" | "MERGED" | "CLOSED" | (string & {});
export interface DeliveredChangeRequest {
  state: DeliveredChangeRequestState;
  mergedAt?: Date | undefined;
  closedAt?: Date | undefined;
  checkedAt: Date;
}
export interface PatchDelivery {
  status: DeliveryStatus;
  target?: DestinationTarget | undefined;
  updatedAt: Date;
  changeRequest?: DeliveredChangeRequest | undefined;
}
export interface PatchBody {
  patch: string;
  format?: PatchFormat | undefined;
  repositoryName?: string | undefined;
  patchSha256: string;
  sizeBytes: number;
  delivery?: PatchDelivery | undefined;
}
export type IssueArtifactBody =
  | {
      validationEvidence: ValidationEvidenceBody;
      prevalidationSignals?: undefined;
      remediationProposal?: undefined;
      patch?: undefined;
      raw?: undefined;
    }
  | {
      validationEvidence?: undefined;
      prevalidationSignals: PrevalidationSignalsBody;
      remediationProposal?: undefined;
      patch?: undefined;
      raw?: undefined;
    }
  | {
      validationEvidence?: undefined;
      prevalidationSignals?: undefined;
      remediationProposal: RemediationProposalBody;
      patch?: undefined;
      raw?: undefined;
    }
  | {
      validationEvidence?: undefined;
      prevalidationSignals?: undefined;
      remediationProposal?: undefined;
      patch: PatchBody;
      raw?: undefined;
    }
  | {
      validationEvidence?: undefined;
      prevalidationSignals?: undefined;
      remediationProposal?: undefined;
      patch?: undefined;
      raw: string;
    };
export interface IssueArtifactProducerSummary {
  agent: string;
}
export interface GetCodeIssueArtifactOutput {
  artifactId: string;
  artifactType: IssueArtifactType;
  mediaType: string;
  body: IssueArtifactBody;
  metadata?: any | undefined;
  producer: IssueArtifactProducerSummary;
  createdAt: Date;
}
export interface GetCodeScanInput {
  environmentId: string;
  scanRunId: string;
}
export interface CodeScanData {
  scanRunId: string;
  status: ScanStatus;
  origin: ScanOrigin;
  createdAt: Date;
  completedAt?: Date | undefined;
  failureMessage?: string | undefined;
  failureStage?: ScanFailureStage | undefined;
}
export interface GetCodeScanOutput {
  scan: CodeScanData;
}
export interface GetCollectorInput {
  collectorId: string;
}
export type ConfigRecorderArn = string;
export interface GetCollectorOutput {
  collectorId: string;
  collectorArn: string;
  type: CollectorType;
  status: CollectorStatus;
  configRecorderArn?: string | undefined;
  kubernetesClusterRoleArn?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type AwsAccountId = string;
export interface GetCollectorDataAccessAuthorizationInput {
  accountId: string;
  collectorId: string;
  environmentArn?: string | undefined;
}
export interface GetCollectorDataAccessAuthorizationOutput {}
export interface GetEnvironmentInput {
  environmentId: string;
}
export type EnvironmentStatusMessage = string;
export interface CollectorDetails {
  collectorDataAccessRoleArn?: string | undefined;
}
export interface CodeConfigurationDetails {
  collectorDetails?: CollectorDetails | undefined;
  sourceConfiguration?: EnvironmentSourceConfiguration | undefined;
  environmentConfiguration?: EnvironmentConfiguration | undefined;
  latestScan?: CodeScanSummary | undefined;
}
export interface PentestConfigurationDetails {
  awsResources?: PentestAwsResources | undefined;
  targetDomainIds?: string[] | undefined;
  updatedAt?: Date | undefined;
}
export interface EnvironmentConfigurationDetails {
  codeConfiguration?: CodeConfigurationDetails | undefined;
  pentestConfiguration?: PentestConfigurationDetails | undefined;
}
export interface GetEnvironmentOutput {
  environmentId: string;
  environmentArn: string;
  name: string;
  status: EnvironmentStatus;
  statusMessage?: string | undefined;
  statusUpdatedAt: Date;
  createdAt: Date;
  updatedAt: Date;
  configuration: EnvironmentConfigurationDetails;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface GetIntegrationInput {
  integrationId: string;
}
export type IntegrationType = "GITHUB" | "GITLAB" | "S3" | (string & {});
export interface GitHubDetails {
  organizationName?: string | undefined;
}
export type GitLabTokenRotation = "AUTOMATIC" | "NONE" | (string & {});
export interface GitLabDetails {
  instanceUrl: string;
  targetType: GitLabTargetType;
  targetPath: string;
  tokenRotation: GitLabTokenRotation;
  expiresAt?: Date | undefined;
}
export interface S3Details {
  bucket: string;
  roleArn: string;
}
export type ProviderDetails =
  | { github: GitHubDetails; gitlab?: undefined; s3?: undefined }
  | { github?: undefined; gitlab: GitLabDetails; s3?: undefined }
  | { github?: undefined; gitlab?: undefined; s3: S3Details };
export interface GetIntegrationOutput {
  integrationId: string;
  integrationArn: string;
  name: string;
  integrationType: IntegrationType;
  providerDetails: ProviderDetails;
  createdAt: Date;
  updatedAt: Date;
  kmsKeyId?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface GetPackageDecisionRequest {
  decisionId: string;
}
export interface GetPackageDecisionResponse {
  decisionId: string;
  evaluatedAt: Date;
  completedAt: Date;
  canonicalPurl: string;
  evaluatedAction: PackageAction;
  enforcementAction: PackageAction;
  enforcementMode: EnforcementMode;
  reason: DecisionReason;
}
export type ResourcePolicyTargetArn = string;
export interface GetResourcePolicyInput {
  arn: string;
}
export type ResourcePolicyDocument = redacted.Redacted<string>;
export type ResourcePolicyRevisionId = string;
export interface GetResourcePolicyOutput {
  arn: string;
  policy: redacted.Redacted<string>;
  revisionId: string;
}
export type ManagedPolicyId = string;
export interface GetSupplyChainManagedPolicyRequest {
  id: string;
}
export type ManagedPolicyArn = string;
export type ServicePrincipal = string;
export interface GetSupplyChainManagedPolicyResponse {
  id: string;
  arn: string;
  managedBy: string;
  policy: SupplyChainPolicy;
}
export interface GetSupplyChainPolicyRequest {
  id: string;
}
export interface GetSupplyChainPolicyResponse {
  id: string;
  arn: string;
  policy: SupplyChainPolicy;
  createdAt: Date;
  updatedAt: Date;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface GetSupplyChainPolicyExceptionRequest {
  id: string;
}
export interface GetSupplyChainPolicyExceptionResponse {
  id: string;
  arn: string;
  exception: SupplyChainPolicyException;
  status: ExceptionStatus;
  createdAt: Date;
  updatedAt: Date;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type VulnerabilityId = string;
export interface GetVulnerabilityRequest {
  vulnerabilityId: string;
}
export type VulnerabilitySeverity =
  | "CRITICAL"
  | "HIGH"
  | "MEDIUM"
  | "LOW"
  | "INFO"
  | "NONE"
  | "UNKNOWN"
  | (string & {});
export type VulnerabilityAnalysisState =
  | "RESOLVED"
  | "RESOLVED_WITH_PEDIGREE"
  | "EXPLOITABLE"
  | "IN_TRIAGE"
  | "FALSE_POSITIVE"
  | "NOT_AFFECTED"
  | (string & {});
export type VulnerabilityDescription = string;
export type CweNumber = number;
export type CweList = number[];
export type AdvisoryUrl = string;
export type AdvisoryUrlList = string[];
export interface GetVulnerabilityResponse {
  id: string;
  malicious?: boolean | undefined;
  severity?: VulnerabilitySeverity | undefined;
  analysisState?: VulnerabilityAnalysisState | undefined;
  description?: string | undefined;
  cwes?: number[] | undefined;
  advisoryUrls?: string[] | undefined;
}
export type MaxResults = number;
export type NextToken = string;
export interface ListAssociatedCollectorsInput {
  environmentId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type AssociatedCollectors = AssociatedCollector[];
export interface ListAssociatedCollectorsOutput {
  associatedCollectors: AssociatedCollector[];
  nextToken?: string | undefined;
}
export interface ListAssociatedEnvironmentsInput {
  collectorId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface AssociatedEnvironment {
  environmentId: string;
  environmentArn: string;
  name: string;
  status: EnvironmentStatus;
  createdAt: Date;
}
export type AssociatedEnvironments = AssociatedEnvironment[];
export interface ListAssociatedEnvironmentsOutput {
  associatedEnvironments: AssociatedEnvironment[];
  nextToken?: string | undefined;
}
export interface ListCodeFindingsInput {
  environmentId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface FindingSummary {
  findingId: string;
  findingArn: string;
  environmentId: string;
  source: string;
  sourceFindingId: string;
  reportedAt: Date;
  status: FindingStatus;
  statusUpdatedAt: Date;
  createdAt: Date;
  scanRunId?: string | undefined;
  statusMessage?: string | undefined;
  discardReason?: FindingDiscardReason | undefined;
  discardReasoning?: string | undefined;
  duplicateOfIssueId?: string | undefined;
  createdIssueId?: string | undefined;
  completedAt?: Date | undefined;
  sourceRepository?: CodeSourceRepository | undefined;
  type: FindingType;
  title: string;
  severity: FindingSeverityId;
  category?: string | undefined;
  filePath?: string | undefined;
  notPursuedReason?: NotPursuedReason | undefined;
}
export type CodeFindingSummaries = FindingSummary[];
export interface ListCodeFindingsOutput {
  items: FindingSummary[];
  nextToken?: string | undefined;
}
export interface ListCodeIssueArtifactsInput {
  environmentId: string;
  issueId: string;
  artifactType?: IssueArtifactType | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface IssueArtifactItem {
  artifactId: string;
  artifactType: IssueArtifactType;
  mediaType: string;
  producer: IssueArtifactProducerSummary;
  contentSizeBytes: number;
  createdAt: Date;
}
export type CodeIssueArtifactItems = IssueArtifactItem[];
export interface ListCodeIssueArtifactsOutput {
  items: IssueArtifactItem[];
  nextToken?: string | undefined;
}
export interface ListCodeIssuesInput {
  environmentId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface IssueSummary {
  sourceRepository?: CodeSourceRepository | undefined;
  issueId: string;
  issueArn: string;
  name: string;
  severity?: IssueSeverity | undefined;
  confidence?: number | undefined;
  status: IssueStatus;
  phase?: IssuePhase | undefined;
  statusReason?: IssueStatusReason | undefined;
  statusMessage?: string | undefined;
  statusUpdatedAt: Date;
  createdAt: Date;
  updatedAt?: Date | undefined;
}
export type CodeIssueSummaries = IssueSummary[];
export interface ListCodeIssuesOutput {
  items: IssueSummary[];
  nextToken?: string | undefined;
}
export interface ListCodeScansInput {
  environmentId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type CodeScanSummaries = CodeScanSummary[];
export interface ListCodeScansOutput {
  scans: CodeScanSummary[];
  nextToken?: string | undefined;
}
export interface ListCollectorsInput {}
export interface CollectorSummary {
  collectorId: string;
  collectorArn: string;
  type: CollectorType;
  status: CollectorStatus;
  createdAt: Date;
}
export type CollectorSummaries = CollectorSummary[];
export interface ListCollectorsOutput {
  items: CollectorSummary[];
}
export interface ListDecisionEvidenceRequest {
  decisionId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type VulnerabilityIdList = string[];
export interface MandatoryBaselineEvidence {
  baselineArn: string;
  vulnerabilityIds?: string[] | undefined;
}
export interface PolicyRuleMatchEvidence {
  policyArn: string;
  ruleId: string;
  enforcementMode: EnforcementMode;
}
export interface PolicyExceptionEvidence {
  exceptionArn: string;
  policyArn: string;
  ruleIds: string[];
}
export type DecisionEvidence =
  | {
      mandatoryBaseline: MandatoryBaselineEvidence;
      policyRuleMatch?: undefined;
      policyException?: undefined;
    }
  | {
      mandatoryBaseline?: undefined;
      policyRuleMatch: PolicyRuleMatchEvidence;
      policyException?: undefined;
    }
  | {
      mandatoryBaseline?: undefined;
      policyRuleMatch?: undefined;
      policyException: PolicyExceptionEvidence;
    };
export type DecisionEvidencePage = DecisionEvidence[];
export interface ListDecisionEvidenceResponse {
  evidence: DecisionEvidence[];
  nextToken?: string | undefined;
}
export interface ListEnvironmentsInput {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface EnvironmentListEntry {
  environmentId: string;
  environmentArn: string;
  name: string;
  status: EnvironmentStatus;
  createdAt: Date;
}
export type EnvironmentListEntries = EnvironmentListEntry[];
export interface ListEnvironmentsOutput {
  items: EnvironmentListEntry[];
  nextToken?: string | undefined;
}
export interface ListIntegrationsInput {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface IntegrationSummary {
  integrationId: string;
  integrationArn: string;
  name: string;
  integrationType: IntegrationType;
  providerDetails: ProviderDetails;
  createdAt: Date;
  updatedAt: Date;
  kmsKeyId?: string | undefined;
}
export type IntegrationSummaries = IntegrationSummary[];
export interface ListIntegrationsOutput {
  items: IntegrationSummary[];
  nextToken?: string | undefined;
}
export interface ListPackageDecisionsRequest {
  completedAfter?: Date | undefined;
  completedBefore?: Date | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface PackageDecisionSummary {
  decisionId: string;
  evaluatedAt: Date;
  completedAt: Date;
  canonicalPurl: string;
  evaluatedAction: PackageAction;
  enforcementAction: PackageAction;
  enforcementMode: EnforcementMode;
  reason: DecisionReason;
}
export type PackageDecisionSummaryList = PackageDecisionSummary[];
export interface ListPackageDecisionsResponse {
  decisions: PackageDecisionSummary[];
  nextToken?: string | undefined;
}
export interface ListPentestActorMessagesInput {
  environmentId: string;
  pentestId: string;
  actorIdentifier: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type SensitiveMessageSender = redacted.Redacted<string>;
export type SensitiveMessageSubject = redacted.Redacted<string>;
export type SensitiveMessageBody = redacted.Redacted<string>;
export interface PentestActorMessage {
  sender?: redacted.Redacted<string> | undefined;
  subject?: redacted.Redacted<string> | undefined;
  body?: redacted.Redacted<string> | undefined;
  receivedAt?: Date | undefined;
}
export type PentestActorMessageList = PentestActorMessage[];
export interface ListPentestActorMessagesOutput {
  messages?: PentestActorMessage[] | undefined;
  nextToken?: string | undefined;
}
export interface ListPentestDiscoveredEndpointsInput {
  maxResults?: number | undefined;
  pentestJobId: string;
  environmentId: string;
  prefix?: string | undefined;
  nextToken?: string | undefined;
}
export type SensitiveEndpointEvidence = redacted.Redacted<string>;
export interface PentestDiscoveredEndpoint {
  uri: string;
  pentestJobId: string;
  taskId: string;
  environmentId: string;
  evidence?: redacted.Redacted<string> | undefined;
  operation?: string | undefined;
  description?: string | undefined;
}
export type PentestDiscoveredEndpointList = PentestDiscoveredEndpoint[];
export interface ListPentestDiscoveredEndpointsOutput {
  discoveredEndpoints?: PentestDiscoveredEndpoint[] | undefined;
  nextToken?: string | undefined;
}
export interface ListPentestFindingsInput {
  maxResults?: number | undefined;
  pentestJobId?: string | undefined;
  environmentId: string;
  nextToken?: string | undefined;
  riskLevel?: PentestRiskLevel | undefined;
  status?: PentestFindingStatus | undefined;
  confidence?: PentestConfidenceLevel | undefined;
  name?: string | undefined;
  riskType?: string | undefined;
}
export interface PentestFindingSummary {
  findingId: string;
  environmentId: string;
  pentestId?: string | undefined;
  pentestJobId?: string | undefined;
  name?: string | undefined;
  status?: PentestFindingStatus | undefined;
  riskType?: string | undefined;
  riskLevel?: PentestRiskLevel | undefined;
  confidence?: PentestConfidenceLevel | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  validationStatus?: PentestFindingValidationStatus | undefined;
}
export type PentestFindingSummaryList = PentestFindingSummary[];
export interface ListPentestFindingsOutput {
  findingsSummaries?: PentestFindingSummary[] | undefined;
  nextToken?: string | undefined;
}
export type PentestIntegrationId = string;
export type PentestResourceType = "CODE_REPOSITORY" | (string & {});
export interface ListPentestIntegratedResourcesInput {
  environmentId: string;
  integrationId?: string | undefined;
  resourceType?: PentestResourceType | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type ProviderResourceName = string;
export type PentestGitHubOwner = string;
export type PentestGitHubBranch = string;
export type PentestInstanceUrl = string;
export type PentestRepositoryAccessType = "PRIVATE" | "PUBLIC" | (string & {});
export interface PentestGitHubRepositoryMetadata {
  name: string;
  providerResourceId: string;
  owner: string;
  reference?: string | undefined;
  instanceUrl?: string | undefined;
  accessType?: PentestRepositoryAccessType | undefined;
}
export type PentestGitLabNamespace = string;
export type PentestGitLabBranch = string;
export interface PentestGitLabRepositoryMetadata {
  name: string;
  providerResourceId: string;
  namespace: string;
  reference?: string | undefined;
  instanceUrl?: string | undefined;
  accessType?: PentestRepositoryAccessType | undefined;
}
export type PentestIntegratedResourceMetadata =
  | { githubRepository: PentestGitHubRepositoryMetadata; gitlabRepository?: undefined }
  | { githubRepository?: undefined; gitlabRepository: PentestGitLabRepositoryMetadata };
export interface PentestGitHubResourceCapabilities {
  remediateCode?: boolean | undefined;
}
export interface PentestGitLabResourceCapabilities {
  remediateCode?: boolean | undefined;
}
export type PentestProviderResourceCapabilities =
  | { github: PentestGitHubResourceCapabilities; gitlab?: undefined }
  | { github?: undefined; gitlab: PentestGitLabResourceCapabilities };
export interface PentestIntegratedResourceSummary {
  integrationId: string;
  resource: PentestIntegratedResourceMetadata;
  capabilities?: PentestProviderResourceCapabilities | undefined;
}
export type PentestIntegratedResourceSummaryList = PentestIntegratedResourceSummary[];
export interface ListPentestIntegratedResourcesOutput {
  integratedResourceSummaries: PentestIntegratedResourceSummary[];
  nextToken?: string | undefined;
}
export interface ListPentestJobsInput {
  maxResults?: number | undefined;
  pentestId: string;
  environmentId: string;
  nextToken?: string | undefined;
  jobType?: PentestJobType | undefined;
}
export interface PentestJobSummary {
  pentestJobId: string;
  pentestId: string;
  title?: string | undefined;
  status?: PentestJobStatus | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  jobType?: PentestJobType | undefined;
}
export type PentestJobSummaryList = PentestJobSummary[];
export interface ListPentestJobsOutput {
  pentestJobSummaries?: PentestJobSummary[] | undefined;
  nextToken?: string | undefined;
}
export interface ListPentestJobTasksInput {
  environmentId: string;
  maxResults?: number | undefined;
  pentestJobId: string;
  stepName?: PentestStepName | undefined;
  categoryName?: string | undefined;
  nextToken?: string | undefined;
}
export interface PentestTaskSummary {
  taskId: string;
  pentestId?: string | undefined;
  pentestJobId?: string | undefined;
  environmentId?: string | undefined;
  title?: string | undefined;
  riskType?: PentestRiskType | undefined;
  executionStatus?: PentestTaskExecutionStatus | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  taskHours?: number | undefined;
}
export type PentestTaskSummaryList = PentestTaskSummary[];
export interface ListPentestJobTasksOutput {
  taskSummaries?: PentestTaskSummary[] | undefined;
  nextToken?: string | undefined;
}
export interface ListPentestsInput {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  environmentId: string;
}
export interface PentestSummary {
  pentestId: string;
  environmentId: string;
  title: string;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type PentestSummaryList = PentestSummary[];
export interface ListPentestsOutput {
  pentestSummaries?: PentestSummary[] | undefined;
  nextToken?: string | undefined;
}
export interface ListPentestThreatModelRunsInput {
  pentestId: string;
  environmentId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface PentestThreatModelRunSummary {
  pentestThreatModelRunId: string;
  pentestId: string;
  environmentId?: string | undefined;
  title?: string | undefined;
  status?: PentestJobStatus | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type PentestThreatModelRunSummaryList = PentestThreatModelRunSummary[];
export interface ListPentestThreatModelRunsOutput {
  pentestThreatModelRunSummaries: PentestThreatModelRunSummary[];
  nextToken?: string | undefined;
}
export interface ListPentestThreatsInput {
  pentestThreatModelRunId: string;
  environmentId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface PentestThreatSummary {
  threatId?: string | undefined;
  pentestThreatModelRunId?: string | undefined;
  title?: string | undefined;
  statement?: redacted.Redacted<string> | undefined;
  severity?: PentestThreatSeverity | undefined;
  status?: PentestThreatStatus | undefined;
  stride?: StrideCategory[] | undefined;
  createdBy?: PentestThreatActor | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type PentestThreatSummaryList = PentestThreatSummary[];
export interface ListPentestThreatsOutput {
  threats: PentestThreatSummary[];
  nextToken?: string | undefined;
}
export type SupplyChainPolicyType = "CUSTOMER_MANAGED" | "SERVICE_MANAGED" | (string & {});
export interface ListSupplyChainPoliciesRequest {
  policyType?: SupplyChainPolicyType | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface PolicySummary {
  id: string;
  policyType: SupplyChainPolicyType;
  arn: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}
export interface ManagedPolicySummary {
  id: string;
  policyType: SupplyChainPolicyType;
  arn: string;
  managedBy: string;
  name: string;
}
export type PolicyListEntry =
  | { policy: PolicySummary; managedPolicy?: undefined }
  | { policy?: undefined; managedPolicy: ManagedPolicySummary };
export type PolicyList = PolicyListEntry[];
export interface ListSupplyChainPoliciesResponse {
  policies: PolicyListEntry[];
  nextToken?: string | undefined;
}
export interface ListSupplyChainPolicyExceptionsRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface PolicyExceptionSummary {
  id: string;
  arn: string;
  name: string;
  policyArn: string;
  ruleIds: string[];
  status: ExceptionStatus;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}
export type PolicyExceptionSummaryList = PolicyExceptionSummary[];
export interface ListSupplyChainPolicyExceptionsResponse {
  exceptions: PolicyExceptionSummary[];
  nextToken?: string | undefined;
}
export type TaggableResourceArn = string;
export interface ListTagsForResourceInput {
  resourceArn: string;
}
export interface ListTagsForResourceOutput {
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface ListTargetDomainsInput {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface TargetDomainSummary {
  targetDomainId: string;
  domainName: string;
  verificationStatus?: TargetDomainStatus | undefined;
}
export type TargetDomainSummaryList = TargetDomainSummary[];
export interface ListTargetDomainsOutput {
  targetDomainSummaries?: TargetDomainSummary[] | undefined;
  nextToken?: string | undefined;
}
export type ResourcePolicyInputDocument = redacted.Redacted<string>;
export interface PutResourcePolicyInput {
  arn: string;
  policy?: redacted.Redacted<string> | undefined;
  expectedRevisionId?: string | undefined;
}
export interface PutResourcePolicyOutput {
  arn: string;
  policy: redacted.Redacted<string>;
  revisionId: string;
}
export type IntegrationAuthorizationProviderType = "GITHUB" | (string & {});
export interface StartIntegrationAuthorizationInput {
  providerType: IntegrationAuthorizationProviderType;
  name?: string | undefined;
}
export type OAuthCodeChallenge = string;
export type OAuthCodeChallengeMethod = "S256" | (string & {});
export interface StartIntegrationAuthorizationOutput {
  state: redacted.Redacted<string>;
  codeChallenge: string;
  codeChallengeMethod: OAuthCodeChallengeMethod;
  expiresAt: Date;
}
export interface StartPentestCodeRemediationInput {
  environmentId: string;
  pentestJobId: string;
  findingIds: string[];
}
export interface StartPentestCodeRemediationOutput {}
export interface StartPentestJobInput {
  environmentId: string;
  pentestId: string;
  jobType?: PentestJobType | undefined;
  selectedFindingIds?: string[] | undefined;
}
export interface StartPentestJobOutput {
  title?: string | undefined;
  status?: PentestJobStatus | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  pentestId?: string | undefined;
  pentestJobId?: string | undefined;
  environmentId?: string | undefined;
}
export interface StartPentestThreatModelRunInput {
  environmentId: string;
  pentestId: string;
}
export interface StartPentestThreatModelRunOutput {
  pentestThreatModelRunId: string;
  pentestId?: string | undefined;
  environmentId?: string | undefined;
  title?: string | undefined;
  status?: PentestJobStatus | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export interface StopPentestJobInput {
  environmentId: string;
  pentestJobId: string;
}
export interface StopPentestJobOutput {}
export interface StopPentestThreatModelRunInput {
  environmentId: string;
  pentestThreatModelRunId: string;
}
export interface StopPentestThreatModelRunOutput {}
export interface TagResourceInput {
  resourceArn: string;
  tags: { [key: string]: string | undefined };
}
export interface TagResourceOutput {}
export type TagKeyList = string[];
export interface UntagResourceInput {
  resourceArn: string;
  tagKeys: string[];
}
export interface UntagResourceOutput {}
export type CollectorName = string;
export interface RemoveKubernetesClusterRole {}
export type KubernetesClusterRoleUpdate =
  | { set: KubernetesClusterRoleConfiguration; remove?: undefined }
  | { set?: undefined; remove: RemoveKubernetesClusterRole };
export interface UpdateCollectorInput {
  collectorId: string;
  name?: string | undefined;
  kubernetesClusterRole?: KubernetesClusterRoleUpdate | undefined;
}
export interface UpdateCollectorOutput {
  collectorId: string;
  collectorArn: string;
  type: CollectorType;
  status: CollectorStatus;
  configRecorderArn?: string | undefined;
  kubernetesClusterRoleArn?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export interface UpdateCodeConfiguration {
  sourceConfiguration?: EnvironmentSourceConfiguration | undefined;
  environmentConfiguration?: EnvironmentConfiguration | undefined;
}
export interface UpdateEnvironmentConfiguration {
  codeConfiguration?: UpdateCodeConfiguration | undefined;
  pentestConfiguration?: PentestConfigurationInput | undefined;
}
export interface UpdateEnvironmentInput {
  environmentId: string;
  name?: string | undefined;
  configuration?: UpdateEnvironmentConfiguration | undefined;
}
export interface UpdateEnvironmentOutput {
  environmentId: string;
  environmentArn: string;
  name: string;
  status: EnvironmentStatus;
  statusMessage?: string | undefined;
  statusUpdatedAt: Date;
  createdAt: Date;
  configuration: EnvironmentConfigurationDetails;
}
export interface UpdateS3Configuration {
  roleArn: string;
  externalId?: redacted.Redacted<string> | undefined;
}
export type UpdateProviderConfiguration = { s3: UpdateS3Configuration };
export interface UpdateIntegrationInput {
  integrationId: string;
  providerConfiguration: UpdateProviderConfiguration;
}
export interface UpdateIntegrationOutput {
  integrationId: string;
  integrationArn: string;
  name: string;
  integrationType: IntegrationType;
  providerDetails: ProviderDetails;
  createdAt: Date;
  updatedAt: Date;
}
export interface UpdatePentestInput {
  pentestId: string;
  title?: string | undefined;
  assets?: PentestAssets | undefined;
  excludeRiskTypes?: PentestRiskType[] | undefined;
  serviceRole?: string | undefined;
  logConfig?: PentestCloudWatchLog | undefined;
  environmentId: string;
  networkTrafficConfig?: PentestNetworkTrafficConfig | undefined;
  codeRemediationStrategy?: PentestCodeRemediationStrategy | undefined;
  threatModelingStrategy?: PentestThreatModelingStrategy | undefined;
  cleanUpStrategy?: PentestCleanUpStrategy | undefined;
  disableManagedSkills?: PentestSkillType[] | undefined;
  vpcConfig?: PentestVpcConfig | undefined;
  maxTaskHours?: number | undefined;
}
export interface UpdatePentestOutput {
  pentestId: string;
  title?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  assets?: PentestAssets | undefined;
  excludeRiskTypes?: PentestRiskType[] | undefined;
  logConfig?: PentestCloudWatchLog | undefined;
  environmentId?: string | undefined;
  serviceRole?: string | undefined;
  cleanUpStrategy?: PentestCleanUpStrategy | undefined;
  maxTaskHours?: number | undefined;
}
export interface UpdatePentestFindingInput {
  findingId: string;
  environmentId: string;
  riskLevel?: PentestRiskLevel | undefined;
  status?: PentestFindingStatus | undefined;
  customerNote?: redacted.Redacted<string> | undefined;
  name?: string | undefined;
  description?: redacted.Redacted<string> | undefined;
  riskType?: string | undefined;
  riskScore?: string | undefined;
  attackScript?: redacted.Redacted<string> | undefined;
  reasoning?: redacted.Redacted<string> | undefined;
}
export interface UpdatePentestFindingOutput {}
export interface PentestGitHubRepositoryResource {
  name: string;
  providerResourceId?: string | undefined;
  owner: string;
}
export interface PentestGitLabRepositoryResource {
  name: string;
  providerResourceId?: string | undefined;
  namespace: string;
}
export type PentestIntegratedResource =
  | { githubRepository: PentestGitHubRepositoryResource; gitlabRepository?: undefined }
  | { githubRepository?: undefined; gitlabRepository: PentestGitLabRepositoryResource };
export interface PentestIntegratedResourceInputItem {
  resource: PentestIntegratedResource;
  capabilities?: PentestProviderResourceCapabilities | undefined;
}
export type PentestIntegratedResourceInputItemList = PentestIntegratedResourceInputItem[];
export interface UpdatePentestIntegratedResourcesInput {
  environmentId: string;
  integrationId: string;
  items: PentestIntegratedResourceInputItem[];
}
export interface UpdatePentestIntegratedResourcesOutput {}
export interface UpdateSupplyChainPolicyRequest {
  id: string;
  policy: SupplyChainPolicy;
}
export interface UpdateSupplyChainPolicyResponse {
  id: string;
  arn: string;
  policy: SupplyChainPolicy;
  createdAt: Date;
  updatedAt: Date;
}
export interface UpdateSupplyChainPolicyExceptionRequest {
  id: string;
  exception: SupplyChainPolicyException;
}
export interface UpdateSupplyChainPolicyExceptionResponse {
  id: string;
  arn: string;
  exception: SupplyChainPolicyException;
  status: ExceptionStatus;
  createdAt: Date;
  updatedAt: Date;
}
export interface UpdateTargetDomainInput {
  targetDomainId: string;
  verificationMethod: DomainVerificationMethod;
}
export interface UpdateTargetDomainOutput {
  targetDomainId: string;
  domainName: string;
  verificationStatus: TargetDomainStatus;
  verificationStatusReason?: string | undefined;
  verificationDetails?: TargetDomainVerificationDetails | undefined;
  createdAt?: Date | undefined;
  verifiedAt?: Date | undefined;
}
export interface VerifyTargetDomainInput {
  targetDomainId: string;
}
export interface VerifyTargetDomainOutput {
  targetDomainId?: string | undefined;
  domainName?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  verifiedAt?: Date | undefined;
  status?: TargetDomainStatus | undefined;
  verificationStatusReason?: string | undefined;
}
export interface ValidationExceptionField {
  path: string;
  message: string;
}
export type ValidationExceptionFieldList = ValidationExceptionField[];
export type AssociateCollectorError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates one Collector with this Environment and configures the customer role Continuum uses to authorize access to associated Collector data. The caller must have permission on the Environment and permission to pass the role. Continuum assumes the supplied role and calls GetCollectorDataAccessAuthorization on the requested Collector; only a successful authorization response permits the association. The caller does not need Collector data-access permission. The Environment retains its other Collector associations. Calling again with an existing association is safe and does not create a duplicate.
 */
export const associateCollector: API.OperationMethod<
  AssociateCollectorInput & RegionInput,
  AssociateCollectorOutput,
  AssociateCollectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2720, __c85, 0) as any as S.Schema<AssociateCollectorInput>,
  output: __S(2721, __c85, 1) as any as S.Schema<AssociateCollectorOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateCollector",
  telemetry: TELEMETRY,
  span: "AssociateCollector",
}));

export type BatchDeletePentestsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes multiple penetration tests in a single request.
 */
export const batchDeletePentests: API.OperationMethod<
  BatchDeletePentestsInput & RegionInput,
  BatchDeletePentestsOutput,
  BatchDeletePentestsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3104, __c97, 0) as any as S.Schema<BatchDeletePentestsInput>,
  output: __S(3107, __c97, 3) as any as S.Schema<BatchDeletePentestsOutput>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchDeletePentests",
  telemetry: TELEMETRY,
  span: "BatchDeletePentests",
}));

export type BatchGetPentestFindingsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves multiple security testing findings in a single request.
 */
export const batchGetPentestFindings: API.OperationMethod<
  BatchGetPentestFindingsInput & RegionInput,
  BatchGetPentestFindingsOutput,
  BatchGetPentestFindingsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3712, __c116, 0) as any as S.Schema<BatchGetPentestFindingsInput>,
  output: __S(3719, __c116, 7) as any as S.Schema<BatchGetPentestFindingsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetPentestFindings",
  telemetry: TELEMETRY,
  span: "BatchGetPentestFindings",
}));

export type BatchGetPentestJobsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves multiple security testing jobs in a single request.
 */
export const batchGetPentestJobs: API.OperationMethod<
  BatchGetPentestJobsInput & RegionInput,
  BatchGetPentestJobsOutput,
  BatchGetPentestJobsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<BatchGetPentestJobsInput>,
  output: __S(7, __c0, 7) as any as S.Schema<BatchGetPentestJobsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetPentestJobs",
  telemetry: TELEMETRY,
  span: "BatchGetPentestJobs",
}));

export type BatchGetPentestJobTasksError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves multiple security testing tasks for a pentest job in a single request.
 */
export const batchGetPentestJobTasks: API.OperationMethod<
  BatchGetPentestJobTasksInput & RegionInput,
  BatchGetPentestJobTasksOutput,
  BatchGetPentestJobTasksError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c2, 0) as any as S.Schema<BatchGetPentestJobTasksInput>,
  output: __S(70, __c2, 6) as any as S.Schema<BatchGetPentestJobTasksOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetPentestJobTasks",
  telemetry: TELEMETRY,
  span: "BatchGetPentestJobTasks",
}));

export type BatchGetPentestsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves multiple penetration tests in a single request.
 */
export const batchGetPentests: API.OperationMethod<
  BatchGetPentestsInput & RegionInput,
  BatchGetPentestsOutput,
  BatchGetPentestsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c3, 0) as any as S.Schema<BatchGetPentestsInput>,
  output: __S(97, __c3, 1) as any as S.Schema<BatchGetPentestsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetPentests",
  telemetry: TELEMETRY,
  span: "BatchGetPentests",
}));

export type BatchGetPentestThreatModelRunsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves details for one or more pentest threat model runs.
 */
export const batchGetPentestThreatModelRuns: API.OperationMethod<
  BatchGetPentestThreatModelRunsInput & RegionInput,
  BatchGetPentestThreatModelRunsOutput,
  BatchGetPentestThreatModelRunsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c4, 0) as any as S.Schema<BatchGetPentestThreatModelRunsInput>,
  output: __S(131, __c4, 3) as any as S.Schema<BatchGetPentestThreatModelRunsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetPentestThreatModelRuns",
  telemetry: TELEMETRY,
  span: "BatchGetPentestThreatModelRuns",
}));

export type BatchGetPentestThreatsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves details for one or more threats.
 */
export const batchGetPentestThreats: API.OperationMethod<
  BatchGetPentestThreatsInput & RegionInput,
  BatchGetPentestThreatsOutput,
  BatchGetPentestThreatsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c5, 0) as any as S.Schema<BatchGetPentestThreatsInput>,
  output: __S(167, __c5, 7) as any as S.Schema<BatchGetPentestThreatsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetPentestThreats",
  telemetry: TELEMETRY,
  span: "BatchGetPentestThreats",
}));

export type BatchGetTargetDomainsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves multiple target domains in a single request.
 */
export const batchGetTargetDomains: API.OperationMethod<
  BatchGetTargetDomainsInput & RegionInput,
  BatchGetTargetDomainsOutput,
  BatchGetTargetDomainsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c6, 0) as any as S.Schema<BatchGetTargetDomainsInput>,
  output: __S(195, __c6, 3) as any as S.Schema<BatchGetTargetDomainsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetTargetDomains",
  telemetry: TELEMETRY,
  span: "BatchGetTargetDomains",
}));

export type CreateCodeFindingError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Ingests a customer-supplied security finding into an environment. Continuum validates the document synchronously against the required overlay fields for the declared format; invalid documents are rejected with a ValidationException. The maximum accepted document size is 256 KB. The environment must have a source configured, and the finding must identify a code location so Continuum can tie it to a repository in the environment's build. Continuum assigns a findingId and stores the verbatim document. When no successful build yet contains the finding's repository, the finding stays SUBMITTED until the next successful build; if that build does not contain it either, the finding is DISCARDED with discardReason SOURCE_REPO_NOT_FOUND.
 */
export const createCodeFinding: API.OperationMethod<
  CreateCodeFindingInput & RegionInput,
  CreateCodeFindingOutput,
  CreateCodeFindingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c8, 0) as any as S.Schema<CreateCodeFindingInput>,
  output: __S(257, __c8, 1) as any as S.Schema<CreateCodeFindingOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCodeFinding",
  telemetry: TELEMETRY,
  span: "CreateCodeFinding",
}));

export type CreateCodeScanError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an explicit scan request for one environment. CP creates durable work before any queue delivery occurs.
 *
 * Retrying a request that succeeded, with the same clientToken on the same environment, returns the original scan instead of starting another one. Token handling is not yet atomic: requests with the same token that run at the same time, or a retry after a request that failed partway through, can leave an additional scan, which may end in the FAILED state with a message that it was superseded. Deleting the environment makes its tokens unusable; a later request with one of them returns ResourceNotFoundException.
 *
 * Each environment can have a limited number of scans in progress at the same time. Once that limit is enforced, a request that would exceed it returns ServiceQuotaExceededException; wait for a scan to finish (ListCodeScans shows each scan's status), then retry.
 */
export const createCodeScan: API.OperationMethod<
  CreateCodeScanInput & RegionInput,
  CreateCodeScanOutput,
  CreateCodeScanError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c9, 0) as any as S.Schema<CreateCodeScanInput>,
  output: __S(320, __c10, 0) as any as S.Schema<CreateCodeScanOutput>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCodeScan",
  telemetry: TELEMETRY,
  span: "CreateCodeScan",
}));

export type CreateCollectorError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates the Collector for the caller's account. Provisions an AWS Config service-linked recorder using the caller's federated access session and begins recording infrastructure changes.
 */
export const createCollector: API.OperationMethod<
  CreateCollectorInput & RegionInput,
  CreateCollectorOutput,
  CreateCollectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c12, 0) as any as S.Schema<CreateCollectorInput>,
  output: __S(385, __c12, 1) as any as S.Schema<CreateCollectorOutput>,
  errors: [ConflictException, ServiceQuotaExceededException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCollector",
  telemetry: TELEMETRY,
  span: "CreateCollector",
}));

export type CreateEnvironmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an environment and starts its validation and any requested provisioning. Storage provisioning and dependency checks may continue after the initial 201 response; use GetEnvironment to observe completion.
 */
export const createEnvironment: API.OperationMethod<
  CreateEnvironmentInput & RegionInput,
  CreateEnvironmentOutput,
  CreateEnvironmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c15, 0) as any as S.Schema<CreateEnvironmentInput>,
  output: __S(481, __c15, 1) as any as S.Schema<CreateEnvironmentOutput>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateEnvironment",
  telemetry: TELEMETRY,
  span: "CreateEnvironment",
}));

export type CreateIntegrationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new integration with an external source provider. Repeating an identical request with the same clientToken returns the original integrationId, integrationArn, and createdAt. Token records are retained for eight hours after success or terminal failure, including after the integration is deleted; replaying a deleted integration's token does not recreate it. An identical request with a retained terminal failure returns the recorded error.
 *
 * Reusing a token with different parameters returns ValidationException. A fresh token starts a new create attempt; if the name is already owned by another integration, ConflictException includes that integration's identifier. An attempt still in progress may return ThrottlingException with retryAfterSeconds set to 1; retry with the same token and identical parameters.
 *
 * GitHub authorization codes are single use. Retry an unresolved attempt with its original token and unchanged parameters first. If the service reports a terminal failure, an expired attempt, or a successful token exchange whose integration could not be saved, restart GitHub authorization with a fresh token and authorization code. The service does not checkpoint provider results for recovery by another request.
 */
export const createIntegration: API.OperationMethod<
  CreateIntegrationInput & RegionInput,
  CreateIntegrationOutput,
  CreateIntegrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(581, __c18, 5) as any as S.Schema<CreateIntegrationInput>,
  output: __S(582, __c18, 6) as any as S.Schema<CreateIntegrationOutput>,
  errors: [ConflictException, ServiceQuotaExceededException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateIntegration",
  telemetry: TELEMETRY,
  span: "CreateIntegration",
}));

export type CreatePackageDecisionError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Evaluates one package against the service-managed malicious-package baseline and the calling account's policies, and records an immutable decision. Call it before installing a package to learn whether to allow or deny it.
 */
export const createPackageDecision: API.OperationMethod<
  CreatePackageDecisionRequest & RegionInput,
  CreatePackageDecisionResponse,
  CreatePackageDecisionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c19, 0) as any as S.Schema<CreatePackageDecisionRequest>,
  output: __S(609, __c19, 1) as any as S.Schema<CreatePackageDecisionResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePackageDecision",
  endpointHostPrefix: "data-",
  telemetry: TELEMETRY,
  span: "CreatePackageDecision",
}));

export type CreatePentestError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new penetration test configuration.
 */
export const createPentest: API.OperationMethod<
  CreatePentestInput & RegionInput,
  CreatePentestOutput,
  CreatePentestError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(640, __c20, 0) as any as S.Schema<CreatePentestInput>,
  output: __S(641, __c20, 1) as any as S.Schema<CreatePentestOutput>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePentest",
  telemetry: TELEMETRY,
  span: "CreatePentest",
}));

export type CreateSupplyChainPolicyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a Supply Chain policy in the calling account and Region. A policy holds up to five deny rules, which CreatePackageDecision evaluates for every package.
 */
export const createSupplyChainPolicy: API.OperationMethod<
  CreateSupplyChainPolicyRequest & RegionInput,
  CreateSupplyChainPolicyResponse,
  CreateSupplyChainPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(672, __c21, 0) as any as S.Schema<CreateSupplyChainPolicyRequest>,
  output: __S(768, __c24, 0) as any as S.Schema<CreateSupplyChainPolicyResponse>,
  errors: [ConflictException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateSupplyChainPolicy",
  telemetry: TELEMETRY,
  span: "CreateSupplyChainPolicy",
}));

export type CreateSupplyChainPolicyExceptionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a policy exception that suppresses specific rules of one policy, customer-managed or service-managed, for packages that match a package identity, until the exception expires. An exception never produces an allow decision on its own.
 */
export const createSupplyChainPolicyException: API.OperationMethod<
  CreateSupplyChainPolicyExceptionRequest & RegionInput,
  CreateSupplyChainPolicyExceptionResponse,
  CreateSupplyChainPolicyExceptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c25, 0) as any as S.Schema<CreateSupplyChainPolicyExceptionRequest>,
  output: __S(832, __c26, 0) as any as S.Schema<CreateSupplyChainPolicyExceptionResponse>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateSupplyChainPolicyException",
  telemetry: TELEMETRY,
  span: "CreateSupplyChainPolicyException",
}));

export type CreateTargetDomainError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a target domain.
 */
export const createTargetDomain: API.OperationMethod<
  CreateTargetDomainInput & RegionInput,
  CreateTargetDomainOutput,
  CreateTargetDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c28, 0) as any as S.Schema<CreateTargetDomainInput>,
  output: __S(928, __c29, 0) as any as S.Schema<CreateTargetDomainOutput>,
  errors: [ConflictException, ServiceQuotaExceededException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateTargetDomain",
  telemetry: TELEMETRY,
  span: "CreateTargetDomain",
}));

export type DeleteCollectorError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the Collector for the caller's account. The Collector first enters PENDING_DELETION, then the service removes its schedule, AWS Config service-linked recorder, versioned S3 bucket, KMS key, and persisted record.
 */
export const deleteCollector: API.OperationMethod<
  DeleteCollectorInput & RegionInput,
  DeleteCollectorResponse,
  DeleteCollectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(960, __c30, 0) as any as S.Schema<DeleteCollectorInput>,
  output: __S(992, __c31, 0) as any as S.Schema<DeleteCollectorResponse>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteCollector",
  telemetry: TELEMETRY,
  span: "DeleteCollector",
}));

export type DeleteEnvironmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an environment and its associated resources.
 */
export const deleteEnvironment: API.OperationMethod<
  DeleteEnvironmentInput & RegionInput,
  DeleteEnvironmentResponse,
  DeleteEnvironmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c32, 0) as any as S.Schema<DeleteEnvironmentInput>,
  output: __S(992, __c31, 0) as any as S.Schema<DeleteEnvironmentResponse>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteEnvironment",
  telemetry: TELEMETRY,
  span: "DeleteEnvironment",
}));

export type DeleteIntegrationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an integration and releases its name and account quota. Its retained CreateIntegration token receipt can still replay the original result without recreating the integration. Shared provider registrations are retained: deleting one integration does not remove provider access used by another integration. A fresh GitHub CreateIntegration attempt requires a fresh OAuth authorization code and a new clientToken.
 */
export const deleteIntegration: API.OperationMethod<
  DeleteIntegrationInput & RegionInput,
  DeleteIntegrationResponse,
  DeleteIntegrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1056, __c33, 0) as any as S.Schema<DeleteIntegrationInput>,
  output: __S(992, __c31, 0) as any as S.Schema<DeleteIntegrationResponse>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteIntegration",
  telemetry: TELEMETRY,
  span: "DeleteIntegration",
}));

export type DeleteSupplyChainPolicyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a policy and every policy exception that references it.
 */
export const deleteSupplyChainPolicy: API.OperationMethod<
  DeleteSupplyChainPolicyRequest & RegionInput,
  DeleteSupplyChainPolicyResponse,
  DeleteSupplyChainPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c34, 0) as any as S.Schema<DeleteSupplyChainPolicyRequest>,
  output: __S(992, __c31, 0) as any as S.Schema<DeleteSupplyChainPolicyResponse>,
  errors: [ConflictException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSupplyChainPolicy",
  telemetry: TELEMETRY,
  span: "DeleteSupplyChainPolicy",
}));

export type DeleteSupplyChainPolicyExceptionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a policy exception. Subsequent decisions no longer consider this exception.
 */
export const deleteSupplyChainPolicyException: API.OperationMethod<
  DeleteSupplyChainPolicyExceptionRequest & RegionInput,
  DeleteSupplyChainPolicyExceptionResponse,
  DeleteSupplyChainPolicyExceptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1120, __c35, 0) as any as S.Schema<DeleteSupplyChainPolicyExceptionRequest>,
  output: __S(992, __c31, 0) as any as S.Schema<DeleteSupplyChainPolicyExceptionResponse>,
  errors: [ConflictException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSupplyChainPolicyException",
  telemetry: TELEMETRY,
  span: "DeleteSupplyChainPolicyException",
}));

export type DeleteTargetDomainError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a target domain record.
 */
export const deleteTargetDomain: API.OperationMethod<
  DeleteTargetDomainInput & RegionInput,
  DeleteTargetDomainOutput,
  DeleteTargetDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1152, __c36, 0) as any as S.Schema<DeleteTargetDomainInput>,
  output: __S(1153, __c36, 1) as any as S.Schema<DeleteTargetDomainOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteTargetDomain",
  telemetry: TELEMETRY,
  span: "DeleteTargetDomain",
}));

export type DisassociateCollectorError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes one Collector association from this Environment, preserving its other associations. The stored Collector data-access role is cleared when no Collector associations remain. The Environment owner must have permission to disassociate. A current Collector access grant is not required, and the Collector does not need to remain active or present, so stale or revoked associations can be cleaned up.
 */
export const disassociateCollector: API.OperationMethod<
  DisassociateCollectorInput & RegionInput,
  DisassociateCollectorResponse,
  DisassociateCollectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1184, __c37, 0) as any as S.Schema<DisassociateCollectorInput>,
  output: __S(992, __c31, 0) as any as S.Schema<DisassociateCollectorResponse>,
  errors: [ConflictException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateCollector",
  telemetry: TELEMETRY,
  span: "DisassociateCollector",
}));

export type GetCodeFindingError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the current state and details of a finding.
 */
export const getCodeFinding: API.OperationMethod<
  GetCodeFindingInput & RegionInput,
  GetCodeFindingOutput,
  GetCodeFindingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1216, __c38, 0) as any as S.Schema<GetCodeFindingInput>,
  output: __S(1231, __c38, 15) as any as S.Schema<GetCodeFindingOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCodeFinding",
  telemetry: TELEMETRY,
  span: "GetCodeFinding",
}));

export type GetCodeIssueError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the current state and details of an issue.
 */
export const getCodeIssue: API.OperationMethod<
  GetCodeIssueInput & RegionInput,
  GetCodeIssueOutput,
  GetCodeIssueError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1280, __c40, 0) as any as S.Schema<GetCodeIssueInput>,
  output: __S(1282, __c40, 2) as any as S.Schema<GetCodeIssueOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCodeIssue",
  telemetry: TELEMETRY,
  span: "GetCodeIssue",
}));

export type GetCodeIssueArtifactError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves one immutable artifact attached to an issue, including its content.
 */
export const getCodeIssueArtifact: API.OperationMethod<
  GetCodeIssueArtifactInput & RegionInput,
  GetCodeIssueArtifactOutput,
  GetCodeIssueArtifactError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1312, __c41, 0) as any as S.Schema<GetCodeIssueArtifactInput>,
  output: __S(1351, __c42, 7) as any as S.Schema<GetCodeIssueArtifactOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCodeIssueArtifact",
  telemetry: TELEMETRY,
  span: "GetCodeIssueArtifact",
}));

export type GetCodeScanError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves one customer-visible environment scan.
 */
export const getCodeScan: API.OperationMethod<
  GetCodeScanInput & RegionInput,
  GetCodeScanOutput,
  GetCodeScanError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1408, __c44, 0) as any as S.Schema<GetCodeScanInput>,
  output: __S(320, __c10, 0) as any as S.Schema<GetCodeScanOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCodeScan",
  telemetry: TELEMETRY,
  span: "GetCodeScan",
}));

export type GetCollectorError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the current state of the Collector for the caller's account.
 */
export const getCollector: API.OperationMethod<
  GetCollectorInput & RegionInput,
  GetCollectorOutput,
  GetCollectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1440, __c45, 0) as any as S.Schema<GetCollectorInput>,
  output: __S(1441, __c45, 1) as any as S.Schema<GetCollectorOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCollector",
  telemetry: TELEMETRY,
  span: "GetCollector",
}));

export type GetCollectorDataAccessAuthorizationError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Authorizes an Environment's access to a Collector's data. Continuum calls this operation with the Environment's Collector data-access role before it reads the Collector's inventory, so grant continuum:GetCollectorDataAccessAuthorization to that role and, for a Collector in another account, in the Collector's resource policy. The operation evaluates the action against the exact Collector ARN and the Collector's current resource policy using IAM and the caller's authenticated request context, with environmentArn as the continuum:EnvironmentArn condition key. A successful request returns HTTP 200 with no response members. If access is not granted, the operation returns AccessDeniedException without disclosing Collector existence, ownership, or the policy layer that denied access. The service does not reinterpret the policy using only an account ID.
 */
export const getCollectorDataAccessAuthorization: API.OperationMethod<
  GetCollectorDataAccessAuthorizationInput & RegionInput,
  GetCollectorDataAccessAuthorizationOutput,
  GetCollectorDataAccessAuthorizationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1472, __c46, 0) as any as S.Schema<GetCollectorDataAccessAuthorizationInput>,
  output: __S(992, __c31, 0) as any as S.Schema<GetCollectorDataAccessAuthorizationOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCollectorDataAccessAuthorization",
  telemetry: TELEMETRY,
  span: "GetCollectorDataAccessAuthorization",
}));

export type GetEnvironmentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the current state and configuration of an environment.
 */
export const getEnvironment: API.OperationMethod<
  GetEnvironmentInput & RegionInput,
  GetEnvironmentOutput,
  GetEnvironmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1504, __c47, 0) as any as S.Schema<GetEnvironmentInput>,
  output: __S(1505, __c47, 1) as any as S.Schema<GetEnvironmentOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetEnvironment",
  telemetry: TELEMETRY,
  span: "GetEnvironment",
}));

export type GetIntegrationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about an integration.
 */
export const getIntegration: API.OperationMethod<
  GetIntegrationInput & RegionInput,
  GetIntegrationOutput,
  GetIntegrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1568, __c49, 0) as any as S.Schema<GetIntegrationInput>,
  output: __S(1569, __c49, 1) as any as S.Schema<GetIntegrationOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetIntegration",
  telemetry: TELEMETRY,
  span: "GetIntegration",
}));

export type GetPackageDecisionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns one package decision owned by the calling account. Never re-evaluates. Use ListDecisionEvidence to read the evidence recorded for the decision.
 */
export const getPackageDecision: API.OperationMethod<
  GetPackageDecisionRequest & RegionInput,
  GetPackageDecisionResponse,
  GetPackageDecisionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1632, __c51, 0) as any as S.Schema<GetPackageDecisionRequest>,
  output: __S(1664, __c52, 0) as any as S.Schema<GetPackageDecisionResponse>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPackageDecision",
  endpointHostPrefix: "data-",
  telemetry: TELEMETRY,
  span: "GetPackageDecision",
}));

export type GetResourcePolicyError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the resource policy attached to a Continuum resource.
 */
export const getResourcePolicy: API.OperationMethod<
  GetResourcePolicyInput & RegionInput,
  GetResourcePolicyOutput,
  GetResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1696, __c53, 0) as any as S.Schema<GetResourcePolicyInput>,
  output: __S(1728, __c54, 0) as any as S.Schema<GetResourcePolicyOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResourcePolicy",
  telemetry: TELEMETRY,
  span: "GetResourcePolicy",
}));

export type GetSupplyChainManagedPolicyError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns one read-only policy created and managed by an AWS service, such as the malicious-package baseline. You can read a service-managed policy and create policy exceptions for it, but you can't change or delete it.
 */
export const getSupplyChainManagedPolicy: API.OperationMethod<
  GetSupplyChainManagedPolicyRequest & RegionInput,
  GetSupplyChainManagedPolicyResponse,
  GetSupplyChainManagedPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1760, __c55, 0) as any as S.Schema<GetSupplyChainManagedPolicyRequest>,
  output: __S(1761, __c55, 1) as any as S.Schema<GetSupplyChainManagedPolicyResponse>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSupplyChainManagedPolicy",
  telemetry: TELEMETRY,
  span: "GetSupplyChainManagedPolicy",
}));

export type GetSupplyChainPolicyError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns one policy owned by the calling account. The path identifier is the opaque ID returned by CreateSupplyChainPolicy.
 */
export const getSupplyChainPolicy: API.OperationMethod<
  GetSupplyChainPolicyRequest & RegionInput,
  GetSupplyChainPolicyResponse,
  GetSupplyChainPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1792, __c56, 0) as any as S.Schema<GetSupplyChainPolicyRequest>,
  output: __S(768, __c24, 0) as any as S.Schema<GetSupplyChainPolicyResponse>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSupplyChainPolicy",
  telemetry: TELEMETRY,
  span: "GetSupplyChainPolicy",
}));

export type GetSupplyChainPolicyExceptionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns one policy exception owned by the calling account, with its status computed from expiresAt. The path identifier is the opaque ID returned by CreateSupplyChainPolicyException.
 */
export const getSupplyChainPolicyException: API.OperationMethod<
  GetSupplyChainPolicyExceptionRequest & RegionInput,
  GetSupplyChainPolicyExceptionResponse,
  GetSupplyChainPolicyExceptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1824, __c57, 0) as any as S.Schema<GetSupplyChainPolicyExceptionRequest>,
  output: __S(832, __c26, 0) as any as S.Schema<GetSupplyChainPolicyExceptionResponse>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSupplyChainPolicyException",
  telemetry: TELEMETRY,
  span: "GetSupplyChainPolicyException",
}));

export type GetVulnerabilityError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns metadata for one vulnerability ID, such as an ID from MandatoryBaselineEvidence.vulnerabilityIds.
 */
export const getVulnerability: API.OperationMethod<
  GetVulnerabilityRequest & RegionInput,
  GetVulnerabilityResponse,
  GetVulnerabilityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1856, __c58, 0) as any as S.Schema<GetVulnerabilityRequest>,
  output: __S(1858, __c58, 2) as any as S.Schema<GetVulnerabilityResponse>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetVulnerability",
  endpointHostPrefix: "data-",
  telemetry: TELEMETRY,
  span: "GetVulnerability",
}));

export type ListAssociatedCollectorsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the Collectors currently associated with one Environment in ascending collectorId order. Each entry carries the Collector ARN, so a listed association can be passed straight to DisassociateCollector, including when the Collector belongs to another account. An association recorded before Continuum persisted the ARN is omitted from the response, because without the ARN it cannot be acted on.
 */
export const listAssociatedCollectors: API.PaginatedOperationMethod<
  ListAssociatedCollectorsInput & RegionInput,
  ListAssociatedCollectorsOutput,
  ListAssociatedCollectorsError,
  Credentials | HttpClient.HttpClient,
  AssociatedCollector
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1888, __c59, 0) as any as S.Schema<ListAssociatedCollectorsInput>,
  output: __S(1890, __c59, 2) as any as S.Schema<ListAssociatedCollectorsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssociatedCollectors",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "associatedCollectors",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssociatedCollectors",
})) as any;

export type ListAssociatedEnvironmentsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the Environments currently associated with one Collector in lexicographically ascending environmentArn order. The ARN identifies each Environment across accounts within the Collector's Region.
 */
export const listAssociatedEnvironments: API.PaginatedOperationMethod<
  ListAssociatedEnvironmentsInput & RegionInput,
  ListAssociatedEnvironmentsOutput,
  ListAssociatedEnvironmentsError,
  Credentials | HttpClient.HttpClient,
  AssociatedEnvironment
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1920, __c60, 0) as any as S.Schema<ListAssociatedEnvironmentsInput>,
  output: __S(1921, __c60, 1) as any as S.Schema<ListAssociatedEnvironmentsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssociatedEnvironments",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "associatedEnvironments",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssociatedEnvironments",
})) as any;

export type ListCodeFindingsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the findings in an environment in descending findingId order.
 */
export const listCodeFindings: API.PaginatedOperationMethod<
  ListCodeFindingsInput & RegionInput,
  ListCodeFindingsOutput,
  ListCodeFindingsError,
  Credentials | HttpClient.HttpClient,
  FindingSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1984, __c62, 0) as any as S.Schema<ListCodeFindingsInput>,
  output: __S(1987, __c62, 3) as any as S.Schema<ListCodeFindingsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCodeFindings",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCodeFindings",
})) as any;

export type ListCodeIssueArtifactsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the artifacts attached to an issue in descending artifactId order. Content is returned by GetCodeIssueArtifact.
 */
export const listCodeIssueArtifacts: API.PaginatedOperationMethod<
  ListCodeIssueArtifactsInput & RegionInput,
  ListCodeIssueArtifactsOutput,
  ListCodeIssueArtifactsError,
  Credentials | HttpClient.HttpClient,
  IssueArtifactItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2016, __c63, 0) as any as S.Schema<ListCodeIssueArtifactsInput>,
  output: __S(2019, __c63, 3) as any as S.Schema<ListCodeIssueArtifactsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCodeIssueArtifacts",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCodeIssueArtifacts",
})) as any;

export type ListCodeIssuesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the issues in an environment in descending issueId order.
 */
export const listCodeIssues: API.PaginatedOperationMethod<
  ListCodeIssuesInput & RegionInput,
  ListCodeIssuesOutput,
  ListCodeIssuesError,
  Credentials | HttpClient.HttpClient,
  IssueSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2048, __c64, 0) as any as S.Schema<ListCodeIssuesInput>,
  output: __S(2051, __c64, 3) as any as S.Schema<ListCodeIssuesOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCodeIssues",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCodeIssues",
})) as any;

export type ListCodeScansError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists customer-visible scans for one environment in descending scanRunId order.
 */
export const listCodeScans: API.PaginatedOperationMethod<
  ListCodeScansInput & RegionInput,
  ListCodeScansOutput,
  ListCodeScansError,
  Credentials | HttpClient.HttpClient,
  CodeScanSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2080, __c65, 0) as any as S.Schema<ListCodeScansInput>,
  output: __S(2082, __c65, 2) as any as S.Schema<ListCodeScansOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCodeScans",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "scans",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCodeScans",
})) as any;

export type ListCollectorsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the Collectors owned by the authenticated caller's account, including a Collector whose deletion is in progress. A Collector that is still being created is omitted. The account-scoped Collector quota currently permits at most one result, so no result ordering applies.
 */
export const listCollectors: API.OperationMethod<
  ListCollectorsInput & RegionInput,
  ListCollectorsOutput,
  ListCollectorsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2112, __c66, 0) as any as S.Schema<ListCollectorsInput>,
  output: __S(2115, __c66, 3) as any as S.Schema<ListCollectorsOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCollectors",
  telemetry: TELEMETRY,
  span: "ListCollectors",
}));

export type ListDecisionEvidenceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the immutable evidence recorded for one decision: which baseline, rules, and policy exceptions applied to the package. Never re-evaluates.
 */
export const listDecisionEvidence: API.PaginatedOperationMethod<
  ListDecisionEvidenceRequest & RegionInput,
  ListDecisionEvidenceResponse,
  ListDecisionEvidenceError,
  Credentials | HttpClient.HttpClient,
  DecisionEvidence
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2144, __c67, 0) as any as S.Schema<ListDecisionEvidenceRequest>,
  output: __S(2150, __c67, 6) as any as S.Schema<ListDecisionEvidenceResponse>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDecisionEvidence",
  endpointHostPrefix: "data-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "evidence",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDecisionEvidence",
})) as any;

export type ListEnvironmentsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all environments in your account in descending environmentId order.
 */
export const listEnvironments: API.PaginatedOperationMethod<
  ListEnvironmentsInput & RegionInput,
  ListEnvironmentsOutput,
  ListEnvironmentsError,
  Credentials | HttpClient.HttpClient,
  EnvironmentListEntry
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2176, __c68, 0) as any as S.Schema<ListEnvironmentsInput>,
  output: __S(2177, __c68, 1) as any as S.Schema<ListEnvironmentsOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListEnvironments",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListEnvironments",
})) as any;

export type ListIntegrationsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the integrations in your account in descending integrationId order.
 */
export const listIntegrations: API.PaginatedOperationMethod<
  ListIntegrationsInput & RegionInput,
  ListIntegrationsOutput,
  ListIntegrationsError,
  Credentials | HttpClient.HttpClient,
  IntegrationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2208, __c69, 0) as any as S.Schema<ListIntegrationsInput>,
  output: __S(2211, __c69, 3) as any as S.Schema<ListIntegrationsOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListIntegrations",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListIntegrations",
})) as any;

export type ListPackageDecisionsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the package decisions made for the calling account, newest first by completedAt. Decisions are retained for 45 days.
 */
export const listPackageDecisions: API.PaginatedOperationMethod<
  ListPackageDecisionsRequest & RegionInput,
  ListPackageDecisionsResponse,
  ListPackageDecisionsError,
  Credentials | HttpClient.HttpClient,
  PackageDecisionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2240, __c70, 0) as any as S.Schema<ListPackageDecisionsRequest>,
  output: __S(2242, __c70, 2) as any as S.Schema<ListPackageDecisionsResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPackageDecisions",
  endpointHostPrefix: "data-",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "decisions",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPackageDecisions",
})) as any;

export type ListPentestActorMessagesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the MFA messages received for an actor at its server-generated address.
 */
export const listPentestActorMessages: API.PaginatedOperationMethod<
  ListPentestActorMessagesInput & RegionInput,
  ListPentestActorMessagesOutput,
  ListPentestActorMessagesError,
  Credentials | HttpClient.HttpClient,
  PentestActorMessage
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2272, __c71, 0) as any as S.Schema<ListPentestActorMessagesInput>,
  output: __S(2275, __c71, 3) as any as S.Schema<ListPentestActorMessagesOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPentestActorMessages",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "messages",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPentestActorMessages",
})) as any;

export type ListPentestDiscoveredEndpointsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists discovered endpoints associated with a pentest job with optional URI prefix filtering.
 */
export const listPentestDiscoveredEndpoints: API.PaginatedOperationMethod<
  ListPentestDiscoveredEndpointsInput & RegionInput,
  ListPentestDiscoveredEndpointsOutput,
  ListPentestDiscoveredEndpointsError,
  Credentials | HttpClient.HttpClient,
  PentestDiscoveredEndpoint
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2304, __c72, 0) as any as S.Schema<ListPentestDiscoveredEndpointsInput>,
  output: __S(2307, __c72, 3) as any as S.Schema<ListPentestDiscoveredEndpointsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPentestDiscoveredEndpoints",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "discoveredEndpoints",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPentestDiscoveredEndpoints",
})) as any;

export type ListPentestFindingsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists findings with filtering and pagination support. When filters are applied, the actual number of results returned may be less than the specified limit.
 */
export const listPentestFindings: API.PaginatedOperationMethod<
  ListPentestFindingsInput & RegionInput,
  ListPentestFindingsOutput,
  ListPentestFindingsError,
  Credentials | HttpClient.HttpClient,
  PentestFindingSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2368, __c74, 0) as any as S.Schema<ListPentestFindingsInput>,
  output: __S(2371, __c74, 3) as any as S.Schema<ListPentestFindingsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPentestFindings",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "findingsSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPentestFindings",
})) as any;

export type ListPentestIntegratedResourcesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the integrated resources for an Environment.
 */
export const listPentestIntegratedResources: API.PaginatedOperationMethod<
  ListPentestIntegratedResourcesInput & RegionInput,
  ListPentestIntegratedResourcesOutput,
  ListPentestIntegratedResourcesError,
  Credentials | HttpClient.HttpClient,
  PentestIntegratedResourceSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2400, __c75, 0) as any as S.Schema<ListPentestIntegratedResourcesInput>,
  output: __S(2406, __c75, 6) as any as S.Schema<ListPentestIntegratedResourcesOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPentestIntegratedResources",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "integratedResourceSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPentestIntegratedResources",
})) as any;

export type ListPentestJobsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists penetration test jobs associated with a penetration test.
 */
export const listPentestJobs: API.PaginatedOperationMethod<
  ListPentestJobsInput & RegionInput,
  ListPentestJobsOutput,
  ListPentestJobsError,
  Credentials | HttpClient.HttpClient,
  PentestJobSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2464, __c77, 0) as any as S.Schema<ListPentestJobsInput>,
  output: __S(2467, __c77, 3) as any as S.Schema<ListPentestJobsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPentestJobs",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "pentestJobSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPentestJobs",
})) as any;

export type ListPentestJobTasksError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists tasks associated with a specific pentest job.
 */
export const listPentestJobTasks: API.PaginatedOperationMethod<
  ListPentestJobTasksInput & RegionInput,
  ListPentestJobTasksOutput,
  ListPentestJobTasksError,
  Credentials | HttpClient.HttpClient,
  PentestTaskSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2496, __c78, 0) as any as S.Schema<ListPentestJobTasksInput>,
  output: __S(2499, __c78, 3) as any as S.Schema<ListPentestJobTasksOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPentestJobTasks",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "taskSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPentestJobTasks",
})) as any;

export type ListPentestsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists penetration tests in an Environment.
 */
export const listPentests: API.PaginatedOperationMethod<
  ListPentestsInput & RegionInput,
  ListPentestsOutput,
  ListPentestsError,
  Credentials | HttpClient.HttpClient,
  PentestSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2528, __c79, 0) as any as S.Schema<ListPentestsInput>,
  output: __S(2531, __c79, 3) as any as S.Schema<ListPentestsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPentests",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "pentestSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPentests",
})) as any;

export type ListPentestThreatModelRunsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists pentest threat model runs for a pentest.
 */
export const listPentestThreatModelRuns: API.PaginatedOperationMethod<
  ListPentestThreatModelRunsInput & RegionInput,
  ListPentestThreatModelRunsOutput,
  ListPentestThreatModelRunsError,
  Credentials | HttpClient.HttpClient,
  PentestThreatModelRunSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2560, __c80, 0) as any as S.Schema<ListPentestThreatModelRunsInput>,
  output: __S(2563, __c80, 3) as any as S.Schema<ListPentestThreatModelRunsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPentestThreatModelRuns",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "pentestThreatModelRunSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPentestThreatModelRuns",
})) as any;

export type ListPentestThreatsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the threats from a pentest threat model run.
 */
export const listPentestThreats: API.PaginatedOperationMethod<
  ListPentestThreatsInput & RegionInput,
  ListPentestThreatsOutput,
  ListPentestThreatsError,
  Credentials | HttpClient.HttpClient,
  PentestThreatSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2592, __c81, 0) as any as S.Schema<ListPentestThreatsInput>,
  output: __S(2595, __c81, 3) as any as S.Schema<ListPentestThreatsOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPentestThreats",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "threats",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPentestThreats",
})) as any;

export type ListSupplyChainPoliciesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists customer-managed and service-managed policies visible to the calling account in the current Region.
 */
export const listSupplyChainPolicies: API.PaginatedOperationMethod<
  ListSupplyChainPoliciesRequest & RegionInput,
  ListSupplyChainPoliciesResponse,
  ListSupplyChainPoliciesError,
  Credentials | HttpClient.HttpClient,
  PolicyListEntry
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2624, __c82, 0) as any as S.Schema<ListSupplyChainPoliciesRequest>,
  output: __S(2629, __c82, 5) as any as S.Schema<ListSupplyChainPoliciesResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSupplyChainPolicies",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "policies",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSupplyChainPolicies",
})) as any;

export type ListSupplyChainPolicyExceptionsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists policy exceptions owned by the calling account in the current Region.
 */
export const listSupplyChainPolicyExceptions: API.PaginatedOperationMethod<
  ListSupplyChainPolicyExceptionsRequest & RegionInput,
  ListSupplyChainPolicyExceptionsResponse,
  ListSupplyChainPolicyExceptionsError,
  Credentials | HttpClient.HttpClient,
  PolicyExceptionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2656, __c83, 0) as any as S.Schema<ListSupplyChainPolicyExceptionsRequest>,
  output: __S(2659, __c83, 3) as any as S.Schema<ListSupplyChainPolicyExceptionsResponse>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSupplyChainPolicyExceptions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "exceptions",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSupplyChainPolicyExceptions",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the tags on a Continuum resource.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceInput & RegionInput,
  ListTagsForResourceOutput,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2688, __c84, 0) as any as S.Schema<ListTagsForResourceInput>,
  output: __S(2689, __c84, 1) as any as S.Schema<ListTagsForResourceOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type ListTargetDomainsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists target domains.
 */
export const listTargetDomains: API.PaginatedOperationMethod<
  ListTargetDomainsInput & RegionInput,
  ListTargetDomainsOutput,
  ListTargetDomainsError,
  Credentials | HttpClient.HttpClient,
  TargetDomainSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2784, __c87, 0) as any as S.Schema<ListTargetDomainsInput>,
  output: __S(2787, __c87, 3) as any as S.Schema<ListTargetDomainsOutput>,
  errors: [ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTargetDomains",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "targetDomainSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTargetDomains",
})) as any;

export type PutResourcePolicyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates or replaces the resource policy attached to a Continuum resource.
 */
export const putResourcePolicy: API.OperationMethod<
  PutResourcePolicyInput & RegionInput,
  PutResourcePolicyOutput,
  PutResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2816, __c88, 0) as any as S.Schema<PutResourcePolicyInput>,
  output: __S(1728, __c54, 0) as any as S.Schema<PutResourcePolicyOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutResourcePolicy",
  telemetry: TELEMETRY,
  span: "PutResourcePolicy",
}));

export type StartIntegrationAuthorizationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts an OAuth authorization for a new integration and returns the values the caller sends to the provider's authorization endpoint. The authorization belongs to the calling AWS account, can be redeemed once by CreateIntegration from that same account, and expires after ten minutes.
 */
export const startIntegrationAuthorization: API.OperationMethod<
  StartIntegrationAuthorizationInput & RegionInput,
  StartIntegrationAuthorizationOutput,
  StartIntegrationAuthorizationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2848, __c89, 0) as any as S.Schema<StartIntegrationAuthorizationInput>,
  output: __S(2849, __c89, 1) as any as S.Schema<StartIntegrationAuthorizationOutput>,
  errors: [ConflictException, ServiceQuotaExceededException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartIntegrationAuthorization",
  telemetry: TELEMETRY,
  span: "StartIntegrationAuthorization",
}));

export type StartPentestCodeRemediationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Start code remediation for the findings.
 */
export const startPentestCodeRemediation: API.OperationMethod<
  StartPentestCodeRemediationInput & RegionInput,
  StartPentestCodeRemediationOutput,
  StartPentestCodeRemediationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2880, __c90, 0) as any as S.Schema<StartPentestCodeRemediationInput>,
  output: __S(992, __c31, 0) as any as S.Schema<StartPentestCodeRemediationOutput>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartPentestCodeRemediation",
  telemetry: TELEMETRY,
  span: "StartPentestCodeRemediation",
}));

export type StartPentestJobError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Initiates the execution of a penetration test.
 */
export const startPentestJob: API.OperationMethod<
  StartPentestJobInput & RegionInput,
  StartPentestJobOutput,
  StartPentestJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2912, __c91, 0) as any as S.Schema<StartPentestJobInput>,
  output: __S(2913, __c91, 1) as any as S.Schema<StartPentestJobOutput>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartPentestJob",
  telemetry: TELEMETRY,
  span: "StartPentestJob",
}));

export type StartPentestThreatModelRunError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a threat model run for a pentest.
 */
export const startPentestThreatModelRun: API.OperationMethod<
  StartPentestThreatModelRunInput & RegionInput,
  StartPentestThreatModelRunOutput,
  StartPentestThreatModelRunError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2944, __c92, 0) as any as S.Schema<StartPentestThreatModelRunInput>,
  output: __S(2945, __c92, 1) as any as S.Schema<StartPentestThreatModelRunOutput>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartPentestThreatModelRun",
  telemetry: TELEMETRY,
  span: "StartPentestThreatModelRun",
}));

export type StopPentestJobError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Stops the execution of a running penetration test.
 */
export const stopPentestJob: API.OperationMethod<
  StopPentestJobInput & RegionInput,
  StopPentestJobOutput,
  StopPentestJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2976, __c93, 0) as any as S.Schema<StopPentestJobInput>,
  output: __S(992, __c31, 0) as any as S.Schema<StopPentestJobOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopPentestJob",
  telemetry: TELEMETRY,
  span: "StopPentestJob",
}));

export type StopPentestThreatModelRunError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Stops a running pentest threat model run.
 */
export const stopPentestThreatModelRun: API.OperationMethod<
  StopPentestThreatModelRunInput & RegionInput,
  StopPentestThreatModelRunOutput,
  StopPentestThreatModelRunError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3008, __c94, 0) as any as S.Schema<StopPentestThreatModelRunInput>,
  output: __S(992, __c31, 0) as any as S.Schema<StopPentestThreatModelRunOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopPentestThreatModelRun",
  telemetry: TELEMETRY,
  span: "StopPentestThreatModelRun",
}));

export type TagResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Adds tags to a Continuum resource, or changes the values of tags that it already has. Tags that the request doesn't name stay as they are.
 */
export const tagResource: API.OperationMethod<
  TagResourceInput & RegionInput,
  TagResourceOutput,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3040, __c95, 0) as any as S.Schema<TagResourceInput>,
  output: __S(992, __c31, 0) as any as S.Schema<TagResourceOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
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
 * Removes tags from a Continuum resource. A key that the resource doesn't have is ignored.
 */
export const untagResource: API.OperationMethod<
  UntagResourceInput & RegionInput,
  UntagResourceOutput,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3072, __c96, 0) as any as S.Schema<UntagResourceInput>,
  output: __S(992, __c31, 0) as any as S.Schema<UntagResourceOutput>,
  errors: [ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateCollectorError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the customer-controlled mutable properties of a Collector. Only the name and Kubernetes cluster IAM role can be changed.
 */
export const updateCollector: API.OperationMethod<
  UpdateCollectorInput & RegionInput,
  UpdateCollectorOutput,
  UpdateCollectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3393, __c106, 1) as any as S.Schema<UpdateCollectorInput>,
  output: __S(3394, __c106, 2) as any as S.Schema<UpdateCollectorOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateCollector",
  telemetry: TELEMETRY,
  span: "UpdateCollector",
}));

export type UpdateEnvironmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the customer-controlled mutable properties of an environment. Only the name, the environment's S3 integration source and repository selections, its scan frequency, its network policy, and its patch creation policy can be changed.
 */
export const updateEnvironment: API.OperationMethod<
  UpdateEnvironmentInput & RegionInput,
  UpdateEnvironmentOutput,
  UpdateEnvironmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3424, __c107, 0) as any as S.Schema<UpdateEnvironmentInput>,
  output: __S(3425, __c107, 1) as any as S.Schema<UpdateEnvironmentOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateEnvironment",
  telemetry: TELEMETRY,
  span: "UpdateEnvironment",
}));

export type UpdateIntegrationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Rotates the credentials used by an Amazon S3 integration. Only S3 integrations can be updated; GitHub integrations cannot be modified. The integration's name, provider type, and bucket remain fixed.
 *
 * The caller must have iam:PassRole permission for the supplied role, including when only the external ID changes. Continuum verifies that the role can be assumed with the requested external ID and can access the existing bucket before saving both credentials atomically. Omitting externalId preserves its current value. Repeating both current credentials leaves updatedAt unchanged, but still requires authorization and access validation.
 */
export const updateIntegration: API.OperationMethod<
  UpdateIntegrationInput & RegionInput,
  UpdateIntegrationOutput,
  UpdateIntegrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3457, __c108, 1) as any as S.Schema<UpdateIntegrationInput>,
  output: __S(3458, __c108, 2) as any as S.Schema<UpdateIntegrationOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateIntegration",
  telemetry: TELEMETRY,
  span: "UpdateIntegration",
}));

export type UpdatePentestError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing penetration test with new configuration or settings.
 */
export const updatePentest: API.OperationMethod<
  UpdatePentestInput & RegionInput,
  UpdatePentestOutput,
  UpdatePentestError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3488, __c109, 0) as any as S.Schema<UpdatePentestInput>,
  output: __S(3489, __c109, 1) as any as S.Schema<UpdatePentestOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdatePentest",
  telemetry: TELEMETRY,
  span: "UpdatePentest",
}));

export type UpdatePentestFindingError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing security finding with new details or status.
 */
export const updatePentestFinding: API.OperationMethod<
  UpdatePentestFindingInput & RegionInput,
  UpdatePentestFindingOutput,
  UpdatePentestFindingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3520, __c110, 0) as any as S.Schema<UpdatePentestFindingInput>,
  output: __S(992, __c31, 0) as any as S.Schema<UpdatePentestFindingOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdatePentestFinding",
  telemetry: TELEMETRY,
  span: "UpdatePentestFinding",
}));

export type UpdatePentestIntegratedResourcesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the integrated resources for an Environment.
 */
export const updatePentestIntegratedResources: API.OperationMethod<
  UpdatePentestIntegratedResourcesInput & RegionInput,
  UpdatePentestIntegratedResourcesOutput,
  UpdatePentestIntegratedResourcesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3557, __c111, 5) as any as S.Schema<UpdatePentestIntegratedResourcesInput>,
  output: __S(992, __c31, 0) as any as S.Schema<UpdatePentestIntegratedResourcesOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdatePentestIntegratedResources",
  telemetry: TELEMETRY,
  span: "UpdatePentestIntegratedResources",
}));

export type UpdateSupplyChainPolicyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing policy. You can change the description, add rules, and change rules that have no active policy exception. The name can't be changed, existing rules can't be removed, and rules with an active policy exception can't be changed until the exception expires or is deleted. The policy's ID, ARN, and tags don't change.
 */
export const updateSupplyChainPolicy: API.OperationMethod<
  UpdateSupplyChainPolicyRequest & RegionInput,
  UpdateSupplyChainPolicyResponse,
  UpdateSupplyChainPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3584, __c112, 0) as any as S.Schema<UpdateSupplyChainPolicyRequest>,
  output: __S(3585, __c112, 1) as any as S.Schema<UpdateSupplyChainPolicyResponse>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSupplyChainPolicy",
  telemetry: TELEMETRY,
  span: "UpdateSupplyChainPolicy",
}));

export type UpdateSupplyChainPolicyExceptionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Replaces the mutable fields of an active policy exception: the rules it suppresses, the package it applies to, the justification, and the expiry time. The name and the referenced policy can't be changed, and an expired exception can't be updated. The exception's ID, ARN, and tags don't change.
 */
export const updateSupplyChainPolicyException: API.OperationMethod<
  UpdateSupplyChainPolicyExceptionRequest & RegionInput,
  UpdateSupplyChainPolicyExceptionResponse,
  UpdateSupplyChainPolicyExceptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3616, __c113, 0) as any as S.Schema<UpdateSupplyChainPolicyExceptionRequest>,
  output: __S(3617, __c113, 1) as any as S.Schema<UpdateSupplyChainPolicyExceptionResponse>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSupplyChainPolicyException",
  telemetry: TELEMETRY,
  span: "UpdateSupplyChainPolicyException",
}));

export type UpdateTargetDomainError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a target domain record.
 */
export const updateTargetDomain: API.OperationMethod<
  UpdateTargetDomainInput & RegionInput,
  UpdateTargetDomainOutput,
  UpdateTargetDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3648, __c114, 0) as any as S.Schema<UpdateTargetDomainInput>,
  output: __S(928, __c29, 0) as any as S.Schema<UpdateTargetDomainOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateTargetDomain",
  telemetry: TELEMETRY,
  span: "UpdateTargetDomain",
}));

export type VerifyTargetDomainError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Verify ownership for a registered target domain.
 */
export const verifyTargetDomain: API.OperationMethod<
  VerifyTargetDomainInput & RegionInput,
  VerifyTargetDomainOutput,
  VerifyTargetDomainError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3680, __c115, 0) as any as S.Schema<VerifyTargetDomainInput>,
  output: __S(3681, __c115, 1) as any as S.Schema<VerifyTargetDomainOutput>,
  errors: [ConflictException, ResourceNotFoundException, ValidationException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "VerifyTargetDomain",
  telemetry: TELEMETRY,
  span: "VerifyTargetDomain",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pentestJobIds: __S(3328, __c104, 0), environmentId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/pentest-jobs:batch-get" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchGetPentestJobsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          contextType: S.optional(S.String),
          context: S.optional(SensitiveString),
          timestamp: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "PentestExecutionContext" });
    case 2:
      return S.Array(__S(1, __c0, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          status: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "PentestStep" });
    case 4:
      return S.Array(__S(3, __c0, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          endpoints: S.optional(__S(3233, __c101, 1)),
          actors: S.optional(__S(3236, __c101, 4)),
          documents: S.optional(__S(3169, __c99, 1)),
          sourceCode: S.optional(__S(3169, __c99, 1)),
          executionContext: S.optional(__S(2, __c0, 2)),
          trustedCaCertificates: S.optional(__S(3239, __c101, 7)),
          clientCertificates: S.optional(__S(3241, __c101, 9)),
          steps: S.optional(__S(4, __c0, 4)),
          pentestJobId: S.optional(S.String),
          pentestId: S.optional(S.String),
          status: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          title: S.optional(S.String),
          excludeRiskTypes: S.optional(__S(3200, __c100, 0)),
          serviceRole: S.optional(S.String),
          logConfig: S.optional(__S(3136, __c98, 0)),
          vpcConfig: S.optional(__S(3242, __c101, 10)),
          networkTrafficConfig: S.optional(__S(3245, __c101, 13)),
          overview: S.optional(SensitiveString),
          errorInformation: S.optional(__S(32, __c1, 0)),
          integratedRepositories: S.optional(__S(3171, __c99, 3)),
          codeRemediationStrategy: S.optional(S.String),
          cleanUpStrategy: S.optional(S.String),
          maxTaskHours: S.optional(S.Number),
          disableManagedSkills: S.optional(__S(3200, __c100, 0)),
          jobType: S.optional(S.String),
          selectedFindingIds: S.optional(__S(3328, __c104, 0)),
          pentestThreatModelRunId: S.optional(S.String),
        }),
      ).annotate({ identifier: "PentestJob" });
    case 6:
      return S.Array(__S(5, __c0, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          pentestJobs: S.optional(__S(6, __c0, 6)),
          notFound: S.optional(__S(3328, __c104, 0)),
        }),
      ).annotate({ identifier: "BatchGetPentestJobsOutput" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ code: S.optional(S.String), message: S.optional(S.String) }),
      ).annotate({ identifier: "PentestErrorInformation" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ environmentId: S.String, taskIds: __S(3328, __c104, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/pentest-job-tasks:batch-get" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchGetPentestJobTasksInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ name: S.optional(S.String), isPrimary: S.optional(S.Boolean) }),
      ).annotate({ identifier: "PentestCategory" });
    case 2:
      return S.Array(__S(65, __c2, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ logType: S.optional(S.String), cloudWatchLog: S.optional(__S(3136, __c98, 0)) }),
      ).annotate({ identifier: "PentestLogLocation" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          categories: S.optional(__S(66, __c2, 2)),
          taskId: S.String,
          environmentId: S.optional(S.String),
          pentestId: S.optional(S.String),
          pentestJobId: S.optional(S.String),
          title: S.optional(S.String),
          description: S.optional(SensitiveString),
          riskType: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          executionStatus: S.optional(S.String),
          logsLocation: S.optional(__S(67, __c2, 3)),
          taskHours: S.optional(S.Number),
        }),
      ).annotate({ identifier: "PentestTask" });
    case 5:
      return S.Array(__S(68, __c2, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          tasks: S.optional(__S(69, __c2, 5)),
          notFound: S.optional(__S(3328, __c104, 0)),
        }),
      ).annotate({ identifier: "BatchGetPentestJobTasksOutput" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pentestIds: __S(3328, __c104, 0), environmentId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/pentests:batch-get" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchGetPentestsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          pentests: S.optional(__S(3265, __c102, 1)),
          notFound: S.optional(__S(3328, __c104, 0)),
        }),
      ).annotate({ identifier: "BatchGetPentestsOutput" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pentestThreatModelRunIds: __S(3328, __c104, 0), environmentId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/pentest-threat-model-runs:batch-get" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchGetPentestThreatModelRunsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          pentestThreatModelRunId: S.optional(S.String),
          pentestId: S.optional(S.String),
          environmentId: S.optional(S.String),
          title: S.optional(S.String),
          status: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          executionStartTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          executionEndTime: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          sourceCode: S.optional(__S(3169, __c99, 1)),
          integratedRepositories: S.optional(__S(3171, __c99, 3)),
          documents: S.optional(__S(3169, __c99, 1)),
          errorInformation: S.optional(__S(32, __c1, 0)),
          systemOverview: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "PentestThreatModelRun" });
    case 2:
      return S.Array(__S(129, __c4, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          pentestThreatModelRuns: __S(130, __c4, 2),
          notFound: S.optional(__S(3328, __c104, 0)),
        }),
      ).annotate({ identifier: "BatchGetPentestThreatModelRunsOutput" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ threatIds: __S(3328, __c104, 0), environmentId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/pentest-threats:batch-get" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchGetPentestThreatsInput" });
    case 1:
      return S.Array(SensitiveString);
    case 2:
      return S.suspend(() =>
        S.Struct({ kind: S.optional(S.String), id: S.optional(S.String) }),
      ).annotate({ identifier: "PentestThreatAnchorShape" });
    case 3:
      return S.suspend(() =>
        S.Struct({ packageId: S.optional(S.String), path: S.optional(SensitiveString) }),
      ).annotate({ identifier: "PentestThreatEvidenceShape" });
    case 4:
      return S.Array(__S(163, __c5, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          threatId: S.optional(S.String),
          pentestThreatModelRunId: S.optional(S.String),
          title: S.optional(S.String),
          statement: S.optional(SensitiveString),
          severity: S.optional(S.String),
          status: S.optional(S.String),
          threatSource: S.optional(SensitiveString),
          prerequisites: S.optional(SensitiveString),
          threatAction: S.optional(SensitiveString),
          threatImpact: S.optional(SensitiveString),
          impactedAssets: S.optional(__S(161, __c5, 1)),
          anchor: S.optional(__S(162, __c5, 2)),
          evidence: S.optional(__S(164, __c5, 4)),
          stride: S.optional(__S(3200, __c100, 0)),
          recommendation: S.optional(SensitiveString),
          createdBy: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "PentestThreat" });
    case 6:
      return S.Array(__S(165, __c5, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({ threats: __S(166, __c5, 6), notFound: S.optional(__S(3328, __c104, 0)) }),
      ).annotate({ identifier: "BatchGetPentestThreatsOutput" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ targetDomainIds: __S(3328, __c104, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/target-domains:batch-get" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchGetTargetDomainsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          targetDomainId: S.String,
          domainName: S.String,
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          verifiedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          verificationStatus: S.optional(S.String),
          verificationStatusReason: S.optional(S.String),
          verificationDetails: S.optional(__S(226, __c7, 2)),
        }),
      ).annotate({ identifier: "TargetDomain" });
    case 2:
      return S.Array(__S(193, __c6, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          targetDomains: S.optional(__S(194, __c6, 2)),
          notFound: S.optional(__S(3328, __c104, 0)),
        }),
      ).annotate({ identifier: "BatchGetTargetDomainsOutput" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          token: S.optional(S.String),
          dnsRecordName: S.optional(S.String),
          dnsRecordType: S.optional(S.String),
        }),
      ).annotate({ identifier: "TargetDomainDnsVerification" });
    case 1:
      return S.suspend(() =>
        S.Struct({ token: S.optional(S.String), routePath: S.optional(S.String) }),
      ).annotate({ identifier: "TargetDomainHttpVerification" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          method: S.optional(S.String),
          dnsTxt: S.optional(__S(224, __c7, 0)),
          httpRoute: S.optional(__S(225, __c7, 1)),
        }),
      ).annotate({ identifier: "TargetDomainVerificationDetails" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpLabel("environmentId")),
          ocsfDocument: S.Any,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/environments/{environmentId}/code-findings" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateCodeFindingInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          findingId: S.String,
          findingArn: S.String,
          title: S.String,
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "CreateCodeFindingOutput" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpLabel("environmentId")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/environments/{environmentId}/code-scans" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateCodeScanInput" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ scan: __S(352, __c11, 0) })).annotate({
        identifier: "CreateCodeScanOutput",
      });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          scanRunId: S.String,
          status: S.String,
          origin: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          completedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          failureMessage: S.optional(S.String),
          failureStage: S.optional(S.String),
        }),
      ).annotate({ identifier: "CodeScanSummary" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          type: S.optional(S.String),
          kubernetesClusterRole: S.optional(__S(448, __c14, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(416, __c13, 0)),
        })
          .pipe(S.encodeKeys({ kubernetesClusterRole: "k8ClusterRole" }))
          .pipe(
            T.all(T.Http({ method: "POST", uri: "/collectors" }), svc, auth, proto, ver, rules),
          ),
      ).annotate({ identifier: "CreateCollectorInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          collectorId: S.String,
          collectorArn: S.String,
          type: S.String,
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          tags: S.optional(__S(416, __c13, 0)),
        }),
      ).annotate({ identifier: "CreateCollectorOutput" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ roleArn: S.String, externalId: S.optional(SensitiveString) }),
      ).annotate({ identifier: "KubernetesClusterRoleConfiguration" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          configuration: S.optional(__S(546, __c17, 2)),
          tags: S.optional(__S(416, __c13, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/environments" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateEnvironmentInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String,
          environmentArn: S.String,
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          tags: S.optional(__S(416, __c13, 0)),
        }),
      ).annotate({ identifier: "CreateEnvironmentOutput" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          integrationId: S.String,
          codePrefix: S.optional(S.String),
          contextPrefix: S.optional(S.String),
        }),
      ).annotate({ identifier: "EnvironmentS3IntegrationSource" });
    case 1:
      return S.Array(__S(512, __c16, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          integrationId: S.String,
          repository: S.String,
          defaultBranch: S.optional(S.String),
        }),
      ).annotate({ identifier: "EnvironmentRepositorySource" });
    case 3:
      return S.Array(__S(514, __c16, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          s3Sources: S.optional(__S(513, __c16, 1)),
          repositorySources: S.optional(__S(515, __c16, 3)),
        }),
      ).annotate({ identifier: "EnvironmentSourceConfiguration" });
    case 5:
      return S.suspend(() =>
        S.Struct({ allowedDomains: S.optional(__S(3328, __c104, 0)) }),
      ).annotate({ identifier: "EnvironmentNetworkConfiguration" });
    case 6:
      return S.suspend(() => S.Struct({ maxIssuesPerScan: S.Number })).annotate({
        identifier: "IssueBudget",
      });
    case 7:
      return S.suspend(() =>
        S.Struct({
          network: S.optional(__S(517, __c16, 5)),
          scanFrequency: S.optional(S.String),
          patchCreationPolicy: S.optional(S.String),
          focusMode: S.optional(S.String),
          issueBudget: S.optional(__S(518, __c16, 6)),
        }),
      ).annotate({ identifier: "EnvironmentConfiguration" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          vpcArn: S.String,
          securityGroupArns: __S(3328, __c104, 0),
          subnetArns: __S(3328, __c104, 0),
        }),
      ).annotate({ identifier: "PentestVpc" });
    case 9:
      return S.Array(__S(520, __c16, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({
          vpcs: S.optional(__S(521, __c16, 9)),
          logGroups: S.optional(__S(3328, __c104, 0)),
          s3Buckets: S.optional(__S(3328, __c104, 0)),
          secretArns: S.optional(__S(3328, __c104, 0)),
          lambdaFunctionArns: S.optional(__S(3328, __c104, 0)),
          iamRoles: S.optional(__S(3328, __c104, 0)),
        }),
      ).annotate({ identifier: "PentestAwsResources" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceConfiguration: S.optional(__S(516, __c16, 4)),
          environmentConfiguration: S.optional(__S(519, __c16, 7)),
        }),
      ).annotate({ identifier: "CreateCodeConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          awsResources: S.optional(__S(522, __c16, 10)),
          targetDomainIds: S.optional(__S(3328, __c104, 0)),
        }),
      ).annotate({ identifier: "PentestConfigurationInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          codeConfiguration: S.optional(__S(544, __c17, 0)),
          pentestConfiguration: S.optional(__S(545, __c17, 1)),
        }),
      ).annotate({ identifier: "CreateEnvironmentConfiguration" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          authorizationCode: SensitiveString,
          state: SensitiveString,
          redirectUrl: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "GitHubAuthorizationConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          authorization: S.optional(__S(576, __c18, 0)),
          organizationName: S.optional(S.String),
          accessToken: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "GitHubConfiguration" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          instanceUrl: S.String,
          targetType: S.String,
          targetPath: S.String,
          accessToken: SensitiveString,
        }),
      ).annotate({ identifier: "GitLabConfiguration" });
    case 3:
      return S.suspend(() =>
        S.Struct({ bucket: S.String, roleArn: S.String, externalId: SensitiveString }),
      ).annotate({ identifier: "S3Configuration" });
    case 4:
      return S.Union([
        /*@__PURE__*/ S.Struct({ github: __S(577, __c18, 1) }),
        /*@__PURE__*/ S.Struct({ gitlab: __S(578, __c18, 2) }),
        /*@__PURE__*/ S.Struct({ s3: __S(579, __c18, 3) }),
      ]);
    case 5:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          name: S.String,
          providerConfiguration: __S(580, __c18, 4),
          kmsKeyId: S.optional(S.String),
          tags: S.optional(__S(416, __c13, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/integrations" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateIntegrationInput" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          integrationId: S.String,
          integrationArn: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          kmsKeyId: S.optional(S.String),
          tags: S.optional(__S(416, __c13, 0)),
        }),
      ).annotate({ identifier: "CreateIntegrationOutput" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          purl: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/supplychain/package-decisions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreatePackageDecisionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          decisionId: S.String,
          canonicalPurl: S.String,
          evaluatedAction: S.String,
          enforcementAction: S.String,
          enforcementMode: S.String,
          reason: S.String,
        }),
      ).annotate({ identifier: "CreatePackageDecisionResponse" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          title: S.String,
          assets: S.optional(__S(3296, __c103, 0)),
          excludeRiskTypes: S.optional(__S(3200, __c100, 0)),
          serviceRole: S.optional(S.String),
          logConfig: S.optional(__S(3136, __c98, 0)),
          environmentId: S.String,
          networkTrafficConfig: S.optional(__S(3245, __c101, 13)),
          codeRemediationStrategy: S.optional(S.String),
          threatModelingStrategy: S.optional(S.String),
          cleanUpStrategy: S.optional(S.String),
          disableManagedSkills: S.optional(__S(3200, __c100, 0)),
          vpcConfig: S.optional(__S(3242, __c101, 10)),
          maxTaskHours: S.optional(S.Number),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/pentests" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreatePentestInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          pentestId: S.optional(S.String),
          title: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          assets: S.optional(__S(3296, __c103, 0)),
          excludeRiskTypes: S.optional(__S(3200, __c100, 0)),
          logConfig: S.optional(__S(3136, __c98, 0)),
          serviceRole: S.optional(S.String),
          environmentId: S.optional(S.String),
          cleanUpStrategy: S.optional(S.String),
          maxTaskHours: S.optional(S.Number),
        }),
      ).annotate({ identifier: "CreatePentestOutput" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policy: __S(742, __c23, 6),
          tags: S.optional(__S(416, __c13, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/supplychain/policies" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateSupplyChainPolicyRequest" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ecosystem: S.String,
          name: S.String,
          version: S.optional(S.String),
          versionRange: S.optional(S.String),
        }),
      ).annotate({ identifier: "PackageIdentity" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ packageIdentity: __S(704, __c22, 0) }),
        /*@__PURE__*/ S.Struct({ severity: S.String }),
        /*@__PURE__*/ S.Struct({ stringValue: S.String }),
        /*@__PURE__*/ S.Struct({ stringSet: __S(3328, __c104, 0) }),
      ]);
    case 1:
      return S.suspend(() =>
        S.Struct({ signal: S.String, operator: S.String, value: S.optional(__S(736, __c23, 0)) }),
      ).annotate({ identifier: "Condition" });
    case 2:
      return S.Array(__S(737, __c23, 1));
    case 3:
      return S.suspend(() => S.Struct({ allOf: __S(738, __c23, 2) })).annotate({
        identifier: "DenyWhen",
      });
    case 4:
      return S.suspend(() =>
        S.Struct({ ruleId: S.String, enforcementMode: S.String, denyWhen: __S(739, __c23, 3) }),
      ).annotate({ identifier: "Rule" });
    case 5:
      return S.Array(__S(740, __c23, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({ name: S.String, description: S.optional(S.String), rules: __S(741, __c23, 5) }),
      ).annotate({ identifier: "SupplyChainPolicy" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          policy: __S(742, __c23, 6),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          tags: S.optional(__S(416, __c13, 0)),
        }),
      ).annotate({ identifier: "CreateSupplyChainPolicyResponse" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          exception: __S(864, __c27, 0),
          tags: S.optional(__S(416, __c13, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/supplychain/policy-exceptions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateSupplyChainPolicyExceptionRequest" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          exception: __S(864, __c27, 0),
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          tags: S.optional(__S(416, __c13, 0)),
        }),
      ).annotate({ identifier: "CreateSupplyChainPolicyExceptionResponse" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          policyArn: S.String,
          ruleIds: __S(3328, __c104, 0),
          package: __S(704, __c22, 0),
          justification: S.String,
          expiresAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "SupplyChainPolicyException" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          targetDomainName: S.String,
          verificationMethod: S.String,
          tags: S.optional(__S(416, __c13, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/target-domains" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateTargetDomainInput" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          targetDomainId: S.String,
          domainName: S.String,
          verificationStatus: S.String,
          verificationStatusReason: S.optional(S.String),
          verificationDetails: S.optional(__S(226, __c7, 2)),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          verifiedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "CreateTargetDomainOutput" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ collectorId: S.String.pipe(T.HttpLabel("collectorId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/collectors/{collectorId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteCollectorInput" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "DeleteCollectorResponse" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ environmentId: S.String.pipe(T.HttpLabel("environmentId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/environments/{environmentId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteEnvironmentInput" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ integrationId: S.String.pipe(T.HttpLabel("integrationId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/integrations/{integrationId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteIntegrationInput" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/supplychain/policies/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteSupplyChainPolicyRequest" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/supplychain/policy-exceptions/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteSupplyChainPolicyExceptionRequest" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ targetDomainId: S.String.pipe(T.HttpLabel("targetDomainId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/target-domains/{targetDomainId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteTargetDomainInput" });
    case 1:
      return S.suspend(() => S.Struct({ targetDomainId: S.optional(S.String) })).annotate({
        identifier: "DeleteTargetDomainOutput",
      });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpLabel("environmentId")),
          collectorArn: S.String,
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/environments/{environmentId}/collectors/disassociate",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DisassociateCollectorInput" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpLabel("environmentId")),
          findingId: S.String.pipe(T.HttpLabel("findingId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/environments/{environmentId}/code-findings/{findingId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCodeFindingInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          version: S.optional(S.String),
          fixedInVersion: S.optional(S.String),
          packageManager: S.optional(S.String),
        }),
      ).annotate({ identifier: "AffectedPackage" });
    case 2:
      return S.Array(__S(1217, __c38, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          file: S.optional(S.String),
          line: S.optional(S.Number),
          snippet: S.optional(S.String),
        }),
      ).annotate({ identifier: "FindingEvidence" });
    case 4:
      return S.Array(__S(1219, __c38, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          verdict: S.String,
          blockingReason: S.optional(S.String),
          confidence: S.optional(S.Number),
          rationale: S.optional(S.String),
          severityAdjustment: S.optional(S.String),
          mitigatingControls: S.optional(__S(3328, __c104, 0)),
          preconditions: S.optional(__S(3328, __c104, 0)),
          evidence: S.optional(__S(1220, __c38, 4)),
        }),
      ).annotate({ identifier: "FindingValidation" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          filePath: S.optional(S.String),
          startLine: S.optional(S.Number),
          endLine: S.optional(S.Number),
        }),
      ).annotate({ identifier: "FindingLocation" });
    case 7:
      return S.Array(__S(1222, __c38, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          title: S.optional(S.String),
          description: S.optional(S.String),
          cweId: S.optional(S.String),
          cweCaption: S.optional(S.String),
          additionalCweIds: S.optional(__S(3328, __c104, 0)),
          cveId: S.optional(S.String),
          cvssBaseScore: S.optional(S.Number),
          fixCoverage: S.optional(S.String),
          fixCoverageId: S.optional(S.Number),
          locations: S.optional(__S(1223, __c38, 7)),
          remediation: S.optional(S.String),
          remediationReferences: S.optional(__S(3328, __c104, 0)),
          code: S.optional(S.String),
          details: S.optional(S.String),
          affectedPackages: S.optional(__S(1218, __c38, 2)),
        }),
      ).annotate({ identifier: "FindingVulnerability" });
    case 9:
      return S.Array(__S(1224, __c38, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({
          uid: S.optional(S.String),
          name: S.optional(S.String),
          type: S.optional(S.String),
          region: S.optional(S.String),
        }),
      ).annotate({ identifier: "FindingResource" });
    case 11:
      return S.Array(__S(1226, __c38, 10));
    case 12:
      return S.suspend(() =>
        S.Struct({
          uid: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
        }),
      ).annotate({ identifier: "FindingComplianceCheck" });
    case 13:
      return S.Array(__S(1228, __c38, 12));
    case 14:
      return S.suspend(() =>
        S.Struct({
          application: S.optional(S.String),
          applicationUid: S.optional(S.String),
          applicationVersion: S.optional(S.String),
          control: S.optional(S.String),
          description: S.optional(S.String),
          standards: S.optional(__S(3328, __c104, 0)),
          requirements: S.optional(__S(3328, __c104, 0)),
          checks: S.optional(__S(1229, __c38, 13)),
          status: S.optional(S.String),
          statusId: S.optional(S.Number),
          remediation: S.optional(S.String),
          remediationReferences: S.optional(__S(3328, __c104, 0)),
        }),
      ).annotate({ identifier: "FindingPosture" });
    case 15:
      return S.suspend(() =>
        S.Struct({
          type: S.String,
          title: S.String,
          severity: S.String,
          summary: S.optional(S.String),
          detailedDescription: S.optional(S.String),
          category: S.optional(S.String),
          subCategory: S.optional(S.String),
          cweIds: S.optional(__S(3328, __c104, 0)),
          owaspCategory: S.optional(S.String),
          mitigation: S.optional(S.String),
          filePath: S.optional(S.String),
          lineNumber: S.optional(S.Number),
          cveId: S.optional(S.String),
          cvssBaseScore: S.optional(S.Number),
          affectedPackages: S.optional(__S(1218, __c38, 2)),
          vulnerableCode: S.optional(S.String),
          relevantInputs: S.optional(__S(3328, __c104, 0)),
          stepsToReproduce: S.optional(__S(3328, __c104, 0)),
          validation: S.optional(__S(1221, __c38, 5)),
          endLine: S.optional(S.Number),
          mitreTechniques: S.optional(__S(3328, __c104, 0)),
          remediationReferences: S.optional(__S(3328, __c104, 0)),
          ocsfClass: S.optional(S.String),
          ocsfSchemaVersion: S.optional(S.String),
          productName: S.optional(S.String),
          productVendorName: S.optional(S.String),
          productVersion: S.optional(S.String),
          sourceStatus: S.optional(S.String),
          sourceStatusId: S.optional(S.Number),
          firstSeenAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          findingTypes: S.optional(__S(3328, __c104, 0)),
          vulnerabilities: S.optional(__S(1225, __c38, 9)),
          resources: S.optional(__S(1227, __c38, 11)),
          posture: S.optional(__S(1230, __c38, 14)),
          findingId: S.String,
          findingArn: S.String,
          environmentId: S.String,
          source: S.String,
          sourceFindingId: S.String,
          reportedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
          statusUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          scanRunId: S.optional(S.String),
          statusMessage: S.optional(S.String),
          discardReason: S.optional(S.String),
          discardReasoning: S.optional(S.String),
          duplicateOfIssueId: S.optional(S.String),
          createdIssueId: S.optional(S.String),
          completedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          sourceRepository: S.optional(__S(1248, __c39, 0)),
          notPursuedReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetCodeFindingOutput" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          integrationId: S.String,
          provider: S.String,
          repository: S.String,
          workspaceName: S.String,
          commitSha: S.optional(S.String),
          branch: S.optional(S.String),
        }),
      ).annotate({ identifier: "CodeSourceRepository" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpLabel("environmentId")),
          issueId: S.String.pipe(T.HttpLabel("issueId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/environments/{environmentId}/code-issues/{issueId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCodeIssueInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          status: S.String,
          patchCount: S.Number,
          succeededCount: S.Number,
          failedCount: S.Number,
          failureReasons: S.optional(__S(3200, __c100, 0)),
          skippedReasons: S.optional(__S(3200, __c100, 0)),
        }),
      ).annotate({ identifier: "IssuePatchDelivery" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          sourceRepository: S.optional(__S(1248, __c39, 0)),
          issueId: S.String,
          issueArn: S.String,
          name: S.String,
          synopsis: S.String,
          severity: S.optional(S.String),
          confidence: S.optional(S.Number),
          severityReasoning: S.optional(S.String),
          summary: S.optional(S.String),
          findingIds: __S(3328, __c104, 0),
          status: S.String,
          phase: S.optional(S.String),
          statusReason: S.optional(S.String),
          statusMessage: S.optional(S.String),
          statusUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          evidenceAvailability: S.optional(S.String),
          patchDelivery: S.optional(__S(1281, __c40, 1)),
        }),
      ).annotate({ identifier: "GetCodeIssueOutput" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpLabel("environmentId")),
          issueId: S.String.pipe(T.HttpLabel("issueId")),
          artifactId: S.String.pipe(T.HttpLabel("artifactId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/environments/{environmentId}/code-issues/{issueId}/artifacts/{artifactId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCodeIssueArtifactInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          flowId: S.String,
          verdict: S.String,
          confidence: S.optional(S.Number),
          evidence: S.optional(__S(3328, __c104, 0)),
        }),
      ).annotate({ identifier: "FlowVerdict" });
    case 2:
      return S.Array(__S(1313, __c41, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          payload: S.String,
          targetUrl: S.String,
          httpMethod: S.String,
          headers: S.optional(__S(416, __c13, 0)),
          responseStatus: S.optional(S.Number),
          responseSnippet: S.optional(S.String),
          effect: S.String,
        }),
      ).annotate({ identifier: "ValidationExploitArtifact" });
    case 4:
      return S.suspend(() => S.Struct({ content: S.String, path: S.optional(S.String) })).annotate({
        identifier: "ValidationProofMaterial",
      });
    case 5:
      return S.Array(__S(1316, __c41, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          proofCode: __S(1317, __c41, 5),
          command: S.optional(S.String),
          workingDirectory: S.optional(S.String),
        }),
      ).annotate({ identifier: "ValidationProofCode" });
    case 7:
      return S.suspend(() => S.Struct({ consoleOutput: S.String })).annotate({
        identifier: "ValidationProofOutput",
      });
    case 8:
      return S.suspend(() =>
        S.Struct({
          testBoundary: S.String,
          conditions: __S(3328, __c104, 0),
          substitutions: __S(3328, __c104, 0),
        }),
      ).annotate({ identifier: "ValidationProofSetting" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          path: S.String,
          change: S.String,
          before: S.optional(S.String),
          after: S.optional(S.String),
        }),
      ).annotate({ identifier: "ValidationProofResultMaterial" });
    case 10:
      return S.Array(__S(1321, __c41, 9));
    case 11:
      return S.suspend(() =>
        S.Struct({
          code: __S(1318, __c41, 6),
          output: S.optional(__S(1319, __c41, 7)),
          observedEffect: S.optional(S.String),
          setting: S.optional(__S(1320, __c41, 8)),
          resultMaterials: S.optional(__S(1322, __c41, 10)),
        }),
      ).annotate({ identifier: "ValidationExecutedProof" });
    case 12:
      return S.suspend(() =>
        S.Struct({
          nodeId: S.String,
          path: S.String,
          startLine: S.Number,
          endLine: S.optional(S.Number),
          excerpt: S.String,
        }),
      ).annotate({ identifier: "ValidationSourceReference" });
    case 13:
      return S.Array(__S(1324, __c41, 12));
    case 14:
      return S.suspend(() =>
        S.Struct({
          summary: S.String,
          inferredEffect: S.optional(S.String),
          diagram: S.optional(S.String),
          references: S.optional(__S(1325, __c41, 13)),
        }),
      ).annotate({ identifier: "ValidationSourceAnalysis" });
    case 15:
      return S.suspend(() =>
        S.Struct({
          step: S.Number,
          claim: S.String,
          source: S.String,
          confidence: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ReasoningStep" });
    case 16:
      return S.Array(__S(1327, __c41, 15));
    case 17:
      return S.suspend(() =>
        S.Struct({
          findingId: S.String,
          exploitable: S.String,
          confidence: S.optional(S.Number),
          flowVerdicts: S.optional(__S(1314, __c41, 2)),
          reasoningChain: S.optional(__S(1328, __c41, 16)),
          exploitArtifact: S.optional(__S(1315, __c41, 3)),
        }),
      ).annotate({ identifier: "PerFindingResult" });
    case 18:
      return S.Array(__S(1329, __c41, 17));
    case 19:
      return S.suspend(() =>
        S.Struct({
          exploitable: S.String,
          terminalStatus: S.optional(S.String),
          flowVerdicts: S.optional(__S(1314, __c41, 2)),
          attackFlowsConfirmed: S.optional(__S(3328, __c104, 0)),
          exploitArtifact: S.optional(__S(1315, __c41, 3)),
          executedProof: S.optional(__S(1323, __c41, 11)),
          sourceAnalysis: S.optional(__S(1326, __c41, 14)),
          perFindingResults: S.optional(__S(1330, __c41, 18)),
        }),
      ).annotate({ identifier: "ValidationEvidenceBody" });
    case 20:
      return S.suspend(() =>
        S.Struct({ summary: S.String, factors: S.optional(__S(3328, __c104, 0)) }),
      ).annotate({ identifier: "SignalConfidenceReasoning" });
    case 21:
      return S.suspend(() =>
        S.Struct({
          likelihoodBand: S.optional(S.String),
          impactBand: S.optional(S.String),
          barriers: S.optional(S.Number),
        }),
      ).annotate({ identifier: "SignalComputation" });
    case 22:
      return S.suspend(() =>
        S.Struct({
          value: S.optional(S.Boolean),
          basis: S.optional(S.String),
          reason: S.optional(S.String),
          missingInfo: S.optional(S.String),
        }),
      ).annotate({ identifier: "SignalPrecondition" });
    case 23:
      return S.suspend(() =>
        S.Struct({
          value: S.optional(S.String),
          basis: S.optional(S.String),
          reason: S.optional(S.String),
          missingInfo: S.optional(S.String),
        }),
      ).annotate({ identifier: "SignalAccessPrecondition" });
    case 24:
      return S.suspend(() =>
        S.Struct({
          reachableFromAttacker: S.optional(__S(1334, __c41, 22)),
          configurationNeeded: S.optional(__S(1334, __c41, 22)),
          accessLevel: S.optional(__S(1335, __c41, 23)),
          userInteractionRequired: S.optional(__S(1334, __c41, 22)),
        }),
      ).annotate({ identifier: "SignalPreconditions" });
    case 25:
      return S.suspend(() =>
        S.Struct({
          attackerGains: S.optional(__S(1335, __c41, 23)),
          blastRadius: S.optional(__S(1335, __c41, 23)),
          targetValue: S.optional(__S(1335, __c41, 23)),
        }),
      ).annotate({ identifier: "SignalImpactDimensions" });
    case 26:
      return S.suspend(() =>
        S.Struct({
          verdict: S.optional(S.String),
          reachedCrownJewels: S.optional(S.Boolean),
          highestLayerReached: S.optional(S.Number),
          confidenceTier: S.optional(S.String),
          scriptable: S.optional(S.Boolean),
          sourceValidationArtifactId: S.optional(S.String),
        }),
      ).annotate({ identifier: "SignalExploitability" });
    case 27:
      return S.suspend(() =>
        S.Struct({
          subjectRef: S.optional(S.String),
          dimension: S.optional(S.String),
          signalStrength: S.optional(S.String),
          conclusion: S.optional(S.String),
          producerId: S.optional(S.String),
          producerVersion: S.optional(S.String),
          confidence: S.optional(S.Number),
          confidenceReasoning: S.optional(__S(1332, __c41, 20)),
          computed: S.optional(__S(1333, __c41, 21)),
          preconditions: S.optional(__S(1336, __c41, 24)),
          impactDimensions: S.optional(__S(1337, __c41, 25)),
          exploitability: S.optional(__S(1338, __c41, 26)),
        }),
      ).annotate({ identifier: "PrevalidationSignal" });
    case 28:
      return S.Array(__S(1339, __c41, 27));
    case 29:
      return S.suspend(() =>
        S.Struct({ producedBy: S.optional(S.String), signals: S.optional(__S(1340, __c41, 28)) }),
      ).annotate({ identifier: "PrevalidationSignalsBody" });
    case 30:
      return S.suspend(() =>
        S.Struct({
          patch: S.String,
          format: S.optional(S.String),
          filename: S.optional(S.String),
          patchSha256: S.optional(S.String),
        }),
      ).annotate({ identifier: "RemediationProposalBody" });
    case 31:
      return S.suspend(() =>
        S.Struct({ bucket: S.String, key: S.String, version: S.optional(S.String) }),
      ).annotate({ identifier: "S3Target" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          owner: S.String,
          repository: S.String,
          pullRequestNumber: S.optional(S.Number),
          headSha: S.optional(S.String),
        }),
      ).annotate({ identifier: "GitHubTarget" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          projectPath: S.String,
          mergeRequestNumber: S.optional(S.Number),
          mergeRequestUri: S.optional(S.String),
          headSha: S.optional(S.String),
        }),
      ).annotate({ identifier: "GitLabTarget" });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ s3: __S(1343, __c41, 31) }),
        /*@__PURE__*/ S.Struct({ github: __S(1344, __c42, 0) }),
        /*@__PURE__*/ S.Struct({ gitlab: __S(1345, __c42, 1) }),
      ]);
    case 3:
      return S.suspend(() =>
        S.Struct({
          state: S.String,
          mergedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          closedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          checkedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "DeliveredChangeRequest" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          status: S.String,
          target: S.optional(__S(1346, __c42, 2)),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          changeRequest: S.optional(__S(1347, __c42, 3)),
        }),
      ).annotate({ identifier: "PatchDelivery" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          patch: S.String,
          format: S.optional(S.String),
          repositoryName: S.optional(S.String),
          patchSha256: S.String,
          sizeBytes: S.Number,
          delivery: S.optional(__S(1348, __c42, 4)),
        }),
      ).annotate({ identifier: "PatchBody" });
    case 6:
      return S.Union([
        /*@__PURE__*/ S.Struct({ validationEvidence: __S(1331, __c41, 19) }),
        /*@__PURE__*/ S.Struct({ prevalidationSignals: __S(1341, __c41, 29) }),
        /*@__PURE__*/ S.Struct({ remediationProposal: __S(1342, __c41, 30) }),
        /*@__PURE__*/ S.Struct({ patch: __S(1349, __c42, 5) }),
        /*@__PURE__*/ S.Struct({ raw: S.String }),
      ]);
    case 7:
      return S.suspend(() =>
        S.Struct({
          artifactId: S.String,
          artifactType: S.String,
          mediaType: S.String,
          body: __S(1350, __c42, 6),
          metadata: S.optional(S.Any),
          producer: __S(1376, __c43, 0),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "GetCodeIssueArtifactOutput" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ agent: S.String })).annotate({
        identifier: "IssueArtifactProducerSummary",
      });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpLabel("environmentId")),
          scanRunId: S.String.pipe(T.HttpLabel("scanRunId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/environments/{environmentId}/code-scans/{scanRunId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCodeScanInput" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ collectorId: S.String.pipe(T.HttpLabel("collectorId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/collectors/{collectorId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCollectorInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          collectorId: S.String,
          collectorArn: S.String,
          type: S.String,
          status: S.String,
          configRecorderArn: S.optional(S.String),
          kubernetesClusterRoleArn: S.optional(S.String),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          tags: S.optional(__S(416, __c13, 0)),
        }).pipe(S.encodeKeys({ kubernetesClusterRoleArn: "k8ClusterRole" })),
      ).annotate({ identifier: "GetCollectorOutput" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          accountId: S.String.pipe(T.HttpQuery("accountId")),
          collectorId: S.String.pipe(T.HttpLabel("collectorId")),
          environmentArn: S.optional(S.String).pipe(T.HttpQuery("environmentArn")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/collectors/{collectorId}/data-access-authorization" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCollectorDataAccessAuthorizationInput" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ environmentId: S.String.pipe(T.HttpLabel("environmentId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/environments/{environmentId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetEnvironmentInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String,
          environmentArn: S.String,
          name: S.String,
          status: S.String,
          statusMessage: S.optional(S.String),
          statusUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          configuration: __S(1539, __c48, 3),
          tags: S.optional(__S(416, __c13, 0)),
        }),
      ).annotate({ identifier: "GetEnvironmentOutput" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ collectorDataAccessRoleArn: S.optional(S.String) }),
      ).annotate({ identifier: "CollectorDetails" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          collectorDetails: S.optional(__S(1536, __c48, 0)),
          sourceConfiguration: S.optional(__S(516, __c16, 4)),
          environmentConfiguration: S.optional(__S(519, __c16, 7)),
          latestScan: S.optional(__S(352, __c11, 0)),
        }),
      ).annotate({ identifier: "CodeConfigurationDetails" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          awsResources: S.optional(__S(522, __c16, 10)),
          targetDomainIds: S.optional(__S(3328, __c104, 0)),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "PentestConfigurationDetails" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          codeConfiguration: S.optional(__S(1537, __c48, 1)),
          pentestConfiguration: S.optional(__S(1538, __c48, 2)),
        }),
      ).annotate({ identifier: "EnvironmentConfigurationDetails" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ integrationId: S.String.pipe(T.HttpLabel("integrationId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/integrations/{integrationId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetIntegrationInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          integrationId: S.String,
          integrationArn: S.String,
          name: S.String,
          integrationType: S.String,
          providerDetails: __S(1603, __c50, 3),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          kmsKeyId: S.optional(S.String),
          tags: S.optional(__S(416, __c13, 0)),
        }),
      ).annotate({ identifier: "GetIntegrationOutput" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ organizationName: S.optional(S.String) })).annotate({
        identifier: "GitHubDetails",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          instanceUrl: S.String,
          targetType: S.String,
          targetPath: S.String,
          tokenRotation: S.String,
          expiresAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "GitLabDetails" });
    case 2:
      return S.suspend(() => S.Struct({ bucket: S.String, roleArn: S.String })).annotate({
        identifier: "S3Details",
      });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ github: __S(1600, __c50, 0) }),
        /*@__PURE__*/ S.Struct({ gitlab: __S(1601, __c50, 1) }),
        /*@__PURE__*/ S.Struct({ s3: __S(1602, __c50, 2) }),
      ]);
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ decisionId: S.String.pipe(T.HttpLabel("decisionId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/supplychain/package-decisions/{decisionId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPackageDecisionRequest" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          decisionId: S.String,
          evaluatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          completedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          canonicalPurl: S.String,
          evaluatedAction: S.String,
          enforcementAction: S.String,
          enforcementMode: S.String,
          reason: S.String,
        }),
      ).annotate({ identifier: "GetPackageDecisionResponse" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ arn: S.String.pipe(T.HttpQuery("arn")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/resourcepolicy" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetResourcePolicyInput" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ arn: S.String, policy: SensitiveString, revisionId: S.String }),
      ).annotate({ identifier: "GetResourcePolicyOutput" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/supplychain/managed-policies/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSupplyChainManagedPolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ id: S.String, arn: S.String, managedBy: S.String, policy: __S(742, __c23, 6) }),
      ).annotate({ identifier: "GetSupplyChainManagedPolicyResponse" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/supplychain/policies/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSupplyChainPolicyRequest" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/supplychain/policy-exceptions/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSupplyChainPolicyExceptionRequest" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ vulnerabilityId: S.String.pipe(T.HttpLabel("vulnerabilityId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/supplychain/vulnerabilities/{vulnerabilityId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetVulnerabilityRequest" });
    case 1:
      return S.Array(S.Number);
    case 2:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          malicious: S.optional(S.Boolean),
          severity: S.optional(S.String),
          analysisState: S.optional(S.String),
          description: S.optional(S.String),
          cwes: S.optional(__S(1857, __c58, 1)),
          advisoryUrls: S.optional(__S(3328, __c104, 0)),
        }),
      ).annotate({ identifier: "GetVulnerabilityResponse" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpLabel("environmentId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/environments/{environmentId}/collectors" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAssociatedCollectorsInput" });
    case 1:
      return S.Array(__S(2752, __c86, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ associatedCollectors: __S(1889, __c59, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAssociatedCollectorsOutput" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          collectorId: S.String.pipe(T.HttpLabel("collectorId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/collectors/{collectorId}/environments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAssociatedEnvironmentsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ associatedEnvironments: __S(1953, __c61, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAssociatedEnvironmentsOutput" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String,
          environmentArn: S.String,
          name: S.String,
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "AssociatedEnvironment" });
    case 1:
      return S.Array(__S(1952, __c61, 0));
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpLabel("environmentId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/environments/{environmentId}/code-findings" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListCodeFindingsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          findingId: S.String,
          findingArn: S.String,
          environmentId: S.String,
          source: S.String,
          sourceFindingId: S.String,
          reportedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
          statusUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          scanRunId: S.optional(S.String),
          statusMessage: S.optional(S.String),
          discardReason: S.optional(S.String),
          discardReasoning: S.optional(S.String),
          duplicateOfIssueId: S.optional(S.String),
          createdIssueId: S.optional(S.String),
          completedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          sourceRepository: S.optional(__S(1248, __c39, 0)),
          type: S.String,
          title: S.String,
          severity: S.String,
          category: S.optional(S.String),
          filePath: S.optional(S.String),
          notPursuedReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "FindingSummary" });
    case 2:
      return S.Array(__S(1985, __c62, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(1986, __c62, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListCodeFindingsOutput" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpLabel("environmentId")),
          issueId: S.String.pipe(T.HttpLabel("issueId")),
          artifactType: S.optional(S.String).pipe(T.HttpQuery("artifactType")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/environments/{environmentId}/code-issues/{issueId}/artifacts",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListCodeIssueArtifactsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          artifactId: S.String,
          artifactType: S.String,
          mediaType: S.String,
          producer: __S(1376, __c43, 0),
          contentSizeBytes: S.Number,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "IssueArtifactItem" });
    case 2:
      return S.Array(__S(2017, __c63, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(2018, __c63, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListCodeIssueArtifactsOutput" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpLabel("environmentId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/environments/{environmentId}/code-issues" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListCodeIssuesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sourceRepository: S.optional(__S(1248, __c39, 0)),
          issueId: S.String,
          issueArn: S.String,
          name: S.String,
          severity: S.optional(S.String),
          confidence: S.optional(S.Number),
          status: S.String,
          phase: S.optional(S.String),
          statusReason: S.optional(S.String),
          statusMessage: S.optional(S.String),
          statusUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "IssueSummary" });
    case 2:
      return S.Array(__S(2049, __c64, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(2050, __c64, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListCodeIssuesOutput" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpLabel("environmentId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/environments/{environmentId}/code-scans" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListCodeScansInput" });
    case 1:
      return S.Array(__S(352, __c11, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ scans: __S(2081, __c65, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListCodeScansOutput" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(T.Http({ method: "GET", uri: "/collectors" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListCollectorsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          collectorId: S.String,
          collectorArn: S.String,
          type: S.String,
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "CollectorSummary" });
    case 2:
      return S.Array(__S(2113, __c66, 1));
    case 3:
      return S.suspend(() => S.Struct({ items: __S(2114, __c66, 2) })).annotate({
        identifier: "ListCollectorsOutput",
      });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          decisionId: S.String.pipe(T.HttpLabel("decisionId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/supplychain/package-decisions/{decisionId}/evidence" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDecisionEvidenceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ baselineArn: S.String, vulnerabilityIds: S.optional(__S(3328, __c104, 0)) }),
      ).annotate({ identifier: "MandatoryBaselineEvidence" });
    case 2:
      return S.suspend(() =>
        S.Struct({ policyArn: S.String, ruleId: S.String, enforcementMode: S.String }),
      ).annotate({ identifier: "PolicyRuleMatchEvidence" });
    case 3:
      return S.suspend(() =>
        S.Struct({ exceptionArn: S.String, policyArn: S.String, ruleIds: __S(3328, __c104, 0) }),
      ).annotate({ identifier: "PolicyExceptionEvidence" });
    case 4:
      return S.Union([
        /*@__PURE__*/ S.Struct({ mandatoryBaseline: __S(2145, __c67, 1) }),
        /*@__PURE__*/ S.Struct({ policyRuleMatch: __S(2146, __c67, 2) }),
        /*@__PURE__*/ S.Struct({ policyException: __S(2147, __c67, 3) }),
      ]);
    case 5:
      return S.Array(__S(2148, __c67, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({ evidence: __S(2149, __c67, 5), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDecisionEvidenceResponse" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/environments" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListEnvironmentsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ items: __S(1953, __c61, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListEnvironmentsOutput" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/integrations" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListIntegrationsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          integrationId: S.String,
          integrationArn: S.String,
          name: S.String,
          integrationType: S.String,
          providerDetails: __S(1603, __c50, 3),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          kmsKeyId: S.optional(S.String),
        }),
      ).annotate({ identifier: "IntegrationSummary" });
    case 2:
      return S.Array(__S(2209, __c69, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(2210, __c69, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListIntegrationsOutput" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          completedAfter: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("completedAfter"),
          ),
          completedBefore: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))).pipe(
            T.HttpQuery("completedBefore"),
          ),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/supplychain/package-decisions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPackageDecisionsRequest" });
    case 1:
      return S.Array(__S(1664, __c52, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ decisions: __S(2241, __c70, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPackageDecisionsResponse" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpQuery("environmentId")),
          pentestId: S.String.pipe(T.HttpLabel("pentestId")),
          actorIdentifier: S.String.pipe(T.HttpQuery("actorIdentifier")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/pentests/{pentestId}/actor-messages" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPentestActorMessagesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sender: S.optional(SensitiveString),
          subject: S.optional(SensitiveString),
          body: S.optional(SensitiveString),
          receivedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "PentestActorMessage" });
    case 2:
      return S.Array(__S(2273, __c71, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ messages: S.optional(__S(2274, __c71, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPentestActorMessagesOutput" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          pentestJobId: S.String.pipe(T.HttpQuery("pentestJobId")),
          environmentId: S.String.pipe(T.HttpQuery("environmentId")),
          prefix: S.optional(S.String).pipe(T.HttpQuery("prefix")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/pentest-discovered-endpoints" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPentestDiscoveredEndpointsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          uri: S.String,
          pentestJobId: S.String,
          taskId: S.String,
          environmentId: S.String,
          evidence: S.optional(SensitiveString),
          operation: S.optional(S.String),
          description: S.optional(S.String),
        }),
      ).annotate({ identifier: "PentestDiscoveredEndpoint" });
    case 2:
      return S.Array(__S(2305, __c72, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          discoveredEndpoints: S.optional(__S(2306, __c72, 2)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListPentestDiscoveredEndpointsOutput" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ path: S.String, message: S.String })).annotate({
        identifier: "ValidationExceptionField",
      });
    case 1:
      return S.Array(__S(2336, __c73, 0));
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          pentestJobId: S.optional(S.String).pipe(T.HttpQuery("pentestJobId")),
          environmentId: S.String.pipe(T.HttpQuery("environmentId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          riskLevel: S.optional(S.String).pipe(T.HttpQuery("riskLevel")),
          status: S.optional(S.String).pipe(T.HttpQuery("status")),
          confidence: S.optional(S.String).pipe(T.HttpQuery("confidence")),
          name: S.optional(S.String).pipe(T.HttpQuery("name")),
          riskType: S.optional(S.String).pipe(T.HttpQuery("riskType")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/pentest-findings" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListPentestFindingsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          findingId: S.String,
          environmentId: S.String,
          pentestId: S.optional(S.String),
          pentestJobId: S.optional(S.String),
          name: S.optional(S.String),
          status: S.optional(S.String),
          riskType: S.optional(S.String),
          riskLevel: S.optional(S.String),
          confidence: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          validationStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "PentestFindingSummary" });
    case 2:
      return S.Array(__S(2369, __c74, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          findingsSummaries: S.optional(__S(2370, __c74, 2)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListPentestFindingsOutput" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpQuery("environmentId")),
          integrationId: S.optional(S.String).pipe(T.HttpQuery("integrationId")),
          resourceType: S.optional(S.String).pipe(T.HttpQuery("resourceType")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/pentest-integrated-resources" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPentestIntegratedResourcesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          providerResourceId: S.String,
          owner: S.String,
          reference: S.optional(S.String),
          instanceUrl: S.optional(S.String),
          accessType: S.optional(S.String),
        }),
      ).annotate({ identifier: "PentestGitHubRepositoryMetadata" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          providerResourceId: S.String,
          namespace: S.String,
          reference: S.optional(S.String),
          instanceUrl: S.optional(S.String),
          accessType: S.optional(S.String),
        }),
      ).annotate({ identifier: "PentestGitLabRepositoryMetadata" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ githubRepository: __S(2401, __c75, 1) }),
        /*@__PURE__*/ S.Struct({ gitlabRepository: __S(2402, __c75, 2) }),
      ]);
    case 4:
      return S.suspend(() =>
        S.Struct({
          integrationId: S.String,
          resource: __S(2403, __c75, 3),
          capabilities: S.optional(__S(2433, __c76, 1)),
        }),
      ).annotate({ identifier: "PentestIntegratedResourceSummary" });
    case 5:
      return S.Array(__S(2404, __c75, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          integratedResourceSummaries: __S(2405, __c75, 5),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListPentestIntegratedResourcesOutput" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ remediateCode: S.optional(S.Boolean) })).annotate({
        identifier: "PentestGitHubResourceCapabilities",
      });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ github: __S(2432, __c76, 0) }),
        /*@__PURE__*/ S.Struct({ gitlab: __S(2432, __c76, 0) }),
      ]);
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          pentestId: S.String.pipe(T.HttpQuery("pentestId")),
          environmentId: S.String.pipe(T.HttpQuery("environmentId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          jobType: S.optional(S.String).pipe(T.HttpQuery("jobType")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/pentest-jobs" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListPentestJobsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          pentestJobId: S.String,
          pentestId: S.String,
          title: S.optional(S.String),
          status: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          jobType: S.optional(S.String),
        }),
      ).annotate({ identifier: "PentestJobSummary" });
    case 2:
      return S.Array(__S(2465, __c77, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          pentestJobSummaries: S.optional(__S(2466, __c77, 2)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListPentestJobsOutput" });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpQuery("environmentId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          pentestJobId: S.String.pipe(T.HttpLabel("pentestJobId")),
          stepName: S.optional(S.String).pipe(T.HttpQuery("stepName")),
          categoryName: S.optional(S.String).pipe(T.HttpQuery("categoryName")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/pentest-jobs/{pentestJobId}/tasks" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPentestJobTasksInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          taskId: S.String,
          pentestId: S.optional(S.String),
          pentestJobId: S.optional(S.String),
          environmentId: S.optional(S.String),
          title: S.optional(S.String),
          riskType: S.optional(S.String),
          executionStatus: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          taskHours: S.optional(S.Number),
        }),
      ).annotate({ identifier: "PentestTaskSummary" });
    case 2:
      return S.Array(__S(2497, __c78, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          taskSummaries: S.optional(__S(2498, __c78, 2)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListPentestJobTasksOutput" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          environmentId: S.String.pipe(T.HttpQuery("environmentId")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/pentests" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListPentestsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          pentestId: S.String,
          environmentId: S.String,
          title: S.String,
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "PentestSummary" });
    case 2:
      return S.Array(__S(2529, __c79, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          pentestSummaries: S.optional(__S(2530, __c79, 2)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListPentestsOutput" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          pentestId: S.String.pipe(T.HttpQuery("pentestId")),
          environmentId: S.String.pipe(T.HttpQuery("environmentId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/pentest-threat-model-runs" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPentestThreatModelRunsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          pentestThreatModelRunId: S.String,
          pentestId: S.String,
          environmentId: S.optional(S.String),
          title: S.optional(S.String),
          status: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "PentestThreatModelRunSummary" });
    case 2:
      return S.Array(__S(2561, __c80, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          pentestThreatModelRunSummaries: __S(2562, __c80, 2),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListPentestThreatModelRunsOutput" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          pentestThreatModelRunId: S.String.pipe(T.HttpQuery("pentestThreatModelRunId")),
          environmentId: S.String.pipe(T.HttpQuery("environmentId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/pentest-threats" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListPentestThreatsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          threatId: S.optional(S.String),
          pentestThreatModelRunId: S.optional(S.String),
          title: S.optional(S.String),
          statement: S.optional(SensitiveString),
          severity: S.optional(S.String),
          status: S.optional(S.String),
          stride: S.optional(__S(3200, __c100, 0)),
          createdBy: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "PentestThreatSummary" });
    case 2:
      return S.Array(__S(2593, __c81, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ threats: __S(2594, __c81, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPentestThreatsOutput" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyType: S.optional(S.String).pipe(T.HttpQuery("policyType")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/supplychain/policies" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListSupplyChainPoliciesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          policyType: S.String,
          arn: S.String,
          name: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "PolicySummary" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          policyType: S.String,
          arn: S.String,
          managedBy: S.String,
          name: S.String,
        }),
      ).annotate({ identifier: "ManagedPolicySummary" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ policy: __S(2625, __c82, 1) }),
        /*@__PURE__*/ S.Struct({ managedPolicy: __S(2626, __c82, 2) }),
      ]);
    case 4:
      return S.Array(__S(2627, __c82, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ policies: __S(2628, __c82, 4), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListSupplyChainPoliciesResponse" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/supplychain/policy-exceptions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListSupplyChainPolicyExceptionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          name: S.String,
          policyArn: S.String,
          ruleIds: __S(3328, __c104, 0),
          status: S.String,
          expiresAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "PolicyExceptionSummary" });
    case 2:
      return S.Array(__S(2657, __c83, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ exceptions: __S(2658, __c83, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListSupplyChainPolicyExceptionsResponse" });
  }
}
function __c84(j: number): any {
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
      return S.suspend(() => S.Struct({ tags: S.optional(__S(416, __c13, 0)) })).annotate({
        identifier: "ListTagsForResourceOutput",
      });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpLabel("environmentId")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          collectorArn: S.String,
          collectorDataAccessRoleArn: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/environments/{environmentId}/collectors" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AssociateCollectorInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String,
          environmentArn: S.String,
          associatedCollector: __S(2752, __c86, 0),
        }),
      ).annotate({ identifier: "AssociateCollectorOutput" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ collectorId: S.String, collectorArn: S.String })).annotate({
        identifier: "AssociatedCollector",
      });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/target-domains" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListTargetDomainsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          targetDomainId: S.String,
          domainName: S.String,
          verificationStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "TargetDomainSummary" });
    case 2:
      return S.Array(__S(2785, __c87, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          targetDomainSummaries: S.optional(__S(2786, __c87, 2)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListTargetDomainsOutput" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          arn: S.String,
          policy: S.optional(SensitiveString),
          expectedRevisionId: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "PUT", uri: "/resourcepolicy" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutResourcePolicyInput" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ providerType: S.String, name: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/integration-authorizations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartIntegrationAuthorizationInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          state: SensitiveString,
          codeChallenge: S.String,
          codeChallengeMethod: S.String,
          expiresAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "StartIntegrationAuthorizationOutput" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String,
          pentestJobId: S.String,
          findingIds: __S(3328, __c104, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/pentest-code-remediations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartPentestCodeRemediationInput" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String,
          pentestId: S.String.pipe(T.HttpLabel("pentestId")),
          jobType: S.optional(S.String),
          selectedFindingIds: S.optional(__S(3328, __c104, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/pentests/{pentestId}/jobs" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartPentestJobInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          title: S.optional(S.String),
          status: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          pentestId: S.optional(S.String),
          pentestJobId: S.optional(S.String),
          environmentId: S.optional(S.String),
        }),
      ).annotate({ identifier: "StartPentestJobOutput" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String,
          pentestId: S.String.pipe(T.HttpLabel("pentestId")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/pentests/{pentestId}/threat-model-runs" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartPentestThreatModelRunInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          pentestThreatModelRunId: S.String,
          pentestId: S.optional(S.String),
          environmentId: S.optional(S.String),
          title: S.optional(S.String),
          status: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "StartPentestThreatModelRunOutput" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String,
          pentestJobId: S.String.pipe(T.HttpLabel("pentestJobId")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/pentest-jobs/{pentestJobId}/stop" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StopPentestJobInput" });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String,
          pentestThreatModelRunId: S.String.pipe(T.HttpLabel("pentestThreatModelRunId")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/pentest-threat-model-runs/{pentestThreatModelRunId}/stop",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StopPentestThreatModelRunInput" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tags: __S(416, __c13, 0),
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
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tagKeys: __S(3328, __c104, 0).pipe(T.HttpQuery("tagKeys")),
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
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ pentestIds: __S(3328, __c104, 0), environmentId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/pentests:batch-delete" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchDeletePentestsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ pentestId: S.optional(S.String), reason: S.optional(S.String) }),
      ).annotate({ identifier: "DeletePentestFailure" });
    case 2:
      return S.Array(__S(3105, __c97, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          deleted: S.optional(__S(3265, __c102, 1)),
          failed: S.optional(__S(3106, __c97, 2)),
        }),
      ).annotate({ identifier: "BatchDeletePentestsOutput" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ logGroup: S.optional(S.String), logStream: S.optional(S.String) }),
      ).annotate({ identifier: "PentestCloudWatchLog" });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ s3Location: S.optional(S.String) })).annotate({
        identifier: "PentestDocumentInfo",
      });
    case 1:
      return S.Array(__S(3168, __c99, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          integrationId: S.String,
          providerResourceId: S.String,
          branch: S.optional(S.String),
        }),
      ).annotate({ identifier: "PentestIntegratedRepository" });
    case 3:
      return S.Array(__S(3170, __c99, 2));
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ uri: S.optional(S.String) })).annotate({
        identifier: "PentestEndpoint",
      });
    case 1:
      return S.Array(__S(3232, __c101, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ providerType: S.optional(S.String), value: S.optional(SensitiveString) }),
      ).annotate({ identifier: "PentestAuthentication" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          identifier: S.optional(S.String),
          uris: S.optional(__S(3328, __c104, 0)),
          authentication: S.optional(__S(3234, __c101, 2)),
          description: S.optional(S.String),
          enableEmailMfa: S.optional(S.Boolean),
          mfaForwardingAddress: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "PentestActor" });
    case 4:
      return S.Array(__S(3235, __c101, 3));
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ inlinePem: SensitiveString }),
        /*@__PURE__*/ S.Struct({ s3Location: S.String }),
      ]);
    case 6:
      return S.suspend(() => S.Struct({ source: __S(3237, __c101, 5) })).annotate({
        identifier: "PentestTrustedCaCertificate",
      });
    case 7:
      return S.Array(__S(3238, __c101, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ name: S.String, secretArn: S.String, origins: __S(3328, __c104, 0) }),
      ).annotate({ identifier: "PentestClientCertificate" });
    case 9:
      return S.Array(__S(3240, __c101, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({
          vpcArn: S.optional(S.String),
          securityGroupArns: S.optional(__S(3328, __c104, 0)),
          subnetArns: S.optional(__S(3328, __c104, 0)),
        }),
      ).annotate({ identifier: "PentestVpcConfig" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          effect: S.optional(S.String),
          pattern: S.optional(S.String),
          networkTrafficRuleType: S.optional(S.String),
        }),
      ).annotate({ identifier: "PentestNetworkTrafficRule" });
    case 12:
      return S.Array(__S(3243, __c101, 11));
    case 13:
      return S.suspend(() =>
        S.Struct({
          rules: S.optional(__S(3244, __c101, 12)),
          customHeaders: S.optional(__S(3361, __c105, 1)),
        }),
      ).annotate({ identifier: "PentestNetworkTrafficConfig" });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          pentestId: S.String,
          title: S.String,
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          assets: __S(3296, __c103, 0),
          excludeRiskTypes: S.optional(__S(3200, __c100, 0)),
          serviceRole: S.optional(S.String),
          logConfig: S.optional(__S(3136, __c98, 0)),
          vpcConfig: S.optional(__S(3242, __c101, 10)),
          environmentId: S.String,
          networkTrafficConfig: S.optional(__S(3245, __c101, 13)),
          codeRemediationStrategy: S.optional(S.String),
          threatModelingStrategy: S.optional(S.String),
          cleanUpStrategy: S.optional(S.String),
          disableManagedSkills: S.optional(__S(3200, __c100, 0)),
          maxTaskHours: S.optional(S.Number),
        }),
      ).annotate({ identifier: "Pentest" });
    case 1:
      return S.Array(__S(3264, __c102, 0));
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          endpoints: S.optional(__S(3233, __c101, 1)),
          actors: S.optional(__S(3236, __c101, 4)),
          documents: S.optional(__S(3169, __c99, 1)),
          sourceCode: S.optional(__S(3169, __c99, 1)),
          integratedRepositories: S.optional(__S(3171, __c99, 3)),
          trustedCaCertificates: S.optional(__S(3239, __c101, 7)),
          clientCertificates: S.optional(__S(3241, __c101, 9)),
        }),
      ).annotate({ identifier: "PentestAssets" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.optional(S.String), value: S.optional(SensitiveString) }),
      ).annotate({ identifier: "PentestCustomHeader" });
    case 1:
      return S.Array(__S(3360, __c105, 0));
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ set: __S(448, __c14, 0) }),
        /*@__PURE__*/ S.Struct({ remove: __S(992, __c31, 0) }),
      ]);
    case 1:
      return S.suspend(() =>
        S.Struct({
          collectorId: S.String.pipe(T.HttpLabel("collectorId")),
          name: S.optional(S.String),
          kubernetesClusterRole: S.optional(__S(3392, __c106, 0)),
        })
          .pipe(S.encodeKeys({ kubernetesClusterRole: "k8ClusterRole" }))
          .pipe(
            T.all(
              T.Http({ method: "PATCH", uri: "/collectors/{collectorId}" }),
              svc,
              auth,
              proto,
              ver,
              rules,
            ),
          ),
      ).annotate({ identifier: "UpdateCollectorInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          collectorId: S.String,
          collectorArn: S.String,
          type: S.String,
          status: S.String,
          configRecorderArn: S.optional(S.String),
          kubernetesClusterRoleArn: S.optional(S.String),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }).pipe(S.encodeKeys({ kubernetesClusterRoleArn: "k8ClusterRole" })),
      ).annotate({ identifier: "UpdateCollectorOutput" });
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String.pipe(T.HttpLabel("environmentId")),
          name: S.optional(S.String),
          configuration: S.optional(__S(546, __c17, 2)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/environments/{environmentId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateEnvironmentInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String,
          environmentArn: S.String,
          name: S.String,
          status: S.String,
          statusMessage: S.optional(S.String),
          statusUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          configuration: __S(1539, __c48, 3),
        }),
      ).annotate({ identifier: "UpdateEnvironmentOutput" });
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.Union([/*@__PURE__*/ S.Struct({ s3: __S(448, __c14, 0) })]);
    case 1:
      return S.suspend(() =>
        S.Struct({
          integrationId: S.String.pipe(T.HttpLabel("integrationId")),
          providerConfiguration: __S(3456, __c108, 0),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/integrations/{integrationId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateIntegrationInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          integrationId: S.String,
          integrationArn: S.String,
          name: S.String,
          integrationType: S.String,
          providerDetails: __S(1603, __c50, 3),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "UpdateIntegrationOutput" });
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          pentestId: S.String.pipe(T.HttpLabel("pentestId")),
          title: S.optional(S.String),
          assets: S.optional(__S(3296, __c103, 0)),
          excludeRiskTypes: S.optional(__S(3200, __c100, 0)),
          serviceRole: S.optional(S.String),
          logConfig: S.optional(__S(3136, __c98, 0)),
          environmentId: S.String,
          networkTrafficConfig: S.optional(__S(3245, __c101, 13)),
          codeRemediationStrategy: S.optional(S.String),
          threatModelingStrategy: S.optional(S.String),
          cleanUpStrategy: S.optional(S.String),
          disableManagedSkills: S.optional(__S(3200, __c100, 0)),
          vpcConfig: S.optional(__S(3242, __c101, 10)),
          maxTaskHours: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/pentests/{pentestId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdatePentestInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          pentestId: S.String,
          title: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          assets: S.optional(__S(3296, __c103, 0)),
          excludeRiskTypes: S.optional(__S(3200, __c100, 0)),
          logConfig: S.optional(__S(3136, __c98, 0)),
          environmentId: S.optional(S.String),
          serviceRole: S.optional(S.String),
          cleanUpStrategy: S.optional(S.String),
          maxTaskHours: S.optional(S.Number),
        }),
      ).annotate({ identifier: "UpdatePentestOutput" });
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          findingId: S.String.pipe(T.HttpLabel("findingId")),
          environmentId: S.String,
          riskLevel: S.optional(S.String),
          status: S.optional(S.String),
          customerNote: S.optional(SensitiveString),
          name: S.optional(S.String),
          description: S.optional(SensitiveString),
          riskType: S.optional(S.String),
          riskScore: S.optional(S.String),
          attackScript: S.optional(SensitiveString),
          reasoning: S.optional(SensitiveString),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/pentest-findings/{findingId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdatePentestFindingInput" });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String, providerResourceId: S.optional(S.String), owner: S.String }),
      ).annotate({ identifier: "PentestGitHubRepositoryResource" });
    case 1:
      return S.suspend(() =>
        S.Struct({ name: S.String, providerResourceId: S.optional(S.String), namespace: S.String }),
      ).annotate({ identifier: "PentestGitLabRepositoryResource" });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ githubRepository: __S(3552, __c111, 0) }),
        /*@__PURE__*/ S.Struct({ gitlabRepository: __S(3553, __c111, 1) }),
      ]);
    case 3:
      return S.suspend(() =>
        S.Struct({ resource: __S(3554, __c111, 2), capabilities: S.optional(__S(2433, __c76, 1)) }),
      ).annotate({ identifier: "PentestIntegratedResourceInputItem" });
    case 4:
      return S.Array(__S(3555, __c111, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String,
          integrationId: S.String,
          items: __S(3556, __c111, 4),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/pentest-integrated-resources" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdatePentestIntegratedResourcesInput" });
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")), policy: __S(742, __c23, 6) }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/supplychain/policies/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateSupplyChainPolicyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          policy: __S(742, __c23, 6),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "UpdateSupplyChainPolicyResponse" });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String.pipe(T.HttpLabel("id")), exception: __S(864, __c27, 0) }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/supplychain/policy-exceptions/{id}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateSupplyChainPolicyExceptionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          exception: __S(864, __c27, 0),
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "UpdateSupplyChainPolicyExceptionResponse" });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          targetDomainId: S.String.pipe(T.HttpLabel("targetDomainId")),
          verificationMethod: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/target-domains/{targetDomainId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateTargetDomainInput" });
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ targetDomainId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/target-domains/verify" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "VerifyTargetDomainInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          targetDomainId: S.optional(S.String),
          domainName: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          verifiedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          status: S.optional(S.String),
          verificationStatusReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "VerifyTargetDomainOutput" });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ environmentId: S.String, findingIds: __S(3328, __c104, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/pentest-findings:batch-get" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchGetPentestFindingsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          repoName: S.optional(S.String),
          codeDiffLink: S.optional(SensitiveString),
          pullRequestLink: S.optional(S.String),
          status: S.optional(S.String),
          statusCode: S.optional(S.String),
          statusReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "PentestCodeRemediationTaskDetails" });
    case 2:
      return S.Array(__S(3713, __c116, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          status: S.String,
          statusReason: S.optional(S.String),
          taskDetails: S.optional(__S(3714, __c116, 2)),
        }),
      ).annotate({ identifier: "PentestCodeRemediationTask" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          scriptType: S.optional(S.String),
          scriptUrl: S.optional(SensitiveString),
          instructions: S.optional(SensitiveString),
          envVars: S.optional(__S(3361, __c105, 1)),
        }),
      ).annotate({ identifier: "PentestVerificationScript" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String,
          findingId: S.String,
          pentestId: S.optional(S.String),
          pentestJobId: S.optional(S.String),
          taskId: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(SensitiveString),
          status: S.optional(S.String),
          riskType: S.optional(S.String),
          riskLevel: S.optional(S.String),
          riskScore: S.optional(S.String),
          reasoning: S.optional(SensitiveString),
          confidence: S.optional(S.String),
          attackScript: S.optional(SensitiveString),
          codeRemediationTask: S.optional(__S(3715, __c116, 3)),
          lastUpdatedBy: S.optional(S.String),
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          remediationCode: S.optional(SensitiveString),
          customerNote: S.optional(SensitiveString),
          verificationScript: S.optional(__S(3716, __c116, 4)),
          validationStatus: S.optional(S.String),
          alignmentRationale: S.optional(SensitiveString),
          originalFindingId: S.optional(S.String),
          revalidationJobIds: S.optional(__S(3328, __c104, 0)),
        }),
      ).annotate({ identifier: "PentestFinding" });
    case 6:
      return S.Array(__S(3717, __c116, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          findings: S.optional(__S(3718, __c116, 6)),
          notFound: S.optional(__S(3328, __c104, 0)),
        }),
      ).annotate({ identifier: "BatchGetPentestFindingsOutput" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
