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
const svc = /*@__PURE__*/ T.AwsApiService({ sdkId: "AmplifyGen3", serviceShapeName: "Omega" });
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "amplifygen3" });
const ver = /*@__PURE__*/ T.ServiceVersion("2025-09-18");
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
              `https://amplifygen3-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://amplifygen3.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://amplifygen3.{R}.api.aws","properties":{},"headers":{}}',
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
  prefix: "AmplifyGen3",
  service: "AmplifyGen3",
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
export class GitConnectionDisconnectedException
  extends /*@__PURE__*/ S.TaggedError<GitConnectionDisconnectedException>()(
    "GitConnectionDisconnectedException",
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
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withBadRequestError) {}
export class RoleNotAssumableException
  extends /*@__PURE__*/ S.TaggedError<RoleNotAssumableException>()(
    "RoleNotAssumableException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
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
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      quotaCode: /*@__PURE__*/ S.optional(S.String),
      serviceCode: /*@__PURE__*/ S.optional(S.String),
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
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type AppName = string;
export type EnvironmentName = string;
export type CommitSha = string;
export type PullRequestNumber = string;
export interface AcceptForkPullRequestDeploymentRequest {
  AppName: string;
  EnvironmentName: string;
  CommitSha: string;
  PullRequestNumber?: string | undefined;
}
export type ForkPullRequestAcceptanceOutcome = "ACCEPTED" | "ALREADY_ACCEPTED" | (string & {});
export interface AcceptForkPullRequestDeploymentResponse {
  Outcome: ForkPullRequestAcceptanceOutcome;
}
export type AliasName = string;
export interface CancelGradualRolloutRequest {
  AppName: string;
  EnvironmentName: string;
  AliasName: string;
}
export interface CancelGradualRolloutResponse {}
export interface AppGitHubSourceRequest {
  RepositoryUrl: string;
  ProductionBranch: string;
}
export interface AppGitLabSourceRequest {
  RepositoryUrl: string;
  Owner: string;
  ProductionBranch: string;
}
export type AppSourceConfigRequest =
  | { GitHubSource: AppGitHubSourceRequest; GitLabSource?: undefined }
  | { GitHubSource?: undefined; GitLabSource: AppGitLabSourceRequest };
export interface AppBuildConfigRequest {
  InstallCommand?: string | undefined;
  BuildCommand?: string | undefined;
  RootDirectory?: string | undefined;
  OutputDirectory?: string | undefined;
}
export interface AppWebConfigRequest {
  BuildConfig?: AppBuildConfigRequest | undefined;
}
export type MigrationsDirectory = string;
export interface AppBackendRequest {
  MigrationsDirectory?: string | undefined;
}
export type AppEnvironmentType = "PRODUCTION" | "PREVIEW" | (string & {});
export type EnvironmentRoleArn = string;
export type EnvironmentRolePermissionMode = "SCOPED" | "FULL" | (string & {});
export interface EnvironmentPermissionsConfigRequest {
  ExecutionRoleArn: string;
  PermissionMode?: EnvironmentRolePermissionMode | undefined;
}
export type NetworkConnectorArn = string;
export interface EnvironmentNetworkConfigRequest {
  BuildNetworkConnectorArn?: string | undefined;
  ComputeNetworkConnectorArn?: string | undefined;
}
export type AuthConfigDocument = string;
export interface DatabaseConfigRequest {
  MaxBackendCapacityUnits?: number | undefined;
  BackupRetentionDays?: number | undefined;
}
export interface EnvironmentBackendConfigRequest {
  Auth?: string | undefined;
  Database?: DatabaseConfigRequest | undefined;
}
export interface DefaultEnvironmentConfiguration {
  EnvironmentType: AppEnvironmentType;
  EnvironmentPermissionsConfig: EnvironmentPermissionsConfigRequest;
  EnvironmentNetworkConfig?: EnvironmentNetworkConfigRequest | undefined;
  Backend?: EnvironmentBackendConfigRequest | undefined;
}
export type DefaultEnvironmentsConfiguration = DefaultEnvironmentConfiguration[];
export type TagMap = { [key: string]: string | undefined };
export interface CreateAppRequest {
  AppName: string;
  SourceConfig?: AppSourceConfigRequest | undefined;
  Web?: AppWebConfigRequest | undefined;
  Backend?: AppBackendRequest | undefined;
  DefaultEnvironmentsConfiguration: DefaultEnvironmentConfiguration[];
  Tags?: { [key: string]: string | undefined } | undefined;
}
export type AppArn = string;
export interface CreateAppResponse {
  AppArn: string;
}
export interface DeploymentGitSourceRequest {
  GitRef: string;
}
export type SourceUploadId = string;
export type SourceType = "SOURCE_CODE" | "PREBUILT_ARTIFACT" | (string & {});
export interface DeploymentManualUploadSourceRequest {
  SourceUploadId: string;
  SourceType: SourceType;
}
export type DeploymentSourceConfigRequest =
  | { GitSource: DeploymentGitSourceRequest; ManualUploadSource?: undefined }
  | { GitSource?: undefined; ManualUploadSource: DeploymentManualUploadSourceRequest };
export type Description = string;
export type BranchArn = string;
export type PublishableKeyAction = "REUSE" | "CREATE_NEW" | (string & {});
export interface CreateDeploymentRequest {
  AppName: string;
  EnvironmentName: string;
  SourceConfig?: DeploymentSourceConfigRequest | undefined;
  Description?: string | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
  BranchArn?: string | undefined;
  PublishableKeyAction?: PublishableKeyAction | undefined;
}
export type DeploymentId = string;
export type DeploymentArn = string;
export type DeploymentStatus =
  | "QUEUED"
  | "IN_PROGRESS"
  | "SUCCEEDED"
  | "FAILED"
  | "EXPIRED"
  | "CANCELLED"
  | (string & {});
export interface CreateDeploymentResponse {
  DeploymentId: string;
  DeploymentArn: string;
  Status: DeploymentStatus;
}
export type CustomDomainName = string;
export type AliasArn = string;
export interface AliasRouting {
  AliasArn: string;
}
export type RedirectTargetUrl = string;
export type RedirectStatusCode = "HTTP_301" | "HTTP_302" | "HTTP_307" | "HTTP_308" | (string & {});
export interface RedirectRouting {
  TargetUrl: string;
  StatusCode: RedirectStatusCode;
}
export type Routing =
  | { alias: AliasRouting; redirect?: undefined }
  | { alias?: undefined; redirect: RedirectRouting };
export type DnsManagementType = "ROUTE_53" | "MANUAL" | "NS_DELEGATION" | (string & {});
export interface CreateDomainAssociationRequest {
  AppName: string;
  DomainName: string;
  Routing: Routing;
  DnsManagementType: DnsManagementType;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export type DomainAssociationArn = string;
export type DomainAssociationStatus =
  | "CREATING"
  | "PENDING_CERTIFICATE_VALIDATION"
  | "PENDING_OWNERSHIP_VALIDATION"
  | "PENDING_DNS_VALIDATION"
  | "PENDING_NS_DELEGATION"
  | "PROVISIONING"
  | "ACTIVE"
  | "UPDATING"
  | "DELETING"
  | "CREATE_FAILED"
  | "UPDATE_FAILED"
  | "DELETE_FAILED"
  | (string & {});
export type DnsRecordType = "CNAME" | "TXT" | "A" | "AAAA" | "NS" | (string & {});
export type DnsRecordPurpose =
  | "CERTIFICATE_VALIDATION"
  | "OWNERSHIP_VERIFICATION"
  | "NAMESERVER_DELEGATION"
  | "DNS_VALIDATION"
  | (string & {});
export interface DnsRecord {
  Type: DnsRecordType;
  Name: string;
  Value: string;
  Purpose: DnsRecordPurpose;
}
export type DnsRecordList = DnsRecord[];
export interface CreateDomainAssociationResponse {
  DomainAssociationArn: string;
  DomainStatus: DomainAssociationStatus;
  DnsRecords: DnsRecord[];
}
export type BranchMatchPatterns = string[];
export type DeploymentTriggerEvent = "PUSH" | "PULL_REQUEST" | "FORK_PULL_REQUEST" | (string & {});
export type DeploymentTriggerEvents = DeploymentTriggerEvent[];
export interface EnvironmentGitSourceRequest {
  BranchMatchPatterns: string[];
  DeploymentTriggerEvents?: DeploymentTriggerEvent[] | undefined;
}
export type EnvironmentSourceConfigRequest = { GitSource: EnvironmentGitSourceRequest };
export type RolloutPreset =
  | "ALL_AT_ONCE"
  | "CANARY_10_PERCENT_5_MINUTES"
  | "CANARY_10_PERCENT_15_MINUTES"
  | "CANARY_10_PERCENT_30_MINUTES"
  | "LINEAR_10_PERCENT_EVERY_1_MINUTE"
  | "LINEAR_10_PERCENT_EVERY_3_MINUTES"
  | "LINEAR_10_PERCENT_EVERY_10_MINUTES"
  | (string & {});
export interface PresetConfig {
  Preset: RolloutPreset;
}
export type GradualRolloutConfig = { PresetConfig: PresetConfig };
export type EnvironmentAliasRoutingMode = "AUTO_ROUTE_TO_LATEST" | "MANUAL" | (string & {});
export interface EnvironmentAliasConfig {
  RoutingMode?: EnvironmentAliasRoutingMode | undefined;
}
export type SkewProtectionStatus = "ENABLED" | "DISABLED" | (string & {});
export type CookieMaxAgeSeconds = number;
export interface SkewProtectionConfig {
  Status?: SkewProtectionStatus | undefined;
  CookieMaxAgeSeconds?: number | undefined;
}
export interface EnvironmentWebConfigRequest {
  EnvironmentAliasConfig?: EnvironmentAliasConfig | undefined;
  SkewProtectionConfig?: SkewProtectionConfig | undefined;
}
export interface CreateEnvironmentRequest {
  AppName: string;
  EnvironmentName: string;
  EnvironmentRoleArn: string;
  EnvironmentRolePermissionMode?: EnvironmentRolePermissionMode | undefined;
  SourceConfig?: EnvironmentSourceConfigRequest | undefined;
  GradualRolloutConfig?: GradualRolloutConfig | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
  Web?: EnvironmentWebConfigRequest | undefined;
  NetworkConfig?: EnvironmentNetworkConfigRequest | undefined;
  Backend?: EnvironmentBackendConfigRequest | undefined;
}
export type EnvironmentArn = string;
export interface CreateEnvironmentResponse {
  EnvironmentArn: string;
}
export type IntegrationName = string;
export type IntegrationTypeId = string;
export interface S3Configuration {
  BucketArn: string;
}
export interface DsqlConfiguration {
  ClusterArn: string;
  DatabaseUser: string;
}
export interface BedrockConfiguration {
  RegionName: string;
  ModelId?: string | undefined;
}
export interface CustomConfiguration {
  ResourceArn?: string | undefined;
}
export type ResourceConfiguration =
  | { S3: S3Configuration; Dsql?: undefined; Bedrock?: undefined; Custom?: undefined }
  | { S3?: undefined; Dsql: DsqlConfiguration; Bedrock?: undefined; Custom?: undefined }
  | { S3?: undefined; Dsql?: undefined; Bedrock: BedrockConfiguration; Custom?: undefined }
  | { S3?: undefined; Dsql?: undefined; Bedrock?: undefined; Custom: CustomConfiguration };
export type EnvironmentVariableKey = string;
export type EnvironmentVariableValue = string | redacted.Redacted<string>;
export type EnvironmentVariableType = "PLAINTEXT" | "SENSITIVE" | (string & {});
export interface IntegrationEnvironmentVariableInput {
  Key: string;
  KeyOverride?: string | undefined;
  Value?: string | redacted.Redacted<string> | undefined;
  Type?: EnvironmentVariableType | undefined;
}
export type IntegrationEnvironmentVariableInputList = IntegrationEnvironmentVariableInput[];
export interface CreateIntegrationConfigurationRequest {
  IntegrationName: string;
  IntegrationTypeId: string;
  ResourceConfiguration?: ResourceConfiguration | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
  EnvironmentVariables?: IntegrationEnvironmentVariableInput[] | undefined;
}
export type IntegrationArn = string;
export interface CreateIntegrationConfigurationResponse {
  IntegrationArn: string;
}
export interface CreateIntegrationConnectionRequest {
  IntegrationArn: string;
  EnvironmentArn: string;
}
export type ConnectionId = string;
export interface CreateIntegrationConnectionResponse {
  ConnectionId: string;
  IntegrationName: string;
}
export type NetworkConnectorName = string;
export type SubnetId = string;
export type SubnetIdList = string[];
export type SecurityGroupId = string;
export type SecurityGroupIdList = string[];
export type NetworkConnectorRoleArn = string;
export interface CreateNetworkConnectorRequest {
  NetworkConnectorName: string;
  SubnetIds: string[];
  SecurityGroupIds: string[];
  NetworkConnectorRoleArn: string;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export type NetworkConnectorStatus =
  | "CREATING"
  | "ACTIVE"
  | "CREATE_FAILED"
  | "UPDATING"
  | "UPDATE_FAILED"
  | "DELETING"
  | "DELETE_FAILED"
  | (string & {});
export interface CreateNetworkConnectorResponse {
  Status: NetworkConnectorStatus;
}
export type Digest = string;
export interface ZipUploadRequest {
  Digest: string;
}
export interface CreateSourceUploadRequest {
  ZipUpload: ZipUploadRequest;
}
export type PresignedUrl = string | redacted.Redacted<string>;
export interface ZipUpload {
  Digest: string;
  UploadUrl: string | redacted.Redacted<string>;
  UrlExpiresAt: Date;
}
export interface CreateSourceUploadResponse {
  SourceUploadId: string;
  ZipUpload: ZipUpload;
  UploadExpiresAt: Date;
}
export interface DeleteAliasRequest {
  AppName: string;
  EnvironmentName: string;
  AliasName: string;
}
export interface DeleteAliasResponse {}
export interface DeleteAppRequest {
  AppName: string;
}
export interface DeleteAppResponse {}
export interface DeleteBackendFromAppRequest {
  AppName: string;
}
export interface DeleteBackendFromAppResponse {}
export type BranchName = string;
export interface DeleteBranchRequest {
  AppName: string;
  EnvironmentName: string;
  BranchName: string;
}
export interface DeleteBranchResponse {}
export interface DeleteDeploymentRequest {
  AppName: string;
  EnvironmentName: string;
  DeploymentId: string;
}
export interface DeleteDeploymentResponse {}
export interface DeleteDomainAssociationRequest {
  AppName: string;
  DomainName: string;
}
export interface DeleteDomainAssociationResponse {
  DomainStatus: DomainAssociationStatus;
}
export interface DeleteEnvironmentRequest {
  AppName: string;
  EnvironmentName: string;
}
export interface DeleteEnvironmentResponse {}
export type EnvironmentVariableKeyList = string[];
export interface DeleteEnvironmentVariablesRequest {
  AppName: string;
  EnvironmentName: string;
  Keys: string[];
}
export interface DeleteEnvironmentVariablesResponse {}
export type GitProvider = "GITHUB" | "GITLAB" | (string & {});
export type GitOwnerName = string;
export interface DeleteGitConnectionRequest {
  Provider: GitProvider;
  Owner: string;
}
export interface DeleteGitConnectionResponse {}
export interface DeleteIdentityProviderConfigRequest {
  AppName: string;
}
export interface DeleteIdentityProviderConfigResponse {}
export interface DeleteIntegrationConfigurationRequest {
  IntegrationName: string;
}
export interface DeleteIntegrationConfigurationResponse {}
export interface DeleteIntegrationConnectionRequest {
  ConnectionId: string;
}
export interface DeleteIntegrationConnectionResponse {}
export interface DeleteNetworkConnectorRequest {
  NetworkConnectorName: string;
}
export interface DeleteNetworkConnectorResponse {
  Status: NetworkConnectorStatus;
}
export interface DeleteSourceUploadRequest {
  SourceUploadId: string;
}
export interface DeleteSourceUploadResponse {}
export interface DisableAccessControlRequest {
  AppName: string;
  EnvironmentName: string;
}
export interface DisableAccessControlResponse {}
export type AccessControlScope = "ALL_DEPLOYMENTS" | "NON_ACTIVE_DEPLOYMENTS" | (string & {});
export type AccessRuleOperator =
  | "EQUALS"
  | "CONTAINS"
  | "BEGINS_WITH"
  | "ENDS_WITH"
  | (string & {});
export interface AccessRuleCondition {
  Key: string;
  Operator?: AccessRuleOperator | undefined;
  Value: string;
}
export type AccessRuleConditionList = AccessRuleCondition[];
export type AccessControlRule =
  | { AnyAuthenticatedUser: Record<string, never>; UserClaims?: undefined }
  | { AnyAuthenticatedUser?: undefined; UserClaims: AccessRuleCondition[] };
export type ClientToken = string;
export interface EnableAccessControlRequest {
  AppName: string;
  EnvironmentName: string;
  Scope?: AccessControlScope | undefined;
  Rule?: AccessControlRule | undefined;
  ClientToken?: string | undefined;
}
export type AccessControlStatus =
  | "ENABLING"
  | "ENABLED"
  | "ENABLE_FAILED"
  | "UPDATING"
  | "UPDATE_FAILED"
  | "DISABLING"
  | "DISABLED"
  | "DISABLE_FAILED"
  | (string & {});
export interface EnableAccessControlResponse {
  Status: AccessControlStatus;
  StatusReason?: string | undefined;
}
export interface GetAccessControlRequest {
  AppName: string;
  EnvironmentName: string;
}
export type ProviderType = "OIDC" | "IAM_IDENTITY_CENTER" | (string & {});
export interface GetAccessControlResponse {
  AppName: string;
  EnvironmentName: string;
  ProviderType?: ProviderType | undefined;
  Scope?: AccessControlScope | undefined;
  Rule?: AccessControlRule | undefined;
  Status: AccessControlStatus;
  StatusReason?: string | undefined;
  EnabledAt?: Date | undefined;
  UpdatedAt?: Date | undefined;
}
export interface GetAliasRequest {
  AppName: string;
  EnvironmentName: string;
  AliasName: string;
}
export type AliasType = "ENVIRONMENT" | "BRANCH" | "PULL_REQUEST" | (string & {});
export type AliasUrl = string;
export interface RoutingConfigEntry {
  DeploymentId: string;
  Weight: number;
}
export type RoutingConfig = RoutingConfigEntry[];
export type GradualRolloutStatus = "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | (string & {});
export interface RolloutStage {
  Weight: number;
  EffectiveAt?: Date | undefined;
}
export type RolloutStageList = RolloutStage[];
export interface GradualRolloutState {
  Status: GradualRolloutStatus;
  SourceRoutingConfig: RoutingConfigEntry[];
  TargetRoutingConfig: RoutingConfigEntry[];
  Schedule: RolloutStage[];
  CurrentStageIndex: number;
  StartedAt: Date;
  EndedAt?: Date | undefined;
}
export interface GetAliasResponse {
  AliasName: string;
  AliasArn: string;
  Type: AliasType;
  Url?: string | undefined;
  RoutingConfig?: RoutingConfigEntry[] | undefined;
  GradualRolloutConfig?: GradualRolloutConfig | undefined;
  GradualRolloutState?: GradualRolloutState | undefined;
  CreatedAt: Date;
  UpdatedAt?: Date | undefined;
}
export type ApiKeyId = string;
export interface GetApiKeyRequest {
  BranchArn: string;
  ApiKeyId: string;
}
export type ApiKey = string | redacted.Redacted<string>;
export type ApiKeyStatus = "ACTIVE" | "INACTIVE" | (string & {});
export interface GetApiKeyResponse {
  ApiKey: string | redacted.Redacted<string>;
  ApiKeyId: string;
  CreatedAt: Date;
  Status: ApiKeyStatus;
  UpdatedAt: Date;
}
export interface GetAppRequest {
  AppName: string;
}
export interface AppGitHubSource {
  RepositoryUrl: string;
}
export interface AppGitLabSource {
  RepositoryUrl: string;
  Owner: string;
}
export type AppSourceConfig =
  | { GitHubSource: AppGitHubSource; GitLabSource?: undefined }
  | { GitHubSource?: undefined; GitLabSource: AppGitLabSource };
export interface AppBuildConfig {
  InstallCommand: string;
  BuildCommand: string;
  RootDirectory?: string | undefined;
  OutputDirectory: string;
}
export interface AppWebConfig {
  BuildConfig: AppBuildConfig;
}
export type BackendStatus =
  | "READY"
  | "CREATING"
  | "DELETING"
  | "PAUSING"
  | "PAUSED"
  | "RESUMING"
  | (string & {});
export interface BackendDatabaseUsage {
  LastUsedAt?: Date | undefined;
  MonthlyBackendCapacityUnitHours?: number | undefined;
}
export interface AppBackend {
  MigrationsDirectory?: string | undefined;
  Status?: BackendStatus | undefined;
  DatabaseUsage?: BackendDatabaseUsage | undefined;
}
export type WebAclArn = string;
export type WafStatus =
  | "ASSOCIATING"
  | "ASSOCIATED"
  | "ASSOCIATION_FAILED"
  | "DISASSOCIATING"
  | "DISASSOCIATION_FAILED"
  | (string & {});
export type WafStatusReasonCode =
  | "WEBACL_NOT_FOUND"
  | "ASSOCIATION_LIMIT_EXCEEDED"
  | "FIREWALL_UPDATE_TIMEOUT"
  | "FIREWALL_UPDATE_FAILED"
  | "INTERNAL_ERROR"
  | (string & {});
export interface WafConfig {
  WebAclArn?: string | undefined;
  WafStatus?: WafStatus | undefined;
  StatusReason?: string | undefined;
  StatusReasonCode?: WafStatusReasonCode | undefined;
}
export type WafConfigList = WafConfig[];
export interface GetAppResponse {
  AppName: string;
  AppArn: string;
  SourceConfig?: AppSourceConfig | undefined;
  Web?: AppWebConfig | undefined;
  Backend?: AppBackend | undefined;
  WafConfigs?: WafConfig[] | undefined;
  CreatedAt: Date;
  UpdatedAt?: Date | undefined;
}
export interface GetBranchRequest {
  AppName: string;
  EnvironmentName: string;
  BranchName: string;
}
export type GitBranchName = string;
export type BranchUrl = string;
export type BranchStatus =
  | "READY"
  | "CREATING"
  | "DELETING"
  | "FAILED_TO_CREATE"
  | "PAUSING"
  | "PAUSED"
  | "RESUMING"
  | (string & {});
export interface BranchDatabaseConfiguration {
  MaxBackendCapacityUnits?: number | undefined;
  BackupRetentionDays?: number | undefined;
}
export interface BranchDatabaseUsage {
  StorageBytes?: number | undefined;
  Connections?: number | undefined;
  LastUsedAt?: Date | undefined;
  SampledAt?: Date | undefined;
  MonthlyBackendCapacityUnitHours?: number | undefined;
}
export interface BranchDatabaseConnection {
  Host: string;
  Port: number;
  Username: string;
  DatabaseName: string;
}
export interface BranchBackend {
  Url?: string | undefined;
  Status?: BranchStatus | undefined;
  DatabaseConfig?: BranchDatabaseConfiguration | undefined;
  Auth?: string | undefined;
  DatabaseUsage?: BranchDatabaseUsage | undefined;
  DatabaseConnection?: BranchDatabaseConnection | undefined;
}
export interface RestoreSourceBranch {
  BranchName: string;
  BranchArn: string;
  RestoreToTime: Date;
}
export interface GetBranchResponse {
  AppName: string;
  EnvironmentName: string;
  BranchName: string;
  BranchArn: string;
  GitBranchName?: string | undefined;
  CreatedAt: Date;
  Backend?: BranchBackend | undefined;
  SourceBranch?: RestoreSourceBranch | undefined;
}
export interface GetDeploymentRequest {
  AppName: string;
  EnvironmentName: string;
  DeploymentId: string;
}
export interface DeploymentGitSource {
  GitRef: string;
  RepositoryUrl: string;
  CommitId?: string | undefined;
  CommitMessage?: string | undefined;
  Author?: string | undefined;
}
export interface DeploymentManualUploadSource {
  SourceUploadId: string;
  SourceType: SourceType;
}
export type DeploymentSourceConfig =
  | { GitSource: DeploymentGitSource; ManualUploadSource?: undefined }
  | { GitSource?: undefined; ManualUploadSource: DeploymentManualUploadSource };
export type DomainName = string;
export interface AliasSummary {
  AliasName: string;
  AliasArn: string;
  Type: AliasType;
  Url?: string | undefined;
  RoutingConfig?: RoutingConfigEntry[] | undefined;
  CreatedAt: Date;
  UpdatedAt?: Date | undefined;
}
export type AliasSummaryList = AliasSummary[];
export type EnvironmentVariableComment = string;
export type EnvironmentVariableSourceIntegrationArn = string;
export type EnvironmentVariableScope = "BUILD" | "RUNTIME" | "ALL" | "BACKEND" | (string & {});
export interface EnvironmentVariableOutput {
  Key: string;
  Value?: string | redacted.Redacted<string> | undefined;
  Type: EnvironmentVariableType;
  Comment?: string | undefined;
  SourceIntegrationArn?: string | undefined;
  Scope?: EnvironmentVariableScope | undefined;
}
export type EnvironmentVariableOutputList = EnvironmentVariableOutput[];
export type StatusReason = string;
export type DeploymentStatusReasonCode =
  | "INTERNAL_SERVICE_ERROR"
  | "BUILD_FAILED"
  | "BUILD_TIMEOUT"
  | "OUTPUT_DIRECTORY_NOT_FOUND"
  | "GIT_CLONE_FAILED"
  | "SOURCE_DOWNLOAD_FAILED"
  | "CONFIG_RETRIEVAL_FAILED"
  | "BINDING_RESOLUTION_FAILED"
  | "RESOURCE_DELETED"
  | "COLLAPSED"
  | "AT_ACCOUNT_CONCURRENCY_LIMIT"
  | "OTHER_DEPLOYMENT_IN_PROGRESS"
  | "MIGRATION_FAILED"
  | "BRANCH_LIMIT_EXCEEDED"
  | "PUBLISHABLE_KEY_LIMIT_EXCEEDED"
  | "ROLE_NOT_ASSUMABLE"
  | (string & {});
export type SessionPolicy = string;
export interface DeploymentBranchBackend {
  Url?: string | undefined;
  PublishableKeyId?: string | undefined;
}
export interface DeploymentBranch {
  BranchName: string;
  BranchArn: string;
  Backend?: DeploymentBranchBackend | undefined;
}
export interface DatabaseConfig {
  MaxBackendCapacityUnits?: number | undefined;
  BackupRetentionDays?: number | undefined;
}
export interface DeploymentBackend {
  MigrationsDirectory?: string | undefined;
  Auth?: string | undefined;
  Database?: DatabaseConfig | undefined;
}
export type DeploymentStepStatus =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "SUCCEEDED"
  | "FAILED"
  | (string & {});
export interface BuildStep {
  Status: DeploymentStepStatus;
  StartedAt?: Date | undefined;
  EndedAt?: Date | undefined;
}
export type MigrationName = string;
export type MigrationNameList = string[];
export interface MigrationStep {
  Status: DeploymentStepStatus;
  StartedAt?: Date | undefined;
  EndedAt?: Date | undefined;
  AppliedMigrationNames?: string[] | undefined;
  SkippedMigrationNames?: string[] | undefined;
}
export interface DeployStep {
  Status: DeploymentStepStatus;
  StartedAt?: Date | undefined;
  EndedAt?: Date | undefined;
}
export interface DeploymentSteps {
  Build?: BuildStep | undefined;
  Migration?: MigrationStep | undefined;
  Deploy?: DeployStep | undefined;
}
export interface GetDeploymentResponse {
  AppName: string;
  DeploymentId: string;
  DeploymentArn: string;
  EnvironmentName: string;
  SourceConfig?: DeploymentSourceConfig | undefined;
  Description?: string | undefined;
  Status: DeploymentStatus;
  DomainName?: string | undefined;
  Aliases?: AliasSummary[] | undefined;
  EnvironmentVariables?: EnvironmentVariableOutput[] | undefined;
  CreatedAt: Date;
  StartedAt?: Date | undefined;
  EndedAt?: Date | undefined;
  ExpiredAt?: Date | undefined;
  StatusReason?: string | undefined;
  StatusReasonCode?: DeploymentStatusReasonCode | undefined;
  SessionPolicy?: string | undefined;
  Branch?: DeploymentBranch | undefined;
  Backend?: DeploymentBackend | undefined;
  Steps?: DeploymentSteps | undefined;
}
export interface GetDomainAssociationRequest {
  AppName: string;
  DomainName: string;
}
export type DomainStatusReasonCode =
  | "CERTIFICATE_VALIDATION_TIMEOUT"
  | "DNS_VALIDATION_TIMEOUT"
  | "OWNERSHIP_VALIDATION_TIMEOUT"
  | "NS_DELEGATION_TIMEOUT"
  | "CAA_RECORD_BLOCKED"
  | "ALIAS_NOT_FOUND"
  | "CLOUDFRONT_LIMIT_EXCEEDED"
  | "CERTIFICATE_ISSUANCE_FAILED"
  | "CLOUDFRONT_CONFIGURATION_FAILED"
  | "CLOUDFRONT_UPDATE_FAILED"
  | "CLOUDFRONT_CLEANUP_FAILED"
  | "INTERNAL_ERROR"
  | (string & {});
export type OwnershipVerificationStatus =
  | "PENDING_VERIFICATION"
  | "VERIFIED"
  | "FAILED"
  | (string & {});
export type CertificateStatus = "PENDING_VERIFICATION" | "ISSUED" | "FAILED" | (string & {});
export interface GetDomainAssociationResponse {
  DomainAssociationArn: string;
  DomainName: string;
  AppName: string;
  Routing: Routing;
  DnsManagementType: DnsManagementType;
  DomainStatus: DomainAssociationStatus;
  StatusReasonCode?: DomainStatusReasonCode | undefined;
  StatusMessage?: string | undefined;
  OwnershipVerificationStatus?: OwnershipVerificationStatus | undefined;
  CertificateStatus?: CertificateStatus | undefined;
  DnsRecords: DnsRecord[];
  CreatedAt: Date;
  UpdatedAt: Date;
}
export type DomainConnectCallbackUrl = string;
export interface GetDomainConnectUrlRequest {
  AppName: string;
  DomainName: string;
  CallbackUrl?: string | undefined;
}
export type DomainConnectStatus = "SUPPORTED" | "UNSUPPORTED" | (string & {});
export type DomainConnectRedirectUrl = string;
export type DomainConnectProviderId = string;
export type DomainConnectProviderDisplayName = string;
export interface GetDomainConnectUrlResponse {
  Status: DomainConnectStatus;
  SignedRedirectUrl?: string | undefined;
  ProviderId?: string | undefined;
  ProviderDisplayName?: string | undefined;
}
export interface GetEnvironmentRequest {
  AppName: string;
  EnvironmentName: string;
}
export type EnvironmentType = "PRODUCTION" | "PREVIEW" | "CUSTOM" | (string & {});
export interface EnvironmentGitSource {
  BranchMatchPatterns: string[];
  DeploymentTriggerEvents?: DeploymentTriggerEvent[] | undefined;
}
export type EnvironmentSourceConfig = { GitSource: EnvironmentGitSource };
export type WafCloudWatchLogsDeliveryStatus = "ENABLED" | "DISABLED" | (string & {});
export type SamplingPercentage = number;
export type WafLogScope = "ALL_REQUESTS" | "BLOCKED_ONLY" | (string & {});
export interface WafCloudWatchLogsDeliveryConfig {
  Status: WafCloudWatchLogsDeliveryStatus;
  SamplingRate?: number | undefined;
  Scope?: WafLogScope | undefined;
  LogGroupArn?: string | undefined;
}
export type WafS3DeliveryStatus = "ENABLED" | "DISABLED" | (string & {});
export interface WafS3DeliveryConfig {
  Status: WafS3DeliveryStatus;
  SamplingRate?: number | undefined;
  Scope?: WafLogScope | undefined;
  BucketArn?: string | undefined;
}
export interface WafLogConfig {
  CloudWatchLogsConfig?: WafCloudWatchLogsDeliveryConfig | undefined;
  S3Config?: WafS3DeliveryConfig | undefined;
}
export type WafLogConfigList = WafLogConfig[];
export type CloudWatchLogsDeliveryStatus = "ENABLED" | "DISABLED" | (string & {});
export interface CloudWatchLogsDeliveryConfig {
  Status: CloudWatchLogsDeliveryStatus;
  SamplingRate?: number | undefined;
  LogGroupArn?: string | undefined;
}
export type S3DeliveryStatus = "ENABLED" | "DISABLED" | (string & {});
export interface S3DeliveryConfig {
  Status: S3DeliveryStatus;
  SamplingRate?: number | undefined;
  BucketArn?: string | undefined;
}
export interface AccessLogConfig {
  CloudWatchLogsConfig?: CloudWatchLogsDeliveryConfig | undefined;
  S3Config?: S3DeliveryConfig | undefined;
}
export interface EnvironmentWebConfig {
  AccessLogConfig?: AccessLogConfig | undefined;
  EnvironmentAliasConfig?: EnvironmentAliasConfig | undefined;
  SkewProtectionConfig?: SkewProtectionConfig | undefined;
}
export type DatabaseCloudWatchLogsDeliveryStatus = "ENABLED" | "DISABLED" | (string & {});
export interface DatabaseCloudWatchLogsDeliveryConfig {
  Status: DatabaseCloudWatchLogsDeliveryStatus;
  SamplingRate?: number | undefined;
  LogGroupArn?: string | undefined;
}
export type DatabaseS3DeliveryStatus = "ENABLED" | "DISABLED" | (string & {});
export interface DatabaseS3DeliveryConfig {
  Status: DatabaseS3DeliveryStatus;
  SamplingRate?: number | undefined;
  BucketArn?: string | undefined;
}
export interface DatabaseLogConfig {
  CloudWatchLogsConfig?: DatabaseCloudWatchLogsDeliveryConfig | undefined;
  S3Config?: DatabaseS3DeliveryConfig | undefined;
}
export interface EnvironmentBackend {
  Auth?: string | undefined;
  Database?: DatabaseConfig | undefined;
  DatabaseLogConfig?: DatabaseLogConfig | undefined;
}
export interface EnvironmentNetworkConfig {
  BuildNetworkConnectorArn?: string | undefined;
  ComputeNetworkConnectorArn?: string | undefined;
}
export interface GetEnvironmentResponse {
  AppName: string;
  EnvironmentName: string;
  EnvironmentArn: string;
  Type: EnvironmentType;
  EnvironmentRoleArn: string;
  EnvironmentRolePermissionMode?: EnvironmentRolePermissionMode | undefined;
  SourceConfig?: EnvironmentSourceConfig | undefined;
  WafLogConfigs?: WafLogConfig[] | undefined;
  GradualRolloutConfig?: GradualRolloutConfig | undefined;
  Web?: EnvironmentWebConfig | undefined;
  Backend?: EnvironmentBackend | undefined;
  NetworkConfig?: EnvironmentNetworkConfig | undefined;
  CreatedAt: Date;
  UpdatedAt?: Date | undefined;
}
export type MaxResults = number;
export type NextToken = string;
export interface GetEnvironmentsForNetworkConnectorRequest {
  NetworkConnectorName: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ConnectionType = "BUILD" | "COMPUTE" | (string & {});
export type ConnectionTypeList = ConnectionType[];
export interface ConnectorReferenceSummary {
  EnvironmentName: string;
  EnvironmentArn: string;
  AppName: string;
  AppArn: string;
  ConnectionTypes: ConnectionType[];
}
export type ConnectorReferenceSummaryList = ConnectorReferenceSummary[];
export interface GetEnvironmentsForNetworkConnectorResponse {
  ConnectorReferences: ConnectorReferenceSummary[];
  NextToken?: string | undefined;
}
export type GitRepositoryName = string;
export type GitRepositoryPath = string;
export type GitFilePath = string;
export interface GetFileRequest {
  Provider: GitProvider;
  Owner: string;
  RepositoryName?: string | undefined;
  RepositoryPath: string;
  FilePath: string;
  Branch: string;
}
export interface GetFileResponse {
  FilePath: string;
  Content: Uint8Array;
  Sha: string;
  Size: number;
}
export interface GetFolderRequest {
  Provider: GitProvider;
  Owner: string;
  RepositoryName?: string | undefined;
  RepositoryPath: string;
  FolderPath: string;
  Branch: string;
}
export interface FolderReference {
  AbsolutePath: string;
  RelativePath: string;
}
export type FolderReferenceList = FolderReference[];
export interface FileReference {
  AbsolutePath: string;
  RelativePath: string;
}
export type FileReferenceList = FileReference[];
export interface GetFolderResponse {
  FolderPath: string;
  SubFolders: FolderReference[];
  Files: FileReference[];
}
export interface GetIdentityProviderConfigRequest {
  AppName: string;
}
export type IdentityProviderName = string;
export type AccessControlTokenType = "ID" | "ACCESS" | (string & {});
export type TokenValidationList = string[];
export type AccessControlGrantType = "CODE" | "CODE_WITH_PKCE" | (string & {});
export type RefreshTokenStrategy = "OFFLINE_ACCESS_SCOPE" | "NO_SCOPE" | (string & {});
export type RequestParamsMap = { [key: string]: string | undefined };
export interface OidcConfigOutput {
  IssuerUrl?: string | undefined;
  ClientId?: string | undefined;
  TokenType?: AccessControlTokenType | undefined;
  TokenValidations?: string[] | undefined;
  AuthorizationEndpoint?: string | undefined;
  TokenEndpoint?: string | undefined;
  GrantType?: AccessControlGrantType | undefined;
  RefreshTokenStrategy?: RefreshTokenStrategy | undefined;
  AuthorizeRequestParams?: { [key: string]: string | undefined } | undefined;
  TokenRequestParams?: { [key: string]: string | undefined } | undefined;
}
export interface IamIdentityCenterConfig {
  InstanceArn?: string | undefined;
  GroupId?: string | undefined;
}
export type IdentityProviderConfig =
  | { Oidc: OidcConfigOutput; IamIdentityCenter?: undefined }
  | { Oidc?: undefined; IamIdentityCenter: IamIdentityCenterConfig };
export type IdentityProviderStatus = "ACTIVE" | "UPDATING" | "ROLLED_BACK" | (string & {});
export interface GetIdentityProviderConfigResponse {
  AppName: string;
  IdentityProviderName: string;
  IdentityProviderConfig: IdentityProviderConfig;
  Status: IdentityProviderStatus;
  StatusReason?: string | undefined;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export interface GetIntegrationConfigurationRequest {
  IntegrationName: string;
}
export interface IntegrationEnvironmentVariable {
  Key: string;
  KeyOverride?: string | undefined;
  Value?: string | redacted.Redacted<string> | undefined;
  Type?: EnvironmentVariableType | undefined;
}
export type IntegrationEnvironmentVariableList = IntegrationEnvironmentVariable[];
export interface GetIntegrationConfigurationResponse {
  IntegrationName: string;
  IntegrationArn: string;
  IntegrationTypeId: string;
  ResourceConfiguration?: ResourceConfiguration | undefined;
  CreatedAt: Date;
  UpdatedAt?: Date | undefined;
  EnvironmentVariables: IntegrationEnvironmentVariable[];
}
export interface GetIntegrationConnectionRequest {
  ConnectionId: string;
}
export interface GetIntegrationConnectionResponse {
  ConnectionId: string;
  IntegrationName: string;
  IntegrationArn: string;
  EnvironmentArn: string;
  CreatedAt: Date;
  UpdatedAt?: Date | undefined;
}
export interface GetNetworkConnectorRequest {
  NetworkConnectorName: string;
}
export interface GetNetworkConnectorResponse {
  NetworkConnectorName: string;
  NetworkConnectorArn: string;
  SubnetIds: string[];
  SecurityGroupIds: string[];
  NetworkConnectorRoleArn: string;
  Status: NetworkConnectorStatus;
  StatusReason?: string | undefined;
  CreatedAt: Date;
  UpdatedAt?: Date | undefined;
}
export interface GetRestoreWindowRequest {
  BranchArn: string;
}
export interface GetRestoreWindowResponse {
  EarliestRestorableTime?: Date | undefined;
  LatestRestorableTime?: Date | undefined;
}
export interface GetSourceUploadRequest {
  SourceUploadId: string;
}
export type SizeInBytes = number;
export interface GetSourceUploadResponse {
  SourceUploadId: string;
  ZipUpload: ZipUpload;
  CreatedAt: Date;
  UploadExpiresAt: Date;
  SizeInBytes: number;
}
export interface ListAccessControlsRequest {
  AppName: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface AccessControlSummary {
  EnvironmentName: string;
  ProviderType?: ProviderType | undefined;
  Scope?: AccessControlScope | undefined;
  Rule?: AccessControlRule | undefined;
  Status: AccessControlStatus;
  EnabledAt?: Date | undefined;
}
export type AccessControlSummaryList = AccessControlSummary[];
export interface ListAccessControlsResponse {
  AccessControls: AccessControlSummary[];
  NextToken?: string | undefined;
}
export interface ListAliasesRequest {
  AppName: string;
  EnvironmentName: string;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export interface ListAliasesResponse {
  Aliases: AliasSummary[];
  NextToken?: string | undefined;
}
export interface ListApiKeysRequest {
  BranchArn: string;
  Status?: ApiKeyStatus | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ApiKeySummary {
  ApiKeyId: string;
  Status: ApiKeyStatus;
  CreatedAt: Date;
  UpdatedAt: Date;
}
export type ApiKeySummaryList = ApiKeySummary[];
export interface ListApiKeysResponse {
  ApiKeys: ApiKeySummary[];
  NextToken?: string | undefined;
}
export interface ListAppsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface AppSummary {
  AppName: string;
  AppArn: string;
  SourceConfig?: AppSourceConfig | undefined;
  CreatedAt: Date;
  UpdatedAt?: Date | undefined;
}
export type AppSummaryList = AppSummary[];
export interface ListAppsResponse {
  Apps: AppSummary[];
  NextToken?: string | undefined;
}
export interface ListBranchesRequest {
  AppName: string;
  EnvironmentName: string;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export interface BranchSummary {
  BranchName: string;
  BranchArn: string;
  GitBranchName?: string | undefined;
  CreatedAt: Date;
  SourceBranch?: RestoreSourceBranch | undefined;
}
export type BranchList = BranchSummary[];
export interface ListBranchesResponse {
  Branches: BranchSummary[];
  NextToken?: string | undefined;
}
export interface ListDeploymentsForAppRequest {
  AppName: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface DeploymentSummary {
  AppName?: string | undefined;
  DeploymentId: string;
  DeploymentArn: string;
  EnvironmentName: string;
  Status: DeploymentStatus;
  SourceConfig?: DeploymentSourceConfig | undefined;
  Description?: string | undefined;
  DomainName?: string | undefined;
  CreatedAt: Date;
  StartedAt?: Date | undefined;
  EndedAt?: Date | undefined;
  ExpiredAt?: Date | undefined;
  StatusReason?: string | undefined;
  StatusReasonCode?: DeploymentStatusReasonCode | undefined;
  BranchName?: string | undefined;
  BranchArn?: string | undefined;
}
export type DeploymentSummaryList = DeploymentSummary[];
export interface ListDeploymentsForAppResponse {
  Deployments: DeploymentSummary[];
  NextToken?: string | undefined;
}
export interface ListDeploymentsForEnvironmentRequest {
  AppName: string;
  EnvironmentName: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ListDeploymentsForEnvironmentResponse {
  Deployments: DeploymentSummary[];
  NextToken?: string | undefined;
}
export interface ListDomainAssociationsForAccountRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface DomainAssociationAccountSummary {
  DomainName: string;
  AppName: string;
  DomainStatus: DomainAssociationStatus;
  Routing: Routing;
}
export type DomainAssociationAccountSummaryList = DomainAssociationAccountSummary[];
export interface ListDomainAssociationsForAccountResponse {
  DomainAssociations: DomainAssociationAccountSummary[];
  NextToken?: string | undefined;
}
export interface ListDomainAssociationsForAppRequest {
  AppName: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface DomainAssociationSummary {
  DomainAssociationArn: string;
  DomainName: string;
  DomainStatus: DomainAssociationStatus;
  Routing: Routing;
}
export type DomainAssociationSummaryList = DomainAssociationSummary[];
export interface ListDomainAssociationsForAppResponse {
  DomainAssociations: DomainAssociationSummary[];
  NextToken?: string | undefined;
}
export interface ListEnvironmentsRequest {
  AppName: string;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export interface EnvironmentWebConfigSummary {
  AccessLogConfig?: AccessLogConfig | undefined;
}
export interface EnvironmentBackendSummary {
  DatabaseLogConfig?: DatabaseLogConfig | undefined;
}
export interface EnvironmentSummary {
  AppName: string;
  EnvironmentName: string;
  EnvironmentArn: string;
  Type: EnvironmentType;
  SourceConfig?: EnvironmentSourceConfig | undefined;
  WafLogConfigs?: WafLogConfig[] | undefined;
  Web?: EnvironmentWebConfigSummary | undefined;
  Backend?: EnvironmentBackendSummary | undefined;
  CreatedAt: Date;
  UpdatedAt?: Date | undefined;
}
export type EnvironmentSummaryList = EnvironmentSummary[];
export interface ListEnvironmentsResponse {
  Environments: EnvironmentSummary[];
  NextToken?: string | undefined;
}
export interface ListEnvironmentVariablesRequest {
  AppName: string;
  EnvironmentName: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ListEnvironmentVariablesResponse {
  EnvironmentVariables: EnvironmentVariableOutput[];
  NextToken?: string | undefined;
}
export interface ListGitBranchesRequest {
  Provider: GitProvider;
  Owner: string;
  RepositoryName?: string | undefined;
  RepositoryPath: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface GitBranchSummary {
  Name: string;
}
export type GitBranchList = GitBranchSummary[];
export interface ListGitBranchesResponse {
  Branches: GitBranchSummary[];
  NextToken?: string | undefined;
}
export interface ListGitConnectionsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface GitConnectionSummary {
  Provider: GitProvider;
  Owner: string;
}
export type GitConnectionList = GitConnectionSummary[];
export interface ListGitConnectionsResponse {
  GitConnections: GitConnectionSummary[];
  NextToken?: string | undefined;
}
export interface ListIntegrationConfigurationsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface IntegrationConfigurationSummary {
  IntegrationName: string;
  IntegrationArn: string;
  IntegrationTypeId: string;
  ResourceConfiguration?: ResourceConfiguration | undefined;
  CreatedAt: Date;
  UpdatedAt?: Date | undefined;
  EnvironmentVariables: IntegrationEnvironmentVariable[];
}
export type IntegrationConfigurationSummaryList = IntegrationConfigurationSummary[];
export interface ListIntegrationConfigurationsResponse {
  IntegrationConfigurations: IntegrationConfigurationSummary[];
  NextToken?: string | undefined;
}
export interface ListIntegrationConnectionsRequest {
  IntegrationArn?: string | undefined;
  EnvironmentArn?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface IntegrationConnectionSummary {
  ConnectionId: string;
  IntegrationName: string;
  IntegrationArn: string;
  EnvironmentArn: string;
  CreatedAt: Date;
  UpdatedAt?: Date | undefined;
}
export type IntegrationConnectionSummaryList = IntegrationConnectionSummary[];
export interface ListIntegrationConnectionsResponse {
  IntegrationConnections: IntegrationConnectionSummary[];
  NextToken?: string | undefined;
}
export interface ListIntegrationTypesRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface IntegrationEnvironmentVariableDescriptor {
  Key: string;
}
export type IntegrationEnvironmentVariableDescriptorList =
  IntegrationEnvironmentVariableDescriptor[];
export interface IntegrationType {
  Id: string;
  Name: string;
  EnvironmentVariables: IntegrationEnvironmentVariableDescriptor[];
}
export type IntegrationTypeList = IntegrationType[];
export interface ListIntegrationTypesResponse {
  IntegrationTypes: IntegrationType[];
  NextToken?: string | undefined;
}
export interface ListNetworkConnectorsRequest {
  StatusFilter?: NetworkConnectorStatus | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface NetworkConnectorSummary {
  NetworkConnectorName: string;
  NetworkConnectorArn: string;
  Status: NetworkConnectorStatus;
  StatusReason?: string | undefined;
}
export type NetworkConnectorSummaryList = NetworkConnectorSummary[];
export interface ListNetworkConnectorsResponse {
  NetworkConnectors: NetworkConnectorSummary[];
  NextToken?: string | undefined;
}
export type PlanTier = "BASIC" | "PRO" | (string & {});
export interface ListPlanViolationsRequest {
  TargetPlan: PlanTier;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type ViolationCode =
  | "APP_LIMIT"
  | "ENVIRONMENT_LIMIT"
  | "BACKEND_LIMIT"
  | "BRANCH_LIMIT"
  | "BRANCH_STORAGE_LIMIT"
  | "DATABASE_MAX_CAPACITY_LIMIT"
  | "DATABASE_BACKUP_RETENTION_LIMIT"
  | "GRADUAL_DEPLOY"
  | "VPC_BINDING"
  | "OIDC"
  | (string & {});
export interface RegionLimit {
  Region: string;
  Current: number;
  TargetLimit: number;
}
export type RegionLimitList = RegionLimit[];
export type ViolationResourceArn = string;
export interface AppLimit {
  Arn: string;
  Region: string;
  Current: number;
  TargetLimit: number;
}
export type AppLimitList = AppLimit[];
export interface ViolationResource {
  Arn: string;
}
export type ViolationResourceList = ViolationResource[];
export interface PlanViolation {
  Code: ViolationCode;
  Message?: string | undefined;
  RegionLimits?: RegionLimit[] | undefined;
  AppLimits?: AppLimit[] | undefined;
  Resources?: ViolationResource[] | undefined;
}
export type PlanViolationList = PlanViolation[];
export interface ListPlanViolationsResponse {
  Violations: PlanViolation[];
  NextToken?: string | undefined;
}
export interface ListRepositoriesRequest {
  Provider: GitProvider;
  Owner: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface RepositorySummary {
  Provider: GitProvider;
  Owner: string;
  Name: string;
  DefaultBranch: string;
  RepositoryPath: string;
  UpdatedAt?: Date | undefined;
  CloneUrl?: string | undefined;
}
export type RepositoryList = RepositorySummary[];
export interface ListRepositoriesResponse {
  Repositories: RepositorySummary[];
  NextToken?: string | undefined;
}
export interface ListSourceUploadsRequest {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface SourceUploadSummary {
  SourceUploadId: string;
  CreatedAt: Date;
  UploadExpiresAt: Date;
  SizeInBytes: number;
}
export type SourceUploadSummaryList = SourceUploadSummary[];
export interface ListSourceUploadsResponse {
  SourceUploads: SourceUploadSummary[];
  NextToken?: string | undefined;
}
export type ResourceArn = string;
export interface ListTagsForResourceRequest {
  resourceArn: string;
}
export interface ListTagsForResourceResponse {
  Tags: { [key: string]: string | undefined };
}
export interface EnvironmentVariableInput {
  Key: string;
  Value: string | redacted.Redacted<string>;
  Type: EnvironmentVariableType;
  Comment?: string | undefined;
  Scope?: EnvironmentVariableScope | undefined;
}
export type EnvironmentVariableInputList = EnvironmentVariableInput[];
export interface PutEnvironmentVariablesRequest {
  AppName: string;
  EnvironmentName: string;
  EnvironmentVariables: EnvironmentVariableInput[];
}
export interface PutEnvironmentVariablesResponse {}
export type OidcClientSecret = string | redacted.Redacted<string>;
export interface OidcConfig {
  IssuerUrl: string;
  ClientId: string;
  ClientSecret: string | redacted.Redacted<string>;
  TokenType?: AccessControlTokenType | undefined;
  TokenValidations?: string[] | undefined;
  AuthorizationEndpoint?: string | undefined;
  TokenEndpoint?: string | undefined;
  GrantType?: AccessControlGrantType | undefined;
  RefreshTokenStrategy?: RefreshTokenStrategy | undefined;
  AuthorizeRequestParams?: { [key: string]: string | undefined } | undefined;
  TokenRequestParams?: { [key: string]: string | undefined } | undefined;
}
export type IdentityProviderConfigRequest =
  | { Oidc: OidcConfig; IamIdentityCenter?: undefined }
  | { Oidc?: undefined; IamIdentityCenter: IamIdentityCenterConfig };
export interface PutIdentityProviderConfigRequest {
  AppName: string;
  IdentityProviderName: string;
  IdentityProviderConfig: IdentityProviderConfigRequest;
  ClientToken?: string | undefined;
}
export interface PutIdentityProviderConfigResponse {
  Status: IdentityProviderStatus;
  StatusReason?: string | undefined;
}
export type CacheTag = string;
export type CacheTagList = string[];
export interface ResetCacheInput {
  AppName: string;
  EnvironmentName: string;
  DeploymentId: string;
  CacheTags: string[];
}
export interface ResetCacheOutput {}
export interface RestoreBranchRequest {
  BranchArn: string;
  RestoreToTime: Date;
}
export interface RestoreBranchResponse {
  BranchArn: string;
}
export interface ResumeBackendRequest {
  AppName: string;
}
export interface ResumeBackendResponse {
  Status: BackendStatus;
}
export interface RevokeApiKeyRequest {
  BranchArn: string;
  ApiKeyId: string;
}
export interface RevokeApiKeyResponse {
  ApiKeyId: string;
  Status: ApiKeyStatus;
}
export interface RotateIdentityProviderSecretRequest {
  AppName: string;
  ClientSecret: string | redacted.Redacted<string>;
}
export interface RotateIdentityProviderSecretResponse {}
export interface StartAuthorizationFlowRequest {
  Provider: GitProvider;
  RedirectUrl: string;
}
export interface StartAuthorizationFlowResponse {
  GitProviderAuthorizationUrl: string;
}
export type ExpirationPeriodSeconds = number;
export interface StartCacheRevalidationInput {
  AppName: string;
  EnvironmentName: string;
  DeploymentId: string;
  CacheTags: string[];
  ExpirationPeriodSeconds?: number | undefined;
}
export interface StartCacheRevalidationOutput {}
export interface TagResourceRequest {
  resourceArn: string;
  Tags: { [key: string]: string | undefined };
}
export interface TagResourceResponse {}
export type TagKey = string;
export type TagKeyList = string[];
export interface UntagResourceRequest {
  resourceArn: string;
  TagKeys: string[];
}
export interface UntagResourceResponse {}
export interface UpdateAccessControlRequest {
  AppName: string;
  EnvironmentName: string;
  Scope?: AccessControlScope | undefined;
  Rule?: AccessControlRule | undefined;
  ClientToken?: string | undefined;
}
export interface UpdateAccessControlResponse {
  Status: AccessControlStatus;
  StatusReason?: string | undefined;
}
export interface UpdateAliasRoutingRequest {
  AppName: string;
  EnvironmentName: string;
  AliasName: string;
  RoutingConfig: RoutingConfigEntry[];
  GradualRolloutConfig?: GradualRolloutConfig | undefined;
}
export interface UpdateAliasRoutingResponse {
  GradualRolloutState?: GradualRolloutState | undefined;
}
export interface AppUpdateGitHubSourceRequest {
  RepositoryUrl: string;
}
export interface AppUpdateGitLabSourceRequest {
  RepositoryUrl: string;
  Owner: string;
}
export interface NoSource {}
export type AppUpdateSourceConfigRequest =
  | { GitHubSource: AppUpdateGitHubSourceRequest; GitLabSource?: undefined; NoSource?: undefined }
  | { GitHubSource?: undefined; GitLabSource: AppUpdateGitLabSourceRequest; NoSource?: undefined }
  | { GitHubSource?: undefined; GitLabSource?: undefined; NoSource: NoSource };
export interface AppUpdateBuildConfigRequest {
  InstallCommand?: string | undefined;
  BuildCommand?: string | undefined;
  RootDirectory?: string | undefined;
  OutputDirectory?: string | undefined;
}
export interface AppUpdateWebConfigRequest {
  BuildConfig?: AppUpdateBuildConfigRequest | undefined;
}
export interface UpdateAppRequest {
  AppName: string;
  SourceConfig?: AppUpdateSourceConfigRequest | undefined;
  Web?: AppUpdateWebConfigRequest | undefined;
  Backend?: AppBackendRequest | undefined;
}
export interface UpdateAppResponse {}
export interface UpdateDomainAssociationRequest {
  AppName: string;
  DomainName: string;
  Routing?: Routing | undefined;
}
export interface UpdateDomainAssociationResponse {
  DomainStatus: DomainAssociationStatus;
}
export type EnvironmentUpdateSourceConfigRequest =
  | { GitSource: EnvironmentGitSourceRequest; NoSource?: undefined }
  | { GitSource?: undefined; NoSource: NoSource };
export interface WafCloudWatchLogsDeliveryConfigRequest {
  Status: WafCloudWatchLogsDeliveryStatus;
  SamplingRate?: number | undefined;
  Scope?: WafLogScope | undefined;
}
export interface WafS3DeliveryConfigRequest {
  Status: WafS3DeliveryStatus;
  SamplingRate?: number | undefined;
  Scope?: WafLogScope | undefined;
  BucketArn?: string | undefined;
}
export interface WafLogConfigRequest {
  CloudWatchLogsConfig?: WafCloudWatchLogsDeliveryConfigRequest | undefined;
  S3Config?: WafS3DeliveryConfigRequest | undefined;
}
export type WafLogConfigRequestList = WafLogConfigRequest[];
export interface CloudWatchLogsDeliveryConfigRequest {
  Status: CloudWatchLogsDeliveryStatus;
  SamplingRate?: number | undefined;
}
export interface S3DeliveryConfigRequest {
  Status: S3DeliveryStatus;
  SamplingRate?: number | undefined;
  BucketArn?: string | undefined;
}
export interface AccessLogConfigRequest {
  CloudWatchLogsConfig?: CloudWatchLogsDeliveryConfigRequest | undefined;
  S3Config?: S3DeliveryConfigRequest | undefined;
}
export interface EnvironmentUpdateWebConfigRequest {
  AccessLogConfig?: AccessLogConfigRequest | undefined;
  EnvironmentAliasConfig?: EnvironmentAliasConfig | undefined;
  SkewProtectionConfig?: SkewProtectionConfig | undefined;
}
export interface DatabaseCloudWatchLogsDeliveryConfigRequest {
  Status: DatabaseCloudWatchLogsDeliveryStatus;
  SamplingRate?: number | undefined;
}
export interface DatabaseS3DeliveryConfigRequest {
  Status: DatabaseS3DeliveryStatus;
  SamplingRate?: number | undefined;
  BucketArn?: string | undefined;
}
export interface DatabaseLogConfigRequest {
  CloudWatchLogsConfig?: DatabaseCloudWatchLogsDeliveryConfigRequest | undefined;
  S3Config?: DatabaseS3DeliveryConfigRequest | undefined;
}
export interface EnvironmentUpdateBackendRequest {
  Auth?: string | undefined;
  Database?: DatabaseConfigRequest | undefined;
  DatabaseLogConfig?: DatabaseLogConfigRequest | undefined;
}
export type OptionalNetworkConnectorArn = string;
export interface EnvironmentUpdateNetworkConfigRequest {
  BuildNetworkConnectorArn?: string | undefined;
  ComputeNetworkConnectorArn?: string | undefined;
}
export interface UpdateEnvironmentRequest {
  AppName: string;
  EnvironmentName: string;
  EnvironmentRoleArn?: string | undefined;
  EnvironmentRolePermissionMode?: EnvironmentRolePermissionMode | undefined;
  SourceConfig?: EnvironmentUpdateSourceConfigRequest | undefined;
  WafLogConfigs?: WafLogConfigRequest[] | undefined;
  GradualRolloutConfig?: GradualRolloutConfig | undefined;
  Web?: EnvironmentUpdateWebConfigRequest | undefined;
  Backend?: EnvironmentUpdateBackendRequest | undefined;
  NetworkConfig?: EnvironmentUpdateNetworkConfigRequest | undefined;
}
export interface UpdateEnvironmentResponse {}
export type IntegrationEnvironmentVariableKeyList = string[];
export interface UpdateIntegrationConfigurationRequest {
  IntegrationName: string;
  IntegrationTypeId?: string | undefined;
  ResourceConfiguration?: ResourceConfiguration | undefined;
  EnvironmentVariables?: IntegrationEnvironmentVariableInput[] | undefined;
  RemoveEnvironmentVariableKeys?: string[] | undefined;
}
export interface UpdateIntegrationConfigurationResponse {}
export interface UpdateNetworkConnectorRequest {
  NetworkConnectorName: string;
  SubnetIds?: string[] | undefined;
  SecurityGroupIds?: string[] | undefined;
  NetworkConnectorRoleArn?: string | undefined;
}
export interface UpdateNetworkConnectorResponse {
  Status: NetworkConnectorStatus;
}
export type AcceptForkPullRequestDeploymentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Accepts a deployment for a specific commit from a forked-repository pull request. Each commit must be accepted before it can be deployed to a preview environment.
 */
export const acceptForkPullRequestDeployment: API.OperationMethod<
  AcceptForkPullRequestDeploymentRequest & RegionInput,
  AcceptForkPullRequestDeploymentResponse,
  AcceptForkPullRequestDeploymentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1840, __c115, 0) as any as S.Schema<AcceptForkPullRequestDeploymentRequest>,
  output: __S(1841, __c115, 1) as any as S.Schema<AcceptForkPullRequestDeploymentResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AcceptForkPullRequestDeployment",
  telemetry: TELEMETRY,
  span: "AcceptForkPullRequestDeployment",
}));

export type CancelGradualRolloutError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Cancels an in-progress gradual rollout for an alias of an environment and returns traffic to the previous deployment.
 */
export const cancelGradualRollout: API.OperationMethod<
  CancelGradualRolloutRequest & RegionInput,
  CancelGradualRolloutResponse,
  CancelGradualRolloutError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<CancelGradualRolloutRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<CancelGradualRolloutResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelGradualRollout",
  telemetry: TELEMETRY,
  span: "CancelGradualRollout",
}));

export type CreateAppError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new Amplify Gen 3 app.
 */
export const createApp: API.OperationMethod<
  CreateAppRequest & RegionInput,
  CreateAppResponse,
  CreateAppError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(38, __c2, 6) as any as S.Schema<CreateAppRequest>,
  output: __S(39, __c2, 7) as any as S.Schema<CreateAppResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateApp",
  telemetry: TELEMETRY,
  span: "CreateApp",
}));

export type CreateDeploymentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | RoleNotAssumableException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a deployment for an environment of a Gen 3 app.
 */
export const createDeployment: API.OperationMethod<
  CreateDeploymentRequest & RegionInput,
  CreateDeploymentResponse,
  CreateDeploymentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(130, __c8, 2) as any as S.Schema<CreateDeploymentRequest>,
  output: __S(131, __c8, 3) as any as S.Schema<CreateDeploymentResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    RoleNotAssumableException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDeployment",
  telemetry: TELEMETRY,
  span: "CreateDeployment",
}));

export type CreateDomainAssociationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a domain association that connects a custom domain to a Gen 3 app.
 */
export const createDomainAssociation: API.OperationMethod<
  CreateDomainAssociationRequest & RegionInput,
  CreateDomainAssociationResponse,
  CreateDomainAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c10, 0) as any as S.Schema<CreateDomainAssociationRequest>,
  output: __S(161, __c10, 1) as any as S.Schema<CreateDomainAssociationResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDomainAssociation",
  telemetry: TELEMETRY,
  span: "CreateDomainAssociation",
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
 * Creates an environment for a Gen 3 app.
 */
export const createEnvironment: API.OperationMethod<
  CreateEnvironmentRequest & RegionInput,
  CreateEnvironmentResponse,
  CreateEnvironmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(209, __c13, 1) as any as S.Schema<CreateEnvironmentRequest>,
  output: __S(210, __c13, 2) as any as S.Schema<CreateEnvironmentResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateEnvironment",
  telemetry: TELEMETRY,
  span: "CreateEnvironment",
}));

export type CreateIntegrationConfigurationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an integration configuration that makes an external resource available to app environments. Amplify Gen 3 handles IAM permissions and credential management automatically, so there are no role assumptions in your application code.
 */
export const createIntegrationConfiguration: API.OperationMethod<
  CreateIntegrationConfigurationRequest & RegionInput,
  CreateIntegrationConfigurationResponse,
  CreateIntegrationConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(320, __c20, 0) as any as S.Schema<CreateIntegrationConfigurationRequest>,
  output: __S(321, __c20, 1) as any as S.Schema<CreateIntegrationConfigurationResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateIntegrationConfiguration",
  telemetry: TELEMETRY,
  span: "CreateIntegrationConfiguration",
}));

export type CreateIntegrationConnectionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a connection between an integration configuration and an environment.
 */
export const createIntegrationConnection: API.OperationMethod<
  CreateIntegrationConnectionRequest & RegionInput,
  CreateIntegrationConnectionResponse,
  CreateIntegrationConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c22, 0) as any as S.Schema<CreateIntegrationConnectionRequest>,
  output: __S(353, __c22, 1) as any as S.Schema<CreateIntegrationConnectionResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateIntegrationConnection",
  telemetry: TELEMETRY,
  span: "CreateIntegrationConnection",
}));

export type CreateNetworkConnectorError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a network connector that provides a Gen 3 app with access to a virtual private cloud (VPC).
 */
export const createNetworkConnector: API.OperationMethod<
  CreateNetworkConnectorRequest & RegionInput,
  CreateNetworkConnectorResponse,
  CreateNetworkConnectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(368, __c23, 0) as any as S.Schema<CreateNetworkConnectorRequest>,
  output: __S(384, __c24, 0) as any as S.Schema<CreateNetworkConnectorResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateNetworkConnector",
  telemetry: TELEMETRY,
  span: "CreateNetworkConnector",
}));

export type CreateSourceUploadError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a source upload and returns a presigned URL for uploading application source artifacts from .zip files.
 */
export const createSourceUpload: API.OperationMethod<
  CreateSourceUploadRequest & RegionInput,
  CreateSourceUploadResponse,
  CreateSourceUploadError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(401, __c25, 1) as any as S.Schema<CreateSourceUploadRequest>,
  output: __S(402, __c25, 2) as any as S.Schema<CreateSourceUploadResponse>,
  errors: [InternalServerException, ThrottlingException, ValidationException],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateSourceUpload",
  telemetry: TELEMETRY,
  span: "CreateSourceUpload",
}));

export type DeleteAliasError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an alias for an environment of a Gen 3 app.
 */
export const deleteAlias: API.OperationMethod<
  DeleteAliasRequest & RegionInput,
  DeleteAliasResponse,
  DeleteAliasError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(432, __c27, 0) as any as S.Schema<DeleteAliasRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteAliasResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAlias",
  telemetry: TELEMETRY,
  span: "DeleteAlias",
}));

export type DeleteAppError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a Gen 3 app.
 */
export const deleteApp: API.OperationMethod<
  DeleteAppRequest & RegionInput,
  DeleteAppResponse,
  DeleteAppError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c28, 0) as any as S.Schema<DeleteAppRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteAppResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteApp",
  telemetry: TELEMETRY,
  span: "DeleteApp",
}));

export type DeleteBackendFromAppError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes the backend from an app. The app remains as a frontend-only app. The request returns after the backend is detached from the app, and the backend and its branches are deleted asynchronously. This permanently deletes the backend's data. If the app has no backend, the request succeeds.
 */
export const deleteBackendFromApp: API.OperationMethod<
  DeleteBackendFromAppRequest & RegionInput,
  DeleteBackendFromAppResponse,
  DeleteBackendFromAppError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(464, __c29, 0) as any as S.Schema<DeleteBackendFromAppRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteBackendFromAppResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteBackendFromApp",
  telemetry: TELEMETRY,
  span: "DeleteBackendFromApp",
}));

export type DeleteBranchError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a branch of an environment and its data. The deletion happens asynchronously. You can't delete the production branch. You can delete other branches even while deployments use them.
 */
export const deleteBranch: API.OperationMethod<
  DeleteBranchRequest & RegionInput,
  DeleteBranchResponse,
  DeleteBranchError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c30, 0) as any as S.Schema<DeleteBranchRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteBranchResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteBranch",
  telemetry: TELEMETRY,
  span: "DeleteBranch",
}));

export type DeleteDeploymentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a deployment for an environment of a Gen 3 app.
 */
export const deleteDeployment: API.OperationMethod<
  DeleteDeploymentRequest & RegionInput,
  DeleteDeploymentResponse,
  DeleteDeploymentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(496, __c31, 0) as any as S.Schema<DeleteDeploymentRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteDeploymentResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDeployment",
  telemetry: TELEMETRY,
  span: "DeleteDeployment",
}));

export type DeleteDomainAssociationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a domain association for a Gen 3 app.
 */
export const deleteDomainAssociation: API.OperationMethod<
  DeleteDomainAssociationRequest & RegionInput,
  DeleteDomainAssociationResponse,
  DeleteDomainAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c32, 0) as any as S.Schema<DeleteDomainAssociationRequest>,
  output: __S(528, __c33, 0) as any as S.Schema<DeleteDomainAssociationResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDomainAssociation",
  telemetry: TELEMETRY,
  span: "DeleteDomainAssociation",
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
 * Deletes an environment for a Gen 3 app.
 */
export const deleteEnvironment: API.OperationMethod<
  DeleteEnvironmentRequest & RegionInput,
  DeleteEnvironmentResponse,
  DeleteEnvironmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c34, 0) as any as S.Schema<DeleteEnvironmentRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteEnvironmentResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteEnvironment",
  telemetry: TELEMETRY,
  span: "DeleteEnvironment",
}));

export type DeleteEnvironmentVariablesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes environment variables for an environment of a Gen 3 app.
 */
export const deleteEnvironmentVariables: API.OperationMethod<
  DeleteEnvironmentVariablesRequest & RegionInput,
  DeleteEnvironmentVariablesResponse,
  DeleteEnvironmentVariablesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(560, __c35, 0) as any as S.Schema<DeleteEnvironmentVariablesRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteEnvironmentVariablesResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteEnvironmentVariables",
  telemetry: TELEMETRY,
  span: "DeleteEnvironmentVariables",
}));

export type DeleteGitConnectionError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a Git connection, so that the service can no longer access repositories through it. This operation doesn't remove the app installation or authorization from your Git provider account. To remove them, use your Git provider's settings. If the connection doesn't exist, the operation succeeds and does nothing.
 */
export const deleteGitConnection: API.OperationMethod<
  DeleteGitConnectionRequest & RegionInput,
  DeleteGitConnectionResponse,
  DeleteGitConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(576, __c36, 0) as any as S.Schema<DeleteGitConnectionRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteGitConnectionResponse>,
  errors: [InternalServerException, ThrottlingException, ValidationException],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteGitConnection",
  telemetry: TELEMETRY,
  span: "DeleteGitConnection",
}));

export type DeleteIdentityProviderConfigError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the identity provider configuration for a Gen 3 app.
 */
export const deleteIdentityProviderConfig: API.OperationMethod<
  DeleteIdentityProviderConfigRequest & RegionInput,
  DeleteIdentityProviderConfigResponse,
  DeleteIdentityProviderConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(592, __c37, 0) as any as S.Schema<DeleteIdentityProviderConfigRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteIdentityProviderConfigResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteIdentityProviderConfig",
  telemetry: TELEMETRY,
  span: "DeleteIdentityProviderConfig",
}));

export type DeleteIntegrationConfigurationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an integration configuration.
 */
export const deleteIntegrationConfiguration: API.OperationMethod<
  DeleteIntegrationConfigurationRequest & RegionInput,
  DeleteIntegrationConfigurationResponse,
  DeleteIntegrationConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c38, 0) as any as S.Schema<DeleteIntegrationConfigurationRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteIntegrationConfigurationResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteIntegrationConfiguration",
  telemetry: TELEMETRY,
  span: "DeleteIntegrationConfiguration",
}));

export type DeleteIntegrationConnectionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an integration connection.
 */
export const deleteIntegrationConnection: API.OperationMethod<
  DeleteIntegrationConnectionRequest & RegionInput,
  DeleteIntegrationConnectionResponse,
  DeleteIntegrationConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(624, __c39, 0) as any as S.Schema<DeleteIntegrationConnectionRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteIntegrationConnectionResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteIntegrationConnection",
  telemetry: TELEMETRY,
  span: "DeleteIntegrationConnection",
}));

export type DeleteNetworkConnectorError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a network connector.
 */
export const deleteNetworkConnector: API.OperationMethod<
  DeleteNetworkConnectorRequest & RegionInput,
  DeleteNetworkConnectorResponse,
  DeleteNetworkConnectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(640, __c40, 0) as any as S.Schema<DeleteNetworkConnectorRequest>,
  output: __S(384, __c24, 0) as any as S.Schema<DeleteNetworkConnectorResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteNetworkConnector",
  telemetry: TELEMETRY,
  span: "DeleteNetworkConnector",
}));

export type DeleteSourceUploadError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a source upload.
 */
export const deleteSourceUpload: API.OperationMethod<
  DeleteSourceUploadRequest & RegionInput,
  DeleteSourceUploadResponse,
  DeleteSourceUploadError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(656, __c41, 0) as any as S.Schema<DeleteSourceUploadRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DeleteSourceUploadResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSourceUpload",
  telemetry: TELEMETRY,
  span: "DeleteSourceUpload",
}));

export type DisableAccessControlError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Disables access control for an environment of a Gen 3 app.
 */
export const disableAccessControl: API.OperationMethod<
  DisableAccessControlRequest & RegionInput,
  DisableAccessControlResponse,
  DisableAccessControlError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(672, __c42, 0) as any as S.Schema<DisableAccessControlRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<DisableAccessControlResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisableAccessControl",
  telemetry: TELEMETRY,
  span: "DisableAccessControl",
}));

export type EnableAccessControlError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Enables access control for an environment of a Gen 3 app so that only authorized users can access it.
 */
export const enableAccessControl: API.OperationMethod<
  EnableAccessControlRequest & RegionInput,
  EnableAccessControlResponse,
  EnableAccessControlError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(688, __c43, 0) as any as S.Schema<EnableAccessControlRequest>,
  output: __S(720, __c45, 0) as any as S.Schema<EnableAccessControlResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "EnableAccessControl",
  telemetry: TELEMETRY,
  span: "EnableAccessControl",
}));

export type GetAccessControlError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the access control configuration for an environment of a Gen 3 app.
 */
export const getAccessControl: API.OperationMethod<
  GetAccessControlRequest & RegionInput,
  GetAccessControlResponse,
  GetAccessControlError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(736, __c46, 0) as any as S.Schema<GetAccessControlRequest>,
  output: __S(737, __c46, 1) as any as S.Schema<GetAccessControlResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAccessControl",
  telemetry: TELEMETRY,
  span: "GetAccessControl",
}));

export type GetAliasError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves an alias for an environment of a Gen 3 app.
 */
export const getAlias: API.OperationMethod<
  GetAliasRequest & RegionInput,
  GetAliasResponse,
  GetAliasError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(752, __c47, 0) as any as S.Schema<GetAliasRequest>,
  output: __S(753, __c47, 1) as any as S.Schema<GetAliasResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAlias",
  telemetry: TELEMETRY,
  span: "GetAlias",
}));

export type GetApiKeyError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns an API key for a branch, including the key value. The key value is a credential. Store it securely and don't log it.
 */
export const getApiKey: API.OperationMethod<
  GetApiKeyRequest & RegionInput,
  GetApiKeyResponse,
  GetApiKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c50, 0) as any as S.Schema<GetApiKeyRequest>,
  output: __S(801, __c50, 1) as any as S.Schema<GetApiKeyResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetApiKey",
  telemetry: TELEMETRY,
  span: "GetApiKey",
}));

export type GetAppError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves a Gen 3 app.
 */
export const getApp: API.OperationMethod<
  GetAppRequest & RegionInput,
  GetAppResponse,
  GetAppError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(816, __c51, 0) as any as S.Schema<GetAppRequest>,
  output: __S(823, __c51, 7) as any as S.Schema<GetAppResponse>,
  errors: [InternalServerException, ResourceNotFoundException, ThrottlingException],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetApp",
  telemetry: TELEMETRY,
  span: "GetApp",
}));

export type GetBranchError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about a branch of an environment.
 */
export const getBranch: API.OperationMethod<
  GetBranchRequest & RegionInput,
  GetBranchResponse,
  GetBranchError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(864, __c54, 0) as any as S.Schema<GetBranchRequest>,
  output: __S(868, __c54, 4) as any as S.Schema<GetBranchResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetBranch",
  telemetry: TELEMETRY,
  span: "GetBranch",
}));

export type GetDeploymentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a deployment for an environment of a Gen 3 app.
 */
export const getDeployment: API.OperationMethod<
  GetDeploymentRequest & RegionInput,
  GetDeploymentResponse,
  GetDeploymentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c56, 0) as any as S.Schema<GetDeploymentRequest>,
  output: __S(903, __c56, 7) as any as S.Schema<GetDeploymentResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDeployment",
  telemetry: TELEMETRY,
  span: "GetDeployment",
}));

export type GetDomainAssociationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a domain association for a Gen 3 app.
 */
export const getDomainAssociation: API.OperationMethod<
  GetDomainAssociationRequest & RegionInput,
  GetDomainAssociationResponse,
  GetDomainAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(960, __c60, 0) as any as S.Schema<GetDomainAssociationRequest>,
  output: __S(961, __c60, 1) as any as S.Schema<GetDomainAssociationResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDomainAssociation",
  telemetry: TELEMETRY,
  span: "GetDomainAssociation",
}));

export type GetDomainConnectUrlError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a signed URL you can use to configure DNS for a custom domain through a supported registrar.
 */
export const getDomainConnectUrl: API.OperationMethod<
  GetDomainConnectUrlRequest & RegionInput,
  GetDomainConnectUrlResponse,
  GetDomainConnectUrlError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(976, __c61, 0) as any as S.Schema<GetDomainConnectUrlRequest>,
  output: __S(977, __c61, 1) as any as S.Schema<GetDomainConnectUrlResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDomainConnectUrl",
  telemetry: TELEMETRY,
  span: "GetDomainConnectUrl",
}));

export type GetEnvironmentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves an environment for a Gen 3 app.
 */
export const getEnvironment: API.OperationMethod<
  GetEnvironmentRequest & RegionInput,
  GetEnvironmentResponse,
  GetEnvironmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c62, 0) as any as S.Schema<GetEnvironmentRequest>,
  output: __S(995, __c62, 3) as any as S.Schema<GetEnvironmentResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetEnvironment",
  telemetry: TELEMETRY,
  span: "GetEnvironment",
}));

export type GetEnvironmentsForNetworkConnectorError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the environments that have a network connector.
 */
export const getEnvironmentsForNetworkConnector: API.PaginatedOperationMethod<
  GetEnvironmentsForNetworkConnectorRequest & RegionInput,
  GetEnvironmentsForNetworkConnectorResponse,
  GetEnvironmentsForNetworkConnectorError,
  Credentials | HttpClient.HttpClient,
  ConnectorReferenceSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1040, __c65, 0) as any as S.Schema<GetEnvironmentsForNetworkConnectorRequest>,
  output: __S(1043, __c65, 3) as any as S.Schema<GetEnvironmentsForNetworkConnectorResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetEnvironmentsForNetworkConnector",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ConnectorReferences",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetEnvironmentsForNetworkConnector",
})) as any;

export type GetFileError =
  | AccessDeniedException
  | GitConnectionDisconnectedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets the contents of a file from a repository branch. Files can be up to 1 MiB. The AWS Management Console uses this operation when you create an app from a repository. To view files in detail, use your Git provider.
 */
export const getFile: API.OperationMethod<
  GetFileRequest & RegionInput,
  GetFileResponse,
  GetFileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1056, __c66, 0) as any as S.Schema<GetFileRequest>,
  output: __S(1057, __c66, 1) as any as S.Schema<GetFileResponse>,
  errors: [
    GitConnectionDisconnectedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetFile",
  telemetry: TELEMETRY,
  span: "GetFile",
}));

export type GetFolderError =
  | AccessDeniedException
  | GitConnectionDisconnectedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the files and subfolders directly inside a folder of a repository branch. The AWS Management Console uses this operation when you create an app from a repository. To browse a repository in detail, use your Git provider.
 */
export const getFolder: API.OperationMethod<
  GetFolderRequest & RegionInput,
  GetFolderResponse,
  GetFolderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1072, __c67, 0) as any as S.Schema<GetFolderRequest>,
  output: __S(1075, __c67, 3) as any as S.Schema<GetFolderResponse>,
  errors: [
    GitConnectionDisconnectedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetFolder",
  telemetry: TELEMETRY,
  span: "GetFolder",
}));

export type GetIdentityProviderConfigError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the identity provider configuration for a Gen 3 app.
 */
export const getIdentityProviderConfig: API.OperationMethod<
  GetIdentityProviderConfigRequest & RegionInput,
  GetIdentityProviderConfigResponse,
  GetIdentityProviderConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c68, 0) as any as S.Schema<GetIdentityProviderConfigRequest>,
  output: __S(1091, __c68, 3) as any as S.Schema<GetIdentityProviderConfigResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetIdentityProviderConfig",
  telemetry: TELEMETRY,
  span: "GetIdentityProviderConfig",
}));

export type GetIntegrationConfigurationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves an integration configuration.
 */
export const getIntegrationConfiguration: API.OperationMethod<
  GetIntegrationConfigurationRequest & RegionInput,
  GetIntegrationConfigurationResponse,
  GetIntegrationConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1120, __c70, 0) as any as S.Schema<GetIntegrationConfigurationRequest>,
  output: __S(1136, __c71, 0) as any as S.Schema<GetIntegrationConfigurationResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetIntegrationConfiguration",
  telemetry: TELEMETRY,
  span: "GetIntegrationConfiguration",
}));

export type GetIntegrationConnectionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves an integration connection.
 */
export const getIntegrationConnection: API.OperationMethod<
  GetIntegrationConnectionRequest & RegionInput,
  GetIntegrationConnectionResponse,
  GetIntegrationConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1152, __c72, 0) as any as S.Schema<GetIntegrationConnectionRequest>,
  output: __S(1168, __c73, 0) as any as S.Schema<GetIntegrationConnectionResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetIntegrationConnection",
  telemetry: TELEMETRY,
  span: "GetIntegrationConnection",
}));

export type GetNetworkConnectorError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a network connector.
 */
export const getNetworkConnector: API.OperationMethod<
  GetNetworkConnectorRequest & RegionInput,
  GetNetworkConnectorResponse,
  GetNetworkConnectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1184, __c74, 0) as any as S.Schema<GetNetworkConnectorRequest>,
  output: __S(1185, __c74, 1) as any as S.Schema<GetNetworkConnectorResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetNetworkConnector",
  telemetry: TELEMETRY,
  span: "GetNetworkConnector",
}));

export type GetRestoreWindowError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the point-in-time restore window for the production branch. The window is the range of times that you can specify in a RestoreBranch request. The latest restorable time advances continuously. If no restore window is available yet, for example because the production branch has no completed deployment, the response omits both times.
 */
export const getRestoreWindow: API.OperationMethod<
  GetRestoreWindowRequest & RegionInput,
  GetRestoreWindowResponse,
  GetRestoreWindowError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1200, __c75, 0) as any as S.Schema<GetRestoreWindowRequest>,
  output: __S(1201, __c75, 1) as any as S.Schema<GetRestoreWindowResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRestoreWindow",
  telemetry: TELEMETRY,
  span: "GetRestoreWindow",
}));

export type GetSourceUploadError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a source upload.
 */
export const getSourceUpload: API.OperationMethod<
  GetSourceUploadRequest & RegionInput,
  GetSourceUploadResponse,
  GetSourceUploadError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1216, __c76, 0) as any as S.Schema<GetSourceUploadRequest>,
  output: __S(1217, __c76, 1) as any as S.Schema<GetSourceUploadResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSourceUpload",
  telemetry: TELEMETRY,
  span: "GetSourceUpload",
}));

export type ListAccessControlsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the access control configurations for a Gen 3 app.
 */
export const listAccessControls: API.PaginatedOperationMethod<
  ListAccessControlsRequest & RegionInput,
  ListAccessControlsResponse,
  ListAccessControlsError,
  Credentials | HttpClient.HttpClient,
  AccessControlSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1232, __c77, 0) as any as S.Schema<ListAccessControlsRequest>,
  output: __S(1235, __c77, 3) as any as S.Schema<ListAccessControlsResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAccessControls",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AccessControls",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAccessControls",
})) as any;

export type ListAliasesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the aliases for an environment of a Gen 3 app.
 */
export const listAliases: API.PaginatedOperationMethod<
  ListAliasesRequest & RegionInput,
  ListAliasesResponse,
  ListAliasesError,
  Credentials | HttpClient.HttpClient,
  AliasSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1248, __c78, 0) as any as S.Schema<ListAliasesRequest>,
  output: __S(1249, __c78, 1) as any as S.Schema<ListAliasesResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAliases",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Aliases",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAliases",
})) as any;

export type ListApiKeysError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the API keys for a branch. The response includes only the metadata for each key, not the key value. To get the value of a key, use GetApiKey.
 */
export const listApiKeys: API.PaginatedOperationMethod<
  ListApiKeysRequest & RegionInput,
  ListApiKeysResponse,
  ListApiKeysError,
  Credentials | HttpClient.HttpClient,
  ApiKeySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1264, __c79, 0) as any as S.Schema<ListApiKeysRequest>,
  output: __S(1267, __c79, 3) as any as S.Schema<ListApiKeysResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListApiKeys",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "ApiKeys",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListApiKeys",
})) as any;

export type ListAppsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the existing Gen 3 apps.
 */
export const listApps: API.PaginatedOperationMethod<
  ListAppsRequest & RegionInput,
  ListAppsResponse,
  ListAppsError,
  Credentials | HttpClient.HttpClient,
  AppSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1280, __c80, 0) as any as S.Schema<ListAppsRequest>,
  output: __S(1283, __c80, 3) as any as S.Schema<ListAppsResponse>,
  errors: [InternalServerException, ThrottlingException, ValidationException],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListApps",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Apps",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListApps",
})) as any;

export type ListBranchesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the branches for an environment.
 */
export const listBranches: API.PaginatedOperationMethod<
  ListBranchesRequest & RegionInput,
  ListBranchesResponse,
  ListBranchesError,
  Credentials | HttpClient.HttpClient,
  BranchSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1296, __c81, 0) as any as S.Schema<ListBranchesRequest>,
  output: __S(1299, __c81, 3) as any as S.Schema<ListBranchesResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListBranches",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Branches",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBranches",
})) as any;

export type ListDeploymentsForAppError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the deployments for a Gen 3 app.
 */
export const listDeploymentsForApp: API.PaginatedOperationMethod<
  ListDeploymentsForAppRequest & RegionInput,
  ListDeploymentsForAppResponse,
  ListDeploymentsForAppError,
  Credentials | HttpClient.HttpClient,
  DeploymentSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1312, __c82, 0) as any as S.Schema<ListDeploymentsForAppRequest>,
  output: __S(1330, __c83, 2) as any as S.Schema<ListDeploymentsForAppResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDeploymentsForApp",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Deployments",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDeploymentsForApp",
})) as any;

export type ListDeploymentsForEnvironmentError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the deployments for an environment of a Gen 3 app.
 */
export const listDeploymentsForEnvironment: API.PaginatedOperationMethod<
  ListDeploymentsForEnvironmentRequest & RegionInput,
  ListDeploymentsForEnvironmentResponse,
  ListDeploymentsForEnvironmentError,
  Credentials | HttpClient.HttpClient,
  DeploymentSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1344, __c84, 0) as any as S.Schema<ListDeploymentsForEnvironmentRequest>,
  output: __S(1330, __c83, 2) as any as S.Schema<ListDeploymentsForEnvironmentResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDeploymentsForEnvironment",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Deployments",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDeploymentsForEnvironment",
})) as any;

export type ListDomainAssociationsForAccountError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the domain associations for all Gen 3 apps in the account.
 */
export const listDomainAssociationsForAccount: API.PaginatedOperationMethod<
  ListDomainAssociationsForAccountRequest & RegionInput,
  ListDomainAssociationsForAccountResponse,
  ListDomainAssociationsForAccountError,
  Credentials | HttpClient.HttpClient,
  DomainAssociationAccountSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1360, __c85, 0) as any as S.Schema<ListDomainAssociationsForAccountRequest>,
  output: __S(1363, __c85, 3) as any as S.Schema<ListDomainAssociationsForAccountResponse>,
  errors: [InternalServerException, ThrottlingException, ValidationException],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDomainAssociationsForAccount",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "DomainAssociations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDomainAssociationsForAccount",
})) as any;

export type ListDomainAssociationsForAppError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the domain associations for a Gen 3 app.
 */
export const listDomainAssociationsForApp: API.PaginatedOperationMethod<
  ListDomainAssociationsForAppRequest & RegionInput,
  ListDomainAssociationsForAppResponse,
  ListDomainAssociationsForAppError,
  Credentials | HttpClient.HttpClient,
  DomainAssociationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1376, __c86, 0) as any as S.Schema<ListDomainAssociationsForAppRequest>,
  output: __S(1379, __c86, 3) as any as S.Schema<ListDomainAssociationsForAppResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDomainAssociationsForApp",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "DomainAssociations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDomainAssociationsForApp",
})) as any;

export type ListEnvironmentsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the environments for a Gen 3 app.
 */
export const listEnvironments: API.PaginatedOperationMethod<
  ListEnvironmentsRequest & RegionInput,
  ListEnvironmentsResponse,
  ListEnvironmentsError,
  Credentials | HttpClient.HttpClient,
  EnvironmentSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1392, __c87, 0) as any as S.Schema<ListEnvironmentsRequest>,
  output: __S(1397, __c87, 5) as any as S.Schema<ListEnvironmentsResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListEnvironments",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Environments",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListEnvironments",
})) as any;

export type ListEnvironmentVariablesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the environment variables for an environment of a Gen 3 app.
 */
export const listEnvironmentVariables: API.PaginatedOperationMethod<
  ListEnvironmentVariablesRequest & RegionInput,
  ListEnvironmentVariablesResponse,
  ListEnvironmentVariablesError,
  Credentials | HttpClient.HttpClient,
  EnvironmentVariableOutput
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1408, __c88, 0) as any as S.Schema<ListEnvironmentVariablesRequest>,
  output: __S(1409, __c88, 1) as any as S.Schema<ListEnvironmentVariablesResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListEnvironmentVariables",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "EnvironmentVariables",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListEnvironmentVariables",
})) as any;

export type ListGitBranchesError =
  | AccessDeniedException
  | GitConnectionDisconnectedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the branches of a repository. The AWS Management Console uses this operation to show the branches that you can choose from when you create an app.
 */
export const listGitBranches: API.PaginatedOperationMethod<
  ListGitBranchesRequest & RegionInput,
  ListGitBranchesResponse,
  ListGitBranchesError,
  Credentials | HttpClient.HttpClient,
  GitBranchSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1424, __c89, 0) as any as S.Schema<ListGitBranchesRequest>,
  output: __S(1427, __c89, 3) as any as S.Schema<ListGitBranchesResponse>,
  errors: [
    GitConnectionDisconnectedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGitBranches",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Branches",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGitBranches",
})) as any;

export type ListGitConnectionsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the GitHub and GitLab accounts that are connected to your AWS account in this Region.
 */
export const listGitConnections: API.PaginatedOperationMethod<
  ListGitConnectionsRequest & RegionInput,
  ListGitConnectionsResponse,
  ListGitConnectionsError,
  Credentials | HttpClient.HttpClient,
  GitConnectionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1440, __c90, 0) as any as S.Schema<ListGitConnectionsRequest>,
  output: __S(1443, __c90, 3) as any as S.Schema<ListGitConnectionsResponse>,
  errors: [InternalServerException, ThrottlingException, ValidationException],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGitConnections",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "GitConnections",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGitConnections",
})) as any;

export type ListIntegrationConfigurationsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the integration configurations in the account.
 */
export const listIntegrationConfigurations: API.PaginatedOperationMethod<
  ListIntegrationConfigurationsRequest & RegionInput,
  ListIntegrationConfigurationsResponse,
  ListIntegrationConfigurationsError,
  Credentials | HttpClient.HttpClient,
  IntegrationConfigurationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1456, __c91, 0) as any as S.Schema<ListIntegrationConfigurationsRequest>,
  output: __S(1458, __c91, 2) as any as S.Schema<ListIntegrationConfigurationsResponse>,
  errors: [InternalServerException, ThrottlingException, ValidationException],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListIntegrationConfigurations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "IntegrationConfigurations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListIntegrationConfigurations",
})) as any;

export type ListIntegrationConnectionsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the integration connections.
 */
export const listIntegrationConnections: API.PaginatedOperationMethod<
  ListIntegrationConnectionsRequest & RegionInput,
  ListIntegrationConnectionsResponse,
  ListIntegrationConnectionsError,
  Credentials | HttpClient.HttpClient,
  IntegrationConnectionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1472, __c92, 0) as any as S.Schema<ListIntegrationConnectionsRequest>,
  output: __S(1474, __c92, 2) as any as S.Schema<ListIntegrationConnectionsResponse>,
  errors: [InternalServerException, ThrottlingException, ValidationException],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListIntegrationConnections",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "IntegrationConnections",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListIntegrationConnections",
})) as any;

export type ListIntegrationTypesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the available integrations.
 */
export const listIntegrationTypes: API.PaginatedOperationMethod<
  ListIntegrationTypesRequest & RegionInput,
  ListIntegrationTypesResponse,
  ListIntegrationTypesError,
  Credentials | HttpClient.HttpClient,
  IntegrationType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1488, __c93, 0) as any as S.Schema<ListIntegrationTypesRequest>,
  output: __S(1493, __c93, 5) as any as S.Schema<ListIntegrationTypesResponse>,
  errors: [InternalServerException, ThrottlingException, ValidationException],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListIntegrationTypes",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "IntegrationTypes",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListIntegrationTypes",
})) as any;

export type ListNetworkConnectorsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the network connectors.
 */
export const listNetworkConnectors: API.PaginatedOperationMethod<
  ListNetworkConnectorsRequest & RegionInput,
  ListNetworkConnectorsResponse,
  ListNetworkConnectorsError,
  Credentials | HttpClient.HttpClient,
  NetworkConnectorSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1504, __c94, 0) as any as S.Schema<ListNetworkConnectorsRequest>,
  output: __S(1507, __c94, 3) as any as S.Schema<ListNetworkConnectorsResponse>,
  errors: [InternalServerException, ThrottlingException, ValidationException],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworkConnectors",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "NetworkConnectors",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkConnectors",
})) as any;

export type ListPlanViolationsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * List the violations preventing an account to change flat rate plans. An empty list means the account already fits the target plan. If you allow the ListPlanViolations permission for your account, any requestor can see all project names that violate a downgrade from all Regions.
 */
export const listPlanViolations: API.PaginatedOperationMethod<
  ListPlanViolationsRequest & RegionInput,
  ListPlanViolationsResponse,
  ListPlanViolationsError,
  Credentials | HttpClient.HttpClient,
  PlanViolation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1520, __c95, 0) as any as S.Schema<ListPlanViolationsRequest>,
  output: __S(1529, __c95, 9) as any as S.Schema<ListPlanViolationsResponse>,
  errors: [InternalServerException, ThrottlingException, ValidationException],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPlanViolations",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Violations",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPlanViolations",
})) as any;

export type ListRepositoriesError =
  | AccessDeniedException
  | GitConnectionDisconnectedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the repositories that a Git connection can access. For GitHub, these are the repositories that you granted to the app installation. For GitLab, these are the projects that you're a member of, with the most recently active first. The AWS Management Console uses this operation to show the repositories that you can choose from when you create an app.
 */
export const listRepositories: API.PaginatedOperationMethod<
  ListRepositoriesRequest & RegionInput,
  ListRepositoriesResponse,
  ListRepositoriesError,
  Credentials | HttpClient.HttpClient,
  RepositorySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1536, __c96, 0) as any as S.Schema<ListRepositoriesRequest>,
  output: __S(1539, __c96, 3) as any as S.Schema<ListRepositoriesResponse>,
  errors: [
    GitConnectionDisconnectedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRepositories",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Repositories",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRepositories",
})) as any;

export type ListSourceUploadsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the source uploads in the account.
 */
export const listSourceUploads: API.PaginatedOperationMethod<
  ListSourceUploadsRequest & RegionInput,
  ListSourceUploadsResponse,
  ListSourceUploadsError,
  Credentials | HttpClient.HttpClient,
  SourceUploadSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1552, __c97, 0) as any as S.Schema<ListSourceUploadsRequest>,
  output: __S(1555, __c97, 3) as any as S.Schema<ListSourceUploadsResponse>,
  errors: [InternalServerException, ThrottlingException, ValidationException],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSourceUploads",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "SourceUploads",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSourceUploads",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the tags for an Amplify resource.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1568, __c98, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(1569, __c98, 1) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type PutEnvironmentVariablesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates environment variables for an environment of a Gen 3 app.
 */
export const putEnvironmentVariables: API.OperationMethod<
  PutEnvironmentVariablesRequest & RegionInput,
  PutEnvironmentVariablesResponse,
  PutEnvironmentVariablesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1586, __c99, 2) as any as S.Schema<PutEnvironmentVariablesRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<PutEnvironmentVariablesResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutEnvironmentVariables",
  telemetry: TELEMETRY,
  span: "PutEnvironmentVariables",
}));

export type PutIdentityProviderConfigError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the identity provider configuration for a Gen 3 app.
 */
export const putIdentityProviderConfig: API.OperationMethod<
  PutIdentityProviderConfigRequest & RegionInput,
  PutIdentityProviderConfigResponse,
  PutIdentityProviderConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1602, __c100, 2) as any as S.Schema<PutIdentityProviderConfigRequest>,
  output: __S(720, __c45, 0) as any as S.Schema<PutIdentityProviderConfigResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutIdentityProviderConfig",
  telemetry: TELEMETRY,
  span: "PutIdentityProviderConfig",
}));

export type ResetCacheError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes cached content for a deployment of an environment by cache tag.
 */
export const resetCache: API.OperationMethod<
  ResetCacheInput & RegionInput,
  ResetCacheOutput,
  ResetCacheError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1616, __c101, 0) as any as S.Schema<ResetCacheInput>,
  output: __S(16, __c1, 0) as any as S.Schema<ResetCacheOutput>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ResetCache",
  telemetry: TELEMETRY,
  span: "ResetCache",
}));

export type RestoreBranchError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Restores the data of the production branch to a point in time in a new branch of the Production environment. The production branch isn't changed, and no deployment uses the new branch. The name of the new branch is production- followed by the restore time in seconds since the epoch. The restore runs asynchronously. To connect to the new branch, call GetBranch with the returned branch ARN until it returns a DatabaseConnection. When you no longer need the branch, delete it with DeleteBranch. A request to restore to the same time as an earlier request returns the branch that the earlier request created.
 */
export const restoreBranch: API.OperationMethod<
  RestoreBranchRequest & RegionInput,
  RestoreBranchResponse,
  RestoreBranchError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1632, __c102, 0) as any as S.Schema<RestoreBranchRequest>,
  output: __S(1633, __c102, 1) as any as S.Schema<RestoreBranchResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RestoreBranch",
  telemetry: TELEMETRY,
  span: "RestoreBranch",
}));

export type ResumeBackendError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Resumes the paused backend of an app by restoring its database from a snapshot. The resume runs asynchronously. Call GetApp until the backend status is READY. You can resume only a backend that is PAUSED or PAUSING. For any other status, the request fails with a ConflictException. The operation isn't idempotent: repeating the request after the backend is RESUMING or READY fails with a ConflictException. A backend that was paused because a database reached its storage limit can't be resumed until the plan covers the size of the database or the database is deleted. A backend that used its plan's monthly allowance can't be resumed until the plan is upgraded or the allowance resets at the start of the next month (UTC). In both cases, the request fails with a ConflictException. If the account already has the maximum number of backends and the resume needs a new backend, the request fails with a ServiceQuotaExceededException.
 */
export const resumeBackend: API.OperationMethod<
  ResumeBackendRequest & RegionInput,
  ResumeBackendResponse,
  ResumeBackendError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1648, __c103, 0) as any as S.Schema<ResumeBackendRequest>,
  output: __S(384, __c24, 0) as any as S.Schema<ResumeBackendResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ResumeBackend",
  telemetry: TELEMETRY,
  span: "ResumeBackend",
}));

export type RevokeApiKeyError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Revokes an API key for a branch. A revoked key has a status of INACTIVE and is rejected. You can't reactivate a revoked key, and Amplify doesn't create a replacement key. Revoking a key that is already revoked succeeds and leaves the key INACTIVE.
 */
export const revokeApiKey: API.OperationMethod<
  RevokeApiKeyRequest & RegionInput,
  RevokeApiKeyResponse,
  RevokeApiKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1664, __c104, 0) as any as S.Schema<RevokeApiKeyRequest>,
  output: __S(1665, __c104, 1) as any as S.Schema<RevokeApiKeyResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RevokeApiKey",
  telemetry: TELEMETRY,
  span: "RevokeApiKey",
}));

export type RotateIdentityProviderSecretError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Rotates the client secret for the identity provider configuration of a Gen 3 app.
 */
export const rotateIdentityProviderSecret: API.OperationMethod<
  RotateIdentityProviderSecretRequest & RegionInput,
  RotateIdentityProviderSecretResponse,
  RotateIdentityProviderSecretError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1680, __c105, 0) as any as S.Schema<RotateIdentityProviderSecretRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<RotateIdentityProviderSecretResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RotateIdentityProviderSecret",
  telemetry: TELEMETRY,
  span: "RotateIdentityProviderSecret",
}));

export type StartAuthorizationFlowError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts connecting a GitHub or GitLab account to your AWS account. The returned URL opens the Git provider page where you sign in and grant access. The AWS Management Console uses this operation when you connect a Git provider account.
 */
export const startAuthorizationFlow: API.OperationMethod<
  StartAuthorizationFlowRequest & RegionInput,
  StartAuthorizationFlowResponse,
  StartAuthorizationFlowError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1696, __c106, 0) as any as S.Schema<StartAuthorizationFlowRequest>,
  output: __S(1697, __c106, 1) as any as S.Schema<StartAuthorizationFlowResponse>,
  errors: [InternalServerException, ThrottlingException, ValidationException],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartAuthorizationFlow",
  telemetry: TELEMETRY,
  span: "StartAuthorizationFlow",
}));

export type StartCacheRevalidationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Revalidates cached content for a deployment of an environment by cache tag.
 */
export const startCacheRevalidation: API.OperationMethod<
  StartCacheRevalidationInput & RegionInput,
  StartCacheRevalidationOutput,
  StartCacheRevalidationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1712, __c107, 0) as any as S.Schema<StartCacheRevalidationInput>,
  output: __S(16, __c1, 0) as any as S.Schema<StartCacheRevalidationOutput>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartCacheRevalidation",
  telemetry: TELEMETRY,
  span: "StartCacheRevalidation",
}));

export type TagResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Adds tags to an Amplify resource.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1728, __c108, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<TagResourceResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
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
 * Removes tags from an Amplify resource.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1744, __c109, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateAccessControlError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the access control configuration for an environment of a Gen 3 app.
 */
export const updateAccessControl: API.OperationMethod<
  UpdateAccessControlRequest & RegionInput,
  UpdateAccessControlResponse,
  UpdateAccessControlError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1760, __c110, 0) as any as S.Schema<UpdateAccessControlRequest>,
  output: __S(720, __c45, 0) as any as S.Schema<UpdateAccessControlResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAccessControl",
  telemetry: TELEMETRY,
  span: "UpdateAccessControl",
}));

export type UpdateAliasRoutingError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the traffic routing for an alias of an environment.
 */
export const updateAliasRouting: API.OperationMethod<
  UpdateAliasRoutingRequest & RegionInput,
  UpdateAliasRoutingResponse,
  UpdateAliasRoutingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1776, __c111, 0) as any as S.Schema<UpdateAliasRoutingRequest>,
  output: __S(1777, __c111, 1) as any as S.Schema<UpdateAliasRoutingResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAliasRouting",
  telemetry: TELEMETRY,
  span: "UpdateAliasRouting",
}));

export type UpdateAppError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a Gen 3 app.
 */
export const updateApp: API.OperationMethod<
  UpdateAppRequest & RegionInput,
  UpdateAppResponse,
  UpdateAppError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1793, __c112, 1) as any as S.Schema<UpdateAppRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<UpdateAppResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateApp",
  telemetry: TELEMETRY,
  span: "UpdateApp",
}));

export type UpdateDomainAssociationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a domain association for a Gen 3 app.
 */
export const updateDomainAssociation: API.OperationMethod<
  UpdateDomainAssociationRequest & RegionInput,
  UpdateDomainAssociationResponse,
  UpdateDomainAssociationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1808, __c113, 0) as any as S.Schema<UpdateDomainAssociationRequest>,
  output: __S(528, __c33, 0) as any as S.Schema<UpdateDomainAssociationResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDomainAssociation",
  telemetry: TELEMETRY,
  span: "UpdateDomainAssociation",
}));

export type UpdateEnvironmentError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an environment for a Gen 3 app.
 */
export const updateEnvironment: API.OperationMethod<
  UpdateEnvironmentRequest & RegionInput,
  UpdateEnvironmentResponse,
  UpdateEnvironmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1832, __c114, 8) as any as S.Schema<UpdateEnvironmentRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<UpdateEnvironmentResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateEnvironment",
  telemetry: TELEMETRY,
  span: "UpdateEnvironment",
}));

export type UpdateIntegrationConfigurationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an integration configuration.
 */
export const updateIntegrationConfiguration: API.OperationMethod<
  UpdateIntegrationConfigurationRequest & RegionInput,
  UpdateIntegrationConfigurationResponse,
  UpdateIntegrationConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1856, __c116, 0) as any as S.Schema<UpdateIntegrationConfigurationRequest>,
  output: __S(16, __c1, 0) as any as S.Schema<UpdateIntegrationConfigurationResponse>,
  errors: [
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateIntegrationConfiguration",
  telemetry: TELEMETRY,
  span: "UpdateIntegrationConfiguration",
}));

export type UpdateNetworkConnectorError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a network connector.
 */
export const updateNetworkConnector: API.OperationMethod<
  UpdateNetworkConnectorRequest & RegionInput,
  UpdateNetworkConnectorResponse,
  UpdateNetworkConnectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1872, __c117, 0) as any as S.Schema<UpdateNetworkConnectorRequest>,
  output: __S(384, __c24, 0) as any as S.Schema<UpdateNetworkConnectorResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: awsServiceErrorsWith(AccessDeniedException),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateNetworkConnector",
  telemetry: TELEMETRY,
  span: "UpdateNetworkConnector",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          AliasName: S.String.pipe(T.HttpLabel("AliasName")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/aliases/{AliasName}/rollout/cancel",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CancelGradualRolloutRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "CancelGradualRolloutResponse" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ RepositoryUrl: S.String, ProductionBranch: S.String }),
      ).annotate({ identifier: "AppGitHubSourceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ RepositoryUrl: S.String, Owner: S.String, ProductionBranch: S.String }),
      ).annotate({ identifier: "AppGitLabSourceRequest" });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ GitHubSource: __S(32, __c2, 0) }),
        /*@__PURE__*/ S.Struct({ GitLabSource: __S(33, __c2, 1) }),
      ]);
    case 3:
      return S.suspend(() =>
        S.Struct({ ExecutionRoleArn: S.String, PermissionMode: S.optional(S.String) }),
      ).annotate({ identifier: "EnvironmentPermissionsConfigRequest" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          EnvironmentType: S.String,
          EnvironmentPermissionsConfig: __S(35, __c2, 3),
          EnvironmentNetworkConfig: S.optional(__S(96, __c6, 0)),
          Backend: S.optional(__S(64, __c4, 0)),
        }),
      ).annotate({ identifier: "DefaultEnvironmentConfiguration" });
    case 5:
      return S.Array(__S(36, __c2, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String,
          SourceConfig: S.optional(__S(34, __c2, 2)),
          Web: S.optional(__S(113, __c7, 1)),
          Backend: S.optional(__S(114, __c7, 2)),
          DefaultEnvironmentsConfiguration: __S(37, __c2, 5),
          Tags: S.optional(__S(48, __c3, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/apps" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateAppRequest" });
    case 7:
      return S.suspend(() => S.Struct({ AppArn: S.String })).annotate({
        identifier: "CreateAppResponse",
      });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Auth: S.optional(S.String), Database: S.optional(__S(80, __c5, 0)) }),
      ).annotate({ identifier: "EnvironmentBackendConfigRequest" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxBackendCapacityUnits: S.optional(S.Number),
          BackupRetentionDays: S.optional(S.Number),
        }),
      ).annotate({ identifier: "DatabaseConfigRequest" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          BuildNetworkConnectorArn: S.optional(S.String),
          ComputeNetworkConnectorArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "EnvironmentNetworkConfigRequest" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          InstallCommand: S.optional(S.String),
          BuildCommand: S.optional(S.String),
          RootDirectory: S.optional(S.String),
          OutputDirectory: S.optional(S.String),
        }),
      ).annotate({ identifier: "AppBuildConfigRequest" });
    case 1:
      return S.suspend(() => S.Struct({ BuildConfig: S.optional(__S(112, __c7, 0)) })).annotate({
        identifier: "AppWebConfigRequest",
      });
    case 2:
      return S.suspend(() => S.Struct({ MigrationsDirectory: S.optional(S.String) })).annotate({
        identifier: "AppBackendRequest",
      });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ GitRef: S.String })).annotate({
        identifier: "DeploymentGitSourceRequest",
      });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ GitSource: __S(128, __c8, 0) }),
        /*@__PURE__*/ S.Struct({ ManualUploadSource: __S(144, __c9, 0) }),
      ]);
    case 2:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          SourceConfig: S.optional(__S(129, __c8, 1)),
          Description: S.optional(S.String),
          Tags: S.optional(__S(48, __c3, 0)),
          BranchArn: S.optional(S.String),
          PublishableKeyAction: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/deployments",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDeploymentRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({ DeploymentId: S.String, DeploymentArn: S.String, Status: S.String }),
      ).annotate({ identifier: "CreateDeploymentResponse" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ SourceUploadId: S.String, SourceType: S.String })).annotate(
        { identifier: "DeploymentManualUploadSourceRequest" },
      );
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          DomainName: S.String,
          Routing: __S(194, __c12, 2),
          DnsManagementType: S.String,
          Tags: S.optional(__S(48, __c3, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{AppName}/domains" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDomainAssociationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DomainAssociationArn: S.String,
          DomainStatus: S.String,
          DnsRecords: __S(177, __c11, 1),
        }),
      ).annotate({ identifier: "CreateDomainAssociationResponse" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Type: S.String, Name: S.String, Value: S.String, Purpose: S.String }),
      ).annotate({ identifier: "DnsRecord" });
    case 1:
      return S.Array(__S(176, __c11, 0));
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ AliasArn: S.String })).annotate({
        identifier: "AliasRouting",
      });
    case 1:
      return S.suspend(() => S.Struct({ TargetUrl: S.String, StatusCode: S.String })).annotate({
        identifier: "RedirectRouting",
      });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ alias: __S(192, __c12, 0) }),
        /*@__PURE__*/ S.Struct({ redirect: __S(193, __c12, 1) }),
      ]);
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          EnvironmentAliasConfig: S.optional(__S(304, __c19, 0)),
          SkewProtectionConfig: S.optional(__S(305, __c19, 1)),
        }),
      ).annotate({ identifier: "EnvironmentWebConfigRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String,
          EnvironmentRoleArn: S.String,
          EnvironmentRolePermissionMode: S.optional(S.String),
          SourceConfig: S.optional(__S(272, __c17, 0)),
          GradualRolloutConfig: S.optional(__S(241, __c15, 1)),
          Tags: S.optional(__S(48, __c3, 0)),
          Web: S.optional(__S(208, __c13, 0)),
          NetworkConfig: S.optional(__S(96, __c6, 0)),
          Backend: S.optional(__S(64, __c4, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{AppName}/environments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateEnvironmentRequest" });
    case 2:
      return S.suspend(() => S.Struct({ EnvironmentArn: S.String })).annotate({
        identifier: "CreateEnvironmentResponse",
      });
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
      return S.suspend(() => S.Struct({ Preset: S.String })).annotate({
        identifier: "PresetConfig",
      });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ PresetConfig: __S(240, __c15, 0) })]);
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.Union([/*@__PURE__*/ S.Struct({ GitSource: __S(288, __c18, 0) })]);
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          BranchMatchPatterns: __S(224, __c14, 0),
          DeploymentTriggerEvents: S.optional(__S(256, __c16, 0)),
        }),
      ).annotate({ identifier: "EnvironmentGitSourceRequest" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ RoutingMode: S.optional(S.String) })).annotate({
        identifier: "EnvironmentAliasConfig",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ Status: S.optional(S.String), CookieMaxAgeSeconds: S.optional(S.Number) }),
      ).annotate({ identifier: "SkewProtectionConfig" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          IntegrationName: S.String,
          IntegrationTypeId: S.String,
          ResourceConfiguration: S.optional(__S(340, __c21, 4)),
          Tags: S.optional(__S(48, __c3, 0)),
          EnvironmentVariables: S.optional(__S(342, __c21, 6)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/integration-configurations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateIntegrationConfigurationRequest" });
    case 1:
      return S.suspend(() => S.Struct({ IntegrationArn: S.String })).annotate({
        identifier: "CreateIntegrationConfigurationResponse",
      });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ BucketArn: S.String })).annotate({
        identifier: "S3Configuration",
      });
    case 1:
      return S.suspend(() => S.Struct({ ClusterArn: S.String, DatabaseUser: S.String })).annotate({
        identifier: "DsqlConfiguration",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({ RegionName: S.String, ModelId: S.optional(S.String) }),
      ).annotate({ identifier: "BedrockConfiguration" });
    case 3:
      return S.suspend(() => S.Struct({ ResourceArn: S.optional(S.String) })).annotate({
        identifier: "CustomConfiguration",
      });
    case 4:
      return S.Union([
        /*@__PURE__*/ S.Struct({ S3: __S(336, __c21, 0) }),
        /*@__PURE__*/ S.Struct({ Dsql: __S(337, __c21, 1) }),
        /*@__PURE__*/ S.Struct({ Bedrock: __S(338, __c21, 2) }),
        /*@__PURE__*/ S.Struct({ Custom: __S(339, __c21, 3) }),
      ]);
    case 5:
      return S.suspend(() =>
        S.Struct({
          Key: S.String,
          KeyOverride: S.optional(S.String),
          Value: S.optional(SensitiveString),
          Type: S.optional(S.String),
        }),
      ).annotate({ identifier: "IntegrationEnvironmentVariableInput" });
    case 6:
      return S.Array(__S(341, __c21, 5));
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ IntegrationArn: S.String, EnvironmentArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/integration-connections" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateIntegrationConnectionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ConnectionId: S.String, IntegrationName: S.String }),
      ).annotate({ identifier: "CreateIntegrationConnectionResponse" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NetworkConnectorName: S.String,
          SubnetIds: __S(224, __c14, 0),
          SecurityGroupIds: __S(224, __c14, 0),
          NetworkConnectorRoleArn: S.String,
          Tags: S.optional(__S(48, __c3, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-connectors" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateNetworkConnectorRequest" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Status: S.String })).annotate({
        identifier: "CreateNetworkConnectorResponse",
      });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Digest: S.String })).annotate({
        identifier: "ZipUploadRequest",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ ZipUpload: __S(400, __c25, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/source-uploads" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateSourceUploadRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          SourceUploadId: S.String,
          ZipUpload: __S(416, __c26, 0),
          UploadExpiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CreateSourceUploadResponse" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Digest: S.String,
          UploadUrl: SensitiveString,
          UrlExpiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "ZipUpload" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          AliasName: S.String.pipe(T.HttpLabel("AliasName")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/aliases/{AliasName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAliasRequest" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AppName: S.String.pipe(T.HttpLabel("AppName")) }).pipe(
          T.all(T.Http({ method: "DELETE", uri: "/apps/{AppName}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAppRequest" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AppName: S.String.pipe(T.HttpLabel("AppName")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/apps/{AppName}/backend" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteBackendFromAppRequest" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          BranchName: S.String.pipe(T.HttpLabel("BranchName")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/branches/{BranchName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteBranchRequest" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          DeploymentId: S.String.pipe(T.HttpLabel("DeploymentId")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/deployments/{DeploymentId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDeploymentRequest" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/apps/{AppName}/domains/{DomainName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDomainAssociationRequest" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ DomainStatus: S.String })).annotate({
        identifier: "DeleteDomainAssociationResponse",
      });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/apps/{AppName}/environments/{EnvironmentName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteEnvironmentRequest" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          Keys: __S(224, __c14, 0).pipe(T.HttpQuery("keys")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/environment-variables",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteEnvironmentVariablesRequest" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Provider: S.String.pipe(T.HttpQuery("provider")),
          Owner: S.String.pipe(T.HttpQuery("owner")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/git-connections/connections" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteGitConnectionRequest" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AppName: S.String.pipe(T.HttpLabel("AppName")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/apps/{AppName}/identity-provider-config" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteIdentityProviderConfigRequest" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ IntegrationName: S.String.pipe(T.HttpLabel("IntegrationName")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/integration-configurations/{IntegrationName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteIntegrationConfigurationRequest" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ConnectionId: S.String.pipe(T.HttpLabel("ConnectionId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/integration-connections/{ConnectionId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteIntegrationConnectionRequest" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ NetworkConnectorName: S.String.pipe(T.HttpLabel("NetworkConnectorName")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/network-connectors/{NetworkConnectorName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteNetworkConnectorRequest" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SourceUploadId: S.String.pipe(T.HttpLabel("SourceUploadId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/source-uploads/{SourceUploadId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteSourceUploadRequest" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/access-control",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DisableAccessControlRequest" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          Scope: S.optional(S.String),
          Rule: S.optional(__S(706, __c44, 2)),
          ClientToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/access-control",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "EnableAccessControlRequest" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Key: S.String, Operator: S.optional(S.String), Value: S.String }),
      ).annotate({ identifier: "AccessRuleCondition" });
    case 1:
      return S.Array(__S(704, __c44, 0));
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ AnyAuthenticatedUser: /*@__PURE__*/ S.Struct({}) }),
        /*@__PURE__*/ S.Struct({ UserClaims: __S(705, __c44, 1) }),
      ]);
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Status: S.String, StatusReason: S.optional(S.String) }),
      ).annotate({ identifier: "EnableAccessControlResponse" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/access-control",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAccessControlRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String,
          EnvironmentName: S.String,
          ProviderType: S.optional(S.String),
          Scope: S.optional(S.String),
          Rule: S.optional(__S(706, __c44, 2)),
          Status: S.String,
          StatusReason: S.optional(S.String),
          EnabledAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetAccessControlResponse" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          AliasName: S.String.pipe(T.HttpLabel("AliasName")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/aliases/{AliasName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAliasRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AliasName: S.String,
          AliasArn: S.String,
          Type: S.String,
          Url: S.optional(S.String),
          RoutingConfig: S.optional(__S(769, __c48, 1)),
          GradualRolloutConfig: S.optional(__S(241, __c15, 1)),
          GradualRolloutState: S.optional(__S(786, __c49, 2)),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetAliasResponse" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ DeploymentId: S.String, Weight: S.Number })).annotate({
        identifier: "RoutingConfigEntry",
      });
    case 1:
      return S.Array(__S(768, __c48, 0));
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Weight: S.Number,
          EffectiveAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "RolloutStage" });
    case 1:
      return S.Array(__S(784, __c49, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Status: S.String,
          SourceRoutingConfig: __S(769, __c48, 1),
          TargetRoutingConfig: __S(769, __c48, 1),
          Schedule: __S(785, __c49, 1),
          CurrentStageIndex: S.Number,
          StartedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          EndedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GradualRolloutState" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          BranchArn: S.String.pipe(T.HttpQuery("branchArn")),
          ApiKeyId: S.String.pipe(T.HttpLabel("ApiKeyId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/branches/api-keys/{ApiKeyId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetApiKeyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ApiKey: SensitiveString,
          ApiKeyId: S.String,
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          Status: S.String,
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "GetApiKeyResponse" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AppName: S.String.pipe(T.HttpLabel("AppName")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/apps/{AppName}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAppRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          InstallCommand: S.String,
          BuildCommand: S.String,
          RootDirectory: S.optional(S.String),
          OutputDirectory: S.String,
        }),
      ).annotate({ identifier: "AppBuildConfig" });
    case 2:
      return S.suspend(() => S.Struct({ BuildConfig: __S(817, __c51, 1) })).annotate({
        identifier: "AppWebConfig",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({
          LastUsedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          MonthlyBackendCapacityUnitHours: S.optional(S.Number),
        }),
      ).annotate({ identifier: "BackendDatabaseUsage" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          MigrationsDirectory: S.optional(S.String),
          Status: S.optional(S.String),
          DatabaseUsage: S.optional(__S(819, __c51, 3)),
        }),
      ).annotate({ identifier: "AppBackend" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          WebAclArn: S.optional(S.String),
          WafStatus: S.optional(S.String),
          StatusReason: S.optional(S.String),
          StatusReasonCode: S.optional(S.String),
        }),
      ).annotate({ identifier: "WafConfig" });
    case 6:
      return S.Array(__S(821, __c51, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String,
          AppArn: S.String,
          SourceConfig: S.optional(__S(832, __c52, 0)),
          Web: S.optional(__S(818, __c51, 2)),
          Backend: S.optional(__S(820, __c51, 4)),
          WafConfigs: S.optional(__S(822, __c51, 6)),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetAppResponse" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ GitHubSource: __S(848, __c53, 0) }),
        /*@__PURE__*/ S.Struct({ GitLabSource: __S(849, __c53, 1) }),
      ]);
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ RepositoryUrl: S.String })).annotate({
        identifier: "AppGitHubSource",
      });
    case 1:
      return S.suspend(() => S.Struct({ RepositoryUrl: S.String, Owner: S.String })).annotate({
        identifier: "AppGitLabSource",
      });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          BranchName: S.String.pipe(T.HttpLabel("BranchName")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/branches/{BranchName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBranchRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          StorageBytes: S.optional(S.Number),
          Connections: S.optional(S.Number),
          LastUsedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          SampledAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          MonthlyBackendCapacityUnitHours: S.optional(S.Number),
        }),
      ).annotate({ identifier: "BranchDatabaseUsage" });
    case 2:
      return S.suspend(() =>
        S.Struct({ Host: S.String, Port: S.Number, Username: S.String, DatabaseName: S.String }),
      ).annotate({ identifier: "BranchDatabaseConnection" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          Url: S.optional(S.String),
          Status: S.optional(S.String),
          DatabaseConfig: S.optional(__S(80, __c5, 0)),
          Auth: S.optional(S.String),
          DatabaseUsage: S.optional(__S(865, __c54, 1)),
          DatabaseConnection: S.optional(__S(866, __c54, 2)),
        }),
      ).annotate({ identifier: "BranchBackend" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String,
          EnvironmentName: S.String,
          BranchName: S.String,
          BranchArn: S.String,
          GitBranchName: S.optional(S.String),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          Backend: S.optional(__S(867, __c54, 3)),
          SourceBranch: S.optional(__S(880, __c55, 0)),
        }),
      ).annotate({ identifier: "GetBranchResponse" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          BranchName: S.String,
          BranchArn: S.String,
          RestoreToTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "RestoreSourceBranch" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          DeploymentId: S.String.pipe(T.HttpLabel("DeploymentId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/deployments/{DeploymentId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDeploymentRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Url: S.optional(S.String), PublishableKeyId: S.optional(S.String) }),
      ).annotate({ identifier: "DeploymentBranchBackend" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          BranchName: S.String,
          BranchArn: S.String,
          Backend: S.optional(__S(897, __c56, 1)),
        }),
      ).annotate({ identifier: "DeploymentBranch" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          MigrationsDirectory: S.optional(S.String),
          Auth: S.optional(S.String),
          Database: S.optional(__S(80, __c5, 0)),
        }),
      ).annotate({ identifier: "DeploymentBackend" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          Status: S.String,
          StartedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          EndedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "BuildStep" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          Status: S.String,
          StartedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          EndedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          AppliedMigrationNames: S.optional(__S(224, __c14, 0)),
          SkippedMigrationNames: S.optional(__S(224, __c14, 0)),
        }),
      ).annotate({ identifier: "MigrationStep" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          Build: S.optional(__S(900, __c56, 4)),
          Migration: S.optional(__S(901, __c56, 5)),
          Deploy: S.optional(__S(900, __c56, 4)),
        }),
      ).annotate({ identifier: "DeploymentSteps" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String,
          DeploymentId: S.String,
          DeploymentArn: S.String,
          EnvironmentName: S.String,
          SourceConfig: S.optional(__S(929, __c58, 1)),
          Description: S.optional(S.String),
          Status: S.String,
          DomainName: S.optional(S.String),
          Aliases: S.optional(__S(913, __c57, 1)),
          EnvironmentVariables: S.optional(__S(945, __c59, 1)),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          StartedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          EndedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ExpiredAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          StatusReason: S.optional(S.String),
          StatusReasonCode: S.optional(S.String),
          SessionPolicy: S.optional(S.String),
          Branch: S.optional(__S(898, __c56, 2)),
          Backend: S.optional(__S(899, __c56, 3)),
          Steps: S.optional(__S(902, __c56, 6)),
        }),
      ).annotate({ identifier: "GetDeploymentResponse" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AliasName: S.String,
          AliasArn: S.String,
          Type: S.String,
          Url: S.optional(S.String),
          RoutingConfig: S.optional(__S(769, __c48, 1)),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "AliasSummary" });
    case 1:
      return S.Array(__S(912, __c57, 0));
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          GitRef: S.String,
          RepositoryUrl: S.String,
          CommitId: S.optional(S.String),
          CommitMessage: S.optional(S.String),
          Author: S.optional(S.String),
        }),
      ).annotate({ identifier: "DeploymentGitSource" });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ GitSource: __S(928, __c58, 0) }),
        /*@__PURE__*/ S.Struct({ ManualUploadSource: __S(144, __c9, 0) }),
      ]);
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Key: S.String,
          Value: S.optional(SensitiveString),
          Type: S.String,
          Comment: S.optional(S.String),
          SourceIntegrationArn: S.optional(S.String),
          Scope: S.optional(S.String),
        }),
      ).annotate({ identifier: "EnvironmentVariableOutput" });
    case 1:
      return S.Array(__S(944, __c59, 0));
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{AppName}/domains/{DomainName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDomainAssociationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DomainAssociationArn: S.String,
          DomainName: S.String,
          AppName: S.String,
          Routing: __S(194, __c12, 2),
          DnsManagementType: S.String,
          DomainStatus: S.String,
          StatusReasonCode: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          OwnershipVerificationStatus: S.optional(S.String),
          CertificateStatus: S.optional(S.String),
          DnsRecords: __S(177, __c11, 1),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "GetDomainAssociationResponse" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          CallbackUrl: S.optional(S.String).pipe(T.HttpQuery("callbackUrl")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{AppName}/domains/{DomainName}/domain-connect" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDomainConnectUrlRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Status: S.String,
          SignedRedirectUrl: S.optional(S.String),
          ProviderId: S.optional(S.String),
          ProviderDisplayName: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetDomainConnectUrlResponse" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{AppName}/environments/{EnvironmentName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetEnvironmentRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AccessLogConfig: S.optional(__S(1012, __c63, 4)),
          EnvironmentAliasConfig: S.optional(__S(304, __c19, 0)),
          SkewProtectionConfig: S.optional(__S(305, __c19, 1)),
        }),
      ).annotate({ identifier: "EnvironmentWebConfig" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Auth: S.optional(S.String),
          Database: S.optional(__S(80, __c5, 0)),
          DatabaseLogConfig: S.optional(__S(1012, __c63, 4)),
        }),
      ).annotate({ identifier: "EnvironmentBackend" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String,
          EnvironmentName: S.String,
          EnvironmentArn: S.String,
          Type: S.String,
          EnvironmentRoleArn: S.String,
          EnvironmentRolePermissionMode: S.optional(S.String),
          SourceConfig: S.optional(__S(272, __c17, 0)),
          WafLogConfigs: S.optional(__S(1010, __c63, 2)),
          GradualRolloutConfig: S.optional(__S(241, __c15, 1)),
          Web: S.optional(__S(993, __c62, 1)),
          Backend: S.optional(__S(994, __c62, 2)),
          NetworkConfig: S.optional(__S(96, __c6, 0)),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetEnvironmentResponse" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Status: S.String,
          SamplingRate: S.optional(S.Number),
          Scope: S.optional(S.String),
          LogGroupArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "WafCloudWatchLogsDeliveryConfig" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CloudWatchLogsConfig: S.optional(__S(1008, __c63, 0)),
          S3Config: S.optional(__S(1024, __c64, 0)),
        }),
      ).annotate({ identifier: "WafLogConfig" });
    case 2:
      return S.Array(__S(1009, __c63, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Status: S.String,
          SamplingRate: S.optional(S.Number),
          LogGroupArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "CloudWatchLogsDeliveryConfig" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          CloudWatchLogsConfig: S.optional(__S(1011, __c63, 3)),
          S3Config: S.optional(__S(1025, __c64, 1)),
        }),
      ).annotate({ identifier: "AccessLogConfig" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Status: S.String,
          SamplingRate: S.optional(S.Number),
          Scope: S.optional(S.String),
          BucketArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "WafS3DeliveryConfig" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Status: S.String,
          SamplingRate: S.optional(S.Number),
          BucketArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "S3DeliveryConfig" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NetworkConnectorName: S.String.pipe(T.HttpLabel("NetworkConnectorName")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/network-connectors/{NetworkConnectorName}/environments",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetEnvironmentsForNetworkConnectorRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          EnvironmentName: S.String,
          EnvironmentArn: S.String,
          AppName: S.String,
          AppArn: S.String,
          ConnectionTypes: __S(256, __c16, 0),
        }),
      ).annotate({ identifier: "ConnectorReferenceSummary" });
    case 2:
      return S.Array(__S(1041, __c65, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ ConnectorReferences: __S(1042, __c65, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "GetEnvironmentsForNetworkConnectorResponse" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Provider: S.String.pipe(T.HttpQuery("provider")),
          Owner: S.String.pipe(T.HttpQuery("owner")),
          RepositoryName: S.optional(S.String).pipe(T.HttpQuery("repositoryName")),
          RepositoryPath: S.String.pipe(T.HttpQuery("repositoryPath")),
          FilePath: S.String.pipe(T.HttpQuery("filePath")),
          Branch: S.String.pipe(T.HttpQuery("branch")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/git-connections/file" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetFileRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ FilePath: S.String, Content: T.Blob, Sha: S.String, Size: S.Number }),
      ).annotate({ identifier: "GetFileResponse" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Provider: S.String.pipe(T.HttpQuery("provider")),
          Owner: S.String.pipe(T.HttpQuery("owner")),
          RepositoryName: S.optional(S.String).pipe(T.HttpQuery("repositoryName")),
          RepositoryPath: S.String.pipe(T.HttpQuery("repositoryPath")),
          FolderPath: S.String.pipe(T.HttpQuery("folderPath")),
          Branch: S.String.pipe(T.HttpQuery("branch")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/git-connections/folder" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetFolderRequest" });
    case 1:
      return S.suspend(() => S.Struct({ AbsolutePath: S.String, RelativePath: S.String })).annotate(
        { identifier: "FolderReference" },
      );
    case 2:
      return S.Array(__S(1073, __c67, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          FolderPath: S.String,
          SubFolders: __S(1074, __c67, 2),
          Files: __S(1074, __c67, 2),
        }),
      ).annotate({ identifier: "GetFolderResponse" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AppName: S.String.pipe(T.HttpLabel("AppName")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{AppName}/identity-provider-config" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetIdentityProviderConfigRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          IssuerUrl: S.optional(S.String),
          ClientId: S.optional(S.String),
          TokenType: S.optional(S.String),
          TokenValidations: S.optional(__S(224, __c14, 0)),
          AuthorizationEndpoint: S.optional(S.String),
          TokenEndpoint: S.optional(S.String),
          GrantType: S.optional(S.String),
          RefreshTokenStrategy: S.optional(S.String),
          AuthorizeRequestParams: S.optional(__S(48, __c3, 0)),
          TokenRequestParams: S.optional(__S(48, __c3, 0)),
        }),
      ).annotate({ identifier: "OidcConfigOutput" });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ Oidc: __S(1089, __c68, 1) }),
        /*@__PURE__*/ S.Struct({ IamIdentityCenter: __S(1104, __c69, 0) }),
      ]);
    case 3:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String,
          IdentityProviderName: S.String,
          IdentityProviderConfig: __S(1090, __c68, 2),
          Status: S.String,
          StatusReason: S.optional(S.String),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "GetIdentityProviderConfigResponse" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ InstanceArn: S.optional(S.String), GroupId: S.optional(S.String) }),
      ).annotate({ identifier: "IamIdentityCenterConfig" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ IntegrationName: S.String.pipe(T.HttpLabel("IntegrationName")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/integration-configurations/{IntegrationName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetIntegrationConfigurationRequest" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          IntegrationName: S.String,
          IntegrationArn: S.String,
          IntegrationTypeId: S.String,
          ResourceConfiguration: S.optional(__S(340, __c21, 4)),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          EnvironmentVariables: __S(342, __c21, 6),
        }),
      ).annotate({ identifier: "GetIntegrationConfigurationResponse" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ConnectionId: S.String.pipe(T.HttpLabel("ConnectionId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/integration-connections/{ConnectionId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetIntegrationConnectionRequest" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ConnectionId: S.String,
          IntegrationName: S.String,
          IntegrationArn: S.String,
          EnvironmentArn: S.String,
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetIntegrationConnectionResponse" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ NetworkConnectorName: S.String.pipe(T.HttpLabel("NetworkConnectorName")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/network-connectors/{NetworkConnectorName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetNetworkConnectorRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          NetworkConnectorName: S.String,
          NetworkConnectorArn: S.String,
          SubnetIds: __S(224, __c14, 0),
          SecurityGroupIds: __S(224, __c14, 0),
          NetworkConnectorRoleArn: S.String,
          Status: S.String,
          StatusReason: S.optional(S.String),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetNetworkConnectorResponse" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ BranchArn: S.String.pipe(T.HttpQuery("branchArn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/branches/restore-window" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRestoreWindowRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          EarliestRestorableTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LatestRestorableTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetRestoreWindowResponse" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SourceUploadId: S.String.pipe(T.HttpLabel("SourceUploadId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/source-uploads/{SourceUploadId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSourceUploadRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SourceUploadId: S.String,
          ZipUpload: __S(416, __c26, 0),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UploadExpiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          SizeInBytes: S.Number,
        }),
      ).annotate({ identifier: "GetSourceUploadResponse" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{AppName}/access-controls" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAccessControlsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          EnvironmentName: S.String,
          ProviderType: S.optional(S.String),
          Scope: S.optional(S.String),
          Rule: S.optional(__S(706, __c44, 2)),
          Status: S.String,
          EnabledAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "AccessControlSummary" });
    case 2:
      return S.Array(__S(1233, __c77, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ AccessControls: __S(1234, __c77, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAccessControlsResponse" });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/aliases",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAliasesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Aliases: __S(913, __c57, 1), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAliasesResponse" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          BranchArn: S.String.pipe(T.HttpQuery("branchArn")),
          Status: S.optional(S.String).pipe(T.HttpQuery("status")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/branches/api-keys" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListApiKeysRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ApiKeyId: S.String,
          Status: S.String,
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "ApiKeySummary" });
    case 2:
      return S.Array(__S(1265, __c79, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ ApiKeys: __S(1266, __c79, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListApiKeysResponse" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/apps" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAppsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String,
          AppArn: S.String,
          SourceConfig: S.optional(__S(832, __c52, 0)),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "AppSummary" });
    case 2:
      return S.Array(__S(1281, __c80, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Apps: __S(1282, __c80, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAppsResponse" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/branches",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListBranchesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          BranchName: S.String,
          BranchArn: S.String,
          GitBranchName: S.optional(S.String),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          SourceBranch: S.optional(__S(880, __c55, 0)),
        }),
      ).annotate({ identifier: "BranchSummary" });
    case 2:
      return S.Array(__S(1297, __c81, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Branches: __S(1298, __c81, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListBranchesResponse" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{AppName}/deployments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDeploymentsForAppRequest" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.optional(S.String),
          DeploymentId: S.String,
          DeploymentArn: S.String,
          EnvironmentName: S.String,
          Status: S.String,
          SourceConfig: S.optional(__S(929, __c58, 1)),
          Description: S.optional(S.String),
          DomainName: S.optional(S.String),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          StartedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          EndedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ExpiredAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          StatusReason: S.optional(S.String),
          StatusReasonCode: S.optional(S.String),
          BranchName: S.optional(S.String),
          BranchArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "DeploymentSummary" });
    case 1:
      return S.Array(__S(1328, __c83, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ Deployments: __S(1329, __c83, 1), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDeploymentsForAppResponse" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/deployments",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDeploymentsForEnvironmentRequest" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/domains" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListDomainAssociationsForAccountRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.String,
          AppName: S.String,
          DomainStatus: S.String,
          Routing: __S(194, __c12, 2),
        }),
      ).annotate({ identifier: "DomainAssociationAccountSummary" });
    case 2:
      return S.Array(__S(1361, __c85, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ DomainAssociations: __S(1362, __c85, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDomainAssociationsForAccountResponse" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{AppName}/domains" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDomainAssociationsForAppRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DomainAssociationArn: S.String,
          DomainName: S.String,
          DomainStatus: S.String,
          Routing: __S(194, __c12, 2),
        }),
      ).annotate({ identifier: "DomainAssociationSummary" });
    case 2:
      return S.Array(__S(1377, __c86, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ DomainAssociations: __S(1378, __c86, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDomainAssociationsForAppResponse" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/apps/{AppName}/environments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListEnvironmentsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ AccessLogConfig: S.optional(__S(1012, __c63, 4)) }),
      ).annotate({ identifier: "EnvironmentWebConfigSummary" });
    case 2:
      return S.suspend(() =>
        S.Struct({ DatabaseLogConfig: S.optional(__S(1012, __c63, 4)) }),
      ).annotate({ identifier: "EnvironmentBackendSummary" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String,
          EnvironmentName: S.String,
          EnvironmentArn: S.String,
          Type: S.String,
          SourceConfig: S.optional(__S(272, __c17, 0)),
          WafLogConfigs: S.optional(__S(1010, __c63, 2)),
          Web: S.optional(__S(1393, __c87, 1)),
          Backend: S.optional(__S(1394, __c87, 2)),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "EnvironmentSummary" });
    case 4:
      return S.Array(__S(1395, __c87, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ Environments: __S(1396, __c87, 4), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListEnvironmentsResponse" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/environment-variables",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListEnvironmentVariablesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ EnvironmentVariables: __S(945, __c59, 1), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListEnvironmentVariablesResponse" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Provider: S.String.pipe(T.HttpQuery("provider")),
          Owner: S.String.pipe(T.HttpQuery("owner")),
          RepositoryName: S.optional(S.String).pipe(T.HttpQuery("repositoryName")),
          RepositoryPath: S.String.pipe(T.HttpQuery("repositoryPath")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/git-connections/git-branches" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListGitBranchesRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Name: S.String })).annotate({
        identifier: "GitBranchSummary",
      });
    case 2:
      return S.Array(__S(1425, __c89, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Branches: __S(1426, __c89, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListGitBranchesResponse" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/git-connections/connections" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListGitConnectionsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Provider: S.String, Owner: S.String })).annotate({
        identifier: "GitConnectionSummary",
      });
    case 2:
      return S.Array(__S(1441, __c90, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ GitConnections: __S(1442, __c90, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListGitConnectionsResponse" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/integration-configurations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListIntegrationConfigurationsRequest" });
    case 1:
      return S.Array(__S(1136, __c71, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          IntegrationConfigurations: __S(1457, __c91, 1),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListIntegrationConfigurationsResponse" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          IntegrationArn: S.optional(S.String).pipe(T.HttpQuery("integrationArn")),
          EnvironmentArn: S.optional(S.String).pipe(T.HttpQuery("environmentArn")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/integration-connections" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListIntegrationConnectionsRequest" });
    case 1:
      return S.Array(__S(1168, __c73, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ IntegrationConnections: __S(1473, __c92, 1), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListIntegrationConnectionsResponse" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/integration-types" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListIntegrationTypesRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Key: S.String })).annotate({
        identifier: "IntegrationEnvironmentVariableDescriptor",
      });
    case 2:
      return S.Array(__S(1489, __c93, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Id: S.String, Name: S.String, EnvironmentVariables: __S(1490, __c93, 2) }),
      ).annotate({ identifier: "IntegrationType" });
    case 4:
      return S.Array(__S(1491, __c93, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ IntegrationTypes: __S(1492, __c93, 4), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListIntegrationTypesResponse" });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StatusFilter: S.optional(S.String).pipe(T.HttpQuery("status")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/network-connectors" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNetworkConnectorsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          NetworkConnectorName: S.String,
          NetworkConnectorArn: S.String,
          Status: S.String,
          StatusReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "NetworkConnectorSummary" });
    case 2:
      return S.Array(__S(1505, __c94, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ NetworkConnectors: __S(1506, __c94, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNetworkConnectorsResponse" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TargetPlan: S.String.pipe(T.HttpQuery("targetPlan")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/violations" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListPlanViolationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Region: S.String, Current: S.Number, TargetLimit: S.Number }),
      ).annotate({ identifier: "RegionLimit" });
    case 2:
      return S.Array(__S(1521, __c95, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Arn: S.String, Region: S.String, Current: S.Number, TargetLimit: S.Number }),
      ).annotate({ identifier: "AppLimit" });
    case 4:
      return S.Array(__S(1523, __c95, 3));
    case 5:
      return S.suspend(() => S.Struct({ Arn: S.String })).annotate({
        identifier: "ViolationResource",
      });
    case 6:
      return S.Array(__S(1525, __c95, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          Code: S.String,
          Message: S.optional(S.String),
          RegionLimits: S.optional(__S(1522, __c95, 2)),
          AppLimits: S.optional(__S(1524, __c95, 4)),
          Resources: S.optional(__S(1526, __c95, 6)),
        }),
      ).annotate({ identifier: "PlanViolation" });
    case 8:
      return S.Array(__S(1527, __c95, 7));
    case 9:
      return S.suspend(() =>
        S.Struct({ Violations: __S(1528, __c95, 8), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPlanViolationsResponse" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Provider: S.String.pipe(T.HttpQuery("provider")),
          Owner: S.String.pipe(T.HttpQuery("owner")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/git-connections/repositories" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListRepositoriesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Provider: S.String,
          Owner: S.String,
          Name: S.String,
          DefaultBranch: S.String,
          RepositoryPath: S.String,
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CloneUrl: S.optional(S.String),
        }),
      ).annotate({ identifier: "RepositorySummary" });
    case 2:
      return S.Array(__S(1537, __c96, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Repositories: __S(1538, __c96, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListRepositoriesResponse" });
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/source-uploads" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListSourceUploadsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SourceUploadId: S.String,
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          UploadExpiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          SizeInBytes: S.Number,
        }),
      ).annotate({ identifier: "SourceUploadSummary" });
    case 2:
      return S.Array(__S(1553, __c97, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ SourceUploads: __S(1554, __c97, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListSourceUploadsResponse" });
  }
}
function __c98(j: number): any {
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
      return S.suspend(() => S.Struct({ Tags: __S(48, __c3, 0) })).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Key: S.String,
          Value: SensitiveString,
          Type: S.String,
          Comment: S.optional(S.String),
          Scope: S.optional(S.String),
        }),
      ).annotate({ identifier: "EnvironmentVariableInput" });
    case 1:
      return S.Array(__S(1584, __c99, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          EnvironmentVariables: __S(1585, __c99, 1),
        }).pipe(
          T.all(
            T.Http({
              method: "PUT",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/environment-variables",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutEnvironmentVariablesRequest" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          IssuerUrl: S.String,
          ClientId: S.String,
          ClientSecret: SensitiveString,
          TokenType: S.optional(S.String),
          TokenValidations: S.optional(__S(224, __c14, 0)),
          AuthorizationEndpoint: S.optional(S.String),
          TokenEndpoint: S.optional(S.String),
          GrantType: S.optional(S.String),
          RefreshTokenStrategy: S.optional(S.String),
          AuthorizeRequestParams: S.optional(__S(48, __c3, 0)),
          TokenRequestParams: S.optional(__S(48, __c3, 0)),
        }),
      ).annotate({ identifier: "OidcConfig" });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ Oidc: __S(1600, __c100, 0) }),
        /*@__PURE__*/ S.Struct({ IamIdentityCenter: __S(1104, __c69, 0) }),
      ]);
    case 2:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          IdentityProviderName: S.String,
          IdentityProviderConfig: __S(1601, __c100, 1),
          ClientToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/apps/{AppName}/identity-provider-config" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutIdentityProviderConfigRequest" });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String,
          EnvironmentName: S.String,
          DeploymentId: S.String,
          CacheTags: __S(224, __c14, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/runtime/reset-cache" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ResetCacheInput" });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          BranchArn: S.String,
          RestoreToTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/branches/restore" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "RestoreBranchRequest" });
    case 1:
      return S.suspend(() => S.Struct({ BranchArn: S.String })).annotate({
        identifier: "RestoreBranchResponse",
      });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ AppName: S.String.pipe(T.HttpLabel("AppName")) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{AppName}/backend/resume" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ResumeBackendRequest" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ BranchArn: S.String, ApiKeyId: S.String.pipe(T.HttpLabel("ApiKeyId")) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/branches/api-keys/{ApiKeyId}/revoke" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RevokeApiKeyRequest" });
    case 1:
      return S.suspend(() => S.Struct({ ApiKeyId: S.String, Status: S.String })).annotate({
        identifier: "RevokeApiKeyResponse",
      });
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          ClientSecret: SensitiveString,
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/apps/{AppName}/identity-provider-config/secret" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RotateIdentityProviderSecretRequest" });
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Provider: S.String, RedirectUrl: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/git-connections/authorization/start" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartAuthorizationFlowRequest" });
    case 1:
      return S.suspend(() => S.Struct({ GitProviderAuthorizationUrl: S.String })).annotate({
        identifier: "StartAuthorizationFlowResponse",
      });
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String,
          EnvironmentName: S.String,
          DeploymentId: S.String,
          CacheTags: __S(224, __c14, 0),
          ExpirationPeriodSeconds: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/runtime/start-cache-revalidation" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartCacheRevalidationInput" });
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          Tags: __S(48, __c3, 0),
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
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          TagKeys: __S(224, __c14, 0).pipe(T.HttpQuery("tagKeys")),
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
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          Scope: S.optional(S.String),
          Rule: S.optional(__S(706, __c44, 2)),
          ClientToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "PATCH",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/access-control",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAccessControlRequest" });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          AliasName: S.String.pipe(T.HttpLabel("AliasName")),
          RoutingConfig: __S(769, __c48, 1),
          GradualRolloutConfig: S.optional(__S(241, __c15, 1)),
        }).pipe(
          T.all(
            T.Http({
              method: "PATCH",
              uri: "/apps/{AppName}/environments/{EnvironmentName}/aliases/{AliasName}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAliasRoutingRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ GradualRolloutState: S.optional(__S(786, __c49, 2)) }),
      ).annotate({ identifier: "UpdateAliasRoutingResponse" });
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ GitHubSource: __S(848, __c53, 0) }),
        /*@__PURE__*/ S.Struct({ GitLabSource: __S(849, __c53, 1) }),
        /*@__PURE__*/ S.Struct({ NoSource: __S(16, __c1, 0) }),
      ]);
    case 1:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          SourceConfig: S.optional(__S(1792, __c112, 0)),
          Web: S.optional(__S(113, __c7, 1)),
          Backend: S.optional(__S(114, __c7, 2)),
        }).pipe(
          T.all(T.Http({ method: "PATCH", uri: "/apps/{AppName}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateAppRequest" });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          DomainName: S.String.pipe(T.HttpLabel("DomainName")),
          Routing: S.optional(__S(194, __c12, 2)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/apps/{AppName}/domains/{DomainName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateDomainAssociationRequest" });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ GitSource: __S(288, __c18, 0) }),
        /*@__PURE__*/ S.Struct({ NoSource: __S(16, __c1, 0) }),
      ]);
    case 1:
      return S.suspend(() =>
        S.Struct({
          Status: S.String,
          SamplingRate: S.optional(S.Number),
          Scope: S.optional(S.String),
        }),
      ).annotate({ identifier: "WafCloudWatchLogsDeliveryConfigRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          CloudWatchLogsConfig: S.optional(__S(1825, __c114, 1)),
          S3Config: S.optional(__S(1024, __c64, 0)),
        }),
      ).annotate({ identifier: "WafLogConfigRequest" });
    case 3:
      return S.Array(__S(1826, __c114, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ Status: S.String, SamplingRate: S.optional(S.Number) }),
      ).annotate({ identifier: "CloudWatchLogsDeliveryConfigRequest" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          CloudWatchLogsConfig: S.optional(__S(1828, __c114, 4)),
          S3Config: S.optional(__S(1025, __c64, 1)),
        }),
      ).annotate({ identifier: "AccessLogConfigRequest" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          AccessLogConfig: S.optional(__S(1829, __c114, 5)),
          EnvironmentAliasConfig: S.optional(__S(304, __c19, 0)),
          SkewProtectionConfig: S.optional(__S(305, __c19, 1)),
        }),
      ).annotate({ identifier: "EnvironmentUpdateWebConfigRequest" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          Auth: S.optional(S.String),
          Database: S.optional(__S(80, __c5, 0)),
          DatabaseLogConfig: S.optional(__S(1829, __c114, 5)),
        }),
      ).annotate({ identifier: "EnvironmentUpdateBackendRequest" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String.pipe(T.HttpLabel("EnvironmentName")),
          EnvironmentRoleArn: S.optional(S.String),
          EnvironmentRolePermissionMode: S.optional(S.String),
          SourceConfig: S.optional(__S(1824, __c114, 0)),
          WafLogConfigs: S.optional(__S(1827, __c114, 3)),
          GradualRolloutConfig: S.optional(__S(241, __c15, 1)),
          Web: S.optional(__S(1830, __c114, 6)),
          Backend: S.optional(__S(1831, __c114, 7)),
          NetworkConfig: S.optional(__S(96, __c6, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/apps/{AppName}/environments/{EnvironmentName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateEnvironmentRequest" });
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AppName: S.String.pipe(T.HttpLabel("AppName")),
          EnvironmentName: S.String,
          CommitSha: S.String,
          PullRequestNumber: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/apps/{AppName}/fork-pr-authorizations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AcceptForkPullRequestDeploymentRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Outcome: S.String })).annotate({
        identifier: "AcceptForkPullRequestDeploymentResponse",
      });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          IntegrationName: S.String.pipe(T.HttpLabel("IntegrationName")),
          IntegrationTypeId: S.optional(S.String),
          ResourceConfiguration: S.optional(__S(340, __c21, 4)),
          EnvironmentVariables: S.optional(__S(342, __c21, 6)),
          RemoveEnvironmentVariableKeys: S.optional(__S(224, __c14, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/integration-configurations/{IntegrationName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateIntegrationConfigurationRequest" });
  }
}
function __c117(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NetworkConnectorName: S.String.pipe(T.HttpLabel("NetworkConnectorName")),
          SubnetIds: S.optional(__S(224, __c14, 0)),
          SecurityGroupIds: S.optional(__S(224, __c14, 0)),
          NetworkConnectorRoleArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/network-connectors/{NetworkConnectorName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateNetworkConnectorRequest" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
