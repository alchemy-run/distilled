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
  sdkId: "Bedrock AgentCore Control",
  serviceShapeName: "AmazonBedrockAgentCoreControl",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "bedrock-agentcore" });
const ver = /*@__PURE__*/ T.ServiceVersion("2023-06-05");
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
              `https://bedrock-agentcore-control-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(
              `https://bedrock-agentcore-control-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://bedrock-agentcore-control.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(
          `https://bedrock-agentcore-control.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
        );
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://bedrock-agentcore-control.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "BedrockAgentCoreControl",
  service: "BedrockAgentCoreControl",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class ConcurrentModificationException
  extends /*@__PURE__*/ S.TaggedError<ConcurrentModificationException>()(
    "ConcurrentModificationException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()(
    "ConflictException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class DecryptionFailure
  extends /*@__PURE__*/ S.TaggedError<DecryptionFailure>()(
    "DecryptionFailure",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class EncryptionFailure
  extends /*@__PURE__*/ S.TaggedError<EncryptionFailure>()(
    "EncryptionFailure",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ResourceLimitExceededException
  extends /*@__PURE__*/ S.TaggedError<ResourceLimitExceededException>()(
    "ResourceLimitExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
export class RetryableConflictException
  extends /*@__PURE__*/ S.TaggedError<RetryableConflictException>()(
    "RetryableConflictException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(409), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withConflictError, C.withRetryableError) {}
export class ServiceException
  extends /*@__PURE__*/ S.TaggedError<ServiceException>()(
    "ServiceException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(500), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
export class SubscriptionRequiredException
  extends /*@__PURE__*/ S.TaggedError<SubscriptionRequiredException>()(
    "SubscriptionRequiredException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      subscriptionUrl: /*@__PURE__*/ S.optional(S.String),
      productName: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class ThrottledException
  extends /*@__PURE__*/ S.TaggedError<ThrottledException>()(
    "ThrottledException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(429), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(429),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class UnauthorizedException
  extends /*@__PURE__*/ S.TaggedError<UnauthorizedException>()(
    "UnauthorizedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(401),
  ).pipe(C.withAuthError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "ValidationExceptionReason",
      }),
      fieldList: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(1985, __c62, 1)).annotate({
          identifier: "ValidationExceptionFieldList",
        }),
      ),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type DatasetId = string;
export type ClientToken = string;
export type SensitiveJson = unknown;
export type DatasetExampleList = any[];
export interface InlineExamplesSource {
  examples: any[];
}
export type S3Uri = string;
export interface S3Source {
  s3Uri: string;
}
export type DataSourceType =
  | { inlineExamples: InlineExamplesSource; s3Source?: undefined }
  | { inlineExamples?: undefined; s3Source: S3Source };
export interface AddDatasetExamplesRequest {
  datasetId: string;
  clientToken?: string | undefined;
  source: DataSourceType;
}
export type DatasetArn = string;
export type DatasetStatus =
  | "CREATING"
  | "UPDATING"
  | "DELETING"
  | "ACTIVE"
  | "CREATE_FAILED"
  | "UPDATE_FAILED"
  | "DELETE_FAILED"
  | (string & {});
export type ExampleId = string;
export type ExampleIdList = string[];
export interface AddDatasetExamplesResponse {
  datasetArn: string;
  datasetId: string;
  status: DatasetStatus;
  addedCount: number;
  updatedAt: Date;
  exampleIds: string[];
}
export type GatewayIdentifier = string;
export type GatewayRateLimitId = string;
export type GatewayRateLimitDescription = string;
export type DimensionKey = string;
export type DimensionKeys = string[];
export type DimensionValue = string;
export type Dimensions = { [key: string]: string | undefined };
export type Period = "second" | "minute" | (string & {});
export interface RateConfig {
  rate: number;
  period: Period;
}
export type RateConfigs = RateConfig[];
export interface LimitEntry {
  dimensions: { [key: string]: string | undefined };
  requests?: RateConfig[] | undefined;
  tokens?: RateConfig[] | undefined;
  connections?: RateConfig[] | undefined;
}
export type LimitEntries = LimitEntry[];
export interface BatchPutLimitEntry {
  rateLimitId?: string | undefined;
  description?: string | undefined;
  dimensionKeys: string[];
  entries: LimitEntry[];
}
export type BatchPutLimitEntries = BatchPutLimitEntry[];
export interface BatchPutGatewayRateLimitsRequest {
  gatewayIdentifier: string;
  clientToken?: string | undefined;
  rateLimits: BatchPutLimitEntry[];
}
export type GatewayRateLimitStatus =
  | "CREATING"
  | "ACTIVE"
  | "UPDATING"
  | "DELETING"
  | (string & {});
export interface GatewayRateLimitDetail {
  rateLimitId: string;
  gatewayIdentifier: string;
  description?: string | undefined;
  dimensionKeys: string[];
  entries: LimitEntry[];
  status: GatewayRateLimitStatus;
  createdAt: Date;
  updatedAt: Date;
}
export type GatewayRateLimits = GatewayRateLimitDetail[];
export interface BatchPutGatewayRateLimitsResponse {
  rateLimits: GatewayRateLimitDetail[];
}
export type AgentRuntimeName = string;
export type RuntimeContainerUri = string;
export interface ContainerConfiguration {
  containerUri: string;
}
export interface S3Location {
  bucket: string;
  prefix: string;
  versionId?: string | undefined;
}
export type Code = { s3: S3Location };
export type AgentManagedRuntimeType =
  | "PYTHON_3_10"
  | "PYTHON_3_11"
  | "PYTHON_3_12"
  | "PYTHON_3_13"
  | "PYTHON_3_14"
  | "NODE_22"
  | (string & {});
export type EntryPoint = string;
export type EntryPoints = string[];
export interface CodeConfiguration {
  code: Code;
  runtime: AgentManagedRuntimeType;
  entryPoint: string[];
}
export type AgentRuntimeArtifact =
  | { containerConfiguration: ContainerConfiguration; codeConfiguration?: undefined }
  | { containerConfiguration?: undefined; codeConfiguration: CodeConfiguration };
export type RoleArn = string;
export type NetworkMode = "PUBLIC" | "VPC" | (string & {});
export type SecurityGroupId = string;
export type SecurityGroups = string[];
export type SubnetId = string;
export type Subnets = string[];
export interface VpcConfig {
  securityGroups: string[];
  subnets: string[];
  requireServiceS3Endpoint?: boolean | undefined;
}
export interface NetworkConfiguration {
  networkMode: NetworkMode;
  networkModeConfig?: VpcConfig | undefined;
}
export type Description = redacted.Redacted<string>;
export type DiscoveryUrl = string;
export type AllowedAudience = string;
export type AllowedAudienceList = string[];
export type AllowedClient = string;
export type AllowedClientsList = string[];
export type AllowedScopeType = string;
export type AllowedScopesType = string[];
export type AdvertisedScopeMappingType = { [key: string]: string | undefined };
export type InboundTokenClaimNameType = string;
export type InboundTokenClaimValueType = "STRING" | "STRING_ARRAY" | (string & {});
export type MatchValueString = string;
export type MatchValueStringList = string[];
export type ClaimMatchValueType =
  | { matchValueString: string; matchValueStringList?: undefined }
  | { matchValueString?: undefined; matchValueStringList: string[] };
export type ClaimMatchOperatorType = "EQUALS" | "CONTAINS" | "CONTAINS_ANY" | (string & {});
export interface AuthorizingClaimMatchValueType {
  claimMatchValue: ClaimMatchValueType;
  claimMatchOperator: ClaimMatchOperatorType;
}
export interface CustomClaimValidationType {
  inboundTokenClaimName: string;
  inboundTokenClaimValueType: InboundTokenClaimValueType;
  authorizingClaimMatchValue: AuthorizingClaimMatchValueType;
}
export type CustomClaimValidationsType = CustomClaimValidationType[];
export type ResourceConfigurationIdentifier = string;
export type SelfManagedLatticeResource = { resourceConfigurationIdentifier: string };
export type VpcIdentifier = string;
export type SubnetIds = string[];
export type EndpointIpAddressType = "IPV4" | "IPV6" | (string & {});
export type SecurityGroupIdentifier = string;
export type SecurityGroupIds = string[];
export type TagKey = string;
export type TagValue = string;
export type TagsMap = { [key: string]: string | undefined };
export type RoutingDomain = string;
export interface ManagedVpcResource {
  vpcIdentifier: string;
  subnetIds: string[];
  endpointIpAddressType: EndpointIpAddressType;
  securityGroupIds?: string[] | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  routingDomain?: string | undefined;
}
export type PrivateEndpoint =
  | { selfManagedLatticeResource: SelfManagedLatticeResource; managedVpcResource?: undefined }
  | { selfManagedLatticeResource?: undefined; managedVpcResource: ManagedVpcResource };
export type PrivateEndpointOverrideDomain = string;
export interface PrivateEndpointOverride {
  domain: string;
  privateEndpoint: PrivateEndpoint;
}
export type PrivateEndpointOverrides = PrivateEndpointOverride[];
export type CertificateS3Uri = string;
export type CertificateBucketOwnerAccountId = string;
export interface S3CertificateConfiguration {
  uri: string;
  bucketOwnerAccountId?: string | undefined;
}
export type CertificateSecretArn = string;
export interface SecretsManagerCertificateConfiguration {
  secretArn: string;
}
export type CertificateConfiguration =
  | { s3: S3CertificateConfiguration; secretsManager?: undefined }
  | { s3?: undefined; secretsManager: SecretsManagerCertificateConfiguration };
export type CertificateConfigurationList = CertificateConfiguration[];
export type BedrockAgentcoreResourceArn = string;
export interface HostingEnvironment {
  arn: string;
}
export type HostingEnvironmentListType = HostingEnvironment[];
export type WorkloadIdentityNameType = string;
export type WorkloadIdentityNameListType = string[];
export interface AllowedWorkloadConfiguration {
  hostingEnvironments?: HostingEnvironment[] | undefined;
  workloadIdentities?: string[] | undefined;
}
export interface CustomJWTAuthorizerConfiguration {
  discoveryUrl: string;
  allowedAudience?: string[] | undefined;
  allowedClients?: string[] | undefined;
  allowedScopes?: string[] | undefined;
  advertisedScopeMapping?: { [key: string]: string | undefined } | undefined;
  customClaims?: CustomClaimValidationType[] | undefined;
  privateEndpoint?: PrivateEndpoint | undefined;
  privateEndpointOverrides?: PrivateEndpointOverride[] | undefined;
  certificateConfigurations?: CertificateConfiguration[] | undefined;
  allowedWorkloadConfiguration?: AllowedWorkloadConfiguration | undefined;
}
export type AuthorizerConfiguration = { customJWTAuthorizer: CustomJWTAuthorizerConfiguration };
export type HeaderName = string;
export type RequestHeaderAllowlist = string[];
export type RequestHeaderConfiguration = { requestHeaderAllowlist: string[] };
export type ServerProtocol = "MCP" | "HTTP" | "A2A" | "AGUI" | (string & {});
export type ServerPort = number;
export type ServerPath = string;
export interface ProtocolConfiguration {
  serverProtocol: ServerProtocol;
  port?: number | undefined;
  path?: string | undefined;
}
export interface LifecycleConfiguration {
  idleRuntimeSessionTimeout?: number | undefined;
  maxLifetime?: number | undefined;
}
export type LifecycleHookPath = string;
export interface HttpPostLifecycleHookAction {
  path: string;
  port?: number | undefined;
}
export type LifecycleHookAction = { httpPost: HttpPostLifecycleHookAction };
export interface LifecycleHook {
  action: LifecycleHookAction;
}
export interface BuildLifecycleHooks {
  warmup?: LifecycleHook | undefined;
}
export interface RuntimeHooksConfiguration {
  build?: BuildLifecycleHooks | undefined;
}
export type EnvironmentVariableKey = string;
export type EnvironmentVariableValue = string;
export type EnvironmentVariablesMap = { [key: string]: redacted.Redacted<string> | undefined };
export type MountPath = string;
export interface SessionStorageConfiguration {
  mountPath: string;
}
export type S3FilesAccessPointArn = string;
export interface S3FilesAccessPointConfiguration {
  accessPointArn: string;
  mountPath: string;
}
export type EfsAccessPointArn = string;
export interface EfsAccessPointConfiguration {
  accessPointArn: string;
  mountPath: string;
}
export type CapacityProviderVolumeName = string;
export interface CapacityProviderVolumeConfiguration {
  volumeName: string;
  mountPath: string;
}
export interface S3BucketMountConfiguration {
  bucket: string;
  mountPath: string;
  prefix?: string | undefined;
  s3BucketOwner?: string | undefined;
  s3BucketRegion?: string | undefined;
}
export type FilesystemConfiguration =
  | {
      sessionStorage: SessionStorageConfiguration;
      s3FilesAccessPoint?: undefined;
      efsAccessPoint?: undefined;
      capacityProviderVolume?: undefined;
      s3BucketMount?: undefined;
    }
  | {
      sessionStorage?: undefined;
      s3FilesAccessPoint: S3FilesAccessPointConfiguration;
      efsAccessPoint?: undefined;
      capacityProviderVolume?: undefined;
      s3BucketMount?: undefined;
    }
  | {
      sessionStorage?: undefined;
      s3FilesAccessPoint?: undefined;
      efsAccessPoint: EfsAccessPointConfiguration;
      capacityProviderVolume?: undefined;
      s3BucketMount?: undefined;
    }
  | {
      sessionStorage?: undefined;
      s3FilesAccessPoint?: undefined;
      efsAccessPoint?: undefined;
      capacityProviderVolume: CapacityProviderVolumeConfiguration;
      s3BucketMount?: undefined;
    }
  | {
      sessionStorage?: undefined;
      s3FilesAccessPoint?: undefined;
      efsAccessPoint?: undefined;
      capacityProviderVolume?: undefined;
      s3BucketMount: S3BucketMountConfiguration;
    };
export type FilesystemConfigurations = FilesystemConfiguration[];
export type CapacityProviderArn = string;
export type PrivilegeMode = "STANDARD" | "PRIVILEGED" | (string & {});
export interface LinuxOperatingSystemConfiguration {
  privilegeMode?: PrivilegeMode | undefined;
}
export type OperatingSystemConfiguration = { linux: LinuxOperatingSystemConfiguration };
export interface CapacityProviderConfiguration {
  capacityProviderArn?: string | undefined;
  operatingSystemConfiguration?: OperatingSystemConfiguration | undefined;
}
export type AgentRuntimeArchitecture = "ARM64" | "X86_64" | (string & {});
export interface CpuConfiguration {
  architecture: AgentRuntimeArchitecture;
}
export type CpuConfigurations = CpuConfiguration[];
export type PlatformVersion = string;
export type Port = number;
export interface PortRange {
  from: number;
  to: number;
}
export type AllowedPort =
  | { port: number; portRange?: undefined }
  | { port?: undefined; portRange: PortRange };
export type AllowedPorts = AllowedPort[];
export interface ResourceConfiguration {
  minimumMemoryInMiB: number;
}
export type ResourceConfigurations = ResourceConfiguration[];
export type WorkloadIdentityTemplateArn = string;
export interface CreateAgentRuntimeRequest {
  agentRuntimeName: string;
  agentRuntimeArtifact: AgentRuntimeArtifact;
  roleArn: string;
  networkConfiguration?: NetworkConfiguration | undefined;
  clientToken?: string | undefined;
  description?: redacted.Redacted<string> | undefined;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  requestHeaderConfiguration?: RequestHeaderConfiguration | undefined;
  protocolConfiguration?: ProtocolConfiguration | undefined;
  lifecycleConfiguration?: LifecycleConfiguration | undefined;
  hooksConfiguration?: RuntimeHooksConfiguration | undefined;
  environmentVariables?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  filesystemConfigurations?: FilesystemConfiguration[] | undefined;
  capacityProviderConfiguration?: CapacityProviderConfiguration | undefined;
  cpuConfigurations?: CpuConfiguration[] | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  platformVersion?: string | undefined;
  allowedPorts?: AllowedPort[] | undefined;
  resourceConfigurations?: ResourceConfiguration[] | undefined;
  workloadIdentityTemplateArn?: string | undefined;
}
export type AgentRuntimeArn = string;
export type WorkloadIdentityArn = string;
export interface WorkloadIdentityDetails {
  workloadIdentityArn?: string | undefined;
}
export type AgentRuntimeId = string;
export type AgentRuntimeVersion = string;
export type AgentRuntimeStatus =
  | "CREATING"
  | "CREATE_FAILED"
  | "UPDATING"
  | "UPDATE_FAILED"
  | "READY"
  | "DELETING"
  | "DELETE_FAILED"
  | (string & {});
export interface CreateAgentRuntimeResponse {
  agentRuntimeArn: string;
  workloadIdentityDetails?: WorkloadIdentityDetails | undefined;
  workloadIdentityTemplateArn?: string | undefined;
  agentRuntimeId: string;
  agentRuntimeVersion: string;
  createdAt: Date;
  status: AgentRuntimeStatus;
}
export type EndpointName = redacted.Redacted<string>;
export type AgentEndpointDescription = string;
export interface CreateAgentRuntimeEndpointRequest {
  agentRuntimeId: string;
  name: redacted.Redacted<string>;
  agentRuntimeVersion?: string | undefined;
  description?: string | undefined;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type AgentRuntimeEndpointArn = string;
export type AgentRuntimeEndpointStatus =
  | "CREATING"
  | "CREATE_FAILED"
  | "UPDATING"
  | "UPDATE_FAILED"
  | "READY"
  | "DELETING"
  | "DELETE_FAILED"
  | (string & {});
export interface CreateAgentRuntimeEndpointResponse {
  targetVersion: string;
  agentRuntimeEndpointArn: string;
  agentRuntimeArn: string;
  agentRuntimeId?: string | undefined;
  endpointName?: redacted.Redacted<string> | undefined;
  status: AgentRuntimeEndpointStatus;
  createdAt: Date;
}
export type CredentialProviderName = string;
export type DefaultApiKeyType = redacted.Redacted<string>;
export type SecretIdType = string;
export type SecretJsonKeyType = string;
export interface SecretReference {
  secretId: string;
  jsonKey: string;
}
export type SecretSourceType = "MANAGED" | "EXTERNAL" | (string & {});
export interface CreateApiKeyCredentialProviderRequest {
  name: string;
  apiKey?: redacted.Redacted<string> | undefined;
  apiKeySecretConfig?: SecretReference | undefined;
  apiKeySecretSource?: SecretSourceType | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type SecretArn = string;
export interface Secret {
  secretArn: string;
}
export type ApiKeyCredentialProviderArnType = string;
export interface CreateApiKeyCredentialProviderResponse {
  apiKeySecretArn: Secret;
  apiKeySecretJsonKey?: string | undefined;
  apiKeySecretSource?: SecretSourceType | undefined;
  name: string;
  credentialProviderArn: string;
}
export type SandboxName = string;
export type BrowserNetworkMode = "PUBLIC" | "VPC" | (string & {});
export interface BrowserNetworkConfiguration {
  networkMode: BrowserNetworkMode;
  vpcConfig?: VpcConfig | undefined;
}
export interface RecordingConfig {
  enabled?: boolean | undefined;
  s3Location?: S3Location | undefined;
}
export interface BrowserSigningConfigInput {
  enabled: boolean;
}
export type ResourceLocation = { s3: S3Location };
export type BrowserEnterprisePolicyType = "MANAGED" | "RECOMMENDED" | (string & {});
export interface BrowserEnterprisePolicy {
  location: ResourceLocation;
  type?: BrowserEnterprisePolicyType | undefined;
}
export type BrowserEnterprisePolicies = BrowserEnterprisePolicy[];
export type ToolSecretArn = string;
export interface SecretsManagerLocation {
  secretArn: string;
}
export type CertificateLocation = { secretsManager: SecretsManagerLocation };
export interface Certificate {
  location: CertificateLocation;
}
export type Certificates = Certificate[];
export type S3FilesFileSystemArn = string;
export interface S3FilesConfiguration {
  accessPointArn: string;
  mountPath: string;
  fileSystemArn: string;
}
export type EfsFileSystemArn = string;
export interface EfsConfiguration {
  accessPointArn: string;
  mountPath: string;
  fileSystemArn: string;
}
export type ToolsFileSystemConfiguration =
  | { s3FilesConfiguration: S3FilesConfiguration; efsConfiguration?: undefined }
  | { s3FilesConfiguration?: undefined; efsConfiguration: EfsConfiguration };
export type ToolsFileSystemConfigurations = ToolsFileSystemConfiguration[];
export interface CreateBrowserRequest {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  executionRoleArn?: string | undefined;
  networkConfiguration: BrowserNetworkConfiguration;
  recording?: RecordingConfig | undefined;
  browserSigning?: BrowserSigningConfigInput | undefined;
  enterprisePolicies?: BrowserEnterprisePolicy[] | undefined;
  certificates?: Certificate[] | undefined;
  filesystemConfigurations?: ToolsFileSystemConfiguration[] | undefined;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type BrowserId = string;
export type BrowserArn = string;
export type BrowserStatus =
  | "CREATING"
  | "CREATE_FAILED"
  | "READY"
  | "DELETING"
  | "DELETE_FAILED"
  | "DELETED"
  | (string & {});
export interface CreateBrowserResponse {
  browserId: string;
  browserArn: string;
  createdAt: Date;
  status: BrowserStatus;
}
export type BrowserProfileName = string;
export interface CreateBrowserProfileRequest {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type BrowserProfileId = string;
export type BrowserProfileArn = string;
export type BrowserProfileStatus = "READY" | "DELETING" | "DELETED" | "SAVING" | (string & {});
export interface CreateBrowserProfileResponse {
  profileId: string;
  profileArn: string;
  createdAt: Date;
  status: BrowserProfileStatus;
}
export type CapacityProviderName = string;
export interface PermissionsConfiguration {
  capacityProviderOperatorRoleArn: string;
}
export type OperatingSystem = "LINUX_X86_64" | "LINUX_ARM64" | (string & {});
export type EC2InstanceType = string;
export type InstanceTypeList = string[];
export interface InstanceRequirements {
  allowedInstanceTypes: string[];
}
export type DeviceName = string;
export type VirtualDeviceName = string;
export type EbsVolumeType =
  | "standard"
  | "io1"
  | "io2"
  | "gp2"
  | "sc1"
  | "st1"
  | "gp3"
  | (string & {});
export type VolumeIops = number;
export type VolumeThroughput = number;
export type KmsKeyId = string;
export type EbsSnapshotId = string;
export type VolumeSizeGiB = number;
export type EbsVolumeInitializationRate = number;
export type EbsCardIndex = number;
export interface EphemeralEBSVolumeConfiguration {
  volumeType?: EbsVolumeType | undefined;
  iops?: number | undefined;
  throughput?: number | undefined;
  encrypted?: boolean | undefined;
  kmsKeyId?: string | undefined;
  snapshotId?: string | undefined;
  volumeSize?: number | undefined;
  volumeInitializationRate?: number | undefined;
  ebsCardIndex?: number | undefined;
}
export interface EphemeralBlockDeviceMapping {
  deviceName?: string | undefined;
  virtualName?: string | undefined;
  ebs?: EphemeralEBSVolumeConfiguration | undefined;
}
export type EphemeralBlockDeviceMappingList = EphemeralBlockDeviceMapping[];
export type Monitoring = "BASIC" | "DETAILED" | (string & {});
export type LicenseConfigurationArn = string;
export interface LicenseSpecification {
  licenseConfigurationArn: string;
}
export type LicenseSpecificationList = LicenseSpecification[];
export type CapacityReservationPreference =
  | "capacity-reservations-only"
  | "open"
  | "none"
  | (string & {});
export type CapacityReservationId = string;
export type CapacityReservationResourceGroupArn = string;
export interface CapacityReservationTarget {
  capacityReservationId?: string | undefined;
  capacityReservationResourceGroupArn?: string | undefined;
}
export interface CapacityReservationSpecification {
  capacityReservationPreference?: CapacityReservationPreference | undefined;
  capacityReservationTarget?: CapacityReservationTarget | undefined;
}
export type SSHKeyName = string;
export type InstanceProfileArn = string;
export type NestedVirtualization = "ENABLED" | "DISABLED" | (string & {});
export interface CpuOptions {
  nestedVirtualization?: NestedVirtualization | undefined;
}
export interface LaunchParameters {
  operatingSystem: OperatingSystem;
  instanceRequirements: InstanceRequirements;
  ephemeralVolumes?: EphemeralBlockDeviceMapping[] | undefined;
  monitoring?: Monitoring | undefined;
  licenseSpecifications?: LicenseSpecification[] | undefined;
  capacityReservationSpecification?: CapacityReservationSpecification | undefined;
  sshKeyName?: string | undefined;
  instanceProfileArn?: string | undefined;
  propagatedTags?: { [key: string]: string | undefined } | undefined;
  cpuOptions?: CpuOptions | undefined;
}
export type LaunchTemplateSource = { launchParameters: LaunchParameters };
export type SubnetIdList = string[];
export type SecurityGroupIdList = string[];
export interface VpcConfiguration {
  subnets: string[];
  securityGroups: string[];
}
export type VolumeName = string;
export interface EbsVolumeConfiguration {
  name: string;
  sizeGiB: number;
  volumeType?: EbsVolumeType | undefined;
  iops?: number | undefined;
  throughput?: number | undefined;
  encrypted?: boolean | undefined;
  kmsKeyId?: string | undefined;
  snapshotId?: string | undefined;
}
export type VolumeConfiguration = { ebsConfiguration: EbsVolumeConfiguration };
export type VolumeConfigurationList = VolumeConfiguration[];
export interface InstanceLifecycleConfiguration {
  idleInstanceTimeout?: number | undefined;
  maxLifetime?: number | undefined;
}
export interface RootVolumeConfiguration {
  volumeType?: EbsVolumeType | undefined;
  iops?: number | undefined;
  throughput?: number | undefined;
  encrypted?: boolean | undefined;
  kmsKeyId?: string | undefined;
  freeSpaceGiB?: number | undefined;
}
export interface Ec2Configuration {
  launchTemplateSource: LaunchTemplateSource;
  vpcConfiguration: VpcConfiguration;
  volumes?: VolumeConfiguration[] | undefined;
  lifecycleConfiguration?: InstanceLifecycleConfiguration | undefined;
  rootVolume?: RootVolumeConfiguration | undefined;
}
export type ComputeConfiguration = { ec2Configuration: Ec2Configuration };
export interface CreateCapacityProviderInput {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  permissionsConfiguration: PermissionsConfiguration;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  computeConfiguration: ComputeConfiguration;
}
export type CapacityProviderId = string;
export type CapacityProviderStatus =
  | "CREATING"
  | "CREATE_FAILED"
  | "UPDATING"
  | "UPDATE_FAILED"
  | "READY"
  | "DELETING"
  | "DELETE_FAILED"
  | (string & {});
export interface CreateCapacityProviderOutput {
  capacityProviderId: string;
  capacityProviderArn: string;
  name: string;
  status: CapacityProviderStatus;
}
export type CodeInterpreterNetworkMode = "PUBLIC" | "SANDBOX" | "VPC" | (string & {});
export interface CodeInterpreterNetworkConfiguration {
  networkMode: CodeInterpreterNetworkMode;
  vpcConfig?: VpcConfig | undefined;
}
export interface CreateCodeInterpreterRequest {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  executionRoleArn?: string | undefined;
  networkConfiguration: CodeInterpreterNetworkConfiguration;
  certificates?: Certificate[] | undefined;
  filesystemConfigurations?: ToolsFileSystemConfiguration[] | undefined;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type CodeInterpreterId = string;
export type CodeInterpreterArn = string;
export type CodeInterpreterStatus =
  | "CREATING"
  | "CREATE_FAILED"
  | "READY"
  | "DELETING"
  | "DELETE_FAILED"
  | "DELETED"
  | (string & {});
export interface CreateCodeInterpreterResponse {
  codeInterpreterId: string;
  codeInterpreterArn: string;
  createdAt: Date;
  status: CodeInterpreterStatus;
}
export type ConfigurationBundleName = string;
export type ConfigurationBundleDescription = redacted.Redacted<string>;
export type ComponentIdentifier = string;
export interface ComponentConfiguration {
  configuration: any;
}
export type ComponentConfigurationMap = { [key: string]: ComponentConfiguration | undefined };
export type BranchName = string;
export interface VersionCreatedBySource {
  name: string;
  arn?: string | undefined;
}
export type KmsKeyArn = string;
export interface CreateConfigurationBundleRequest {
  clientToken?: string | undefined;
  bundleName: string;
  description?: redacted.Redacted<string> | undefined;
  components: { [key: string]: ComponentConfiguration | undefined };
  branchName?: string | undefined;
  commitMessage?: string | undefined;
  createdBy?: VersionCreatedBySource | undefined;
  kmsKeyArn?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type ConfigurationBundleArn = string;
export type ConfigurationBundleId = string;
export type ConfigurationBundleVersion = string;
export interface CreateConfigurationBundleResponse {
  bundleArn: string;
  bundleId: string;
  versionId: string;
  createdAt: Date;
}
export type ExecutionRoleArnType = string;
export type OAuth2CredentialProviderArn = string;
export type AllowedAudienceType = string;
export interface ConsentPortalIdpConfig {
  credentialProviderArn: string;
  scopes: string[];
  audience?: string | undefined;
}
export type ConsentPortalNameType = string;
export type ConsentPortalSourceIdentifierType = string;
export type ConsentPortalSourceType = "agentcore-gateway" | (string & {});
export interface ConsentPortalSource {
  identifier: string;
  type: ConsentPortalSourceType;
}
export type ConsentPortalSources = ConsentPortalSource[];
export type ConsentPortalDescriptionType = string;
export interface CreateConsentPortalRequest {
  executionRoleArn: string;
  idpConfig: ConsentPortalIdpConfig;
  name: string;
  sources: ConsentPortalSource[];
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type ConsentPortalArnType = string;
export type ConsentPortalIdType = string;
export type PortalUrlType = string;
export type ConsentPortalStatus =
  | "CREATING"
  | "ACTIVE"
  | "UPDATING"
  | "UPDATE_FAILED"
  | "DELETING"
  | "FAILED"
  | (string & {});
export type StatusReasonType = string;
export interface CreateConsentPortalResponse {
  sources: ConsentPortalSource[];
  consentPortalArn: string;
  consentPortalId: string;
  createdAt: Date;
  description?: string | undefined;
  executionRoleArn: string;
  idpConfig: ConsentPortalIdpConfig;
  name: string;
  portalUrl?: string | undefined;
  status: ConsentPortalStatus;
  statusReason?: string | undefined;
  updatedAt: Date;
}
export type DatasetName = string;
export type DatasetSchemaType =
  | "AGENTCORE_EVALUATION_PREDEFINED_V1"
  | "AGENTCORE_EVALUATION_SIMULATED_V1"
  | "THIRD_PARTY_EVALUATION_V1"
  | (string & {});
export interface CreateDatasetRequest {
  clientToken?: string | undefined;
  datasetName: string;
  description?: string | undefined;
  source?: DataSourceType | undefined;
  schemaType?: DatasetSchemaType | undefined;
  kmsKeyArn?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface CreateDatasetResponse {
  datasetArn: string;
  datasetId: string;
  status: DatasetStatus;
  createdAt: Date;
}
export interface CreateDatasetVersionRequest {
  datasetId: string;
  clientToken?: string | undefined;
}
export type DatasetVersion = string;
export interface CreateDatasetVersionResponse {
  datasetArn: string;
  datasetId: string;
  status: DatasetStatus;
  datasetVersion: string;
  createdAt: Date;
}
export type CustomEvaluatorName = string;
export type EvaluatorDescription = redacted.Redacted<string>;
export type EvaluatorInstructions = redacted.Redacted<string>;
export interface NumericalScaleDefinition {
  definition: string;
  value: number;
  label: string;
}
export type NumericalScaleDefinitions = NumericalScaleDefinition[];
export interface CategoricalScaleDefinition {
  definition: string;
  label: string;
}
export type CategoricalScaleDefinitions = CategoricalScaleDefinition[];
export type EvaluationDimensionName = string;
export type EvaluationDimensionInstruction = redacted.Redacted<string>;
export type DimensionRatingScale =
  | { numerical: NumericalScaleDefinition[]; categorical?: undefined }
  | { numerical?: undefined; categorical: CategoricalScaleDefinition[] };
export interface EvaluationDimension {
  dimensionName: string;
  dimensionInstruction: redacted.Redacted<string>;
  dimensionRatingScale: DimensionRatingScale;
}
export type EvaluationDimensions = EvaluationDimension[];
export type RatingScale =
  | { numerical: NumericalScaleDefinition[]; categorical?: undefined; multiDimensional?: undefined }
  | {
      numerical?: undefined;
      categorical: CategoricalScaleDefinition[];
      multiDimensional?: undefined;
    }
  | { numerical?: undefined; categorical?: undefined; multiDimensional: EvaluationDimension[] };
export type ModelId = string;
export type NonEmptyString = string;
export type NonEmptyStringList = string[];
export interface InferenceConfiguration {
  maxTokens?: number | undefined;
  temperature?: number | undefined;
  topP?: number | undefined;
  stopSequences?: string[] | undefined;
}
export type AdditionalModelRequestFields = unknown;
export type PromptCachingMode = "MODEL_DEFAULT" | "SERVICE_MANAGED" | "DISABLED" | (string & {});
export interface PromptCachingConfiguration {
  mode: PromptCachingMode;
}
export interface BedrockEvaluatorModelConfig {
  modelId: string;
  inferenceConfig?: InferenceConfiguration | undefined;
  additionalModelRequestFields?: any | undefined;
  promptCachingConfig?: PromptCachingConfiguration | undefined;
}
export interface ReasoningConfiguration {
  effort?: string | undefined;
}
export interface OpenResponsesEvaluatorModelConfig {
  modelId: string;
  maxOutputTokens?: number | undefined;
  temperature?: number | undefined;
  topP?: number | undefined;
  reasoning?: ReasoningConfiguration | undefined;
  promptCachingConfig?: PromptCachingConfiguration | undefined;
}
export type EvaluatorModelConfig =
  | {
      bedrockEvaluatorModelConfig: BedrockEvaluatorModelConfig;
      responsesEvaluatorModelConfig?: undefined;
    }
  | {
      bedrockEvaluatorModelConfig?: undefined;
      responsesEvaluatorModelConfig: OpenResponsesEvaluatorModelConfig;
    };
export interface LlmAsAJudgeEvaluatorConfig {
  instructions: redacted.Redacted<string>;
  ratingScale: RatingScale;
  modelConfig: EvaluatorModelConfig;
}
export type LambdaArn = string;
export interface LambdaEvaluatorConfig {
  lambdaArn: string;
  lambdaTimeoutInSeconds?: number | undefined;
}
export type CodeBasedEvaluatorConfig = { lambdaConfig: LambdaEvaluatorConfig };
export type EvaluatorId = string;
export interface DerivedEvaluatorConfig {
  baseEvaluatorId: string;
  modelConfig: EvaluatorModelConfig;
}
export type EvaluatorConfig =
  | { llmAsAJudge: LlmAsAJudgeEvaluatorConfig; codeBased?: undefined; derived?: undefined }
  | { llmAsAJudge?: undefined; codeBased: CodeBasedEvaluatorConfig; derived?: undefined }
  | { llmAsAJudge?: undefined; codeBased?: undefined; derived: DerivedEvaluatorConfig };
export type EvaluatorLevel = "TOOL_CALL" | "TRACE" | "SESSION" | (string & {});
export interface CreateEvaluatorRequest {
  clientToken?: string | undefined;
  evaluatorName: string;
  description?: redacted.Redacted<string> | undefined;
  evaluatorConfig: EvaluatorConfig;
  level: EvaluatorLevel;
  kmsKeyArn?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type CustomEvaluatorArn = string;
export type EvaluatorStatus =
  | "ACTIVE"
  | "CREATING"
  | "CREATE_FAILED"
  | "UPDATING"
  | "UPDATE_FAILED"
  | "DELETING"
  | (string & {});
export interface CreateEvaluatorResponse {
  evaluatorArn: string;
  evaluatorId: string;
  createdAt: Date;
  status: EvaluatorStatus;
}
export type GatewayName = string;
export type GatewayDescription = redacted.Redacted<string>;
export type GatewayProtocolType = "MCP" | (string & {});
export type McpVersion = string;
export type McpSupportedVersions = string[];
export type McpInstructions = redacted.Redacted<string>;
export type SearchType = "SEMANTIC" | (string & {});
export interface SessionConfiguration {
  sessionTimeoutInSeconds?: number | undefined;
}
export interface StreamingConfiguration {
  enableResponseStreaming?: boolean | undefined;
}
export type ListingFailureMode = "FAIL_FAST" | "SKIP_FAILED" | (string & {});
export interface MCPGatewayConfiguration {
  supportedVersions?: string[] | undefined;
  instructions?: redacted.Redacted<string> | undefined;
  searchType?: SearchType | undefined;
  sessionConfiguration?: SessionConfiguration | undefined;
  streamingConfiguration?: StreamingConfiguration | undefined;
  disableMcpListToolsPagination?: boolean | undefined;
  listingFailureMode?: ListingFailureMode | undefined;
}
export type GatewayProtocolConfiguration = { mcp: MCPGatewayConfiguration };
export type AuthorizerType =
  | "CUSTOM_JWT"
  | "AWS_IAM"
  | "NONE"
  | "AUTHENTICATE_ONLY"
  | (string & {});
export type LambdaFunctionArn = string;
export interface LambdaInterceptorConfiguration {
  arn: string;
}
export type InterceptorConfiguration = { lambda: LambdaInterceptorConfiguration };
export type GatewayInterceptionPoint = "REQUEST" | "RESPONSE" | (string & {});
export type GatewayInterceptionPoints = GatewayInterceptionPoint[];
export type InterceptorPayloadExclusion = "RESPONSE_BODY" | (string & {});
export type InterceptorPayloadExclusionSelector = { field: InterceptorPayloadExclusion };
export type InterceptorPayloadExclusionSelectorList = InterceptorPayloadExclusionSelector[];
export interface InterceptorPayloadFilter {
  exclude: InterceptorPayloadExclusionSelector[];
}
export interface InterceptorInputConfiguration {
  passRequestHeaders: boolean;
  payloadFilter?: InterceptorPayloadFilter | undefined;
}
export type ResponseInterceptionMode = "BUFFERED" | "STREAM" | (string & {});
export type MaxEventsPerInvocation = number;
export interface ResponseStreamingConfiguration {
  maxEventsPerInvocation?: number | undefined;
}
export interface GatewayInterceptorConfiguration {
  interceptor: InterceptorConfiguration;
  interceptionPoints: GatewayInterceptionPoint[];
  inputConfiguration?: InterceptorInputConfiguration | undefined;
  responseInterceptionMode?: ResponseInterceptionMode | undefined;
  responseStreamingConfiguration?: ResponseStreamingConfiguration | undefined;
}
export type GatewayInterceptorConfigurations = GatewayInterceptorConfiguration[];
export type GatewayPolicyEngineArn = string;
export type GatewayPolicyEngineMode = "LOG_ONLY" | "ENFORCE" | (string & {});
export interface GatewayPolicyEngineConfiguration {
  arn: string;
  mode: GatewayPolicyEngineMode;
}
export type ExceptionLevel = "DEBUG" | (string & {});
export type PublicDomainName = string;
export type PublicDomainNameList = string[];
export interface DomainOverride {
  defaultDomain: string;
  alternateDomains?: string[] | undefined;
}
export interface CreateGatewayRequest {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  clientToken?: string | undefined;
  roleArn: string;
  protocolType?: GatewayProtocolType | undefined;
  protocolConfiguration?: GatewayProtocolConfiguration | undefined;
  authorizerType: AuthorizerType;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  kmsKeyArn?: string | undefined;
  interceptorConfigurations?: GatewayInterceptorConfiguration[] | undefined;
  policyEngineConfiguration?: GatewayPolicyEngineConfiguration | undefined;
  exceptionLevel?: ExceptionLevel | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  domainOverride?: DomainOverride | undefined;
  workloadIdentityTemplateArn?: string | undefined;
}
export type GatewayArn = string;
export type GatewayId = string;
export type GatewayUrl = string;
export type GatewayStatus =
  | "CREATING"
  | "UPDATING"
  | "UPDATE_UNSUCCESSFUL"
  | "DELETING"
  | "READY"
  | "FAILED"
  | (string & {});
export type StatusReason = string;
export type StatusReasons = string[];
export interface LambdaTransformConfiguration {
  arn?: string | undefined;
}
export interface CustomTransformConfiguration {
  lambda?: LambdaTransformConfiguration | undefined;
}
export type WebAclArn = string;
export type WafFailureMode = "FAIL_CLOSE" | "FAIL_OPEN" | (string & {});
export interface WafConfiguration {
  failureMode?: WafFailureMode | undefined;
}
export interface CreateGatewayResponse {
  gatewayArn: string;
  gatewayId: string;
  gatewayUrl?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
  status: GatewayStatus;
  statusReasons?: string[] | undefined;
  name: string;
  description?: redacted.Redacted<string> | undefined;
  roleArn?: string | undefined;
  protocolType?: GatewayProtocolType | undefined;
  protocolConfiguration?: GatewayProtocolConfiguration | undefined;
  authorizerType: AuthorizerType;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  kmsKeyArn?: string | undefined;
  customTransformConfiguration?: CustomTransformConfiguration | undefined;
  interceptorConfigurations?: GatewayInterceptorConfiguration[] | undefined;
  policyEngineConfiguration?: GatewayPolicyEngineConfiguration | undefined;
  workloadIdentityDetails?: WorkloadIdentityDetails | undefined;
  exceptionLevel?: ExceptionLevel | undefined;
  webAclArn?: string | undefined;
  wafConfiguration?: WafConfiguration | undefined;
  domainOverride?: DomainOverride | undefined;
  workloadIdentityTemplateArn?: string | undefined;
}
export interface CreateGatewayRateLimitRequest {
  gatewayIdentifier: string;
  clientToken?: string | undefined;
  rateLimitId?: string | undefined;
  description?: string | undefined;
  dimensionKeys: string[];
  entries: LimitEntry[];
}
export interface CreateGatewayRateLimitResponse {
  rateLimitId: string;
  gatewayIdentifier: string;
  description?: string | undefined;
  dimensionKeys: string[];
  entries: LimitEntry[];
  status: GatewayRateLimitStatus;
  createdAt: Date;
  updatedAt: Date;
}
export type GatewayRulePriority = number;
export type IamPrincipalArn = string;
export type PrincipalMatchOperator = "StringEquals" | "StringLike" | (string & {});
export interface IamPrincipal {
  arn: string;
  operator?: PrincipalMatchOperator | undefined;
}
export type MatchPrincipalEntry = { iamPrincipal: IamPrincipal };
export type MatchPrincipalEntries = MatchPrincipalEntry[];
export interface MatchPrincipals {
  anyOf: MatchPrincipalEntry[];
}
export type MatchPathPattern = string;
export type MatchPathPatterns = string[];
export interface MatchPaths {
  anyOf: string[];
}
export type ModelPattern = string;
export type MatchOperator = "StringEquals" | "StringLike" | (string & {});
export interface MatchModelEntry {
  value: string;
  operator?: MatchOperator | undefined;
}
export type MatchModelEntries = MatchModelEntry[];
export interface MatchModels {
  anyOf: MatchModelEntry[];
}
export type Condition =
  | { matchPrincipals: MatchPrincipals; matchPaths?: undefined; matchModels?: undefined }
  | { matchPrincipals?: undefined; matchPaths: MatchPaths; matchModels?: undefined }
  | { matchPrincipals?: undefined; matchPaths?: undefined; matchModels: MatchModels };
export type Conditions = Condition[];
export type GatewayConfigurationBundleArn = string;
export interface StaticOverride {
  bundleArn: string;
  bundleVersion: string;
}
export interface ConfigurationBundleReference {
  bundleArn: string;
  bundleVersion: string;
}
export type TrafficSplitMetadataKey = string;
export type TrafficSplitMetadataValue = string;
export type TrafficSplitMetadataMap = { [key: string]: string | undefined };
export interface TrafficSplitEntry {
  name: string;
  weight: number;
  configurationBundle: ConfigurationBundleReference;
  description?: string | undefined;
  metadata?: { [key: string]: string | undefined } | undefined;
}
export type TrafficSplitEntries = TrafficSplitEntry[];
export interface WeightedOverride {
  trafficSplit: TrafficSplitEntry[];
}
export type ConfigurationBundleAction =
  | { staticOverride: StaticOverride; weightedOverride?: undefined }
  | { staticOverride?: undefined; weightedOverride: WeightedOverride };
export type TargetName = redacted.Redacted<string>;
export type ConcreteModelId = string;
export type ErrorStatusCodePattern = string;
export type ErrorStatusCodePatterns = string[];
export type FallbackError =
  | "CONNECTION_ERROR"
  | "FIRST_BYTE_TIMEOUT"
  | "UNROUTABLE"
  | (string & {});
export type FallbackErrors = FallbackError[];
export interface FallbackTriggers {
  statusCodes?: string[] | undefined;
  errors?: FallbackError[] | undefined;
}
export type CircuitBreakerMode = "ENABLED" | "DISABLED" | (string & {});
export interface CircuitBreakerConfiguration {
  mode?: CircuitBreakerMode | undefined;
}
export interface FallbackTarget {
  targetName: redacted.Redacted<string>;
  model?: string | undefined;
  triggerOn?: FallbackTriggers | undefined;
  firstByteTimeoutMilliseconds?: number | undefined;
}
export type TargetFallbacks = FallbackTarget[];
export interface Fallback {
  triggerOn?: FallbackTriggers | undefined;
  firstByteTimeoutMilliseconds?: number | undefined;
  circuitBreaker?: CircuitBreakerConfiguration | undefined;
  targetFallback: FallbackTarget[];
}
export interface StaticRoute {
  targetName: redacted.Redacted<string>;
  model?: string | undefined;
  fallback?: Fallback | undefined;
}
export interface TargetTrafficSplitEntry {
  targetName: redacted.Redacted<string>;
  model?: string | undefined;
  fallback?: Fallback | undefined;
  name: string;
  weight: number;
  description?: string | undefined;
  metadata?: { [key: string]: string | undefined } | undefined;
}
export type TargetTrafficSplitEntries = TargetTrafficSplitEntry[];
export interface WeightedRoute {
  trafficSplit: TargetTrafficSplitEntry[];
}
export type RouteToTargetAction =
  | { staticRoute: StaticRoute; weightedRoute?: undefined }
  | { staticRoute?: undefined; weightedRoute: WeightedRoute };
export type Action =
  | { configurationBundle: ConfigurationBundleAction; routeToTarget?: undefined }
  | { configurationBundle?: undefined; routeToTarget: RouteToTargetAction };
export type Actions = Action[];
export type GatewayRuleDescription = string;
export interface CreateGatewayRuleRequest {
  gatewayIdentifier: string;
  clientToken?: string | undefined;
  priority: number;
  conditions?: Condition[] | undefined;
  actions: Action[];
  description?: string | undefined;
}
export type GatewayRuleId = string;
export type GatewayRuleStatus = "CREATING" | "ACTIVE" | "UPDATING" | "DELETING" | (string & {});
export interface SystemManagedBlock {
  managedBy: string;
}
export interface CreateGatewayRuleResponse {
  ruleId: string;
  gatewayArn: string;
  priority: number;
  conditions?: Condition[] | undefined;
  actions: Action[];
  description?: string | undefined;
  createdAt: Date;
  status: GatewayRuleStatus;
  system?: SystemManagedBlock | undefined;
}
export type TargetDescription = redacted.Redacted<string>;
export type S3BucketUri = string;
export type AwsAccountId = string;
export interface S3Configuration {
  uri?: string | undefined;
  bucketOwnerAccountId?: string | undefined;
}
export type InlinePayload = redacted.Redacted<string>;
export type ApiSchemaConfiguration =
  | { s3: S3Configuration; inlinePayload?: undefined }
  | { s3?: undefined; inlinePayload: redacted.Redacted<string> };
export type SchemaType =
  | "string"
  | "number"
  | "object"
  | "array"
  | "boolean"
  | "integer"
  | (string & {});
export type SchemaProperties = { [key: string]: SchemaDefinition | undefined };
export type RequiredProperties = string[];
export interface SchemaDefinition {
  type: SchemaType;
  properties?: { [key: string]: SchemaDefinition | undefined } | undefined;
  required?: string[] | undefined;
  items?: SchemaDefinition | undefined;
  description?: string | undefined;
}
export interface ToolDefinition {
  name: redacted.Redacted<string>;
  description: redacted.Redacted<string>;
  inputSchema: SchemaDefinition;
  outputSchema?: SchemaDefinition | undefined;
}
export type ToolDefinitions = ToolDefinition[];
export type ToolSchema =
  | { s3: S3Configuration; inlinePayload?: undefined }
  | { s3?: undefined; inlinePayload: ToolDefinition[] };
export type PropagatedHeadersEncoding = "JSON_NESTED" | "JSON_STRING" | (string & {});
export interface McpLambdaTargetConfiguration {
  lambdaArn: string;
  toolSchema: ToolSchema;
  propagatedHeadersEncoding?: PropagatedHeadersEncoding | undefined;
}
export type McpToolSchemaConfiguration =
  | { s3: S3Configuration; inlinePayload?: undefined }
  | { s3?: undefined; inlinePayload: redacted.Redacted<string> };
export type ListingMode = "DEFAULT" | "DYNAMIC" | (string & {});
export type TargetResourcePriority = number;
export interface McpServerTargetConfiguration {
  endpoint: string;
  mcpToolSchema?: McpToolSchemaConfiguration | undefined;
  listingMode?: ListingMode | undefined;
  resourcePriority?: number | undefined;
}
export type RestApiMethod =
  | "GET"
  | "DELETE"
  | "HEAD"
  | "OPTIONS"
  | "PATCH"
  | "PUT"
  | "POST"
  | (string & {});
export interface ApiGatewayToolOverride {
  name: string;
  description?: string | undefined;
  path: string;
  method: RestApiMethod;
}
export type ApiGatewayToolOverrides = ApiGatewayToolOverride[];
export type RestApiMethods = RestApiMethod[];
export interface ApiGatewayToolFilter {
  filterPath: string;
  methods: RestApiMethod[];
}
export type ApiGatewayToolFilters = ApiGatewayToolFilter[];
export interface ApiGatewayToolConfiguration {
  toolOverrides?: ApiGatewayToolOverride[] | undefined;
  toolFilters: ApiGatewayToolFilter[];
}
export interface ApiGatewayTargetConfiguration {
  restApiId: string;
  stage: string;
  apiGatewayToolConfiguration: ApiGatewayToolConfiguration;
}
export type ConnectorId = string;
export type ConnectorVersion = string;
export interface ConnectorSource {
  connectorId: string;
  version?: string | undefined;
}
export type EnabledConnectors = string[];
export interface ConnectorParameterOverride {
  path: string;
  description?: string | undefined;
  visible?: boolean | undefined;
}
export type ConnectorParameterOverrides = ConnectorParameterOverride[];
export interface ConnectorConfiguration {
  name: string;
  description?: string | undefined;
  parameterValues?: any | undefined;
  parameterOverrides?: ConnectorParameterOverride[] | undefined;
}
export type ConnectorConfigurations = ConnectorConfiguration[];
export interface ConnectorTargetConfiguration {
  source: ConnectorSource;
  enabled?: string[] | undefined;
  configurations?: ConnectorConfiguration[] | undefined;
}
export type McpTargetConfiguration =
  | {
      openApiSchema: ApiSchemaConfiguration;
      smithyModel?: undefined;
      lambda?: undefined;
      mcpServer?: undefined;
      apiGateway?: undefined;
      connector?: undefined;
    }
  | {
      openApiSchema?: undefined;
      smithyModel: ApiSchemaConfiguration;
      lambda?: undefined;
      mcpServer?: undefined;
      apiGateway?: undefined;
      connector?: undefined;
    }
  | {
      openApiSchema?: undefined;
      smithyModel?: undefined;
      lambda: McpLambdaTargetConfiguration;
      mcpServer?: undefined;
      apiGateway?: undefined;
      connector?: undefined;
    }
  | {
      openApiSchema?: undefined;
      smithyModel?: undefined;
      lambda?: undefined;
      mcpServer: McpServerTargetConfiguration;
      apiGateway?: undefined;
      connector?: undefined;
    }
  | {
      openApiSchema?: undefined;
      smithyModel?: undefined;
      lambda?: undefined;
      mcpServer?: undefined;
      apiGateway: ApiGatewayTargetConfiguration;
      connector?: undefined;
    }
  | {
      openApiSchema?: undefined;
      smithyModel?: undefined;
      lambda?: undefined;
      mcpServer?: undefined;
      apiGateway?: undefined;
      connector: ConnectorTargetConfiguration;
    };
export type RuntimeArn = string;
export type RuntimeQualifier = string;
export interface HttpApiSchemaConfiguration {
  source: ApiSchemaConfiguration;
}
export interface RuntimeTargetConfiguration {
  arn: string;
  qualifier?: string | undefined;
  schema?: HttpApiSchemaConfiguration | undefined;
}
export type PassthroughEndpoint = string;
export type PassthroughProtocolType = "MCP" | "A2A" | "INFERENCE" | "CUSTOM" | (string & {});
export type StickinessTimeout = number;
export type CompositeIdentifierEntry = string;
export type CompositeIdentifierList = string[];
export interface StickinessConfiguration {
  identifier: string;
  timeout?: number | undefined;
  compositeIdentifier?: string[] | undefined;
}
export type StaticQueryParameterName = string;
export type StaticQueryParameterValue = redacted.Redacted<string>;
export type StaticQueryParameters = { [key: string]: redacted.Redacted<string> | undefined };
export type StaticQueryParameterConflictResolution =
  | "CLIENT_OVERRIDE"
  | "STATIC_OVERRIDE"
  | (string & {});
export interface PassthroughTargetConfiguration {
  endpoint: string;
  protocolType: PassthroughProtocolType;
  schema?: HttpApiSchemaConfiguration | undefined;
  stickinessConfiguration?: StickinessConfiguration | undefined;
  staticQueryParameters?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  staticQueryParameterConflictResolution?: StaticQueryParameterConflictResolution | undefined;
}
export interface HttpConnectorSource {
  connectorId: string;
}
export type ConnectorParameterName = string;
export type ConnectorParameterValue = string;
export type HttpConnectorParameters = { [key: string]: string | undefined };
export interface HttpConnectorTargetConfiguration {
  source: HttpConnectorSource;
  parameters?: { [key: string]: string | undefined } | undefined;
}
export type HttpTargetConfiguration =
  | { agentcoreRuntime: RuntimeTargetConfiguration; passthrough?: undefined; connector?: undefined }
  | {
      agentcoreRuntime?: undefined;
      passthrough: PassthroughTargetConfiguration;
      connector?: undefined;
    }
  | {
      agentcoreRuntime?: undefined;
      passthrough?: undefined;
      connector: HttpConnectorTargetConfiguration;
    };
export type InferenceConnectorId = string;
export interface InferenceConnectorSource {
  connectorId: string;
}
export interface InferenceConnectorTargetConfiguration {
  source: InferenceConnectorSource;
}
export interface ProviderPrefix {
  strip?: boolean | undefined;
  separator?: string | undefined;
}
export interface ModelMapping {
  providerPrefix?: ProviderPrefix | undefined;
}
export type InferenceOperationPath = string;
export interface ModelEntry {
  model: string;
}
export type ModelEntries = ModelEntry[];
export interface InferenceOperationConfiguration {
  path: string;
  providerPath?: string | undefined;
  models?: ModelEntry[] | undefined;
}
export type InferenceOperationConfigurations = InferenceOperationConfiguration[];
export interface InferenceProviderTargetConfiguration {
  endpoint: string;
  modelMapping?: ModelMapping | undefined;
  operations?: InferenceOperationConfiguration[] | undefined;
}
export type InferenceTargetConfiguration =
  | { connector: InferenceConnectorTargetConfiguration; provider?: undefined }
  | { connector?: undefined; provider: InferenceProviderTargetConfiguration };
export type TargetConfiguration =
  | { mcp: McpTargetConfiguration; http?: undefined; inference?: undefined }
  | { mcp?: undefined; http: HttpTargetConfiguration; inference?: undefined }
  | { mcp?: undefined; http?: undefined; inference: InferenceTargetConfiguration };
export type CredentialProviderType =
  | "GATEWAY_IAM_ROLE"
  | "OAUTH"
  | "API_KEY"
  | "CALLER_IAM_CREDENTIALS"
  | "JWT_PASSTHROUGH"
  | "JWT_SVID"
  | (string & {});
export type OAuthCredentialProviderArn = string;
export type OAuthScope = string;
export type OAuthScopes = string[];
export type OAuthCustomParametersKey = string;
export type OAuthCustomParametersValue = redacted.Redacted<string>;
export type OAuthCustomParameters = { [key: string]: redacted.Redacted<string> | undefined };
export type OAuthGrantType =
  | "CLIENT_CREDENTIALS"
  | "AUTHORIZATION_CODE"
  | "TOKEN_EXCHANGE"
  | (string & {});
export type OAuthDefaultReturnUrl = string;
export type OAuthEnableScopeDiscovery = boolean;
export interface OAuthCredentialProvider {
  providerArn: string;
  scopes: string[];
  customParameters?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  grantType?: OAuthGrantType | undefined;
  defaultReturnUrl?: string | undefined;
  enableScopeDiscovery?: boolean | undefined;
}
export type ApiKeyCredentialProviderArn = string;
export type ApiKeyCredentialParameterName = string;
export type ApiKeyCredentialPrefix = string;
export type ApiKeyCredentialLocation = "HEADER" | "QUERY_PARAMETER" | (string & {});
export interface GatewayApiKeyCredentialProvider {
  providerArn: string;
  credentialParameterName?: string | undefined;
  credentialPrefix?: string | undefined;
  credentialLocation?: ApiKeyCredentialLocation | undefined;
}
export interface IamCredentialProvider {
  service: string;
  region?: string | undefined;
}
export type JWTSvidAudience = string;
export type JWTSvidAudienceList = string[];
export type SvidSigningAlgorithm = "RS256" | "ES384" | (string & {});
export interface SvidCredentialProvider {
  audiences?: string[] | undefined;
  signingAlgorithm?: SvidSigningAlgorithm | undefined;
}
export type CredentialProvider =
  | {
      oauthCredentialProvider: OAuthCredentialProvider;
      apiKeyCredentialProvider?: undefined;
      iamCredentialProvider?: undefined;
      svidCredentialProvider?: undefined;
    }
  | {
      oauthCredentialProvider?: undefined;
      apiKeyCredentialProvider: GatewayApiKeyCredentialProvider;
      iamCredentialProvider?: undefined;
      svidCredentialProvider?: undefined;
    }
  | {
      oauthCredentialProvider?: undefined;
      apiKeyCredentialProvider?: undefined;
      iamCredentialProvider: IamCredentialProvider;
      svidCredentialProvider?: undefined;
    }
  | {
      oauthCredentialProvider?: undefined;
      apiKeyCredentialProvider?: undefined;
      iamCredentialProvider?: undefined;
      svidCredentialProvider: SvidCredentialProvider;
    };
export interface CredentialProviderConfiguration {
  credentialProviderType: CredentialProviderType;
  credentialProvider?: CredentialProvider | undefined;
}
export type CredentialProviderConfigurations = CredentialProviderConfiguration[];
export type HttpHeaderName = string;
export type AllowedRequestHeaders = string[];
export type HttpQueryParameterName = string;
export type AllowedQueryParameters = string[];
export type AllowedResponseHeaders = string[];
export interface MetadataConfiguration {
  allowedRequestHeaders?: string[] | undefined;
  allowedQueryParameters?: string[] | undefined;
  allowedResponseHeaders?: string[] | undefined;
}
export interface CreateGatewayTargetRequest {
  gatewayIdentifier: string;
  name?: redacted.Redacted<string> | undefined;
  description?: redacted.Redacted<string> | undefined;
  clientToken?: string | undefined;
  targetConfiguration: TargetConfiguration;
  credentialProviderConfigurations?: CredentialProviderConfiguration[] | undefined;
  metadataConfiguration?: MetadataConfiguration | undefined;
  privateEndpoint?: PrivateEndpoint | undefined;
  certificateConfigurations?: CertificateConfiguration[] | undefined;
}
export type TargetId = string;
export type TargetStatus =
  | "CREATING"
  | "UPDATING"
  | "UPDATE_UNSUCCESSFUL"
  | "DELETING"
  | "READY"
  | "FAILED"
  | "SYNCHRONIZING"
  | "SYNCHRONIZE_UNSUCCESSFUL"
  | "CREATE_PENDING_AUTH"
  | "UPDATE_PENDING_AUTH"
  | "SYNCHRONIZE_PENDING_AUTH"
  | (string & {});
export type DomainName = string;
export type ResourceGatewayArn = string;
export type ResourceAssociationArn = string;
export interface ManagedResourceDetails {
  domain?: string | undefined;
  resourceGatewayArn?: string | undefined;
  resourceAssociationArn?: string | undefined;
}
export type PrivateEndpointManagedResources = ManagedResourceDetails[];
export interface OAuth2AuthorizationData {
  authorizationUrl: string;
  userId?: string | undefined;
}
export type AuthorizationData = { oauth2: OAuth2AuthorizationData };
export type TargetProtocolType = "MCP" | "HTTP" | (string & {});
export interface CreateGatewayTargetResponse {
  gatewayArn: string;
  targetId: string;
  createdAt: Date;
  updatedAt: Date;
  status: TargetStatus;
  statusReasons?: string[] | undefined;
  name: redacted.Redacted<string>;
  description?: redacted.Redacted<string> | undefined;
  targetConfiguration: TargetConfiguration;
  credentialProviderConfigurations: CredentialProviderConfiguration[];
  lastSynchronizedAt?: Date | undefined;
  metadataConfiguration?: MetadataConfiguration | undefined;
  privateEndpoint?: PrivateEndpoint | undefined;
  privateEndpointManagedResources?: ManagedResourceDetails[] | undefined;
  authorizationData?: AuthorizationData | undefined;
  protocolType?: TargetProtocolType | undefined;
  certificateConfigurations?: CertificateConfiguration[] | undefined;
}
export type HarnessName = string;
export interface HarnessAgentCoreRuntimeEnvironmentRequest {
  lifecycleConfiguration?: LifecycleConfiguration | undefined;
  networkConfiguration?: NetworkConfiguration | undefined;
  filesystemConfigurations?: FilesystemConfiguration[] | undefined;
}
export type HarnessEnvironmentProviderRequest = {
  agentCoreRuntimeEnvironment: HarnessAgentCoreRuntimeEnvironmentRequest;
};
export type HarnessEnvironmentArtifact = { containerConfiguration: ContainerConfiguration };
export type MaxTokens = number;
export type Temperature = number;
export type TopP = number;
export type HarnessBedrockApiFormat =
  | "converse_stream"
  | "responses"
  | "chat_completions"
  | (string & {});
export interface HarnessBedrockModelConfig {
  modelId: string;
  maxTokens?: number | undefined;
  temperature?: number | undefined;
  topP?: number | undefined;
  apiFormat?: HarnessBedrockApiFormat | undefined;
  additionalParams?: any | undefined;
}
export type ApiKeyArn = string;
export type HarnessOpenAiApiBase = redacted.Redacted<string>;
export type HarnessOpenAiApiFormat = "chat_completions" | "responses" | (string & {});
export interface HarnessOpenAiModelConfig {
  modelId: string;
  apiKeyArn: string;
  apiBase?: redacted.Redacted<string> | undefined;
  maxTokens?: number | undefined;
  temperature?: number | undefined;
  topP?: number | undefined;
  apiFormat?: HarnessOpenAiApiFormat | undefined;
  additionalParams?: any | undefined;
}
export type TopK = number;
export interface HarnessGeminiModelConfig {
  modelId: string;
  apiKeyArn: string;
  maxTokens?: number | undefined;
  temperature?: number | undefined;
  topP?: number | undefined;
  topK?: number | undefined;
  additionalParams?: any | undefined;
}
export type HarnessLiteLlmApiBase = redacted.Redacted<string>;
export interface HarnessLiteLlmModelConfig {
  modelId: string;
  apiKeyArn?: string | undefined;
  apiBase?: redacted.Redacted<string> | undefined;
  maxTokens?: number | undefined;
  temperature?: number | undefined;
  topP?: number | undefined;
  additionalParams?: any | undefined;
}
export type HarnessModelConfiguration =
  | {
      bedrockModelConfig: HarnessBedrockModelConfig;
      openAiModelConfig?: undefined;
      geminiModelConfig?: undefined;
      liteLlmModelConfig?: undefined;
    }
  | {
      bedrockModelConfig?: undefined;
      openAiModelConfig: HarnessOpenAiModelConfig;
      geminiModelConfig?: undefined;
      liteLlmModelConfig?: undefined;
    }
  | {
      bedrockModelConfig?: undefined;
      openAiModelConfig?: undefined;
      geminiModelConfig: HarnessGeminiModelConfig;
      liteLlmModelConfig?: undefined;
    }
  | {
      bedrockModelConfig?: undefined;
      openAiModelConfig?: undefined;
      geminiModelConfig?: undefined;
      liteLlmModelConfig: HarnessLiteLlmModelConfig;
    };
export type SensitiveText = redacted.Redacted<string>;
export type HarnessSystemContentBlock = { text: redacted.Redacted<string> };
export type HarnessSystemPrompt = HarnessSystemContentBlock[];
export type HarnessToolType =
  | "remote_mcp"
  | "agentcore_browser"
  | "agentcore_gateway"
  | "inline_function"
  | "agentcore_code_interpreter"
  | (string & {});
export type HarnessToolName = string;
export type HarnessRemoteMcpUrl = redacted.Redacted<string>;
export type HttpHeaderKey = string;
export type HttpHeaderValue = string;
export type HttpHeadersMap = { [key: string]: redacted.Redacted<string> | undefined };
export type HarnessRemoteMcpOutboundAuth =
  | { awsIam: IamCredentialProvider; none?: undefined }
  | { awsIam?: undefined; none: Record<string, never> };
export interface HarnessRemoteMcpConfig {
  url: redacted.Redacted<string>;
  headers?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  outboundAuth?: HarnessRemoteMcpOutboundAuth | undefined;
}
export type HarnessBrowserArn = string;
export interface HarnessAgentCoreBrowserConfig {
  browserArn?: string | undefined;
}
export type HarnessGatewayOutboundAuth =
  | { awsIam: Record<string, never>; none?: undefined; oauth?: undefined }
  | { awsIam?: undefined; none: Record<string, never>; oauth?: undefined }
  | { awsIam?: undefined; none?: undefined; oauth: OAuthCredentialProvider };
export interface HarnessAgentCoreGatewayConfig {
  gatewayArn: string;
  outboundAuth?: HarnessGatewayOutboundAuth | undefined;
}
export type HarnessInlineFunctionDescription = redacted.Redacted<string>;
export interface HarnessInlineFunctionConfig {
  description: redacted.Redacted<string>;
  inputSchema: any;
}
export type HarnessCodeInterpreterArn = string;
export interface HarnessAgentCoreCodeInterpreterConfig {
  codeInterpreterArn?: string | undefined;
}
export type HarnessToolConfiguration =
  | {
      remoteMcp: HarnessRemoteMcpConfig;
      agentCoreBrowser?: undefined;
      agentCoreGateway?: undefined;
      inlineFunction?: undefined;
      agentCoreCodeInterpreter?: undefined;
    }
  | {
      remoteMcp?: undefined;
      agentCoreBrowser: HarnessAgentCoreBrowserConfig;
      agentCoreGateway?: undefined;
      inlineFunction?: undefined;
      agentCoreCodeInterpreter?: undefined;
    }
  | {
      remoteMcp?: undefined;
      agentCoreBrowser?: undefined;
      agentCoreGateway: HarnessAgentCoreGatewayConfig;
      inlineFunction?: undefined;
      agentCoreCodeInterpreter?: undefined;
    }
  | {
      remoteMcp?: undefined;
      agentCoreBrowser?: undefined;
      agentCoreGateway?: undefined;
      inlineFunction: HarnessInlineFunctionConfig;
      agentCoreCodeInterpreter?: undefined;
    }
  | {
      remoteMcp?: undefined;
      agentCoreBrowser?: undefined;
      agentCoreGateway?: undefined;
      inlineFunction?: undefined;
      agentCoreCodeInterpreter: HarnessAgentCoreCodeInterpreterConfig;
    };
export interface HarnessTool {
  type: HarnessToolType;
  name?: string | undefined;
  config?: HarnessToolConfiguration | undefined;
}
export type HarnessTools = HarnessTool[];
export type HarnessSkillPath = string;
export type HarnessSkillS3Uri = string;
export interface HarnessSkillS3Source {
  uri: string;
}
export type HarnessSkillGitUrl = string;
export interface HarnessSkillGitAuth {
  credentialArn: string;
  username?: string | undefined;
}
export interface HarnessSkillGitSource {
  url: string;
  path?: string | undefined;
  auth?: HarnessSkillGitAuth | undefined;
}
export type HarnessAwsSkillPath = string;
export type HarnessAwsSkillPaths = string[];
export interface HarnessSkillAwsSkillsSource {
  paths?: string[] | undefined;
}
export type HarnessSkill =
  | { path: string; s3?: undefined; git?: undefined; awsSkills?: undefined }
  | { path?: undefined; s3: HarnessSkillS3Source; git?: undefined; awsSkills?: undefined }
  | { path?: undefined; s3?: undefined; git: HarnessSkillGitSource; awsSkills?: undefined }
  | { path?: undefined; s3?: undefined; git?: undefined; awsSkills: HarnessSkillAwsSkillsSource };
export type HarnessSkills = HarnessSkill[];
export type HarnessAllowedTool = string;
export type HarnessAllowedTools = string[];
export type MemoryArn = string;
export interface HarnessAgentCoreMemoryRetrievalConfig {
  topK?: number | undefined;
  relevanceScore?: number | undefined;
  strategyId?: string | undefined;
}
export type HarnessAgentCoreMemoryRetrievalConfigs = {
  [key: string]: HarnessAgentCoreMemoryRetrievalConfig | undefined;
};
export interface HarnessAgentCoreMemoryConfiguration {
  arn: string;
  actorId?: string | undefined;
  messagesCount?: number | undefined;
  retrievalConfig?:
    | { [key: string]: HarnessAgentCoreMemoryRetrievalConfig | undefined }
    | undefined;
}
export type HarnessManagedMemoryStrategyType =
  | "SEMANTIC"
  | "SUMMARIZATION"
  | "USER_PREFERENCE"
  | "EPISODIC"
  | (string & {});
export type HarnessManagedMemoryStrategyList = HarnessManagedMemoryStrategyType[];
export interface HarnessManagedMemoryConfiguration {
  arn?: string | undefined;
  strategies?: HarnessManagedMemoryStrategyType[] | undefined;
  eventExpiryDuration?: number | undefined;
  encryptionKeyArn?: string | undefined;
}
export interface HarnessDisabledMemoryConfiguration {}
export type HarnessMemoryConfiguration =
  | {
      agentCoreMemoryConfiguration: HarnessAgentCoreMemoryConfiguration;
      managedMemoryConfiguration?: undefined;
      disabled?: undefined;
    }
  | {
      agentCoreMemoryConfiguration?: undefined;
      managedMemoryConfiguration: HarnessManagedMemoryConfiguration;
      disabled?: undefined;
    }
  | {
      agentCoreMemoryConfiguration?: undefined;
      managedMemoryConfiguration?: undefined;
      disabled: HarnessDisabledMemoryConfiguration;
    };
export type HarnessTruncationStrategy = "sliding_window" | "summarization" | "none" | (string & {});
export interface HarnessSlidingWindowConfiguration {
  messagesCount?: number | undefined;
}
export interface HarnessSummarizationConfiguration {
  summaryRatio?: number | undefined;
  preserveRecentMessages?: number | undefined;
  summarizationSystemPrompt?: string | undefined;
}
export type HarnessTruncationStrategyConfiguration =
  | { slidingWindow: HarnessSlidingWindowConfiguration; summarization?: undefined }
  | { slidingWindow?: undefined; summarization: HarnessSummarizationConfiguration };
export interface HarnessTruncationConfiguration {
  strategy: HarnessTruncationStrategy;
  config?: HarnessTruncationStrategyConfiguration | undefined;
}
export type HarnessHookName = string;
export type HarnessLambdaFunctionArn = string;
export type HarnessHookFailureMode = "allow" | "deny" | (string & {});
export interface HarnessHookLambdaTarget {
  arn: string;
  timeoutSeconds?: number | undefined;
  failureMode?: HarnessHookFailureMode | undefined;
}
export type HarnessSnsTopicArn = string;
export interface HarnessHookSnsTarget {
  arn: string;
}
export type HarnessEventBridgeBusArn = string;
export interface HarnessHookEventBridgeTarget {
  arn: string;
}
export type HarnessHookTarget =
  | { lambda: HarnessHookLambdaTarget; sns?: undefined; eventBridge?: undefined }
  | { lambda?: undefined; sns: HarnessHookSnsTarget; eventBridge?: undefined }
  | { lambda?: undefined; sns?: undefined; eventBridge: HarnessHookEventBridgeTarget };
export interface HarnessBeforeInvocationHook {
  name: string;
  target: HarnessHookTarget;
}
export interface HarnessAfterInvocationHook {
  name: string;
  target: HarnessHookTarget;
}
export interface HarnessBeforeToolCallHook {
  name: string;
  target: HarnessHookTarget;
}
export interface HarnessAfterToolCallHook {
  name: string;
  target: HarnessHookTarget;
}
export type HarnessHook =
  | {
      beforeInvocation: HarnessBeforeInvocationHook;
      afterInvocation?: undefined;
      beforeToolCall?: undefined;
      afterToolCall?: undefined;
    }
  | {
      beforeInvocation?: undefined;
      afterInvocation: HarnessAfterInvocationHook;
      beforeToolCall?: undefined;
      afterToolCall?: undefined;
    }
  | {
      beforeInvocation?: undefined;
      afterInvocation?: undefined;
      beforeToolCall: HarnessBeforeToolCallHook;
      afterToolCall?: undefined;
    }
  | {
      beforeInvocation?: undefined;
      afterInvocation?: undefined;
      beforeToolCall?: undefined;
      afterToolCall: HarnessAfterToolCallHook;
    };
export type HarnessHooks = HarnessHook[];
export interface CreateHarnessRequest {
  harnessName: string;
  clientToken?: string | undefined;
  executionRoleArn: string;
  environment?: HarnessEnvironmentProviderRequest | undefined;
  environmentArtifact?: HarnessEnvironmentArtifact | undefined;
  environmentVariables?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  model?: HarnessModelConfiguration | undefined;
  systemPrompt?: HarnessSystemContentBlock[] | undefined;
  tools?: HarnessTool[] | undefined;
  skills?: HarnessSkill[] | undefined;
  allowedTools?: string[] | undefined;
  memory?: HarnessMemoryConfiguration | undefined;
  truncation?: HarnessTruncationConfiguration | undefined;
  hooks?: HarnessHook[] | undefined;
  maxIterations?: number | undefined;
  maxTokens?: number | undefined;
  timeoutSeconds?: number | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type HarnessId = string;
export type HarnessArn = string;
export type HarnessStatus =
  | "CREATING"
  | "CREATE_FAILED"
  | "UPDATING"
  | "UPDATE_FAILED"
  | "READY"
  | "DELETING"
  | "DELETE_FAILED"
  | (string & {});
export type HarnessVersion = string;
export interface HarnessAgentCoreRuntimeEnvironment {
  agentRuntimeArn: string;
  agentRuntimeName: string;
  agentRuntimeId: string;
  lifecycleConfiguration: LifecycleConfiguration;
  networkConfiguration: NetworkConfiguration;
  filesystemConfigurations?: FilesystemConfiguration[] | undefined;
}
export type HarnessEnvironmentProvider = {
  agentCoreRuntimeEnvironment: HarnessAgentCoreRuntimeEnvironment;
};
export interface Harness {
  harnessId: string;
  harnessName: string;
  arn: string;
  status: HarnessStatus;
  harnessVersion?: string | undefined;
  executionRoleArn: string;
  createdAt: Date;
  updatedAt: Date;
  model: HarnessModelConfiguration;
  systemPrompt: HarnessSystemContentBlock[];
  tools: HarnessTool[];
  skills: HarnessSkill[];
  allowedTools: string[];
  truncation: HarnessTruncationConfiguration;
  environment: HarnessEnvironmentProvider;
  environmentArtifact?: HarnessEnvironmentArtifact | undefined;
  environmentVariables?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  memory?: HarnessMemoryConfiguration | undefined;
  hooks?: HarnessHook[] | undefined;
  maxIterations?: number | undefined;
  maxTokens?: number | undefined;
  timeoutSeconds?: number | undefined;
  failureReason?: string | undefined;
}
export interface CreateHarnessResponse {
  harness: Harness;
}
export type HarnessEndpointName = string;
export type HarnessEndpointDescription = string;
export interface CreateHarnessEndpointRequest {
  harnessId: string;
  endpointName: string;
  targetVersion?: string | undefined;
  description?: string | undefined;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type HarnessEndpointArn = string;
export type HarnessEndpointStatus =
  | "CREATING"
  | "CREATE_FAILED"
  | "UPDATING"
  | "UPDATE_FAILED"
  | "READY"
  | "DELETING"
  | "DELETE_FAILED"
  | (string & {});
export interface HarnessEndpoint {
  harnessId: string;
  harnessName: string;
  endpointName: string;
  arn: string;
  status: HarnessEndpointStatus;
  createdAt: Date;
  updatedAt: Date;
  liveVersion?: string | undefined;
  targetVersion?: string | undefined;
  description?: string | undefined;
  failureReason?: string | undefined;
}
export interface CreateHarnessEndpointResponse {
  endpoint: HarnessEndpoint;
}
export type Name = string;
export type Arn = string;
export type Namespace = string;
export type NamespacesList = string[];
export type MetadataKey = string;
export type MetadataValueType = "STRING" | "STRINGLIST" | "NUMBER" | (string & {});
export type ExtractionType = "LLM_INFERRED" | "STRICTLY_CONSISTENT" | (string & {});
export type LlmExtractionInstruction = redacted.Redacted<string>;
export type Definition = redacted.Redacted<string>;
export type AllowedStringValue = string;
export type AllowedStringValuesList = string[];
export interface StringValidation {
  allowedValues: string[];
}
export type AllowedStringListValue = string;
export type AllowedStringListValuesList = string[];
export interface StringListValidation {
  allowedValues?: string[] | undefined;
  maxItems?: number | undefined;
}
export interface NumberValidation {
  minValue?: number | undefined;
  maxValue?: number | undefined;
}
export type Validation =
  | {
      stringValidation: StringValidation;
      stringListValidation?: undefined;
      numberValidation?: undefined;
    }
  | {
      stringValidation?: undefined;
      stringListValidation: StringListValidation;
      numberValidation?: undefined;
    }
  | {
      stringValidation?: undefined;
      stringListValidation?: undefined;
      numberValidation: NumberValidation;
    };
export interface LlmExtractionConfig {
  llmExtractionInstruction?: redacted.Redacted<string> | undefined;
  definition: redacted.Redacted<string>;
  validation?: Validation | undefined;
}
export type ExtractionConfig = { llmExtractionConfig: LlmExtractionConfig };
export interface MetadataSchemaEntry {
  key: string;
  type?: MetadataValueType | undefined;
  extractionType?: ExtractionType | undefined;
  extractionConfig?: ExtractionConfig | undefined;
}
export type MetadataSchemaList = MetadataSchemaEntry[];
export interface MemoryRecordSchema {
  metadataSchema?: MetadataSchemaEntry[] | undefined;
}
export type RecordExpiryDurationDays = number;
export type RecordExpiryAction = "REMOVE" | (string & {});
export type RecordExpirySpecification =
  | { recordExpiryDurationDays: number; action?: undefined }
  | { recordExpiryDurationDays?: undefined; action: RecordExpiryAction };
export interface SemanticMemoryStrategyInput {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  namespaces?: string[] | undefined;
  namespaceTemplates?: string[] | undefined;
  memoryRecordSchema?: MemoryRecordSchema | undefined;
  recordExpirySpecification?: RecordExpirySpecification | undefined;
}
export interface SummaryMemoryStrategyInput {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  namespaces?: string[] | undefined;
  namespaceTemplates?: string[] | undefined;
  memoryRecordSchema?: MemoryRecordSchema | undefined;
  recordExpirySpecification?: RecordExpirySpecification | undefined;
}
export interface UserPreferenceMemoryStrategyInput {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  namespaces?: string[] | undefined;
  namespaceTemplates?: string[] | undefined;
  memoryRecordSchema?: MemoryRecordSchema | undefined;
  recordExpirySpecification?: RecordExpirySpecification | undefined;
}
export type Prompt = redacted.Redacted<string>;
export interface SemanticOverrideExtractionConfigurationInput {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
}
export interface SemanticOverrideConsolidationConfigurationInput {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
}
export interface SemanticOverrideConfigurationInput {
  extraction?: SemanticOverrideExtractionConfigurationInput | undefined;
  consolidation?: SemanticOverrideConsolidationConfigurationInput | undefined;
}
export interface SummaryOverrideConsolidationConfigurationInput {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
}
export interface SummaryOverrideConfigurationInput {
  consolidation?: SummaryOverrideConsolidationConfigurationInput | undefined;
}
export interface UserPreferenceOverrideExtractionConfigurationInput {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
}
export interface UserPreferenceOverrideConsolidationConfigurationInput {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
}
export interface UserPreferenceOverrideConfigurationInput {
  extraction?: UserPreferenceOverrideExtractionConfigurationInput | undefined;
  consolidation?: UserPreferenceOverrideConsolidationConfigurationInput | undefined;
}
export interface EpisodicOverrideExtractionConfigurationInput {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
}
export interface EpisodicOverrideConsolidationConfigurationInput {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
}
export interface EpisodicOverrideReflectionConfigurationInput {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
  namespaces?: string[] | undefined;
  namespaceTemplates?: string[] | undefined;
  memoryRecordSchema?: MemoryRecordSchema | undefined;
}
export interface EpisodicOverrideConfigurationInput {
  extraction?: EpisodicOverrideExtractionConfigurationInput | undefined;
  consolidation?: EpisodicOverrideConsolidationConfigurationInput | undefined;
  reflection?: EpisodicOverrideReflectionConfigurationInput | undefined;
}
export interface MessageBasedTriggerInput {
  messageCount?: number | undefined;
}
export interface TokenBasedTriggerInput {
  tokenCount?: number | undefined;
}
export interface TimeBasedTriggerInput {
  idleSessionTimeout?: number | undefined;
}
export type TriggerConditionInput =
  | {
      messageBasedTrigger: MessageBasedTriggerInput;
      tokenBasedTrigger?: undefined;
      timeBasedTrigger?: undefined;
    }
  | {
      messageBasedTrigger?: undefined;
      tokenBasedTrigger: TokenBasedTriggerInput;
      timeBasedTrigger?: undefined;
    }
  | {
      messageBasedTrigger?: undefined;
      tokenBasedTrigger?: undefined;
      timeBasedTrigger: TimeBasedTriggerInput;
    };
export type TriggerConditionInputList = TriggerConditionInput[];
export interface InvocationConfigurationInput {
  topicArn: string;
  payloadDeliveryBucketName: string;
}
export interface SelfManagedConfigurationInput {
  triggerConditions?: TriggerConditionInput[] | undefined;
  invocationConfiguration: InvocationConfigurationInput;
  historicalContextWindowSize?: number | undefined;
}
export type CustomConfigurationInput =
  | {
      semanticOverride: SemanticOverrideConfigurationInput;
      summaryOverride?: undefined;
      userPreferenceOverride?: undefined;
      episodicOverride?: undefined;
      selfManagedConfiguration?: undefined;
    }
  | {
      semanticOverride?: undefined;
      summaryOverride: SummaryOverrideConfigurationInput;
      userPreferenceOverride?: undefined;
      episodicOverride?: undefined;
      selfManagedConfiguration?: undefined;
    }
  | {
      semanticOverride?: undefined;
      summaryOverride?: undefined;
      userPreferenceOverride: UserPreferenceOverrideConfigurationInput;
      episodicOverride?: undefined;
      selfManagedConfiguration?: undefined;
    }
  | {
      semanticOverride?: undefined;
      summaryOverride?: undefined;
      userPreferenceOverride?: undefined;
      episodicOverride: EpisodicOverrideConfigurationInput;
      selfManagedConfiguration?: undefined;
    }
  | {
      semanticOverride?: undefined;
      summaryOverride?: undefined;
      userPreferenceOverride?: undefined;
      episodicOverride?: undefined;
      selfManagedConfiguration: SelfManagedConfigurationInput;
    };
export interface CustomMemoryStrategyInput {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  namespaces?: string[] | undefined;
  namespaceTemplates?: string[] | undefined;
  configuration?: CustomConfigurationInput | undefined;
  memoryRecordSchema?: MemoryRecordSchema | undefined;
  recordExpirySpecification?: RecordExpirySpecification | undefined;
}
export interface EpisodicReflectionConfigurationInput {
  namespaces?: string[] | undefined;
  namespaceTemplates?: string[] | undefined;
  memoryRecordSchema?: MemoryRecordSchema | undefined;
}
export interface EpisodicMemoryStrategyInput {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  namespaces?: string[] | undefined;
  namespaceTemplates?: string[] | undefined;
  reflectionConfiguration?: EpisodicReflectionConfigurationInput | undefined;
  memoryRecordSchema?: MemoryRecordSchema | undefined;
  recordExpirySpecification?: RecordExpirySpecification | undefined;
}
export type MemoryStrategyInput =
  | {
      semanticMemoryStrategy: SemanticMemoryStrategyInput;
      summaryMemoryStrategy?: undefined;
      userPreferenceMemoryStrategy?: undefined;
      customMemoryStrategy?: undefined;
      episodicMemoryStrategy?: undefined;
    }
  | {
      semanticMemoryStrategy?: undefined;
      summaryMemoryStrategy: SummaryMemoryStrategyInput;
      userPreferenceMemoryStrategy?: undefined;
      customMemoryStrategy?: undefined;
      episodicMemoryStrategy?: undefined;
    }
  | {
      semanticMemoryStrategy?: undefined;
      summaryMemoryStrategy?: undefined;
      userPreferenceMemoryStrategy: UserPreferenceMemoryStrategyInput;
      customMemoryStrategy?: undefined;
      episodicMemoryStrategy?: undefined;
    }
  | {
      semanticMemoryStrategy?: undefined;
      summaryMemoryStrategy?: undefined;
      userPreferenceMemoryStrategy?: undefined;
      customMemoryStrategy: CustomMemoryStrategyInput;
      episodicMemoryStrategy?: undefined;
    }
  | {
      semanticMemoryStrategy?: undefined;
      summaryMemoryStrategy?: undefined;
      userPreferenceMemoryStrategy?: undefined;
      customMemoryStrategy?: undefined;
      episodicMemoryStrategy: EpisodicMemoryStrategyInput;
    };
export type MemoryStrategyInputList = MemoryStrategyInput[];
export interface IndexedKey {
  key: string;
  type: MetadataValueType;
}
export type IndexedKeysList = IndexedKey[];
export type NamespaceVariableKey = string;
export type NamespaceAllowedValue = string;
export type NamespaceAllowedValuesList = string[];
export type NamespaceRegexPattern = string;
export interface NamespaceKeyValidation {
  allowedValues?: string[] | undefined;
  regexPattern?: string | undefined;
}
export interface NamespaceKeyEntry {
  key: string;
  validation?: NamespaceKeyValidation | undefined;
}
export type NamespaceKeysList = NamespaceKeyEntry[];
export type ContentType = "MEMORY_RECORDS" | (string & {});
export type ContentLevel = "METADATA_ONLY" | "FULL_CONTENT" | (string & {});
export interface ContentConfiguration {
  type: ContentType;
  level?: ContentLevel | undefined;
}
export type ContentConfigurationList = ContentConfiguration[];
export interface KinesisResource {
  dataStreamArn: string;
  contentConfigurations: ContentConfiguration[];
}
export type StreamDeliveryResource = { kinesis: KinesisResource };
export type StreamDeliveryResourcesList = StreamDeliveryResource[];
export interface StreamDeliveryResources {
  resources: StreamDeliveryResource[];
}
export interface CreateMemoryInput {
  clientToken?: string | undefined;
  name: string;
  description?: redacted.Redacted<string> | undefined;
  encryptionKeyArn?: string | undefined;
  memoryExecutionRoleArn?: string | undefined;
  eventExpiryDuration: number;
  memoryStrategies?: MemoryStrategyInput[] | undefined;
  indexedKeys?: IndexedKey[] | undefined;
  namespaceKeys?: NamespaceKeyEntry[] | undefined;
  streamDeliveryResources?: StreamDeliveryResources | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type MemoryId = string;
export type MemoryStatus =
  | "CREATING"
  | "ACTIVE"
  | "FAILED"
  | "DELETING"
  | "UPDATING"
  | (string & {});
export type MemoryStrategyId = string;
export type OverrideType =
  | "SEMANTIC_OVERRIDE"
  | "SUMMARY_OVERRIDE"
  | "USER_PREFERENCE_OVERRIDE"
  | "SELF_MANAGED"
  | "EPISODIC_OVERRIDE"
  | (string & {});
export interface SemanticExtractionOverride {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
}
export interface UserPreferenceExtractionOverride {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
}
export interface EpisodicExtractionOverride {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
}
export type CustomExtractionConfiguration =
  | {
      semanticExtractionOverride: SemanticExtractionOverride;
      userPreferenceExtractionOverride?: undefined;
      episodicExtractionOverride?: undefined;
    }
  | {
      semanticExtractionOverride?: undefined;
      userPreferenceExtractionOverride: UserPreferenceExtractionOverride;
      episodicExtractionOverride?: undefined;
    }
  | {
      semanticExtractionOverride?: undefined;
      userPreferenceExtractionOverride?: undefined;
      episodicExtractionOverride: EpisodicExtractionOverride;
    };
export type ExtractionConfiguration = {
  customExtractionConfiguration: CustomExtractionConfiguration;
};
export interface SemanticConsolidationOverride {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
}
export interface SummaryConsolidationOverride {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
}
export interface UserPreferenceConsolidationOverride {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
}
export interface EpisodicConsolidationOverride {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
}
export type CustomConsolidationConfiguration =
  | {
      semanticConsolidationOverride: SemanticConsolidationOverride;
      summaryConsolidationOverride?: undefined;
      userPreferenceConsolidationOverride?: undefined;
      episodicConsolidationOverride?: undefined;
    }
  | {
      semanticConsolidationOverride?: undefined;
      summaryConsolidationOverride: SummaryConsolidationOverride;
      userPreferenceConsolidationOverride?: undefined;
      episodicConsolidationOverride?: undefined;
    }
  | {
      semanticConsolidationOverride?: undefined;
      summaryConsolidationOverride?: undefined;
      userPreferenceConsolidationOverride: UserPreferenceConsolidationOverride;
      episodicConsolidationOverride?: undefined;
    }
  | {
      semanticConsolidationOverride?: undefined;
      summaryConsolidationOverride?: undefined;
      userPreferenceConsolidationOverride?: undefined;
      episodicConsolidationOverride: EpisodicConsolidationOverride;
    };
export type ConsolidationConfiguration = {
  customConsolidationConfiguration: CustomConsolidationConfiguration;
};
export interface EpisodicReflectionOverride {
  appendToPrompt: redacted.Redacted<string>;
  modelId: string;
  namespaces?: string[] | undefined;
  namespaceTemplates?: string[] | undefined;
  memoryRecordSchema?: MemoryRecordSchema | undefined;
}
export type CustomReflectionConfiguration = {
  episodicReflectionOverride: EpisodicReflectionOverride;
};
export interface EpisodicReflectionConfiguration {
  namespaces?: string[] | undefined;
  namespaceTemplates?: string[] | undefined;
  memoryRecordSchema?: MemoryRecordSchema | undefined;
}
export type ReflectionConfiguration =
  | {
      customReflectionConfiguration: CustomReflectionConfiguration;
      episodicReflectionConfiguration?: undefined;
    }
  | {
      customReflectionConfiguration?: undefined;
      episodicReflectionConfiguration: EpisodicReflectionConfiguration;
    };
export interface MessageBasedTrigger {
  messageCount?: number | undefined;
}
export interface TokenBasedTrigger {
  tokenCount?: number | undefined;
}
export interface TimeBasedTrigger {
  idleSessionTimeout?: number | undefined;
}
export type TriggerCondition =
  | {
      messageBasedTrigger: MessageBasedTrigger;
      tokenBasedTrigger?: undefined;
      timeBasedTrigger?: undefined;
    }
  | {
      messageBasedTrigger?: undefined;
      tokenBasedTrigger: TokenBasedTrigger;
      timeBasedTrigger?: undefined;
    }
  | {
      messageBasedTrigger?: undefined;
      tokenBasedTrigger?: undefined;
      timeBasedTrigger: TimeBasedTrigger;
    };
export type TriggerConditionsList = TriggerCondition[];
export interface InvocationConfiguration {
  topicArn: string;
  payloadDeliveryBucketName: string;
}
export interface SelfManagedConfiguration {
  triggerConditions: TriggerCondition[];
  invocationConfiguration: InvocationConfiguration;
  historicalContextWindowSize: number;
}
export interface StrategyConfiguration {
  type?: OverrideType | undefined;
  extraction?: ExtractionConfiguration | undefined;
  consolidation?: ConsolidationConfiguration | undefined;
  reflection?: ReflectionConfiguration | undefined;
  selfManagedConfiguration?: SelfManagedConfiguration | undefined;
}
export type MemoryStrategyType =
  | "SEMANTIC"
  | "SUMMARIZATION"
  | "USER_PREFERENCE"
  | "CUSTOM"
  | "EPISODIC"
  | (string & {});
export type MemoryStrategyStatus = "CREATING" | "ACTIVE" | "DELETING" | "FAILED" | (string & {});
export interface MemoryStrategy {
  strategyId: string;
  name: string;
  description?: redacted.Redacted<string> | undefined;
  configuration?: StrategyConfiguration | undefined;
  type: MemoryStrategyType;
  namespaces: string[];
  namespaceTemplates: string[];
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  status?: MemoryStrategyStatus | undefined;
  memoryRecordSchema?: MemoryRecordSchema | undefined;
  recordExpiryDurationDays?: number | undefined;
}
export type MemoryStrategyList = MemoryStrategy[];
export interface Memory {
  arn: string;
  id: string;
  name: string;
  description?: redacted.Redacted<string> | undefined;
  encryptionKeyArn?: string | undefined;
  memoryExecutionRoleArn?: string | undefined;
  eventExpiryDuration: number;
  status: MemoryStatus;
  failureReason?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
  strategies?: MemoryStrategy[] | undefined;
  indexedKeys?: IndexedKey[] | undefined;
  namespaceKeys?: NamespaceKeyEntry[] | undefined;
  streamDeliveryResources?: StreamDeliveryResources | undefined;
  managedByResourceArn?: string | undefined;
}
export interface CreateMemoryOutput {
  memory?: Memory | undefined;
}
export type CredentialProviderVendorType =
  | "GoogleOauth2"
  | "GithubOauth2"
  | "SlackOauth2"
  | "SalesforceOauth2"
  | "MicrosoftOauth2"
  | "CustomOauth2"
  | "AtlassianOauth2"
  | "LinkedinOauth2"
  | "XOauth2"
  | "OktaOauth2"
  | "OneLoginOauth2"
  | "PingOneOauth2"
  | "FacebookOauth2"
  | "YandexOauth2"
  | "RedditOauth2"
  | "ZoomOauth2"
  | "TwitchOauth2"
  | "SpotifyOauth2"
  | "DropboxOauth2"
  | "NotionOauth2"
  | "HubspotOauth2"
  | "CyberArkOauth2"
  | "FusionAuthOauth2"
  | "Auth0Oauth2"
  | "CognitoOauth2"
  | (string & {});
export type DiscoveryUrlType = string;
export type IssuerUrlType = string;
export type AuthorizationEndpointType = string;
export type TokenEndpointType = string;
export type ResponseType = string;
export type ResponseListType = string[];
export type TokenAuthMethod = string;
export type TokenEndpointAuthMethodsType = string[];
export interface Oauth2AuthorizationServerMetadata {
  issuer: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  responseTypes?: string[] | undefined;
  tokenEndpointAuthMethods?: string[] | undefined;
}
export type Oauth2Discovery =
  | { discoveryUrl: string; authorizationServerMetadata?: undefined }
  | { discoveryUrl?: undefined; authorizationServerMetadata: Oauth2AuthorizationServerMetadata };
export type DefaultClientIdType = string;
export type DefaultClientSecretType = redacted.Redacted<string>;
export type OnBehalfOfTokenExchangeGrantTypeType =
  | "TOKEN_EXCHANGE"
  | "JWT_AUTHORIZATION_GRANT"
  | (string & {});
export type ActorTokenContentType = "NONE" | "M2M" | "AWS_IAM_ID_TOKEN_JWT" | (string & {});
export type ScopeType = string;
export type ScopesListType = string[];
export interface TokenExchangeGrantTypeConfigType {
  actorTokenContent: ActorTokenContentType;
  actorTokenScopes?: string[] | undefined;
}
export type OnBehalfOfClientAuthenticationMethod = "NO_CLIENT" | (string & {});
export interface OnBehalfOfAuthenticationConfig {
  clientAuthenticationMethod: OnBehalfOfClientAuthenticationMethod;
}
export interface OnBehalfOfTokenExchangeConfigType {
  grantType: OnBehalfOfTokenExchangeGrantTypeType;
  tokenExchangeGrantTypeConfig?: TokenExchangeGrantTypeConfigType | undefined;
  onBehalfOfAuthenticationConfig?: OnBehalfOfAuthenticationConfig | undefined;
}
export type RefreshBeforeExpirySeconds = number;
export interface TokenRefreshConfigType {
  refreshBeforeExpirySeconds: number;
}
export type ClientAuthenticationMethodType =
  | "CLIENT_SECRET_BASIC"
  | "CLIENT_SECRET_POST"
  | "AWS_IAM_ID_TOKEN_JWT"
  | "PRIVATE_KEY_JWT"
  | (string & {});
export interface KmsKeySourceType {
  kmsKeyArn: string;
}
export type PrivateKeySource = { kmsKeySource: KmsKeySourceType };
export type SigningAlgorithm = "RS256" | "PS256" | "ES256" | (string & {});
export type AdditionalClaimName = string;
export type AdditionalClaimValue = redacted.Redacted<string>;
export type AdditionalClaims = { [key: string]: redacted.Redacted<string> | undefined };
export interface PrivateKeyJwtConfig {
  privateKeySource?: PrivateKeySource | undefined;
  signingAlgorithm?: SigningAlgorithm | undefined;
  additionalHeaderClaims?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  additionalPayloadClaims?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export interface CustomOauth2ProviderConfigInput {
  oauthDiscovery: Oauth2Discovery;
  clientId?: string | undefined;
  clientSecret?: redacted.Redacted<string> | undefined;
  clientSecretConfig?: SecretReference | undefined;
  clientSecretSource?: SecretSourceType | undefined;
  onBehalfOfTokenExchangeConfig?: OnBehalfOfTokenExchangeConfigType | undefined;
  tokenRefreshConfig?: TokenRefreshConfigType | undefined;
  clientAuthenticationMethod?: ClientAuthenticationMethodType | undefined;
  privateKeyJwtConfig?: PrivateKeyJwtConfig | undefined;
  privateEndpoint?: PrivateEndpoint | undefined;
  privateEndpointOverrides?: PrivateEndpointOverride[] | undefined;
  certificateConfigurations?: CertificateConfiguration[] | undefined;
}
export type ClientIdType = string;
export interface GoogleOauth2ProviderConfigInput {
  clientId: string;
  clientSecret?: redacted.Redacted<string> | undefined;
  clientSecretConfig?: SecretReference | undefined;
  clientSecretSource?: SecretSourceType | undefined;
}
export interface GithubOauth2ProviderConfigInput {
  clientId: string;
  clientSecret?: redacted.Redacted<string> | undefined;
  clientSecretConfig?: SecretReference | undefined;
  clientSecretSource?: SecretSourceType | undefined;
}
export interface SlackOauth2ProviderConfigInput {
  clientId: string;
  clientSecret?: redacted.Redacted<string> | undefined;
  clientSecretConfig?: SecretReference | undefined;
  clientSecretSource?: SecretSourceType | undefined;
}
export interface SalesforceOauth2ProviderConfigInput {
  clientId: string;
  clientSecret?: redacted.Redacted<string> | undefined;
  clientSecretConfig?: SecretReference | undefined;
  clientSecretSource?: SecretSourceType | undefined;
}
export type TenantIdType = string;
export interface MicrosoftOauth2ProviderConfigInput {
  clientId: string;
  clientSecret?: redacted.Redacted<string> | undefined;
  clientSecretConfig?: SecretReference | undefined;
  clientSecretSource?: SecretSourceType | undefined;
  tenantId?: string | undefined;
}
export interface AtlassianOauth2ProviderConfigInput {
  clientId: string;
  clientSecret?: redacted.Redacted<string> | undefined;
  clientSecretConfig?: SecretReference | undefined;
  clientSecretSource?: SecretSourceType | undefined;
}
export interface LinkedinOauth2ProviderConfigInput {
  clientId: string;
  clientSecret?: redacted.Redacted<string> | undefined;
  clientSecretConfig?: SecretReference | undefined;
  clientSecretSource?: SecretSourceType | undefined;
}
export interface IncludedOauth2ProviderConfigInput {
  clientId: string;
  clientSecret?: redacted.Redacted<string> | undefined;
  clientSecretConfig?: SecretReference | undefined;
  clientSecretSource?: SecretSourceType | undefined;
  issuer?: string | undefined;
  authorizationEndpoint?: string | undefined;
  tokenEndpoint?: string | undefined;
}
export type Oauth2ProviderConfigInput =
  | {
      customOauth2ProviderConfig: CustomOauth2ProviderConfigInput;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig: GoogleOauth2ProviderConfigInput;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig: GithubOauth2ProviderConfigInput;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig: SlackOauth2ProviderConfigInput;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig: SalesforceOauth2ProviderConfigInput;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig: MicrosoftOauth2ProviderConfigInput;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig: AtlassianOauth2ProviderConfigInput;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig: LinkedinOauth2ProviderConfigInput;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig: IncludedOauth2ProviderConfigInput;
    };
export interface CreateOauth2CredentialProviderRequest {
  name: string;
  credentialProviderVendor: CredentialProviderVendorType;
  oauth2ProviderConfigInput: Oauth2ProviderConfigInput;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type CredentialProviderArnType = string;
export interface CustomOauth2ProviderConfigOutput {
  oauthDiscovery: Oauth2Discovery;
  clientId?: string | undefined;
  onBehalfOfTokenExchangeConfig?: OnBehalfOfTokenExchangeConfigType | undefined;
  tokenRefreshConfig?: TokenRefreshConfigType | undefined;
  clientAuthenticationMethod?: ClientAuthenticationMethodType | undefined;
  privateEndpoint?: PrivateEndpoint | undefined;
  privateEndpointOverrides?: PrivateEndpointOverride[] | undefined;
  certificateConfigurations?: CertificateConfiguration[] | undefined;
  privateKeyJwtConfig?: PrivateKeyJwtConfig | undefined;
}
export interface GoogleOauth2ProviderConfigOutput {
  oauthDiscovery: Oauth2Discovery;
  clientId?: string | undefined;
}
export interface GithubOauth2ProviderConfigOutput {
  oauthDiscovery: Oauth2Discovery;
  clientId?: string | undefined;
}
export interface SlackOauth2ProviderConfigOutput {
  oauthDiscovery: Oauth2Discovery;
  clientId?: string | undefined;
}
export interface SalesforceOauth2ProviderConfigOutput {
  oauthDiscovery: Oauth2Discovery;
  clientId?: string | undefined;
}
export interface MicrosoftOauth2ProviderConfigOutput {
  oauthDiscovery: Oauth2Discovery;
  clientId?: string | undefined;
}
export interface AtlassianOauth2ProviderConfigOutput {
  oauthDiscovery: Oauth2Discovery;
  clientId?: string | undefined;
}
export interface LinkedinOauth2ProviderConfigOutput {
  oauthDiscovery: Oauth2Discovery;
  clientId?: string | undefined;
}
export interface IncludedOauth2ProviderConfigOutput {
  oauthDiscovery: Oauth2Discovery;
  clientId?: string | undefined;
}
export type Oauth2ProviderConfigOutput =
  | {
      customOauth2ProviderConfig: CustomOauth2ProviderConfigOutput;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig: GoogleOauth2ProviderConfigOutput;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig: GithubOauth2ProviderConfigOutput;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig: SlackOauth2ProviderConfigOutput;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig: SalesforceOauth2ProviderConfigOutput;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig: MicrosoftOauth2ProviderConfigOutput;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig: AtlassianOauth2ProviderConfigOutput;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig: LinkedinOauth2ProviderConfigOutput;
      includedOauth2ProviderConfig?: undefined;
    }
  | {
      customOauth2ProviderConfig?: undefined;
      googleOauth2ProviderConfig?: undefined;
      githubOauth2ProviderConfig?: undefined;
      slackOauth2ProviderConfig?: undefined;
      salesforceOauth2ProviderConfig?: undefined;
      microsoftOauth2ProviderConfig?: undefined;
      atlassianOauth2ProviderConfig?: undefined;
      linkedinOauth2ProviderConfig?: undefined;
      includedOauth2ProviderConfig: IncludedOauth2ProviderConfigOutput;
    };
export type Status =
  | "CREATING"
  | "CREATE_FAILED"
  | "UPDATING"
  | "UPDATE_FAILED"
  | "READY"
  | "DELETING"
  | "DELETE_FAILED"
  | (string & {});
export interface CreateOauth2CredentialProviderResponse {
  clientSecretArn: Secret;
  clientSecretJsonKey?: string | undefined;
  clientSecretSource?: SecretSourceType | undefined;
  name: string;
  credentialProviderArn: string;
  callbackUrl?: string | undefined;
  oauth2ProviderConfigOutput?: Oauth2ProviderConfigOutput | undefined;
  status?: Status | undefined;
}
export type EvaluationConfigName = string;
export type EvaluationConfigDescription = redacted.Redacted<string>;
export type SamplingPercentage = number;
export interface SamplingConfig {
  samplingPercentage: number;
}
export type FilterOperator =
  | "Equals"
  | "NotEquals"
  | "GreaterThan"
  | "LessThan"
  | "GreaterThanOrEqual"
  | "LessThanOrEqual"
  | "Contains"
  | "NotContains"
  | (string & {});
export type FilterValue =
  | { stringValue: string; doubleValue?: undefined; booleanValue?: undefined }
  | { stringValue?: undefined; doubleValue: number; booleanValue?: undefined }
  | { stringValue?: undefined; doubleValue?: undefined; booleanValue: boolean };
export interface Filter {
  key: string;
  operator: FilterOperator;
  value: FilterValue;
}
export type FilterList = Filter[];
export interface SessionConfig {
  sessionTimeoutMinutes: number;
}
export interface Rule {
  samplingConfig: SamplingConfig;
  filters?: Filter[] | undefined;
  sessionConfig?: SessionConfig | undefined;
}
export type LogGroupName = string;
export type LogGroupNamesList = string[];
export type LogGroupNamePrefix = string;
export type LogGroupNamePrefixList = string[];
export type ServiceName = string;
export type ServiceNamesList = string[];
export interface CloudWatchLogsInputConfig {
  logGroupNames?: string[] | undefined;
  logGroupNamePrefixes?: string[] | undefined;
  serviceNames: string[];
}
export type DataSourceConfig = { cloudWatchLogs: CloudWatchLogsInputConfig };
export type EvaluatorReference = { evaluatorId: string };
export type EvaluatorList = EvaluatorReference[];
export type InsightId = string;
export interface Insight {
  insightId: string;
}
export type InsightList = Insight[];
export type ClusteringFrequency = "DAILY" | "WEEKLY" | "MONTHLY" | (string & {});
export type ClusteringFrequencyList = ClusteringFrequency[];
export interface ClusteringConfig {
  frequencies: ClusteringFrequency[];
}
export type OptionalLogGroupName = string;
export type MetricsNamespace = string;
export type ResultDestination = "DEDICATED_LOG_GROUP" | "SOURCE_LOG_GROUP" | (string & {});
export interface CloudWatchOutputConfig {
  logGroupName?: string | undefined;
  metricsNamespace?: string | undefined;
  resultDestination?: ResultDestination | undefined;
}
export interface OutputConfig {
  cloudWatchConfig: CloudWatchOutputConfig;
}
export interface CreateOnlineEvaluationConfigRequest {
  clientToken?: string | undefined;
  onlineEvaluationConfigName: string;
  description?: redacted.Redacted<string> | undefined;
  rule: Rule;
  dataSourceConfig: DataSourceConfig;
  evaluators?: EvaluatorReference[] | undefined;
  insights?: Insight[] | undefined;
  clusteringConfig?: ClusteringConfig | undefined;
  outputConfig?: OutputConfig | undefined;
  evaluationExecutionRoleArn: string;
  enableOnCreate: boolean;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type OnlineEvaluationConfigArn = string;
export type OnlineEvaluationConfigId = string;
export type OnlineEvaluationConfigStatus =
  | "ACTIVE"
  | "CREATING"
  | "CREATE_FAILED"
  | "UPDATING"
  | "UPDATE_FAILED"
  | "DELETING"
  | "ERROR"
  | (string & {});
export type OnlineEvaluationExecutionStatus = "ENABLED" | "DISABLED" | (string & {});
export interface CreateOnlineEvaluationConfigResponse {
  onlineEvaluationConfigArn: string;
  onlineEvaluationConfigId: string;
  createdAt: Date;
  outputConfig?: OutputConfig | undefined;
  status: OnlineEvaluationConfigStatus;
  executionStatus: OnlineEvaluationExecutionStatus;
  failureReason?: string | undefined;
}
export type PaymentManagerId = string;
export type PaymentConnectorName = string;
export type PaymentsDescription = string;
export type PaymentConnectorType =
  | "CoinbaseCDP"
  | "StripePrivy"
  | "Stripe"
  | "PayPal"
  | "AmazonPay"
  | "AwsBilling"
  | (string & {});
export type PaymentCredentialProviderArn = string;
export interface PaymentCredentialProviderConfiguration {
  credentialProviderArn: string;
}
export interface AwsBillingConnectorConfiguration {
  iamRoleArn: string;
}
export type CredentialsProviderConfiguration =
  | {
      coinbaseCDP: PaymentCredentialProviderConfiguration;
      stripePrivy?: undefined;
      stripe?: undefined;
      payPal?: undefined;
      amazonPay?: undefined;
      awsBilling?: undefined;
    }
  | {
      coinbaseCDP?: undefined;
      stripePrivy: PaymentCredentialProviderConfiguration;
      stripe?: undefined;
      payPal?: undefined;
      amazonPay?: undefined;
      awsBilling?: undefined;
    }
  | {
      coinbaseCDP?: undefined;
      stripePrivy?: undefined;
      stripe: PaymentCredentialProviderConfiguration;
      payPal?: undefined;
      amazonPay?: undefined;
      awsBilling?: undefined;
    }
  | {
      coinbaseCDP?: undefined;
      stripePrivy?: undefined;
      stripe?: undefined;
      payPal: PaymentCredentialProviderConfiguration;
      amazonPay?: undefined;
      awsBilling?: undefined;
    }
  | {
      coinbaseCDP?: undefined;
      stripePrivy?: undefined;
      stripe?: undefined;
      payPal?: undefined;
      amazonPay: PaymentCredentialProviderConfiguration;
      awsBilling?: undefined;
    }
  | {
      coinbaseCDP?: undefined;
      stripePrivy?: undefined;
      stripe?: undefined;
      payPal?: undefined;
      amazonPay?: undefined;
      awsBilling: AwsBillingConnectorConfiguration;
    };
export type CredentialsProviderConfigurations = CredentialsProviderConfiguration[];
export type PaymentConnectorProvisionMode = "MANUAL" | "QUICK_CREATE" | (string & {});
export interface CreatePaymentConnectorRequest {
  paymentManagerId: string;
  name: string;
  description?: string | undefined;
  type: PaymentConnectorType;
  credentialProviderConfigurations?: CredentialsProviderConfiguration[] | undefined;
  provisionMode?: PaymentConnectorProvisionMode | undefined;
  clientToken?: string | undefined;
}
export type PaymentConnectorId = string;
export type PaymentConnectorStatus =
  | "CREATING"
  | "UPDATING"
  | "DELETING"
  | "READY"
  | "CREATE_FAILED"
  | "UPDATE_FAILED"
  | "DELETE_FAILED"
  | "AWS_MARKETPLACE_SUBSCRIPTION_REQUIRED"
  | "PENDING_AUTHENTICATION"
  | "PROVISIONING"
  | "AUTHENTICATION_EXPIRED"
  | "AUTHENTICATION_FAILED"
  | (string & {});
export type PaymentConnectorAuthorizationUrl = string;
export interface CreatePaymentConnectorResponse {
  paymentConnectorId: string;
  paymentManagerId: string;
  name: string;
  type: PaymentConnectorType;
  credentialProviderConfigurations: CredentialsProviderConfiguration[];
  createdAt: Date;
  status: PaymentConnectorStatus;
  authorizationUrl?: string | undefined;
}
export type PaymentCredentialProviderVendorType =
  | "CoinbaseCDP"
  | "StripePrivy"
  | "Stripe"
  | "PayPal"
  | "AmazonPay"
  | (string & {});
export type CoinbaseCdpApiKeyIdType = string;
export type DefaultCoinbaseCdpApiKeySecretType = redacted.Redacted<string>;
export type DefaultCoinbaseCdpWalletSecretType = redacted.Redacted<string>;
export interface CoinbaseCdpConfigurationInput {
  apiKeyId: string;
  apiKeySecret?: redacted.Redacted<string> | undefined;
  apiKeySecretSource?: SecretSourceType | undefined;
  apiKeySecretConfig?: SecretReference | undefined;
  walletSecret?: redacted.Redacted<string> | undefined;
  walletSecretSource?: SecretSourceType | undefined;
  walletSecretConfig?: SecretReference | undefined;
}
export type StripePrivyAppIdType = string;
export type DefaultStripePrivyAppSecretType = redacted.Redacted<string>;
export type DefaultStripePrivyAuthorizationPrivateKeyType = redacted.Redacted<string>;
export type StripePrivyAuthorizationIdType = string;
export interface StripePrivyConfigurationInput {
  appId: string;
  appSecret?: redacted.Redacted<string> | undefined;
  appSecretSource?: SecretSourceType | undefined;
  appSecretConfig?: SecretReference | undefined;
  authorizationPrivateKey?: redacted.Redacted<string> | undefined;
  authorizationPrivateKeySource?: SecretSourceType | undefined;
  authorizationPrivateKeyConfig?: SecretReference | undefined;
  authorizationId: string;
}
export type DefaultStripeRestrictedKeyType = redacted.Redacted<string>;
export type StripePublishableKeyType = string;
export interface StripeConfigurationInput {
  restrictedKey?: redacted.Redacted<string> | undefined;
  restrictedKeySource?: SecretSourceType | undefined;
  restrictedKeyConfig?: SecretReference | undefined;
  publishableKey?: string | undefined;
}
export type PayPalClientIdType = string;
export type DefaultPayPalClientSecretType = redacted.Redacted<string>;
export type PayPalEnvironmentType = "LIVE" | "SANDBOX" | (string & {});
export interface PayPalConfigurationInput {
  clientId: string;
  clientSecret?: redacted.Redacted<string> | undefined;
  clientSecretSource?: SecretSourceType | undefined;
  clientSecretConfig?: SecretReference | undefined;
  environment: PayPalEnvironmentType;
}
export type AmazonPayMerchantIdType = string;
export type AmazonPayStoreIdType = string;
export type DefaultAmazonPayAuthorizationTokenType = redacted.Redacted<string>;
export type AmazonPayEnvironmentType = "LIVE" | "SANDBOX" | (string & {});
export type AmazonPayRegionType = "NA" | "EU" | (string & {});
export interface AmazonPayConfigurationInput {
  merchantId: string;
  storeId: string;
  authorizationToken?: redacted.Redacted<string> | undefined;
  authorizationTokenSource?: SecretSourceType | undefined;
  authorizationTokenConfig?: SecretReference | undefined;
  environment: AmazonPayEnvironmentType;
  amazonPayRegion: AmazonPayRegionType;
}
export type PaymentProviderConfigurationInput =
  | {
      coinbaseCdpConfiguration: CoinbaseCdpConfigurationInput;
      stripePrivyConfiguration?: undefined;
      stripeConfiguration?: undefined;
      payPalConfiguration?: undefined;
      amazonPayConfiguration?: undefined;
    }
  | {
      coinbaseCdpConfiguration?: undefined;
      stripePrivyConfiguration: StripePrivyConfigurationInput;
      stripeConfiguration?: undefined;
      payPalConfiguration?: undefined;
      amazonPayConfiguration?: undefined;
    }
  | {
      coinbaseCdpConfiguration?: undefined;
      stripePrivyConfiguration?: undefined;
      stripeConfiguration: StripeConfigurationInput;
      payPalConfiguration?: undefined;
      amazonPayConfiguration?: undefined;
    }
  | {
      coinbaseCdpConfiguration?: undefined;
      stripePrivyConfiguration?: undefined;
      stripeConfiguration?: undefined;
      payPalConfiguration: PayPalConfigurationInput;
      amazonPayConfiguration?: undefined;
    }
  | {
      coinbaseCdpConfiguration?: undefined;
      stripePrivyConfiguration?: undefined;
      stripeConfiguration?: undefined;
      payPalConfiguration?: undefined;
      amazonPayConfiguration: AmazonPayConfigurationInput;
    };
export interface CreatePaymentCredentialProviderRequest {
  name: string;
  credentialProviderVendor: PaymentCredentialProviderVendorType;
  providerConfigurationInput: PaymentProviderConfigurationInput;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type PaymentCredentialProviderArnType = string;
export interface CoinbaseCdpConfigurationOutput {
  apiKeyId: string;
  apiKeySecretArn: Secret;
  apiKeySecretJsonKey?: string | undefined;
  apiKeySecretSource?: SecretSourceType | undefined;
  walletSecretArn: Secret;
  walletSecretJsonKey?: string | undefined;
  walletSecretSource?: SecretSourceType | undefined;
}
export interface StripePrivyConfigurationOutput {
  appId: string;
  appSecretArn: Secret;
  appSecretJsonKey?: string | undefined;
  appSecretSource?: SecretSourceType | undefined;
  authorizationPrivateKeyArn: Secret;
  authorizationPrivateKeyJsonKey?: string | undefined;
  authorizationPrivateKeySource?: SecretSourceType | undefined;
  authorizationId: string;
}
export type StripeConnectedAccountIdType = string;
export interface StripeConfigurationOutput {
  restrictedKeyArn: Secret;
  restrictedKeyJsonKey?: string | undefined;
  restrictedKeySource?: SecretSourceType | undefined;
  connectedAccountId?: string | undefined;
  publishableKey?: string | undefined;
}
export interface PayPalConfigurationOutput {
  clientId: string;
  clientSecretArn: Secret;
  clientSecretJsonKey?: string | undefined;
  clientSecretSource?: SecretSourceType | undefined;
  environment: PayPalEnvironmentType;
}
export interface AmazonPayConfigurationOutput {
  merchantId: string;
  storeId: string;
  authorizationTokenArn: Secret;
  authorizationTokenJsonKey?: string | undefined;
  authorizationTokenSource?: SecretSourceType | undefined;
  environment: AmazonPayEnvironmentType;
  amazonPayRegion?: AmazonPayRegionType | undefined;
}
export type PaymentProviderConfigurationOutput =
  | {
      coinbaseCdpConfiguration: CoinbaseCdpConfigurationOutput;
      stripePrivyConfiguration?: undefined;
      stripeConfiguration?: undefined;
      payPalConfiguration?: undefined;
      amazonPayConfiguration?: undefined;
    }
  | {
      coinbaseCdpConfiguration?: undefined;
      stripePrivyConfiguration: StripePrivyConfigurationOutput;
      stripeConfiguration?: undefined;
      payPalConfiguration?: undefined;
      amazonPayConfiguration?: undefined;
    }
  | {
      coinbaseCdpConfiguration?: undefined;
      stripePrivyConfiguration?: undefined;
      stripeConfiguration: StripeConfigurationOutput;
      payPalConfiguration?: undefined;
      amazonPayConfiguration?: undefined;
    }
  | {
      coinbaseCdpConfiguration?: undefined;
      stripePrivyConfiguration?: undefined;
      stripeConfiguration?: undefined;
      payPalConfiguration: PayPalConfigurationOutput;
      amazonPayConfiguration?: undefined;
    }
  | {
      coinbaseCdpConfiguration?: undefined;
      stripePrivyConfiguration?: undefined;
      stripeConfiguration?: undefined;
      payPalConfiguration?: undefined;
      amazonPayConfiguration: AmazonPayConfigurationOutput;
    };
export interface CreatePaymentCredentialProviderResponse {
  name: string;
  credentialProviderVendor: PaymentCredentialProviderVendorType;
  credentialProviderArn: string;
  providerConfigurationOutput: PaymentProviderConfigurationOutput;
}
export type PaymentManagerName = string;
export type PaymentsAuthorizerType = "CUSTOM_JWT" | "AWS_IAM" | (string & {});
export interface CreatePaymentManagerRequest {
  name: string;
  description?: string | undefined;
  authorizerType: PaymentsAuthorizerType;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  roleArn: string;
  clientToken?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  kmsKeyArn?: string | undefined;
}
export type PaymentManagerArn = string;
export type PaymentManagerStatus =
  | "CREATING"
  | "UPDATING"
  | "DELETING"
  | "READY"
  | "CREATE_FAILED"
  | "UPDATE_FAILED"
  | "DELETE_FAILED"
  | (string & {});
export interface CreatePaymentManagerResponse {
  paymentManagerArn: string;
  paymentManagerId: string;
  name: string;
  authorizerType: PaymentsAuthorizerType;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  roleArn: string;
  workloadIdentityDetails?: WorkloadIdentityDetails | undefined;
  createdAt: Date;
  status: PaymentManagerStatus;
  tags?: { [key: string]: string | undefined } | undefined;
  kmsKeyArn?: string | undefined;
}
export type PolicyName = string;
export type Statement = string;
export interface CedarPolicy {
  statement: string;
}
export type ResourceId = string;
export interface PolicyGenerationDetails {
  policyGenerationId: string;
  policyGenerationAssetId: string;
}
export interface PolicyStatement {
  statement: string;
}
export type PolicyDefinition =
  | { cedar: CedarPolicy; policyGeneration?: undefined; policy?: undefined }
  | { cedar?: undefined; policyGeneration: PolicyGenerationDetails; policy?: undefined }
  | { cedar?: undefined; policyGeneration?: undefined; policy: PolicyStatement };
export type PolicyValidationMode = "FAIL_ON_ANY_FINDINGS" | "IGNORE_ALL_FINDINGS" | (string & {});
export type EnforcementMode = "ACTIVE" | "LOG_ONLY" | (string & {});
export interface CreatePolicyRequest {
  name: string;
  definition: PolicyDefinition;
  description?: redacted.Redacted<string> | undefined;
  validationMode?: PolicyValidationMode | undefined;
  enforcementMode?: EnforcementMode | undefined;
  policyEngineId: string;
  clientToken?: string | undefined;
}
export type PolicyArn = string;
export type PolicyStatus =
  | "CREATING"
  | "ACTIVE"
  | "UPDATING"
  | "DELETING"
  | "CREATE_FAILED"
  | "UPDATE_FAILED"
  | "DELETE_FAILED"
  | (string & {});
export type PolicyStatusReasons = string[];
export interface CreatePolicyResponse {
  policyId: string;
  name: string;
  policyEngineId: string;
  createdAt: Date;
  updatedAt: Date;
  policyArn: string;
  status: PolicyStatus;
  enforcementMode?: EnforcementMode | undefined;
  definition: PolicyDefinition;
  description?: redacted.Redacted<string> | undefined;
  statusReasons: string[];
}
export type PolicyEngineName = string;
export type PolicyInformationProviderTemplateId = string;
export interface PolicyInformationProviderApiKeyCredentialProvider {
  arn: string;
}
export interface PolicyInformationProviderIamCredentials {}
export type PolicyInformationProviderCredentialProvider =
  | { apiKey: PolicyInformationProviderApiKeyCredentialProvider; iam?: undefined }
  | { apiKey?: undefined; iam: PolicyInformationProviderIamCredentials };
export type PolicyInformationProviderUrl = string;
export interface CreatePolicyInformationProviderConfiguration {
  credentialProvider: PolicyInformationProviderCredentialProvider;
  url?: string | undefined;
}
export type CreatePolicyInformationProviderConfigurations = {
  [key: string]: CreatePolicyInformationProviderConfiguration | undefined;
};
export interface CreatePolicyEngineRequest {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  clientToken?: string | undefined;
  encryptionKeyArn?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  policyInformationProviderConfiguration?:
    | { [key: string]: CreatePolicyInformationProviderConfiguration | undefined }
    | undefined;
}
export type PolicyEngineArn = string;
export type PolicyEngineStatus =
  | "CREATING"
  | "ACTIVE"
  | "UPDATING"
  | "DELETING"
  | "CREATE_FAILED"
  | "UPDATE_FAILED"
  | "DELETE_FAILED"
  | (string & {});
export type PolicyInformationProviderSettingName = string;
export type PolicyInformationProviderSettings = { [key: string]: any | undefined };
export type PolicyInformationProviderCapabilityName = string;
export type PolicyInformationProviderParameterTypeName =
  | "string"
  | "integer"
  | "long"
  | "bool"
  | "decimal"
  | "set"
  | "record"
  | (string & {});
export type PolicyInformationProviderFields = {
  [key: string]: PolicyInformationProviderParameterType | undefined;
};
export type PolicyInformationProviderRequiredFields = string[];
export interface PolicyInformationProviderParameterType {
  parameterType: PolicyInformationProviderParameterTypeName;
  items?: PolicyInformationProviderParameterType | undefined;
  fields?: { [key: string]: PolicyInformationProviderParameterType | undefined } | undefined;
  required?: string[] | undefined;
}
export type PolicyInformationProviderParameterTypes = PolicyInformationProviderParameterType[];
export type PolicyInformationProviderMethodName = string;
export interface PolicyInformationProviderMethod {
  inputType: PolicyInformationProviderParameterType;
  argumentTypes: PolicyInformationProviderParameterType[];
  outputType: PolicyInformationProviderParameterType;
}
export type PolicyInformationProviderMethods = {
  [key: string]: PolicyInformationProviderMethod | undefined;
};
export interface PolicyInformationProviderCapability {
  argumentTypes: PolicyInformationProviderParameterType[];
  outputType: PolicyInformationProviderParameterType;
  availableMethods?: { [key: string]: PolicyInformationProviderMethod | undefined } | undefined;
}
export type PolicyInformationProviderCapabilities = {
  [key: string]: PolicyInformationProviderCapability | undefined;
};
export interface PolicyInformationProviderConfiguration {
  credentialProvider: PolicyInformationProviderCredentialProvider;
  url: string;
  settings: { [key: string]: any | undefined };
  providerCapabilities: { [key: string]: PolicyInformationProviderCapability | undefined };
}
export type PolicyInformationProviderConfigurations = {
  [key: string]: PolicyInformationProviderConfiguration | undefined;
};
export interface CreatePolicyEngineResponse {
  policyEngineId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  policyEngineArn: string;
  status: PolicyEngineStatus;
  encryptionKeyArn?: string | undefined;
  description?: redacted.Redacted<string> | undefined;
  statusReasons: string[];
  policyInformationProviderConfiguration?:
    | { [key: string]: PolicyInformationProviderConfiguration | undefined }
    | undefined;
}
export type RegistryName = string;
export type RegistryAuthorizerType = "CUSTOM_JWT" | "AWS_IAM" | (string & {});
export interface ApprovalConfiguration {
  autoApproval?: boolean | undefined;
}
export interface CreateRegistryRequest {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  authorizerType?: RegistryAuthorizerType | undefined;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  clientToken?: string | undefined;
  approvalConfiguration?: ApprovalConfiguration | undefined;
}
export type RegistryArn = string;
export interface CreateRegistryResponse {
  registryArn: string;
}
export type RegistryIdentifier = string;
export type RegistryRecordName = string;
export type DescriptorType = "MCP" | "A2A" | "CUSTOM" | "AGENT_SKILLS" | (string & {});
export type SchemaVersion = string;
export type InlineContent = string;
export interface ServerDefinition {
  schemaVersion?: string | undefined;
  inlineContent?: string | undefined;
}
export interface ToolsDefinition {
  protocolVersion?: string | undefined;
  inlineContent?: string | undefined;
}
export interface McpDescriptor {
  server?: ServerDefinition | undefined;
  tools?: ToolsDefinition | undefined;
}
export interface AgentCardDefinition {
  schemaVersion?: string | undefined;
  inlineContent?: string | undefined;
}
export interface A2aDescriptor {
  agentCard?: AgentCardDefinition | undefined;
}
export interface CustomDescriptor {
  inlineContent?: string | undefined;
}
export interface SkillMdDefinition {
  inlineContent?: string | undefined;
}
export interface SkillDefinition {
  schemaVersion?: string | undefined;
  inlineContent?: string | undefined;
}
export interface AgentSkillsDescriptor {
  skillMd?: SkillMdDefinition | undefined;
  skillDefinition?: SkillDefinition | undefined;
}
export interface Descriptors {
  mcp?: McpDescriptor | undefined;
  a2a?: A2aDescriptor | undefined;
  custom?: CustomDescriptor | undefined;
  agentSkills?: AgentSkillsDescriptor | undefined;
}
export type RegistryRecordVersion = string;
export type SynchronizationType = "URL" | (string & {});
export type McpServerUrl = string;
export type RegistryRecordCredentialProviderType = "OAUTH" | "IAM" | (string & {});
export type CredentialProviderArn = string;
export type RegistryRecordOAuthGrantType = "CLIENT_CREDENTIALS" | (string & {});
export type ScopeList = string[];
export type CustomParameterMap = { [key: string]: string | undefined };
export interface RegistryRecordOAuthCredentialProvider {
  providerArn: string;
  grantType?: RegistryRecordOAuthGrantType | undefined;
  scopes?: string[] | undefined;
  customParameters?: { [key: string]: string | undefined } | undefined;
}
export type IamRoleArn = string;
export type IamSigningServiceName = string;
export type IamSigningRegion = string;
export interface RegistryRecordIamCredentialProvider {
  roleArn?: string | undefined;
  service?: string | undefined;
  region?: string | undefined;
}
export type RegistryRecordCredentialProviderUnion =
  | {
      oauthCredentialProvider: RegistryRecordOAuthCredentialProvider;
      iamCredentialProvider?: undefined;
    }
  | {
      oauthCredentialProvider?: undefined;
      iamCredentialProvider: RegistryRecordIamCredentialProvider;
    };
export interface RegistryRecordCredentialProviderConfiguration {
  credentialProviderType: RegistryRecordCredentialProviderType;
  credentialProvider: RegistryRecordCredentialProviderUnion;
}
export type RegistryRecordCredentialProviderConfigurationList =
  RegistryRecordCredentialProviderConfiguration[];
export interface FromUrlSynchronizationConfiguration {
  url: string;
  credentialProviderConfigurations?: RegistryRecordCredentialProviderConfiguration[] | undefined;
}
export interface SynchronizationConfiguration {
  fromUrl?: FromUrlSynchronizationConfiguration | undefined;
}
export interface CreateRegistryRecordRequest {
  registryId: string;
  name: string;
  description?: redacted.Redacted<string> | undefined;
  descriptorType: DescriptorType;
  descriptors?: Descriptors | undefined;
  recordVersion?: string | undefined;
  synchronizationType?: SynchronizationType | undefined;
  synchronizationConfiguration?: SynchronizationConfiguration | undefined;
  clientToken?: string | undefined;
}
export type RegistryRecordArn = string;
export type RegistryRecordStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "DEPRECATED"
  | "CREATING"
  | "UPDATING"
  | "CREATE_FAILED"
  | "UPDATE_FAILED"
  | (string & {});
export interface CreateRegistryRecordResponse {
  recordArn: string;
  status: RegistryRecordStatus;
}
export type ResourceOauth2ReturnUrlType = string;
export type ResourceOauth2ReturnUrlListType = string[];
export interface CreateWorkloadIdentityRequest {
  name: string;
  allowedResourceOauth2ReturnUrls?: string[] | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type WorkloadIdentityArnType = string;
export interface CreateWorkloadIdentityResponse {
  name: string;
  workloadIdentityArn: string;
  allowedResourceOauth2ReturnUrls?: string[] | undefined;
}
export interface DeleteAgentRuntimeRequest {
  agentRuntimeId: string;
  agentRuntimeVersion?: string | undefined;
  clientToken?: string | undefined;
}
export interface DeleteAgentRuntimeResponse {
  status: AgentRuntimeStatus;
  agentRuntimeId?: string | undefined;
  agentRuntimeVersion?: string | undefined;
}
export interface DeleteAgentRuntimeEndpointRequest {
  agentRuntimeId: string;
  endpointName: redacted.Redacted<string>;
  clientToken?: string | undefined;
}
export interface DeleteAgentRuntimeEndpointResponse {
  status: AgentRuntimeEndpointStatus;
  agentRuntimeId?: string | undefined;
  endpointName?: redacted.Redacted<string> | undefined;
}
export interface DeleteApiKeyCredentialProviderRequest {
  name: string;
}
export interface DeleteApiKeyCredentialProviderResponse {}
export interface DeleteBrowserRequest {
  browserId: string;
  clientToken?: string | undefined;
}
export interface DeleteBrowserResponse {
  browserId: string;
  status: BrowserStatus;
  lastUpdatedAt: Date;
}
export interface DeleteBrowserProfileRequest {
  profileId: string;
  clientToken?: string | undefined;
}
export interface DeleteBrowserProfileResponse {
  profileId: string;
  profileArn: string;
  status: BrowserProfileStatus;
  lastUpdatedAt: Date;
  lastSavedAt?: Date | undefined;
}
export interface DeleteCapacityProviderInput {
  capacityProviderId: string;
  clientToken?: string | undefined;
}
export interface DeleteCapacityProviderOutput {
  capacityProviderId: string;
  status: CapacityProviderStatus;
}
export interface DeleteCodeInterpreterRequest {
  codeInterpreterId: string;
  clientToken?: string | undefined;
}
export interface DeleteCodeInterpreterResponse {
  codeInterpreterId: string;
  status: CodeInterpreterStatus;
  lastUpdatedAt: Date;
}
export interface DeleteConfigurationBundleRequest {
  bundleId: string;
}
export type ConfigurationBundleStatus =
  | "ACTIVE"
  | "CREATING"
  | "CREATE_FAILED"
  | "UPDATING"
  | "UPDATE_FAILED"
  | "DELETING"
  | "DELETE_FAILED"
  | (string & {});
export interface DeleteConfigurationBundleResponse {
  bundleArn: string;
  bundleId: string;
  status: ConfigurationBundleStatus;
}
export type ConsentPortalIdentifier = string;
export interface DeleteConsentPortalRequest {
  consentPortalIdentifier: string;
}
export interface DeleteConsentPortalResponse {}
export interface DeleteDatasetRequest {
  datasetId: string;
  datasetVersion?: string | undefined;
}
export interface DeleteDatasetResponse {
  datasetArn: string;
  datasetId: string;
  status: DatasetStatus;
  datasetVersion: string;
  updatedAt: Date;
}
export interface DeleteDatasetExamplesRequest {
  datasetId: string;
  clientToken?: string | undefined;
  exampleIds: string[];
}
export interface DeleteDatasetExamplesResponse {
  datasetArn: string;
  datasetId: string;
  status: DatasetStatus;
  deletedCount: number;
  updatedAt: Date;
}
export interface DeleteEvaluatorRequest {
  evaluatorId: string;
}
export type EvaluatorArn = string;
export interface DeleteEvaluatorResponse {
  evaluatorArn: string;
  evaluatorId: string;
  status: EvaluatorStatus;
}
export interface DeleteGatewayRequest {
  gatewayIdentifier: string;
}
export interface DeleteGatewayResponse {
  gatewayId: string;
  status: GatewayStatus;
  statusReasons?: string[] | undefined;
}
export interface DeleteGatewayRateLimitRequest {
  gatewayIdentifier: string;
  rateLimitId: string;
}
export interface DeleteGatewayRateLimitResponse {
  rateLimitId: string;
  status: GatewayRateLimitStatus;
}
export interface DeleteGatewayRuleRequest {
  gatewayIdentifier: string;
  ruleId: string;
}
export interface DeleteGatewayRuleResponse {
  ruleId: string;
  status: GatewayRuleStatus;
}
export interface DeleteGatewayTargetRequest {
  gatewayIdentifier: string;
  targetId: string;
}
export interface DeleteGatewayTargetResponse {
  gatewayArn: string;
  targetId: string;
  status: TargetStatus;
  statusReasons?: string[] | undefined;
}
export interface DeleteHarnessRequest {
  harnessId: string;
  clientToken?: string | undefined;
  deleteManagedMemory?: boolean | undefined;
}
export interface DeleteHarnessResponse {
  harness?: Harness | undefined;
}
export interface DeleteHarnessEndpointRequest {
  harnessId: string;
  endpointName: string;
  clientToken?: string | undefined;
}
export interface DeleteHarnessEndpointResponse {
  endpoint: HarnessEndpoint;
}
export interface DeleteMemoryInput {
  clientToken?: string | undefined;
  memoryId: string;
}
export interface DeleteMemoryOutput {
  memoryId: string;
  status?: MemoryStatus | undefined;
}
export interface DeleteOauth2CredentialProviderRequest {
  name: string;
}
export interface DeleteOauth2CredentialProviderResponse {}
export interface DeleteOnlineEvaluationConfigRequest {
  onlineEvaluationConfigId: string;
}
export interface DeleteOnlineEvaluationConfigResponse {
  onlineEvaluationConfigArn: string;
  onlineEvaluationConfigId: string;
  status: OnlineEvaluationConfigStatus;
}
export interface DeletePaymentConnectorRequest {
  paymentManagerId: string;
  paymentConnectorId: string;
  clientToken?: string | undefined;
}
export interface DeletePaymentConnectorResponse {
  status: PaymentConnectorStatus;
  paymentConnectorId?: string | undefined;
}
export interface DeletePaymentCredentialProviderRequest {
  name: string;
}
export interface DeletePaymentCredentialProviderResponse {}
export interface DeletePaymentManagerRequest {
  paymentManagerId: string;
  clientToken?: string | undefined;
}
export interface DeletePaymentManagerResponse {
  status: PaymentManagerStatus;
  paymentManagerId?: string | undefined;
}
export interface DeletePolicyRequest {
  policyEngineId: string;
  policyId: string;
}
export interface DeletePolicyResponse {
  policyId: string;
  name: string;
  policyEngineId: string;
  createdAt: Date;
  updatedAt: Date;
  policyArn: string;
  status: PolicyStatus;
  enforcementMode?: EnforcementMode | undefined;
  definition: PolicyDefinition;
  description?: redacted.Redacted<string> | undefined;
  statusReasons: string[];
}
export interface DeletePolicyEngineRequest {
  policyEngineId: string;
}
export interface DeletePolicyEngineResponse {
  policyEngineId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  policyEngineArn: string;
  status: PolicyEngineStatus;
  encryptionKeyArn?: string | undefined;
  description?: redacted.Redacted<string> | undefined;
  statusReasons: string[];
  policyInformationProviderConfiguration?:
    | { [key: string]: PolicyInformationProviderConfiguration | undefined }
    | undefined;
}
export interface DeleteRegistryRequest {
  registryId: string;
}
export type RegistryStatus =
  | "CREATING"
  | "READY"
  | "UPDATING"
  | "CREATE_FAILED"
  | "UPDATE_FAILED"
  | "DELETING"
  | "DELETE_FAILED"
  | (string & {});
export interface DeleteRegistryResponse {
  status: RegistryStatus;
}
export type RecordIdentifier = string;
export interface DeleteRegistryRecordRequest {
  registryId: string;
  recordId: string;
}
export interface DeleteRegistryRecordResponse {}
export interface DeleteResourcePolicyRequest {
  resourceArn: string;
}
export interface DeleteResourcePolicyResponse {}
export interface DeleteWorkloadIdentityRequest {
  name: string;
}
export interface DeleteWorkloadIdentityResponse {}
export type AgentInsightStoreId = string;
export interface GetAgentInsightStoreRequest {
  agentInsightStoreId: string;
}
export type AgentInsightStoreArn = string;
export type AgentInsightStoreStatus = "ACTIVE" | "UPDATING" | "INACTIVE" | "ERROR" | (string & {});
export type AgentInsightStoreEnablementStatus = "ENABLED" | "DISABLED" | (string & {});
export type AgentInsightStoreEncryptionMode =
  | "AWS_OWNED_KMS_KEY"
  | "CUSTOMER_MANAGED_KMS"
  | (string & {});
export interface AgentInsightStoreEncryptionConfiguration {
  mode: AgentInsightStoreEncryptionMode;
  kmsKeyArn?: string | undefined;
}
export type AgentInsightStoreFailureReason = redacted.Redacted<string>;
export interface GetAgentInsightStoreResponse {
  agentInsightStoreArn: string;
  agentInsightStoreId: string;
  status: AgentInsightStoreStatus;
  enablementStatus: AgentInsightStoreEnablementStatus;
  encryptionConfiguration: AgentInsightStoreEncryptionConfiguration;
  createdAt: Date;
  updatedAt: Date;
  failureReason?: redacted.Redacted<string> | undefined;
}
export interface GetAgentRuntimeRequest {
  agentRuntimeId: string;
  agentRuntimeVersion?: string | undefined;
}
export interface RuntimeMetadataConfiguration {
  requireMMDSV2: boolean;
}
export type AgentRuntimeQuarantineStatus =
  | "QUARANTINING"
  | "QUARANTINED"
  | "UNQUARANTINING"
  | (string & {});
export interface GetAgentRuntimeResponse {
  agentRuntimeArn: string;
  agentRuntimeName: string;
  agentRuntimeId: string;
  agentRuntimeVersion: string;
  createdAt: Date;
  lastUpdatedAt: Date;
  roleArn: string;
  networkConfiguration?: NetworkConfiguration | undefined;
  status: AgentRuntimeStatus;
  lifecycleConfiguration: LifecycleConfiguration;
  hooksConfiguration?: RuntimeHooksConfiguration | undefined;
  failureReason?: string | undefined;
  description?: redacted.Redacted<string> | undefined;
  workloadIdentityDetails?: WorkloadIdentityDetails | undefined;
  workloadIdentityTemplateArn?: string | undefined;
  agentRuntimeArtifact?: AgentRuntimeArtifact | undefined;
  protocolConfiguration?: ProtocolConfiguration | undefined;
  environmentVariables?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  requestHeaderConfiguration?: RequestHeaderConfiguration | undefined;
  metadataConfiguration?: RuntimeMetadataConfiguration | undefined;
  filesystemConfigurations?: FilesystemConfiguration[] | undefined;
  capacityProviderConfiguration?:
    | (CapacityProviderConfiguration & { capacityProviderArn: CapacityProviderArn })
    | undefined;
  platformVersion?: string | undefined;
  allowedPorts?: AllowedPort[] | undefined;
  resourceConfigurations?: ResourceConfiguration[] | undefined;
  cpuConfigurations?: CpuConfiguration[] | undefined;
  quarantineStatus?: AgentRuntimeQuarantineStatus | undefined;
}
export interface GetAgentRuntimeEndpointRequest {
  agentRuntimeId: string;
  endpointName: redacted.Redacted<string>;
}
export type AgentRuntimeEndpointId = string;
export interface GetAgentRuntimeEndpointResponse {
  liveVersion?: string | undefined;
  targetVersion?: string | undefined;
  agentRuntimeEndpointArn: string;
  agentRuntimeArn: string;
  description?: string | undefined;
  status: AgentRuntimeEndpointStatus;
  createdAt: Date;
  lastUpdatedAt: Date;
  failureReason?: string | undefined;
  name: redacted.Redacted<string>;
  id: string;
  quarantineStatus?: AgentRuntimeQuarantineStatus | undefined;
}
export interface GetApiKeyCredentialProviderRequest {
  name: string;
}
export interface GetApiKeyCredentialProviderResponse {
  apiKeySecretArn: Secret;
  apiKeySecretJsonKey?: string | undefined;
  apiKeySecretSource?: SecretSourceType | undefined;
  name: string;
  credentialProviderArn: string;
  createdTime: Date;
  lastUpdatedTime: Date;
}
export interface GetBrowserRequest {
  browserId: string;
}
export interface BrowserSigningConfigOutput {
  enabled: boolean;
}
export interface GetBrowserResponse {
  browserId: string;
  browserArn: string;
  name: string;
  description?: redacted.Redacted<string> | undefined;
  executionRoleArn?: string | undefined;
  networkConfiguration: BrowserNetworkConfiguration;
  recording?: RecordingConfig | undefined;
  browserSigning?: BrowserSigningConfigOutput | undefined;
  enterprisePolicies?: BrowserEnterprisePolicy[] | undefined;
  certificates?: Certificate[] | undefined;
  filesystemConfigurations?: ToolsFileSystemConfiguration[] | undefined;
  status: BrowserStatus;
  failureReason?: string | undefined;
  createdAt: Date;
  lastUpdatedAt: Date;
}
export interface GetBrowserProfileRequest {
  profileId: string;
}
export type BrowserSessionId = string;
export interface GetBrowserProfileResponse {
  profileId: string;
  profileArn: string;
  name: string;
  description?: redacted.Redacted<string> | undefined;
  status: BrowserProfileStatus;
  createdAt: Date;
  lastUpdatedAt: Date;
  lastSavedAt?: Date | undefined;
  lastSavedBrowserSessionId?: string | undefined;
  lastSavedBrowserId?: string | undefined;
}
export interface GetCapacityProviderInput {
  capacityProviderId: string;
}
export type CapacityProviderStatusCode =
  | "VALIDATION_ERROR"
  | "QUOTA_EXCEEDED"
  | "THROTTLED"
  | "INTERNAL_SERVER_EXCEPTION"
  | (string & {});
export interface GetCapacityProviderOutput {
  capacityProviderId: string;
  capacityProviderArn: string;
  name: string;
  status: CapacityProviderStatus;
  description?: redacted.Redacted<string> | undefined;
  statusCode?: CapacityProviderStatusCode | undefined;
  statusReason?: string | undefined;
  permissionsConfiguration: PermissionsConfiguration;
  computeConfiguration: ComputeConfiguration;
  createdAt: Date;
  lastUpdatedAt: Date;
}
export interface GetCodeInterpreterRequest {
  codeInterpreterId: string;
}
export interface GetCodeInterpreterResponse {
  codeInterpreterId: string;
  codeInterpreterArn: string;
  name: string;
  description?: redacted.Redacted<string> | undefined;
  executionRoleArn?: string | undefined;
  networkConfiguration: CodeInterpreterNetworkConfiguration;
  status: CodeInterpreterStatus;
  certificates?: Certificate[] | undefined;
  filesystemConfigurations?: ToolsFileSystemConfiguration[] | undefined;
  failureReason?: string | undefined;
  createdAt: Date;
  lastUpdatedAt: Date;
}
export interface GetConfigurationBundleRequest {
  bundleId: string;
  branchName?: string | undefined;
}
export type ConfigurationBundleVersionList = string[];
export interface VersionLineageMetadata {
  parentVersionIds?: string[] | undefined;
  branchName?: string | undefined;
  createdBy?: VersionCreatedBySource | undefined;
  commitMessage?: string | undefined;
}
export interface GetConfigurationBundleResponse {
  bundleArn: string;
  bundleId: string;
  bundleName: string;
  description?: redacted.Redacted<string> | undefined;
  versionId: string;
  components: { [key: string]: ComponentConfiguration | undefined };
  lineageMetadata?: VersionLineageMetadata | undefined;
  createdAt: Date;
  updatedAt: Date;
  kmsKeyArn?: string | undefined;
}
export interface GetConfigurationBundleVersionRequest {
  bundleId: string;
  versionId: string;
}
export interface GetConfigurationBundleVersionResponse {
  bundleArn: string;
  bundleId: string;
  bundleName: string;
  description?: redacted.Redacted<string> | undefined;
  versionId: string;
  components: { [key: string]: ComponentConfiguration | undefined };
  lineageMetadata?: VersionLineageMetadata | undefined;
  createdAt: Date;
  versionCreatedAt: Date;
  kmsKeyArn?: string | undefined;
}
export interface GetConsentPortalRequest {
  consentPortalIdentifier: string;
}
export interface GetConsentPortalResponse {
  sources: ConsentPortalSource[];
  consentPortalArn: string;
  consentPortalId: string;
  createdAt: Date;
  description?: string | undefined;
  executionRoleArn: string;
  idpConfig: ConsentPortalIdpConfig;
  name: string;
  portalUrl?: string | undefined;
  status: ConsentPortalStatus;
  statusReason?: string | undefined;
  updatedAt: Date;
}
export interface GetDatasetRequest {
  datasetId: string;
  datasetVersion?: string | undefined;
}
export type DraftStatus = "MODIFIED" | "UNMODIFIED" | (string & {});
export interface ExampleCountByField {
  turns: number;
  input: number;
  actorProfile: number;
}
export type DownloadUrl = redacted.Redacted<string>;
export interface GetDatasetResponse {
  datasetArn: string;
  datasetId: string;
  datasetVersion: string;
  datasetName: string;
  description?: string | undefined;
  status: DatasetStatus;
  draftStatus?: DraftStatus | undefined;
  failureReason?: string | undefined;
  schemaType?: DatasetSchemaType | undefined;
  kmsKeyArn?: string | undefined;
  exampleCount: number;
  exampleCountByField?: ExampleCountByField | undefined;
  downloadUrl?: redacted.Redacted<string> | undefined;
  downloadUrlExpiresAt?: Date | undefined;
  createdAt: Date;
  updatedAt: Date;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type IncludedData = "ALL_DATA" | "METADATA_ONLY" | (string & {});
export interface GetEvaluatorRequest {
  evaluatorId: string;
  includedData?: IncludedData | undefined;
}
export type EvaluatorName = string;
export type EvaluatorType =
  | "Builtin"
  | "ThirdParty"
  | "Custom"
  | "CustomCode"
  | "CustomDerived"
  | (string & {});
export type Provider = "AWS" | "DeepEval" | "AutoEval" | "Custom" | (string & {});
export interface GetEvaluatorResponse {
  evaluatorArn: string;
  evaluatorId: string;
  evaluatorName: string;
  description?: redacted.Redacted<string> | undefined;
  evaluatorConfig: EvaluatorConfig;
  evaluatorType?: EvaluatorType | undefined;
  provider?: Provider | undefined;
  level: EvaluatorLevel;
  status: EvaluatorStatus;
  createdAt: Date;
  updatedAt: Date;
  lockedForModification?: boolean | undefined;
  kmsKeyArn?: string | undefined;
}
export interface GetGatewayRequest {
  gatewayIdentifier: string;
}
export interface GetGatewayResponse {
  gatewayArn: string;
  gatewayId: string;
  gatewayUrl?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
  status: GatewayStatus;
  statusReasons?: string[] | undefined;
  name: string;
  description?: redacted.Redacted<string> | undefined;
  roleArn?: string | undefined;
  protocolType?: GatewayProtocolType | undefined;
  protocolConfiguration?: GatewayProtocolConfiguration | undefined;
  authorizerType: AuthorizerType;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  kmsKeyArn?: string | undefined;
  customTransformConfiguration?: CustomTransformConfiguration | undefined;
  interceptorConfigurations?: GatewayInterceptorConfiguration[] | undefined;
  policyEngineConfiguration?: GatewayPolicyEngineConfiguration | undefined;
  workloadIdentityDetails?: WorkloadIdentityDetails | undefined;
  exceptionLevel?: ExceptionLevel | undefined;
  webAclArn?: string | undefined;
  wafConfiguration?: WafConfiguration | undefined;
  domainOverride?: DomainOverride | undefined;
  workloadIdentityTemplateArn?: string | undefined;
}
export interface GetGatewayRateLimitRequest {
  gatewayIdentifier: string;
  rateLimitId: string;
}
export interface GetGatewayRateLimitResponse {
  rateLimitId: string;
  gatewayIdentifier: string;
  description?: string | undefined;
  dimensionKeys: string[];
  entries: LimitEntry[];
  status: GatewayRateLimitStatus;
  createdAt: Date;
  updatedAt: Date;
}
export interface GetGatewayRuleRequest {
  gatewayIdentifier: string;
  ruleId: string;
}
export interface GetGatewayRuleResponse {
  ruleId: string;
  gatewayArn: string;
  priority: number;
  conditions?: Condition[] | undefined;
  actions: Action[];
  description?: string | undefined;
  createdAt: Date;
  status: GatewayRuleStatus;
  system?: SystemManagedBlock | undefined;
  updatedAt?: Date | undefined;
}
export interface GetGatewayTargetRequest {
  gatewayIdentifier: string;
  targetId: string;
}
export interface GetGatewayTargetResponse {
  gatewayArn: string;
  targetId: string;
  createdAt: Date;
  updatedAt: Date;
  status: TargetStatus;
  statusReasons?: string[] | undefined;
  name: redacted.Redacted<string>;
  description?: redacted.Redacted<string> | undefined;
  targetConfiguration: TargetConfiguration;
  credentialProviderConfigurations: CredentialProviderConfiguration[];
  lastSynchronizedAt?: Date | undefined;
  metadataConfiguration?: MetadataConfiguration | undefined;
  privateEndpoint?: PrivateEndpoint | undefined;
  privateEndpointManagedResources?: ManagedResourceDetails[] | undefined;
  authorizationData?: AuthorizationData | undefined;
  protocolType?: TargetProtocolType | undefined;
  certificateConfigurations?: CertificateConfiguration[] | undefined;
}
export interface GetHarnessRequest {
  harnessId: string;
  harnessVersion?: string | undefined;
}
export interface GetHarnessResponse {
  harness: Harness;
}
export interface GetHarnessEndpointRequest {
  harnessId: string;
  endpointName: string;
}
export interface GetHarnessEndpointResponse {
  endpoint: HarnessEndpoint;
}
export type MemoryView = "full" | "without_decryption" | (string & {});
export interface GetMemoryInput {
  memoryId: string;
  view?: MemoryView | undefined;
}
export interface GetMemoryOutput {
  memory: Memory;
}
export interface GetOauth2CredentialProviderRequest {
  name: string;
}
export interface GetOauth2CredentialProviderResponse {
  clientSecretArn: Secret;
  clientSecretJsonKey?: string | undefined;
  clientSecretSource?: SecretSourceType | undefined;
  name: string;
  credentialProviderArn: string;
  credentialProviderVendor: CredentialProviderVendorType;
  callbackUrl?: string | undefined;
  oauth2ProviderConfigOutput: Oauth2ProviderConfigOutput;
  createdTime: Date;
  lastUpdatedTime: Date;
  status?: Status | undefined;
  failureReason?: string | undefined;
}
export interface GetOnlineEvaluationConfigRequest {
  onlineEvaluationConfigId: string;
}
export interface GetOnlineEvaluationConfigResponse {
  onlineEvaluationConfigArn: string;
  onlineEvaluationConfigId: string;
  onlineEvaluationConfigName: string;
  description?: redacted.Redacted<string> | undefined;
  rule: Rule;
  dataSourceConfig: DataSourceConfig;
  evaluators?: EvaluatorReference[] | undefined;
  insights?: Insight[] | undefined;
  clusteringConfig?: ClusteringConfig | undefined;
  outputConfig?: OutputConfig | undefined;
  evaluationExecutionRoleArn?: string | undefined;
  status: OnlineEvaluationConfigStatus;
  executionStatus: OnlineEvaluationExecutionStatus;
  createdAt: Date;
  updatedAt: Date;
  failureReason?: string | undefined;
}
export interface GetPaymentConnectorRequest {
  paymentManagerId: string;
  paymentConnectorId: string;
}
export interface GetPaymentConnectorResponse {
  paymentConnectorId: string;
  name: string;
  description?: string | undefined;
  type: PaymentConnectorType;
  provisionMode?: PaymentConnectorProvisionMode | undefined;
  credentialProviderConfigurations: CredentialsProviderConfiguration[];
  createdAt: Date;
  lastUpdatedAt: Date;
  status: PaymentConnectorStatus;
  authorizationUrl?: string | undefined;
  credentialsUpdatedAt?: Date | undefined;
}
export interface GetPaymentCredentialProviderRequest {
  name: string;
}
export interface GetPaymentCredentialProviderResponse {
  name: string;
  credentialProviderArn: string;
  credentialProviderVendor: PaymentCredentialProviderVendorType;
  providerConfigurationOutput: PaymentProviderConfigurationOutput;
  createdTime: Date;
  lastUpdatedTime: Date;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface GetPaymentManagerRequest {
  paymentManagerId: string;
}
export interface GetPaymentManagerResponse {
  paymentManagerArn: string;
  paymentManagerId: string;
  name: string;
  description?: string | undefined;
  authorizerType: PaymentsAuthorizerType;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  roleArn: string;
  workloadIdentityDetails?: WorkloadIdentityDetails | undefined;
  createdAt: Date;
  lastUpdatedAt: Date;
  status: PaymentManagerStatus;
  tags?: { [key: string]: string | undefined } | undefined;
  kmsKeyArn?: string | undefined;
}
export interface GetPolicyRequest {
  policyEngineId: string;
  policyId: string;
}
export interface GetPolicyResponse {
  policyId: string;
  name: string;
  policyEngineId: string;
  createdAt: Date;
  updatedAt: Date;
  policyArn: string;
  status: PolicyStatus;
  enforcementMode?: EnforcementMode | undefined;
  definition: PolicyDefinition;
  description?: redacted.Redacted<string> | undefined;
  statusReasons: string[];
}
export interface GetPolicyEngineRequest {
  policyEngineId: string;
}
export interface GetPolicyEngineResponse {
  policyEngineId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  policyEngineArn: string;
  status: PolicyEngineStatus;
  encryptionKeyArn?: string | undefined;
  description?: redacted.Redacted<string> | undefined;
  statusReasons: string[];
  policyInformationProviderConfiguration?:
    | { [key: string]: PolicyInformationProviderConfiguration | undefined }
    | undefined;
}
export interface GetPolicyEngineSummaryRequest {
  policyEngineId: string;
}
export interface GetPolicyEngineSummaryResponse {
  policyEngineId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  policyEngineArn: string;
  status: PolicyEngineStatus;
  encryptionKeyArn?: string | undefined;
}
export interface GetPolicyGenerationRequest {
  policyGenerationId: string;
  policyEngineId: string;
}
export type PolicyGenerationName = string;
export type PolicyGenerationArn = string;
export type Resource = { arn: string };
export type PolicyGenerationStatus =
  | "GENERATING"
  | "GENERATED"
  | "GENERATE_FAILED"
  | "DELETE_FAILED"
  | (string & {});
export interface GetPolicyGenerationResponse {
  policyEngineId: string;
  policyGenerationId: string;
  name: string;
  policyGenerationArn: string;
  resource: Resource;
  createdAt: Date;
  updatedAt: Date;
  status: PolicyGenerationStatus;
  findings?: string | undefined;
  statusReasons: string[];
}
export interface GetPolicyGenerationSummaryRequest {
  policyGenerationId: string;
  policyEngineId: string;
}
export interface GetPolicyGenerationSummaryResponse {
  policyEngineId: string;
  policyGenerationId: string;
  name: string;
  policyGenerationArn: string;
  resource: Resource;
  createdAt: Date;
  updatedAt: Date;
  status: PolicyGenerationStatus;
  findings?: string | undefined;
}
export interface GetPolicySummaryRequest {
  policyEngineId: string;
  policyId: string;
}
export interface GetPolicySummaryResponse {
  policyId: string;
  name: string;
  policyEngineId: string;
  createdAt: Date;
  updatedAt: Date;
  policyArn: string;
  status: PolicyStatus;
  enforcementMode?: EnforcementMode | undefined;
}
export interface GetRegistryRequest {
  registryId: string;
}
export type RegistryId = string;
export interface GetRegistryResponse {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  registryId: string;
  registryArn: string;
  authorizerType?: RegistryAuthorizerType | undefined;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  approvalConfiguration?: ApprovalConfiguration | undefined;
  status: RegistryStatus;
  statusReason?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export interface GetRegistryRecordRequest {
  registryId: string;
  recordId: string;
}
export type RegistryRecordId = string;
export interface GetRegistryRecordResponse {
  registryArn: string;
  recordArn: string;
  recordId: string;
  name: string;
  description?: redacted.Redacted<string> | undefined;
  descriptorType: DescriptorType;
  descriptors: Descriptors;
  recordVersion?: string | undefined;
  status: RegistryRecordStatus;
  createdAt: Date;
  updatedAt: Date;
  statusReason?: string | undefined;
  synchronizationType?: SynchronizationType | undefined;
  synchronizationConfiguration?: SynchronizationConfiguration | undefined;
}
export interface GetResourcePolicyRequest {
  resourceArn: string;
}
export type ResourcePolicyBody = string;
export interface GetResourcePolicyResponse {
  policy?: string | undefined;
}
export type TokenVaultIdType = string;
export interface GetTokenVaultRequest {
  tokenVaultId?: string | undefined;
}
export type KeyType = "CustomerManagedKey" | "ServiceManagedKey" | (string & {});
export interface KmsConfiguration {
  keyType: KeyType;
  kmsKeyArn?: string | undefined;
}
export interface GetTokenVaultResponse {
  tokenVaultId: string;
  kmsConfiguration: KmsConfiguration;
  lastModifiedDate: Date;
}
export interface GetWorkloadIdentityRequest {
  name: string;
}
export interface GetWorkloadIdentityResponse {
  name: string;
  workloadIdentityArn: string;
  allowedResourceOauth2ReturnUrls?: string[] | undefined;
  createdTime: Date;
  lastUpdatedTime: Date;
}
export interface ListAgentInsightStoresRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface AgentInsightStoreSummary {
  agentInsightStoreArn: string;
  agentInsightStoreId: string;
  status: AgentInsightStoreStatus;
  enablementStatus: AgentInsightStoreEnablementStatus;
  encryptionConfiguration: AgentInsightStoreEncryptionConfiguration;
  createdAt: Date;
  updatedAt: Date;
}
export type AgentInsightStoreSummaryList = AgentInsightStoreSummary[];
export interface ListAgentInsightStoresResponse {
  agentInsightStores: AgentInsightStoreSummary[];
  nextToken?: string | undefined;
}
export type MaxResults = number;
export type NextToken = string;
export interface ListAgentRuntimeEndpointsRequest {
  agentRuntimeId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface AgentRuntimeEndpoint {
  name: redacted.Redacted<string>;
  liveVersion?: string | undefined;
  targetVersion?: string | undefined;
  agentRuntimeEndpointArn: string;
  agentRuntimeArn: string;
  status: AgentRuntimeEndpointStatus;
  id: string;
  description?: string | undefined;
  createdAt: Date;
  lastUpdatedAt: Date;
}
export type AgentRuntimeEndpoints = AgentRuntimeEndpoint[];
export interface ListAgentRuntimeEndpointsResponse {
  runtimeEndpoints: AgentRuntimeEndpoint[];
  nextToken?: string | undefined;
}
export interface ListAgentRuntimesRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface AgentRuntime {
  agentRuntimeArn: string;
  agentRuntimeId: string;
  agentRuntimeVersion: string;
  agentRuntimeName: string;
  description: redacted.Redacted<string>;
  lastUpdatedAt: Date;
  status: AgentRuntimeStatus;
}
export type AgentRuntimes = AgentRuntime[];
export interface ListAgentRuntimesResponse {
  agentRuntimes: AgentRuntime[];
  nextToken?: string | undefined;
}
export interface ListAgentRuntimeVersionsRequest {
  agentRuntimeId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ListAgentRuntimeVersionsResponse {
  agentRuntimes: AgentRuntime[];
  nextToken?: string | undefined;
}
export interface ListAgentRuntimeVersionsByCapacityProviderInput {
  capacityProviderId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface AgentRuntimeVersionSummary {
  agentRuntimeArn: string;
  agentRuntimeVersion: string;
  status: AgentRuntimeStatus;
}
export type AgentRuntimeVersionSummaryList = AgentRuntimeVersionSummary[];
export interface ListAgentRuntimeVersionsByCapacityProviderOutput {
  agentRuntimes: AgentRuntimeVersionSummary[];
  nextToken?: string | undefined;
}
export interface ListApiKeyCredentialProvidersRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface ApiKeyCredentialProviderItem {
  name: string;
  credentialProviderArn: string;
  createdTime: Date;
  lastUpdatedTime: Date;
}
export type ApiKeyCredentialProviders = ApiKeyCredentialProviderItem[];
export interface ListApiKeyCredentialProvidersResponse {
  credentialProviders: ApiKeyCredentialProviderItem[];
  nextToken?: string | undefined;
}
export interface ListBrowserProfilesRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  name?: string | undefined;
}
export interface BrowserProfileSummary {
  profileId: string;
  profileArn: string;
  name: string;
  description?: redacted.Redacted<string> | undefined;
  status: BrowserProfileStatus;
  createdAt: Date;
  lastUpdatedAt: Date;
  lastSavedAt?: Date | undefined;
  lastSavedBrowserSessionId?: string | undefined;
  lastSavedBrowserId?: string | undefined;
}
export type BrowserProfileSummaries = BrowserProfileSummary[];
export interface ListBrowserProfilesResponse {
  profileSummaries: BrowserProfileSummary[];
  nextToken?: string | undefined;
}
export type ResourceType = "SYSTEM" | "CUSTOM" | (string & {});
export interface ListBrowsersRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  type?: ResourceType | undefined;
}
export interface BrowserSummary {
  browserId: string;
  browserArn: string;
  name?: string | undefined;
  description?: redacted.Redacted<string> | undefined;
  status: BrowserStatus;
  createdAt: Date;
  lastUpdatedAt?: Date | undefined;
}
export type BrowserSummaries = BrowserSummary[];
export interface ListBrowsersResponse {
  browserSummaries: BrowserSummary[];
  nextToken?: string | undefined;
}
export interface ListCapacityProvidersInput {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface CapacityProviderSummary {
  capacityProviderId: string;
  capacityProviderArn: string;
  name: string;
  status: CapacityProviderStatus;
  lastUpdatedAt: Date;
}
export type CapacityProviderList = CapacityProviderSummary[];
export interface ListCapacityProvidersOutput {
  capacityProviders: CapacityProviderSummary[];
  nextToken?: string | undefined;
}
export interface ListCodeInterpretersRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  type?: ResourceType | undefined;
}
export interface CodeInterpreterSummary {
  codeInterpreterId: string;
  codeInterpreterArn: string;
  name?: string | undefined;
  description?: redacted.Redacted<string> | undefined;
  status: CodeInterpreterStatus;
  createdAt: Date;
  lastUpdatedAt?: Date | undefined;
}
export type CodeInterpreterSummaries = CodeInterpreterSummary[];
export interface ListCodeInterpretersResponse {
  codeInterpreterSummaries: CodeInterpreterSummary[];
  nextToken?: string | undefined;
}
export interface ListConfigurationBundlesRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface ConfigurationBundleSummary {
  bundleArn: string;
  bundleId: string;
  bundleName: string;
  description?: redacted.Redacted<string> | undefined;
  createdAt?: Date | undefined;
}
export type ConfigurationBundleSummaryList = ConfigurationBundleSummary[];
export interface ListConfigurationBundlesResponse {
  bundles: ConfigurationBundleSummary[];
  nextToken?: string | undefined;
}
export interface VersionFilter {
  branchName?: string | undefined;
  createdByName?: string | undefined;
  latestPerBranch?: boolean | undefined;
}
export interface ListConfigurationBundleVersionsRequest {
  bundleId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  filter?: VersionFilter | undefined;
}
export interface ConfigurationBundleVersionSummary {
  bundleArn: string;
  bundleId: string;
  versionId: string;
  lineageMetadata?: VersionLineageMetadata | undefined;
  versionCreatedAt: Date;
}
export type ConfigurationBundleVersionSummaryList = ConfigurationBundleVersionSummary[];
export interface ListConfigurationBundleVersionsResponse {
  versions: ConfigurationBundleVersionSummary[];
  nextToken?: string | undefined;
}
export interface ListConsentPortalsRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ConsentPortalSummary {
  sources: ConsentPortalSource[];
  consentPortalArn: string;
  consentPortalId: string;
  createdAt: Date;
  description?: string | undefined;
  name: string;
  portalUrl?: string | undefined;
  status: ConsentPortalStatus;
  updatedAt: Date;
}
export type ConsentPortalSummaries = ConsentPortalSummary[];
export interface ListConsentPortalsResponse {
  consentPortals: ConsentPortalSummary[];
  nextToken?: string | undefined;
}
export type DatasetGenerationId = string;
export type DatasetGenerationIdList = string[];
export type ExampleField = "TURNS" | "INPUT" | "ACTOR_PROFILE" | (string & {});
export type ExampleFieldList = ExampleField[];
export interface ExampleFieldCondition {
  anyOf?: ExampleField[] | undefined;
}
export type ExampleFieldConditionList = ExampleFieldCondition[];
export interface ListDatasetExamplesFilter {
  generationIds?: string[] | undefined;
  exampleFields?: ExampleFieldCondition[] | undefined;
}
export interface ListDatasetExamplesRequest {
  datasetId: string;
  datasetVersion?: string | undefined;
  filter?: ListDatasetExamplesFilter | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ListDatasetExamplesResponse {
  datasetArn: string;
  datasetId: string;
  datasetVersion: string;
  examples: any[];
  nextToken?: string | undefined;
}
export interface ExampleCountByFieldCondition {
  anyOf?: ExampleField[] | undefined;
  min?: number | undefined;
  max?: number | undefined;
}
export type ExampleCountByFieldConditionList = ExampleCountByFieldCondition[];
export interface ListDatasetsFilter {
  exampleCountByField?: ExampleCountByFieldCondition[] | undefined;
}
export interface ListDatasetsRequest {
  filter?: ListDatasetsFilter | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface DatasetSummary {
  datasetArn: string;
  datasetId: string;
  datasetName: string;
  description?: string | undefined;
  status: DatasetStatus;
  draftStatus?: DraftStatus | undefined;
  schemaType?: DatasetSchemaType | undefined;
  exampleCount: number;
  exampleCountByField?: ExampleCountByField | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export type DatasetSummaryList = DatasetSummary[];
export interface ListDatasetsResponse {
  datasets: DatasetSummary[];
  nextToken?: string | undefined;
}
export interface ListDatasetVersionsFilter {
  exampleCountByField?: ExampleCountByFieldCondition[] | undefined;
}
export interface ListDatasetVersionsRequest {
  datasetId: string;
  filter?: ListDatasetVersionsFilter | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface DatasetVersionSummary {
  datasetVersion: string;
  exampleCount: number;
  exampleCountByField?: ExampleCountByField | undefined;
  createdAt: Date;
}
export type DatasetVersionSummaryList = DatasetVersionSummary[];
export interface ListDatasetVersionsResponse {
  versions: DatasetVersionSummary[];
  nextToken?: string | undefined;
}
export interface ListEvaluatorsRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface EvaluatorSummary {
  evaluatorArn: string;
  evaluatorId: string;
  evaluatorName: string;
  description?: redacted.Redacted<string> | undefined;
  evaluatorType: EvaluatorType;
  provider?: Provider | undefined;
  level?: EvaluatorLevel | undefined;
  status: EvaluatorStatus;
  createdAt: Date;
  updatedAt: Date;
  lockedForModification?: boolean | undefined;
  kmsKeyArn?: string | undefined;
}
export type EvaluatorSummaryList = EvaluatorSummary[];
export interface ListEvaluatorsResponse {
  evaluators: EvaluatorSummary[];
  nextToken?: string | undefined;
}
export type GatewayRateLimitMaxResults = number;
export type GatewayRateLimitNextToken = string;
export interface ListGatewayRateLimitsRequest {
  gatewayIdentifier: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ListGatewayRateLimitsResponse {
  rateLimits: GatewayRateLimitDetail[];
  nextToken?: string | undefined;
}
export type GatewayRuleMaxResults = number;
export type GatewayRuleNextToken = string;
export interface ListGatewayRulesRequest {
  gatewayIdentifier: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface GatewayRuleDetail {
  ruleId: string;
  gatewayArn: string;
  priority: number;
  conditions?: Condition[] | undefined;
  actions: Action[];
  description?: string | undefined;
  createdAt: Date;
  status: GatewayRuleStatus;
  system?: SystemManagedBlock | undefined;
  updatedAt?: Date | undefined;
}
export type GatewayRules = GatewayRuleDetail[];
export interface ListGatewayRulesResponse {
  gatewayRules: GatewayRuleDetail[];
  nextToken?: string | undefined;
}
export type GatewayMaxResults = number;
export type GatewayNextToken = string;
export interface ListGatewaysRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface GatewaySummary {
  gatewayId: string;
  name: string;
  status: GatewayStatus;
  description?: redacted.Redacted<string> | undefined;
  createdAt: Date;
  updatedAt: Date;
  authorizerType: AuthorizerType;
  protocolType?: GatewayProtocolType | undefined;
  workloadIdentityTemplateArn?: string | undefined;
}
export type GatewaySummaries = GatewaySummary[];
export interface ListGatewaysResponse {
  items: GatewaySummary[];
  nextToken?: string | undefined;
}
export type TargetMaxResults = number;
export type TargetNextToken = string;
export interface ListGatewayTargetsRequest {
  gatewayIdentifier: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type TargetType =
  | "OPEN_API_SCHEMA"
  | "SMITHY_MODEL"
  | "MCP_SERVER"
  | "LAMBDA"
  | "API_GATEWAY"
  | "CONNECTOR"
  | "AGENTCORE_RUNTIME"
  | "PASSTHROUGH"
  | "PROVIDER"
  | "HTTP_CONNECTOR"
  | (string & {});
export interface TargetSummary {
  targetId: string;
  name: redacted.Redacted<string>;
  status: TargetStatus;
  description?: redacted.Redacted<string> | undefined;
  createdAt: Date;
  updatedAt: Date;
  resourcePriority?: number | undefined;
  lastSynchronizedAt?: Date | undefined;
  authorizationData?: AuthorizationData | undefined;
  targetType?: TargetType | undefined;
  listingMode?: ListingMode | undefined;
}
export type TargetSummaries = TargetSummary[];
export interface ListGatewayTargetsResponse {
  items: TargetSummary[];
  nextToken?: string | undefined;
}
export interface ListHarnessEndpointsRequest {
  harnessId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type HarnessEndpoints = HarnessEndpoint[];
export interface ListHarnessEndpointsResponse {
  endpoints: HarnessEndpoint[];
  nextToken?: string | undefined;
}
export interface ListHarnessesRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface HarnessSummary {
  harnessId: string;
  harnessName: string;
  arn: string;
  status: HarnessStatus;
  createdAt: Date;
  updatedAt: Date;
  harnessVersion?: string | undefined;
}
export type HarnessSummaries = HarnessSummary[];
export interface ListHarnessesResponse {
  harnesses: HarnessSummary[];
  nextToken?: string | undefined;
}
export interface ListHarnessVersionsRequest {
  harnessId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface HarnessVersionSummary {
  harnessId: string;
  harnessName: string;
  arn: string;
  harnessVersion: string;
  status: HarnessStatus;
  createdAt: Date;
  updatedAt: Date;
  failureReason?: string | undefined;
}
export type HarnessVersionSummaries = HarnessVersionSummary[];
export interface ListHarnessVersionsResponse {
  harnessVersions: HarnessVersionSummary[];
  nextToken?: string | undefined;
}
export interface ListMemoriesInput {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface MemorySummary {
  arn?: string | undefined;
  id?: string | undefined;
  status?: MemoryStatus | undefined;
  createdAt: Date;
  updatedAt: Date;
  managedByResourceArn?: string | undefined;
}
export type MemorySummaryList = MemorySummary[];
export interface ListMemoriesOutput {
  memories: MemorySummary[];
  nextToken?: string | undefined;
}
export interface ListOauth2CredentialProvidersRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface Oauth2CredentialProviderItem {
  name: string;
  credentialProviderVendor: CredentialProviderVendorType;
  credentialProviderArn: string;
  createdTime: Date;
  lastUpdatedTime: Date;
}
export type Oauth2CredentialProviders = Oauth2CredentialProviderItem[];
export interface ListOauth2CredentialProvidersResponse {
  credentialProviders: Oauth2CredentialProviderItem[];
  nextToken?: string | undefined;
}
export interface ListOnlineEvaluationConfigsRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface OnlineEvaluationConfigSummary {
  onlineEvaluationConfigArn: string;
  onlineEvaluationConfigId: string;
  onlineEvaluationConfigName: string;
  description?: redacted.Redacted<string> | undefined;
  status: OnlineEvaluationConfigStatus;
  executionStatus: OnlineEvaluationExecutionStatus;
  createdAt: Date;
  updatedAt: Date;
  failureReason?: string | undefined;
  insights?: Insight[] | undefined;
  clusteringConfig?: ClusteringConfig | undefined;
}
export type OnlineEvaluationConfigSummaryList = OnlineEvaluationConfigSummary[];
export interface ListOnlineEvaluationConfigsResponse {
  onlineEvaluationConfigs: OnlineEvaluationConfigSummary[];
  nextToken?: string | undefined;
}
export interface ListPaymentConnectorsRequest {
  paymentManagerId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface PaymentConnectorSummary {
  paymentConnectorId: string;
  name: string;
  type: PaymentConnectorType;
  provisionMode?: PaymentConnectorProvisionMode | undefined;
  status: PaymentConnectorStatus;
  lastUpdatedAt: Date;
}
export type PaymentConnectorSummaries = PaymentConnectorSummary[];
export interface ListPaymentConnectorsResponse {
  paymentConnectors: PaymentConnectorSummary[];
  nextToken?: string | undefined;
}
export interface ListPaymentCredentialProvidersRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface PaymentCredentialProviderItem {
  name: string;
  credentialProviderVendor: PaymentCredentialProviderVendorType;
  credentialProviderArn: string;
  createdTime: Date;
  lastUpdatedTime: Date;
}
export type PaymentCredentialProviders = PaymentCredentialProviderItem[];
export interface ListPaymentCredentialProvidersResponse {
  credentialProviders: PaymentCredentialProviderItem[];
  nextToken?: string | undefined;
}
export interface ListPaymentManagersRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface PaymentManagerSummary {
  paymentManagerArn: string;
  paymentManagerId: string;
  name: string;
  description?: string | undefined;
  authorizerType: PaymentsAuthorizerType;
  roleArn: string;
  status: PaymentManagerStatus;
  createdAt?: Date | undefined;
  lastUpdatedAt: Date;
  kmsKeyArn?: string | undefined;
}
export type PaymentManagerSummaries = PaymentManagerSummary[];
export interface ListPaymentManagersResponse {
  paymentManagers: PaymentManagerSummary[];
  nextToken?: string | undefined;
}
export interface ListPoliciesRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  policyEngineId: string;
  targetResourceScope?: string | undefined;
}
export interface Policy {
  policyId: string;
  name: string;
  policyEngineId: string;
  createdAt: Date;
  updatedAt: Date;
  policyArn: string;
  status: PolicyStatus;
  enforcementMode?: EnforcementMode | undefined;
  definition: PolicyDefinition;
  description?: redacted.Redacted<string> | undefined;
  statusReasons: string[];
}
export type Policies = Policy[];
export interface ListPoliciesResponse {
  policies: Policy[];
  nextToken?: string | undefined;
}
export interface ListPolicyEnginesRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface PolicyEngine {
  policyEngineId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  policyEngineArn: string;
  status: PolicyEngineStatus;
  encryptionKeyArn?: string | undefined;
  description?: redacted.Redacted<string> | undefined;
  statusReasons: string[];
  policyInformationProviderConfiguration?:
    | { [key: string]: PolicyInformationProviderConfiguration | undefined }
    | undefined;
}
export type PolicyEngines = PolicyEngine[];
export interface ListPolicyEnginesResponse {
  policyEngines: PolicyEngine[];
  nextToken?: string | undefined;
}
export interface ListPolicyEngineSummariesRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface PolicyEngineSummary {
  policyEngineId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  policyEngineArn: string;
  status: PolicyEngineStatus;
  encryptionKeyArn?: string | undefined;
}
export type PolicyEngineSummaryList = PolicyEngineSummary[];
export interface ListPolicyEngineSummariesResponse {
  policyEngines: PolicyEngineSummary[];
  nextToken?: string | undefined;
}
export interface ListPolicyGenerationAssetsRequest {
  policyGenerationId: string;
  policyEngineId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type NaturalLanguage = string;
export type FindingType =
  | "VALID"
  | "INVALID"
  | "NOT_TRANSLATABLE"
  | "ALLOW_ALL"
  | "ALLOW_NONE"
  | "DENY_ALL"
  | "DENY_NONE"
  | (string & {});
export interface Finding {
  type?: FindingType | undefined;
  description?: string | undefined;
}
export type Findings = Finding[];
export interface PolicyGenerationAsset {
  policyGenerationAssetId: string;
  definition?: PolicyDefinition | undefined;
  rawTextFragment: string;
  findings: Finding[];
}
export type PolicyGenerationAssets = PolicyGenerationAsset[];
export interface ListPolicyGenerationAssetsResponse {
  policyGenerationAssets?: PolicyGenerationAsset[] | undefined;
  nextToken?: string | undefined;
}
export interface ListPolicyGenerationsRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  policyEngineId: string;
}
export interface PolicyGeneration {
  policyEngineId: string;
  policyGenerationId: string;
  name: string;
  policyGenerationArn: string;
  resource: Resource;
  createdAt: Date;
  updatedAt: Date;
  status: PolicyGenerationStatus;
  findings?: string | undefined;
  statusReasons: string[];
}
export type PolicyGenerations = PolicyGeneration[];
export interface ListPolicyGenerationsResponse {
  policyGenerations: PolicyGeneration[];
  nextToken?: string | undefined;
}
export interface ListPolicyGenerationSummariesRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  policyEngineId: string;
}
export interface PolicyGenerationSummary {
  policyEngineId: string;
  policyGenerationId: string;
  name: string;
  policyGenerationArn: string;
  resource: Resource;
  createdAt: Date;
  updatedAt: Date;
  status: PolicyGenerationStatus;
  findings?: string | undefined;
}
export type PolicyGenerationSummaryList = PolicyGenerationSummary[];
export interface ListPolicyGenerationSummariesResponse {
  policyGenerations: PolicyGenerationSummary[];
  nextToken?: string | undefined;
}
export interface ListPolicySummariesRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  policyEngineId: string;
  targetResourceScope?: string | undefined;
}
export interface PolicySummary {
  policyId: string;
  name: string;
  policyEngineId: string;
  createdAt: Date;
  updatedAt: Date;
  policyArn: string;
  status: PolicyStatus;
  enforcementMode?: EnforcementMode | undefined;
}
export type PolicySummaryList = PolicySummary[];
export interface ListPolicySummariesResponse {
  policies: PolicySummary[];
  nextToken?: string | undefined;
}
export interface ListRegistriesRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  status?: RegistryStatus | undefined;
  authorizerType?: RegistryAuthorizerType | undefined;
}
export interface RegistrySummary {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  registryId: string;
  registryArn: string;
  authorizerType?: RegistryAuthorizerType | undefined;
  status: RegistryStatus;
  statusReason?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export type RegistrySummaryList = RegistrySummary[];
export interface ListRegistriesResponse {
  registries: RegistrySummary[];
  nextToken?: string | undefined;
}
export interface ListRegistryRecordsRequest {
  registryId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  name?: string | undefined;
  status?: RegistryRecordStatus | undefined;
  descriptorType?: DescriptorType | undefined;
}
export interface RegistryRecordSummary {
  registryArn: string;
  recordArn: string;
  recordId: string;
  name: string;
  description?: redacted.Redacted<string> | undefined;
  descriptorType: DescriptorType;
  recordVersion: string;
  status: RegistryRecordStatus;
  createdAt: Date;
  updatedAt: Date;
}
export type RegistryRecordSummaryList = RegistryRecordSummary[];
export interface ListRegistryRecordsResponse {
  registryRecords: RegistryRecordSummary[];
  nextToken?: string | undefined;
}
export type TaggableResourcesArn = string;
export interface ListTagsForResourceRequest {
  resourceArn: string;
}
export interface ListTagsForResourceResponse {
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface ListWorkloadIdentitiesRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface WorkloadIdentityType {
  name: string;
  workloadIdentityArn: string;
}
export type WorkloadIdentityList = WorkloadIdentityType[];
export interface ListWorkloadIdentitiesResponse {
  workloadIdentities: WorkloadIdentityType[];
  nextToken?: string | undefined;
}
export interface PutResourcePolicyRequest {
  resourceArn: string;
  policy: string;
}
export interface PutResourcePolicyResponse {
  policy: string;
}
export interface ResetTokenVaultKeyMaterialRequest {
  tokenVaultId: string;
}
export interface ResetTokenVaultKeyMaterialResponse {
  tokenVaultId: string;
  kmsConfiguration: KmsConfiguration;
  lastModifiedDate: Date;
}
export type CoinbaseCdpSecret = "API_KEY" | "WALLET_SECRET" | (string & {});
export type CoinbaseCdpSecrets = CoinbaseCdpSecret[];
export interface CoinbaseCdpRotationTargets {
  secrets: CoinbaseCdpSecret[];
}
export type CredentialRotationConfig = { coinbaseCDP: CoinbaseCdpRotationTargets };
export interface RotatePaymentConnectorCredentialsRequest {
  paymentManagerId: string;
  paymentConnectorId: string;
  credentialsToRotate: CredentialRotationConfig;
  clientToken?: string | undefined;
}
export interface RotatePaymentConnectorCredentialsResponse {
  paymentConnectorId: string;
  paymentManagerId: string;
  lastUpdatedAt: Date;
  status: PaymentConnectorStatus;
}
export interface SetTokenVaultCMKRequest {
  tokenVaultId?: string | undefined;
  kmsConfiguration: KmsConfiguration;
}
export interface SetTokenVaultCMKResponse {
  tokenVaultId: string;
  kmsConfiguration: KmsConfiguration;
  lastModifiedDate: Date;
}
export type Content = { rawText: string };
export interface StartPolicyGenerationRequest {
  policyEngineId: string;
  resource: Resource;
  content: Content;
  name: string;
  clientToken?: string | undefined;
}
export interface StartPolicyGenerationResponse {
  policyEngineId: string;
  policyGenerationId: string;
  name: string;
  policyGenerationArn: string;
  resource: Resource;
  createdAt: Date;
  updatedAt: Date;
  status: PolicyGenerationStatus;
  findings?: string | undefined;
  statusReasons: string[];
}
export interface SubmitRegistryRecordForApprovalRequest {
  registryId: string;
  recordId: string;
}
export interface SubmitRegistryRecordForApprovalResponse {
  registryArn: string;
  recordArn: string;
  recordId: string;
  status: RegistryRecordStatus;
  updatedAt: Date;
}
export type TargetIdList = string[];
export interface SynchronizeGatewayTargetsRequest {
  gatewayIdentifier: string;
  targetIdList: string[];
}
export interface GatewayTarget {
  gatewayArn: string;
  targetId: string;
  createdAt: Date;
  updatedAt: Date;
  status: TargetStatus;
  statusReasons?: string[] | undefined;
  name: redacted.Redacted<string>;
  description?: redacted.Redacted<string> | undefined;
  targetConfiguration: TargetConfiguration;
  credentialProviderConfigurations: CredentialProviderConfiguration[];
  lastSynchronizedAt?: Date | undefined;
  metadataConfiguration?: MetadataConfiguration | undefined;
  privateEndpoint?: PrivateEndpoint | undefined;
  privateEndpointManagedResources?: ManagedResourceDetails[] | undefined;
  authorizationData?: AuthorizationData | undefined;
  protocolType?: TargetProtocolType | undefined;
  certificateConfigurations?: CertificateConfiguration[] | undefined;
}
export type GatewayTargetList = GatewayTarget[];
export interface SynchronizeGatewayTargetsResponse {
  targets?: GatewayTarget[] | undefined;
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
export interface UpdateAgentInsightStoreRequest {
  clientToken?: string | undefined;
  agentInsightStoreId: string;
  enablementStatus?: AgentInsightStoreEnablementStatus | undefined;
  encryptionConfiguration?: AgentInsightStoreEncryptionConfiguration | undefined;
}
export interface UpdateAgentInsightStoreResponse {
  agentInsightStoreArn: string;
  agentInsightStoreId: string;
  status: AgentInsightStoreStatus;
  enablementStatus: AgentInsightStoreEnablementStatus;
  updatedAt: Date;
  failureReason?: redacted.Redacted<string> | undefined;
}
export interface UpdateAgentRuntimeRequest {
  agentRuntimeId: string;
  agentRuntimeArtifact: AgentRuntimeArtifact;
  roleArn: string;
  networkConfiguration?: NetworkConfiguration | undefined;
  description?: redacted.Redacted<string> | undefined;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  requestHeaderConfiguration?: RequestHeaderConfiguration | undefined;
  protocolConfiguration?: ProtocolConfiguration | undefined;
  lifecycleConfiguration?: LifecycleConfiguration | undefined;
  hooksConfiguration?: RuntimeHooksConfiguration | undefined;
  metadataConfiguration?: RuntimeMetadataConfiguration | undefined;
  environmentVariables?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  filesystemConfigurations?: FilesystemConfiguration[] | undefined;
  capacityProviderConfiguration?: CapacityProviderConfiguration | undefined;
  platformVersion?: string | undefined;
  allowedPorts?: AllowedPort[] | undefined;
  resourceConfigurations?: ResourceConfiguration[] | undefined;
  clientToken?: string | undefined;
  cpuConfigurations?: CpuConfiguration[] | undefined;
  workloadIdentityTemplateArn?: string | undefined;
}
export interface UpdateAgentRuntimeResponse {
  agentRuntimeArn: string;
  agentRuntimeId: string;
  workloadIdentityDetails?: WorkloadIdentityDetails | undefined;
  workloadIdentityTemplateArn?: string | undefined;
  agentRuntimeVersion: string;
  createdAt: Date;
  lastUpdatedAt: Date;
  status: AgentRuntimeStatus;
}
export interface UpdateAgentRuntimeEndpointRequest {
  agentRuntimeId: string;
  endpointName: redacted.Redacted<string>;
  agentRuntimeVersion?: string | undefined;
  description?: string | undefined;
  clientToken?: string | undefined;
}
export interface UpdateAgentRuntimeEndpointResponse {
  liveVersion?: string | undefined;
  targetVersion?: string | undefined;
  agentRuntimeEndpointArn: string;
  agentRuntimeArn: string;
  status: AgentRuntimeEndpointStatus;
  createdAt: Date;
  lastUpdatedAt: Date;
}
export interface UpdateApiKeyCredentialProviderRequest {
  name: string;
  apiKey?: redacted.Redacted<string> | undefined;
  apiKeySecretConfig?: SecretReference | undefined;
  apiKeySecretSource?: SecretSourceType | undefined;
}
export interface UpdateApiKeyCredentialProviderResponse {
  apiKeySecretArn: Secret;
  apiKeySecretJsonKey?: string | undefined;
  apiKeySecretSource?: SecretSourceType | undefined;
  name: string;
  credentialProviderArn: string;
  createdTime: Date;
  lastUpdatedTime: Date;
}
export interface UpdatedDescription {
  optionalValue?: redacted.Redacted<string> | undefined;
}
export interface UpdateCapacityProviderInput {
  capacityProviderId: string;
  description?: UpdatedDescription | undefined;
  clientToken?: string | undefined;
}
export interface UpdateCapacityProviderOutput {
  capacityProviderId: string;
  capacityProviderArn: string;
  name: string;
  status: CapacityProviderStatus;
  createdAt: Date;
  lastUpdatedAt: Date;
}
export interface UpdateConfigurationBundleRequest {
  clientToken?: string | undefined;
  bundleId: string;
  bundleName?: string | undefined;
  description?: redacted.Redacted<string> | undefined;
  components?: { [key: string]: ComponentConfiguration | undefined } | undefined;
  parentVersionIds: string[];
  branchName?: string | undefined;
  commitMessage: string;
  createdBy?: VersionCreatedBySource | undefined;
  kmsKeyArn?: string | undefined;
}
export interface UpdateConfigurationBundleResponse {
  bundleArn: string;
  bundleId: string;
  versionId: string;
  updatedAt: Date;
}
export interface UpdateConsentPortalRequest {
  consentPortalIdentifier: string;
  executionRoleArn?: string | undefined;
  idpConfig?: ConsentPortalIdpConfig | undefined;
  description?: string | undefined;
}
export interface UpdateConsentPortalResponse {
  sources: ConsentPortalSource[];
  consentPortalArn: string;
  consentPortalId: string;
  createdAt: Date;
  description?: string | undefined;
  executionRoleArn: string;
  idpConfig: ConsentPortalIdpConfig;
  name: string;
  portalUrl?: string | undefined;
  status: ConsentPortalStatus;
  statusReason?: string | undefined;
  updatedAt: Date;
}
export interface UpdateDatasetRequest {
  datasetId: string;
  clientToken?: string | undefined;
  description?: string | undefined;
}
export interface UpdateDatasetResponse {
  datasetArn: string;
  datasetId: string;
  updatedAt: Date;
}
export interface UpdateDatasetExamplesRequest {
  datasetId: string;
  clientToken?: string | undefined;
  examples: any[];
}
export interface UpdateDatasetExamplesResponse {
  datasetArn: string;
  datasetId: string;
  status: DatasetStatus;
  updatedCount: number;
  updatedAt: Date;
}
export interface UpdateEvaluatorRequest {
  clientToken?: string | undefined;
  evaluatorId: string;
  description?: redacted.Redacted<string> | undefined;
  evaluatorConfig?: EvaluatorConfig | undefined;
  level?: EvaluatorLevel | undefined;
  kmsKeyArn?: string | undefined;
}
export interface UpdateEvaluatorResponse {
  evaluatorArn: string;
  evaluatorId: string;
  updatedAt: Date;
  status: EvaluatorStatus;
}
export interface UpdateGatewayRequest {
  gatewayIdentifier: string;
  name: string;
  description?: redacted.Redacted<string> | undefined;
  roleArn: string;
  protocolType?: GatewayProtocolType | undefined;
  protocolConfiguration?: GatewayProtocolConfiguration | undefined;
  authorizerType: AuthorizerType;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  kmsKeyArn?: string | undefined;
  customTransformConfiguration?: CustomTransformConfiguration | undefined;
  interceptorConfigurations?: GatewayInterceptorConfiguration[] | undefined;
  policyEngineConfiguration?: GatewayPolicyEngineConfiguration | undefined;
  exceptionLevel?: ExceptionLevel | undefined;
  wafConfiguration?: WafConfiguration | undefined;
  domainOverride?: DomainOverride | undefined;
  workloadIdentityTemplateArn?: string | undefined;
}
export interface UpdateGatewayResponse {
  gatewayArn: string;
  gatewayId: string;
  gatewayUrl?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
  status: GatewayStatus;
  statusReasons?: string[] | undefined;
  name: string;
  description?: redacted.Redacted<string> | undefined;
  roleArn?: string | undefined;
  protocolType?: GatewayProtocolType | undefined;
  protocolConfiguration?: GatewayProtocolConfiguration | undefined;
  authorizerType: AuthorizerType;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  kmsKeyArn?: string | undefined;
  customTransformConfiguration?: CustomTransformConfiguration | undefined;
  interceptorConfigurations?: GatewayInterceptorConfiguration[] | undefined;
  policyEngineConfiguration?: GatewayPolicyEngineConfiguration | undefined;
  workloadIdentityDetails?: WorkloadIdentityDetails | undefined;
  exceptionLevel?: ExceptionLevel | undefined;
  webAclArn?: string | undefined;
  wafConfiguration?: WafConfiguration | undefined;
  domainOverride?: DomainOverride | undefined;
  workloadIdentityTemplateArn?: string | undefined;
}
export interface UpdateGatewayRateLimitRequest {
  gatewayIdentifier: string;
  rateLimitId: string;
  description?: string | undefined;
  entries: LimitEntry[];
}
export interface UpdateGatewayRateLimitResponse {
  rateLimitId: string;
  gatewayIdentifier: string;
  description?: string | undefined;
  dimensionKeys: string[];
  entries: LimitEntry[];
  status: GatewayRateLimitStatus;
  createdAt: Date;
  updatedAt: Date;
}
export interface UpdateGatewayRuleRequest {
  gatewayIdentifier: string;
  ruleId: string;
  priority?: number | undefined;
  conditions?: Condition[] | undefined;
  actions?: Action[] | undefined;
  description?: string | undefined;
}
export interface UpdateGatewayRuleResponse {
  ruleId: string;
  gatewayArn: string;
  priority: number;
  conditions?: Condition[] | undefined;
  actions: Action[];
  description?: string | undefined;
  createdAt: Date;
  status: GatewayRuleStatus;
  system?: SystemManagedBlock | undefined;
  updatedAt?: Date | undefined;
}
export interface UpdateGatewayTargetRequest {
  gatewayIdentifier: string;
  targetId: string;
  name?: redacted.Redacted<string> | undefined;
  description?: redacted.Redacted<string> | undefined;
  targetConfiguration: TargetConfiguration;
  credentialProviderConfigurations?: CredentialProviderConfiguration[] | undefined;
  metadataConfiguration?: MetadataConfiguration | undefined;
  privateEndpoint?: PrivateEndpoint | undefined;
  certificateConfigurations?: CertificateConfiguration[] | undefined;
}
export interface UpdateGatewayTargetResponse {
  gatewayArn: string;
  targetId: string;
  createdAt: Date;
  updatedAt: Date;
  status: TargetStatus;
  statusReasons?: string[] | undefined;
  name: redacted.Redacted<string>;
  description?: redacted.Redacted<string> | undefined;
  targetConfiguration: TargetConfiguration;
  credentialProviderConfigurations: CredentialProviderConfiguration[];
  lastSynchronizedAt?: Date | undefined;
  metadataConfiguration?: MetadataConfiguration | undefined;
  privateEndpoint?: PrivateEndpoint | undefined;
  privateEndpointManagedResources?: ManagedResourceDetails[] | undefined;
  authorizationData?: AuthorizationData | undefined;
  protocolType?: TargetProtocolType | undefined;
  certificateConfigurations?: CertificateConfiguration[] | undefined;
}
export interface UpdatedHarnessEnvironmentArtifact {
  optionalValue?: HarnessEnvironmentArtifact | undefined;
}
export interface UpdatedAuthorizerConfiguration {
  optionalValue?: AuthorizerConfiguration | undefined;
}
export interface UpdatedHarnessMemoryConfiguration {
  optionalValue?: HarnessMemoryConfiguration | undefined;
}
export interface UpdateHarnessRequest {
  harnessId: string;
  clientToken?: string | undefined;
  executionRoleArn?: string | undefined;
  environment?: HarnessEnvironmentProviderRequest | undefined;
  environmentArtifact?: UpdatedHarnessEnvironmentArtifact | undefined;
  environmentVariables?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  authorizerConfiguration?: UpdatedAuthorizerConfiguration | undefined;
  model?: HarnessModelConfiguration | undefined;
  systemPrompt?: HarnessSystemContentBlock[] | undefined;
  tools?: HarnessTool[] | undefined;
  skills?: HarnessSkill[] | undefined;
  allowedTools?: string[] | undefined;
  memory?: UpdatedHarnessMemoryConfiguration | undefined;
  truncation?: HarnessTruncationConfiguration | undefined;
  hooks?: HarnessHook[] | undefined;
  maxIterations?: number | undefined;
  maxTokens?: number | undefined;
  timeoutSeconds?: number | undefined;
}
export interface UpdateHarnessResponse {
  harness: Harness;
}
export interface UpdateHarnessEndpointRequest {
  harnessId: string;
  endpointName: string;
  targetVersion?: string | undefined;
  description?: string | undefined;
  clientToken?: string | undefined;
}
export interface UpdateHarnessEndpointResponse {
  endpoint: HarnessEndpoint;
}
export type CustomExtractionConfigurationInput =
  | {
      semanticExtractionOverride: SemanticOverrideExtractionConfigurationInput;
      userPreferenceExtractionOverride?: undefined;
      episodicExtractionOverride?: undefined;
    }
  | {
      semanticExtractionOverride?: undefined;
      userPreferenceExtractionOverride: UserPreferenceOverrideExtractionConfigurationInput;
      episodicExtractionOverride?: undefined;
    }
  | {
      semanticExtractionOverride?: undefined;
      userPreferenceExtractionOverride?: undefined;
      episodicExtractionOverride: EpisodicOverrideExtractionConfigurationInput;
    };
export type ModifyExtractionConfiguration = {
  customExtractionConfiguration: CustomExtractionConfigurationInput;
};
export type CustomConsolidationConfigurationInput =
  | {
      semanticConsolidationOverride: SemanticOverrideConsolidationConfigurationInput;
      summaryConsolidationOverride?: undefined;
      userPreferenceConsolidationOverride?: undefined;
      episodicConsolidationOverride?: undefined;
    }
  | {
      semanticConsolidationOverride?: undefined;
      summaryConsolidationOverride: SummaryOverrideConsolidationConfigurationInput;
      userPreferenceConsolidationOverride?: undefined;
      episodicConsolidationOverride?: undefined;
    }
  | {
      semanticConsolidationOverride?: undefined;
      summaryConsolidationOverride?: undefined;
      userPreferenceConsolidationOverride: UserPreferenceOverrideConsolidationConfigurationInput;
      episodicConsolidationOverride?: undefined;
    }
  | {
      semanticConsolidationOverride?: undefined;
      summaryConsolidationOverride?: undefined;
      userPreferenceConsolidationOverride?: undefined;
      episodicConsolidationOverride: EpisodicOverrideConsolidationConfigurationInput;
    };
export type ModifyConsolidationConfiguration = {
  customConsolidationConfiguration: CustomConsolidationConfigurationInput;
};
export type CustomReflectionConfigurationInput = {
  episodicReflectionOverride: EpisodicOverrideReflectionConfigurationInput;
};
export type ModifyReflectionConfiguration =
  | {
      episodicReflectionConfiguration: EpisodicReflectionConfigurationInput;
      customReflectionConfiguration?: undefined;
    }
  | {
      episodicReflectionConfiguration?: undefined;
      customReflectionConfiguration: CustomReflectionConfigurationInput;
    };
export interface ModifyInvocationConfigurationInput {
  topicArn?: string | undefined;
  payloadDeliveryBucketName?: string | undefined;
}
export interface ModifySelfManagedConfiguration {
  triggerConditions?: TriggerConditionInput[] | undefined;
  invocationConfiguration?: ModifyInvocationConfigurationInput | undefined;
  historicalContextWindowSize?: number | undefined;
}
export interface ModifyStrategyConfiguration {
  extraction?: ModifyExtractionConfiguration | undefined;
  consolidation?: ModifyConsolidationConfiguration | undefined;
  reflection?: ModifyReflectionConfiguration | undefined;
  selfManagedConfiguration?: ModifySelfManagedConfiguration | undefined;
}
export interface ModifyMemoryStrategyInput {
  memoryStrategyId: string;
  description?: redacted.Redacted<string> | undefined;
  namespaces?: string[] | undefined;
  namespaceTemplates?: string[] | undefined;
  configuration?: ModifyStrategyConfiguration | undefined;
  memoryRecordSchema?: MemoryRecordSchema | undefined;
  recordExpirySpecification?: RecordExpirySpecification | undefined;
}
export type ModifyMemoryStrategiesList = ModifyMemoryStrategyInput[];
export interface DeleteMemoryStrategyInput {
  memoryStrategyId: string;
}
export type DeleteMemoryStrategiesList = DeleteMemoryStrategyInput[];
export interface ModifyMemoryStrategies {
  addMemoryStrategies?: MemoryStrategyInput[] | undefined;
  modifyMemoryStrategies?: ModifyMemoryStrategyInput[] | undefined;
  deleteMemoryStrategies?: DeleteMemoryStrategyInput[] | undefined;
}
export interface UpdateMemoryInput {
  clientToken?: string | undefined;
  memoryId: string;
  description?: redacted.Redacted<string> | undefined;
  eventExpiryDuration?: number | undefined;
  memoryExecutionRoleArn?: string | undefined;
  memoryStrategies?: ModifyMemoryStrategies | undefined;
  addIndexedKeys?: IndexedKey[] | undefined;
  namespaceKeys?: NamespaceKeyEntry[] | undefined;
  streamDeliveryResources?: StreamDeliveryResources | undefined;
}
export interface UpdateMemoryOutput {
  memory?: Memory | undefined;
}
export interface UpdateOauth2CredentialProviderRequest {
  name: string;
  credentialProviderVendor: CredentialProviderVendorType;
  oauth2ProviderConfigInput: Oauth2ProviderConfigInput;
}
export interface UpdateOauth2CredentialProviderResponse {
  clientSecretArn: Secret;
  clientSecretJsonKey?: string | undefined;
  clientSecretSource?: SecretSourceType | undefined;
  name: string;
  credentialProviderVendor: CredentialProviderVendorType;
  credentialProviderArn: string;
  callbackUrl?: string | undefined;
  oauth2ProviderConfigOutput: Oauth2ProviderConfigOutput;
  createdTime: Date;
  lastUpdatedTime: Date;
  status?: Status | undefined;
}
export interface UpdateOnlineEvaluationConfigRequest {
  clientToken?: string | undefined;
  onlineEvaluationConfigId: string;
  description?: redacted.Redacted<string> | undefined;
  rule?: Rule | undefined;
  dataSourceConfig?: DataSourceConfig | undefined;
  evaluators?: EvaluatorReference[] | undefined;
  insights?: Insight[] | undefined;
  clusteringConfig?: ClusteringConfig | undefined;
  outputConfig?: OutputConfig | undefined;
  evaluationExecutionRoleArn?: string | undefined;
  executionStatus?: OnlineEvaluationExecutionStatus | undefined;
}
export interface UpdateOnlineEvaluationConfigResponse {
  onlineEvaluationConfigArn: string;
  onlineEvaluationConfigId: string;
  updatedAt: Date;
  status: OnlineEvaluationConfigStatus;
  executionStatus: OnlineEvaluationExecutionStatus;
  failureReason?: string | undefined;
}
export interface UpdatePaymentConnectorRequest {
  paymentManagerId: string;
  paymentConnectorId: string;
  description?: string | undefined;
  type?: PaymentConnectorType | undefined;
  credentialProviderConfigurations?: CredentialsProviderConfiguration[] | undefined;
  clientToken?: string | undefined;
}
export interface UpdatePaymentConnectorResponse {
  paymentConnectorId: string;
  paymentManagerId: string;
  name: string;
  type: PaymentConnectorType;
  credentialProviderConfigurations: CredentialsProviderConfiguration[];
  lastUpdatedAt: Date;
  status: PaymentConnectorStatus;
  authorizationUrl?: string | undefined;
}
export interface UpdatePaymentCredentialProviderRequest {
  name: string;
  credentialProviderVendor: PaymentCredentialProviderVendorType;
  providerConfigurationInput: PaymentProviderConfigurationInput;
}
export interface UpdatePaymentCredentialProviderResponse {
  name: string;
  credentialProviderVendor: PaymentCredentialProviderVendorType;
  credentialProviderArn: string;
  providerConfigurationOutput: PaymentProviderConfigurationOutput;
  createdTime: Date;
  lastUpdatedTime: Date;
}
export interface UpdatePaymentManagerRequest {
  paymentManagerId: string;
  description?: string | undefined;
  authorizerType?: PaymentsAuthorizerType | undefined;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  roleArn?: string | undefined;
  clientToken?: string | undefined;
  kmsKeyArn?: string | undefined;
}
export interface UpdatePaymentManagerResponse {
  paymentManagerArn: string;
  paymentManagerId: string;
  name: string;
  authorizerType: PaymentsAuthorizerType;
  roleArn: string;
  workloadIdentityDetails?: WorkloadIdentityDetails | undefined;
  lastUpdatedAt: Date;
  status: PaymentManagerStatus;
  kmsKeyArn?: string | undefined;
}
export interface UpdatePolicyRequest {
  policyEngineId: string;
  policyId: string;
  description?: UpdatedDescription | undefined;
  definition?: PolicyDefinition | undefined;
  validationMode?: PolicyValidationMode | undefined;
  enforcementMode?: EnforcementMode | undefined;
}
export interface UpdatePolicyResponse {
  policyId: string;
  name: string;
  policyEngineId: string;
  createdAt: Date;
  updatedAt: Date;
  policyArn: string;
  status: PolicyStatus;
  enforcementMode?: EnforcementMode | undefined;
  definition: PolicyDefinition;
  description?: redacted.Redacted<string> | undefined;
  statusReasons: string[];
}
export interface UpdatedPolicyInformationProviderUrl {
  optionalValue?: string | undefined;
}
export interface UpdatePolicyInformationProviderConfiguration {
  credentialProvider?: PolicyInformationProviderCredentialProvider | undefined;
  url?: UpdatedPolicyInformationProviderUrl | undefined;
}
export interface UpdatedPolicyInformationProviderConfiguration {
  providerConfiguration?: UpdatePolicyInformationProviderConfiguration | undefined;
}
export type UpdatePolicyInformationProviderConfigurations = {
  [key: string]: UpdatedPolicyInformationProviderConfiguration | undefined;
};
export interface UpdatePolicyEngineRequest {
  policyEngineId: string;
  description?: UpdatedDescription | undefined;
  policyInformationProviderConfiguration?:
    | { [key: string]: UpdatedPolicyInformationProviderConfiguration | undefined }
    | undefined;
}
export interface UpdatePolicyEngineResponse {
  policyEngineId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  policyEngineArn: string;
  status: PolicyEngineStatus;
  encryptionKeyArn?: string | undefined;
  description?: redacted.Redacted<string> | undefined;
  statusReasons: string[];
  policyInformationProviderConfiguration?:
    | { [key: string]: PolicyInformationProviderConfiguration | undefined }
    | undefined;
}
export interface UpdatedApprovalConfiguration {
  optionalValue?: ApprovalConfiguration | undefined;
}
export interface UpdateRegistryRequest {
  registryId: string;
  name?: string | undefined;
  description?: UpdatedDescription | undefined;
  authorizerConfiguration?: UpdatedAuthorizerConfiguration | undefined;
  approvalConfiguration?: UpdatedApprovalConfiguration | undefined;
}
export interface UpdateRegistryResponse {
  name: string;
  description?: redacted.Redacted<string> | undefined;
  registryId: string;
  registryArn: string;
  authorizerType?: RegistryAuthorizerType | undefined;
  authorizerConfiguration?: AuthorizerConfiguration | undefined;
  approvalConfiguration?: ApprovalConfiguration | undefined;
  status: RegistryStatus;
  statusReason?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
}
export interface UpdatedServerDefinition {
  optionalValue?: ServerDefinition | undefined;
}
export interface UpdatedToolsDefinition {
  optionalValue?: ToolsDefinition | undefined;
}
export interface UpdatedMcpDescriptorFields {
  server?: UpdatedServerDefinition | undefined;
  tools?: UpdatedToolsDefinition | undefined;
}
export interface UpdatedMcpDescriptor {
  optionalValue?: UpdatedMcpDescriptorFields | undefined;
}
export interface UpdatedA2aDescriptor {
  optionalValue?: A2aDescriptor | undefined;
}
export interface UpdatedCustomDescriptor {
  optionalValue?: CustomDescriptor | undefined;
}
export interface UpdatedSkillMdDefinition {
  optionalValue?: SkillMdDefinition | undefined;
}
export interface UpdatedSkillDefinition {
  optionalValue?: SkillDefinition | undefined;
}
export interface UpdatedAgentSkillsDescriptorFields {
  skillMd?: UpdatedSkillMdDefinition | undefined;
  skillDefinition?: UpdatedSkillDefinition | undefined;
}
export interface UpdatedAgentSkillsDescriptor {
  optionalValue?: UpdatedAgentSkillsDescriptorFields | undefined;
}
export interface UpdatedDescriptorsUnion {
  mcp?: UpdatedMcpDescriptor | undefined;
  a2a?: UpdatedA2aDescriptor | undefined;
  custom?: UpdatedCustomDescriptor | undefined;
  agentSkills?: UpdatedAgentSkillsDescriptor | undefined;
}
export interface UpdatedDescriptors {
  optionalValue?: UpdatedDescriptorsUnion | undefined;
}
export interface UpdatedSynchronizationType {
  optionalValue?: SynchronizationType | undefined;
}
export interface UpdatedSynchronizationConfiguration {
  optionalValue?: SynchronizationConfiguration | undefined;
}
export interface UpdateRegistryRecordRequest {
  registryId: string;
  recordId: string;
  name?: string | undefined;
  description?: UpdatedDescription | undefined;
  descriptorType?: DescriptorType | undefined;
  descriptors?: UpdatedDescriptors | undefined;
  recordVersion?: string | undefined;
  synchronizationType?: UpdatedSynchronizationType | undefined;
  synchronizationConfiguration?: UpdatedSynchronizationConfiguration | undefined;
  triggerSynchronization?: boolean | undefined;
}
export interface UpdateRegistryRecordResponse {
  registryArn: string;
  recordArn: string;
  recordId: string;
  name: string;
  description?: redacted.Redacted<string> | undefined;
  descriptorType: DescriptorType;
  descriptors: Descriptors;
  recordVersion?: string | undefined;
  status: RegistryRecordStatus;
  createdAt: Date;
  updatedAt: Date;
  statusReason?: string | undefined;
  synchronizationType?: SynchronizationType | undefined;
  synchronizationConfiguration?: SynchronizationConfiguration | undefined;
}
export interface UpdateRegistryRecordStatusRequest {
  registryId: string;
  recordId: string;
  status: RegistryRecordStatus;
  statusReason: string;
}
export interface UpdateRegistryRecordStatusResponse {
  registryArn: string;
  recordArn: string;
  recordId: string;
  status: RegistryRecordStatus;
  statusReason: string;
  updatedAt: Date;
}
export interface UpdateWorkloadIdentityRequest {
  name: string;
  allowedResourceOauth2ReturnUrls?: string[] | undefined;
}
export interface UpdateWorkloadIdentityResponse {
  name: string;
  workloadIdentityArn: string;
  allowedResourceOauth2ReturnUrls?: string[] | undefined;
  createdTime: Date;
  lastUpdatedTime: Date;
}
export type NonBlankString = string;
export type ValidationExceptionReason =
  | "CannotParse"
  | "FieldValidationFailed"
  | "IdempotentParameterMismatchException"
  | "EventInOtherSession"
  | "ResourceConflict"
  | (string & {});
export interface ValidationExceptionField {
  name: string;
  message: string;
}
export type ValidationExceptionFieldList = ValidationExceptionField[];
export type AddDatasetExamplesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Adds examples to the dataset's DRAFT. All examples are validated against the dataset's schema type before any writes occur. If any example fails validation, the entire batch is rejected (all-or-nothing semantics).
 */
export const addDatasetExamples: API.OperationMethod<
  AddDatasetExamplesRequest & RegionInput,
  AddDatasetExamplesResponse,
  AddDatasetExamplesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2336, __c73, 0) as any as S.Schema<AddDatasetExamplesRequest>,
  output: __S(2337, __c73, 1) as any as S.Schema<AddDatasetExamplesResponse>,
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
  operationName: "AddDatasetExamples",
  telemetry: TELEMETRY,
  span: "AddDatasetExamples",
}));

export type BatchPutGatewayRateLimitsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Atomically creates or updates multiple rate limits for a gateway. The operation updates existing limits with matching keys and creates new limits for new keys. If the operation fails, the service applies no changes. Retry the request after resolving the issue.
 */
export const batchPutGatewayRateLimits: API.OperationMethod<
  BatchPutGatewayRateLimitsRequest & RegionInput,
  BatchPutGatewayRateLimitsResponse,
  BatchPutGatewayRateLimitsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2818, __c88, 2) as any as S.Schema<BatchPutGatewayRateLimitsRequest>,
  output: __S(2819, __c88, 3) as any as S.Schema<BatchPutGatewayRateLimitsResponse>,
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
  operationName: "BatchPutGatewayRateLimits",
  telemetry: TELEMETRY,
  span: "BatchPutGatewayRateLimits",
}));

export type CreateAgentRuntimeError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an Amazon Bedrock AgentCore Runtime.
 */
export const createAgentRuntime: API.OperationMethod<
  CreateAgentRuntimeRequest & RegionInput,
  CreateAgentRuntimeResponse,
  CreateAgentRuntimeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3296, __c103, 0) as any as S.Schema<CreateAgentRuntimeRequest>,
  output: __S(3297, __c103, 1) as any as S.Schema<CreateAgentRuntimeResponse>,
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
  operationName: "CreateAgentRuntime",
  telemetry: TELEMETRY,
  span: "CreateAgentRuntime",
}));

export type CreateAgentRuntimeEndpointError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an AgentCore Runtime endpoint.
 */
export const createAgentRuntimeEndpoint: API.OperationMethod<
  CreateAgentRuntimeEndpointRequest & RegionInput,
  CreateAgentRuntimeEndpointResponse,
  CreateAgentRuntimeEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4000, __c125, 0) as any as S.Schema<CreateAgentRuntimeEndpointRequest>,
  output: __S(4001, __c125, 1) as any as S.Schema<CreateAgentRuntimeEndpointResponse>,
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
  operationName: "CreateAgentRuntimeEndpoint",
  telemetry: TELEMETRY,
  span: "CreateAgentRuntimeEndpoint",
}));

export type CreateApiKeyCredentialProviderError =
  | AccessDeniedException
  | ConflictException
  | DecryptionFailure
  | EncryptionFailure
  | InternalServerException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new API key credential provider.
 */
export const createApiKeyCredentialProvider: API.OperationMethod<
  CreateApiKeyCredentialProviderRequest & RegionInput,
  CreateApiKeyCredentialProviderResponse,
  CreateApiKeyCredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4064, __c127, 0) as any as S.Schema<CreateApiKeyCredentialProviderRequest>,
  output: __S(4065, __c127, 1) as any as S.Schema<CreateApiKeyCredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DecryptionFailure,
    EncryptionFailure,
    InternalServerException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateApiKeyCredentialProvider",
  telemetry: TELEMETRY,
  span: "CreateApiKeyCredentialProvider",
}));

export type CreateBrowserError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a custom browser.
 */
export const createBrowser: API.OperationMethod<
  CreateBrowserRequest & RegionInput,
  CreateBrowserResponse,
  CreateBrowserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4128, __c129, 0) as any as S.Schema<CreateBrowserRequest>,
  output: __S(4129, __c129, 1) as any as S.Schema<CreateBrowserResponse>,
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
  operationName: "CreateBrowser",
  telemetry: TELEMETRY,
  span: "CreateBrowser",
}));

export type CreateBrowserProfileError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a browser profile in Amazon Bedrock AgentCore. A browser profile stores persistent browser data such as cookies, local storage, session storage, and browsing history that can be saved from browser sessions and reused in subsequent sessions.
 */
export const createBrowserProfile: API.OperationMethod<
  CreateBrowserProfileRequest & RegionInput,
  CreateBrowserProfileResponse,
  CreateBrowserProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4224, __c132, 0) as any as S.Schema<CreateBrowserProfileRequest>,
  output: __S(4225, __c132, 1) as any as S.Schema<CreateBrowserProfileResponse>,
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
  operationName: "CreateBrowserProfile",
  telemetry: TELEMETRY,
  span: "CreateBrowserProfile",
}));

export type CreateCapacityProviderError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | RetryableConflictException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a capacity provider. A capacity provider defines the Amazon EC2 infrastructure for AgentCore Runtime, including the operating system, allowed instance types, networking, and storage. It also specifies the IAM permissions that AgentCore uses to manage those instances.
 *
 * The capacity provider name must be unique within your account. After you create the capacity provider, it enters a `CREATING` state and transitions to `READY` when it is available for use.
 */
export const createCapacityProvider: API.OperationMethod<
  CreateCapacityProviderInput & RegionInput,
  CreateCapacityProviderOutput,
  CreateCapacityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4256, __c133, 0) as any as S.Schema<CreateCapacityProviderInput>,
  output: __S(4257, __c133, 1) as any as S.Schema<CreateCapacityProviderOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    RetryableConflictException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCapacityProvider",
  telemetry: TELEMETRY,
  span: "CreateCapacityProvider",
}));

export type CreateCodeInterpreterError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a custom code interpreter.
 */
export const createCodeInterpreter: API.OperationMethod<
  CreateCodeInterpreterRequest & RegionInput,
  CreateCodeInterpreterResponse,
  CreateCodeInterpreterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4320, __c135, 0) as any as S.Schema<CreateCodeInterpreterRequest>,
  output: __S(4321, __c135, 1) as any as S.Schema<CreateCodeInterpreterResponse>,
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
  operationName: "CreateCodeInterpreter",
  telemetry: TELEMETRY,
  span: "CreateCodeInterpreter",
}));

export type CreateConfigurationBundleError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new configuration bundle resource. A configuration bundle stores versioned component configurations for agent evaluation workflows.
 */
export const createConfigurationBundle: API.OperationMethod<
  CreateConfigurationBundleRequest & RegionInput,
  CreateConfigurationBundleResponse,
  CreateConfigurationBundleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4352, __c136, 0) as any as S.Schema<CreateConfigurationBundleRequest>,
  output: __S(4353, __c136, 1) as any as S.Schema<CreateConfigurationBundleResponse>,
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
  operationName: "CreateConfigurationBundle",
  telemetry: TELEMETRY,
  span: "CreateConfigurationBundle",
}));

export type CreateConsentPortalError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new consent portal.
 */
export const createConsentPortal: API.OperationMethod<
  CreateConsentPortalRequest & RegionInput,
  CreateConsentPortalResponse,
  CreateConsentPortalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4448, __c139, 0) as any as S.Schema<CreateConsentPortalRequest>,
  output: __S(4513, __c141, 1) as any as S.Schema<CreateConsentPortalResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateConsentPortal",
  telemetry: TELEMETRY,
  span: "CreateConsentPortal",
}));

export type CreateDatasetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new dataset resource asynchronously. Returns immediately with status CREATING. Poll `GetDataset` until status transitions to ACTIVE or CREATE_FAILED.
 */
export const createDataset: API.OperationMethod<
  CreateDatasetRequest & RegionInput,
  CreateDatasetResponse,
  CreateDatasetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4544, __c142, 0) as any as S.Schema<CreateDatasetRequest>,
  output: __S(4545, __c142, 1) as any as S.Schema<CreateDatasetResponse>,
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
  operationName: "CreateDataset",
  telemetry: TELEMETRY,
  span: "CreateDataset",
}));

export type CreateDatasetVersionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Publishes the current DRAFT as a new numbered version. The DRAFT is preserved and remains editable after publishing. Returns immediately with status UPDATING. Poll `GetDataset` until status transitions to ACTIVE or UPDATE_FAILED.
 */
export const createDatasetVersion: API.OperationMethod<
  CreateDatasetVersionRequest & RegionInput,
  CreateDatasetVersionResponse,
  CreateDatasetVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4576, __c143, 0) as any as S.Schema<CreateDatasetVersionRequest>,
  output: __S(4577, __c143, 1) as any as S.Schema<CreateDatasetVersionResponse>,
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
  operationName: "CreateDatasetVersion",
  telemetry: TELEMETRY,
  span: "CreateDatasetVersion",
}));

export type CreateEvaluatorError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a custom evaluator for agent quality assessment. Custom evaluators can use either LLM-as-a-Judge configurations with user-defined prompts, rating scales, and model settings, or code-based configurations with customer-managed Lambda functions to evaluate agent performance at tool call, trace, or session levels.
 */
export const createEvaluator: API.OperationMethod<
  CreateEvaluatorRequest & RegionInput,
  CreateEvaluatorResponse,
  CreateEvaluatorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4608, __c144, 0) as any as S.Schema<CreateEvaluatorRequest>,
  output: __S(4609, __c144, 1) as any as S.Schema<CreateEvaluatorResponse>,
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
  operationName: "CreateEvaluator",
  telemetry: TELEMETRY,
  span: "CreateEvaluator",
}));

export type CreateGatewayError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a gateway for Amazon Bedrock Agent. A gateway serves as an integration point between your agent and external services.
 *
 * If you specify `CUSTOM_JWT` as the `authorizerType`, you must provide an `authorizerConfiguration`.
 */
export const createGateway: API.OperationMethod<
  CreateGatewayRequest & RegionInput,
  CreateGatewayResponse,
  CreateGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4672, __c146, 0) as any as S.Schema<CreateGatewayRequest>,
  output: __S(4753, __c148, 17) as any as S.Schema<CreateGatewayResponse>,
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
  operationName: "CreateGateway",
  telemetry: TELEMETRY,
  span: "CreateGateway",
}));

export type CreateGatewayRateLimitError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a rate limit for a gateway. Rate limits define throttling rules for each dimension that control request rates, token consumption rates, and concurrent connections through the gateway.
 */
export const createGatewayRateLimit: API.OperationMethod<
  CreateGatewayRateLimitRequest & RegionInput,
  CreateGatewayRateLimitResponse,
  CreateGatewayRateLimitError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4768, __c149, 0) as any as S.Schema<CreateGatewayRateLimitRequest>,
  output: __S(2916, __c91, 4) as any as S.Schema<CreateGatewayRateLimitResponse>,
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
  operationName: "CreateGatewayRateLimit",
  telemetry: TELEMETRY,
  span: "CreateGatewayRateLimit",
}));

export type CreateGatewayRuleError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a rule for a gateway. Rules define conditions and actions that control how requests are routed and processed through the gateway, including principal-based access control and path-based routing.
 */
export const createGatewayRule: API.OperationMethod<
  CreateGatewayRuleRequest & RegionInput,
  CreateGatewayRuleResponse,
  CreateGatewayRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4800, __c150, 0) as any as S.Schema<CreateGatewayRuleRequest>,
  output: __S(4801, __c150, 1) as any as S.Schema<CreateGatewayRuleResponse>,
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
  operationName: "CreateGatewayRule",
  telemetry: TELEMETRY,
  span: "CreateGatewayRule",
}));

export type CreateGatewayTargetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a target for a gateway. A target defines an endpoint that the gateway can connect to.
 */
export const createGatewayTarget: API.OperationMethod<
  CreateGatewayTargetRequest & RegionInput,
  CreateGatewayTargetResponse,
  CreateGatewayTargetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4864, __c152, 0) as any as S.Schema<CreateGatewayTargetRequest>,
  output: __S(5007, __c156, 15) as any as S.Schema<CreateGatewayTargetResponse>,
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
  operationName: "CreateGatewayTarget",
  telemetry: TELEMETRY,
  span: "CreateGatewayTarget",
}));

export type CreateHarnessError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Operation to create a harness.
 */
export const createHarness: API.OperationMethod<
  CreateHarnessRequest & RegionInput,
  CreateHarnessResponse,
  CreateHarnessError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5024, __c157, 0) as any as S.Schema<CreateHarnessRequest>,
  output: __S(5184, __c162, 0) as any as S.Schema<CreateHarnessResponse>,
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
  operationName: "CreateHarness",
  telemetry: TELEMETRY,
  span: "CreateHarness",
}));

export type CreateHarnessEndpointError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Operation to create a harness endpoint.
 */
export const createHarnessEndpoint: API.OperationMethod<
  CreateHarnessEndpointRequest & RegionInput,
  CreateHarnessEndpointResponse,
  CreateHarnessEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5216, __c163, 0) as any as S.Schema<CreateHarnessEndpointRequest>,
  output: __S(5280, __c165, 0) as any as S.Schema<CreateHarnessEndpointResponse>,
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
  operationName: "CreateHarnessEndpoint",
  telemetry: TELEMETRY,
  span: "CreateHarnessEndpoint",
}));

export type CreateMemoryError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceException
  | ServiceQuotaExceededException
  | ThrottledException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new Amazon Bedrock AgentCore Memory resource.
 */
export const createMemory: API.OperationMethod<
  CreateMemoryInput & RegionInput,
  CreateMemoryOutput,
  CreateMemoryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5312, __c166, 0) as any as S.Schema<CreateMemoryInput>,
  output: __S(5355, __c167, 11) as any as S.Schema<CreateMemoryOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ServiceException,
    ServiceQuotaExceededException,
    ThrottledException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateMemory",
  telemetry: TELEMETRY,
  span: "CreateMemory",
}));

export type CreateOauth2CredentialProviderError =
  | AccessDeniedException
  | ConflictException
  | DecryptionFailure
  | EncryptionFailure
  | InternalServerException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new OAuth2 credential provider.
 */
export const createOauth2CredentialProvider: API.OperationMethod<
  CreateOauth2CredentialProviderRequest & RegionInput,
  CreateOauth2CredentialProviderResponse,
  CreateOauth2CredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5440, __c170, 0) as any as S.Schema<CreateOauth2CredentialProviderRequest>,
  output: __S(5441, __c170, 1) as any as S.Schema<CreateOauth2CredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DecryptionFailure,
    EncryptionFailure,
    InternalServerException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateOauth2CredentialProvider",
  telemetry: TELEMETRY,
  span: "CreateOauth2CredentialProvider",
}));

export type CreateOnlineEvaluationConfigError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an online evaluation configuration for continuous monitoring of agent performance. Online evaluation automatically samples live traffic from CloudWatch logs at specified rates and applies evaluators to assess agent quality in production.
 */
export const createOnlineEvaluationConfig: API.OperationMethod<
  CreateOnlineEvaluationConfigRequest & RegionInput,
  CreateOnlineEvaluationConfigResponse,
  CreateOnlineEvaluationConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5536, __c173, 0) as any as S.Schema<CreateOnlineEvaluationConfigRequest>,
  output: __S(5537, __c173, 1) as any as S.Schema<CreateOnlineEvaluationConfigResponse>,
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
  operationName: "CreateOnlineEvaluationConfig",
  telemetry: TELEMETRY,
  span: "CreateOnlineEvaluationConfig",
}));

export type CreatePaymentConnectorError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | SubscriptionRequiredException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new payment connector for a payment manager. A payment connector integrates with a supported payment provider to enable payment processing capabilities.
 */
export const createPaymentConnector: API.OperationMethod<
  CreatePaymentConnectorRequest & RegionInput,
  CreatePaymentConnectorResponse,
  CreatePaymentConnectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5632, __c176, 0) as any as S.Schema<CreatePaymentConnectorRequest>,
  output: __S(5633, __c176, 1) as any as S.Schema<CreatePaymentConnectorResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    SubscriptionRequiredException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePaymentConnector",
  telemetry: TELEMETRY,
  span: "CreatePaymentConnector",
}));

export type CreatePaymentCredentialProviderError =
  | AccessDeniedException
  | ConflictException
  | DecryptionFailure
  | EncryptionFailure
  | InternalServerException
  | ResourceLimitExceededException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new payment credential provider for storing authentication credentials used by payment connectors to communicate with external payment providers.
 */
export const createPaymentCredentialProvider: API.OperationMethod<
  CreatePaymentCredentialProviderRequest & RegionInput,
  CreatePaymentCredentialProviderResponse,
  CreatePaymentCredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5696, __c178, 0) as any as S.Schema<CreatePaymentCredentialProviderRequest>,
  output: __S(5697, __c178, 1) as any as S.Schema<CreatePaymentCredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DecryptionFailure,
    EncryptionFailure,
    InternalServerException,
    ResourceLimitExceededException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePaymentCredentialProvider",
  telemetry: TELEMETRY,
  span: "CreatePaymentCredentialProvider",
}));

export type CreatePaymentManagerError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new payment manager in your Amazon Web Services account. A payment manager serves as the top-level resource for managing payment processing capabilities, including payment connectors that integrate with supported payment providers.
 *
 * If you specify `CUSTOM_JWT` as the `authorizerType`, you must provide an `authorizerConfiguration`.
 */
export const createPaymentManager: API.OperationMethod<
  CreatePaymentManagerRequest & RegionInput,
  CreatePaymentManagerResponse,
  CreatePaymentManagerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5792, __c181, 0) as any as S.Schema<CreatePaymentManagerRequest>,
  output: __S(5793, __c181, 1) as any as S.Schema<CreatePaymentManagerResponse>,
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
  operationName: "CreatePaymentManager",
  telemetry: TELEMETRY,
  span: "CreatePaymentManager",
}));

export type CreatePolicyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a policy within the AgentCore Policy system. Policies provide real-time, deterministic control over agentic interactions with AgentCore Gateway. Using Cedar or Dogwood, you can define fine-grained policies that specify which interactions with Gateway tools are permitted based on input parameters and OAuth claims, ensuring agents operate within defined boundaries and business rules. The policy is validated during creation against the Cedar schema generated from the Gateway's tools' input schemas, which defines the available tools, their parameters, and expected data types. This is an asynchronous operation. Use the GetPolicy operation to poll the `status` field to track completion.
 *
 * If the new policy is a temporal policy, creating it invalidates the policy engine's active temporal sessions. For more information about temporal policy sessions, see session-based temporal policies. The policy engine returns an HTTP 409 `ConflictException` to in-flight sessions. To resume, you must start a new session with a new session ID.
 */
export const createPolicy: API.OperationMethod<
  CreatePolicyRequest & RegionInput,
  CreatePolicyResponse,
  CreatePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5824, __c182, 0) as any as S.Schema<CreatePolicyRequest>,
  output: __S(5888, __c184, 0) as any as S.Schema<CreatePolicyResponse>,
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
  operationName: "CreatePolicy",
  telemetry: TELEMETRY,
  span: "CreatePolicy",
}));

export type CreatePolicyEngineError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new policy engine within the AgentCore Policy system. A policy engine is a collection of policies that evaluates and authorizes agent tool calls. When associated with Gateways (each Gateway can be associated with at most one policy engine, but multiple Gateways can be associated with the same engine), the policy engine intercepts all agent requests and determines whether to allow or deny each action based on the defined policies. This is an asynchronous operation. Use the GetPolicyEngine operation to poll the `status` field to track completion.
 */
export const createPolicyEngine: API.OperationMethod<
  CreatePolicyEngineRequest & RegionInput,
  CreatePolicyEngineResponse,
  CreatePolicyEngineError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5922, __c185, 2) as any as S.Schema<CreatePolicyEngineRequest>,
  output: __S(5963, __c186, 11) as any as S.Schema<CreatePolicyEngineResponse>,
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
  operationName: "CreatePolicyEngine",
  telemetry: TELEMETRY,
  span: "CreatePolicyEngine",
}));

export type CreateRegistryError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new registry in your Amazon Web Services account. A registry serves as a centralized catalog for organizing and managing registry records, including MCP servers, A2A agents, agent skills, and custom resource types.
 *
 * If you specify `CUSTOM_JWT` as the `authorizerType`, you must provide an `authorizerConfiguration`.
 */
export const createRegistry: API.OperationMethod<
  CreateRegistryRequest & RegionInput,
  CreateRegistryResponse,
  CreateRegistryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(5984, __c187, 0) as any as S.Schema<CreateRegistryRequest>,
  output: __S(5985, __c187, 1) as any as S.Schema<CreateRegistryResponse>,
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
  operationName: "CreateRegistry",
  telemetry: TELEMETRY,
  span: "CreateRegistry",
}));

export type CreateRegistryRecordError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new registry record within the specified registry. A registry record represents an individual AI resource's metadata in the registry. This could be an MCP server (and associated tools), A2A agent, agent skill, or a custom resource with a custom schema.
 *
 * The record is processed asynchronously and returns HTTP 202 Accepted.
 */
export const createRegistryRecord: API.OperationMethod<
  CreateRegistryRecordRequest & RegionInput,
  CreateRegistryRecordResponse,
  CreateRegistryRecordError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6048, __c189, 0) as any as S.Schema<CreateRegistryRecordRequest>,
  output: __S(6049, __c189, 1) as any as S.Schema<CreateRegistryRecordResponse>,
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
  operationName: "CreateRegistryRecord",
  telemetry: TELEMETRY,
  span: "CreateRegistryRecord",
}));

export type CreateWorkloadIdentityError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new workload identity.
 */
export const createWorkloadIdentity: API.OperationMethod<
  CreateWorkloadIdentityRequest & RegionInput,
  CreateWorkloadIdentityResponse,
  CreateWorkloadIdentityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6112, __c191, 0) as any as S.Schema<CreateWorkloadIdentityRequest>,
  output: __S(6113, __c191, 1) as any as S.Schema<CreateWorkloadIdentityResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateWorkloadIdentity",
  telemetry: TELEMETRY,
  span: "CreateWorkloadIdentity",
}));

export type DeleteAgentRuntimeError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes an Amazon Bedrock AgentCore Runtime, or a single version of an AgentCore Runtime when you provide the version qualifier.
 */
export const deleteAgentRuntime: API.OperationMethod<
  DeleteAgentRuntimeRequest & RegionInput,
  DeleteAgentRuntimeResponse,
  DeleteAgentRuntimeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6144, __c192, 0) as any as S.Schema<DeleteAgentRuntimeRequest>,
  output: __S(6145, __c192, 1) as any as S.Schema<DeleteAgentRuntimeResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAgentRuntime",
  telemetry: TELEMETRY,
  span: "DeleteAgentRuntime",
}));

export type DeleteAgentRuntimeEndpointError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes an AgentCore Runtime endpoint.
 */
export const deleteAgentRuntimeEndpoint: API.OperationMethod<
  DeleteAgentRuntimeEndpointRequest & RegionInput,
  DeleteAgentRuntimeEndpointResponse,
  DeleteAgentRuntimeEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6176, __c193, 0) as any as S.Schema<DeleteAgentRuntimeEndpointRequest>,
  output: __S(6177, __c193, 1) as any as S.Schema<DeleteAgentRuntimeEndpointResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAgentRuntimeEndpoint",
  telemetry: TELEMETRY,
  span: "DeleteAgentRuntimeEndpoint",
}));

export type DeleteApiKeyCredentialProviderError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an API key credential provider.
 */
export const deleteApiKeyCredentialProvider: API.OperationMethod<
  DeleteApiKeyCredentialProviderRequest & RegionInput,
  DeleteApiKeyCredentialProviderResponse,
  DeleteApiKeyCredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6208, __c194, 0) as any as S.Schema<DeleteApiKeyCredentialProviderRequest>,
  output: __S(5088, __c159, 0) as any as S.Schema<DeleteApiKeyCredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteApiKeyCredentialProvider",
  telemetry: TELEMETRY,
  span: "DeleteApiKeyCredentialProvider",
}));

export type DeleteBrowserError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a custom browser.
 */
export const deleteBrowser: API.OperationMethod<
  DeleteBrowserRequest & RegionInput,
  DeleteBrowserResponse,
  DeleteBrowserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6240, __c195, 0) as any as S.Schema<DeleteBrowserRequest>,
  output: __S(6241, __c195, 1) as any as S.Schema<DeleteBrowserResponse>,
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
  operationName: "DeleteBrowser",
  telemetry: TELEMETRY,
  span: "DeleteBrowser",
}));

export type DeleteBrowserProfileError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a browser profile.
 */
export const deleteBrowserProfile: API.OperationMethod<
  DeleteBrowserProfileRequest & RegionInput,
  DeleteBrowserProfileResponse,
  DeleteBrowserProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6272, __c196, 0) as any as S.Schema<DeleteBrowserProfileRequest>,
  output: __S(6273, __c196, 1) as any as S.Schema<DeleteBrowserProfileResponse>,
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
  operationName: "DeleteBrowserProfile",
  telemetry: TELEMETRY,
  span: "DeleteBrowserProfile",
}));

export type DeleteCapacityProviderError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | RetryableConflictException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a capacity provider. Before you delete a capacity provider, disassociate all agent runtimes and runtime versions that reference it. If any references remain, the operation fails.
 */
export const deleteCapacityProvider: API.OperationMethod<
  DeleteCapacityProviderInput & RegionInput,
  DeleteCapacityProviderOutput,
  DeleteCapacityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6304, __c197, 0) as any as S.Schema<DeleteCapacityProviderInput>,
  output: __S(6305, __c197, 1) as any as S.Schema<DeleteCapacityProviderOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    RetryableConflictException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteCapacityProvider",
  telemetry: TELEMETRY,
  span: "DeleteCapacityProvider",
}));

export type DeleteCodeInterpreterError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a custom code interpreter.
 */
export const deleteCodeInterpreter: API.OperationMethod<
  DeleteCodeInterpreterRequest & RegionInput,
  DeleteCodeInterpreterResponse,
  DeleteCodeInterpreterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6336, __c198, 0) as any as S.Schema<DeleteCodeInterpreterRequest>,
  output: __S(6337, __c198, 1) as any as S.Schema<DeleteCodeInterpreterResponse>,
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
  operationName: "DeleteCodeInterpreter",
  telemetry: TELEMETRY,
  span: "DeleteCodeInterpreter",
}));

export type DeleteConfigurationBundleError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a configuration bundle and all of its versions.
 */
export const deleteConfigurationBundle: API.OperationMethod<
  DeleteConfigurationBundleRequest & RegionInput,
  DeleteConfigurationBundleResponse,
  DeleteConfigurationBundleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6368, __c199, 0) as any as S.Schema<DeleteConfigurationBundleRequest>,
  output: __S(6369, __c199, 1) as any as S.Schema<DeleteConfigurationBundleResponse>,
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
  operationName: "DeleteConfigurationBundle",
  telemetry: TELEMETRY,
  span: "DeleteConfigurationBundle",
}));

export type DeleteConsentPortalError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a consent portal.
 */
export const deleteConsentPortal: API.OperationMethod<
  DeleteConsentPortalRequest & RegionInput,
  DeleteConsentPortalResponse,
  DeleteConsentPortalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6400, __c200, 0) as any as S.Schema<DeleteConsentPortalRequest>,
  output: __S(5088, __c159, 0) as any as S.Schema<DeleteConsentPortalResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteConsentPortal",
  telemetry: TELEMETRY,
  span: "DeleteConsentPortal",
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
 * Deletes a dataset version or an entire dataset asynchronously. If `datasetVersion` is absent, deletes all versions and the dataset record itself. If provided, deletes only that specific version.
 */
export const deleteDataset: API.OperationMethod<
  DeleteDatasetRequest & RegionInput,
  DeleteDatasetResponse,
  DeleteDatasetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6432, __c201, 0) as any as S.Schema<DeleteDatasetRequest>,
  output: __S(6433, __c201, 1) as any as S.Schema<DeleteDatasetResponse>,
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

export type DeleteDatasetExamplesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes specific examples by ID from DRAFT. All example IDs are validated before any deletes occur. If any ID does not exist in DRAFT, the entire batch is rejected (all-or-nothing semantics).
 */
export const deleteDatasetExamples: API.OperationMethod<
  DeleteDatasetExamplesRequest & RegionInput,
  DeleteDatasetExamplesResponse,
  DeleteDatasetExamplesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6464, __c202, 0) as any as S.Schema<DeleteDatasetExamplesRequest>,
  output: __S(6465, __c202, 1) as any as S.Schema<DeleteDatasetExamplesResponse>,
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
  operationName: "DeleteDatasetExamples",
  telemetry: TELEMETRY,
  span: "DeleteDatasetExamples",
}));

export type DeleteEvaluatorError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a custom evaluator. Builtin evaluators cannot be deleted. The evaluator must not be referenced by any active online evaluation configurations.
 */
export const deleteEvaluator: API.OperationMethod<
  DeleteEvaluatorRequest & RegionInput,
  DeleteEvaluatorResponse,
  DeleteEvaluatorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6496, __c203, 0) as any as S.Schema<DeleteEvaluatorRequest>,
  output: __S(6497, __c203, 1) as any as S.Schema<DeleteEvaluatorResponse>,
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
  operationName: "DeleteEvaluator",
  telemetry: TELEMETRY,
  span: "DeleteEvaluator",
}));

export type DeleteGatewayError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a gateway.
 */
export const deleteGateway: API.OperationMethod<
  DeleteGatewayRequest & RegionInput,
  DeleteGatewayResponse,
  DeleteGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6528, __c204, 0) as any as S.Schema<DeleteGatewayRequest>,
  output: __S(6529, __c204, 1) as any as S.Schema<DeleteGatewayResponse>,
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
  operationName: "DeleteGateway",
  telemetry: TELEMETRY,
  span: "DeleteGateway",
}));

export type DeleteGatewayRateLimitError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a gateway rate limit.
 */
export const deleteGatewayRateLimit: API.OperationMethod<
  DeleteGatewayRateLimitRequest & RegionInput,
  DeleteGatewayRateLimitResponse,
  DeleteGatewayRateLimitError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6560, __c205, 0) as any as S.Schema<DeleteGatewayRateLimitRequest>,
  output: __S(6561, __c205, 1) as any as S.Schema<DeleteGatewayRateLimitResponse>,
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
  operationName: "DeleteGatewayRateLimit",
  telemetry: TELEMETRY,
  span: "DeleteGatewayRateLimit",
}));

export type DeleteGatewayRuleError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a gateway rule.
 */
export const deleteGatewayRule: API.OperationMethod<
  DeleteGatewayRuleRequest & RegionInput,
  DeleteGatewayRuleResponse,
  DeleteGatewayRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6592, __c206, 0) as any as S.Schema<DeleteGatewayRuleRequest>,
  output: __S(6593, __c206, 1) as any as S.Schema<DeleteGatewayRuleResponse>,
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
  operationName: "DeleteGatewayRule",
  telemetry: TELEMETRY,
  span: "DeleteGatewayRule",
}));

export type DeleteGatewayTargetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a gateway target.
 *
 * You cannot delete a target that is in a pending authorization state (`CREATE_PENDING_AUTH`, `UPDATE_PENDING_AUTH`, or `SYNCHRONIZE_PENDING_AUTH`). Wait for the authorization to complete or fail before deleting the target.
 */
export const deleteGatewayTarget: API.OperationMethod<
  DeleteGatewayTargetRequest & RegionInput,
  DeleteGatewayTargetResponse,
  DeleteGatewayTargetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6624, __c207, 0) as any as S.Schema<DeleteGatewayTargetRequest>,
  output: __S(6625, __c207, 1) as any as S.Schema<DeleteGatewayTargetResponse>,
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
  operationName: "DeleteGatewayTarget",
  telemetry: TELEMETRY,
  span: "DeleteGatewayTarget",
}));

export type DeleteHarnessError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Operation to delete a Harness.
 */
export const deleteHarness: API.OperationMethod<
  DeleteHarnessRequest & RegionInput,
  DeleteHarnessResponse,
  DeleteHarnessError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6656, __c208, 0) as any as S.Schema<DeleteHarnessRequest>,
  output: __S(6657, __c208, 1) as any as S.Schema<DeleteHarnessResponse>,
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
  operationName: "DeleteHarness",
  telemetry: TELEMETRY,
  span: "DeleteHarness",
}));

export type DeleteHarnessEndpointError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Operation to delete a harness endpoint.
 */
export const deleteHarnessEndpoint: API.OperationMethod<
  DeleteHarnessEndpointRequest & RegionInput,
  DeleteHarnessEndpointResponse,
  DeleteHarnessEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6688, __c209, 0) as any as S.Schema<DeleteHarnessEndpointRequest>,
  output: __S(5280, __c165, 0) as any as S.Schema<DeleteHarnessEndpointResponse>,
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
  operationName: "DeleteHarnessEndpoint",
  telemetry: TELEMETRY,
  span: "DeleteHarnessEndpoint",
}));

export type DeleteMemoryError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceException
  | ThrottledException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an Amazon Bedrock AgentCore Memory resource. When you delete a memory resource, it is permanently removed.
 */
export const deleteMemory: API.OperationMethod<
  DeleteMemoryInput & RegionInput,
  DeleteMemoryOutput,
  DeleteMemoryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6720, __c210, 0) as any as S.Schema<DeleteMemoryInput>,
  output: __S(6721, __c210, 1) as any as S.Schema<DeleteMemoryOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ServiceException,
    ThrottledException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteMemory",
  telemetry: TELEMETRY,
  span: "DeleteMemory",
}));

export type DeleteOauth2CredentialProviderError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an OAuth2 credential provider.
 */
export const deleteOauth2CredentialProvider: API.OperationMethod<
  DeleteOauth2CredentialProviderRequest & RegionInput,
  DeleteOauth2CredentialProviderResponse,
  DeleteOauth2CredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6752, __c211, 0) as any as S.Schema<DeleteOauth2CredentialProviderRequest>,
  output: __S(5088, __c159, 0) as any as S.Schema<DeleteOauth2CredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteOauth2CredentialProvider",
  telemetry: TELEMETRY,
  span: "DeleteOauth2CredentialProvider",
}));

export type DeleteOnlineEvaluationConfigError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an online evaluation configuration and stops any ongoing evaluation processes associated with it.
 */
export const deleteOnlineEvaluationConfig: API.OperationMethod<
  DeleteOnlineEvaluationConfigRequest & RegionInput,
  DeleteOnlineEvaluationConfigResponse,
  DeleteOnlineEvaluationConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6784, __c212, 0) as any as S.Schema<DeleteOnlineEvaluationConfigRequest>,
  output: __S(6785, __c212, 1) as any as S.Schema<DeleteOnlineEvaluationConfigResponse>,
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
  operationName: "DeleteOnlineEvaluationConfig",
  telemetry: TELEMETRY,
  span: "DeleteOnlineEvaluationConfig",
}));

export type DeletePaymentConnectorError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a payment connector.
 */
export const deletePaymentConnector: API.OperationMethod<
  DeletePaymentConnectorRequest & RegionInput,
  DeletePaymentConnectorResponse,
  DeletePaymentConnectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6816, __c213, 0) as any as S.Schema<DeletePaymentConnectorRequest>,
  output: __S(6817, __c213, 1) as any as S.Schema<DeletePaymentConnectorResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePaymentConnector",
  telemetry: TELEMETRY,
  span: "DeletePaymentConnector",
}));

export type DeletePaymentCredentialProviderError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a payment credential provider and its associated stored credentials.
 */
export const deletePaymentCredentialProvider: API.OperationMethod<
  DeletePaymentCredentialProviderRequest & RegionInput,
  DeletePaymentCredentialProviderResponse,
  DeletePaymentCredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6848, __c214, 0) as any as S.Schema<DeletePaymentCredentialProviderRequest>,
  output: __S(5088, __c159, 0) as any as S.Schema<DeletePaymentCredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePaymentCredentialProvider",
  telemetry: TELEMETRY,
  span: "DeletePaymentCredentialProvider",
}));

export type DeletePaymentManagerError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes a payment manager. All payment connectors associated with the payment manager must be deleted before the payment manager can be deleted. This operation initiates the deletion process asynchronously.
 */
export const deletePaymentManager: API.OperationMethod<
  DeletePaymentManagerRequest & RegionInput,
  DeletePaymentManagerResponse,
  DeletePaymentManagerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6880, __c215, 0) as any as S.Schema<DeletePaymentManagerRequest>,
  output: __S(6881, __c215, 1) as any as S.Schema<DeletePaymentManagerResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePaymentManager",
  telemetry: TELEMETRY,
  span: "DeletePaymentManager",
}));

export type DeletePolicyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an existing policy from the AgentCore Policy system. Once deleted, the policy can no longer be used for agent behavior control and all references to it become invalid. This is an asynchronous operation. Use the `GetPolicy` operation to poll the `status` field to track completion.
 */
export const deletePolicy: API.OperationMethod<
  DeletePolicyRequest & RegionInput,
  DeletePolicyResponse,
  DeletePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6912, __c216, 0) as any as S.Schema<DeletePolicyRequest>,
  output: __S(5888, __c184, 0) as any as S.Schema<DeletePolicyResponse>,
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
  operationName: "DeletePolicy",
  telemetry: TELEMETRY,
  span: "DeletePolicy",
}));

export type DeletePolicyEngineError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes an existing policy engine from the AgentCore Policy system. The policy engine must not have any associated policies before deletion. Once deleted, the policy engine and all its configurations become unavailable for policy management and evaluation. This is an asynchronous operation. Use the `GetPolicyEngine` operation to poll the `status` field to track completion.
 */
export const deletePolicyEngine: API.OperationMethod<
  DeletePolicyEngineRequest & RegionInput,
  DeletePolicyEngineResponse,
  DeletePolicyEngineError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6944, __c217, 0) as any as S.Schema<DeletePolicyEngineRequest>,
  output: __S(5963, __c186, 11) as any as S.Schema<DeletePolicyEngineResponse>,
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
  operationName: "DeletePolicyEngine",
  telemetry: TELEMETRY,
  span: "DeletePolicyEngine",
}));

export type DeleteRegistryError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a registry. The registry must contain zero records before it can be deleted. This operation initiates the deletion process asynchronously.
 */
export const deleteRegistry: API.OperationMethod<
  DeleteRegistryRequest & RegionInput,
  DeleteRegistryResponse,
  DeleteRegistryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(6976, __c218, 0) as any as S.Schema<DeleteRegistryRequest>,
  output: __S(6977, __c218, 1) as any as S.Schema<DeleteRegistryResponse>,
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
  operationName: "DeleteRegistry",
  telemetry: TELEMETRY,
  span: "DeleteRegistry",
}));

export type DeleteRegistryRecordError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a registry record. The record's status transitions to `DELETING` and the record is removed asynchronously.
 */
export const deleteRegistryRecord: API.OperationMethod<
  DeleteRegistryRecordRequest & RegionInput,
  DeleteRegistryRecordResponse,
  DeleteRegistryRecordError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7008, __c219, 0) as any as S.Schema<DeleteRegistryRecordRequest>,
  output: __S(5088, __c159, 0) as any as S.Schema<DeleteRegistryRecordResponse>,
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
  operationName: "DeleteRegistryRecord",
  telemetry: TELEMETRY,
  span: "DeleteRegistryRecord",
}));

export type DeleteResourcePolicyError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the resource-based policy for a specified resource.
 *
 * This feature is currently available only for AgentCore Runtime and Gateway.
 */
export const deleteResourcePolicy: API.OperationMethod<
  DeleteResourcePolicyRequest & RegionInput,
  DeleteResourcePolicyResponse,
  DeleteResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7040, __c220, 0) as any as S.Schema<DeleteResourcePolicyRequest>,
  output: __S(5088, __c159, 0) as any as S.Schema<DeleteResourcePolicyResponse>,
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
  operationName: "DeleteResourcePolicy",
  telemetry: TELEMETRY,
  span: "DeleteResourcePolicy",
}));

export type DeleteWorkloadIdentityError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a workload identity.
 */
export const deleteWorkloadIdentity: API.OperationMethod<
  DeleteWorkloadIdentityRequest & RegionInput,
  DeleteWorkloadIdentityResponse,
  DeleteWorkloadIdentityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7072, __c221, 0) as any as S.Schema<DeleteWorkloadIdentityRequest>,
  output: __S(5088, __c159, 0) as any as S.Schema<DeleteWorkloadIdentityResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteWorkloadIdentity",
  telemetry: TELEMETRY,
  span: "DeleteWorkloadIdentity",
}));

export type GetAgentInsightStoreError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets the default Agent Insight Store for your account. AgentCore provides one Agent Insight Store for each account, so you don't create it yourself.
 */
export const getAgentInsightStore: API.OperationMethod<
  GetAgentInsightStoreRequest & RegionInput,
  GetAgentInsightStoreResponse,
  GetAgentInsightStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7104, __c222, 0) as any as S.Schema<GetAgentInsightStoreRequest>,
  output: __S(7105, __c222, 1) as any as S.Schema<GetAgentInsightStoreResponse>,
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
  operationName: "GetAgentInsightStore",
  telemetry: TELEMETRY,
  span: "GetAgentInsightStore",
}));

export type GetAgentRuntimeError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets an Amazon Bedrock AgentCore Runtime.
 */
export const getAgentRuntime: API.OperationMethod<
  GetAgentRuntimeRequest & RegionInput,
  GetAgentRuntimeResponse,
  GetAgentRuntimeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7168, __c224, 0) as any as S.Schema<GetAgentRuntimeRequest>,
  output: __S(7169, __c224, 1) as any as S.Schema<GetAgentRuntimeResponse>,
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
  operationName: "GetAgentRuntime",
  telemetry: TELEMETRY,
  span: "GetAgentRuntime",
}));

export type GetAgentRuntimeEndpointError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about an Amazon Secure AgentEndpoint.
 */
export const getAgentRuntimeEndpoint: API.OperationMethod<
  GetAgentRuntimeEndpointRequest & RegionInput,
  GetAgentRuntimeEndpointResponse,
  GetAgentRuntimeEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7232, __c226, 0) as any as S.Schema<GetAgentRuntimeEndpointRequest>,
  output: __S(7233, __c226, 1) as any as S.Schema<GetAgentRuntimeEndpointResponse>,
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
  operationName: "GetAgentRuntimeEndpoint",
  telemetry: TELEMETRY,
  span: "GetAgentRuntimeEndpoint",
}));

export type GetApiKeyCredentialProviderError =
  | AccessDeniedException
  | DecryptionFailure
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about an API key credential provider.
 */
export const getApiKeyCredentialProvider: API.OperationMethod<
  GetApiKeyCredentialProviderRequest & RegionInput,
  GetApiKeyCredentialProviderResponse,
  GetApiKeyCredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7264, __c227, 0) as any as S.Schema<GetApiKeyCredentialProviderRequest>,
  output: __S(7296, __c228, 0) as any as S.Schema<GetApiKeyCredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    DecryptionFailure,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetApiKeyCredentialProvider",
  telemetry: TELEMETRY,
  span: "GetApiKeyCredentialProvider",
}));

export type GetBrowserError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Gets information about a custom browser.
 */
export const getBrowser: API.OperationMethod<
  GetBrowserRequest & RegionInput,
  GetBrowserResponse,
  GetBrowserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7328, __c229, 0) as any as S.Schema<GetBrowserRequest>,
  output: __S(7329, __c229, 1) as any as S.Schema<GetBrowserResponse>,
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
  operationName: "GetBrowser",
  telemetry: TELEMETRY,
  span: "GetBrowser",
}));

export type GetBrowserProfileError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about a browser profile.
 */
export const getBrowserProfile: API.OperationMethod<
  GetBrowserProfileRequest & RegionInput,
  GetBrowserProfileResponse,
  GetBrowserProfileError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7360, __c230, 0) as any as S.Schema<GetBrowserProfileRequest>,
  output: __S(7392, __c231, 0) as any as S.Schema<GetBrowserProfileResponse>,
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
  operationName: "GetBrowserProfile",
  telemetry: TELEMETRY,
  span: "GetBrowserProfile",
}));

export type GetCapacityProviderError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a capacity provider, including its status, permissions configuration, and compute configuration.
 */
export const getCapacityProvider: API.OperationMethod<
  GetCapacityProviderInput & RegionInput,
  GetCapacityProviderOutput,
  GetCapacityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7424, __c232, 0) as any as S.Schema<GetCapacityProviderInput>,
  output: __S(7425, __c232, 1) as any as S.Schema<GetCapacityProviderOutput>,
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
  operationName: "GetCapacityProvider",
  telemetry: TELEMETRY,
  span: "GetCapacityProvider",
}));

export type GetCodeInterpreterError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Gets information about a custom code interpreter.
 */
export const getCodeInterpreter: API.OperationMethod<
  GetCodeInterpreterRequest & RegionInput,
  GetCodeInterpreterResponse,
  GetCodeInterpreterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7456, __c233, 0) as any as S.Schema<GetCodeInterpreterRequest>,
  output: __S(7457, __c233, 1) as any as S.Schema<GetCodeInterpreterResponse>,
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
  operationName: "GetCodeInterpreter",
  telemetry: TELEMETRY,
  span: "GetCodeInterpreter",
}));

export type GetConfigurationBundleError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets the latest version of a configuration bundle. By default, returns the latest version on the mainline branch. Use `GetConfigurationBundleVersion` to retrieve a specific historical version.
 */
export const getConfigurationBundle: API.OperationMethod<
  GetConfigurationBundleRequest & RegionInput,
  GetConfigurationBundleResponse,
  GetConfigurationBundleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7488, __c234, 0) as any as S.Schema<GetConfigurationBundleRequest>,
  output: __S(7489, __c234, 1) as any as S.Schema<GetConfigurationBundleResponse>,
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
  operationName: "GetConfigurationBundle",
  telemetry: TELEMETRY,
  span: "GetConfigurationBundle",
}));

export type GetConfigurationBundleVersionError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Gets a specific version of a configuration bundle by its version identifier.
 */
export const getConfigurationBundleVersion: API.OperationMethod<
  GetConfigurationBundleVersionRequest & RegionInput,
  GetConfigurationBundleVersionResponse,
  GetConfigurationBundleVersionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7552, __c236, 0) as any as S.Schema<GetConfigurationBundleVersionRequest>,
  output: __S(7553, __c236, 1) as any as S.Schema<GetConfigurationBundleVersionResponse>,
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
  operationName: "GetConfigurationBundleVersion",
  telemetry: TELEMETRY,
  span: "GetConfigurationBundleVersion",
}));

export type GetConsentPortalError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a consent portal.
 */
export const getConsentPortal: API.OperationMethod<
  GetConsentPortalRequest & RegionInput,
  GetConsentPortalResponse,
  GetConsentPortalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7584, __c237, 0) as any as S.Schema<GetConsentPortalRequest>,
  output: __S(4513, __c141, 1) as any as S.Schema<GetConsentPortalResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetConsentPortal",
  telemetry: TELEMETRY,
  span: "GetConsentPortal",
}));

export type GetDatasetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves dataset metadata. Use the `datasetVersion` query parameter to retrieve a specific version's metadata. If absent, defaults to DRAFT. For paginated example content, use `ListDatasetExamples`.
 */
export const getDataset: API.OperationMethod<
  GetDatasetRequest & RegionInput,
  GetDatasetResponse,
  GetDatasetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7616, __c238, 0) as any as S.Schema<GetDatasetRequest>,
  output: __S(7617, __c238, 1) as any as S.Schema<GetDatasetResponse>,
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
  operationName: "GetDataset",
  telemetry: TELEMETRY,
  span: "GetDataset",
}));

export type GetEvaluatorError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves detailed information about an evaluator, including its configuration, status, and metadata. Works with both built-in and custom evaluators.
 */
export const getEvaluator: API.OperationMethod<
  GetEvaluatorRequest & RegionInput,
  GetEvaluatorResponse,
  GetEvaluatorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7680, __c240, 0) as any as S.Schema<GetEvaluatorRequest>,
  output: __S(7681, __c240, 1) as any as S.Schema<GetEvaluatorResponse>,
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
  operationName: "GetEvaluator",
  telemetry: TELEMETRY,
  span: "GetEvaluator",
}));

export type GetGatewayError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a specific Gateway.
 */
export const getGateway: API.OperationMethod<
  GetGatewayRequest & RegionInput,
  GetGatewayResponse,
  GetGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7712, __c241, 0) as any as S.Schema<GetGatewayRequest>,
  output: __S(4753, __c148, 17) as any as S.Schema<GetGatewayResponse>,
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
  operationName: "GetGateway",
  telemetry: TELEMETRY,
  span: "GetGateway",
}));

export type GetGatewayRateLimitError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a gateway rate limit.
 */
export const getGatewayRateLimit: API.OperationMethod<
  GetGatewayRateLimitRequest & RegionInput,
  GetGatewayRateLimitResponse,
  GetGatewayRateLimitError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7744, __c242, 0) as any as S.Schema<GetGatewayRateLimitRequest>,
  output: __S(2916, __c91, 4) as any as S.Schema<GetGatewayRateLimitResponse>,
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
  operationName: "GetGatewayRateLimit",
  telemetry: TELEMETRY,
  span: "GetGatewayRateLimit",
}));

export type GetGatewayRuleError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves detailed information about a specific gateway rule.
 */
export const getGatewayRule: API.OperationMethod<
  GetGatewayRuleRequest & RegionInput,
  GetGatewayRuleResponse,
  GetGatewayRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7776, __c243, 0) as any as S.Schema<GetGatewayRuleRequest>,
  output: __S(7808, __c244, 0) as any as S.Schema<GetGatewayRuleResponse>,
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
  operationName: "GetGatewayRule",
  telemetry: TELEMETRY,
  span: "GetGatewayRule",
}));

export type GetGatewayTargetError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a specific gateway target.
 */
export const getGatewayTarget: API.OperationMethod<
  GetGatewayTargetRequest & RegionInput,
  GetGatewayTargetResponse,
  GetGatewayTargetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7840, __c245, 0) as any as S.Schema<GetGatewayTargetRequest>,
  output: __S(5007, __c156, 15) as any as S.Schema<GetGatewayTargetResponse>,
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
  operationName: "GetGatewayTarget",
  telemetry: TELEMETRY,
  span: "GetGatewayTarget",
}));

export type GetHarnessError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Operation to get a single harness.
 */
export const getHarness: API.OperationMethod<
  GetHarnessRequest & RegionInput,
  GetHarnessResponse,
  GetHarnessError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7872, __c246, 0) as any as S.Schema<GetHarnessRequest>,
  output: __S(5184, __c162, 0) as any as S.Schema<GetHarnessResponse>,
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
  operationName: "GetHarness",
  telemetry: TELEMETRY,
  span: "GetHarness",
}));

export type GetHarnessEndpointError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Operation to get a single harness endpoint.
 */
export const getHarnessEndpoint: API.OperationMethod<
  GetHarnessEndpointRequest & RegionInput,
  GetHarnessEndpointResponse,
  GetHarnessEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7904, __c247, 0) as any as S.Schema<GetHarnessEndpointRequest>,
  output: __S(5280, __c165, 0) as any as S.Schema<GetHarnessEndpointResponse>,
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
  operationName: "GetHarnessEndpoint",
  telemetry: TELEMETRY,
  span: "GetHarnessEndpoint",
}));

export type GetMemoryError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ServiceException
  | ThrottledException
  | ValidationException
  | CommonErrors;
/**
 * Retrieve an existing Amazon Bedrock AgentCore Memory resource.
 */
export const getMemory: API.OperationMethod<
  GetMemoryInput & RegionInput,
  GetMemoryOutput,
  GetMemoryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7936, __c248, 0) as any as S.Schema<GetMemoryInput>,
  output: __S(7937, __c248, 1) as any as S.Schema<GetMemoryOutput>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    ServiceException,
    ThrottledException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetMemory",
  telemetry: TELEMETRY,
  span: "GetMemory",
}));

export type GetOauth2CredentialProviderError =
  | AccessDeniedException
  | DecryptionFailure
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about an OAuth2 credential provider.
 */
export const getOauth2CredentialProvider: API.OperationMethod<
  GetOauth2CredentialProviderRequest & RegionInput,
  GetOauth2CredentialProviderResponse,
  GetOauth2CredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(7968, __c249, 0) as any as S.Schema<GetOauth2CredentialProviderRequest>,
  output: __S(7969, __c249, 1) as any as S.Schema<GetOauth2CredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    DecryptionFailure,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOauth2CredentialProvider",
  telemetry: TELEMETRY,
  span: "GetOauth2CredentialProvider",
}));

export type GetOnlineEvaluationConfigError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves detailed information about an online evaluation configuration, including its rules, data sources, evaluators, and execution status.
 */
export const getOnlineEvaluationConfig: API.OperationMethod<
  GetOnlineEvaluationConfigRequest & RegionInput,
  GetOnlineEvaluationConfigResponse,
  GetOnlineEvaluationConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8000, __c250, 0) as any as S.Schema<GetOnlineEvaluationConfigRequest>,
  output: __S(8001, __c250, 1) as any as S.Schema<GetOnlineEvaluationConfigResponse>,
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
  operationName: "GetOnlineEvaluationConfig",
  telemetry: TELEMETRY,
  span: "GetOnlineEvaluationConfig",
}));

export type GetPaymentConnectorError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a specific payment connector.
 */
export const getPaymentConnector: API.OperationMethod<
  GetPaymentConnectorRequest & RegionInput,
  GetPaymentConnectorResponse,
  GetPaymentConnectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8032, __c251, 0) as any as S.Schema<GetPaymentConnectorRequest>,
  output: __S(8033, __c251, 1) as any as S.Schema<GetPaymentConnectorResponse>,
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
  operationName: "GetPaymentConnector",
  telemetry: TELEMETRY,
  span: "GetPaymentConnector",
}));

export type GetPaymentCredentialProviderError =
  | AccessDeniedException
  | DecryptionFailure
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a specific payment credential provider.
 */
export const getPaymentCredentialProvider: API.OperationMethod<
  GetPaymentCredentialProviderRequest & RegionInput,
  GetPaymentCredentialProviderResponse,
  GetPaymentCredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<GetPaymentCredentialProviderRequest>,
  output: __S(1, __c0, 1) as any as S.Schema<GetPaymentCredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    DecryptionFailure,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPaymentCredentialProvider",
  telemetry: TELEMETRY,
  span: "GetPaymentCredentialProvider",
}));

export type GetPaymentManagerError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a specific payment manager.
 */
export const getPaymentManager: API.OperationMethod<
  GetPaymentManagerRequest & RegionInput,
  GetPaymentManagerResponse,
  GetPaymentManagerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c1, 0) as any as S.Schema<GetPaymentManagerRequest>,
  output: __S(33, __c1, 1) as any as S.Schema<GetPaymentManagerResponse>,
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
  operationName: "GetPaymentManager",
  telemetry: TELEMETRY,
  span: "GetPaymentManager",
}));

export type GetPolicyError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves detailed information about a specific policy within the AgentCore Policy system. This operation returns the complete policy definition, metadata, and current status, allowing administrators to review and manage policy configurations.
 */
export const getPolicy: API.OperationMethod<
  GetPolicyRequest & RegionInput,
  GetPolicyResponse,
  GetPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c2, 0) as any as S.Schema<GetPolicyRequest>,
  output: __S(5888, __c184, 0) as any as S.Schema<GetPolicyResponse>,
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
  operationName: "GetPolicy",
  telemetry: TELEMETRY,
  span: "GetPolicy",
}));

export type GetPolicyEngineError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves detailed information about a specific policy engine within the AgentCore Policy system. This operation returns the complete policy engine configuration, metadata, and current status, allowing administrators to review and manage policy engine settings.
 */
export const getPolicyEngine: API.OperationMethod<
  GetPolicyEngineRequest & RegionInput,
  GetPolicyEngineResponse,
  GetPolicyEngineError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c3, 0) as any as S.Schema<GetPolicyEngineRequest>,
  output: __S(5963, __c186, 11) as any as S.Schema<GetPolicyEngineResponse>,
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
  operationName: "GetPolicyEngine",
  telemetry: TELEMETRY,
  span: "GetPolicyEngine",
}));

export type GetPolicyEngineSummaryError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a metadata-only summary of a specific policy engine without decrypting customer content. This lightweight read operation returns resource identifiers, status, timestamps, and the encryption key ARN, but does not include the description or status reasons. Because this operation does not require access to the customer's KMS key, it is suitable for resource discovery, inventory, and integration scenarios where only metadata is needed.
 */
export const getPolicyEngineSummary: API.OperationMethod<
  GetPolicyEngineSummaryRequest & RegionInput,
  GetPolicyEngineSummaryResponse,
  GetPolicyEngineSummaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c4, 0) as any as S.Schema<GetPolicyEngineSummaryRequest>,
  output: __S(160, __c5, 0) as any as S.Schema<GetPolicyEngineSummaryResponse>,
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
  operationName: "GetPolicyEngineSummary",
  telemetry: TELEMETRY,
  span: "GetPolicyEngineSummary",
}));

export type GetPolicyGenerationError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a policy generation request within the AgentCore Policy system. Policy generation converts natural language descriptions into Dogwood policy statements using AI-powered translation, enabling non-technical users to create policies.
 */
export const getPolicyGeneration: API.OperationMethod<
  GetPolicyGenerationRequest & RegionInput,
  GetPolicyGenerationResponse,
  GetPolicyGenerationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c6, 0) as any as S.Schema<GetPolicyGenerationRequest>,
  output: __S(256, __c8, 0) as any as S.Schema<GetPolicyGenerationResponse>,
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
  operationName: "GetPolicyGeneration",
  telemetry: TELEMETRY,
  span: "GetPolicyGeneration",
}));

export type GetPolicyGenerationSummaryError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a metadata-only summary of a specific policy generation request without decrypting customer content. This lightweight read operation returns resource identifiers, status, timestamps, and findings, but does not include status reasons. Because this operation does not require access to the customer's KMS key, it is suitable for resource discovery, inventory, and integration scenarios where only metadata is needed.
 */
export const getPolicyGenerationSummary: API.OperationMethod<
  GetPolicyGenerationSummaryRequest & RegionInput,
  GetPolicyGenerationSummaryResponse,
  GetPolicyGenerationSummaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c9, 0) as any as S.Schema<GetPolicyGenerationSummaryRequest>,
  output: __S(320, __c10, 0) as any as S.Schema<GetPolicyGenerationSummaryResponse>,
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
  operationName: "GetPolicyGenerationSummary",
  telemetry: TELEMETRY,
  span: "GetPolicyGenerationSummary",
}));

export type GetPolicySummaryError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a metadata-only summary of a specific policy without decrypting customer content. This lightweight read operation returns resource identifiers, status, and timestamps, but does not include the policy definition, description, or status reasons. Because this operation does not require access to the customer's KMS key, it is suitable for resource discovery, inventory, and integration scenarios where only metadata is needed.
 */
export const getPolicySummary: API.OperationMethod<
  GetPolicySummaryRequest & RegionInput,
  GetPolicySummaryResponse,
  GetPolicySummaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c11, 0) as any as S.Schema<GetPolicySummaryRequest>,
  output: __S(384, __c12, 0) as any as S.Schema<GetPolicySummaryResponse>,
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
  operationName: "GetPolicySummary",
  telemetry: TELEMETRY,
  span: "GetPolicySummary",
}));

export type GetRegistryError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a specific registry.
 */
export const getRegistry: API.OperationMethod<
  GetRegistryRequest & RegionInput,
  GetRegistryResponse,
  GetRegistryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c13, 0) as any as S.Schema<GetRegistryRequest>,
  output: __S(448, __c14, 0) as any as S.Schema<GetRegistryResponse>,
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
  operationName: "GetRegistry",
  telemetry: TELEMETRY,
  span: "GetRegistry",
}));

export type GetRegistryRecordError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a specific registry record.
 */
export const getRegistryRecord: API.OperationMethod<
  GetRegistryRecordRequest & RegionInput,
  GetRegistryRecordResponse,
  GetRegistryRecordError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c15, 0) as any as S.Schema<GetRegistryRecordRequest>,
  output: __S(512, __c16, 0) as any as S.Schema<GetRegistryRecordResponse>,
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
  operationName: "GetRegistryRecord",
  telemetry: TELEMETRY,
  span: "GetRegistryRecord",
}));

export type GetResourcePolicyError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the resource-based policy for a specified resource.
 *
 * This feature is currently available only for AgentCore Runtime and Gateway.
 */
export const getResourcePolicy: API.OperationMethod<
  GetResourcePolicyRequest & RegionInput,
  GetResourcePolicyResponse,
  GetResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c17, 0) as any as S.Schema<GetResourcePolicyRequest>,
  output: __S(545, __c17, 1) as any as S.Schema<GetResourcePolicyResponse>,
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
  operationName: "GetResourcePolicy",
  telemetry: TELEMETRY,
  span: "GetResourcePolicy",
}));

export type GetTokenVaultError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a token vault.
 */
export const getTokenVault: API.OperationMethod<
  GetTokenVaultRequest & RegionInput,
  GetTokenVaultResponse,
  GetTokenVaultError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(576, __c18, 0) as any as S.Schema<GetTokenVaultRequest>,
  output: __S(609, __c19, 1) as any as S.Schema<GetTokenVaultResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTokenVault",
  telemetry: TELEMETRY,
  span: "GetTokenVault",
}));

export type GetWorkloadIdentityError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves information about a workload identity.
 */
export const getWorkloadIdentity: API.OperationMethod<
  GetWorkloadIdentityRequest & RegionInput,
  GetWorkloadIdentityResponse,
  GetWorkloadIdentityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(640, __c20, 0) as any as S.Schema<GetWorkloadIdentityRequest>,
  output: __S(672, __c21, 0) as any as S.Schema<GetWorkloadIdentityResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetWorkloadIdentity",
  telemetry: TELEMETRY,
  span: "GetWorkloadIdentity",
}));

export type ListAgentInsightStoresError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the Agent Insight Stores in your account. Each account has one default Agent Insight Store, so the response contains at most one store.
 */
export const listAgentInsightStores: API.PaginatedOperationMethod<
  ListAgentInsightStoresRequest & RegionInput,
  ListAgentInsightStoresResponse,
  ListAgentInsightStoresError,
  Credentials | HttpClient.HttpClient,
  AgentInsightStoreSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(704, __c22, 0) as any as S.Schema<ListAgentInsightStoresRequest>,
  output: __S(707, __c22, 3) as any as S.Schema<ListAgentInsightStoresResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAgentInsightStores",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "agentInsightStores",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAgentInsightStores",
})) as any;

export type ListAgentRuntimeEndpointsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all endpoints for a specific Amazon Secure Agent.
 */
export const listAgentRuntimeEndpoints: API.PaginatedOperationMethod<
  ListAgentRuntimeEndpointsRequest & RegionInput,
  ListAgentRuntimeEndpointsResponse,
  ListAgentRuntimeEndpointsError,
  Credentials | HttpClient.HttpClient,
  AgentRuntimeEndpoint
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(736, __c23, 0) as any as S.Schema<ListAgentRuntimeEndpointsRequest>,
  output: __S(739, __c23, 3) as any as S.Schema<ListAgentRuntimeEndpointsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAgentRuntimeEndpoints",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "runtimeEndpoints",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAgentRuntimeEndpoints",
})) as any;

export type ListAgentRuntimesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all Amazon Secure Agents in your account.
 */
export const listAgentRuntimes: API.PaginatedOperationMethod<
  ListAgentRuntimesRequest & RegionInput,
  ListAgentRuntimesResponse,
  ListAgentRuntimesError,
  Credentials | HttpClient.HttpClient,
  AgentRuntime
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(768, __c24, 0) as any as S.Schema<ListAgentRuntimesRequest>,
  output: __S(802, __c25, 2) as any as S.Schema<ListAgentRuntimesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAgentRuntimes",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "agentRuntimes",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAgentRuntimes",
})) as any;

export type ListAgentRuntimeVersionsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all versions of a specific Amazon Secure Agent.
 */
export const listAgentRuntimeVersions: API.PaginatedOperationMethod<
  ListAgentRuntimeVersionsRequest & RegionInput,
  ListAgentRuntimeVersionsResponse,
  ListAgentRuntimeVersionsError,
  Credentials | HttpClient.HttpClient,
  AgentRuntime
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(832, __c26, 0) as any as S.Schema<ListAgentRuntimeVersionsRequest>,
  output: __S(802, __c25, 2) as any as S.Schema<ListAgentRuntimeVersionsResponse>,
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
  operationName: "ListAgentRuntimeVersions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "agentRuntimes",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAgentRuntimeVersions",
})) as any;

export type ListAgentRuntimeVersionsByCapacityProviderError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the agent runtime versions that are associated with a capacity provider. Use this operation to identify the runtimes you must disassociate before you can delete the capacity provider. Results are paginated; use the `nextToken` parameter to retrieve additional results.
 */
export const listAgentRuntimeVersionsByCapacityProvider: API.PaginatedOperationMethod<
  ListAgentRuntimeVersionsByCapacityProviderInput & RegionInput,
  ListAgentRuntimeVersionsByCapacityProviderOutput,
  ListAgentRuntimeVersionsByCapacityProviderError,
  Credentials | HttpClient.HttpClient,
  AgentRuntimeVersionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(864, __c27, 0) as any as S.Schema<ListAgentRuntimeVersionsByCapacityProviderInput>,
  output: __S(867, __c27, 3) as any as S.Schema<ListAgentRuntimeVersionsByCapacityProviderOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAgentRuntimeVersionsByCapacityProvider",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "agentRuntimes",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAgentRuntimeVersionsByCapacityProvider",
})) as any;

export type ListApiKeyCredentialProvidersError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Lists all API key credential providers in your account.
 */
export const listApiKeyCredentialProviders: API.PaginatedOperationMethod<
  ListApiKeyCredentialProvidersRequest & RegionInput,
  ListApiKeyCredentialProvidersResponse,
  ListApiKeyCredentialProvidersError,
  Credentials | HttpClient.HttpClient,
  ApiKeyCredentialProviderItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(896, __c28, 0) as any as S.Schema<ListApiKeyCredentialProvidersRequest>,
  output: __S(899, __c28, 3) as any as S.Schema<ListApiKeyCredentialProvidersResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListApiKeyCredentialProviders",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "credentialProviders",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListApiKeyCredentialProviders",
})) as any;

export type ListBrowserProfilesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all browser profiles in your account.
 */
export const listBrowserProfiles: API.PaginatedOperationMethod<
  ListBrowserProfilesRequest & RegionInput,
  ListBrowserProfilesResponse,
  ListBrowserProfilesError,
  Credentials | HttpClient.HttpClient,
  BrowserProfileSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(928, __c29, 0) as any as S.Schema<ListBrowserProfilesRequest>,
  output: __S(930, __c29, 2) as any as S.Schema<ListBrowserProfilesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListBrowserProfiles",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "profileSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBrowserProfiles",
})) as any;

export type ListBrowsersError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all custom browsers in your account.
 */
export const listBrowsers: API.PaginatedOperationMethod<
  ListBrowsersRequest & RegionInput,
  ListBrowsersResponse,
  ListBrowsersError,
  Credentials | HttpClient.HttpClient,
  BrowserSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(960, __c30, 0) as any as S.Schema<ListBrowsersRequest>,
  output: __S(963, __c30, 3) as any as S.Schema<ListBrowsersResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListBrowsers",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "browserSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBrowsers",
})) as any;

export type ListCapacityProvidersError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the capacity providers in your account and returns summary information for each one. To retrieve the full configuration for a specific capacity provider, use `GetCapacityProvider`. Results are paginated; use the `nextToken` parameter to retrieve additional results.
 */
export const listCapacityProviders: API.PaginatedOperationMethod<
  ListCapacityProvidersInput & RegionInput,
  ListCapacityProvidersOutput,
  ListCapacityProvidersError,
  Credentials | HttpClient.HttpClient,
  CapacityProviderSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(992, __c31, 0) as any as S.Schema<ListCapacityProvidersInput>,
  output: __S(995, __c31, 3) as any as S.Schema<ListCapacityProvidersOutput>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCapacityProviders",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "capacityProviders",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCapacityProviders",
})) as any;

export type ListCodeInterpretersError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all custom code interpreters in your account.
 */
export const listCodeInterpreters: API.PaginatedOperationMethod<
  ListCodeInterpretersRequest & RegionInput,
  ListCodeInterpretersResponse,
  ListCodeInterpretersError,
  Credentials | HttpClient.HttpClient,
  CodeInterpreterSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1024, __c32, 0) as any as S.Schema<ListCodeInterpretersRequest>,
  output: __S(1027, __c32, 3) as any as S.Schema<ListCodeInterpretersResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCodeInterpreters",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "codeInterpreterSummaries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCodeInterpreters",
})) as any;

export type ListConfigurationBundlesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all configuration bundles in the account.
 */
export const listConfigurationBundles: API.PaginatedOperationMethod<
  ListConfigurationBundlesRequest & RegionInput,
  ListConfigurationBundlesResponse,
  ListConfigurationBundlesError,
  Credentials | HttpClient.HttpClient,
  ConfigurationBundleSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1056, __c33, 0) as any as S.Schema<ListConfigurationBundlesRequest>,
  output: __S(1059, __c33, 3) as any as S.Schema<ListConfigurationBundlesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListConfigurationBundles",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "bundles",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListConfigurationBundles",
})) as any;

export type ListConfigurationBundleVersionsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all versions of a configuration bundle, with optional filtering by branch name or creation source.
 */
export const listConfigurationBundleVersions: API.PaginatedOperationMethod<
  ListConfigurationBundleVersionsRequest & RegionInput,
  ListConfigurationBundleVersionsResponse,
  ListConfigurationBundleVersionsError,
  Credentials | HttpClient.HttpClient,
  ConfigurationBundleVersionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1089, __c34, 1) as any as S.Schema<ListConfigurationBundleVersionsRequest>,
  output: __S(1092, __c34, 4) as any as S.Schema<ListConfigurationBundleVersionsResponse>,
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
  operationName: "ListConfigurationBundleVersions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "versions",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListConfigurationBundleVersions",
})) as any;

export type ListConsentPortalsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Lists all of the consent portals in your account.
 */
export const listConsentPortals: API.PaginatedOperationMethod<
  ListConsentPortalsRequest & RegionInput,
  ListConsentPortalsResponse,
  ListConsentPortalsError,
  Credentials | HttpClient.HttpClient,
  ConsentPortalSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1120, __c35, 0) as any as S.Schema<ListConsentPortalsRequest>,
  output: __S(1123, __c35, 3) as any as S.Schema<ListConsentPortalsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListConsentPortals",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "consentPortals",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListConsentPortals",
})) as any;

export type ListDatasetExamplesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns paginated examples from the dataset. The server embeds the resolved version in the pagination token. Once pagination begins, all subsequent pages are pinned to that version regardless of concurrent mutations. A request with a pagination token can omit `datasetVersion`. If it sets a version that differs from the token's version, the request fails with a `ValidationException`.
 */
export const listDatasetExamples: API.PaginatedOperationMethod<
  ListDatasetExamplesRequest & RegionInput,
  ListDatasetExamplesResponse,
  ListDatasetExamplesError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1155, __c36, 3) as any as S.Schema<ListDatasetExamplesRequest>,
  output: __S(1156, __c36, 4) as any as S.Schema<ListDatasetExamplesResponse>,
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
  operationName: "ListDatasetExamples",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "examples",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDatasetExamples",
})) as any;

export type ListDatasetsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all datasets in the caller's account, paginated.
 */
export const listDatasets: API.PaginatedOperationMethod<
  ListDatasetsRequest & RegionInput,
  ListDatasetsResponse,
  ListDatasetsError,
  Credentials | HttpClient.HttpClient,
  DatasetSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1184, __c37, 0) as any as S.Schema<ListDatasetsRequest>,
  output: __S(1187, __c37, 3) as any as S.Schema<ListDatasetsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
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
    items: "datasets",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDatasets",
})) as any;

export type ListDatasetVersionsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all published versions of a dataset, sorted by version number descending (newest first). Does not include the DRAFT working copy.
 */
export const listDatasetVersions: API.PaginatedOperationMethod<
  ListDatasetVersionsRequest & RegionInput,
  ListDatasetVersionsResponse,
  ListDatasetVersionsError,
  Credentials | HttpClient.HttpClient,
  DatasetVersionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1248, __c39, 0) as any as S.Schema<ListDatasetVersionsRequest>,
  output: __S(1251, __c39, 3) as any as S.Schema<ListDatasetVersionsResponse>,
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
  operationName: "ListDatasetVersions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "versions",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDatasetVersions",
})) as any;

export type ListEvaluatorsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all available evaluators, including both builtin evaluators provided by the service and custom evaluators created by the user.
 */
export const listEvaluators: API.PaginatedOperationMethod<
  ListEvaluatorsRequest & RegionInput,
  ListEvaluatorsResponse,
  ListEvaluatorsError,
  Credentials | HttpClient.HttpClient,
  EvaluatorSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1280, __c40, 0) as any as S.Schema<ListEvaluatorsRequest>,
  output: __S(1283, __c40, 3) as any as S.Schema<ListEvaluatorsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListEvaluators",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "evaluators",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListEvaluators",
})) as any;

export type ListGatewayRateLimitsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all rate limits for a gateway. Results are paginated. Use the `nextToken` parameter to retrieve additional results.
 */
export const listGatewayRateLimits: API.PaginatedOperationMethod<
  ListGatewayRateLimitsRequest & RegionInput,
  ListGatewayRateLimitsResponse,
  ListGatewayRateLimitsError,
  Credentials | HttpClient.HttpClient,
  GatewayRateLimitDetail
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1312, __c41, 0) as any as S.Schema<ListGatewayRateLimitsRequest>,
  output: __S(1313, __c41, 1) as any as S.Schema<ListGatewayRateLimitsResponse>,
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
  operationName: "ListGatewayRateLimits",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "rateLimits",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGatewayRateLimits",
})) as any;

export type ListGatewayRulesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all rules for a gateway.
 */
export const listGatewayRules: API.PaginatedOperationMethod<
  ListGatewayRulesRequest & RegionInput,
  ListGatewayRulesResponse,
  ListGatewayRulesError,
  Credentials | HttpClient.HttpClient,
  GatewayRuleDetail
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1344, __c42, 0) as any as S.Schema<ListGatewayRulesRequest>,
  output: __S(1346, __c42, 2) as any as S.Schema<ListGatewayRulesResponse>,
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
  operationName: "ListGatewayRules",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "gatewayRules",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGatewayRules",
})) as any;

export type ListGatewaysError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all gateways in the account.
 */
export const listGateways: API.PaginatedOperationMethod<
  ListGatewaysRequest & RegionInput,
  ListGatewaysResponse,
  ListGatewaysError,
  Credentials | HttpClient.HttpClient,
  GatewaySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1376, __c43, 0) as any as S.Schema<ListGatewaysRequest>,
  output: __S(1379, __c43, 3) as any as S.Schema<ListGatewaysResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGateways",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGateways",
})) as any;

export type ListGatewayTargetsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all targets for a specific gateway.
 */
export const listGatewayTargets: API.PaginatedOperationMethod<
  ListGatewayTargetsRequest & RegionInput,
  ListGatewayTargetsResponse,
  ListGatewayTargetsError,
  Credentials | HttpClient.HttpClient,
  TargetSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1408, __c44, 0) as any as S.Schema<ListGatewayTargetsRequest>,
  output: __S(1411, __c44, 3) as any as S.Schema<ListGatewayTargetsResponse>,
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
  operationName: "ListGatewayTargets",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGatewayTargets",
})) as any;

export type ListHarnessEndpointsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Operation to list the endpoints of a harness.
 */
export const listHarnessEndpoints: API.PaginatedOperationMethod<
  ListHarnessEndpointsRequest & RegionInput,
  ListHarnessEndpointsResponse,
  ListHarnessEndpointsError,
  Credentials | HttpClient.HttpClient,
  HarnessEndpoint
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1440, __c45, 0) as any as S.Schema<ListHarnessEndpointsRequest>,
  output: __S(1442, __c45, 2) as any as S.Schema<ListHarnessEndpointsResponse>,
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
  operationName: "ListHarnessEndpoints",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "endpoints",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListHarnessEndpoints",
})) as any;

export type ListHarnessesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Operation to list harnesses.
 */
export const listHarnesses: API.PaginatedOperationMethod<
  ListHarnessesRequest & RegionInput,
  ListHarnessesResponse,
  ListHarnessesError,
  Credentials | HttpClient.HttpClient,
  HarnessSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1472, __c46, 0) as any as S.Schema<ListHarnessesRequest>,
  output: __S(1475, __c46, 3) as any as S.Schema<ListHarnessesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListHarnesses",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "harnesses",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListHarnesses",
})) as any;

export type ListHarnessVersionsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Operation to list the versions of a Harness.
 */
export const listHarnessVersions: API.PaginatedOperationMethod<
  ListHarnessVersionsRequest & RegionInput,
  ListHarnessVersionsResponse,
  ListHarnessVersionsError,
  Credentials | HttpClient.HttpClient,
  HarnessVersionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1504, __c47, 0) as any as S.Schema<ListHarnessVersionsRequest>,
  output: __S(1507, __c47, 3) as any as S.Schema<ListHarnessVersionsResponse>,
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
  operationName: "ListHarnessVersions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "harnessVersions",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListHarnessVersions",
})) as any;

export type ListMemoriesError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ServiceException
  | ThrottledException
  | ValidationException
  | CommonErrors;
/**
 * Lists the available Amazon Bedrock AgentCore Memory resources in the current Amazon Web Services Region.
 */
export const listMemories: API.PaginatedOperationMethod<
  ListMemoriesInput & RegionInput,
  ListMemoriesOutput,
  ListMemoriesError,
  Credentials | HttpClient.HttpClient,
  MemorySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1536, __c48, 0) as any as S.Schema<ListMemoriesInput>,
  output: __S(1539, __c48, 3) as any as S.Schema<ListMemoriesOutput>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    ServiceException,
    ThrottledException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListMemories",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "memories",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListMemories",
})) as any;

export type ListOauth2CredentialProvidersError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Lists all OAuth2 credential providers in your account.
 */
export const listOauth2CredentialProviders: API.PaginatedOperationMethod<
  ListOauth2CredentialProvidersRequest & RegionInput,
  ListOauth2CredentialProvidersResponse,
  ListOauth2CredentialProvidersError,
  Credentials | HttpClient.HttpClient,
  Oauth2CredentialProviderItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1568, __c49, 0) as any as S.Schema<ListOauth2CredentialProvidersRequest>,
  output: __S(1602, __c50, 2) as any as S.Schema<ListOauth2CredentialProvidersResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListOauth2CredentialProviders",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "credentialProviders",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListOauth2CredentialProviders",
})) as any;

export type ListOnlineEvaluationConfigsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all online evaluation configurations in the account, providing summary information about each configuration's status and settings.
 */
export const listOnlineEvaluationConfigs: API.PaginatedOperationMethod<
  ListOnlineEvaluationConfigsRequest & RegionInput,
  ListOnlineEvaluationConfigsResponse,
  ListOnlineEvaluationConfigsError,
  Credentials | HttpClient.HttpClient,
  OnlineEvaluationConfigSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1632, __c51, 0) as any as S.Schema<ListOnlineEvaluationConfigsRequest>,
  output: __S(1635, __c51, 3) as any as S.Schema<ListOnlineEvaluationConfigsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListOnlineEvaluationConfigs",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "onlineEvaluationConfigs",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListOnlineEvaluationConfigs",
})) as any;

export type ListPaymentConnectorsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all payment connectors for a specified payment manager.
 */
export const listPaymentConnectors: API.PaginatedOperationMethod<
  ListPaymentConnectorsRequest & RegionInput,
  ListPaymentConnectorsResponse,
  ListPaymentConnectorsError,
  Credentials | HttpClient.HttpClient,
  PaymentConnectorSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1664, __c52, 0) as any as S.Schema<ListPaymentConnectorsRequest>,
  output: __S(1667, __c52, 3) as any as S.Schema<ListPaymentConnectorsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPaymentConnectors",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "paymentConnectors",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPaymentConnectors",
})) as any;

export type ListPaymentCredentialProvidersError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Lists all payment credential providers in the account.
 */
export const listPaymentCredentialProviders: API.PaginatedOperationMethod<
  ListPaymentCredentialProvidersRequest & RegionInput,
  ListPaymentCredentialProvidersResponse,
  ListPaymentCredentialProvidersError,
  Credentials | HttpClient.HttpClient,
  PaymentCredentialProviderItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1696, __c53, 0) as any as S.Schema<ListPaymentCredentialProvidersRequest>,
  output: __S(1602, __c50, 2) as any as S.Schema<ListPaymentCredentialProvidersResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPaymentCredentialProviders",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "credentialProviders",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPaymentCredentialProviders",
})) as any;

export type ListPaymentManagersError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all payment managers in the account.
 */
export const listPaymentManagers: API.PaginatedOperationMethod<
  ListPaymentManagersRequest & RegionInput,
  ListPaymentManagersResponse,
  ListPaymentManagersError,
  Credentials | HttpClient.HttpClient,
  PaymentManagerSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1728, __c54, 0) as any as S.Schema<ListPaymentManagersRequest>,
  output: __S(1731, __c54, 3) as any as S.Schema<ListPaymentManagersResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPaymentManagers",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "paymentManagers",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPaymentManagers",
})) as any;

export type ListPoliciesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of policies within the AgentCore Policy engine. This operation supports pagination and filtering to help administrators manage and discover policies across policy engines. Results can be filtered by policy engine or resource associations.
 */
export const listPolicies: API.PaginatedOperationMethod<
  ListPoliciesRequest & RegionInput,
  ListPoliciesResponse,
  ListPoliciesError,
  Credentials | HttpClient.HttpClient,
  Policy
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1760, __c55, 0) as any as S.Schema<ListPoliciesRequest>,
  output: __S(1762, __c55, 2) as any as S.Schema<ListPoliciesResponse>,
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
  operationName: "ListPolicies",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "policies",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPolicies",
})) as any;

export type ListPolicyEnginesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of policy engines within the AgentCore Policy system. This operation supports pagination to help administrators discover and manage policy engines across their account. Each policy engine serves as a container for related policies.
 */
export const listPolicyEngines: API.PaginatedOperationMethod<
  ListPolicyEnginesRequest & RegionInput,
  ListPolicyEnginesResponse,
  ListPolicyEnginesError,
  Credentials | HttpClient.HttpClient,
  PolicyEngine
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1792, __c56, 0) as any as S.Schema<ListPolicyEnginesRequest>,
  output: __S(1794, __c56, 2) as any as S.Schema<ListPolicyEnginesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPolicyEngines",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "policyEngines",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPolicyEngines",
})) as any;

export type ListPolicyEngineSummariesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a paginated list of metadata-only policy engine summaries without decrypting customer content. This lightweight read operation returns resource identifiers, status, and timestamps for each policy engine, but does not include descriptions or status reasons. Because this operation does not require access to the customer's KMS key, it is suitable for resource discovery, inventory, and integration scenarios where only metadata is needed.
 */
export const listPolicyEngineSummaries: API.PaginatedOperationMethod<
  ListPolicyEngineSummariesRequest & RegionInput,
  ListPolicyEngineSummariesResponse,
  ListPolicyEngineSummariesError,
  Credentials | HttpClient.HttpClient,
  PolicyEngineSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1824, __c57, 0) as any as S.Schema<ListPolicyEngineSummariesRequest>,
  output: __S(1826, __c57, 2) as any as S.Schema<ListPolicyEngineSummariesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPolicyEngineSummaries",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "policyEngines",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPolicyEngineSummaries",
})) as any;

export type ListPolicyGenerationAssetsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of generated policy assets from a policy generation request within the AgentCore Policy system. This operation returns the actual Dogwood policies and related artifacts produced by the AI-powered policy generation process, allowing users to review and select from multiple generated policy options.
 */
export const listPolicyGenerationAssets: API.PaginatedOperationMethod<
  ListPolicyGenerationAssetsRequest & RegionInput,
  ListPolicyGenerationAssetsResponse,
  ListPolicyGenerationAssetsError,
  Credentials | HttpClient.HttpClient,
  PolicyGenerationAsset
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1856, __c58, 0) as any as S.Schema<ListPolicyGenerationAssetsRequest>,
  output: __S(1861, __c58, 5) as any as S.Schema<ListPolicyGenerationAssetsResponse>,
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
  operationName: "ListPolicyGenerationAssets",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "policyGenerationAssets",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPolicyGenerationAssets",
})) as any;

export type ListPolicyGenerationsError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a list of policy generation requests within the AgentCore Policy system. This operation supports pagination and filtering to help track and manage AI-powered policy generation operations.
 */
export const listPolicyGenerations: API.PaginatedOperationMethod<
  ListPolicyGenerationsRequest & RegionInput,
  ListPolicyGenerationsResponse,
  ListPolicyGenerationsError,
  Credentials | HttpClient.HttpClient,
  PolicyGeneration
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1888, __c59, 0) as any as S.Schema<ListPolicyGenerationsRequest>,
  output: __S(1890, __c59, 2) as any as S.Schema<ListPolicyGenerationsResponse>,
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
  operationName: "ListPolicyGenerations",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "policyGenerations",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPolicyGenerations",
})) as any;

export type ListPolicyGenerationSummariesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a paginated list of metadata-only policy generation summaries within a policy engine without decrypting customer content. This lightweight read operation returns resource identifiers, status, timestamps, and findings for each policy generation, but does not include status reasons. Because this operation does not require access to the customer's KMS key, it is suitable for resource discovery, inventory, and integration scenarios where only metadata is needed.
 */
export const listPolicyGenerationSummaries: API.PaginatedOperationMethod<
  ListPolicyGenerationSummariesRequest & RegionInput,
  ListPolicyGenerationSummariesResponse,
  ListPolicyGenerationSummariesError,
  Credentials | HttpClient.HttpClient,
  PolicyGenerationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1920, __c60, 0) as any as S.Schema<ListPolicyGenerationSummariesRequest>,
  output: __S(1922, __c60, 2) as any as S.Schema<ListPolicyGenerationSummariesResponse>,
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
  operationName: "ListPolicyGenerationSummaries",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "policyGenerations",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPolicyGenerationSummaries",
})) as any;

export type ListPolicySummariesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a paginated list of metadata-only policy summaries within a policy engine without decrypting customer content. This lightweight read operation returns resource identifiers, status, and timestamps for each policy, but does not include policy definitions, descriptions, or status reasons. Because this operation does not require access to the customer's KMS key, it is suitable for resource discovery, inventory, and integration scenarios where only metadata is needed.
 */
export const listPolicySummaries: API.PaginatedOperationMethod<
  ListPolicySummariesRequest & RegionInput,
  ListPolicySummariesResponse,
  ListPolicySummariesError,
  Credentials | HttpClient.HttpClient,
  PolicySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1952, __c61, 0) as any as S.Schema<ListPolicySummariesRequest>,
  output: __S(1954, __c61, 2) as any as S.Schema<ListPolicySummariesResponse>,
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
  operationName: "ListPolicySummaries",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "policies",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPolicySummaries",
})) as any;

export type ListRegistriesError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists all registries in the account. You can optionally filter results by status using the `status` parameter, or by authorizer type using the `authorizerType` parameter.
 */
export const listRegistries: API.PaginatedOperationMethod<
  ListRegistriesRequest & RegionInput,
  ListRegistriesResponse,
  ListRegistriesError,
  Credentials | HttpClient.HttpClient,
  RegistrySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2016, __c63, 0) as any as S.Schema<ListRegistriesRequest>,
  output: __S(2019, __c63, 3) as any as S.Schema<ListRegistriesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRegistries",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "registries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRegistries",
})) as any;

export type ListRegistryRecordsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists registry records within a registry. You can optionally filter results using the `name`, `status`, and `descriptorType` parameters. When multiple filters are specified, they are combined using AND logic.
 */
export const listRegistryRecords: API.PaginatedOperationMethod<
  ListRegistryRecordsRequest & RegionInput,
  ListRegistryRecordsResponse,
  ListRegistryRecordsError,
  Credentials | HttpClient.HttpClient,
  RegistryRecordSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2048, __c64, 0) as any as S.Schema<ListRegistryRecordsRequest>,
  output: __S(2051, __c64, 3) as any as S.Schema<ListRegistryRecordsResponse>,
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
  operationName: "ListRegistryRecords",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "registryRecords",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRegistryRecords",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the tags associated with the specified resource.
 *
 * This feature is currently available only for AgentCore Runtime, Browser, Browser Profile, Code Interpreter tool, and Gateway.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2080, __c65, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(2081, __c65, 1) as any as S.Schema<ListTagsForResourceResponse>,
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

export type ListWorkloadIdentitiesError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Lists all workload identities in your account.
 */
export const listWorkloadIdentities: API.PaginatedOperationMethod<
  ListWorkloadIdentitiesRequest & RegionInput,
  ListWorkloadIdentitiesResponse,
  ListWorkloadIdentitiesError,
  Credentials | HttpClient.HttpClient,
  WorkloadIdentityType
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2112, __c66, 0) as any as S.Schema<ListWorkloadIdentitiesRequest>,
  output: __S(2115, __c66, 3) as any as S.Schema<ListWorkloadIdentitiesResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListWorkloadIdentities",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "workloadIdentities",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListWorkloadIdentities",
})) as any;

export type PutResourcePolicyError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates or updates a resource-based policy for a resource with the specified resourceArn.
 *
 * This feature is currently available only for AgentCore Runtime and Gateway.
 */
export const putResourcePolicy: API.OperationMethod<
  PutResourcePolicyRequest & RegionInput,
  PutResourcePolicyResponse,
  PutResourcePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2144, __c67, 0) as any as S.Schema<PutResourcePolicyRequest>,
  output: __S(2145, __c67, 1) as any as S.Schema<PutResourcePolicyResponse>,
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
  operationName: "PutResourcePolicy",
  telemetry: TELEMETRY,
  span: "PutResourcePolicy",
}));

export type ResetTokenVaultKeyMaterialError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Resets the key material for a token vault whose customer managed KMS key has been deleted, and re-encrypts the token vault with an Amazon Web Services managed key so that you can use the token vault again.
 *
 * This operation can't be undone. The reset permanently deletes the OAuth2 access tokens and refresh tokens stored in the token vault, including tokens obtained through all supported flows. After the reset, your agents must complete these flows again to get new tokens, and for user-delegated flows your users must authorize access again. The reset doesn't delete your credential providers or their configuration.
 *
 * You can reset a token vault only if its customer managed key has been deleted. If the key still exists, including when it's disabled or scheduled for deletion, this operation returns a `ValidationException`. To use the token vault again, enable the key or cancel its scheduled deletion in KMS. To switch to a different key, use `SetTokenVaultCMK`.
 */
export const resetTokenVaultKeyMaterial: API.OperationMethod<
  ResetTokenVaultKeyMaterialRequest & RegionInput,
  ResetTokenVaultKeyMaterialResponse,
  ResetTokenVaultKeyMaterialError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2176, __c68, 0) as any as S.Schema<ResetTokenVaultKeyMaterialRequest>,
  output: __S(609, __c19, 1) as any as S.Schema<ResetTokenVaultKeyMaterialResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ResetTokenVaultKeyMaterial",
  telemetry: TELEMETRY,
  span: "ResetTokenVaultKeyMaterial",
}));

export type RotatePaymentConnectorCredentialsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Replaces the service-managed credentials of a payment connector with newly issued credentials.
 *
 * Use this operation only for payment connectors with a `provisionMode` of `QUICK_CREATE`. For payment connectors with a `provisionMode` of `MANUAL`, call `UpdatePaymentCredentialProvider` instead after rotating credentials with the payment provider directly.
 *
 * The rotation finishes before the response is returned, and only one rotation runs at a time for a given payment connector. When it succeeds, the new credential is in effect and the payment connector stays in the `READY` state. When it fails, an error is returned, the payment connector and its existing credential are left unchanged, and you can retry the request.
 *
 * Rotation replaces the credential on the connector's credential provider, so every payment connector that uses that provider is affected. Replace any copy of the previous credential that you use outside AgentCore.
 */
export const rotatePaymentConnectorCredentials: API.OperationMethod<
  RotatePaymentConnectorCredentialsRequest & RegionInput,
  RotatePaymentConnectorCredentialsResponse,
  RotatePaymentConnectorCredentialsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2210, __c69, 2) as any as S.Schema<RotatePaymentConnectorCredentialsRequest>,
  output: __S(2211, __c69, 3) as any as S.Schema<RotatePaymentConnectorCredentialsResponse>,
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
  operationName: "RotatePaymentConnectorCredentials",
  telemetry: TELEMETRY,
  span: "RotatePaymentConnectorCredentials",
}));

export type SetTokenVaultCMKError =
  | AccessDeniedException
  | ConcurrentModificationException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Sets the customer master key (CMK) for a token vault.
 */
export const setTokenVaultCMK: API.OperationMethod<
  SetTokenVaultCMKRequest & RegionInput,
  SetTokenVaultCMKResponse,
  SetTokenVaultCMKError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2240, __c70, 0) as any as S.Schema<SetTokenVaultCMKRequest>,
  output: __S(609, __c19, 1) as any as S.Schema<SetTokenVaultCMKResponse>,
  errors: [
    AccessDeniedException,
    ConcurrentModificationException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetTokenVaultCMK",
  telemetry: TELEMETRY,
  span: "SetTokenVaultCMK",
}));

export type StartPolicyGenerationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Initiates the AI-powered generation of Dogwood policies from natural language descriptions within the AgentCore Policy system. This feature enables both technical and non-technical users to create policies by describing their authorization requirements in plain English, which is then automatically translated into formal Dogwood policy statements. The generation process analyzes the natural language input along with the Gateway's tool context to produce validated policy options. Generated policy assets are automatically deleted after 7 days, so you should review and create policies from the generated assets within this timeframe. Once created, policies are permanent and not subject to this expiration. Generated policies should be reviewed and tested in log-only mode before deploying to production. Use this when you want to describe policy intent naturally rather than learning Dogwood syntax, though generated policies may require refinement for complex scenarios.
 */
export const startPolicyGeneration: API.OperationMethod<
  StartPolicyGenerationRequest & RegionInput,
  StartPolicyGenerationResponse,
  StartPolicyGenerationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2273, __c71, 1) as any as S.Schema<StartPolicyGenerationRequest>,
  output: __S(256, __c8, 0) as any as S.Schema<StartPolicyGenerationResponse>,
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
  operationName: "StartPolicyGeneration",
  telemetry: TELEMETRY,
  span: "StartPolicyGeneration",
}));

export type SubmitRegistryRecordForApprovalError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Submits a registry record for approval. This transitions the record from `DRAFT` status to `PENDING_APPROVAL` status. If the registry has auto-approval enabled, the record is automatically approved.
 */
export const submitRegistryRecordForApproval: API.OperationMethod<
  SubmitRegistryRecordForApprovalRequest & RegionInput,
  SubmitRegistryRecordForApprovalResponse,
  SubmitRegistryRecordForApprovalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2304, __c72, 0) as any as S.Schema<SubmitRegistryRecordForApprovalRequest>,
  output: __S(2305, __c72, 1) as any as S.Schema<SubmitRegistryRecordForApprovalResponse>,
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
  operationName: "SubmitRegistryRecordForApproval",
  telemetry: TELEMETRY,
  span: "SubmitRegistryRecordForApproval",
}));

export type SynchronizeGatewayTargetsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Synchronizes the gateway targets by fetching the latest tool definitions from the target endpoints.
 *
 * You cannot synchronize a target that is in a pending authorization state (`CREATE_PENDING_AUTH`, `UPDATE_PENDING_AUTH`, or `SYNCHRONIZE_PENDING_AUTH`). Wait for the authorization to complete or fail before synchronizing.
 *
 * You cannot synchronize a target that has a static tool schema (`mcpToolSchema`) configured. Remove the static schema through an `UpdateGatewayTarget` call to enable dynamic tool synchronization.
 */
export const synchronizeGatewayTargets: API.OperationMethod<
  SynchronizeGatewayTargetsRequest & RegionInput,
  SynchronizeGatewayTargetsResponse,
  SynchronizeGatewayTargetsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2464, __c77, 0) as any as S.Schema<SynchronizeGatewayTargetsRequest>,
  output: __S(2466, __c77, 2) as any as S.Schema<SynchronizeGatewayTargetsResponse>,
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
  operationName: "SynchronizeGatewayTargets",
  telemetry: TELEMETRY,
  span: "SynchronizeGatewayTargets",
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
 * Associates the specified tags to a resource with the specified resourceArn. If existing tags on a resource are not specified in the request parameters, they are not changed. When a resource is deleted, the tags associated with that resource are also deleted.
 *
 * This feature is currently available only for AgentCore Runtime, Browser, Browser Profile, Code Interpreter tool, and Gateway.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2496, __c78, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(5088, __c159, 0) as any as S.Schema<TagResourceResponse>,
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
 * Removes the specified tags from the specified resource.
 *
 * This feature is currently available only for AgentCore Runtime, Browser, Browser Profile, Code Interpreter tool, and Gateway.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2528, __c79, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(5088, __c159, 0) as any as S.Schema<UntagResourceResponse>,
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

export type UpdateAgentInsightStoreError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the enablement status or encryption configuration of an Agent Insight Store.
 */
export const updateAgentInsightStore: API.OperationMethod<
  UpdateAgentInsightStoreRequest & RegionInput,
  UpdateAgentInsightStoreResponse,
  UpdateAgentInsightStoreError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2560, __c80, 0) as any as S.Schema<UpdateAgentInsightStoreRequest>,
  output: __S(2561, __c80, 1) as any as S.Schema<UpdateAgentInsightStoreResponse>,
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
  operationName: "UpdateAgentInsightStore",
  telemetry: TELEMETRY,
  span: "UpdateAgentInsightStore",
}));

export type UpdateAgentRuntimeError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing Amazon Secure Agent.
 */
export const updateAgentRuntime: API.OperationMethod<
  UpdateAgentRuntimeRequest & RegionInput,
  UpdateAgentRuntimeResponse,
  UpdateAgentRuntimeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2592, __c81, 0) as any as S.Schema<UpdateAgentRuntimeRequest>,
  output: __S(2593, __c81, 1) as any as S.Schema<UpdateAgentRuntimeResponse>,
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
  operationName: "UpdateAgentRuntime",
  telemetry: TELEMETRY,
  span: "UpdateAgentRuntime",
}));

export type UpdateAgentRuntimeEndpointError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing Amazon Bedrock AgentCore Runtime endpoint.
 */
export const updateAgentRuntimeEndpoint: API.OperationMethod<
  UpdateAgentRuntimeEndpointRequest & RegionInput,
  UpdateAgentRuntimeEndpointResponse,
  UpdateAgentRuntimeEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2624, __c82, 0) as any as S.Schema<UpdateAgentRuntimeEndpointRequest>,
  output: __S(2625, __c82, 1) as any as S.Schema<UpdateAgentRuntimeEndpointResponse>,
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
  operationName: "UpdateAgentRuntimeEndpoint",
  telemetry: TELEMETRY,
  span: "UpdateAgentRuntimeEndpoint",
}));

export type UpdateApiKeyCredentialProviderError =
  | AccessDeniedException
  | ConflictException
  | DecryptionFailure
  | EncryptionFailure
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing API key credential provider.
 */
export const updateApiKeyCredentialProvider: API.OperationMethod<
  UpdateApiKeyCredentialProviderRequest & RegionInput,
  UpdateApiKeyCredentialProviderResponse,
  UpdateApiKeyCredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2656, __c83, 0) as any as S.Schema<UpdateApiKeyCredentialProviderRequest>,
  output: __S(7296, __c228, 0) as any as S.Schema<UpdateApiKeyCredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DecryptionFailure,
    EncryptionFailure,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateApiKeyCredentialProvider",
  telemetry: TELEMETRY,
  span: "UpdateApiKeyCredentialProvider",
}));

export type UpdateCapacityProviderError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | RetryableConflictException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a capacity provider. Only the description can be changed. To change other configuration, such as instance types, networking, or storage, create a new capacity provider.
 */
export const updateCapacityProvider: API.OperationMethod<
  UpdateCapacityProviderInput & RegionInput,
  UpdateCapacityProviderOutput,
  UpdateCapacityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2688, __c84, 0) as any as S.Schema<UpdateCapacityProviderInput>,
  output: __S(2689, __c84, 1) as any as S.Schema<UpdateCapacityProviderOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    RetryableConflictException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateCapacityProvider",
  telemetry: TELEMETRY,
  span: "UpdateCapacityProvider",
}));

export type UpdateConfigurationBundleError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a configuration bundle by creating a new version with the specified changes. Each update creates a new version in the version history.
 */
export const updateConfigurationBundle: API.OperationMethod<
  UpdateConfigurationBundleRequest & RegionInput,
  UpdateConfigurationBundleResponse,
  UpdateConfigurationBundleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2752, __c86, 0) as any as S.Schema<UpdateConfigurationBundleRequest>,
  output: __S(2753, __c86, 1) as any as S.Schema<UpdateConfigurationBundleResponse>,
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
  operationName: "UpdateConfigurationBundle",
  telemetry: TELEMETRY,
  span: "UpdateConfigurationBundle",
}));

export type UpdateConsentPortalError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing consent portal.
 */
export const updateConsentPortal: API.OperationMethod<
  UpdateConsentPortalRequest & RegionInput,
  UpdateConsentPortalResponse,
  UpdateConsentPortalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2784, __c87, 0) as any as S.Schema<UpdateConsentPortalRequest>,
  output: __S(4513, __c141, 1) as any as S.Schema<UpdateConsentPortalResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateConsentPortal",
  telemetry: TELEMETRY,
  span: "UpdateConsentPortal",
}));

export type UpdateDatasetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a dataset's metadata. Synchronous operation. Only provided fields are updated; omitted fields remain unchanged. To modify dataset content, use `AddDatasetExamples`, `UpdateDatasetExamples`, or `DeleteDatasetExamples`.
 */
export const updateDataset: API.OperationMethod<
  UpdateDatasetRequest & RegionInput,
  UpdateDatasetResponse,
  UpdateDatasetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2944, __c92, 0) as any as S.Schema<UpdateDatasetRequest>,
  output: __S(2945, __c92, 1) as any as S.Schema<UpdateDatasetResponse>,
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
  operationName: "UpdateDataset",
  telemetry: TELEMETRY,
  span: "UpdateDataset",
}));

export type UpdateDatasetExamplesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates multiple existing examples in-place on DRAFT. All examples are validated against the dataset's schema type before any writes occur. If any example fails validation, the entire batch is rejected (all-or-nothing semantics).
 */
export const updateDatasetExamples: API.OperationMethod<
  UpdateDatasetExamplesRequest & RegionInput,
  UpdateDatasetExamplesResponse,
  UpdateDatasetExamplesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2976, __c93, 0) as any as S.Schema<UpdateDatasetExamplesRequest>,
  output: __S(2977, __c93, 1) as any as S.Schema<UpdateDatasetExamplesResponse>,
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
  operationName: "UpdateDatasetExamples",
  telemetry: TELEMETRY,
  span: "UpdateDatasetExamples",
}));

export type UpdateEvaluatorError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a custom evaluator's configuration, description, or evaluation level. Built-in evaluators cannot be updated. The evaluator must not be locked for modification.
 */
export const updateEvaluator: API.OperationMethod<
  UpdateEvaluatorRequest & RegionInput,
  UpdateEvaluatorResponse,
  UpdateEvaluatorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3008, __c94, 0) as any as S.Schema<UpdateEvaluatorRequest>,
  output: __S(3009, __c94, 1) as any as S.Schema<UpdateEvaluatorResponse>,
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
  operationName: "UpdateEvaluator",
  telemetry: TELEMETRY,
  span: "UpdateEvaluator",
}));

export type UpdateGatewayError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing gateway.
 *
 * Replaces the entire gateway configuration. Any optional field that you omit, including fields in `protocolConfiguration`, is reset. For information about retrieving the current configuration, see GetGateway.
 */
export const updateGateway: API.OperationMethod<
  UpdateGatewayRequest & RegionInput,
  UpdateGatewayResponse,
  UpdateGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3040, __c95, 0) as any as S.Schema<UpdateGatewayRequest>,
  output: __S(4753, __c148, 17) as any as S.Schema<UpdateGatewayResponse>,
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
  operationName: "UpdateGateway",
  telemetry: TELEMETRY,
  span: "UpdateGateway",
}));

export type UpdateGatewayRateLimitError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the entries of a gateway rate limit. The dimension keys are immutable after creation.
 */
export const updateGatewayRateLimit: API.OperationMethod<
  UpdateGatewayRateLimitRequest & RegionInput,
  UpdateGatewayRateLimitResponse,
  UpdateGatewayRateLimitError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3072, __c96, 0) as any as S.Schema<UpdateGatewayRateLimitRequest>,
  output: __S(2916, __c91, 4) as any as S.Schema<UpdateGatewayRateLimitResponse>,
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
  operationName: "UpdateGatewayRateLimit",
  telemetry: TELEMETRY,
  span: "UpdateGatewayRateLimit",
}));

export type UpdateGatewayRuleError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a gateway rule's priority, conditions, actions, or description.
 */
export const updateGatewayRule: API.OperationMethod<
  UpdateGatewayRuleRequest & RegionInput,
  UpdateGatewayRuleResponse,
  UpdateGatewayRuleError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3104, __c97, 0) as any as S.Schema<UpdateGatewayRuleRequest>,
  output: __S(7808, __c244, 0) as any as S.Schema<UpdateGatewayRuleResponse>,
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
  operationName: "UpdateGatewayRule",
  telemetry: TELEMETRY,
  span: "UpdateGatewayRule",
}));

export type UpdateGatewayTargetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing gateway target.
 *
 * You cannot update a target that is in a pending authorization state (`CREATE_PENDING_AUTH`, `UPDATE_PENDING_AUTH`, or `SYNCHRONIZE_PENDING_AUTH`). Wait for the authorization to complete or fail before updating the target.
 */
export const updateGatewayTarget: API.OperationMethod<
  UpdateGatewayTargetRequest & RegionInput,
  UpdateGatewayTargetResponse,
  UpdateGatewayTargetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3136, __c98, 0) as any as S.Schema<UpdateGatewayTargetRequest>,
  output: __S(5007, __c156, 15) as any as S.Schema<UpdateGatewayTargetResponse>,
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
  operationName: "UpdateGatewayTarget",
  telemetry: TELEMETRY,
  span: "UpdateGatewayTarget",
}));

export type UpdateHarnessError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Operation to update a harness.
 */
export const updateHarness: API.OperationMethod<
  UpdateHarnessRequest & RegionInput,
  UpdateHarnessResponse,
  UpdateHarnessError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3170, __c99, 2) as any as S.Schema<UpdateHarnessRequest>,
  output: __S(5184, __c162, 0) as any as S.Schema<UpdateHarnessResponse>,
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
  operationName: "UpdateHarness",
  telemetry: TELEMETRY,
  span: "UpdateHarness",
}));

export type UpdateHarnessEndpointError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Operation to update a harness endpoint.
 */
export const updateHarnessEndpoint: API.OperationMethod<
  UpdateHarnessEndpointRequest & RegionInput,
  UpdateHarnessEndpointResponse,
  UpdateHarnessEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3232, __c101, 0) as any as S.Schema<UpdateHarnessEndpointRequest>,
  output: __S(5280, __c165, 0) as any as S.Schema<UpdateHarnessEndpointResponse>,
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
  operationName: "UpdateHarnessEndpoint",
  telemetry: TELEMETRY,
  span: "UpdateHarnessEndpoint",
}));

export type UpdateMemoryError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceException
  | ServiceQuotaExceededException
  | ThrottledException
  | ValidationException
  | CommonErrors;
/**
 * Update an Amazon Bedrock AgentCore Memory resource memory.
 */
export const updateMemory: API.OperationMethod<
  UpdateMemoryInput & RegionInput,
  UpdateMemoryOutput,
  UpdateMemoryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3273, __c102, 9) as any as S.Schema<UpdateMemoryInput>,
  output: __S(5355, __c167, 11) as any as S.Schema<UpdateMemoryOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    ServiceException,
    ServiceQuotaExceededException,
    ThrottledException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateMemory",
  telemetry: TELEMETRY,
  span: "UpdateMemory",
}));

export type UpdateOauth2CredentialProviderError =
  | AccessDeniedException
  | ConflictException
  | DecryptionFailure
  | EncryptionFailure
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing OAuth2 credential provider.
 */
export const updateOauth2CredentialProvider: API.OperationMethod<
  UpdateOauth2CredentialProviderRequest & RegionInput,
  UpdateOauth2CredentialProviderResponse,
  UpdateOauth2CredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3680, __c115, 0) as any as S.Schema<UpdateOauth2CredentialProviderRequest>,
  output: __S(3681, __c115, 1) as any as S.Schema<UpdateOauth2CredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DecryptionFailure,
    EncryptionFailure,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateOauth2CredentialProvider",
  telemetry: TELEMETRY,
  span: "UpdateOauth2CredentialProvider",
}));

export type UpdateOnlineEvaluationConfigError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an online evaluation configuration's settings, including rules, data sources, evaluators, and execution status. Changes take effect immediately for ongoing evaluations.
 */
export const updateOnlineEvaluationConfig: API.OperationMethod<
  UpdateOnlineEvaluationConfigRequest & RegionInput,
  UpdateOnlineEvaluationConfigResponse,
  UpdateOnlineEvaluationConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3712, __c116, 0) as any as S.Schema<UpdateOnlineEvaluationConfigRequest>,
  output: __S(3713, __c116, 1) as any as S.Schema<UpdateOnlineEvaluationConfigResponse>,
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
  operationName: "UpdateOnlineEvaluationConfig",
  telemetry: TELEMETRY,
  span: "UpdateOnlineEvaluationConfig",
}));

export type UpdatePaymentConnectorError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | SubscriptionRequiredException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing payment connector. This operation uses PATCH semantics, so you only need to specify the fields you want to change.
 */
export const updatePaymentConnector: API.OperationMethod<
  UpdatePaymentConnectorRequest & RegionInput,
  UpdatePaymentConnectorResponse,
  UpdatePaymentConnectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3744, __c117, 0) as any as S.Schema<UpdatePaymentConnectorRequest>,
  output: __S(3745, __c117, 1) as any as S.Schema<UpdatePaymentConnectorResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    SubscriptionRequiredException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdatePaymentConnector",
  telemetry: TELEMETRY,
  span: "UpdatePaymentConnector",
}));

export type UpdatePaymentCredentialProviderError =
  | AccessDeniedException
  | ConflictException
  | DecryptionFailure
  | EncryptionFailure
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing payment credential provider with new authentication credentials.
 */
export const updatePaymentCredentialProvider: API.OperationMethod<
  UpdatePaymentCredentialProviderRequest & RegionInput,
  UpdatePaymentCredentialProviderResponse,
  UpdatePaymentCredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3776, __c118, 0) as any as S.Schema<UpdatePaymentCredentialProviderRequest>,
  output: __S(3777, __c118, 1) as any as S.Schema<UpdatePaymentCredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    DecryptionFailure,
    EncryptionFailure,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdatePaymentCredentialProvider",
  telemetry: TELEMETRY,
  span: "UpdatePaymentCredentialProvider",
}));

export type UpdatePaymentManagerError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing payment manager. This operation uses PATCH semantics, so you only need to specify the fields you want to change.
 */
export const updatePaymentManager: API.OperationMethod<
  UpdatePaymentManagerRequest & RegionInput,
  UpdatePaymentManagerResponse,
  UpdatePaymentManagerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3808, __c119, 0) as any as S.Schema<UpdatePaymentManagerRequest>,
  output: __S(3809, __c119, 1) as any as S.Schema<UpdatePaymentManagerResponse>,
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
  operationName: "UpdatePaymentManager",
  telemetry: TELEMETRY,
  span: "UpdatePaymentManager",
}));

export type UpdatePolicyError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing policy within the AgentCore Policy system. This operation allows modification of the policy description and definition while maintaining the policy's identity. The updated policy is validated against the Cedar schema before being applied. This is an asynchronous operation. Use the `GetPolicy` operation to poll the `status` field to track completion.
 *
 * If the updated policy is a temporal policy, the policy engine invalidates all active temporal sessions. If the update adds or removes temporal operators, the policy engine also invalidates active temporal sessions. For more information about temporal policy sessions, see session-based temporal policies. The policy engine returns an HTTP 409 `ConflictException` to in-flight sessions. To resume, you must start a new session with a new session ID.
 */
export const updatePolicy: API.OperationMethod<
  UpdatePolicyRequest & RegionInput,
  UpdatePolicyResponse,
  UpdatePolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3840, __c120, 0) as any as S.Schema<UpdatePolicyRequest>,
  output: __S(5888, __c184, 0) as any as S.Schema<UpdatePolicyResponse>,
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
  operationName: "UpdatePolicy",
  telemetry: TELEMETRY,
  span: "UpdatePolicy",
}));

export type UpdatePolicyEngineError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing policy engine within the AgentCore Policy system. This operation allows modification of the policy engine description while maintaining its identity. This is an asynchronous operation. Use the `GetPolicyEngine` operation to poll the `status` field to track completion.
 */
export const updatePolicyEngine: API.OperationMethod<
  UpdatePolicyEngineRequest & RegionInput,
  UpdatePolicyEngineResponse,
  UpdatePolicyEngineError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3876, __c121, 4) as any as S.Schema<UpdatePolicyEngineRequest>,
  output: __S(5963, __c186, 11) as any as S.Schema<UpdatePolicyEngineResponse>,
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
  operationName: "UpdatePolicyEngine",
  telemetry: TELEMETRY,
  span: "UpdatePolicyEngine",
}));

export type UpdateRegistryError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing registry. This operation uses PATCH semantics, so you only need to specify the fields you want to change.
 */
export const updateRegistry: API.OperationMethod<
  UpdateRegistryRequest & RegionInput,
  UpdateRegistryResponse,
  UpdateRegistryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3905, __c122, 1) as any as S.Schema<UpdateRegistryRequest>,
  output: __S(448, __c14, 0) as any as S.Schema<UpdateRegistryResponse>,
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
  operationName: "UpdateRegistry",
  telemetry: TELEMETRY,
  span: "UpdateRegistry",
}));

export type UpdateRegistryRecordError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing registry record. This operation uses PATCH semantics, so you only need to specify the fields you want to change. The update is processed asynchronously and returns HTTP 202 Accepted.
 */
export const updateRegistryRecord: API.OperationMethod<
  UpdateRegistryRecordRequest & RegionInput,
  UpdateRegistryRecordResponse,
  UpdateRegistryRecordError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3948, __c123, 12) as any as S.Schema<UpdateRegistryRecordRequest>,
  output: __S(512, __c16, 0) as any as S.Schema<UpdateRegistryRecordResponse>,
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
  operationName: "UpdateRegistryRecord",
  telemetry: TELEMETRY,
  span: "UpdateRegistryRecord",
}));

export type UpdateRegistryRecordStatusError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the status of a registry record. Use this operation to approve, reject, or deprecate a registry record.
 */
export const updateRegistryRecordStatus: API.OperationMethod<
  UpdateRegistryRecordStatusRequest & RegionInput,
  UpdateRegistryRecordStatusResponse,
  UpdateRegistryRecordStatusError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3968, __c124, 0) as any as S.Schema<UpdateRegistryRecordStatusRequest>,
  output: __S(3969, __c124, 1) as any as S.Schema<UpdateRegistryRecordStatusResponse>,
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
  operationName: "UpdateRegistryRecordStatus",
  telemetry: TELEMETRY,
  span: "UpdateRegistryRecordStatus",
}));

export type UpdateWorkloadIdentityError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | UnauthorizedException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing workload identity.
 */
export const updateWorkloadIdentity: API.OperationMethod<
  UpdateWorkloadIdentityRequest & RegionInput,
  UpdateWorkloadIdentityResponse,
  UpdateWorkloadIdentityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4032, __c126, 0) as any as S.Schema<UpdateWorkloadIdentityRequest>,
  output: __S(672, __c21, 0) as any as S.Schema<UpdateWorkloadIdentityResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    UnauthorizedException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateWorkloadIdentity",
  telemetry: TELEMETRY,
  span: "UpdateWorkloadIdentity",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/GetPaymentCredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPaymentCredentialProviderRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          credentialProviderArn: S.String,
          credentialProviderVendor: S.String,
          providerConfigurationOutput: __S(5733, __c179, 5),
          createdTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lastUpdatedTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          tags: S.optional(__S(2880, __c90, 0)),
        }),
      ).annotate({ identifier: "GetPaymentCredentialProviderResponse" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ paymentManagerId: S.String.pipe(T.HttpLabel("paymentManagerId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/payments/managers/{paymentManagerId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPaymentManagerRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          paymentManagerArn: S.String,
          paymentManagerId: S.String,
          name: S.String,
          description: S.optional(S.String),
          authorizerType: S.String,
          authorizerConfiguration: S.optional(__S(3527, __c110, 7)),
          roleArn: S.String,
          workloadIdentityDetails: S.optional(__S(3552, __c111, 0)),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
          tags: S.optional(__S(2880, __c90, 0)),
          kmsKeyArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetPaymentManagerResponse" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")),
          policyId: S.String.pipe(T.HttpLabel("policyId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/policy-engines/{policyEngineId}/policies/{policyId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPolicyRequest" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/policy-engines/{policyEngineId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPolicyEngineRequest" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/policy-engine-summaries/{policyEngineId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPolicyEngineSummaryRequest" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyEngineId: S.String,
          name: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          policyEngineArn: S.String,
          status: S.String,
          encryptionKeyArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetPolicyEngineSummaryResponse" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyGenerationId: S.String.pipe(T.HttpLabel("policyGenerationId")),
          policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/policy-engines/{policyEngineId}/policy-generations/{policyGenerationId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPolicyGenerationRequest" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.Union([/*@__PURE__*/ S.Struct({ arn: S.String })]);
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyEngineId: S.String,
          policyGenerationId: S.String,
          name: S.String,
          policyGenerationArn: S.String,
          resource: __S(224, __c7, 0),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
          findings: S.optional(S.String),
          statusReasons: __S(2368, __c74, 0),
        }),
      ).annotate({ identifier: "GetPolicyGenerationResponse" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyGenerationId: S.String.pipe(T.HttpLabel("policyGenerationId")),
          policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/policy-engines/{policyEngineId}/policy-generation-summaries/{policyGenerationId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPolicyGenerationSummaryRequest" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyEngineId: S.String,
          policyGenerationId: S.String,
          name: S.String,
          policyGenerationArn: S.String,
          resource: __S(224, __c7, 0),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
          findings: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetPolicyGenerationSummaryResponse" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")),
          policyId: S.String.pipe(T.HttpLabel("policyId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/policy-engines/{policyEngineId}/policy-summaries/{policyId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPolicySummaryRequest" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyId: S.String,
          name: S.String,
          policyEngineId: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          policyArn: S.String,
          status: S.String,
          enforcementMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetPolicySummaryResponse" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ registryId: S.String.pipe(T.HttpLabel("registryId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/registries/{registryId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRegistryRequest" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(SensitiveString),
          registryId: S.String,
          registryArn: S.String,
          authorizerType: S.optional(S.String),
          authorizerConfiguration: S.optional(__S(3527, __c110, 7)),
          approvalConfiguration: S.optional(__S(6016, __c188, 0)),
          status: S.String,
          statusReason: S.optional(S.String),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "GetRegistryResponse" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.String.pipe(T.HttpLabel("registryId")),
          recordId: S.String.pipe(T.HttpLabel("recordId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/registries/{registryId}/records/{recordId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRegistryRecordRequest" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryArn: S.String,
          recordArn: S.String,
          recordId: S.String,
          name: S.String,
          description: S.optional(SensitiveString),
          descriptorType: S.String,
          descriptors: __S(6086, __c190, 6),
          recordVersion: S.optional(S.String),
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          statusReason: S.optional(S.String),
          synchronizationType: S.optional(S.String),
          synchronizationConfiguration: S.optional(__S(6093, __c190, 13)),
        }),
      ).annotate({ identifier: "GetRegistryRecordResponse" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String.pipe(T.HttpLabel("resourceArn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/resourcepolicy/{resourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetResourcePolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({ policy: S.optional(S.String) })).annotate({
        identifier: "GetResourcePolicyResponse",
      });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ tokenVaultId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/get-token-vault" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetTokenVaultRequest" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ keyType: S.String, kmsKeyArn: S.optional(S.String) }),
      ).annotate({ identifier: "KmsConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          tokenVaultId: S.String,
          kmsConfiguration: __S(608, __c19, 0),
          lastModifiedDate: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "GetTokenVaultResponse" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/GetWorkloadIdentity" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetWorkloadIdentityRequest" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          workloadIdentityArn: S.String,
          allowedResourceOauth2ReturnUrls: S.optional(__S(2368, __c74, 0)),
          createdTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lastUpdatedTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "GetWorkloadIdentityResponse" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/agent-insight-stores" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAgentInsightStoresRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          agentInsightStoreArn: S.String,
          agentInsightStoreId: S.String,
          status: S.String,
          enablementStatus: S.String,
          encryptionConfiguration: __S(7136, __c223, 0),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "AgentInsightStoreSummary" });
    case 2:
      return S.Array(__S(705, __c22, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ agentInsightStores: __S(706, __c22, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAgentInsightStoresResponse" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentRuntimeId: S.String.pipe(T.HttpLabel("agentRuntimeId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/runtimes/{agentRuntimeId}/runtime-endpoints/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAgentRuntimeEndpointsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: SensitiveString,
          liveVersion: S.optional(S.String),
          targetVersion: S.optional(S.String),
          agentRuntimeEndpointArn: S.String,
          agentRuntimeArn: S.String,
          status: S.String,
          id: S.String,
          description: S.optional(S.String),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "AgentRuntimeEndpoint" });
    case 2:
      return S.Array(__S(737, __c23, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ runtimeEndpoints: __S(738, __c23, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAgentRuntimeEndpointsResponse" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/runtimes/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAgentRuntimesRequest" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentRuntimeArn: S.String,
          agentRuntimeId: S.String,
          agentRuntimeVersion: S.String,
          agentRuntimeName: S.String,
          description: SensitiveString,
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
        }),
      ).annotate({ identifier: "AgentRuntime" });
    case 1:
      return S.Array(__S(800, __c25, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ agentRuntimes: __S(801, __c25, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAgentRuntimesResponse" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentRuntimeId: S.String.pipe(T.HttpLabel("agentRuntimeId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/runtimes/{agentRuntimeId}/versions/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAgentRuntimeVersionsRequest" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          capacityProviderId: S.String.pipe(T.HttpLabel("capacityProviderId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/capacity-providers/{capacityProviderId}/runtime-versions",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAgentRuntimeVersionsByCapacityProviderInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ agentRuntimeArn: S.String, agentRuntimeVersion: S.String, status: S.String }),
      ).annotate({ identifier: "AgentRuntimeVersionSummary" });
    case 2:
      return S.Array(__S(865, __c27, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ agentRuntimes: __S(866, __c27, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAgentRuntimeVersionsByCapacityProviderOutput" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), maxResults: S.optional(S.Number) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/ListApiKeyCredentialProviders" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListApiKeyCredentialProvidersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          credentialProviderArn: S.String,
          createdTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lastUpdatedTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "ApiKeyCredentialProviderItem" });
    case 2:
      return S.Array(__S(897, __c28, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ credentialProviders: __S(898, __c28, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListApiKeyCredentialProvidersResponse" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          name: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/browser-profiles" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListBrowserProfilesRequest" });
    case 1:
      return S.Array(__S(7392, __c231, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ profileSummaries: __S(929, __c29, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListBrowserProfilesResponse" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          type: S.optional(S.String).pipe(T.HttpQuery("type")),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/browsers" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListBrowsersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          browserId: S.String,
          browserArn: S.String,
          name: S.optional(S.String),
          description: S.optional(SensitiveString),
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastUpdatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "BrowserSummary" });
    case 2:
      return S.Array(__S(961, __c30, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ browserSummaries: __S(962, __c30, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListBrowsersResponse" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/capacity-providers" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListCapacityProvidersInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          capacityProviderId: S.String,
          capacityProviderArn: S.String,
          name: S.String,
          status: S.String,
          lastUpdatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CapacityProviderSummary" });
    case 2:
      return S.Array(__S(993, __c31, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ capacityProviders: __S(994, __c31, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListCapacityProvidersOutput" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          type: S.optional(S.String).pipe(T.HttpQuery("type")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/code-interpreters" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListCodeInterpretersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          codeInterpreterId: S.String,
          codeInterpreterArn: S.String,
          name: S.optional(S.String),
          description: S.optional(SensitiveString),
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastUpdatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "CodeInterpreterSummary" });
    case 2:
      return S.Array(__S(1025, __c32, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          codeInterpreterSummaries: __S(1026, __c32, 2),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListCodeInterpretersResponse" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/configuration-bundles" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListConfigurationBundlesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          bundleArn: S.String,
          bundleId: S.String,
          bundleName: S.String,
          description: S.optional(SensitiveString),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ConfigurationBundleSummary" });
    case 2:
      return S.Array(__S(1057, __c33, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ bundles: __S(1058, __c33, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListConfigurationBundlesResponse" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          branchName: S.optional(S.String),
          createdByName: S.optional(S.String),
          latestPerBranch: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "VersionFilter" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          bundleId: S.String.pipe(T.HttpLabel("bundleId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          filter: S.optional(__S(1088, __c34, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/configuration-bundles/{bundleId}/versions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListConfigurationBundleVersionsRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          bundleArn: S.String,
          bundleId: S.String,
          versionId: S.String,
          lineageMetadata: S.optional(__S(7520, __c235, 0)),
          versionCreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "ConfigurationBundleVersionSummary" });
    case 3:
      return S.Array(__S(1090, __c34, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ versions: __S(1091, __c34, 3), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListConfigurationBundleVersionsResponse" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ maxResults: S.optional(S.Number), nextToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/ListConsentPortals" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListConsentPortalsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sources: __S(4481, __c140, 1),
          consentPortalArn: S.String,
          consentPortalId: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          description: S.optional(S.String),
          name: S.String,
          portalUrl: S.optional(S.String),
          status: S.String,
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "ConsentPortalSummary" });
    case 2:
      return S.Array(__S(1121, __c35, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ consentPortals: __S(1122, __c35, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListConsentPortalsResponse" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ anyOf: S.optional(__S(4704, __c147, 0)) })).annotate({
        identifier: "ExampleFieldCondition",
      });
    case 1:
      return S.Array(__S(1152, __c36, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          generationIds: S.optional(__S(2368, __c74, 0)),
          exampleFields: S.optional(__S(1153, __c36, 1)),
        }),
      ).annotate({ identifier: "ListDatasetExamplesFilter" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          datasetVersion: S.optional(S.String),
          filter: S.optional(__S(1154, __c36, 2)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/datasets/{datasetId}/examples/list" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDatasetExamplesRequest" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          datasetArn: S.String,
          datasetId: S.String,
          datasetVersion: S.String,
          examples: __S(2432, __c76, 0),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListDatasetExamplesResponse" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          filter: S.optional(__S(1218, __c38, 2)),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/datasets/list" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListDatasetsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          datasetArn: S.String,
          datasetId: S.String,
          datasetName: S.String,
          description: S.optional(S.String),
          status: S.String,
          draftStatus: S.optional(S.String),
          schemaType: S.optional(S.String),
          exampleCount: S.Number,
          exampleCountByField: S.optional(__S(7648, __c239, 0)),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "DatasetSummary" });
    case 2:
      return S.Array(__S(1185, __c37, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ datasets: __S(1186, __c37, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDatasetsResponse" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          anyOf: S.optional(__S(4704, __c147, 0)),
          min: S.optional(S.Number),
          max: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ExampleCountByFieldCondition" });
    case 1:
      return S.Array(__S(1216, __c38, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ exampleCountByField: S.optional(__S(1217, __c38, 1)) }),
      ).annotate({ identifier: "ListDatasetsFilter" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          filter: S.optional(__S(1218, __c38, 2)),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/datasets/{datasetId}/versions/list" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDatasetVersionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          datasetVersion: S.String,
          exampleCount: S.Number,
          exampleCountByField: S.optional(__S(7648, __c239, 0)),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "DatasetVersionSummary" });
    case 2:
      return S.Array(__S(1249, __c39, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ versions: __S(1250, __c39, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDatasetVersionsResponse" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/evaluators" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListEvaluatorsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          evaluatorArn: S.String,
          evaluatorId: S.String,
          evaluatorName: S.String,
          description: S.optional(SensitiveString),
          evaluatorType: S.String,
          provider: S.optional(S.String),
          level: S.optional(S.String),
          status: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lockedForModification: S.optional(S.Boolean),
          kmsKeyArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "EvaluatorSummary" });
    case 2:
      return S.Array(__S(1281, __c40, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ evaluators: __S(1282, __c40, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListEvaluatorsResponse" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/gateways/{gatewayIdentifier}/rate-limits" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListGatewayRateLimitsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ rateLimits: __S(2848, __c89, 0), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListGatewayRateLimitsResponse" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/gateways/{gatewayIdentifier}/rules" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListGatewayRulesRequest" });
    case 1:
      return S.Array(__S(7808, __c244, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ gatewayRules: __S(1345, __c42, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListGatewayRulesResponse" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/gateways/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListGatewaysRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          gatewayId: S.String,
          name: S.String,
          status: S.String,
          description: S.optional(SensitiveString),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          authorizerType: S.String,
          protocolType: S.optional(S.String),
          workloadIdentityTemplateArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "GatewaySummary" });
    case 2:
      return S.Array(__S(1377, __c43, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(1378, __c43, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListGatewaysResponse" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/gateways/{gatewayIdentifier}/targets/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListGatewayTargetsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          targetId: S.String,
          name: SensitiveString,
          status: S.String,
          description: S.optional(SensitiveString),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          resourcePriority: S.optional(S.Number),
          lastSynchronizedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          authorizationData: S.optional(__S(4929, __c154, 1)),
          targetType: S.optional(S.String),
          listingMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "TargetSummary" });
    case 2:
      return S.Array(__S(1409, __c44, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(1410, __c44, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListGatewayTargetsResponse" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          harnessId: S.String.pipe(T.HttpLabel("harnessId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/harnesses/{harnessId}/endpoints" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListHarnessEndpointsRequest" });
    case 1:
      return S.Array(__S(5248, __c164, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ endpoints: __S(1441, __c45, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListHarnessEndpointsResponse" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/harnesses" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListHarnessesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          harnessId: S.String,
          harnessName: S.String,
          arn: S.String,
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          harnessVersion: S.optional(S.String),
        }),
      ).annotate({ identifier: "HarnessSummary" });
    case 2:
      return S.Array(__S(1473, __c46, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ harnesses: __S(1474, __c46, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListHarnessesResponse" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          harnessId: S.String.pipe(T.HttpLabel("harnessId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/harnesses/{harnessId}/versions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListHarnessVersionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          harnessId: S.String,
          harnessName: S.String,
          arn: S.String,
          harnessVersion: S.String,
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          failureReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "HarnessVersionSummary" });
    case 2:
      return S.Array(__S(1505, __c47, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ harnessVersions: __S(1506, __c47, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListHarnessVersionsResponse" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ maxResults: S.optional(S.Number), nextToken: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/memories/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListMemoriesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          id: S.optional(S.String),
          status: S.optional(S.String),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          managedByResourceArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "MemorySummary" });
    case 2:
      return S.Array(__S(1537, __c48, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ memories: __S(1538, __c48, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListMemoriesOutput" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), maxResults: S.optional(S.Number) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/ListOauth2CredentialProviders" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListOauth2CredentialProvidersRequest" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          credentialProviderVendor: S.String,
          credentialProviderArn: S.String,
          createdTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lastUpdatedTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "Oauth2CredentialProviderItem" });
    case 1:
      return S.Array(__S(1600, __c50, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ credentialProviders: __S(1601, __c50, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListOauth2CredentialProvidersResponse" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/online-evaluation-configs" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListOnlineEvaluationConfigsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          onlineEvaluationConfigArn: S.String,
          onlineEvaluationConfigId: S.String,
          onlineEvaluationConfigName: S.String,
          description: S.optional(SensitiveString),
          status: S.String,
          executionStatus: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          failureReason: S.optional(S.String),
          insights: S.optional(__S(5569, __c174, 1)),
          clusteringConfig: S.optional(__S(5570, __c174, 2)),
        }),
      ).annotate({ identifier: "OnlineEvaluationConfigSummary" });
    case 2:
      return S.Array(__S(1633, __c51, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ onlineEvaluationConfigs: __S(1634, __c51, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListOnlineEvaluationConfigsResponse" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          paymentManagerId: S.String.pipe(T.HttpLabel("paymentManagerId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/payments/managers/{paymentManagerId}/connectors-list",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPaymentConnectorsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          paymentConnectorId: S.String,
          name: S.String,
          type: S.String,
          provisionMode: S.optional(S.String),
          status: S.String,
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "PaymentConnectorSummary" });
    case 2:
      return S.Array(__S(1665, __c52, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ paymentConnectors: __S(1666, __c52, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPaymentConnectorsResponse" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), maxResults: S.optional(S.Number) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/ListPaymentCredentialProviders" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPaymentCredentialProvidersRequest" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/payments/managers-list" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPaymentManagersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          paymentManagerArn: S.String,
          paymentManagerId: S.String,
          name: S.String,
          description: S.optional(S.String),
          authorizerType: S.String,
          roleArn: S.String,
          status: S.String,
          createdAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          kmsKeyArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "PaymentManagerSummary" });
    case 2:
      return S.Array(__S(1729, __c54, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ paymentManagers: __S(1730, __c54, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPaymentManagersResponse" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")),
          targetResourceScope: S.optional(S.String).pipe(T.HttpQuery("targetResourceScope")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/policy-engines/{policyEngineId}/policies" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPoliciesRequest" });
    case 1:
      return S.Array(__S(5888, __c184, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ policies: __S(1761, __c55, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPoliciesResponse" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/policy-engines" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListPolicyEnginesRequest" });
    case 1:
      return S.Array(__S(5963, __c186, 11));
    case 2:
      return S.suspend(() =>
        S.Struct({ policyEngines: __S(1793, __c56, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPolicyEnginesResponse" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/policy-engine-summaries" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPolicyEngineSummariesRequest" });
    case 1:
      return S.Array(__S(160, __c5, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ policyEngines: __S(1825, __c57, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPolicyEngineSummariesResponse" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyGenerationId: S.String.pipe(T.HttpLabel("policyGenerationId")),
          policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/policy-engines/{policyEngineId}/policy-generations/{policyGenerationId}/assets",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPolicyGenerationAssetsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ type: S.optional(S.String), description: S.optional(S.String) }),
      ).annotate({ identifier: "Finding" });
    case 2:
      return S.Array(__S(1857, __c58, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          policyGenerationAssetId: S.String,
          definition: S.optional(__S(5858, __c183, 2)),
          rawTextFragment: S.String,
          findings: __S(1858, __c58, 2),
        }),
      ).annotate({ identifier: "PolicyGenerationAsset" });
    case 4:
      return S.Array(__S(1859, __c58, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          policyGenerationAssets: S.optional(__S(1860, __c58, 4)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListPolicyGenerationAssetsResponse" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/policy-engines/{policyEngineId}/policy-generations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPolicyGenerationsRequest" });
    case 1:
      return S.Array(__S(256, __c8, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ policyGenerations: __S(1889, __c59, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPolicyGenerationsResponse" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/policy-engines/{policyEngineId}/policy-generation-summaries",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPolicyGenerationSummariesRequest" });
    case 1:
      return S.Array(__S(320, __c10, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ policyGenerations: __S(1921, __c60, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPolicyGenerationSummariesResponse" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")),
          targetResourceScope: S.optional(S.String).pipe(T.HttpQuery("targetResourceScope")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/policy-engines/{policyEngineId}/policy-summaries" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListPolicySummariesRequest" });
    case 1:
      return S.Array(__S(384, __c12, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ policies: __S(1953, __c61, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPolicySummariesResponse" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ name: S.String, message: S.String })).annotate({
        identifier: "ValidationExceptionField",
      });
    case 1:
      return S.Array(__S(1984, __c62, 0));
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          status: S.optional(S.String).pipe(T.HttpQuery("status")),
          authorizerType: S.optional(S.String).pipe(T.HttpQuery("authorizerType")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/registries" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListRegistriesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(SensitiveString),
          registryId: S.String,
          registryArn: S.String,
          authorizerType: S.optional(S.String),
          status: S.String,
          statusReason: S.optional(S.String),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "RegistrySummary" });
    case 2:
      return S.Array(__S(2017, __c63, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ registries: __S(2018, __c63, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListRegistriesResponse" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.String.pipe(T.HttpLabel("registryId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          name: S.optional(S.String).pipe(T.HttpQuery("name")),
          status: S.optional(S.String).pipe(T.HttpQuery("status")),
          descriptorType: S.optional(S.String).pipe(T.HttpQuery("descriptorType")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/registries/{registryId}/records" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListRegistryRecordsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          registryArn: S.String,
          recordArn: S.String,
          recordId: S.String,
          name: S.String,
          description: S.optional(SensitiveString),
          descriptorType: S.String,
          recordVersion: S.String,
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "RegistryRecordSummary" });
    case 2:
      return S.Array(__S(2049, __c64, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ registryRecords: __S(2050, __c64, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListRegistryRecordsResponse" });
  }
}
function __c65(j: number): any {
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
      return S.suspend(() => S.Struct({ tags: S.optional(__S(2880, __c90, 0)) })).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), maxResults: S.optional(S.Number) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/ListWorkloadIdentities" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListWorkloadIdentitiesRequest" });
    case 1:
      return S.suspend(() => S.Struct({ name: S.String, workloadIdentityArn: S.String })).annotate({
        identifier: "WorkloadIdentityType",
      });
    case 2:
      return S.Array(__S(2113, __c66, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ workloadIdentities: __S(2114, __c66, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListWorkloadIdentitiesResponse" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String.pipe(T.HttpLabel("resourceArn")), policy: S.String }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/resourcepolicy/{resourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutResourcePolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({ policy: S.String })).annotate({
        identifier: "PutResourcePolicyResponse",
      });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ tokenVaultId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/reset-token-vault-key-material" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ResetTokenVaultKeyMaterialRequest" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ secrets: __S(4704, __c147, 0) })).annotate({
        identifier: "CoinbaseCdpRotationTargets",
      });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ coinbaseCDP: __S(2208, __c69, 0) })]);
    case 2:
      return S.suspend(() =>
        S.Struct({
          paymentManagerId: S.String.pipe(T.HttpLabel("paymentManagerId")),
          paymentConnectorId: S.String.pipe(T.HttpLabel("paymentConnectorId")),
          credentialsToRotate: __S(2209, __c69, 1),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/payments/managers/{paymentManagerId}/connectors/{paymentConnectorId}/rotate-credentials",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RotatePaymentConnectorCredentialsRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          paymentConnectorId: S.String,
          paymentManagerId: S.String,
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
        }),
      ).annotate({ identifier: "RotatePaymentConnectorCredentialsResponse" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ tokenVaultId: S.optional(S.String), kmsConfiguration: __S(608, __c19, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/set-token-vault-cmk" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SetTokenVaultCMKRequest" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.Union([/*@__PURE__*/ S.Struct({ rawText: S.String })]);
    case 1:
      return S.suspend(() =>
        S.Struct({
          policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")),
          resource: __S(224, __c7, 0),
          content: __S(2272, __c71, 0),
          name: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/policy-engines/{policyEngineId}/policy-generations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartPolicyGenerationRequest" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.String.pipe(T.HttpLabel("registryId")),
          recordId: S.String.pipe(T.HttpLabel("recordId")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/registries/{registryId}/records/{recordId}/submit-for-approval",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SubmitRegistryRecordForApprovalRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          registryArn: S.String,
          recordArn: S.String,
          recordId: S.String,
          status: S.String,
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "SubmitRegistryRecordForApprovalResponse" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          source: __S(2402, __c75, 2),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/datasets/{datasetId}/examples/add" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AddDatasetExamplesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          datasetArn: S.String,
          datasetId: S.String,
          status: S.String,
          addedCount: S.Number,
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          exampleIds: __S(2368, __c74, 0),
        }),
      ).annotate({ identifier: "AddDatasetExamplesResponse" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ examples: __S(2432, __c76, 0) })).annotate({
        identifier: "InlineExamplesSource",
      });
    case 1:
      return S.suspend(() => S.Struct({ s3Uri: S.String })).annotate({ identifier: "S3Source" });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ inlineExamples: __S(2400, __c75, 0) }),
        /*@__PURE__*/ S.Struct({ s3Source: __S(2401, __c75, 1) }),
      ]);
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.Any);
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          targetIdList: __S(2368, __c74, 0),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/gateways/{gatewayIdentifier}/synchronizeTargets" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "SynchronizeGatewayTargetsRequest" });
    case 1:
      return S.Array(__S(5007, __c156, 15));
    case 2:
      return S.suspend(() => S.Struct({ targets: S.optional(__S(2465, __c77, 1)) })).annotate({
        identifier: "SynchronizeGatewayTargetsResponse",
      });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tags: __S(2880, __c90, 0),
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
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tagKeys: __S(2368, __c74, 0).pipe(T.HttpQuery("tagKeys")),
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
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          agentInsightStoreId: S.String.pipe(T.HttpLabel("agentInsightStoreId")),
          enablementStatus: S.optional(S.String),
          encryptionConfiguration: S.optional(__S(7136, __c223, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/agent-insight-stores/{agentInsightStoreId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAgentInsightStoreRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          agentInsightStoreArn: S.String,
          agentInsightStoreId: S.String,
          status: S.String,
          enablementStatus: S.String,
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          failureReason: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "UpdateAgentInsightStoreResponse" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentRuntimeId: S.String.pipe(T.HttpLabel("agentRuntimeId")),
          agentRuntimeArtifact: __S(3649, __c114, 1),
          roleArn: S.String,
          networkConfiguration: S.optional(__S(3617, __c113, 1)),
          description: S.optional(SensitiveString),
          authorizerConfiguration: S.optional(__S(3527, __c110, 7)),
          requestHeaderConfiguration: S.optional(__S(3650, __c114, 2)),
          protocolConfiguration: S.optional(__S(3651, __c114, 3)),
          lifecycleConfiguration: S.optional(__S(3618, __c113, 2)),
          hooksConfiguration: S.optional(__S(3656, __c114, 8)),
          metadataConfiguration: S.optional(__S(7200, __c225, 0)),
          environmentVariables: S.optional(__S(3584, __c112, 0)),
          filesystemConfigurations: S.optional(__S(3624, __c113, 8)),
          capacityProviderConfiguration: S.optional(__S(3659, __c114, 11)),
          platformVersion: S.optional(S.String),
          allowedPorts: S.optional(__S(3664, __c114, 16)),
          resourceConfigurations: S.optional(__S(3666, __c114, 18)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          cpuConfigurations: S.optional(__S(3661, __c114, 13)),
          workloadIdentityTemplateArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/runtimes/{agentRuntimeId}/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAgentRuntimeRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          agentRuntimeArn: S.String,
          agentRuntimeId: S.String,
          workloadIdentityDetails: S.optional(__S(3552, __c111, 0)),
          workloadIdentityTemplateArn: S.optional(S.String),
          agentRuntimeVersion: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
        }),
      ).annotate({ identifier: "UpdateAgentRuntimeResponse" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentRuntimeId: S.String.pipe(T.HttpLabel("agentRuntimeId")),
          endpointName: SensitiveString.pipe(T.HttpLabel("endpointName")),
          agentRuntimeVersion: S.optional(S.String),
          description: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "PUT",
              uri: "/runtimes/{agentRuntimeId}/runtime-endpoints/{endpointName}/",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateAgentRuntimeEndpointRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          liveVersion: S.optional(S.String),
          targetVersion: S.optional(S.String),
          agentRuntimeEndpointArn: S.String,
          agentRuntimeArn: S.String,
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "UpdateAgentRuntimeEndpointResponse" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          apiKey: S.optional(SensitiveString),
          apiKeySecretConfig: S.optional(__S(4096, __c128, 0)),
          apiKeySecretSource: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/UpdateApiKeyCredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateApiKeyCredentialProviderRequest" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          capacityProviderId: S.String.pipe(T.HttpLabel("capacityProviderId")),
          description: S.optional(__S(2720, __c85, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/capacity-providers/{capacityProviderId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateCapacityProviderInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          capacityProviderId: S.String,
          capacityProviderArn: S.String,
          name: S.String,
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "UpdateCapacityProviderOutput" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ optionalValue: S.optional(SensitiveString) })).annotate({
        identifier: "UpdatedDescription",
      });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          bundleId: S.String.pipe(T.HttpLabel("bundleId")),
          bundleName: S.optional(S.String),
          description: S.optional(SensitiveString),
          components: S.optional(__S(4417, __c138, 1)),
          parentVersionIds: __S(2368, __c74, 0),
          branchName: S.optional(S.String),
          commitMessage: S.String,
          createdBy: S.optional(__S(4384, __c137, 0)),
          kmsKeyArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/configuration-bundles/{bundleId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateConfigurationBundleRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          bundleArn: S.String,
          bundleId: S.String,
          versionId: S.String,
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "UpdateConfigurationBundleResponse" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          consentPortalIdentifier: S.String,
          executionRoleArn: S.optional(S.String),
          idpConfig: S.optional(__S(4512, __c141, 0)),
          description: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/UpdateConsentPortal" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateConsentPortalRequest" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          rateLimitId: S.optional(S.String),
          description: S.optional(S.String),
          dimensionKeys: __S(2368, __c74, 0),
          entries: __S(2915, __c91, 3),
        }),
      ).annotate({ identifier: "BatchPutLimitEntry" });
    case 1:
      return S.Array(__S(2816, __c88, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          rateLimits: __S(2817, __c88, 1),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/gateways/{gatewayIdentifier}/rate-limits/batch" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchPutGatewayRateLimitsRequest" });
    case 3:
      return S.suspend(() => S.Struct({ rateLimits: __S(2848, __c89, 0) })).annotate({
        identifier: "BatchPutGatewayRateLimitsResponse",
      });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(2916, __c91, 4));
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ rate: S.Number, period: S.String })).annotate({
        identifier: "RateConfig",
      });
    case 1:
      return S.Array(__S(2912, __c91, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          dimensions: __S(2880, __c90, 0),
          requests: S.optional(__S(2913, __c91, 1)),
          tokens: S.optional(__S(2913, __c91, 1)),
          connections: S.optional(__S(2913, __c91, 1)),
        }),
      ).annotate({ identifier: "LimitEntry" });
    case 3:
      return S.Array(__S(2914, __c91, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          rateLimitId: S.String,
          gatewayIdentifier: S.String,
          description: S.optional(S.String),
          dimensionKeys: __S(2368, __c74, 0),
          entries: __S(2915, __c91, 3),
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "GatewayRateLimitDetail" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          description: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/datasets/{datasetId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateDatasetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          datasetArn: S.String,
          datasetId: S.String,
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "UpdateDatasetResponse" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          examples: __S(2432, __c76, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/datasets/{datasetId}/examples/update" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateDatasetExamplesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          datasetArn: S.String,
          datasetId: S.String,
          status: S.String,
          updatedCount: S.Number,
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "UpdateDatasetExamplesResponse" });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          evaluatorId: S.String.pipe(T.HttpLabel("evaluatorId")),
          description: S.optional(SensitiveString),
          evaluatorConfig: S.optional(__S(4658, __c145, 18)),
          level: S.optional(S.String),
          kmsKeyArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/evaluators/{evaluatorId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateEvaluatorRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          evaluatorArn: S.String,
          evaluatorId: S.String,
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          status: S.String,
        }),
      ).annotate({ identifier: "UpdateEvaluatorResponse" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          name: S.String,
          description: S.optional(SensitiveString),
          roleArn: S.String,
          protocolType: S.optional(S.String),
          protocolConfiguration: S.optional(__S(4739, __c148, 3)),
          authorizerType: S.String,
          authorizerConfiguration: S.optional(__S(3527, __c110, 7)),
          kmsKeyArn: S.optional(S.String),
          customTransformConfiguration: S.optional(__S(4751, __c148, 15)),
          interceptorConfigurations: S.optional(__S(4747, __c148, 11)),
          policyEngineConfiguration: S.optional(__S(4748, __c148, 12)),
          exceptionLevel: S.optional(S.String),
          wafConfiguration: S.optional(__S(4752, __c148, 16)),
          domainOverride: S.optional(__S(4749, __c148, 13)),
          workloadIdentityTemplateArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/gateways/{gatewayIdentifier}/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateGatewayRequest" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          rateLimitId: S.String.pipe(T.HttpLabel("rateLimitId")),
          description: S.optional(S.String),
          entries: __S(2915, __c91, 3),
        }).pipe(
          T.all(
            T.Http({
              method: "PATCH",
              uri: "/gateways/{gatewayIdentifier}/rate-limits/{rateLimitId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateGatewayRateLimitRequest" });
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          ruleId: S.String.pipe(T.HttpLabel("ruleId")),
          priority: S.optional(S.Number),
          conditions: S.optional(__S(4841, __c151, 9)),
          actions: S.optional(__S(4858, __c151, 26)),
          description: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/gateways/{gatewayIdentifier}/rules/{ruleId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateGatewayRuleRequest" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          targetId: S.String.pipe(T.HttpLabel("targetId")),
          name: S.optional(SensitiveString),
          description: S.optional(SensitiveString),
          targetConfiguration: __S(4998, __c156, 6),
          credentialProviderConfigurations: S.optional(__S(5003, __c156, 11)),
          metadataConfiguration: S.optional(__S(5004, __c156, 12)),
          privateEndpoint: S.optional(__S(3426, __c107, 2)),
          certificateConfigurations: S.optional(__S(3429, __c107, 5)),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/gateways/{gatewayIdentifier}/targets/{targetId}/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateGatewayTargetRequest" });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ optionalValue: S.optional(__S(5120, __c160, 0)) }),
      ).annotate({ identifier: "UpdatedHarnessEnvironmentArtifact" });
    case 1:
      return S.suspend(() =>
        S.Struct({ optionalValue: S.optional(__S(5148, __c160, 28)) }),
      ).annotate({ identifier: "UpdatedHarnessMemoryConfiguration" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          harnessId: S.String.pipe(T.HttpLabel("harnessId")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          executionRoleArn: S.optional(S.String),
          environment: S.optional(__S(5057, __c158, 1)),
          environmentArtifact: S.optional(__S(3168, __c99, 0)),
          environmentVariables: S.optional(__S(3584, __c112, 0)),
          authorizerConfiguration: S.optional(__S(3200, __c100, 0)),
          model: S.optional(__S(5125, __c160, 5)),
          systemPrompt: S.optional(__S(5127, __c160, 7)),
          tools: S.optional(__S(5137, __c160, 17)),
          skills: S.optional(__S(5143, __c160, 23)),
          allowedTools: S.optional(__S(2368, __c74, 0)),
          memory: S.optional(__S(3169, __c99, 1)),
          truncation: S.optional(__S(5152, __c161, 0)),
          hooks: S.optional(__S(5157, __c161, 5)),
          maxIterations: S.optional(S.Number),
          maxTokens: S.optional(S.Number),
          timeoutSeconds: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/harnesses/{harnessId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateHarnessRequest" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ optionalValue: S.optional(__S(3527, __c110, 7)) }),
      ).annotate({ identifier: "UpdatedAuthorizerConfiguration" });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          harnessId: S.String.pipe(T.HttpLabel("harnessId")),
          endpointName: S.String.pipe(T.HttpLabel("endpointName")),
          targetVersion: S.optional(S.String),
          description: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/harnesses/{harnessId}/endpoints/{endpointName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateHarnessEndpointRequest" });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ episodicReflectionConfiguration: __S(5393, __c168, 17) }),
        /*@__PURE__*/ S.Struct({ customReflectionConfiguration: __S(5409, __c169, 1) }),
      ]);
    case 1:
      return S.suspend(() =>
        S.Struct({
          topicArn: S.optional(S.String),
          payloadDeliveryBucketName: S.optional(S.String),
        }),
      ).annotate({ identifier: "ModifyInvocationConfigurationInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          triggerConditions: S.optional(__S(5391, __c168, 15)),
          invocationConfiguration: S.optional(__S(3265, __c102, 1)),
          historicalContextWindowSize: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ModifySelfManagedConfiguration" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          extraction: S.optional(__S(5406, __c168, 30)),
          consolidation: S.optional(__S(5408, __c169, 0)),
          reflection: S.optional(__S(3264, __c102, 0)),
          selfManagedConfiguration: S.optional(__S(3266, __c102, 2)),
        }),
      ).annotate({ identifier: "ModifyStrategyConfiguration" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          memoryStrategyId: S.String,
          description: S.optional(SensitiveString),
          namespaces: S.optional(__S(2368, __c74, 0)),
          namespaceTemplates: S.optional(__S(2368, __c74, 0)),
          configuration: S.optional(__S(3267, __c102, 3)),
          memoryRecordSchema: S.optional(__S(5384, __c168, 8)),
          recordExpirySpecification: S.optional(__S(5344, __c167, 0)),
        }),
      ).annotate({ identifier: "ModifyMemoryStrategyInput" });
    case 5:
      return S.Array(__S(3268, __c102, 4));
    case 6:
      return S.suspend(() => S.Struct({ memoryStrategyId: S.String })).annotate({
        identifier: "DeleteMemoryStrategyInput",
      });
    case 7:
      return S.Array(__S(3270, __c102, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          addMemoryStrategies: S.optional(__S(5354, __c167, 10)),
          modifyMemoryStrategies: S.optional(__S(3269, __c102, 5)),
          deleteMemoryStrategies: S.optional(__S(3271, __c102, 7)),
        }),
      ).annotate({ identifier: "ModifyMemoryStrategies" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          memoryId: S.String.pipe(T.HttpLabel("memoryId")),
          description: S.optional(SensitiveString),
          eventExpiryDuration: S.optional(S.Number),
          memoryExecutionRoleArn: S.optional(S.String),
          memoryStrategies: S.optional(__S(3272, __c102, 8)),
          addIndexedKeys: S.optional(__S(5395, __c168, 19)),
          namespaceKeys: S.optional(__S(5398, __c168, 22)),
          streamDeliveryResources: S.optional(__S(5404, __c168, 28)),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/memories/{memoryId}/update" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateMemoryInput" });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentRuntimeName: S.String,
          agentRuntimeArtifact: __S(3649, __c114, 1),
          roleArn: S.String,
          networkConfiguration: S.optional(__S(3617, __c113, 1)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          description: S.optional(SensitiveString),
          authorizerConfiguration: S.optional(__S(3527, __c110, 7)),
          requestHeaderConfiguration: S.optional(__S(3650, __c114, 2)),
          protocolConfiguration: S.optional(__S(3651, __c114, 3)),
          lifecycleConfiguration: S.optional(__S(3618, __c113, 2)),
          hooksConfiguration: S.optional(__S(3656, __c114, 8)),
          environmentVariables: S.optional(__S(3584, __c112, 0)),
          filesystemConfigurations: S.optional(__S(3624, __c113, 8)),
          capacityProviderConfiguration: S.optional(__S(3659, __c114, 11)),
          cpuConfigurations: S.optional(__S(3661, __c114, 13)),
          tags: S.optional(__S(2880, __c90, 0)),
          platformVersion: S.optional(S.String),
          allowedPorts: S.optional(__S(3664, __c114, 16)),
          resourceConfigurations: S.optional(__S(3666, __c114, 18)),
          workloadIdentityTemplateArn: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "PUT", uri: "/runtimes/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateAgentRuntimeRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          agentRuntimeArn: S.String,
          workloadIdentityDetails: S.optional(__S(3552, __c111, 0)),
          workloadIdentityTemplateArn: S.optional(S.String),
          agentRuntimeId: S.String,
          agentRuntimeVersion: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
        }),
      ).annotate({ identifier: "CreateAgentRuntimeResponse" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ secretArn: S.String })).annotate({
        identifier: "SecretsManagerCertificateConfiguration",
      });
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          securityGroups: __S(2368, __c74, 0),
          subnets: __S(2368, __c74, 0),
          requireServiceS3Endpoint: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "VpcConfig" });
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ bucket: S.String, prefix: S.String, versionId: S.optional(S.String) }),
      ).annotate({ identifier: "S3Location" });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ s3: __S(3392, __c106, 0) })]);
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.Union([/*@__PURE__*/ S.Struct({ resourceConfigurationIdentifier: S.String })]);
    case 1:
      return S.suspend(() =>
        S.Struct({
          vpcIdentifier: S.String,
          subnetIds: __S(2368, __c74, 0),
          endpointIpAddressType: S.String,
          securityGroupIds: S.optional(__S(2368, __c74, 0)),
          tags: S.optional(__S(2880, __c90, 0)),
          routingDomain: S.optional(S.String),
        }),
      ).annotate({ identifier: "ManagedVpcResource" });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ selfManagedLatticeResource: __S(3424, __c107, 0) }),
        /*@__PURE__*/ S.Struct({ managedVpcResource: __S(3425, __c107, 1) }),
      ]);
    case 3:
      return S.suspend(() =>
        S.Struct({ uri: S.String, bucketOwnerAccountId: S.optional(S.String) }),
      ).annotate({ identifier: "S3CertificateConfiguration" });
    case 4:
      return S.Union([
        /*@__PURE__*/ S.Struct({ s3: __S(3427, __c107, 3) }),
        /*@__PURE__*/ S.Struct({ secretsManager: __S(3328, __c104, 0) }),
      ]);
    case 5:
      return S.Array(__S(3428, __c107, 4));
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ domain: S.String, privateEndpoint: __S(3426, __c107, 2) }),
      ).annotate({ identifier: "PrivateEndpointOverride" });
    case 1:
      return S.Array(__S(3456, __c108, 0));
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ arn: S.String })).annotate({
        identifier: "HostingEnvironment",
      });
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ matchValueString: S.String }),
        /*@__PURE__*/ S.Struct({ matchValueStringList: __S(2368, __c74, 0) }),
      ]);
    case 1:
      return S.suspend(() =>
        S.Struct({ claimMatchValue: __S(3520, __c110, 0), claimMatchOperator: S.String }),
      ).annotate({ identifier: "AuthorizingClaimMatchValueType" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          inboundTokenClaimName: S.String,
          inboundTokenClaimValueType: S.String,
          authorizingClaimMatchValue: __S(3521, __c110, 1),
        }),
      ).annotate({ identifier: "CustomClaimValidationType" });
    case 3:
      return S.Array(__S(3522, __c110, 2));
    case 4:
      return S.Array(__S(3488, __c109, 0));
    case 5:
      return S.suspend(() =>
        S.Struct({
          hostingEnvironments: S.optional(__S(3524, __c110, 4)),
          workloadIdentities: S.optional(__S(2368, __c74, 0)),
        }),
      ).annotate({ identifier: "AllowedWorkloadConfiguration" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          discoveryUrl: S.String,
          allowedAudience: S.optional(__S(2368, __c74, 0)),
          allowedClients: S.optional(__S(2368, __c74, 0)),
          allowedScopes: S.optional(__S(2368, __c74, 0)),
          advertisedScopeMapping: S.optional(__S(2880, __c90, 0)),
          customClaims: S.optional(__S(3523, __c110, 3)),
          privateEndpoint: S.optional(__S(3426, __c107, 2)),
          privateEndpointOverrides: S.optional(__S(3457, __c108, 1)),
          certificateConfigurations: S.optional(__S(3429, __c107, 5)),
          allowedWorkloadConfiguration: S.optional(__S(3525, __c110, 5)),
        }),
      ).annotate({ identifier: "CustomJWTAuthorizerConfiguration" });
    case 7:
      return S.Union([/*@__PURE__*/ S.Struct({ customJWTAuthorizer: __S(3526, __c110, 6) })]);
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ workloadIdentityArn: S.optional(S.String) })).annotate({
        identifier: "WorkloadIdentityDetails",
      });
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ SensitiveString.pipe(S.optional));
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ containerUri: S.String })).annotate({
        identifier: "ContainerConfiguration",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ networkMode: S.String, networkModeConfig: S.optional(__S(3360, __c105, 0)) }),
      ).annotate({ identifier: "NetworkConfiguration" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          idleRuntimeSessionTimeout: S.optional(S.Number),
          maxLifetime: S.optional(S.Number),
        }),
      ).annotate({ identifier: "LifecycleConfiguration" });
    case 3:
      return S.suspend(() => S.Struct({ mountPath: S.String })).annotate({
        identifier: "SessionStorageConfiguration",
      });
    case 4:
      return S.suspend(() => S.Struct({ accessPointArn: S.String, mountPath: S.String })).annotate({
        identifier: "S3FilesAccessPointConfiguration",
      });
    case 5:
      return S.suspend(() => S.Struct({ volumeName: S.String, mountPath: S.String })).annotate({
        identifier: "CapacityProviderVolumeConfiguration",
      });
    case 6:
      return S.suspend(() =>
        S.Struct({
          bucket: S.String,
          mountPath: S.String,
          prefix: S.optional(S.String),
          s3BucketOwner: S.optional(S.String),
          s3BucketRegion: S.optional(S.String),
        }),
      ).annotate({ identifier: "S3BucketMountConfiguration" });
    case 7:
      return S.Union([
        /*@__PURE__*/ S.Struct({ sessionStorage: __S(3619, __c113, 3) }),
        /*@__PURE__*/ S.Struct({ s3FilesAccessPoint: __S(3620, __c113, 4) }),
        /*@__PURE__*/ S.Struct({ efsAccessPoint: __S(3620, __c113, 4) }),
        /*@__PURE__*/ S.Struct({ capacityProviderVolume: __S(3621, __c113, 5) }),
        /*@__PURE__*/ S.Struct({ s3BucketMount: __S(3622, __c113, 6) }),
      ]);
    case 8:
      return S.Array(__S(3623, __c113, 7));
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          code: __S(3393, __c106, 1),
          runtime: S.String,
          entryPoint: __S(2368, __c74, 0),
        }),
      ).annotate({ identifier: "CodeConfiguration" });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ containerConfiguration: __S(3616, __c113, 0) }),
        /*@__PURE__*/ S.Struct({ codeConfiguration: __S(3648, __c114, 0) }),
      ]);
    case 2:
      return S.Union([/*@__PURE__*/ S.Struct({ requestHeaderAllowlist: __S(2368, __c74, 0) })]);
    case 3:
      return S.suspend(() =>
        S.Struct({
          serverProtocol: S.String,
          port: S.optional(S.Number),
          path: S.optional(S.String),
        }),
      ).annotate({ identifier: "ProtocolConfiguration" });
    case 4:
      return S.suspend(() => S.Struct({ path: S.String, port: S.optional(S.Number) })).annotate({
        identifier: "HttpPostLifecycleHookAction",
      });
    case 5:
      return S.Union([/*@__PURE__*/ S.Struct({ httpPost: __S(3652, __c114, 4) })]);
    case 6:
      return S.suspend(() => S.Struct({ action: __S(3653, __c114, 5) })).annotate({
        identifier: "LifecycleHook",
      });
    case 7:
      return S.suspend(() => S.Struct({ warmup: S.optional(__S(3654, __c114, 6)) })).annotate({
        identifier: "BuildLifecycleHooks",
      });
    case 8:
      return S.suspend(() => S.Struct({ build: S.optional(__S(3655, __c114, 7)) })).annotate({
        identifier: "RuntimeHooksConfiguration",
      });
    case 9:
      return S.suspend(() => S.Struct({ privilegeMode: S.optional(S.String) })).annotate({
        identifier: "LinuxOperatingSystemConfiguration",
      });
    case 10:
      return S.Union([/*@__PURE__*/ S.Struct({ linux: __S(3657, __c114, 9) })]);
    case 11:
      return S.suspend(() =>
        S.Struct({
          capacityProviderArn: S.optional(S.String),
          operatingSystemConfiguration: S.optional(__S(3658, __c114, 10)),
        }),
      ).annotate({ identifier: "CapacityProviderConfiguration" });
    case 12:
      return S.suspend(() => S.Struct({ architecture: S.String })).annotate({
        identifier: "CpuConfiguration",
      });
    case 13:
      return S.Array(__S(3660, __c114, 12));
    case 14:
      return S.suspend(() => S.Struct({ from: S.Number, to: S.Number })).annotate({
        identifier: "PortRange",
      });
    case 15:
      return S.Union([
        /*@__PURE__*/ S.Struct({ port: S.Number }),
        /*@__PURE__*/ S.Struct({ portRange: __S(3662, __c114, 14) }),
      ]);
    case 16:
      return S.Array(__S(3663, __c114, 15));
    case 17:
      return S.suspend(() => S.Struct({ minimumMemoryInMiB: S.Number })).annotate({
        identifier: "ResourceConfiguration",
      });
    case 18:
      return S.Array(__S(3665, __c114, 17));
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          credentialProviderVendor: S.String,
          oauth2ProviderConfigInput: __S(5476, __c171, 4),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/UpdateOauth2CredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateOauth2CredentialProviderRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          clientSecretArn: __S(3328, __c104, 0),
          clientSecretJsonKey: S.optional(S.String),
          clientSecretSource: S.optional(S.String),
          name: S.String,
          credentialProviderVendor: S.String,
          credentialProviderArn: S.String,
          callbackUrl: S.optional(S.String),
          oauth2ProviderConfigOutput: __S(5515, __c172, 11),
          createdTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lastUpdatedTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          status: S.optional(S.String),
        }),
      ).annotate({ identifier: "UpdateOauth2CredentialProviderResponse" });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          onlineEvaluationConfigId: S.String.pipe(T.HttpLabel("onlineEvaluationConfigId")),
          description: S.optional(SensitiveString),
          rule: S.optional(__S(5605, __c175, 5)),
          dataSourceConfig: S.optional(__S(5607, __c175, 7)),
          evaluators: S.optional(__S(5609, __c175, 9)),
          insights: S.optional(__S(5569, __c174, 1)),
          clusteringConfig: S.optional(__S(5570, __c174, 2)),
          outputConfig: S.optional(__S(5611, __c175, 11)),
          evaluationExecutionRoleArn: S.optional(S.String),
          executionStatus: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/online-evaluation-configs/{onlineEvaluationConfigId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateOnlineEvaluationConfigRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          onlineEvaluationConfigArn: S.String,
          onlineEvaluationConfigId: S.String,
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          status: S.String,
          executionStatus: S.String,
          failureReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "UpdateOnlineEvaluationConfigResponse" });
  }
}
function __c117(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          paymentManagerId: S.String.pipe(T.HttpLabel("paymentManagerId")),
          paymentConnectorId: S.String.pipe(T.HttpLabel("paymentConnectorId")),
          description: S.optional(S.String),
          type: S.optional(S.String),
          credentialProviderConfigurations: S.optional(__S(5667, __c177, 3)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "PATCH",
              uri: "/payments/managers/{paymentManagerId}/connectors/{paymentConnectorId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdatePaymentConnectorRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          paymentConnectorId: S.String,
          paymentManagerId: S.String,
          name: S.String,
          type: S.String,
          credentialProviderConfigurations: __S(5667, __c177, 3),
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
          authorizationUrl: S.optional(S.String),
        }),
      ).annotate({ identifier: "UpdatePaymentConnectorResponse" });
  }
}
function __c118(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          credentialProviderVendor: S.String,
          providerConfigurationInput: __S(5765, __c180, 5),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/UpdatePaymentCredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdatePaymentCredentialProviderRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          credentialProviderVendor: S.String,
          credentialProviderArn: S.String,
          providerConfigurationOutput: __S(5733, __c179, 5),
          createdTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lastUpdatedTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "UpdatePaymentCredentialProviderResponse" });
  }
}
function __c119(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          paymentManagerId: S.String.pipe(T.HttpLabel("paymentManagerId")),
          description: S.optional(S.String),
          authorizerType: S.optional(S.String),
          authorizerConfiguration: S.optional(__S(3527, __c110, 7)),
          roleArn: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          kmsKeyArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/payments/managers/{paymentManagerId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdatePaymentManagerRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          paymentManagerArn: S.String,
          paymentManagerId: S.String,
          name: S.String,
          authorizerType: S.String,
          roleArn: S.String,
          workloadIdentityDetails: S.optional(__S(3552, __c111, 0)),
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
          kmsKeyArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "UpdatePaymentManagerResponse" });
  }
}
function __c120(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")),
          policyId: S.String.pipe(T.HttpLabel("policyId")),
          description: S.optional(__S(2720, __c85, 0)),
          definition: S.optional(__S(5858, __c183, 2)),
          validationMode: S.optional(S.String),
          enforcementMode: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "PATCH",
              uri: "/policy-engines/{policyEngineId}/policies/{policyId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdatePolicyRequest" });
  }
}
function __c121(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ optionalValue: S.optional(S.String) })).annotate({
        identifier: "UpdatedPolicyInformationProviderUrl",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          credentialProvider: S.optional(__S(5952, __c186, 0)),
          url: S.optional(__S(3872, __c121, 0)),
        }),
      ).annotate({ identifier: "UpdatePolicyInformationProviderConfiguration" });
    case 2:
      return S.suspend(() =>
        S.Struct({ providerConfiguration: S.optional(__S(3873, __c121, 1)) }),
      ).annotate({ identifier: "UpdatedPolicyInformationProviderConfiguration" });
    case 3:
      return S.Record(S.String, /*@__PURE__*/ __S(3874, __c121, 2).pipe(S.optional));
    case 4:
      return S.suspend(() =>
        S.Struct({
          policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")),
          description: S.optional(__S(2720, __c85, 0)),
          policyInformationProviderConfiguration: S.optional(__S(3875, __c121, 3)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/policy-engines/{policyEngineId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdatePolicyEngineRequest" });
  }
}
function __c122(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ optionalValue: S.optional(__S(6016, __c188, 0)) }),
      ).annotate({ identifier: "UpdatedApprovalConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          registryId: S.String.pipe(T.HttpLabel("registryId")),
          name: S.optional(S.String),
          description: S.optional(__S(2720, __c85, 0)),
          authorizerConfiguration: S.optional(__S(3200, __c100, 0)),
          approvalConfiguration: S.optional(__S(3904, __c122, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/registries/{registryId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateRegistryRequest" });
  }
}
function __c123(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ optionalValue: S.optional(__S(6080, __c190, 0)) }),
      ).annotate({ identifier: "UpdatedServerDefinition" });
    case 1:
      return S.suspend(() =>
        S.Struct({ optionalValue: S.optional(__S(6081, __c190, 1)) }),
      ).annotate({ identifier: "UpdatedToolsDefinition" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          server: S.optional(__S(3936, __c123, 0)),
          tools: S.optional(__S(3937, __c123, 1)),
        }),
      ).annotate({ identifier: "UpdatedMcpDescriptorFields" });
    case 3:
      return S.suspend(() =>
        S.Struct({ optionalValue: S.optional(__S(3938, __c123, 2)) }),
      ).annotate({ identifier: "UpdatedMcpDescriptor" });
    case 4:
      return S.suspend(() =>
        S.Struct({ optionalValue: S.optional(__S(6083, __c190, 3)) }),
      ).annotate({ identifier: "UpdatedA2aDescriptor" });
    case 5:
      return S.suspend(() =>
        S.Struct({ optionalValue: S.optional(__S(6084, __c190, 4)) }),
      ).annotate({ identifier: "UpdatedCustomDescriptor" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          skillMd: S.optional(__S(3941, __c123, 5)),
          skillDefinition: S.optional(__S(3936, __c123, 0)),
        }),
      ).annotate({ identifier: "UpdatedAgentSkillsDescriptorFields" });
    case 7:
      return S.suspend(() =>
        S.Struct({ optionalValue: S.optional(__S(3942, __c123, 6)) }),
      ).annotate({ identifier: "UpdatedAgentSkillsDescriptor" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          mcp: S.optional(__S(3939, __c123, 3)),
          a2a: S.optional(__S(3940, __c123, 4)),
          custom: S.optional(__S(3941, __c123, 5)),
          agentSkills: S.optional(__S(3943, __c123, 7)),
        }),
      ).annotate({ identifier: "UpdatedDescriptorsUnion" });
    case 9:
      return S.suspend(() =>
        S.Struct({ optionalValue: S.optional(__S(3944, __c123, 8)) }),
      ).annotate({ identifier: "UpdatedDescriptors" });
    case 10:
      return S.suspend(() => S.Struct({ optionalValue: S.optional(S.String) })).annotate({
        identifier: "UpdatedSynchronizationType",
      });
    case 11:
      return S.suspend(() =>
        S.Struct({ optionalValue: S.optional(__S(6093, __c190, 13)) }),
      ).annotate({ identifier: "UpdatedSynchronizationConfiguration" });
    case 12:
      return S.suspend(() =>
        S.Struct({
          registryId: S.String.pipe(T.HttpLabel("registryId")),
          recordId: S.String.pipe(T.HttpLabel("recordId")),
          name: S.optional(S.String),
          description: S.optional(__S(2720, __c85, 0)),
          descriptorType: S.optional(S.String),
          descriptors: S.optional(__S(3945, __c123, 9)),
          recordVersion: S.optional(S.String),
          synchronizationType: S.optional(__S(3946, __c123, 10)),
          synchronizationConfiguration: S.optional(__S(3947, __c123, 11)),
          triggerSynchronization: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/registries/{registryId}/records/{recordId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateRegistryRecordRequest" });
  }
}
function __c124(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.String.pipe(T.HttpLabel("registryId")),
          recordId: S.String.pipe(T.HttpLabel("recordId")),
          status: S.String,
          statusReason: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/registries/{registryId}/records/{recordId}/status" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateRegistryRecordStatusRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          registryArn: S.String,
          recordArn: S.String,
          recordId: S.String,
          status: S.String,
          statusReason: S.String,
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "UpdateRegistryRecordStatusResponse" });
  }
}
function __c125(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentRuntimeId: S.String.pipe(T.HttpLabel("agentRuntimeId")),
          name: SensitiveString,
          agentRuntimeVersion: S.optional(S.String),
          description: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/runtimes/{agentRuntimeId}/runtime-endpoints/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateAgentRuntimeEndpointRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          targetVersion: S.String,
          agentRuntimeEndpointArn: S.String,
          agentRuntimeArn: S.String,
          agentRuntimeId: S.optional(S.String),
          endpointName: S.optional(SensitiveString),
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "CreateAgentRuntimeEndpointResponse" });
  }
}
function __c126(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          allowedResourceOauth2ReturnUrls: S.optional(__S(2368, __c74, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/UpdateWorkloadIdentity" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateWorkloadIdentityRequest" });
  }
}
function __c127(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          apiKey: S.optional(SensitiveString),
          apiKeySecretConfig: S.optional(__S(4096, __c128, 0)),
          apiKeySecretSource: S.optional(S.String),
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/CreateApiKeyCredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateApiKeyCredentialProviderRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          apiKeySecretArn: __S(3328, __c104, 0),
          apiKeySecretJsonKey: S.optional(S.String),
          apiKeySecretSource: S.optional(S.String),
          name: S.String,
          credentialProviderArn: S.String,
        }),
      ).annotate({ identifier: "CreateApiKeyCredentialProviderResponse" });
  }
}
function __c128(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ secretId: S.String, jsonKey: S.String })).annotate({
        identifier: "SecretReference",
      });
  }
}
function __c129(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(SensitiveString),
          executionRoleArn: S.optional(S.String),
          networkConfiguration: __S(4160, __c130, 0),
          recording: S.optional(__S(4192, __c131, 0)),
          browserSigning: S.optional(__S(4193, __c131, 1)),
          enterprisePolicies: S.optional(__S(4195, __c131, 3)),
          certificates: S.optional(__S(4163, __c130, 3)),
          filesystemConfigurations: S.optional(__S(4166, __c130, 6)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(T.all(T.Http({ method: "PUT", uri: "/browsers" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateBrowserRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          browserId: S.String,
          browserArn: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
        }),
      ).annotate({ identifier: "CreateBrowserResponse" });
  }
}
function __c130(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkMode: S.String, vpcConfig: S.optional(__S(3360, __c105, 0)) }),
      ).annotate({ identifier: "BrowserNetworkConfiguration" });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ secretsManager: __S(3328, __c104, 0) })]);
    case 2:
      return S.suspend(() => S.Struct({ location: __S(4161, __c130, 1) })).annotate({
        identifier: "Certificate",
      });
    case 3:
      return S.Array(__S(4162, __c130, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ accessPointArn: S.String, mountPath: S.String, fileSystemArn: S.String }),
      ).annotate({ identifier: "S3FilesConfiguration" });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ s3FilesConfiguration: __S(4164, __c130, 4) }),
        /*@__PURE__*/ S.Struct({ efsConfiguration: __S(4164, __c130, 4) }),
      ]);
    case 6:
      return S.Array(__S(4165, __c130, 5));
  }
}
function __c131(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ enabled: S.optional(S.Boolean), s3Location: S.optional(__S(3392, __c106, 0)) }),
      ).annotate({ identifier: "RecordingConfig" });
    case 1:
      return S.suspend(() => S.Struct({ enabled: S.Boolean })).annotate({
        identifier: "BrowserSigningConfigInput",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({ location: __S(3393, __c106, 1), type: S.optional(S.String) }),
      ).annotate({ identifier: "BrowserEnterprisePolicy" });
    case 3:
      return S.Array(__S(4194, __c131, 2));
  }
}
function __c132(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(SensitiveString),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(
          T.all(T.Http({ method: "PUT", uri: "/browser-profiles" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateBrowserProfileRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          profileId: S.String,
          profileArn: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
        }),
      ).annotate({ identifier: "CreateBrowserProfileResponse" });
  }
}
function __c133(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(SensitiveString),
          permissionsConfiguration: __S(4288, __c134, 0),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(2880, __c90, 0)),
          computeConfiguration: __S(4307, __c134, 19),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/capacity-providers" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateCapacityProviderInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          capacityProviderId: S.String,
          capacityProviderArn: S.String,
          name: S.String,
          status: S.String,
        }),
      ).annotate({ identifier: "CreateCapacityProviderOutput" });
  }
}
function __c134(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ capacityProviderOperatorRoleArn: S.String })).annotate({
        identifier: "PermissionsConfiguration",
      });
    case 1:
      return S.suspend(() => S.Struct({ allowedInstanceTypes: __S(2368, __c74, 0) })).annotate({
        identifier: "InstanceRequirements",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          volumeType: S.optional(S.String),
          iops: S.optional(S.Number),
          throughput: S.optional(S.Number),
          encrypted: S.optional(S.Boolean),
          kmsKeyId: S.optional(S.String),
          snapshotId: S.optional(S.String),
          volumeSize: S.optional(S.Number),
          volumeInitializationRate: S.optional(S.Number),
          ebsCardIndex: S.optional(S.Number),
        }),
      ).annotate({ identifier: "EphemeralEBSVolumeConfiguration" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          deviceName: S.optional(S.String),
          virtualName: S.optional(S.String),
          ebs: S.optional(__S(4290, __c134, 2)),
        }),
      ).annotate({ identifier: "EphemeralBlockDeviceMapping" });
    case 4:
      return S.Array(__S(4291, __c134, 3));
    case 5:
      return S.suspend(() => S.Struct({ licenseConfigurationArn: S.String })).annotate({
        identifier: "LicenseSpecification",
      });
    case 6:
      return S.Array(__S(4293, __c134, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          capacityReservationId: S.optional(S.String),
          capacityReservationResourceGroupArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "CapacityReservationTarget" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          capacityReservationPreference: S.optional(S.String),
          capacityReservationTarget: S.optional(__S(4295, __c134, 7)),
        }),
      ).annotate({ identifier: "CapacityReservationSpecification" });
    case 9:
      return S.suspend(() => S.Struct({ nestedVirtualization: S.optional(S.String) })).annotate({
        identifier: "CpuOptions",
      });
    case 10:
      return S.suspend(() =>
        S.Struct({
          operatingSystem: S.String,
          instanceRequirements: __S(4289, __c134, 1),
          ephemeralVolumes: S.optional(__S(4292, __c134, 4)),
          monitoring: S.optional(S.String),
          licenseSpecifications: S.optional(__S(4294, __c134, 6)),
          capacityReservationSpecification: S.optional(__S(4296, __c134, 8)),
          sshKeyName: S.optional(S.String),
          instanceProfileArn: S.optional(S.String),
          propagatedTags: S.optional(__S(2880, __c90, 0)),
          cpuOptions: S.optional(__S(4297, __c134, 9)),
        }),
      ).annotate({ identifier: "LaunchParameters" });
    case 11:
      return S.Union([/*@__PURE__*/ S.Struct({ launchParameters: __S(4298, __c134, 10) })]);
    case 12:
      return S.suspend(() =>
        S.Struct({ subnets: __S(2368, __c74, 0), securityGroups: __S(2368, __c74, 0) }),
      ).annotate({ identifier: "VpcConfiguration" });
    case 13:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          sizeGiB: S.Number,
          volumeType: S.optional(S.String),
          iops: S.optional(S.Number),
          throughput: S.optional(S.Number),
          encrypted: S.optional(S.Boolean),
          kmsKeyId: S.optional(S.String),
          snapshotId: S.optional(S.String),
        }),
      ).annotate({ identifier: "EbsVolumeConfiguration" });
    case 14:
      return S.Union([/*@__PURE__*/ S.Struct({ ebsConfiguration: __S(4301, __c134, 13) })]);
    case 15:
      return S.Array(__S(4302, __c134, 14));
    case 16:
      return S.suspend(() =>
        S.Struct({ idleInstanceTimeout: S.optional(S.Number), maxLifetime: S.optional(S.Number) }),
      ).annotate({ identifier: "InstanceLifecycleConfiguration" });
    case 17:
      return S.suspend(() =>
        S.Struct({
          volumeType: S.optional(S.String),
          iops: S.optional(S.Number),
          throughput: S.optional(S.Number),
          encrypted: S.optional(S.Boolean),
          kmsKeyId: S.optional(S.String),
          freeSpaceGiB: S.optional(S.Number),
        }),
      ).annotate({ identifier: "RootVolumeConfiguration" });
    case 18:
      return S.suspend(() =>
        S.Struct({
          launchTemplateSource: __S(4299, __c134, 11),
          vpcConfiguration: __S(4300, __c134, 12),
          volumes: S.optional(__S(4303, __c134, 15)),
          lifecycleConfiguration: S.optional(__S(4304, __c134, 16)),
          rootVolume: S.optional(__S(4305, __c134, 17)),
        }),
      ).annotate({ identifier: "Ec2Configuration" });
    case 19:
      return S.Union([/*@__PURE__*/ S.Struct({ ec2Configuration: __S(4306, __c134, 18) })]);
  }
}
function __c135(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(SensitiveString),
          executionRoleArn: S.optional(S.String),
          networkConfiguration: __S(4160, __c130, 0),
          certificates: S.optional(__S(4163, __c130, 3)),
          filesystemConfigurations: S.optional(__S(4166, __c130, 6)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(
          T.all(T.Http({ method: "PUT", uri: "/code-interpreters" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateCodeInterpreterRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          codeInterpreterId: S.String,
          codeInterpreterArn: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
        }),
      ).annotate({ identifier: "CreateCodeInterpreterResponse" });
  }
}
function __c136(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          bundleName: S.String,
          description: S.optional(SensitiveString),
          components: __S(4417, __c138, 1),
          branchName: S.optional(S.String),
          commitMessage: S.optional(S.String),
          createdBy: S.optional(__S(4384, __c137, 0)),
          kmsKeyArn: S.optional(S.String),
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/configuration-bundles/create" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateConfigurationBundleRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          bundleArn: S.String,
          bundleId: S.String,
          versionId: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CreateConfigurationBundleResponse" });
  }
}
function __c137(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ name: S.String, arn: S.optional(S.String) })).annotate({
        identifier: "VersionCreatedBySource",
      });
  }
}
function __c138(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ configuration: S.Any })).annotate({
        identifier: "ComponentConfiguration",
      });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ __S(4416, __c138, 0).pipe(S.optional));
  }
}
function __c139(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          executionRoleArn: S.String,
          idpConfig: __S(4512, __c141, 0),
          name: S.String,
          sources: __S(4481, __c140, 1),
          description: S.optional(S.String),
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/CreateConsentPortal" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateConsentPortalRequest" });
  }
}
function __c140(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ identifier: S.String, type: S.String })).annotate({
        identifier: "ConsentPortalSource",
      });
    case 1:
      return S.Array(__S(4480, __c140, 0));
  }
}
function __c141(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          credentialProviderArn: S.String,
          scopes: __S(2368, __c74, 0),
          audience: S.optional(S.String),
        }),
      ).annotate({ identifier: "ConsentPortalIdpConfig" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sources: __S(4481, __c140, 1),
          consentPortalArn: S.String,
          consentPortalId: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          description: S.optional(S.String),
          executionRoleArn: S.String,
          idpConfig: __S(4512, __c141, 0),
          name: S.String,
          portalUrl: S.optional(S.String),
          status: S.String,
          statusReason: S.optional(S.String),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CreateConsentPortalResponse" });
  }
}
function __c142(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          datasetName: S.String,
          description: S.optional(S.String),
          source: S.optional(__S(2402, __c75, 2)),
          schemaType: S.optional(S.String),
          kmsKeyArn: S.optional(S.String),
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/datasets" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDatasetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          datasetArn: S.String,
          datasetId: S.String,
          status: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CreateDatasetResponse" });
  }
}
function __c143(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/datasets/{datasetId}/versions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDatasetVersionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          datasetArn: S.String,
          datasetId: S.String,
          status: S.String,
          datasetVersion: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CreateDatasetVersionResponse" });
  }
}
function __c144(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          evaluatorName: S.String,
          description: S.optional(SensitiveString),
          evaluatorConfig: __S(4658, __c145, 18),
          level: S.String,
          kmsKeyArn: S.optional(S.String),
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/evaluators/create" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateEvaluatorRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          evaluatorArn: S.String,
          evaluatorId: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          status: S.String,
        }),
      ).annotate({ identifier: "CreateEvaluatorResponse" });
  }
}
function __c145(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ definition: S.String, value: S.Number, label: S.String }),
      ).annotate({ identifier: "NumericalScaleDefinition" });
    case 1:
      return S.Array(__S(4640, __c145, 0));
    case 2:
      return S.suspend(() => S.Struct({ definition: S.String, label: S.String })).annotate({
        identifier: "CategoricalScaleDefinition",
      });
    case 3:
      return S.Array(__S(4642, __c145, 2));
    case 4:
      return S.Union([
        /*@__PURE__*/ S.Struct({ numerical: __S(4641, __c145, 1) }),
        /*@__PURE__*/ S.Struct({ categorical: __S(4643, __c145, 3) }),
      ]);
    case 5:
      return S.suspend(() =>
        S.Struct({
          dimensionName: S.String,
          dimensionInstruction: SensitiveString,
          dimensionRatingScale: __S(4644, __c145, 4),
        }),
      ).annotate({ identifier: "EvaluationDimension" });
    case 6:
      return S.Array(__S(4645, __c145, 5));
    case 7:
      return S.Union([
        /*@__PURE__*/ S.Struct({ numerical: __S(4641, __c145, 1) }),
        /*@__PURE__*/ S.Struct({ categorical: __S(4643, __c145, 3) }),
        /*@__PURE__*/ S.Struct({ multiDimensional: __S(4646, __c145, 6) }),
      ]);
    case 8:
      return S.suspend(() =>
        S.Struct({
          maxTokens: S.optional(S.Number),
          temperature: S.optional(S.Number),
          topP: S.optional(S.Number),
          stopSequences: S.optional(__S(2368, __c74, 0)),
        }),
      ).annotate({ identifier: "InferenceConfiguration" });
    case 9:
      return S.suspend(() => S.Struct({ mode: S.String })).annotate({
        identifier: "PromptCachingConfiguration",
      });
    case 10:
      return S.suspend(() =>
        S.Struct({
          modelId: S.String,
          inferenceConfig: S.optional(__S(4648, __c145, 8)),
          additionalModelRequestFields: S.optional(S.Any),
          promptCachingConfig: S.optional(__S(4649, __c145, 9)),
        }),
      ).annotate({ identifier: "BedrockEvaluatorModelConfig" });
    case 11:
      return S.suspend(() => S.Struct({ effort: S.optional(S.String) })).annotate({
        identifier: "ReasoningConfiguration",
      });
    case 12:
      return S.suspend(() =>
        S.Struct({
          modelId: S.String,
          maxOutputTokens: S.optional(S.Number),
          temperature: S.optional(S.Number),
          topP: S.optional(S.Number),
          reasoning: S.optional(__S(4651, __c145, 11)),
          promptCachingConfig: S.optional(__S(4649, __c145, 9)),
        }),
      ).annotate({ identifier: "OpenResponsesEvaluatorModelConfig" });
    case 13:
      return S.Union([
        /*@__PURE__*/ S.Struct({ bedrockEvaluatorModelConfig: __S(4650, __c145, 10) }),
        /*@__PURE__*/ S.Struct({ responsesEvaluatorModelConfig: __S(4652, __c145, 12) }),
      ]);
    case 14:
      return S.suspend(() =>
        S.Struct({
          instructions: SensitiveString,
          ratingScale: __S(4647, __c145, 7),
          modelConfig: __S(4653, __c145, 13),
        }),
      ).annotate({ identifier: "LlmAsAJudgeEvaluatorConfig" });
    case 15:
      return S.suspend(() =>
        S.Struct({ lambdaArn: S.String, lambdaTimeoutInSeconds: S.optional(S.Number) }),
      ).annotate({ identifier: "LambdaEvaluatorConfig" });
    case 16:
      return S.Union([/*@__PURE__*/ S.Struct({ lambdaConfig: __S(4655, __c145, 15) })]);
    case 17:
      return S.suspend(() =>
        S.Struct({ baseEvaluatorId: S.String, modelConfig: __S(4653, __c145, 13) }),
      ).annotate({ identifier: "DerivedEvaluatorConfig" });
    case 18:
      return S.Union([
        /*@__PURE__*/ S.Struct({ llmAsAJudge: __S(4654, __c145, 14) }),
        /*@__PURE__*/ S.Struct({ codeBased: __S(4656, __c145, 16) }),
        /*@__PURE__*/ S.Struct({ derived: __S(4657, __c145, 17) }),
      ]);
  }
}
function __c146(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(SensitiveString),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          roleArn: S.String,
          protocolType: S.optional(S.String),
          protocolConfiguration: S.optional(__S(4739, __c148, 3)),
          authorizerType: S.String,
          authorizerConfiguration: S.optional(__S(3527, __c110, 7)),
          kmsKeyArn: S.optional(S.String),
          interceptorConfigurations: S.optional(__S(4747, __c148, 11)),
          policyEngineConfiguration: S.optional(__S(4748, __c148, 12)),
          exceptionLevel: S.optional(S.String),
          tags: S.optional(__S(2880, __c90, 0)),
          domainOverride: S.optional(__S(4749, __c148, 13)),
          workloadIdentityTemplateArn: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/gateways/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateGatewayRequest" });
  }
}
function __c147(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c148(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ sessionTimeoutInSeconds: S.optional(S.Number) })).annotate({
        identifier: "SessionConfiguration",
      });
    case 1:
      return S.suspend(() => S.Struct({ enableResponseStreaming: S.optional(S.Boolean) })).annotate(
        { identifier: "StreamingConfiguration" },
      );
    case 2:
      return S.suspend(() =>
        S.Struct({
          supportedVersions: S.optional(__S(2368, __c74, 0)),
          instructions: S.optional(SensitiveString),
          searchType: S.optional(S.String),
          sessionConfiguration: S.optional(__S(4736, __c148, 0)),
          streamingConfiguration: S.optional(__S(4737, __c148, 1)),
          disableMcpListToolsPagination: S.optional(S.Boolean),
          listingFailureMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "MCPGatewayConfiguration" });
    case 3:
      return S.Union([/*@__PURE__*/ S.Struct({ mcp: __S(4738, __c148, 2) })]);
    case 4:
      return S.Union([/*@__PURE__*/ S.Struct({ lambda: __S(3488, __c109, 0) })]);
    case 5:
      return S.Union([/*@__PURE__*/ S.Struct({ field: S.String })]);
    case 6:
      return S.Array(__S(4741, __c148, 5));
    case 7:
      return S.suspend(() => S.Struct({ exclude: __S(4742, __c148, 6) })).annotate({
        identifier: "InterceptorPayloadFilter",
      });
    case 8:
      return S.suspend(() =>
        S.Struct({
          passRequestHeaders: S.Boolean,
          payloadFilter: S.optional(__S(4743, __c148, 7)),
        }),
      ).annotate({ identifier: "InterceptorInputConfiguration" });
    case 9:
      return S.suspend(() => S.Struct({ maxEventsPerInvocation: S.optional(S.Number) })).annotate({
        identifier: "ResponseStreamingConfiguration",
      });
    case 10:
      return S.suspend(() =>
        S.Struct({
          interceptor: __S(4740, __c148, 4),
          interceptionPoints: __S(4704, __c147, 0),
          inputConfiguration: S.optional(__S(4744, __c148, 8)),
          responseInterceptionMode: S.optional(S.String),
          responseStreamingConfiguration: S.optional(__S(4745, __c148, 9)),
        }),
      ).annotate({ identifier: "GatewayInterceptorConfiguration" });
    case 11:
      return S.Array(__S(4746, __c148, 10));
    case 12:
      return S.suspend(() => S.Struct({ arn: S.String, mode: S.String })).annotate({
        identifier: "GatewayPolicyEngineConfiguration",
      });
    case 13:
      return S.suspend(() =>
        S.Struct({
          defaultDomain: S.String,
          alternateDomains: S.optional(__S(2368, __c74, 0)),
        }).pipe(S.encodeKeys({ defaultDomain: "default" })),
      ).annotate({ identifier: "DomainOverride" });
    case 14:
      return S.suspend(() => S.Struct({ arn: S.optional(S.String) })).annotate({
        identifier: "LambdaTransformConfiguration",
      });
    case 15:
      return S.suspend(() => S.Struct({ lambda: S.optional(__S(4750, __c148, 14)) })).annotate({
        identifier: "CustomTransformConfiguration",
      });
    case 16:
      return S.suspend(() => S.Struct({ failureMode: S.optional(S.String) })).annotate({
        identifier: "WafConfiguration",
      });
    case 17:
      return S.suspend(() =>
        S.Struct({
          gatewayArn: S.String,
          gatewayId: S.String,
          gatewayUrl: S.optional(S.String),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
          statusReasons: S.optional(__S(2368, __c74, 0)),
          name: S.String,
          description: S.optional(SensitiveString),
          roleArn: S.optional(S.String),
          protocolType: S.optional(S.String),
          protocolConfiguration: S.optional(__S(4739, __c148, 3)),
          authorizerType: S.String,
          authorizerConfiguration: S.optional(__S(3527, __c110, 7)),
          kmsKeyArn: S.optional(S.String),
          customTransformConfiguration: S.optional(__S(4751, __c148, 15)),
          interceptorConfigurations: S.optional(__S(4747, __c148, 11)),
          policyEngineConfiguration: S.optional(__S(4748, __c148, 12)),
          workloadIdentityDetails: S.optional(__S(3552, __c111, 0)),
          exceptionLevel: S.optional(S.String),
          webAclArn: S.optional(S.String),
          wafConfiguration: S.optional(__S(4752, __c148, 16)),
          domainOverride: S.optional(__S(4749, __c148, 13)),
          workloadIdentityTemplateArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "CreateGatewayResponse" });
  }
}
function __c149(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          rateLimitId: S.optional(S.String),
          description: S.optional(S.String),
          dimensionKeys: __S(2368, __c74, 0),
          entries: __S(2915, __c91, 3),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/gateways/{gatewayIdentifier}/rate-limits" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateGatewayRateLimitRequest" });
  }
}
function __c150(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          priority: S.Number,
          conditions: S.optional(__S(4841, __c151, 9)),
          actions: __S(4858, __c151, 26),
          description: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/gateways/{gatewayIdentifier}/rules" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateGatewayRuleRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ruleId: S.String,
          gatewayArn: S.String,
          priority: S.Number,
          conditions: S.optional(__S(4841, __c151, 9)),
          actions: __S(4858, __c151, 26),
          description: S.optional(S.String),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
          system: S.optional(__S(4859, __c151, 27)),
        }),
      ).annotate({ identifier: "CreateGatewayRuleResponse" });
  }
}
function __c151(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ arn: S.String, operator: S.optional(S.String) })).annotate({
        identifier: "IamPrincipal",
      });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ iamPrincipal: __S(4832, __c151, 0) })]);
    case 2:
      return S.Array(__S(4833, __c151, 1));
    case 3:
      return S.suspend(() => S.Struct({ anyOf: __S(4834, __c151, 2) })).annotate({
        identifier: "MatchPrincipals",
      });
    case 4:
      return S.suspend(() => S.Struct({ anyOf: __S(2368, __c74, 0) })).annotate({
        identifier: "MatchPaths",
      });
    case 5:
      return S.suspend(() =>
        S.Struct({ value: S.String, operator: S.optional(S.String) }),
      ).annotate({ identifier: "MatchModelEntry" });
    case 6:
      return S.Array(__S(4837, __c151, 5));
    case 7:
      return S.suspend(() => S.Struct({ anyOf: __S(4838, __c151, 6) })).annotate({
        identifier: "MatchModels",
      });
    case 8:
      return S.Union([
        /*@__PURE__*/ S.Struct({ matchPrincipals: __S(4835, __c151, 3) }),
        /*@__PURE__*/ S.Struct({ matchPaths: __S(4836, __c151, 4) }),
        /*@__PURE__*/ S.Struct({ matchModels: __S(4839, __c151, 7) }),
      ]);
    case 9:
      return S.Array(__S(4840, __c151, 8));
    case 10:
      return S.suspend(() => S.Struct({ bundleArn: S.String, bundleVersion: S.String })).annotate({
        identifier: "StaticOverride",
      });
    case 11:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          weight: S.Number,
          configurationBundle: __S(4842, __c151, 10),
          description: S.optional(S.String),
          metadata: S.optional(__S(2880, __c90, 0)),
        }),
      ).annotate({ identifier: "TrafficSplitEntry" });
    case 12:
      return S.Array(__S(4843, __c151, 11));
    case 13:
      return S.suspend(() => S.Struct({ trafficSplit: __S(4844, __c151, 12) })).annotate({
        identifier: "WeightedOverride",
      });
    case 14:
      return S.Union([
        /*@__PURE__*/ S.Struct({ staticOverride: __S(4842, __c151, 10) }),
        /*@__PURE__*/ S.Struct({ weightedOverride: __S(4845, __c151, 13) }),
      ]);
    case 15:
      return S.suspend(() =>
        S.Struct({
          statusCodes: S.optional(__S(2368, __c74, 0)),
          errors: S.optional(__S(4704, __c147, 0)),
        }),
      ).annotate({ identifier: "FallbackTriggers" });
    case 16:
      return S.suspend(() => S.Struct({ mode: S.optional(S.String) })).annotate({
        identifier: "CircuitBreakerConfiguration",
      });
    case 17:
      return S.suspend(() =>
        S.Struct({
          targetName: SensitiveString,
          model: S.optional(S.String),
          triggerOn: S.optional(__S(4847, __c151, 15)),
          firstByteTimeoutMilliseconds: S.optional(S.Number),
        }),
      ).annotate({ identifier: "FallbackTarget" });
    case 18:
      return S.Array(__S(4849, __c151, 17));
    case 19:
      return S.suspend(() =>
        S.Struct({
          triggerOn: S.optional(__S(4847, __c151, 15)),
          firstByteTimeoutMilliseconds: S.optional(S.Number),
          circuitBreaker: S.optional(__S(4848, __c151, 16)),
          targetFallback: __S(4850, __c151, 18),
        }),
      ).annotate({ identifier: "Fallback" });
    case 20:
      return S.suspend(() =>
        S.Struct({
          targetName: SensitiveString,
          model: S.optional(S.String),
          fallback: S.optional(__S(4851, __c151, 19)),
        }),
      ).annotate({ identifier: "StaticRoute" });
    case 21:
      return S.suspend(() =>
        S.Struct({
          targetName: SensitiveString,
          model: S.optional(S.String),
          fallback: S.optional(__S(4851, __c151, 19)),
          name: S.String,
          weight: S.Number,
          description: S.optional(S.String),
          metadata: S.optional(__S(2880, __c90, 0)),
        }),
      ).annotate({ identifier: "TargetTrafficSplitEntry" });
    case 22:
      return S.Array(__S(4853, __c151, 21));
    case 23:
      return S.suspend(() => S.Struct({ trafficSplit: __S(4854, __c151, 22) })).annotate({
        identifier: "WeightedRoute",
      });
    case 24:
      return S.Union([
        /*@__PURE__*/ S.Struct({ staticRoute: __S(4852, __c151, 20) }),
        /*@__PURE__*/ S.Struct({ weightedRoute: __S(4855, __c151, 23) }),
      ]);
    case 25:
      return S.Union([
        /*@__PURE__*/ S.Struct({ configurationBundle: __S(4846, __c151, 14) }),
        /*@__PURE__*/ S.Struct({ routeToTarget: __S(4856, __c151, 24) }),
      ]);
    case 26:
      return S.Array(__S(4857, __c151, 25));
    case 27:
      return S.suspend(() => S.Struct({ managedBy: S.String })).annotate({
        identifier: "SystemManagedBlock",
      });
  }
}
function __c152(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          name: S.optional(SensitiveString),
          description: S.optional(SensitiveString),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          targetConfiguration: __S(4998, __c156, 6),
          credentialProviderConfigurations: S.optional(__S(5003, __c156, 11)),
          metadataConfiguration: S.optional(__S(5004, __c156, 12)),
          privateEndpoint: S.optional(__S(3426, __c107, 2)),
          certificateConfigurations: S.optional(__S(3429, __c107, 5)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/gateways/{gatewayIdentifier}/targets/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateGatewayTargetRequest" });
  }
}
function __c153(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          providerArn: S.String,
          scopes: __S(2368, __c74, 0),
          customParameters: S.optional(__S(3584, __c112, 0)),
          grantType: S.optional(S.String),
          defaultReturnUrl: S.optional(S.String),
          enableScopeDiscovery: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "OAuthCredentialProvider" });
    case 1:
      return S.suspend(() =>
        S.Struct({ service: S.String, region: S.optional(S.String) }),
      ).annotate({ identifier: "IamCredentialProvider" });
  }
}
function __c154(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ authorizationUrl: S.String, userId: S.optional(S.String) }),
      ).annotate({ identifier: "OAuth2AuthorizationData" });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ oauth2: __S(4928, __c154, 0) })]);
  }
}
function __c155(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ uri: S.optional(S.String), bucketOwnerAccountId: S.optional(S.String) }),
      ).annotate({ identifier: "S3Configuration" });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ s3: __S(4960, __c155, 0) }),
        /*@__PURE__*/ S.Struct({ inlinePayload: SensitiveString }),
      ]);
    case 2:
      return S.Record(
        S.String,
        /*@__PURE__*/ S.suspend((): S.Schema<SchemaDefinition> => __S(4963, __c155, 3))
          .annotate({ identifier: "SchemaDefinition" })
          .pipe(S.optional),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          type: S.String,
          properties: S.optional(
            S.suspend(() => __S(4962, __c155, 2)).annotate({ identifier: "SchemaProperties" }),
          ),
          required: S.optional(__S(2368, __c74, 0)),
          items: S.optional(
            S.suspend((): S.Schema<SchemaDefinition> => __S(4963, __c155, 3)).annotate({
              identifier: "SchemaDefinition",
            }),
          ),
          description: S.optional(S.String),
        }),
      ).annotate({ identifier: "SchemaDefinition" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          name: SensitiveString,
          description: SensitiveString,
          inputSchema: __S(4963, __c155, 3),
          outputSchema: S.optional(__S(4963, __c155, 3)),
        }),
      ).annotate({ identifier: "ToolDefinition" });
    case 5:
      return S.Array(__S(4964, __c155, 4));
    case 6:
      return S.Union([
        /*@__PURE__*/ S.Struct({ s3: __S(4960, __c155, 0) }),
        /*@__PURE__*/ S.Struct({ inlinePayload: __S(4965, __c155, 5) }),
      ]);
    case 7:
      return S.suspend(() =>
        S.Struct({
          lambdaArn: S.String,
          toolSchema: __S(4966, __c155, 6),
          propagatedHeadersEncoding: S.optional(S.String),
        }),
      ).annotate({ identifier: "McpLambdaTargetConfiguration" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          endpoint: S.String,
          mcpToolSchema: S.optional(__S(4961, __c155, 1)),
          listingMode: S.optional(S.String),
          resourcePriority: S.optional(S.Number),
        }),
      ).annotate({ identifier: "McpServerTargetConfiguration" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          path: S.String,
          method: S.String,
        }),
      ).annotate({ identifier: "ApiGatewayToolOverride" });
    case 10:
      return S.Array(__S(4969, __c155, 9));
    case 11:
      return S.suspend(() =>
        S.Struct({ filterPath: S.String, methods: __S(4704, __c147, 0) }),
      ).annotate({ identifier: "ApiGatewayToolFilter" });
    case 12:
      return S.Array(__S(4971, __c155, 11));
    case 13:
      return S.suspend(() =>
        S.Struct({
          toolOverrides: S.optional(__S(4970, __c155, 10)),
          toolFilters: __S(4972, __c155, 12),
        }),
      ).annotate({ identifier: "ApiGatewayToolConfiguration" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          restApiId: S.String,
          stage: S.String,
          apiGatewayToolConfiguration: __S(4973, __c155, 13),
        }),
      ).annotate({ identifier: "ApiGatewayTargetConfiguration" });
    case 15:
      return S.suspend(() =>
        S.Struct({ connectorId: S.String, version: S.optional(S.String) }),
      ).annotate({ identifier: "ConnectorSource" });
    case 16:
      return S.suspend(() =>
        S.Struct({
          path: S.String,
          description: S.optional(S.String),
          visible: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ConnectorParameterOverride" });
    case 17:
      return S.Array(__S(4976, __c155, 16));
    case 18:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          parameterValues: S.optional(S.Any),
          parameterOverrides: S.optional(__S(4977, __c155, 17)),
        }),
      ).annotate({ identifier: "ConnectorConfiguration" });
    case 19:
      return S.Array(__S(4978, __c155, 18));
    case 20:
      return S.suspend(() =>
        S.Struct({
          source: __S(4975, __c155, 15),
          enabled: S.optional(__S(2368, __c74, 0)),
          configurations: S.optional(__S(4979, __c155, 19)),
        }),
      ).annotate({ identifier: "ConnectorTargetConfiguration" });
    case 21:
      return S.Union([
        /*@__PURE__*/ S.Struct({ openApiSchema: __S(4961, __c155, 1) }),
        /*@__PURE__*/ S.Struct({ smithyModel: __S(4961, __c155, 1) }),
        /*@__PURE__*/ S.Struct({ lambda: __S(4967, __c155, 7) }),
        /*@__PURE__*/ S.Struct({ mcpServer: __S(4968, __c155, 8) }),
        /*@__PURE__*/ S.Struct({ apiGateway: __S(4974, __c155, 14) }),
        /*@__PURE__*/ S.Struct({ connector: __S(4980, __c155, 20) }),
      ]);
    case 22:
      return S.suspend(() => S.Struct({ source: __S(4961, __c155, 1) })).annotate({
        identifier: "HttpApiSchemaConfiguration",
      });
    case 23:
      return S.suspend(() =>
        S.Struct({
          arn: S.String,
          qualifier: S.optional(S.String),
          schema: S.optional(__S(4982, __c155, 22)),
        }),
      ).annotate({ identifier: "RuntimeTargetConfiguration" });
    case 24:
      return S.suspend(() =>
        S.Struct({
          identifier: S.String,
          timeout: S.optional(S.Number),
          compositeIdentifier: S.optional(__S(2368, __c74, 0)),
        }),
      ).annotate({ identifier: "StickinessConfiguration" });
    case 25:
      return S.suspend(() =>
        S.Struct({
          endpoint: S.String,
          protocolType: S.String,
          schema: S.optional(__S(4982, __c155, 22)),
          stickinessConfiguration: S.optional(__S(4984, __c155, 24)),
          staticQueryParameters: S.optional(__S(3584, __c112, 0)),
          staticQueryParameterConflictResolution: S.optional(S.String),
        }),
      ).annotate({ identifier: "PassthroughTargetConfiguration" });
    case 26:
      return S.suspend(() => S.Struct({ connectorId: S.String })).annotate({
        identifier: "HttpConnectorSource",
      });
    case 27:
      return S.suspend(() =>
        S.Struct({ source: __S(4986, __c155, 26), parameters: S.optional(__S(2880, __c90, 0)) }),
      ).annotate({ identifier: "HttpConnectorTargetConfiguration" });
    case 28:
      return S.Union([
        /*@__PURE__*/ S.Struct({ agentcoreRuntime: __S(4983, __c155, 23) }),
        /*@__PURE__*/ S.Struct({ passthrough: __S(4985, __c155, 25) }),
        /*@__PURE__*/ S.Struct({ connector: __S(4987, __c155, 27) }),
      ]);
    case 29:
      return S.suspend(() => S.Struct({ source: __S(4986, __c155, 26) })).annotate({
        identifier: "InferenceConnectorTargetConfiguration",
      });
    case 30:
      return S.suspend(() =>
        S.Struct({ strip: S.optional(S.Boolean), separator: S.optional(S.String) }),
      ).annotate({ identifier: "ProviderPrefix" });
    case 31:
      return S.suspend(() =>
        S.Struct({ providerPrefix: S.optional(__S(4990, __c155, 30)) }),
      ).annotate({ identifier: "ModelMapping" });
  }
}
function __c156(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ model: S.String })).annotate({ identifier: "ModelEntry" });
    case 1:
      return S.Array(__S(4992, __c156, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          path: S.String,
          providerPath: S.optional(S.String),
          models: S.optional(__S(4993, __c156, 1)),
        }),
      ).annotate({ identifier: "InferenceOperationConfiguration" });
    case 3:
      return S.Array(__S(4994, __c156, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          endpoint: S.String,
          modelMapping: S.optional(__S(4991, __c155, 31)),
          operations: S.optional(__S(4995, __c156, 3)),
        }),
      ).annotate({ identifier: "InferenceProviderTargetConfiguration" });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ connector: __S(4989, __c155, 29) }),
        /*@__PURE__*/ S.Struct({ provider: __S(4996, __c156, 4) }),
      ]);
    case 6:
      return S.Union([
        /*@__PURE__*/ S.Struct({ mcp: __S(4981, __c155, 21) }),
        /*@__PURE__*/ S.Struct({ http: __S(4988, __c155, 28) }),
        /*@__PURE__*/ S.Struct({ inference: __S(4997, __c156, 5) }),
      ]);
    case 7:
      return S.suspend(() =>
        S.Struct({
          providerArn: S.String,
          credentialParameterName: S.optional(S.String),
          credentialPrefix: S.optional(S.String),
          credentialLocation: S.optional(S.String),
        }),
      ).annotate({ identifier: "GatewayApiKeyCredentialProvider" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          audiences: S.optional(__S(2368, __c74, 0)),
          signingAlgorithm: S.optional(S.String),
        }),
      ).annotate({ identifier: "SvidCredentialProvider" });
    case 9:
      return S.Union([
        /*@__PURE__*/ S.Struct({ oauthCredentialProvider: __S(4896, __c153, 0) }),
        /*@__PURE__*/ S.Struct({ apiKeyCredentialProvider: __S(4999, __c156, 7) }),
        /*@__PURE__*/ S.Struct({ iamCredentialProvider: __S(4897, __c153, 1) }),
        /*@__PURE__*/ S.Struct({ svidCredentialProvider: __S(5000, __c156, 8) }),
      ]);
    case 10:
      return S.suspend(() =>
        S.Struct({
          credentialProviderType: S.String,
          credentialProvider: S.optional(__S(5001, __c156, 9)),
        }),
      ).annotate({ identifier: "CredentialProviderConfiguration" });
    case 11:
      return S.Array(__S(5002, __c156, 10));
    case 12:
      return S.suspend(() =>
        S.Struct({
          allowedRequestHeaders: S.optional(__S(2368, __c74, 0)),
          allowedQueryParameters: S.optional(__S(2368, __c74, 0)),
          allowedResponseHeaders: S.optional(__S(2368, __c74, 0)),
        }),
      ).annotate({ identifier: "MetadataConfiguration" });
    case 13:
      return S.suspend(() =>
        S.Struct({
          domain: S.optional(S.String),
          resourceGatewayArn: S.optional(S.String),
          resourceAssociationArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "ManagedResourceDetails" });
    case 14:
      return S.Array(__S(5005, __c156, 13));
    case 15:
      return S.suspend(() =>
        S.Struct({
          gatewayArn: S.String,
          targetId: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
          statusReasons: S.optional(__S(2368, __c74, 0)),
          name: SensitiveString,
          description: S.optional(SensitiveString),
          targetConfiguration: __S(4998, __c156, 6),
          credentialProviderConfigurations: __S(5003, __c156, 11),
          lastSynchronizedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          metadataConfiguration: S.optional(__S(5004, __c156, 12)),
          privateEndpoint: S.optional(__S(3426, __c107, 2)),
          privateEndpointManagedResources: S.optional(__S(5006, __c156, 14)),
          authorizationData: S.optional(__S(4929, __c154, 1)),
          protocolType: S.optional(S.String),
          certificateConfigurations: S.optional(__S(3429, __c107, 5)),
        }),
      ).annotate({ identifier: "CreateGatewayTargetResponse" });
  }
}
function __c157(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          harnessName: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          executionRoleArn: S.String,
          environment: S.optional(__S(5057, __c158, 1)),
          environmentArtifact: S.optional(__S(5120, __c160, 0)),
          environmentVariables: S.optional(__S(3584, __c112, 0)),
          authorizerConfiguration: S.optional(__S(3527, __c110, 7)),
          model: S.optional(__S(5125, __c160, 5)),
          systemPrompt: S.optional(__S(5127, __c160, 7)),
          tools: S.optional(__S(5137, __c160, 17)),
          skills: S.optional(__S(5143, __c160, 23)),
          allowedTools: S.optional(__S(2368, __c74, 0)),
          memory: S.optional(__S(5148, __c160, 28)),
          truncation: S.optional(__S(5152, __c161, 0)),
          hooks: S.optional(__S(5157, __c161, 5)),
          maxIterations: S.optional(S.Number),
          maxTokens: S.optional(S.Number),
          timeoutSeconds: S.optional(S.Number),
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/harnesses" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateHarnessRequest" });
  }
}
function __c158(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          lifecycleConfiguration: S.optional(__S(3618, __c113, 2)),
          networkConfiguration: S.optional(__S(3617, __c113, 1)),
          filesystemConfigurations: S.optional(__S(3624, __c113, 8)),
        }),
      ).annotate({ identifier: "HarnessAgentCoreRuntimeEnvironmentRequest" });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ agentCoreRuntimeEnvironment: __S(5056, __c158, 0) }),
      ]);
  }
}
function __c159(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({
        identifier: "HarnessDisabledMemoryConfiguration",
      });
  }
}
function __c160(j: number): any {
  switch (j) {
    case 0:
      return S.Union([/*@__PURE__*/ S.Struct({ containerConfiguration: __S(3616, __c113, 0) })]);
    case 1:
      return S.suspend(() =>
        S.Struct({
          modelId: S.String,
          maxTokens: S.optional(S.Number),
          temperature: S.optional(S.Number),
          topP: S.optional(S.Number),
          apiFormat: S.optional(S.String),
          additionalParams: S.optional(S.Any),
        }),
      ).annotate({ identifier: "HarnessBedrockModelConfig" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          modelId: S.String,
          apiKeyArn: S.String,
          apiBase: S.optional(SensitiveString),
          maxTokens: S.optional(S.Number),
          temperature: S.optional(S.Number),
          topP: S.optional(S.Number),
          apiFormat: S.optional(S.String),
          additionalParams: S.optional(S.Any),
        }),
      ).annotate({ identifier: "HarnessOpenAiModelConfig" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          modelId: S.String,
          apiKeyArn: S.String,
          maxTokens: S.optional(S.Number),
          temperature: S.optional(S.Number),
          topP: S.optional(S.Number),
          topK: S.optional(S.Number),
          additionalParams: S.optional(S.Any),
        }),
      ).annotate({ identifier: "HarnessGeminiModelConfig" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          modelId: S.String,
          apiKeyArn: S.optional(S.String),
          apiBase: S.optional(SensitiveString),
          maxTokens: S.optional(S.Number),
          temperature: S.optional(S.Number),
          topP: S.optional(S.Number),
          additionalParams: S.optional(S.Any),
        }),
      ).annotate({ identifier: "HarnessLiteLlmModelConfig" });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ bedrockModelConfig: __S(5121, __c160, 1) }),
        /*@__PURE__*/ S.Struct({ openAiModelConfig: __S(5122, __c160, 2) }),
        /*@__PURE__*/ S.Struct({ geminiModelConfig: __S(5123, __c160, 3) }),
        /*@__PURE__*/ S.Struct({ liteLlmModelConfig: __S(5124, __c160, 4) }),
      ]);
    case 6:
      return S.Union([/*@__PURE__*/ S.Struct({ text: SensitiveString })]);
    case 7:
      return S.Array(__S(5126, __c160, 6));
    case 8:
      return S.Union([
        /*@__PURE__*/ S.Struct({ awsIam: __S(4897, __c153, 1) }),
        /*@__PURE__*/ S.Struct({ none: /*@__PURE__*/ S.Struct({}) }),
      ]);
    case 9:
      return S.suspend(() =>
        S.Struct({
          url: SensitiveString,
          headers: S.optional(__S(3584, __c112, 0)),
          outboundAuth: S.optional(__S(5128, __c160, 8)),
        }),
      ).annotate({ identifier: "HarnessRemoteMcpConfig" });
    case 10:
      return S.suspend(() => S.Struct({ browserArn: S.optional(S.String) })).annotate({
        identifier: "HarnessAgentCoreBrowserConfig",
      });
    case 11:
      return S.Union([
        /*@__PURE__*/ S.Struct({ awsIam: /*@__PURE__*/ S.Struct({}) }),
        /*@__PURE__*/ S.Struct({ none: /*@__PURE__*/ S.Struct({}) }),
        /*@__PURE__*/ S.Struct({ oauth: __S(4896, __c153, 0) }),
      ]);
    case 12:
      return S.suspend(() =>
        S.Struct({ gatewayArn: S.String, outboundAuth: S.optional(__S(5131, __c160, 11)) }),
      ).annotate({ identifier: "HarnessAgentCoreGatewayConfig" });
    case 13:
      return S.suspend(() =>
        S.Struct({ description: SensitiveString, inputSchema: S.Any }),
      ).annotate({ identifier: "HarnessInlineFunctionConfig" });
    case 14:
      return S.suspend(() => S.Struct({ codeInterpreterArn: S.optional(S.String) })).annotate({
        identifier: "HarnessAgentCoreCodeInterpreterConfig",
      });
    case 15:
      return S.Union([
        /*@__PURE__*/ S.Struct({ remoteMcp: __S(5129, __c160, 9) }),
        /*@__PURE__*/ S.Struct({ agentCoreBrowser: __S(5130, __c160, 10) }),
        /*@__PURE__*/ S.Struct({ agentCoreGateway: __S(5132, __c160, 12) }),
        /*@__PURE__*/ S.Struct({ inlineFunction: __S(5133, __c160, 13) }),
        /*@__PURE__*/ S.Struct({ agentCoreCodeInterpreter: __S(5134, __c160, 14) }),
      ]);
    case 16:
      return S.suspend(() =>
        S.Struct({
          type: S.String,
          name: S.optional(S.String),
          config: S.optional(__S(5135, __c160, 15)),
        }),
      ).annotate({ identifier: "HarnessTool" });
    case 17:
      return S.Array(__S(5136, __c160, 16));
    case 18:
      return S.suspend(() => S.Struct({ uri: S.String })).annotate({
        identifier: "HarnessSkillS3Source",
      });
    case 19:
      return S.suspend(() =>
        S.Struct({ credentialArn: S.String, username: S.optional(S.String) }),
      ).annotate({ identifier: "HarnessSkillGitAuth" });
    case 20:
      return S.suspend(() =>
        S.Struct({
          url: S.String,
          path: S.optional(S.String),
          auth: S.optional(__S(5139, __c160, 19)),
        }),
      ).annotate({ identifier: "HarnessSkillGitSource" });
    case 21:
      return S.suspend(() => S.Struct({ paths: S.optional(__S(2368, __c74, 0)) })).annotate({
        identifier: "HarnessSkillAwsSkillsSource",
      });
    case 22:
      return S.Union([
        /*@__PURE__*/ S.Struct({ path: S.String }),
        /*@__PURE__*/ S.Struct({ s3: __S(5138, __c160, 18) }),
        /*@__PURE__*/ S.Struct({ git: __S(5140, __c160, 20) }),
        /*@__PURE__*/ S.Struct({ awsSkills: __S(5141, __c160, 21) }),
      ]);
    case 23:
      return S.Array(__S(5142, __c160, 22));
    case 24:
      return S.suspend(() =>
        S.Struct({
          topK: S.optional(S.Number),
          relevanceScore: S.optional(S.Number),
          strategyId: S.optional(S.String),
        }),
      ).annotate({ identifier: "HarnessAgentCoreMemoryRetrievalConfig" });
    case 25:
      return S.Record(S.String, /*@__PURE__*/ __S(5144, __c160, 24).pipe(S.optional));
    case 26:
      return S.suspend(() =>
        S.Struct({
          arn: S.String,
          actorId: S.optional(S.String),
          messagesCount: S.optional(S.Number),
          retrievalConfig: S.optional(__S(5145, __c160, 25)),
        }),
      ).annotate({ identifier: "HarnessAgentCoreMemoryConfiguration" });
    case 27:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          strategies: S.optional(__S(4704, __c147, 0)),
          eventExpiryDuration: S.optional(S.Number),
          encryptionKeyArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "HarnessManagedMemoryConfiguration" });
    case 28:
      return S.Union([
        /*@__PURE__*/ S.Struct({ agentCoreMemoryConfiguration: __S(5146, __c160, 26) }),
        /*@__PURE__*/ S.Struct({ managedMemoryConfiguration: __S(5147, __c160, 27) }),
        /*@__PURE__*/ S.Struct({ disabled: __S(5088, __c159, 0) }),
      ]);
    case 29:
      return S.suspend(() => S.Struct({ messagesCount: S.optional(S.Number) })).annotate({
        identifier: "HarnessSlidingWindowConfiguration",
      });
    case 30:
      return S.suspend(() =>
        S.Struct({
          summaryRatio: S.optional(S.Number),
          preserveRecentMessages: S.optional(S.Number),
          summarizationSystemPrompt: S.optional(S.String),
        }),
      ).annotate({ identifier: "HarnessSummarizationConfiguration" });
    case 31:
      return S.Union([
        /*@__PURE__*/ S.Struct({ slidingWindow: __S(5149, __c160, 29) }),
        /*@__PURE__*/ S.Struct({ summarization: __S(5150, __c160, 30) }),
      ]);
  }
}
function __c161(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ strategy: S.String, config: S.optional(__S(5151, __c160, 31)) }),
      ).annotate({ identifier: "HarnessTruncationConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.String,
          timeoutSeconds: S.optional(S.Number),
          failureMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "HarnessHookLambdaTarget" });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ lambda: __S(5153, __c161, 1) }),
        /*@__PURE__*/ S.Struct({ sns: __S(3488, __c109, 0) }),
        /*@__PURE__*/ S.Struct({ eventBridge: __S(3488, __c109, 0) }),
      ]);
    case 3:
      return S.suspend(() => S.Struct({ name: S.String, target: __S(5154, __c161, 2) })).annotate({
        identifier: "HarnessBeforeInvocationHook",
      });
    case 4:
      return S.Union([
        /*@__PURE__*/ S.Struct({ beforeInvocation: __S(5155, __c161, 3) }),
        /*@__PURE__*/ S.Struct({ afterInvocation: __S(5155, __c161, 3) }),
        /*@__PURE__*/ S.Struct({ beforeToolCall: __S(5155, __c161, 3) }),
        /*@__PURE__*/ S.Struct({ afterToolCall: __S(5155, __c161, 3) }),
      ]);
    case 5:
      return S.Array(__S(5156, __c161, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          agentRuntimeArn: S.String,
          agentRuntimeName: S.String,
          agentRuntimeId: S.String,
          lifecycleConfiguration: __S(3618, __c113, 2),
          networkConfiguration: __S(3617, __c113, 1),
          filesystemConfigurations: S.optional(__S(3624, __c113, 8)),
        }),
      ).annotate({ identifier: "HarnessAgentCoreRuntimeEnvironment" });
    case 7:
      return S.Union([
        /*@__PURE__*/ S.Struct({ agentCoreRuntimeEnvironment: __S(5158, __c161, 6) }),
      ]);
    case 8:
      return S.suspend(() =>
        S.Struct({
          harnessId: S.String,
          harnessName: S.String,
          arn: S.String,
          status: S.String,
          harnessVersion: S.optional(S.String),
          executionRoleArn: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          model: __S(5125, __c160, 5),
          systemPrompt: __S(5127, __c160, 7),
          tools: __S(5137, __c160, 17),
          skills: __S(5143, __c160, 23),
          allowedTools: __S(2368, __c74, 0),
          truncation: __S(5152, __c161, 0),
          environment: __S(5159, __c161, 7),
          environmentArtifact: S.optional(__S(5120, __c160, 0)),
          environmentVariables: S.optional(__S(3584, __c112, 0)),
          authorizerConfiguration: S.optional(__S(3527, __c110, 7)),
          memory: S.optional(__S(5148, __c160, 28)),
          hooks: S.optional(__S(5157, __c161, 5)),
          maxIterations: S.optional(S.Number),
          maxTokens: S.optional(S.Number),
          timeoutSeconds: S.optional(S.Number),
          failureReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "Harness" });
  }
}
function __c162(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ harness: __S(5160, __c161, 8) })).annotate({
        identifier: "CreateHarnessResponse",
      });
  }
}
function __c163(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          harnessId: S.String.pipe(T.HttpLabel("harnessId")),
          endpointName: S.String,
          targetVersion: S.optional(S.String),
          description: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/harnesses/{harnessId}/endpoints" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateHarnessEndpointRequest" });
  }
}
function __c164(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          harnessId: S.String,
          harnessName: S.String,
          endpointName: S.String,
          arn: S.String,
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          liveVersion: S.optional(S.String),
          targetVersion: S.optional(S.String),
          description: S.optional(S.String),
          failureReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "HarnessEndpoint" });
  }
}
function __c165(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ endpoint: __S(5248, __c164, 0) })).annotate({
        identifier: "CreateHarnessEndpointResponse",
      });
  }
}
function __c166(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          name: S.String,
          description: S.optional(SensitiveString),
          encryptionKeyArn: S.optional(S.String),
          memoryExecutionRoleArn: S.optional(S.String),
          eventExpiryDuration: S.Number,
          memoryStrategies: S.optional(__S(5354, __c167, 10)),
          indexedKeys: S.optional(__S(5395, __c168, 19)),
          namespaceKeys: S.optional(__S(5398, __c168, 22)),
          streamDeliveryResources: S.optional(__S(5404, __c168, 28)),
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/memories/create" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateMemoryInput" });
  }
}
function __c167(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ recordExpiryDurationDays: S.Number }),
        /*@__PURE__*/ S.Struct({ action: S.String }),
      ]);
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(SensitiveString),
          namespaces: S.optional(__S(2368, __c74, 0)),
          namespaceTemplates: S.optional(__S(2368, __c74, 0)),
          memoryRecordSchema: S.optional(__S(5384, __c168, 8)),
          recordExpirySpecification: S.optional(__S(5344, __c167, 0)),
        }),
      ).annotate({ identifier: "SemanticMemoryStrategyInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          extraction: S.optional(__S(5385, __c168, 9)),
          consolidation: S.optional(__S(5385, __c168, 9)),
        }),
      ).annotate({ identifier: "SemanticOverrideConfigurationInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({ consolidation: S.optional(__S(5385, __c168, 9)) }),
      ).annotate({ identifier: "SummaryOverrideConfigurationInput" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          extraction: S.optional(__S(5385, __c168, 9)),
          consolidation: S.optional(__S(5385, __c168, 9)),
          reflection: S.optional(__S(5386, __c168, 10)),
        }),
      ).annotate({ identifier: "EpisodicOverrideConfigurationInput" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          triggerConditions: S.optional(__S(5391, __c168, 15)),
          invocationConfiguration: __S(5392, __c168, 16),
          historicalContextWindowSize: S.optional(S.Number),
        }),
      ).annotate({ identifier: "SelfManagedConfigurationInput" });
    case 6:
      return S.Union([
        /*@__PURE__*/ S.Struct({ semanticOverride: __S(5346, __c167, 2) }),
        /*@__PURE__*/ S.Struct({ summaryOverride: __S(5347, __c167, 3) }),
        /*@__PURE__*/ S.Struct({ userPreferenceOverride: __S(5346, __c167, 2) }),
        /*@__PURE__*/ S.Struct({ episodicOverride: __S(5348, __c167, 4) }),
        /*@__PURE__*/ S.Struct({ selfManagedConfiguration: __S(5349, __c167, 5) }),
      ]);
    case 7:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(SensitiveString),
          namespaces: S.optional(__S(2368, __c74, 0)),
          namespaceTemplates: S.optional(__S(2368, __c74, 0)),
          configuration: S.optional(__S(5350, __c167, 6)),
          memoryRecordSchema: S.optional(__S(5384, __c168, 8)),
          recordExpirySpecification: S.optional(__S(5344, __c167, 0)),
        }),
      ).annotate({ identifier: "CustomMemoryStrategyInput" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(SensitiveString),
          namespaces: S.optional(__S(2368, __c74, 0)),
          namespaceTemplates: S.optional(__S(2368, __c74, 0)),
          reflectionConfiguration: S.optional(__S(5393, __c168, 17)),
          memoryRecordSchema: S.optional(__S(5384, __c168, 8)),
          recordExpirySpecification: S.optional(__S(5344, __c167, 0)),
        }),
      ).annotate({ identifier: "EpisodicMemoryStrategyInput" });
    case 9:
      return S.Union([
        /*@__PURE__*/ S.Struct({ semanticMemoryStrategy: __S(5345, __c167, 1) }),
        /*@__PURE__*/ S.Struct({ summaryMemoryStrategy: __S(5345, __c167, 1) }),
        /*@__PURE__*/ S.Struct({ userPreferenceMemoryStrategy: __S(5345, __c167, 1) }),
        /*@__PURE__*/ S.Struct({ customMemoryStrategy: __S(5351, __c167, 7) }),
        /*@__PURE__*/ S.Struct({ episodicMemoryStrategy: __S(5352, __c167, 8) }),
      ]);
    case 10:
      return S.Array(__S(5353, __c167, 9));
    case 11:
      return S.suspend(() => S.Struct({ memory: S.optional(__S(5415, __c169, 7)) })).annotate({
        identifier: "CreateMemoryOutput",
      });
  }
}
function __c168(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ allowedValues: __S(2368, __c74, 0) })).annotate({
        identifier: "StringValidation",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          allowedValues: S.optional(__S(2368, __c74, 0)),
          maxItems: S.optional(S.Number),
        }),
      ).annotate({ identifier: "StringListValidation" });
    case 2:
      return S.suspend(() =>
        S.Struct({ minValue: S.optional(S.Number), maxValue: S.optional(S.Number) }),
      ).annotate({ identifier: "NumberValidation" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ stringValidation: __S(5376, __c168, 0) }),
        /*@__PURE__*/ S.Struct({ stringListValidation: __S(5377, __c168, 1) }),
        /*@__PURE__*/ S.Struct({ numberValidation: __S(5378, __c168, 2) }),
      ]);
    case 4:
      return S.suspend(() =>
        S.Struct({
          llmExtractionInstruction: S.optional(SensitiveString),
          definition: SensitiveString,
          validation: S.optional(__S(5379, __c168, 3)),
        }),
      ).annotate({ identifier: "LlmExtractionConfig" });
    case 5:
      return S.Union([/*@__PURE__*/ S.Struct({ llmExtractionConfig: __S(5380, __c168, 4) })]);
    case 6:
      return S.suspend(() =>
        S.Struct({
          key: S.String,
          type: S.optional(S.String),
          extractionType: S.optional(S.String),
          extractionConfig: S.optional(__S(5381, __c168, 5)),
        }),
      ).annotate({ identifier: "MetadataSchemaEntry" });
    case 7:
      return S.Array(__S(5382, __c168, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ metadataSchema: S.optional(__S(5383, __c168, 7)) }),
      ).annotate({ identifier: "MemoryRecordSchema" });
    case 9:
      return S.suspend(() =>
        S.Struct({ appendToPrompt: SensitiveString, modelId: S.String }),
      ).annotate({ identifier: "SemanticOverrideExtractionConfigurationInput" });
    case 10:
      return S.suspend(() =>
        S.Struct({
          appendToPrompt: SensitiveString,
          modelId: S.String,
          namespaces: S.optional(__S(2368, __c74, 0)),
          namespaceTemplates: S.optional(__S(2368, __c74, 0)),
          memoryRecordSchema: S.optional(__S(5384, __c168, 8)),
        }),
      ).annotate({ identifier: "EpisodicOverrideReflectionConfigurationInput" });
    case 11:
      return S.suspend(() => S.Struct({ messageCount: S.optional(S.Number) })).annotate({
        identifier: "MessageBasedTriggerInput",
      });
    case 12:
      return S.suspend(() => S.Struct({ tokenCount: S.optional(S.Number) })).annotate({
        identifier: "TokenBasedTriggerInput",
      });
    case 13:
      return S.suspend(() => S.Struct({ idleSessionTimeout: S.optional(S.Number) })).annotate({
        identifier: "TimeBasedTriggerInput",
      });
    case 14:
      return S.Union([
        /*@__PURE__*/ S.Struct({ messageBasedTrigger: __S(5387, __c168, 11) }),
        /*@__PURE__*/ S.Struct({ tokenBasedTrigger: __S(5388, __c168, 12) }),
        /*@__PURE__*/ S.Struct({ timeBasedTrigger: __S(5389, __c168, 13) }),
      ]);
    case 15:
      return S.Array(__S(5390, __c168, 14));
    case 16:
      return S.suspend(() =>
        S.Struct({ topicArn: S.String, payloadDeliveryBucketName: S.String }),
      ).annotate({ identifier: "InvocationConfigurationInput" });
    case 17:
      return S.suspend(() =>
        S.Struct({
          namespaces: S.optional(__S(2368, __c74, 0)),
          namespaceTemplates: S.optional(__S(2368, __c74, 0)),
          memoryRecordSchema: S.optional(__S(5384, __c168, 8)),
        }),
      ).annotate({ identifier: "EpisodicReflectionConfigurationInput" });
    case 18:
      return S.suspend(() => S.Struct({ key: S.String, type: S.String })).annotate({
        identifier: "IndexedKey",
      });
    case 19:
      return S.Array(__S(5394, __c168, 18));
    case 20:
      return S.suspend(() =>
        S.Struct({
          allowedValues: S.optional(__S(2368, __c74, 0)),
          regexPattern: S.optional(S.String),
        }),
      ).annotate({ identifier: "NamespaceKeyValidation" });
    case 21:
      return S.suspend(() =>
        S.Struct({ key: S.String, validation: S.optional(__S(5396, __c168, 20)) }),
      ).annotate({ identifier: "NamespaceKeyEntry" });
    case 22:
      return S.Array(__S(5397, __c168, 21));
    case 23:
      return S.suspend(() => S.Struct({ type: S.String, level: S.optional(S.String) })).annotate({
        identifier: "ContentConfiguration",
      });
    case 24:
      return S.Array(__S(5399, __c168, 23));
    case 25:
      return S.suspend(() =>
        S.Struct({ dataStreamArn: S.String, contentConfigurations: __S(5400, __c168, 24) }),
      ).annotate({ identifier: "KinesisResource" });
    case 26:
      return S.Union([/*@__PURE__*/ S.Struct({ kinesis: __S(5401, __c168, 25) })]);
    case 27:
      return S.Array(__S(5402, __c168, 26));
    case 28:
      return S.suspend(() => S.Struct({ resources: __S(5403, __c168, 27) })).annotate({
        identifier: "StreamDeliveryResources",
      });
    case 29:
      return S.Union([
        /*@__PURE__*/ S.Struct({ semanticExtractionOverride: __S(5385, __c168, 9) }),
        /*@__PURE__*/ S.Struct({ userPreferenceExtractionOverride: __S(5385, __c168, 9) }),
        /*@__PURE__*/ S.Struct({ episodicExtractionOverride: __S(5385, __c168, 9) }),
      ]);
    case 30:
      return S.Union([
        /*@__PURE__*/ S.Struct({ customExtractionConfiguration: __S(5405, __c168, 29) }),
      ]);
    case 31:
      return S.Union([
        /*@__PURE__*/ S.Struct({ semanticConsolidationOverride: __S(5385, __c168, 9) }),
        /*@__PURE__*/ S.Struct({ summaryConsolidationOverride: __S(5385, __c168, 9) }),
        /*@__PURE__*/ S.Struct({ userPreferenceConsolidationOverride: __S(5385, __c168, 9) }),
        /*@__PURE__*/ S.Struct({ episodicConsolidationOverride: __S(5385, __c168, 9) }),
      ]);
  }
}
function __c169(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ customConsolidationConfiguration: __S(5407, __c168, 31) }),
      ]);
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ episodicReflectionOverride: __S(5386, __c168, 10) }),
      ]);
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ customReflectionConfiguration: __S(5409, __c169, 1) }),
        /*@__PURE__*/ S.Struct({ episodicReflectionConfiguration: __S(5393, __c168, 17) }),
      ]);
    case 3:
      return S.suspend(() =>
        S.Struct({
          triggerConditions: __S(5391, __c168, 15),
          invocationConfiguration: __S(5392, __c168, 16),
          historicalContextWindowSize: S.Number,
        }),
      ).annotate({ identifier: "SelfManagedConfiguration" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          type: S.optional(S.String),
          extraction: S.optional(__S(5406, __c168, 30)),
          consolidation: S.optional(__S(5408, __c169, 0)),
          reflection: S.optional(__S(5410, __c169, 2)),
          selfManagedConfiguration: S.optional(__S(5411, __c169, 3)),
        }),
      ).annotate({ identifier: "StrategyConfiguration" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          strategyId: S.String,
          name: S.String,
          description: S.optional(SensitiveString),
          configuration: S.optional(__S(5412, __c169, 4)),
          type: S.String,
          namespaces: __S(2368, __c74, 0),
          namespaceTemplates: __S(2368, __c74, 0),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          status: S.optional(S.String),
          memoryRecordSchema: S.optional(__S(5384, __c168, 8)),
          recordExpiryDurationDays: S.optional(S.Number),
        }),
      ).annotate({ identifier: "MemoryStrategy" });
    case 6:
      return S.Array(__S(5413, __c169, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          arn: S.String,
          id: S.String,
          name: S.String,
          description: S.optional(SensitiveString),
          encryptionKeyArn: S.optional(S.String),
          memoryExecutionRoleArn: S.optional(S.String),
          eventExpiryDuration: S.Number,
          status: S.String,
          failureReason: S.optional(S.String),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          strategies: S.optional(__S(5414, __c169, 6)),
          indexedKeys: S.optional(__S(5395, __c168, 19)),
          namespaceKeys: S.optional(__S(5398, __c168, 22)),
          streamDeliveryResources: S.optional(__S(5404, __c168, 28)),
          managedByResourceArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "Memory" });
  }
}
function __c170(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          credentialProviderVendor: S.String,
          oauth2ProviderConfigInput: __S(5476, __c171, 4),
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/CreateOauth2CredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateOauth2CredentialProviderRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          clientSecretArn: __S(3328, __c104, 0),
          clientSecretJsonKey: S.optional(S.String),
          clientSecretSource: S.optional(S.String),
          name: S.String,
          credentialProviderArn: S.String,
          callbackUrl: S.optional(S.String),
          oauth2ProviderConfigOutput: S.optional(__S(5515, __c172, 11)),
          status: S.optional(S.String),
        }),
      ).annotate({ identifier: "CreateOauth2CredentialProviderResponse" });
  }
}
function __c171(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          oauthDiscovery: __S(5505, __c172, 1),
          clientId: S.optional(S.String),
          clientSecret: S.optional(SensitiveString),
          clientSecretConfig: S.optional(__S(4096, __c128, 0)),
          clientSecretSource: S.optional(S.String),
          onBehalfOfTokenExchangeConfig: S.optional(__S(5508, __c172, 4)),
          tokenRefreshConfig: S.optional(__S(5509, __c172, 5)),
          clientAuthenticationMethod: S.optional(S.String),
          privateKeyJwtConfig: S.optional(__S(5512, __c172, 8)),
          privateEndpoint: S.optional(__S(3426, __c107, 2)),
          privateEndpointOverrides: S.optional(__S(3457, __c108, 1)),
          certificateConfigurations: S.optional(__S(3429, __c107, 5)),
        }),
      ).annotate({ identifier: "CustomOauth2ProviderConfigInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          clientId: S.String,
          clientSecret: S.optional(SensitiveString),
          clientSecretConfig: S.optional(__S(4096, __c128, 0)),
          clientSecretSource: S.optional(S.String),
        }),
      ).annotate({ identifier: "GoogleOauth2ProviderConfigInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          clientId: S.String,
          clientSecret: S.optional(SensitiveString),
          clientSecretConfig: S.optional(__S(4096, __c128, 0)),
          clientSecretSource: S.optional(S.String),
          tenantId: S.optional(S.String),
        }),
      ).annotate({ identifier: "MicrosoftOauth2ProviderConfigInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          clientId: S.String,
          clientSecret: S.optional(SensitiveString),
          clientSecretConfig: S.optional(__S(4096, __c128, 0)),
          clientSecretSource: S.optional(S.String),
          issuer: S.optional(S.String),
          authorizationEndpoint: S.optional(S.String),
          tokenEndpoint: S.optional(S.String),
        }),
      ).annotate({ identifier: "IncludedOauth2ProviderConfigInput" });
    case 4:
      return S.Union([
        /*@__PURE__*/ S.Struct({ customOauth2ProviderConfig: __S(5472, __c171, 0) }),
        /*@__PURE__*/ S.Struct({ googleOauth2ProviderConfig: __S(5473, __c171, 1) }),
        /*@__PURE__*/ S.Struct({ githubOauth2ProviderConfig: __S(5473, __c171, 1) }),
        /*@__PURE__*/ S.Struct({ slackOauth2ProviderConfig: __S(5473, __c171, 1) }),
        /*@__PURE__*/ S.Struct({ salesforceOauth2ProviderConfig: __S(5473, __c171, 1) }),
        /*@__PURE__*/ S.Struct({ microsoftOauth2ProviderConfig: __S(5474, __c171, 2) }),
        /*@__PURE__*/ S.Struct({ atlassianOauth2ProviderConfig: __S(5473, __c171, 1) }),
        /*@__PURE__*/ S.Struct({ linkedinOauth2ProviderConfig: __S(5473, __c171, 1) }),
        /*@__PURE__*/ S.Struct({ includedOauth2ProviderConfig: __S(5475, __c171, 3) }),
      ]);
  }
}
function __c172(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          issuer: S.String,
          authorizationEndpoint: S.String,
          tokenEndpoint: S.String,
          responseTypes: S.optional(__S(2368, __c74, 0)),
          tokenEndpointAuthMethods: S.optional(__S(2368, __c74, 0)),
        }),
      ).annotate({ identifier: "Oauth2AuthorizationServerMetadata" });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ discoveryUrl: S.String }),
        /*@__PURE__*/ S.Struct({ authorizationServerMetadata: __S(5504, __c172, 0) }),
      ]);
    case 2:
      return S.suspend(() =>
        S.Struct({
          actorTokenContent: S.String,
          actorTokenScopes: S.optional(__S(2368, __c74, 0)),
        }),
      ).annotate({ identifier: "TokenExchangeGrantTypeConfigType" });
    case 3:
      return S.suspend(() => S.Struct({ clientAuthenticationMethod: S.String })).annotate({
        identifier: "OnBehalfOfAuthenticationConfig",
      });
    case 4:
      return S.suspend(() =>
        S.Struct({
          grantType: S.String,
          tokenExchangeGrantTypeConfig: S.optional(__S(5506, __c172, 2)),
          onBehalfOfAuthenticationConfig: S.optional(__S(5507, __c172, 3)),
        }),
      ).annotate({ identifier: "OnBehalfOfTokenExchangeConfigType" });
    case 5:
      return S.suspend(() => S.Struct({ refreshBeforeExpirySeconds: S.Number })).annotate({
        identifier: "TokenRefreshConfigType",
      });
    case 6:
      return S.suspend(() => S.Struct({ kmsKeyArn: S.String })).annotate({
        identifier: "KmsKeySourceType",
      });
    case 7:
      return S.Union([/*@__PURE__*/ S.Struct({ kmsKeySource: __S(5510, __c172, 6) })]);
    case 8:
      return S.suspend(() =>
        S.Struct({
          privateKeySource: S.optional(__S(5511, __c172, 7)),
          signingAlgorithm: S.optional(S.String),
          additionalHeaderClaims: S.optional(__S(3584, __c112, 0)),
          additionalPayloadClaims: S.optional(__S(3584, __c112, 0)),
        }),
      ).annotate({ identifier: "PrivateKeyJwtConfig" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          oauthDiscovery: __S(5505, __c172, 1),
          clientId: S.optional(S.String),
          onBehalfOfTokenExchangeConfig: S.optional(__S(5508, __c172, 4)),
          tokenRefreshConfig: S.optional(__S(5509, __c172, 5)),
          clientAuthenticationMethod: S.optional(S.String),
          privateEndpoint: S.optional(__S(3426, __c107, 2)),
          privateEndpointOverrides: S.optional(__S(3457, __c108, 1)),
          certificateConfigurations: S.optional(__S(3429, __c107, 5)),
          privateKeyJwtConfig: S.optional(__S(5512, __c172, 8)),
        }),
      ).annotate({ identifier: "CustomOauth2ProviderConfigOutput" });
    case 10:
      return S.suspend(() =>
        S.Struct({ oauthDiscovery: __S(5505, __c172, 1), clientId: S.optional(S.String) }),
      ).annotate({ identifier: "GoogleOauth2ProviderConfigOutput" });
    case 11:
      return S.Union([
        /*@__PURE__*/ S.Struct({ customOauth2ProviderConfig: __S(5513, __c172, 9) }),
        /*@__PURE__*/ S.Struct({ googleOauth2ProviderConfig: __S(5514, __c172, 10) }),
        /*@__PURE__*/ S.Struct({ githubOauth2ProviderConfig: __S(5514, __c172, 10) }),
        /*@__PURE__*/ S.Struct({ slackOauth2ProviderConfig: __S(5514, __c172, 10) }),
        /*@__PURE__*/ S.Struct({ salesforceOauth2ProviderConfig: __S(5514, __c172, 10) }),
        /*@__PURE__*/ S.Struct({ microsoftOauth2ProviderConfig: __S(5514, __c172, 10) }),
        /*@__PURE__*/ S.Struct({ atlassianOauth2ProviderConfig: __S(5514, __c172, 10) }),
        /*@__PURE__*/ S.Struct({ linkedinOauth2ProviderConfig: __S(5514, __c172, 10) }),
        /*@__PURE__*/ S.Struct({ includedOauth2ProviderConfig: __S(5514, __c172, 10) }),
      ]);
  }
}
function __c173(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          onlineEvaluationConfigName: S.String,
          description: S.optional(SensitiveString),
          rule: __S(5605, __c175, 5),
          dataSourceConfig: __S(5607, __c175, 7),
          evaluators: S.optional(__S(5609, __c175, 9)),
          insights: S.optional(__S(5569, __c174, 1)),
          clusteringConfig: S.optional(__S(5570, __c174, 2)),
          outputConfig: S.optional(__S(5611, __c175, 11)),
          evaluationExecutionRoleArn: S.String,
          enableOnCreate: S.Boolean,
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/online-evaluation-configs/create" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateOnlineEvaluationConfigRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          onlineEvaluationConfigArn: S.String,
          onlineEvaluationConfigId: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          outputConfig: S.optional(__S(5611, __c175, 11)),
          status: S.String,
          executionStatus: S.String,
          failureReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "CreateOnlineEvaluationConfigResponse" });
  }
}
function __c174(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ insightId: S.String })).annotate({ identifier: "Insight" });
    case 1:
      return S.Array(__S(5568, __c174, 0));
    case 2:
      return S.suspend(() => S.Struct({ frequencies: __S(4704, __c147, 0) })).annotate({
        identifier: "ClusteringConfig",
      });
  }
}
function __c175(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ samplingPercentage: S.Number })).annotate({
        identifier: "SamplingConfig",
      });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ stringValue: S.String }),
        /*@__PURE__*/ S.Struct({ doubleValue: S.Number }),
        /*@__PURE__*/ S.Struct({ booleanValue: S.Boolean }),
      ]);
    case 2:
      return S.suspend(() =>
        S.Struct({ key: S.String, operator: S.String, value: __S(5601, __c175, 1) }),
      ).annotate({ identifier: "Filter" });
    case 3:
      return S.Array(__S(5602, __c175, 2));
    case 4:
      return S.suspend(() => S.Struct({ sessionTimeoutMinutes: S.Number })).annotate({
        identifier: "SessionConfig",
      });
    case 5:
      return S.suspend(() =>
        S.Struct({
          samplingConfig: __S(5600, __c175, 0),
          filters: S.optional(__S(5603, __c175, 3)),
          sessionConfig: S.optional(__S(5604, __c175, 4)),
        }),
      ).annotate({ identifier: "Rule" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          logGroupNames: S.optional(__S(2368, __c74, 0)),
          logGroupNamePrefixes: S.optional(__S(2368, __c74, 0)),
          serviceNames: __S(2368, __c74, 0),
        }),
      ).annotate({ identifier: "CloudWatchLogsInputConfig" });
    case 7:
      return S.Union([/*@__PURE__*/ S.Struct({ cloudWatchLogs: __S(5606, __c175, 6) })]);
    case 8:
      return S.Union([/*@__PURE__*/ S.Struct({ evaluatorId: S.String })]);
    case 9:
      return S.Array(__S(5608, __c175, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({
          logGroupName: S.optional(S.String),
          metricsNamespace: S.optional(S.String),
          resultDestination: S.optional(S.String),
        }),
      ).annotate({ identifier: "CloudWatchOutputConfig" });
    case 11:
      return S.suspend(() => S.Struct({ cloudWatchConfig: __S(5610, __c175, 10) })).annotate({
        identifier: "OutputConfig",
      });
  }
}
function __c176(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          paymentManagerId: S.String.pipe(T.HttpLabel("paymentManagerId")),
          name: S.String,
          description: S.optional(S.String),
          type: S.String,
          credentialProviderConfigurations: S.optional(__S(5667, __c177, 3)),
          provisionMode: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/payments/managers/{paymentManagerId}/connectors" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreatePaymentConnectorRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          paymentConnectorId: S.String,
          paymentManagerId: S.String,
          name: S.String,
          type: S.String,
          credentialProviderConfigurations: __S(5667, __c177, 3),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
          authorizationUrl: S.optional(S.String),
        }),
      ).annotate({ identifier: "CreatePaymentConnectorResponse" });
  }
}
function __c177(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ credentialProviderArn: S.String })).annotate({
        identifier: "PaymentCredentialProviderConfiguration",
      });
    case 1:
      return S.suspend(() => S.Struct({ iamRoleArn: S.String })).annotate({
        identifier: "AwsBillingConnectorConfiguration",
      });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ coinbaseCDP: __S(5664, __c177, 0) }),
        /*@__PURE__*/ S.Struct({ stripePrivy: __S(5664, __c177, 0) }),
        /*@__PURE__*/ S.Struct({ stripe: __S(5664, __c177, 0) }),
        /*@__PURE__*/ S.Struct({ payPal: __S(5664, __c177, 0) }),
        /*@__PURE__*/ S.Struct({ amazonPay: __S(5664, __c177, 0) }),
        /*@__PURE__*/ S.Struct({ awsBilling: __S(5665, __c177, 1) }),
      ]);
    case 3:
      return S.Array(__S(5666, __c177, 2));
  }
}
function __c178(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          credentialProviderVendor: S.String,
          providerConfigurationInput: __S(5765, __c180, 5),
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/CreatePaymentCredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreatePaymentCredentialProviderRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          credentialProviderVendor: S.String,
          credentialProviderArn: S.String,
          providerConfigurationOutput: __S(5733, __c179, 5),
        }),
      ).annotate({ identifier: "CreatePaymentCredentialProviderResponse" });
  }
}
function __c179(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          apiKeyId: S.String,
          apiKeySecretArn: __S(3328, __c104, 0),
          apiKeySecretJsonKey: S.optional(S.String),
          apiKeySecretSource: S.optional(S.String),
          walletSecretArn: __S(3328, __c104, 0),
          walletSecretJsonKey: S.optional(S.String),
          walletSecretSource: S.optional(S.String),
        }),
      ).annotate({ identifier: "CoinbaseCdpConfigurationOutput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          appId: S.String,
          appSecretArn: __S(3328, __c104, 0),
          appSecretJsonKey: S.optional(S.String),
          appSecretSource: S.optional(S.String),
          authorizationPrivateKeyArn: __S(3328, __c104, 0),
          authorizationPrivateKeyJsonKey: S.optional(S.String),
          authorizationPrivateKeySource: S.optional(S.String),
          authorizationId: S.String,
        }),
      ).annotate({ identifier: "StripePrivyConfigurationOutput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          restrictedKeyArn: __S(3328, __c104, 0),
          restrictedKeyJsonKey: S.optional(S.String),
          restrictedKeySource: S.optional(S.String),
          connectedAccountId: S.optional(S.String),
          publishableKey: S.optional(S.String),
        }),
      ).annotate({ identifier: "StripeConfigurationOutput" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          clientId: S.String,
          clientSecretArn: __S(3328, __c104, 0),
          clientSecretJsonKey: S.optional(S.String),
          clientSecretSource: S.optional(S.String),
          environment: S.String,
        }),
      ).annotate({ identifier: "PayPalConfigurationOutput" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          merchantId: S.String,
          storeId: S.String,
          authorizationTokenArn: __S(3328, __c104, 0),
          authorizationTokenJsonKey: S.optional(S.String),
          authorizationTokenSource: S.optional(S.String),
          environment: S.String,
          amazonPayRegion: S.optional(S.String),
        }),
      ).annotate({ identifier: "AmazonPayConfigurationOutput" });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ coinbaseCdpConfiguration: __S(5728, __c179, 0) }),
        /*@__PURE__*/ S.Struct({ stripePrivyConfiguration: __S(5729, __c179, 1) }),
        /*@__PURE__*/ S.Struct({ stripeConfiguration: __S(5730, __c179, 2) }),
        /*@__PURE__*/ S.Struct({ payPalConfiguration: __S(5731, __c179, 3) }),
        /*@__PURE__*/ S.Struct({ amazonPayConfiguration: __S(5732, __c179, 4) }),
      ]);
  }
}
function __c180(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          apiKeyId: S.String,
          apiKeySecret: S.optional(SensitiveString),
          apiKeySecretSource: S.optional(S.String),
          apiKeySecretConfig: S.optional(__S(4096, __c128, 0)),
          walletSecret: S.optional(SensitiveString),
          walletSecretSource: S.optional(S.String),
          walletSecretConfig: S.optional(__S(4096, __c128, 0)),
        }),
      ).annotate({ identifier: "CoinbaseCdpConfigurationInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          appId: S.String,
          appSecret: S.optional(SensitiveString),
          appSecretSource: S.optional(S.String),
          appSecretConfig: S.optional(__S(4096, __c128, 0)),
          authorizationPrivateKey: S.optional(SensitiveString),
          authorizationPrivateKeySource: S.optional(S.String),
          authorizationPrivateKeyConfig: S.optional(__S(4096, __c128, 0)),
          authorizationId: S.String,
        }),
      ).annotate({ identifier: "StripePrivyConfigurationInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          restrictedKey: S.optional(SensitiveString),
          restrictedKeySource: S.optional(S.String),
          restrictedKeyConfig: S.optional(__S(4096, __c128, 0)),
          publishableKey: S.optional(S.String),
        }),
      ).annotate({ identifier: "StripeConfigurationInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          clientId: S.String,
          clientSecret: S.optional(SensitiveString),
          clientSecretSource: S.optional(S.String),
          clientSecretConfig: S.optional(__S(4096, __c128, 0)),
          environment: S.String,
        }),
      ).annotate({ identifier: "PayPalConfigurationInput" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          merchantId: S.String,
          storeId: S.String,
          authorizationToken: S.optional(SensitiveString),
          authorizationTokenSource: S.optional(S.String),
          authorizationTokenConfig: S.optional(__S(4096, __c128, 0)),
          environment: S.String,
          amazonPayRegion: S.String,
        }),
      ).annotate({ identifier: "AmazonPayConfigurationInput" });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ coinbaseCdpConfiguration: __S(5760, __c180, 0) }),
        /*@__PURE__*/ S.Struct({ stripePrivyConfiguration: __S(5761, __c180, 1) }),
        /*@__PURE__*/ S.Struct({ stripeConfiguration: __S(5762, __c180, 2) }),
        /*@__PURE__*/ S.Struct({ payPalConfiguration: __S(5763, __c180, 3) }),
        /*@__PURE__*/ S.Struct({ amazonPayConfiguration: __S(5764, __c180, 4) }),
      ]);
  }
}
function __c181(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          authorizerType: S.String,
          authorizerConfiguration: S.optional(__S(3527, __c110, 7)),
          roleArn: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(2880, __c90, 0)),
          kmsKeyArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/payments/managers" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreatePaymentManagerRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          paymentManagerArn: S.String,
          paymentManagerId: S.String,
          name: S.String,
          authorizerType: S.String,
          authorizerConfiguration: S.optional(__S(3527, __c110, 7)),
          roleArn: S.String,
          workloadIdentityDetails: S.optional(__S(3552, __c111, 0)),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
          tags: S.optional(__S(2880, __c90, 0)),
          kmsKeyArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "CreatePaymentManagerResponse" });
  }
}
function __c182(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          definition: __S(5858, __c183, 2),
          description: S.optional(SensitiveString),
          validationMode: S.optional(S.String),
          enforcementMode: S.optional(S.String),
          policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/policy-engines/{policyEngineId}/policies" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreatePolicyRequest" });
  }
}
function __c183(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ statement: S.String })).annotate({
        identifier: "CedarPolicy",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ policyGenerationId: S.String, policyGenerationAssetId: S.String }),
      ).annotate({ identifier: "PolicyGenerationDetails" });
    case 2:
      return S.Union([
        /*@__PURE__*/ S.Struct({ cedar: __S(5856, __c183, 0) }),
        /*@__PURE__*/ S.Struct({ policyGeneration: __S(5857, __c183, 1) }),
        /*@__PURE__*/ S.Struct({ policy: __S(5856, __c183, 0) }),
      ]);
  }
}
function __c184(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyId: S.String,
          name: S.String,
          policyEngineId: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          policyArn: S.String,
          status: S.String,
          enforcementMode: S.optional(S.String),
          definition: __S(5858, __c183, 2),
          description: S.optional(SensitiveString),
          statusReasons: __S(2368, __c74, 0),
        }),
      ).annotate({ identifier: "CreatePolicyResponse" });
  }
}
function __c185(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ credentialProvider: __S(5952, __c186, 0), url: S.optional(S.String) }),
      ).annotate({ identifier: "CreatePolicyInformationProviderConfiguration" });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ __S(5920, __c185, 0).pipe(S.optional));
    case 2:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(SensitiveString),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          encryptionKeyArn: S.optional(S.String),
          tags: S.optional(__S(2880, __c90, 0)),
          policyInformationProviderConfiguration: S.optional(__S(5921, __c185, 1)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/policy-engines" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreatePolicyEngineRequest" });
  }
}
function __c186(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ apiKey: __S(3488, __c109, 0) }),
        /*@__PURE__*/ S.Struct({ iam: __S(5088, __c159, 0) }),
      ]);
    case 1:
      return S.Record(S.String, /*@__PURE__*/ S.Any.pipe(S.optional));
    case 2:
      return S.Record(
        S.String,
        /*@__PURE__*/ S.suspend((): S.Schema<PolicyInformationProviderParameterType> =>
          __S(5955, __c186, 3),
        )
          .annotate({ identifier: "PolicyInformationProviderParameterType" })
          .pipe(S.optional),
      );
    case 3:
      return S.suspend(() =>
        S.Struct({
          parameterType: S.String,
          items: S.optional(
            S.suspend((): S.Schema<PolicyInformationProviderParameterType> =>
              __S(5955, __c186, 3),
            ).annotate({ identifier: "PolicyInformationProviderParameterType" }),
          ),
          fields: S.optional(
            S.suspend(() => __S(5954, __c186, 2)).annotate({
              identifier: "PolicyInformationProviderFields",
            }),
          ),
          required: S.optional(__S(2368, __c74, 0)),
        }).pipe(S.encodeKeys({ parameterType: "paramType" })),
      ).annotate({ identifier: "PolicyInformationProviderParameterType" });
    case 4:
      return S.Array(
        /*@__PURE__*/ S.suspend((): S.Schema<PolicyInformationProviderParameterType> =>
          __S(5955, __c186, 3),
        ).annotate({ identifier: "PolicyInformationProviderParameterType" }),
      );
    case 5:
      return S.suspend(() =>
        S.Struct({
          inputType: __S(5955, __c186, 3),
          argumentTypes: __S(5956, __c186, 4),
          outputType: __S(5955, __c186, 3),
        }),
      ).annotate({ identifier: "PolicyInformationProviderMethod" });
    case 6:
      return S.Record(S.String, /*@__PURE__*/ __S(5957, __c186, 5).pipe(S.optional));
    case 7:
      return S.suspend(() =>
        S.Struct({
          argumentTypes: __S(5956, __c186, 4),
          outputType: __S(5955, __c186, 3),
          availableMethods: S.optional(__S(5958, __c186, 6)),
        }),
      ).annotate({ identifier: "PolicyInformationProviderCapability" });
    case 8:
      return S.Record(S.String, /*@__PURE__*/ __S(5959, __c186, 7).pipe(S.optional));
    case 9:
      return S.suspend(() =>
        S.Struct({
          credentialProvider: __S(5952, __c186, 0),
          url: S.String,
          settings: __S(5953, __c186, 1),
          providerCapabilities: __S(5960, __c186, 8),
        }),
      ).annotate({ identifier: "PolicyInformationProviderConfiguration" });
    case 10:
      return S.Record(S.String, /*@__PURE__*/ __S(5961, __c186, 9).pipe(S.optional));
    case 11:
      return S.suspend(() =>
        S.Struct({
          policyEngineId: S.String,
          name: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          updatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          policyEngineArn: S.String,
          status: S.String,
          encryptionKeyArn: S.optional(S.String),
          description: S.optional(SensitiveString),
          statusReasons: __S(2368, __c74, 0),
          policyInformationProviderConfiguration: S.optional(__S(5962, __c186, 10)),
        }),
      ).annotate({ identifier: "CreatePolicyEngineResponse" });
  }
}
function __c187(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(SensitiveString),
          authorizerType: S.optional(S.String),
          authorizerConfiguration: S.optional(__S(3527, __c110, 7)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          approvalConfiguration: S.optional(__S(6016, __c188, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/registries" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateRegistryRequest" });
    case 1:
      return S.suspend(() => S.Struct({ registryArn: S.String })).annotate({
        identifier: "CreateRegistryResponse",
      });
  }
}
function __c188(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ autoApproval: S.optional(S.Boolean) })).annotate({
        identifier: "ApprovalConfiguration",
      });
  }
}
function __c189(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.String.pipe(T.HttpLabel("registryId")),
          name: S.String,
          description: S.optional(SensitiveString),
          descriptorType: S.String,
          descriptors: S.optional(__S(6086, __c190, 6)),
          recordVersion: S.optional(S.String),
          synchronizationType: S.optional(S.String),
          synchronizationConfiguration: S.optional(__S(6093, __c190, 13)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/registries/{registryId}/records" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateRegistryRecordRequest" });
    case 1:
      return S.suspend(() => S.Struct({ recordArn: S.String, status: S.String })).annotate({
        identifier: "CreateRegistryRecordResponse",
      });
  }
}
function __c190(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ schemaVersion: S.optional(S.String), inlineContent: S.optional(S.String) }),
      ).annotate({ identifier: "ServerDefinition" });
    case 1:
      return S.suspend(() =>
        S.Struct({ protocolVersion: S.optional(S.String), inlineContent: S.optional(S.String) }),
      ).annotate({ identifier: "ToolsDefinition" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          server: S.optional(__S(6080, __c190, 0)),
          tools: S.optional(__S(6081, __c190, 1)),
        }),
      ).annotate({ identifier: "McpDescriptor" });
    case 3:
      return S.suspend(() => S.Struct({ agentCard: S.optional(__S(6080, __c190, 0)) })).annotate({
        identifier: "A2aDescriptor",
      });
    case 4:
      return S.suspend(() => S.Struct({ inlineContent: S.optional(S.String) })).annotate({
        identifier: "CustomDescriptor",
      });
    case 5:
      return S.suspend(() =>
        S.Struct({
          skillMd: S.optional(__S(6084, __c190, 4)),
          skillDefinition: S.optional(__S(6080, __c190, 0)),
        }),
      ).annotate({ identifier: "AgentSkillsDescriptor" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          mcp: S.optional(__S(6082, __c190, 2)),
          a2a: S.optional(__S(6083, __c190, 3)),
          custom: S.optional(__S(6084, __c190, 4)),
          agentSkills: S.optional(__S(6085, __c190, 5)),
        }),
      ).annotate({ identifier: "Descriptors" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          providerArn: S.String,
          grantType: S.optional(S.String),
          scopes: S.optional(__S(2368, __c74, 0)),
          customParameters: S.optional(__S(2880, __c90, 0)),
        }),
      ).annotate({ identifier: "RegistryRecordOAuthCredentialProvider" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          roleArn: S.optional(S.String),
          service: S.optional(S.String),
          region: S.optional(S.String),
        }),
      ).annotate({ identifier: "RegistryRecordIamCredentialProvider" });
    case 9:
      return S.Union([
        /*@__PURE__*/ S.Struct({ oauthCredentialProvider: __S(6087, __c190, 7) }),
        /*@__PURE__*/ S.Struct({ iamCredentialProvider: __S(6088, __c190, 8) }),
      ]);
    case 10:
      return S.suspend(() =>
        S.Struct({ credentialProviderType: S.String, credentialProvider: __S(6089, __c190, 9) }),
      ).annotate({ identifier: "RegistryRecordCredentialProviderConfiguration" });
    case 11:
      return S.Array(__S(6090, __c190, 10));
    case 12:
      return S.suspend(() =>
        S.Struct({
          url: S.String,
          credentialProviderConfigurations: S.optional(__S(6091, __c190, 11)),
        }),
      ).annotate({ identifier: "FromUrlSynchronizationConfiguration" });
    case 13:
      return S.suspend(() => S.Struct({ fromUrl: S.optional(__S(6092, __c190, 12)) })).annotate({
        identifier: "SynchronizationConfiguration",
      });
  }
}
function __c191(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          allowedResourceOauth2ReturnUrls: S.optional(__S(2368, __c74, 0)),
          tags: S.optional(__S(2880, __c90, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/CreateWorkloadIdentity" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateWorkloadIdentityRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          workloadIdentityArn: S.String,
          allowedResourceOauth2ReturnUrls: S.optional(__S(2368, __c74, 0)),
        }),
      ).annotate({ identifier: "CreateWorkloadIdentityResponse" });
  }
}
function __c192(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentRuntimeId: S.String.pipe(T.HttpLabel("agentRuntimeId")),
          agentRuntimeVersion: S.optional(S.String).pipe(T.HttpQuery("version")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/runtimes/{agentRuntimeId}/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAgentRuntimeRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          status: S.String,
          agentRuntimeId: S.optional(S.String),
          agentRuntimeVersion: S.optional(S.String),
        }),
      ).annotate({ identifier: "DeleteAgentRuntimeResponse" });
  }
}
function __c193(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentRuntimeId: S.String.pipe(T.HttpLabel("agentRuntimeId")),
          endpointName: SensitiveString.pipe(T.HttpLabel("endpointName")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/runtimes/{agentRuntimeId}/runtime-endpoints/{endpointName}/",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteAgentRuntimeEndpointRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          status: S.String,
          agentRuntimeId: S.optional(S.String),
          endpointName: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "DeleteAgentRuntimeEndpointResponse" });
  }
}
function __c194(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/DeleteApiKeyCredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteApiKeyCredentialProviderRequest" });
  }
}
function __c195(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          browserId: S.String.pipe(T.HttpLabel("browserId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/browsers/{browserId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteBrowserRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          browserId: S.String,
          status: S.String,
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "DeleteBrowserResponse" });
  }
}
function __c196(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          profileId: S.String.pipe(T.HttpLabel("profileId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/browser-profiles/{profileId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteBrowserProfileRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          profileId: S.String,
          profileArn: S.String,
          status: S.String,
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastSavedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "DeleteBrowserProfileResponse" });
  }
}
function __c197(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          capacityProviderId: S.String.pipe(T.HttpLabel("capacityProviderId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/capacity-providers/{capacityProviderId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteCapacityProviderInput" });
    case 1:
      return S.suspend(() => S.Struct({ capacityProviderId: S.String, status: S.String })).annotate(
        { identifier: "DeleteCapacityProviderOutput" },
      );
  }
}
function __c198(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          codeInterpreterId: S.String.pipe(T.HttpLabel("codeInterpreterId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/code-interpreters/{codeInterpreterId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteCodeInterpreterRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          codeInterpreterId: S.String,
          status: S.String,
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "DeleteCodeInterpreterResponse" });
  }
}
function __c199(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ bundleId: S.String.pipe(T.HttpLabel("bundleId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/configuration-bundles/{bundleId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteConfigurationBundleRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ bundleArn: S.optional(S.String), bundleId: S.String, status: S.String }),
      ).annotate({ identifier: "DeleteConfigurationBundleResponse" });
  }
}
function __c200(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ consentPortalIdentifier: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/DeleteConsentPortal" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteConsentPortalRequest" });
  }
}
function __c201(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          datasetVersion: S.optional(S.String).pipe(T.HttpQuery("datasetVersion")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/datasets/{datasetId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDatasetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          datasetArn: S.String,
          datasetId: S.String,
          status: S.String,
          datasetVersion: S.String,
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "DeleteDatasetResponse" });
  }
}
function __c202(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          exampleIds: __S(2368, __c74, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/datasets/{datasetId}/examples/delete" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDatasetExamplesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          datasetArn: S.String,
          datasetId: S.String,
          status: S.String,
          deletedCount: S.Number,
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "DeleteDatasetExamplesResponse" });
  }
}
function __c203(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ evaluatorId: S.String.pipe(T.HttpLabel("evaluatorId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/evaluators/{evaluatorId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteEvaluatorRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ evaluatorArn: S.String, evaluatorId: S.String, status: S.String }),
      ).annotate({ identifier: "DeleteEvaluatorResponse" });
  }
}
function __c204(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/gateways/{gatewayIdentifier}/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteGatewayRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          gatewayId: S.String,
          status: S.String,
          statusReasons: S.optional(__S(2368, __c74, 0)),
        }),
      ).annotate({ identifier: "DeleteGatewayResponse" });
  }
}
function __c205(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          rateLimitId: S.String.pipe(T.HttpLabel("rateLimitId")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/gateways/{gatewayIdentifier}/rate-limits/{rateLimitId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteGatewayRateLimitRequest" });
    case 1:
      return S.suspend(() => S.Struct({ rateLimitId: S.String, status: S.String })).annotate({
        identifier: "DeleteGatewayRateLimitResponse",
      });
  }
}
function __c206(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          ruleId: S.String.pipe(T.HttpLabel("ruleId")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/gateways/{gatewayIdentifier}/rules/{ruleId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteGatewayRuleRequest" });
    case 1:
      return S.suspend(() => S.Struct({ ruleId: S.String, status: S.String })).annotate({
        identifier: "DeleteGatewayRuleResponse",
      });
  }
}
function __c207(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          targetId: S.String.pipe(T.HttpLabel("targetId")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/gateways/{gatewayIdentifier}/targets/{targetId}/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteGatewayTargetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          gatewayArn: S.String,
          targetId: S.String,
          status: S.String,
          statusReasons: S.optional(__S(2368, __c74, 0)),
        }),
      ).annotate({ identifier: "DeleteGatewayTargetResponse" });
  }
}
function __c208(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          harnessId: S.String.pipe(T.HttpLabel("harnessId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
          deleteManagedMemory: S.optional(S.Boolean).pipe(T.HttpQuery("deleteManagedMemory")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/harnesses/{harnessId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteHarnessRequest" });
    case 1:
      return S.suspend(() => S.Struct({ harness: S.optional(__S(5160, __c161, 8)) })).annotate({
        identifier: "DeleteHarnessResponse",
      });
  }
}
function __c209(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          harnessId: S.String.pipe(T.HttpLabel("harnessId")),
          endpointName: S.String.pipe(T.HttpLabel("endpointName")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/harnesses/{harnessId}/endpoints/{endpointName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteHarnessEndpointRequest" });
  }
}
function __c210(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
          memoryId: S.String.pipe(T.HttpLabel("memoryId")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/memories/{memoryId}/delete" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteMemoryInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ memoryId: S.String, status: S.optional(S.String) }),
      ).annotate({ identifier: "DeleteMemoryOutput" });
  }
}
function __c211(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/DeleteOauth2CredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteOauth2CredentialProviderRequest" });
  }
}
function __c212(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          onlineEvaluationConfigId: S.String.pipe(T.HttpLabel("onlineEvaluationConfigId")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/online-evaluation-configs/{onlineEvaluationConfigId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteOnlineEvaluationConfigRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          onlineEvaluationConfigArn: S.String,
          onlineEvaluationConfigId: S.String,
          status: S.String,
        }),
      ).annotate({ identifier: "DeleteOnlineEvaluationConfigResponse" });
  }
}
function __c213(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          paymentManagerId: S.String.pipe(T.HttpLabel("paymentManagerId")),
          paymentConnectorId: S.String.pipe(T.HttpLabel("paymentConnectorId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/payments/managers/{paymentManagerId}/connectors/{paymentConnectorId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeletePaymentConnectorRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ status: S.String, paymentConnectorId: S.optional(S.String) }),
      ).annotate({ identifier: "DeletePaymentConnectorResponse" });
  }
}
function __c214(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/DeletePaymentCredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeletePaymentCredentialProviderRequest" });
  }
}
function __c215(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          paymentManagerId: S.String.pipe(T.HttpLabel("paymentManagerId")),
          clientToken: S.optional(S.String).pipe(T.HttpQuery("clientToken"), T.IdempotencyToken()),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/payments/managers/{paymentManagerId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeletePaymentManagerRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ status: S.String, paymentManagerId: S.optional(S.String) }),
      ).annotate({ identifier: "DeletePaymentManagerResponse" });
  }
}
function __c216(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")),
          policyId: S.String.pipe(T.HttpLabel("policyId")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/policy-engines/{policyEngineId}/policies/{policyId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeletePolicyRequest" });
  }
}
function __c217(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ policyEngineId: S.String.pipe(T.HttpLabel("policyEngineId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/policy-engines/{policyEngineId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeletePolicyEngineRequest" });
  }
}
function __c218(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ registryId: S.String.pipe(T.HttpLabel("registryId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/registries/{registryId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteRegistryRequest" });
    case 1:
      return S.suspend(() => S.Struct({ status: S.String })).annotate({
        identifier: "DeleteRegistryResponse",
      });
  }
}
function __c219(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.String.pipe(T.HttpLabel("registryId")),
          recordId: S.String.pipe(T.HttpLabel("recordId")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/registries/{registryId}/records/{recordId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteRegistryRecordRequest" });
  }
}
function __c220(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String.pipe(T.HttpLabel("resourceArn")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/resourcepolicy/{resourceArn}" }),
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
function __c221(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/DeleteWorkloadIdentity" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteWorkloadIdentityRequest" });
  }
}
function __c222(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ agentInsightStoreId: S.String.pipe(T.HttpLabel("agentInsightStoreId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/agent-insight-stores/{agentInsightStoreId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAgentInsightStoreRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          agentInsightStoreArn: S.String,
          agentInsightStoreId: S.String,
          status: S.String,
          enablementStatus: S.String,
          encryptionConfiguration: __S(7136, __c223, 0),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          failureReason: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "GetAgentInsightStoreResponse" });
  }
}
function __c223(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ mode: S.String, kmsKeyArn: S.optional(S.String) }),
      ).annotate({ identifier: "AgentInsightStoreEncryptionConfiguration" });
  }
}
function __c224(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentRuntimeId: S.String.pipe(T.HttpLabel("agentRuntimeId")),
          agentRuntimeVersion: S.optional(S.String).pipe(T.HttpQuery("version")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/runtimes/{agentRuntimeId}/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAgentRuntimeRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          agentRuntimeArn: S.String,
          agentRuntimeName: S.String,
          agentRuntimeId: S.String,
          agentRuntimeVersion: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          roleArn: S.String,
          networkConfiguration: S.optional(__S(3617, __c113, 1)),
          status: S.String,
          lifecycleConfiguration: __S(3618, __c113, 2),
          hooksConfiguration: S.optional(__S(3656, __c114, 8)),
          failureReason: S.optional(S.String),
          description: S.optional(SensitiveString),
          workloadIdentityDetails: S.optional(__S(3552, __c111, 0)),
          workloadIdentityTemplateArn: S.optional(S.String),
          agentRuntimeArtifact: S.optional(__S(3649, __c114, 1)),
          protocolConfiguration: S.optional(__S(3651, __c114, 3)),
          environmentVariables: S.optional(__S(3584, __c112, 0)),
          authorizerConfiguration: S.optional(__S(3527, __c110, 7)),
          requestHeaderConfiguration: S.optional(__S(3650, __c114, 2)),
          metadataConfiguration: S.optional(__S(7200, __c225, 0)),
          filesystemConfigurations: S.optional(__S(3624, __c113, 8)),
          capacityProviderConfiguration: S.optional(__S(3659, __c114, 11)),
          platformVersion: S.optional(S.String),
          allowedPorts: S.optional(__S(3664, __c114, 16)),
          resourceConfigurations: S.optional(__S(3666, __c114, 18)),
          cpuConfigurations: S.optional(__S(3661, __c114, 13)),
          quarantineStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetAgentRuntimeResponse" });
  }
}
function __c225(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ requireMMDSV2: S.Boolean })).annotate({
        identifier: "RuntimeMetadataConfiguration",
      });
  }
}
function __c226(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentRuntimeId: S.String.pipe(T.HttpLabel("agentRuntimeId")),
          endpointName: SensitiveString.pipe(T.HttpLabel("endpointName")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/runtimes/{agentRuntimeId}/runtime-endpoints/{endpointName}/",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAgentRuntimeEndpointRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          liveVersion: S.optional(S.String),
          targetVersion: S.optional(S.String),
          agentRuntimeEndpointArn: S.String,
          agentRuntimeArn: S.String,
          description: S.optional(S.String),
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          failureReason: S.optional(S.String),
          name: SensitiveString,
          id: S.String,
          quarantineStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetAgentRuntimeEndpointResponse" });
  }
}
function __c227(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/GetApiKeyCredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetApiKeyCredentialProviderRequest" });
  }
}
function __c228(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          apiKeySecretArn: __S(3328, __c104, 0),
          apiKeySecretJsonKey: S.optional(S.String),
          apiKeySecretSource: S.optional(S.String),
          name: S.String,
          credentialProviderArn: S.String,
          createdTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lastUpdatedTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "GetApiKeyCredentialProviderResponse" });
  }
}
function __c229(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ browserId: S.String.pipe(T.HttpLabel("browserId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/browsers/{browserId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBrowserRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          browserId: S.String,
          browserArn: S.String,
          name: S.String,
          description: S.optional(SensitiveString),
          executionRoleArn: S.optional(S.String),
          networkConfiguration: __S(4160, __c130, 0),
          recording: S.optional(__S(4192, __c131, 0)),
          browserSigning: S.optional(__S(4193, __c131, 1)),
          enterprisePolicies: S.optional(__S(4195, __c131, 3)),
          certificates: S.optional(__S(4163, __c130, 3)),
          filesystemConfigurations: S.optional(__S(4166, __c130, 6)),
          status: S.String,
          failureReason: S.optional(S.String),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "GetBrowserResponse" });
  }
}
function __c230(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ profileId: S.String.pipe(T.HttpLabel("profileId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/browser-profiles/{profileId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBrowserProfileRequest" });
  }
}
function __c231(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          profileId: S.String,
          profileArn: S.String,
          name: S.String,
          description: S.optional(SensitiveString),
          status: S.String,
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastSavedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
          lastSavedBrowserSessionId: S.optional(S.String),
          lastSavedBrowserId: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetBrowserProfileResponse" });
  }
}
function __c232(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ capacityProviderId: S.String.pipe(T.HttpLabel("capacityProviderId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/capacity-providers/{capacityProviderId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCapacityProviderInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          capacityProviderId: S.String,
          capacityProviderArn: S.String,
          name: S.String,
          status: S.String,
          description: S.optional(SensitiveString),
          statusCode: S.optional(S.String),
          statusReason: S.optional(S.String),
          permissionsConfiguration: __S(4288, __c134, 0),
          computeConfiguration: __S(4307, __c134, 19),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "GetCapacityProviderOutput" });
  }
}
function __c233(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ codeInterpreterId: S.String.pipe(T.HttpLabel("codeInterpreterId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/code-interpreters/{codeInterpreterId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCodeInterpreterRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          codeInterpreterId: S.String,
          codeInterpreterArn: S.String,
          name: S.String,
          description: S.optional(SensitiveString),
          executionRoleArn: S.optional(S.String),
          networkConfiguration: __S(4160, __c130, 0),
          status: S.String,
          certificates: S.optional(__S(4163, __c130, 3)),
          filesystemConfigurations: S.optional(__S(4166, __c130, 6)),
          failureReason: S.optional(S.String),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
        }),
      ).annotate({ identifier: "GetCodeInterpreterResponse" });
  }
}
function __c234(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          bundleId: S.String.pipe(T.HttpLabel("bundleId")),
          branchName: S.optional(S.String).pipe(T.HttpQuery("branchName")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/configuration-bundles/{bundleId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetConfigurationBundleRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          bundleArn: S.String,
          bundleId: S.String,
          bundleName: S.String,
          description: S.optional(SensitiveString),
          versionId: S.String,
          components: __S(4417, __c138, 1),
          lineageMetadata: S.optional(__S(7520, __c235, 0)),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          kmsKeyArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetConfigurationBundleResponse" });
  }
}
function __c235(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          parentVersionIds: S.optional(__S(2368, __c74, 0)),
          branchName: S.optional(S.String),
          createdBy: S.optional(__S(4384, __c137, 0)),
          commitMessage: S.optional(S.String),
        }),
      ).annotate({ identifier: "VersionLineageMetadata" });
  }
}
function __c236(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          bundleId: S.String.pipe(T.HttpLabel("bundleId")),
          versionId: S.String.pipe(T.HttpLabel("versionId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/configuration-bundles/{bundleId}/versions/{versionId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetConfigurationBundleVersionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          bundleArn: S.String,
          bundleId: S.String,
          bundleName: S.String,
          description: S.optional(SensitiveString),
          versionId: S.String,
          components: __S(4417, __c138, 1),
          lineageMetadata: S.optional(__S(7520, __c235, 0)),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          versionCreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          kmsKeyArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetConfigurationBundleVersionResponse" });
  }
}
function __c237(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ consentPortalIdentifier: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/GetConsentPortal" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetConsentPortalRequest" });
  }
}
function __c238(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          datasetId: S.String.pipe(T.HttpLabel("datasetId")),
          datasetVersion: S.optional(S.String).pipe(T.HttpQuery("datasetVersion")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/datasets/{datasetId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDatasetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          datasetArn: S.String,
          datasetId: S.String,
          datasetVersion: S.String,
          datasetName: S.String,
          description: S.optional(S.String),
          status: S.String,
          draftStatus: S.optional(S.String),
          failureReason: S.optional(S.String),
          schemaType: S.optional(S.String),
          kmsKeyArn: S.optional(S.String),
          exampleCount: S.Number,
          exampleCountByField: S.optional(__S(7648, __c239, 0)),
          downloadUrl: S.optional(SensitiveString),
          downloadUrlExpiresAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          tags: S.optional(__S(2880, __c90, 0)),
        }),
      ).annotate({ identifier: "GetDatasetResponse" });
  }
}
function __c239(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ turns: S.Number, input: S.Number, actorProfile: S.Number }),
      ).annotate({ identifier: "ExampleCountByField" });
  }
}
function __c240(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          evaluatorId: S.String.pipe(T.HttpLabel("evaluatorId")),
          includedData: S.optional(S.String).pipe(T.HttpQuery("includedData")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/evaluators/{evaluatorId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetEvaluatorRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          evaluatorArn: S.String,
          evaluatorId: S.String,
          evaluatorName: S.String,
          description: S.optional(SensitiveString),
          evaluatorConfig: __S(4658, __c145, 18),
          evaluatorType: S.optional(S.String),
          provider: S.optional(S.String),
          level: S.String,
          status: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lockedForModification: S.optional(S.Boolean),
          kmsKeyArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetEvaluatorResponse" });
  }
}
function __c241(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/gateways/{gatewayIdentifier}/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetGatewayRequest" });
  }
}
function __c242(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          rateLimitId: S.String.pipe(T.HttpLabel("rateLimitId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/gateways/{gatewayIdentifier}/rate-limits/{rateLimitId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetGatewayRateLimitRequest" });
  }
}
function __c243(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          ruleId: S.String.pipe(T.HttpLabel("ruleId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/gateways/{gatewayIdentifier}/rules/{ruleId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetGatewayRuleRequest" });
  }
}
function __c244(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ruleId: S.String,
          gatewayArn: S.String,
          priority: S.Number,
          conditions: S.optional(__S(4841, __c151, 9)),
          actions: __S(4858, __c151, 26),
          description: S.optional(S.String),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
          system: S.optional(__S(4859, __c151, 27)),
          updatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "GetGatewayRuleResponse" });
  }
}
function __c245(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayIdentifier: S.String.pipe(T.HttpLabel("gatewayIdentifier")),
          targetId: S.String.pipe(T.HttpLabel("targetId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/gateways/{gatewayIdentifier}/targets/{targetId}/" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetGatewayTargetRequest" });
  }
}
function __c246(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          harnessId: S.String.pipe(T.HttpLabel("harnessId")),
          harnessVersion: S.optional(S.String).pipe(T.HttpQuery("harnessVersion")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/harnesses/{harnessId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetHarnessRequest" });
  }
}
function __c247(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          harnessId: S.String.pipe(T.HttpLabel("harnessId")),
          endpointName: S.String.pipe(T.HttpLabel("endpointName")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/harnesses/{harnessId}/endpoints/{endpointName}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetHarnessEndpointRequest" });
  }
}
function __c248(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          memoryId: S.String.pipe(T.HttpLabel("memoryId")),
          view: S.optional(S.String).pipe(T.HttpQuery("view")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/memories/{memoryId}/details" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetMemoryInput" });
    case 1:
      return S.suspend(() => S.Struct({ memory: __S(5415, __c169, 7) })).annotate({
        identifier: "GetMemoryOutput",
      });
  }
}
function __c249(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/identities/GetOauth2CredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOauth2CredentialProviderRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          clientSecretArn: __S(3328, __c104, 0),
          clientSecretJsonKey: S.optional(S.String),
          clientSecretSource: S.optional(S.String),
          name: S.String,
          credentialProviderArn: S.String,
          credentialProviderVendor: S.String,
          callbackUrl: S.optional(S.String),
          oauth2ProviderConfigOutput: __S(5515, __c172, 11),
          createdTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          lastUpdatedTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          status: S.optional(S.String),
          failureReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetOauth2CredentialProviderResponse" });
  }
}
function __c250(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          onlineEvaluationConfigId: S.String.pipe(T.HttpLabel("onlineEvaluationConfigId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/online-evaluation-configs/{onlineEvaluationConfigId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOnlineEvaluationConfigRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          onlineEvaluationConfigArn: S.String,
          onlineEvaluationConfigId: S.String,
          onlineEvaluationConfigName: S.String,
          description: S.optional(SensitiveString),
          rule: __S(5605, __c175, 5),
          dataSourceConfig: __S(5607, __c175, 7),
          evaluators: S.optional(__S(5609, __c175, 9)),
          insights: S.optional(__S(5569, __c174, 1)),
          clusteringConfig: S.optional(__S(5570, __c174, 2)),
          outputConfig: S.optional(__S(5611, __c175, 11)),
          evaluationExecutionRoleArn: S.optional(S.String),
          status: S.String,
          executionStatus: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          failureReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetOnlineEvaluationConfigResponse" });
  }
}
function __c251(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          paymentManagerId: S.String.pipe(T.HttpLabel("paymentManagerId")),
          paymentConnectorId: S.String.pipe(T.HttpLabel("paymentConnectorId")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/payments/managers/{paymentManagerId}/connectors/{paymentConnectorId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPaymentConnectorRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          paymentConnectorId: S.String,
          name: S.String,
          description: S.optional(S.String),
          type: S.String,
          provisionMode: S.optional(S.String),
          credentialProviderConfigurations: __S(5667, __c177, 3),
          createdAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          lastUpdatedAt: T.DateFromString.pipe(T.TimestampFormat("date-time")),
          status: S.String,
          authorizationUrl: S.optional(S.String),
          credentialsUpdatedAt: S.optional(T.DateFromString.pipe(T.TimestampFormat("date-time"))),
        }),
      ).annotate({ identifier: "GetPaymentConnectorResponse" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
