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
  sdkId: "mgn",
  serviceShapeName: "ApplicationMigrationService",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "mgn" });
const ver = /*@__PURE__*/ T.ServiceVersion("2020-02-26");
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
              `https://mgn-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(`https://mgn-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(`https://mgn.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`);
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://mgn.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://mgn.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "mgn",
  service: "mgn",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      code: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()(
    "ConflictException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      code: /*@__PURE__*/ S.optional(S.String),
      resourceId: /*@__PURE__*/ S.optional(S.String),
      resourceType: /*@__PURE__*/ S.optional(S.String),
      errors: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(1, __c0, 1)).annotate({
          identifier: "ConflictExceptionErrors",
        }),
      ),
    },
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
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      code: /*@__PURE__*/ S.optional(S.String),
      resourceId: /*@__PURE__*/ S.optional(S.String),
      resourceType: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      code: /*@__PURE__*/ S.optional(S.String),
      resourceId: /*@__PURE__*/ S.optional(S.String),
      resourceType: /*@__PURE__*/ S.optional(S.String),
      serviceCode: /*@__PURE__*/ S.optional(S.String),
      quotaCode: /*@__PURE__*/ S.optional(S.String),
      quotaValue: /*@__PURE__*/ S.optional(S.Number),
    },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      serviceCode: /*@__PURE__*/ S.optional(S.String),
      quotaCode: /*@__PURE__*/ S.optional(S.String),
      retryAfterSeconds: /*@__PURE__*/ S.optional(S.String).pipe(
        /*@__PURE__*/ T.HttpHeader("Retry-After"),
      ),
    },
    /*@__PURE__*/ T.HttpError(429),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class UninitializedAccountException
  extends /*@__PURE__*/ S.TaggedError<UninitializedAccountException>()(
    "UninitializedAccountException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      code: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      code: /*@__PURE__*/ S.optional(S.String),
      reason: /*@__PURE__*/ S.optional(S.String),
      fieldList: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(3297, __c103, 1)).annotate({
          identifier: "ValidationExceptionFieldList",
        }),
      ),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type ApplicationID = string;
export type AccountID = string;
export interface ArchiveApplicationRequest {
  applicationID: string;
  accountID?: string | undefined;
}
export type ARN = string;
export type ApplicationName = string;
export type ApplicationDescription = string;
export type ISO8601DatetimeString = string;
export type ApplicationHealthStatus = string;
export type ApplicationProgressStatus = string;
export type PositiveInteger = number;
export interface ApplicationAggregatedStatus {
  lastUpdateDateTime?: string | undefined;
  healthStatus?: string | undefined;
  progressStatus?: string | undefined;
  totalSourceServers?: number | undefined;
}
export type TagKey = string;
export type TagValue = string;
export type TagsMap = { [key: string]: redacted.Redacted<string> | undefined };
export type WaveID = string;
export interface Application {
  applicationID?: string | undefined;
  arn?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  isArchived?: boolean | undefined;
  applicationAggregatedStatus?: ApplicationAggregatedStatus | undefined;
  creationDateTime?: string | undefined;
  lastModifiedDateTime?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  waveID?: string | undefined;
}
export interface ArchiveWaveRequest {
  waveID: string;
  accountID?: string | undefined;
}
export type WaveName = string;
export type WaveDescription = string;
export type WaveHealthStatus = string;
export type WaveProgressStatus = string;
export interface WaveAggregatedStatus {
  lastUpdateDateTime?: string | undefined;
  replicationStartedDateTime?: string | undefined;
  healthStatus?: string | undefined;
  progressStatus?: string | undefined;
  totalApplications?: number | undefined;
}
export interface Wave {
  waveID?: string | undefined;
  arn?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  isArchived?: boolean | undefined;
  waveAggregatedStatus?: WaveAggregatedStatus | undefined;
  creationDateTime?: string | undefined;
  lastModifiedDateTime?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export type ApplicationIDs = string[];
export interface AssociateApplicationsRequest {
  waveID: string;
  applicationIDs: string[];
  accountID?: string | undefined;
}
export interface AssociateApplicationsResponse {}
export type SourceServerID = string;
export type AssociateSourceServersRequestSourceServerIDs = string[];
export interface AssociateSourceServersRequest {
  applicationID: string;
  sourceServerIDs: string[];
  accountID?: string | undefined;
}
export interface AssociateSourceServersResponse {}
export type ChangeServerLifeCycleStateSourceServerLifecycleState = string;
export interface ChangeServerLifeCycleStateSourceServerLifecycle {
  state: string;
}
export interface ChangeServerLifeCycleStateRequest {
  sourceServerID: string;
  lifeCycle: ChangeServerLifeCycleStateSourceServerLifecycle;
  accountID?: string | undefined;
}
export type EC2InstanceID = string;
export type JobID = string;
export type FirstBoot = string;
export type LastKnownCheckType = string;
export type BoundedString = string;
export type LastKnownCheckStatus = string;
export interface LastKnownCheck {
  type?: string | undefined;
  name?: string | undefined;
  status?: string | undefined;
  error?: string | undefined;
  checkedAt?: Date | undefined;
}
export type LastKnownChecksList = LastKnownCheck[];
export interface LaunchedInstance {
  ec2InstanceID?: string | undefined;
  jobID?: string | undefined;
  firstBoot?: string | undefined;
  lastKnownChecks?: LastKnownCheck[] | undefined;
  lastKnownFsxChecksStatus?: string | undefined;
}
export type ISO8601DurationString = string;
export interface DataReplicationInfoReplicatedDisk {
  deviceName?: string | undefined;
  totalStorageBytes?: number | undefined;
  replicatedStorageBytes?: number | undefined;
  rescannedStorageBytes?: number | undefined;
  backloggedStorageBytes?: number | undefined;
}
export type DataReplicationInfoReplicatedDisks = DataReplicationInfoReplicatedDisk[];
export type DataReplicationState = string;
export type DataReplicationInitiationStepName = string;
export type DataReplicationInitiationStepStatus = string;
export interface DataReplicationInitiationStep {
  name?: string | undefined;
  status?: string | undefined;
}
export type DataReplicationInitiationSteps = DataReplicationInitiationStep[];
export interface DataReplicationInitiation {
  startDateTime?: string | undefined;
  nextAttemptDateTime?: string | undefined;
  steps?: DataReplicationInitiationStep[] | undefined;
}
export type DataReplicationErrorString = string;
export type LargeBoundedString = string;
export interface DataReplicationError {
  error?: string | undefined;
  rawError?: string | undefined;
}
export type ReplicatorID = string;
export type OutpostARN = string;
export interface DataReplicationInfo {
  lagDuration?: string | undefined;
  etaDateTime?: string | undefined;
  replicatedDisks?: DataReplicationInfoReplicatedDisk[] | undefined;
  dataReplicationState?: string | undefined;
  dataReplicationInitiation?: DataReplicationInitiation | undefined;
  dataReplicationError?: DataReplicationError | undefined;
  lastSnapshotDateTime?: string | undefined;
  replicatorId?: string | undefined;
  stagingOutpostArn?: string | undefined;
}
export interface LifeCycleLastTestInitiated {
  apiCallDateTime?: string | undefined;
  jobID?: string | undefined;
}
export interface LifeCycleLastTestReverted {
  apiCallDateTime?: string | undefined;
}
export interface LifeCycleLastTestFinalized {
  apiCallDateTime?: string | undefined;
}
export interface LifeCycleLastTest {
  initiated?: LifeCycleLastTestInitiated | undefined;
  reverted?: LifeCycleLastTestReverted | undefined;
  finalized?: LifeCycleLastTestFinalized | undefined;
}
export interface LifeCycleLastCutoverInitiated {
  apiCallDateTime?: string | undefined;
  jobID?: string | undefined;
}
export interface LifeCycleLastCutoverReverted {
  apiCallDateTime?: string | undefined;
}
export interface LifeCycleLastCutoverFinalized {
  apiCallDateTime?: string | undefined;
}
export interface LifeCycleLastCutover {
  initiated?: LifeCycleLastCutoverInitiated | undefined;
  reverted?: LifeCycleLastCutoverReverted | undefined;
  finalized?: LifeCycleLastCutoverFinalized | undefined;
}
export type LifeCycleState = string;
export interface LifeCycle {
  addedToServiceDateTime?: string | undefined;
  firstByteDateTime?: string | undefined;
  elapsedReplicationDuration?: string | undefined;
  lastSeenByServiceDateTime?: string | undefined;
  lastTest?: LifeCycleLastTest | undefined;
  lastCutover?: LifeCycleLastCutover | undefined;
  state?: string | undefined;
}
export type EC2InstanceType = string;
export interface IdentificationHints {
  fqdn?: string | undefined;
  hostname?: string | undefined;
  vmWareUuid?: string | undefined;
  awsInstanceID?: string | undefined;
  vmPath?: string | undefined;
}
export type IPsList = string[];
export interface NetworkInterface {
  macAddress?: string | undefined;
  ips?: string[] | undefined;
  isPrimary?: boolean | undefined;
}
export type NetworkInterfaces = NetworkInterface[];
export interface Disk {
  deviceName?: string | undefined;
  bytes?: number | undefined;
}
export type Disks = Disk[];
export interface CPU {
  cores?: number | undefined;
  modelName?: string | undefined;
}
export type Cpus = CPU[];
export interface OS {
  fullString?: string | undefined;
}
export interface SourceProperties {
  lastUpdatedDateTime?: string | undefined;
  recommendedInstanceType?: string | undefined;
  identificationHints?: IdentificationHints | undefined;
  networkInterfaces?: NetworkInterface[] | undefined;
  disks?: Disk[] | undefined;
  cpus?: CPU[] | undefined;
  ramBytes?: number | undefined;
  os?: OS | undefined;
}
export type ReplicationType = string;
export type VcenterClientID = string;
export type UserProvidedId = string;
export type SecretArn = string;
export type ConnectorArn = string;
export interface SourceServerConnectorAction {
  credentialsSecretArn?: string | undefined;
  connectorArn?: string | undefined;
}
export interface SourceServer {
  sourceServerID?: string | undefined;
  arn?: string | undefined;
  isArchived?: boolean | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  launchedInstance?: LaunchedInstance | undefined;
  dataReplicationInfo?: DataReplicationInfo | undefined;
  lifeCycle?: LifeCycle | undefined;
  sourceProperties?: SourceProperties | undefined;
  replicationType?: string | undefined;
  vcenterClientID?: string | undefined;
  applicationID?: string | undefined;
  userProvidedID?: string | undefined;
  fqdnForActionFramework?: string | undefined;
  connectorAction?: SourceServerConnectorAction | undefined;
}
export interface CreateApplicationRequest {
  name: string;
  description?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  accountID?: string | undefined;
}
export type ConnectorName = string;
export type SsmInstanceID = string;
export type S3BucketName = string;
export type CloudWatchLogGroupName = string;
export interface ConnectorSsmCommandConfig {
  s3OutputEnabled: boolean;
  outputS3BucketName?: string | undefined;
  cloudWatchOutputEnabled: boolean;
  cloudWatchLogGroupName?: string | undefined;
}
export interface CreateConnectorRequest {
  name: string;
  ssmInstanceID: string;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  ssmCommandConfig?: ConnectorSsmCommandConfig | undefined;
}
export type ConnectorID = string;
export interface Connector {
  connectorID?: string | undefined;
  name?: string | undefined;
  ssmInstanceID?: string | undefined;
  arn?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  ssmCommandConfig?: ConnectorSsmCommandConfig | undefined;
}
export type PostLaunchActionsDeploymentType = string;
export type S3LogBucketName = string;
export type SsmDocumentName = string;
export type StrictlyPositiveInteger = number;
export type SsmDocumentParameterName = string;
export type SsmParameterStoreParameterType = string;
export type SsmParameterStoreParameterName = string;
export interface SsmParameterStoreParameter {
  parameterType: string;
  parameterName: string;
}
export type SsmParameterStoreParameters = SsmParameterStoreParameter[];
export type SsmDocumentParameters = { [key: string]: SsmParameterStoreParameter[] | undefined };
export type JmesPathString = string;
export type SsmExternalParameter = { dynamicPath: string };
export type SsmDocumentExternalParameters = { [key: string]: SsmExternalParameter | undefined };
export interface SsmDocument {
  actionName: string;
  ssmDocumentName: string;
  timeoutSeconds?: number | undefined;
  mustSucceedForCutover?: boolean | undefined;
  parameters?: { [key: string]: SsmParameterStoreParameter[] | undefined } | undefined;
  externalParameters?: { [key: string]: SsmExternalParameter | undefined } | undefined;
}
export type SsmDocuments = SsmDocument[];
export interface PostLaunchActions {
  deployment?: string | undefined;
  s3LogBucket?: string | undefined;
  s3OutputKeyPrefix?: string | undefined;
  cloudWatchLogGroupName?: string | undefined;
  ssmDocuments?: SsmDocument[] | undefined;
}
export type LaunchDisposition = string;
export type TargetInstanceTypeRightSizingMethod = string;
export interface Licensing {
  osByol?: boolean | undefined;
}
export type BootMode = string;
export type VolumeType = string;
export type Iops = number;
export type Throughput = number;
export type VolumeInitializationRate = number;
export interface LaunchTemplateDiskConf {
  volumeType?: string | undefined;
  iops?: number | undefined;
  throughput?: number | undefined;
  volumeInitializationRate?: number | undefined;
  deleteOnTermination?: boolean | undefined;
}
export type KmsKeyArn = string;
export interface CreateLaunchConfigurationTemplateRequest {
  postLaunchActions?: PostLaunchActions | undefined;
  enableMapAutoTagging?: boolean | undefined;
  mapAutoTaggingMpeID?: string | undefined;
  mapAutoTaggingKey?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  launchDisposition?: string | undefined;
  targetInstanceTypeRightSizingMethod?: string | undefined;
  copyPrivateIp?: boolean | undefined;
  associatePublicIpAddress?: boolean | undefined;
  copyTags?: boolean | undefined;
  licensing?: Licensing | undefined;
  bootMode?: string | undefined;
  smallVolumeMaxSize?: number | undefined;
  smallVolumeConf?: LaunchTemplateDiskConf | undefined;
  largeVolumeConf?: LaunchTemplateDiskConf | undefined;
  enableParametersEncryption?: boolean | undefined;
  parametersEncryptionKey?: string | undefined;
}
export type LaunchConfigurationTemplateID = string;
export type EC2LaunchConfigurationTemplateID = string;
export interface LaunchConfigurationTemplate {
  launchConfigurationTemplateID: string;
  arn?: string | undefined;
  postLaunchActions?: PostLaunchActions | undefined;
  enableMapAutoTagging?: boolean | undefined;
  mapAutoTaggingMpeID?: string | undefined;
  mapAutoTaggingKey?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  ec2LaunchTemplateID?: string | undefined;
  launchDisposition?: string | undefined;
  targetInstanceTypeRightSizingMethod?: string | undefined;
  copyPrivateIp?: boolean | undefined;
  associatePublicIpAddress?: boolean | undefined;
  copyTags?: boolean | undefined;
  licensing?: Licensing | undefined;
  bootMode?: string | undefined;
  smallVolumeMaxSize?: number | undefined;
  smallVolumeConf?: LaunchTemplateDiskConf | undefined;
  largeVolumeConf?: LaunchTemplateDiskConf | undefined;
  enableParametersEncryption?: boolean | undefined;
  parametersEncryptionKey?: string | undefined;
}
export type ClientIdempotencyToken = string;
export type NetworkMigrationDefinitionName = string;
export type NetworkMigrationDefinitionDescription = string;
export type SourceEnvironment = string;
export type S3KeyName = string;
export interface SourceS3Configuration {
  s3Bucket: string;
  s3BucketOwner: string;
  s3Key: string;
}
export interface SourceConfiguration {
  sourceEnvironment: string;
  sourceS3Configuration: SourceS3Configuration;
}
export type SourceConfigurationList = SourceConfiguration[];
export type DefinitionType = string;
export interface TargetS3Configuration {
  s3Bucket: string;
  s3BucketOwner: string;
}
export type TargetNetworkTopology = string;
export type Cidr = string;
export interface TargetNetwork {
  topology: string;
  inboundCidr?: string | undefined;
  outboundCidr?: string | undefined;
  inspectionCidr?: string | undefined;
}
export type TargetDeployment = string;
export type VpcProvisioningStrategy = string;
export interface CidrMapping {
  originalCidr: string;
  updatedCidr: string;
}
export type CidrMappingsList = CidrMapping[];
export type ScopeTagKey = string;
export type ScopeTagValue = string;
export type ScopeTagsMap = { [key: string]: redacted.Redacted<string> | undefined };
export interface CreateNetworkMigrationDefinitionRequest {
  clientToken?: string | undefined;
  name: string;
  description?: string | undefined;
  sourceConfigurations?: SourceConfiguration[] | undefined;
  definitionType?: string | undefined;
  targetS3Configuration: TargetS3Configuration;
  targetNetwork: TargetNetwork;
  targetDeployment?: string | undefined;
  vpcProvisioningStrategy?: string | undefined;
  cidrMappings?: CidrMapping[] | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  scopeTags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export type NetworkMigrationDefinitionID = string;
export interface NetworkMigrationDefinition {
  arn?: string | undefined;
  networkMigrationDefinitionID?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  sourceConfigurations?: SourceConfiguration[] | undefined;
  definitionType?: string | undefined;
  targetS3Configuration?: TargetS3Configuration | undefined;
  targetNetwork?: TargetNetwork | undefined;
  targetDeployment?: string | undefined;
  vpcProvisioningStrategy?: string | undefined;
  cidrMappings?: CidrMapping[] | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  scopeTags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export type RemoteSourceActionName = string;
export type RemoteSourceActionDescription = string;
export type RemoteSourceActionTimeoutSeconds = number;
export type RemoteSourceActionOperatingSystem = string;
export interface CreateRemoteSourceActionRequest {
  name: string;
  description?: string | undefined;
  ssmParameterName: string;
  timeoutSeconds?: number | undefined;
  operatingSystem?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  accountID?: string | undefined;
}
export type RemoteSourceActionID = string;
export type OperatingSystemString = string;
export interface CreateRemoteSourceActionResponse {
  remoteSourceActionID?: string | undefined;
  arn?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  ssmParameterName?: string | undefined;
  timeoutSeconds?: number | undefined;
  operatingSystem?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export type SubnetID = string;
export type SecurityGroupID = string;
export type ReplicationServersSecurityGroupsIDs = string[];
export type ReplicationConfigurationDefaultLargeStagingDiskType = string;
export type ReplicationConfigurationEbsEncryption = string;
export type BandwidthThrottling = number;
export type ReplicationConfigurationDataPlaneRouting = string;
export type InternetProtocol = string;
export type OutpostSnapshotLocation = string;
export type StorageType = string;
export type StorageVirtualMachineId = string;
export interface FsxOntapConfiguration {
  storageVirtualMachineId: string;
  credentialsSecretArn: string;
}
export interface StorageConfiguration {
  storageType: string;
  fsxOntapConfiguration?: FsxOntapConfiguration | undefined;
}
export interface CreateReplicationConfigurationTemplateRequest {
  stagingAreaSubnetId: string;
  associateDefaultSecurityGroup: boolean;
  replicationServersSecurityGroupsIDs: string[];
  replicationServerInstanceType: string;
  useDedicatedReplicationServer: boolean;
  defaultLargeStagingDiskType: string;
  ebsEncryption: string;
  ebsEncryptionKeyArn?: string | undefined;
  bandwidthThrottling: number;
  dataPlaneRouting: string;
  createPublicIP: boolean;
  stagingAreaTags: { [key: string]: redacted.Redacted<string> | undefined };
  useFipsEndpoint?: boolean | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  internetProtocol?: string | undefined;
  storeSnapshotOnLocalZone?: boolean | undefined;
  outpostSnapshotLocation?: string | undefined;
  storageConfiguration?: StorageConfiguration | undefined;
}
export type ReplicationConfigurationTemplateID = string;
export interface ReplicationConfigurationTemplate {
  replicationConfigurationTemplateID: string;
  arn?: string | undefined;
  stagingAreaSubnetId?: string | undefined;
  associateDefaultSecurityGroup?: boolean | undefined;
  replicationServersSecurityGroupsIDs?: string[] | undefined;
  replicationServerInstanceType?: string | undefined;
  useDedicatedReplicationServer?: boolean | undefined;
  defaultLargeStagingDiskType?: string | undefined;
  ebsEncryption?: string | undefined;
  ebsEncryptionKeyArn?: string | undefined;
  bandwidthThrottling?: number | undefined;
  dataPlaneRouting?: string | undefined;
  createPublicIP?: boolean | undefined;
  stagingAreaTags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  useFipsEndpoint?: boolean | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  internetProtocol?: string | undefined;
  storeSnapshotOnLocalZone?: boolean | undefined;
  outpostSnapshotLocation?: string | undefined;
  storageConfiguration?: StorageConfiguration | undefined;
}
export interface CreateWaveRequest {
  name: string;
  description?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  accountID?: string | undefined;
}
export interface DeleteApplicationRequest {
  applicationID: string;
  accountID?: string | undefined;
}
export interface DeleteApplicationResponse {}
export interface DeleteConnectorRequest {
  connectorID: string;
}
export interface DeleteConnectorResponse {}
export interface DeleteJobRequest {
  jobID: string;
  accountID?: string | undefined;
}
export interface DeleteJobResponse {}
export interface DeleteLaunchConfigurationTemplateRequest {
  launchConfigurationTemplateID: string;
}
export interface DeleteLaunchConfigurationTemplateResponse {}
export interface DeleteNetworkMigrationDefinitionRequest {
  networkMigrationDefinitionID: string;
}
export interface DeleteNetworkMigrationDefinitionResponse {}
export interface DeleteRemoteSourceActionRequest {
  remoteSourceActionID: string;
  accountID?: string | undefined;
}
export interface DeleteRemoteSourceActionResponse {}
export interface DeleteReplicationConfigurationTemplateRequest {
  replicationConfigurationTemplateID: string;
}
export interface DeleteReplicationConfigurationTemplateResponse {}
export interface DeleteSourceServerRequest {
  sourceServerID: string;
  accountID?: string | undefined;
}
export interface DeleteSourceServerResponse {}
export interface DeleteVcenterClientRequest {
  vcenterClientID: string;
}
export interface DeleteVcenterClientResponse {}
export interface DeleteWaveRequest {
  waveID: string;
  accountID?: string | undefined;
}
export interface DeleteWaveResponse {}
export type MaxResultsType = number;
export type PaginationToken = string;
export interface DescribeJobLogItemsRequest {
  jobID: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  accountID?: string | undefined;
}
export type JobLogEvent = string;
export interface JobLogEventData {
  sourceServerID?: string | undefined;
  conversionServerID?: string | undefined;
  targetInstanceID?: string | undefined;
  rawError?: string | undefined;
  attemptCount?: number | undefined;
  maxAttemptsCount?: number | undefined;
}
export interface JobLog {
  logDateTime?: string | undefined;
  event?: string | undefined;
  eventData?: JobLogEventData | undefined;
}
export type JobLogs = JobLog[];
export interface DescribeJobLogItemsResponse {
  items?: JobLog[] | undefined;
  nextToken?: string | undefined;
}
export type DescribeJobsRequestFiltersJobIDs = string[];
export interface DescribeJobsRequestFilters {
  jobIDs?: string[] | undefined;
  fromDate?: string | undefined;
  toDate?: string | undefined;
}
export interface DescribeJobsRequest {
  filters?: DescribeJobsRequestFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  accountID?: string | undefined;
}
export type JobType = string;
export type InitiatedBy = string;
export type JobStatus = string;
export type LaunchStatus = string;
export type SsmDocumentType = string;
export type PostLaunchActionExecutionStatus = string;
export interface JobPostLaunchActionsLaunchStatus {
  ssmDocument?: SsmDocument | undefined;
  ssmDocumentType?: string | undefined;
  executionID?: string | undefined;
  executionStatus?: string | undefined;
  failureReason?: string | undefined;
}
export type PostLaunchActionsLaunchStatusList = JobPostLaunchActionsLaunchStatus[];
export interface PostLaunchActionsStatus {
  ssmAgentDiscoveryDatetime?: string | undefined;
  postLaunchActionsLaunchStatusList?: JobPostLaunchActionsLaunchStatus[] | undefined;
}
export interface ParticipatingServer {
  sourceServerID: string;
  launchStatus?: string | undefined;
  launchedEc2InstanceID?: string | undefined;
  postLaunchActionsStatus?: PostLaunchActionsStatus | undefined;
}
export type ParticipatingServers = ParticipatingServer[];
export interface Job {
  jobID: string;
  arn?: string | undefined;
  type?: string | undefined;
  initiatedBy?: string | undefined;
  creationDateTime?: string | undefined;
  endDateTime?: string | undefined;
  status?: string | undefined;
  participatingServers?: ParticipatingServer[] | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export type JobsList = Job[];
export interface DescribeJobsResponse {
  items?: Job[] | undefined;
  nextToken?: string | undefined;
}
export type LaunchConfigurationTemplateIDs = string[];
export interface DescribeLaunchConfigurationTemplatesRequest {
  launchConfigurationTemplateIDs?: string[] | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type LaunchConfigurationTemplates = LaunchConfigurationTemplate[];
export interface DescribeLaunchConfigurationTemplatesResponse {
  items?: LaunchConfigurationTemplate[] | undefined;
  nextToken?: string | undefined;
}
export type ReplicationConfigurationTemplateIDs = string[];
export interface DescribeReplicationConfigurationTemplatesRequest {
  replicationConfigurationTemplateIDs?: string[] | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type ReplicationConfigurationTemplates = ReplicationConfigurationTemplate[];
export interface DescribeReplicationConfigurationTemplatesResponse {
  items?: ReplicationConfigurationTemplate[] | undefined;
  nextToken?: string | undefined;
}
export type DescribeSourceServersRequestFiltersIDs = string[];
export type ReplicationTypes = string[];
export type LifeCycleStates = string[];
export type DescribeSourceServersRequestApplicationIDs = string[];
export interface DescribeSourceServersRequestFilters {
  sourceServerIDs?: string[] | undefined;
  isArchived?: boolean | undefined;
  replicationTypes?: string[] | undefined;
  lifeCycleStates?: string[] | undefined;
  applicationIDs?: string[] | undefined;
}
export interface DescribeSourceServersRequest {
  filters?: DescribeSourceServersRequestFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  accountID?: string | undefined;
}
export type SourceServersList = SourceServer[];
export interface DescribeSourceServersResponse {
  items?: SourceServer[] | undefined;
  nextToken?: string | undefined;
}
export interface DescribeVcenterClientsRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface VcenterClient {
  vcenterClientID?: string | undefined;
  arn?: string | undefined;
  hostname?: string | undefined;
  vcenterUUID?: string | undefined;
  datacenterName?: string | undefined;
  lastSeenDatetime?: string | undefined;
  sourceServerTags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export type VcenterClientList = VcenterClient[];
export interface DescribeVcenterClientsResponse {
  items?: VcenterClient[] | undefined;
  nextToken?: string | undefined;
}
export interface DisassociateApplicationsRequest {
  waveID: string;
  applicationIDs: string[];
  accountID?: string | undefined;
}
export interface DisassociateApplicationsResponse {}
export type DisassociateSourceServersRequestSourceServerIDs = string[];
export interface DisassociateSourceServersRequest {
  applicationID: string;
  sourceServerIDs: string[];
  accountID?: string | undefined;
}
export interface DisassociateSourceServersResponse {}
export interface DisconnectFromServiceRequest {
  sourceServerID: string;
  accountID?: string | undefined;
}
export interface FinalizeCutoverRequest {
  sourceServerID: string;
  accountID?: string | undefined;
}
export interface GetLaunchConfigurationRequest {
  sourceServerID: string;
  accountID?: string | undefined;
}
export type SmallBoundedString = string;
export interface LaunchConfiguration {
  sourceServerID?: string | undefined;
  name?: string | undefined;
  ec2LaunchTemplateID?: string | undefined;
  launchDisposition?: string | undefined;
  targetInstanceTypeRightSizingMethod?: string | undefined;
  copyPrivateIp?: boolean | undefined;
  copyTags?: boolean | undefined;
  licensing?: Licensing | undefined;
  bootMode?: string | undefined;
  postLaunchActions?: PostLaunchActions | undefined;
  enableMapAutoTagging?: boolean | undefined;
  mapAutoTaggingMpeID?: string | undefined;
  mapAutoTaggingKey?: string | undefined;
}
export interface GetLaunchConfigurationDefaultsRequest {
  sourceServerID: string;
  accountID?: string | undefined;
}
export type DeleteOnTermination = string;
export interface SourceServerVolumeConfiguration {
  volumeType?: string | undefined;
  iops?: number | undefined;
  throughput?: number | undefined;
  volumeInitializationRate?: number | undefined;
  deleteOnTermination?: string | undefined;
}
export interface GetLaunchConfigurationDefaultsResponse {
  sourceServerID?: string | undefined;
  smallVolumeMaxSize?: number | undefined;
  smallVolumeConfiguration?: SourceServerVolumeConfiguration | undefined;
  largeVolumeConfiguration?: SourceServerVolumeConfiguration | undefined;
}
export interface GetNetworkMigrationDefinitionRequest {
  networkMigrationDefinitionID: string;
}
export type NetworkMigrationExecutionID = string;
export type SegmentID = string;
export type ConstructID = string;
export interface GetNetworkMigrationMapperSegmentConstructRequest {
  networkMigrationDefinitionID: string;
  networkMigrationExecutionID: string;
  segmentID: string;
  constructID: string;
}
export type NetworkMigrationMapperSegmentConstructType = string;
export type SegmentConstructName = string;
export type SegmentConstructDescription = string;
export type LogicalID = string;
export type ConstructPropertyKey = string;
export type MarshalledResourceDefinition = string;
export type ConstructProperties = { [key: string]: string | undefined };
export type EnrichedPropertyKey = string;
export type EnrichedProperties = { [key: string]: any | undefined };
export type CidrBlock = string;
export type AssociationCidrList = string[];
export type VmUUID = string;
export type AssociationVmUUIDList = string[];
export type AssociationUserProvidedID = string;
export type AssociationUserProvidedIDList = string[];
export interface SecurityGroupAssociations {
  cidrs?: string[] | undefined;
  vmUUIDs?: string[] | undefined;
  userProvidedIDs?: string[] | undefined;
}
export interface SecurityGroupConfiguration {
  associations?: SecurityGroupAssociations | undefined;
}
export interface SecurityGroupRuleConfiguration {
  enableReferencing?: boolean | undefined;
}
export type OperationConfigurationUnion =
  | { securityGroup: SecurityGroupConfiguration; securityGroupRule?: undefined }
  | { securityGroup?: undefined; securityGroupRule: SecurityGroupRuleConfiguration };
export type AvailabilityZoneID = string;
export interface SubnetConfiguration {
  availabilityZoneID?: string | undefined;
}
export interface ResourceConfiguration {
  subnet?: SubnetConfiguration | undefined;
}
export interface NetworkMigrationMapperSegmentConstruct {
  constructID?: string | undefined;
  constructType?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  logicalID?: string | undefined;
  excluded?: boolean | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  properties?: { [key: string]: string | undefined } | undefined;
  enrichedProperties?: { [key: string]: any | undefined } | undefined;
  configuration?: OperationConfigurationUnion | undefined;
  resourceConfiguration?: ResourceConfiguration | undefined;
}
export interface GetNetworkMigrationMapperSegmentConstructResponse {
  construct?: NetworkMigrationMapperSegmentConstruct | undefined;
}
export interface GetReplicationConfigurationRequest {
  sourceServerID: string;
  accountID?: string | undefined;
}
export type ReplicationConfigurationReplicatedDiskStagingDiskType = string;
export interface ReplicationConfigurationReplicatedDisk {
  deviceName?: string | undefined;
  isBootDisk?: boolean | undefined;
  stagingDiskType?: string | undefined;
  iops?: number | undefined;
  throughput?: number | undefined;
}
export type ReplicationConfigurationReplicatedDisks = ReplicationConfigurationReplicatedDisk[];
export interface ReplicationConfiguration {
  sourceServerID?: string | undefined;
  name?: string | undefined;
  stagingAreaSubnetId?: string | undefined;
  associateDefaultSecurityGroup?: boolean | undefined;
  replicationServersSecurityGroupsIDs?: string[] | undefined;
  replicationServerInstanceType?: string | undefined;
  useDedicatedReplicationServer?: boolean | undefined;
  defaultLargeStagingDiskType?: string | undefined;
  replicatedDisks?: ReplicationConfigurationReplicatedDisk[] | undefined;
  ebsEncryption?: string | undefined;
  ebsEncryptionKeyArn?: string | undefined;
  bandwidthThrottling?: number | undefined;
  dataPlaneRouting?: string | undefined;
  createPublicIP?: boolean | undefined;
  stagingAreaTags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  useFipsEndpoint?: boolean | undefined;
  internetProtocol?: string | undefined;
  storeSnapshotOnLocalZone?: boolean | undefined;
  outpostSnapshotLocation?: string | undefined;
  storageConfiguration?: StorageConfiguration | undefined;
}
export interface InitializeServiceRequest {}
export interface InitializeServiceResponse {}
export type ApplicationIDsFilter = string[];
export type WaveIDsFilter = string[];
export interface ListApplicationsRequestFilters {
  applicationIDs?: string[] | undefined;
  isArchived?: boolean | undefined;
  waveIDs?: string[] | undefined;
}
export interface ListApplicationsRequest {
  filters?: ListApplicationsRequestFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  accountID?: string | undefined;
}
export type ApplicationsList = Application[];
export interface ListApplicationsResponse {
  items?: Application[] | undefined;
  nextToken?: string | undefined;
}
export type ConnectorIDsFilter = string[];
export interface ListConnectorsRequestFilters {
  connectorIDs?: string[] | undefined;
}
export interface ListConnectorsRequest {
  filters?: ListConnectorsRequestFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type ConnectorsList = Connector[];
export interface ListConnectorsResponse {
  items?: Connector[] | undefined;
  nextToken?: string | undefined;
}
export type ExportID = string;
export interface ListExportErrorsRequest {
  exportID: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ExportErrorData {
  rawError?: string | undefined;
}
export interface ExportTaskError {
  errorDateTime?: string | undefined;
  errorData?: ExportErrorData | undefined;
}
export type ExportErrors = ExportTaskError[];
export interface ListExportErrorsResponse {
  items?: ExportTaskError[] | undefined;
  nextToken?: string | undefined;
}
export type ListExportsRequestFiltersExportIDs = string[];
export interface ListExportsRequestFilters {
  exportIDs?: string[] | undefined;
}
export interface ListExportsRequest {
  filters?: ListExportsRequestFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type S3Key = string;
export type ExportStatus = string;
export interface ExportTaskSummary {
  serversCount?: number | undefined;
  applicationsCount?: number | undefined;
  wavesCount?: number | undefined;
}
export interface ExportTask {
  exportID?: string | undefined;
  arn?: string | undefined;
  s3Bucket?: string | undefined;
  s3Key?: string | undefined;
  s3BucketOwner?: string | undefined;
  creationDateTime?: string | undefined;
  endDateTime?: string | undefined;
  status?: string | undefined;
  progressPercentage?: number | undefined;
  summary?: ExportTaskSummary | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export type ExportsList = ExportTask[];
export interface ListExportsResponse {
  items?: ExportTask[] | undefined;
  nextToken?: string | undefined;
}
export type ImportID = string;
export interface ListImportErrorsRequest {
  importID: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type ImportErrorType = string;
export interface ImportErrorData {
  sourceServerID?: string | undefined;
  applicationID?: string | undefined;
  waveID?: string | undefined;
  ec2LaunchTemplateID?: string | undefined;
  rowNumber?: number | undefined;
  rawError?: string | undefined;
  accountID?: string | undefined;
}
export interface ImportTaskError {
  errorDateTime?: string | undefined;
  errorType?: string | undefined;
  errorData?: ImportErrorData | undefined;
}
export type ImportErrors = ImportTaskError[];
export interface ListImportErrorsResponse {
  items?: ImportTaskError[] | undefined;
  nextToken?: string | undefined;
}
export type ImportFileEnrichmentJobID = string;
export type ImportFileEnrichmentsIDsFilter = string[];
export interface ListImportFileEnrichmentsFilters {
  jobIDs?: string[] | undefined;
}
export interface ListImportFileEnrichmentsRequest {
  filters?: ListImportFileEnrichmentsFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type ImportFileEnrichmentStatus = string;
export type EncryptionAlgorithm = string;
export type Hash = string;
export interface Checksum {
  encryptionAlgorithm?: string | undefined;
  hash?: string | undefined;
}
export interface EnrichmentTargetS3Configuration {
  s3Bucket: string;
  s3BucketOwner: string;
  s3Key: string;
}
export interface ImportFileEnrichment {
  jobID?: string | undefined;
  createdAt?: Date | undefined;
  endedAt?: Date | undefined;
  status?: string | undefined;
  statusDetails?: string | undefined;
  checksum?: Checksum | undefined;
  s3BucketTarget?: EnrichmentTargetS3Configuration | undefined;
}
export type ImportFileEnrichmentsList = ImportFileEnrichment[];
export interface ListImportFileEnrichmentsResponse {
  items?: ImportFileEnrichment[] | undefined;
  nextToken?: string | undefined;
}
export type ImportIDsFilter = string[];
export interface ListImportsRequestFilters {
  importIDs?: string[] | undefined;
}
export interface ListImportsRequest {
  filters?: ListImportsRequestFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface S3BucketSource {
  s3Bucket: string;
  s3Key: string;
  s3BucketOwner?: string | undefined;
}
export type ImportStatus = string;
export interface ImportTaskSummaryWaves {
  createdCount?: number | undefined;
  modifiedCount?: number | undefined;
}
export interface ImportTaskSummaryApplications {
  createdCount?: number | undefined;
  modifiedCount?: number | undefined;
}
export interface ImportTaskSummaryServers {
  createdCount?: number | undefined;
  modifiedCount?: number | undefined;
}
export interface ImportTaskSummary {
  waves?: ImportTaskSummaryWaves | undefined;
  applications?: ImportTaskSummaryApplications | undefined;
  servers?: ImportTaskSummaryServers | undefined;
}
export interface ImportTask {
  importID?: string | undefined;
  arn?: string | undefined;
  s3BucketSource?: S3BucketSource | undefined;
  creationDateTime?: string | undefined;
  endDateTime?: string | undefined;
  status?: string | undefined;
  progressPercentage?: number | undefined;
  summary?: ImportTaskSummary | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export type ImportList = ImportTask[];
export interface ListImportsResponse {
  items?: ImportTask[] | undefined;
  nextToken?: string | undefined;
}
export interface ListManagedAccountsRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ManagedAccount {
  accountId?: string | undefined;
}
export type ManagedAccounts = ManagedAccount[];
export interface ListManagedAccountsResponse {
  items: ManagedAccount[];
  nextToken?: string | undefined;
}
export type NetworkMigrationJobID = string;
export type ListNetworkMigrationAnalysesIDsFilter = string[];
export interface ListNetworkMigrationAnalysesFilters {
  jobIDs?: string[] | undefined;
}
export interface ListNetworkMigrationAnalysesRequest {
  networkMigrationExecutionID: string;
  networkMigrationDefinitionID: string;
  filters?: ListNetworkMigrationAnalysesFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type NetworkMigrationJobStatus = string;
export interface NetworkMigrationAnalysisJobDetails {
  jobID?: string | undefined;
  networkMigrationExecutionID?: string | undefined;
  networkMigrationDefinitionID?: string | undefined;
  createdAt?: Date | undefined;
  endedAt?: Date | undefined;
  status?: string | undefined;
  statusDetails?: string | undefined;
}
export type NetworkMigrationAnalysesList = NetworkMigrationAnalysisJobDetails[];
export interface ListNetworkMigrationAnalysesResponse {
  items?: NetworkMigrationAnalysisJobDetails[] | undefined;
  nextToken?: string | undefined;
}
export type VpcID = string;
export type VpcIDsFilter = string[];
export interface ListNetworkMigrationAnalysisResultsFilters {
  vpcIDs?: string[] | undefined;
}
export interface ListNetworkMigrationAnalysisResultsRequest {
  networkMigrationExecutionID: string;
  networkMigrationDefinitionID: string;
  filters?: ListNetworkMigrationAnalysisResultsFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type AnalyzerType = string;
export interface NetworkMigrationAnalysisResultSource {
  vpcID?: string | undefined;
  subnetID?: string | undefined;
}
export interface NetworkMigrationAnalysisResultTarget {
  vpcID?: string | undefined;
  subnetID?: string | undefined;
}
export type NetworkMigrationAnalysisResultStatus = string;
export interface NetworkMigrationAnalysisResult {
  jobID?: string | undefined;
  networkMigrationExecutionID?: string | undefined;
  networkMigrationDefinitionID?: string | undefined;
  analyzerType?: string | undefined;
  source?: NetworkMigrationAnalysisResultSource | undefined;
  target?: NetworkMigrationAnalysisResultTarget | undefined;
  status?: string | undefined;
  analysisResult?: string | undefined;
}
export type NetworkMigrationAnalysisResultsList = NetworkMigrationAnalysisResult[];
export interface ListNetworkMigrationAnalysisResultsResponse {
  items?: NetworkMigrationAnalysisResult[] | undefined;
  nextToken?: string | undefined;
}
export type ListNetworkMigrationCodeGenerationsIDsFilter = string[];
export interface ListNetworkMigrationCodeGenerationsFilters {
  jobIDs?: string[] | undefined;
}
export interface ListNetworkMigrationCodeGenerationsRequest {
  networkMigrationExecutionID: string;
  networkMigrationDefinitionID: string;
  filters?: ListNetworkMigrationCodeGenerationsFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type CodeGenerationOutputFormatType = string;
export type CodeGenerationOutputFormatStatus = string;
export interface CodeGenerationOutputFormatStatusDetails {
  status?: string | undefined;
  statusDetailList?: string | undefined;
}
export type CodeGenerationOutputFormatStatusDetailsMap = {
  [key: string]: CodeGenerationOutputFormatStatusDetails | undefined;
};
export interface NetworkMigrationCodeGenerationJobDetails {
  jobID?: string | undefined;
  networkMigrationExecutionID?: string | undefined;
  networkMigrationDefinitionID?: string | undefined;
  createdAt?: Date | undefined;
  endedAt?: Date | undefined;
  status?: string | undefined;
  statusDetails?: string | undefined;
  codeGenerationOutputFormatStatusDetailsMap?:
    | { [key: string]: CodeGenerationOutputFormatStatusDetails | undefined }
    | undefined;
}
export type NetworkMigrationCodeGenerationsList = NetworkMigrationCodeGenerationJobDetails[];
export interface ListNetworkMigrationCodeGenerationsResponse {
  items?: NetworkMigrationCodeGenerationJobDetails[] | undefined;
  nextToken?: string | undefined;
}
export type ListNetworkMigrationCodeGenerationSegmentsIDsFilter = string[];
export interface ListNetworkMigrationCodeGenerationSegmentsFilters {
  segmentIDs?: string[] | undefined;
}
export interface ListNetworkMigrationCodeGenerationSegmentsRequest {
  networkMigrationExecutionID: string;
  networkMigrationDefinitionID: string;
  filters?: ListNetworkMigrationCodeGenerationSegmentsFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type NetworkMigrationCodeGenerationSegmentType = string;
export type NetworkMigrationCodeGenerationArtifactID = string;
export type NetworkMigrationCodeGenerationArtifactType = string;
export type NetworkMigrationCodeGenerationArtifactSubType = string;
export interface S3Configuration {
  s3Bucket?: string | undefined;
  s3BucketOwner?: string | undefined;
  s3Key?: string | undefined;
}
export interface NetworkMigrationCodeGenerationArtifact {
  artifactID?: string | undefined;
  artifactType?: string | undefined;
  artifactSubType?: string | undefined;
  logicalID?: string | undefined;
  outputS3Configuration?: S3Configuration | undefined;
  checksum?: Checksum | undefined;
  createdAt?: Date | undefined;
}
export type NetworkMigrationCodeGenerationArtifacts = NetworkMigrationCodeGenerationArtifact[];
export type ReferencedSegmentsList = string[];
export interface NetworkMigrationCodeGenerationSegment {
  jobID?: string | undefined;
  networkMigrationExecutionID?: string | undefined;
  networkMigrationDefinitionID?: string | undefined;
  segmentID?: string | undefined;
  segmentType?: string | undefined;
  logicalID?: string | undefined;
  mapperSegmentID?: string | undefined;
  artifacts?: NetworkMigrationCodeGenerationArtifact[] | undefined;
  referencedSegments?: string[] | undefined;
  createdAt?: Date | undefined;
}
export type NetworkMigrationCodeGenerationSegmentsList = NetworkMigrationCodeGenerationSegment[];
export interface ListNetworkMigrationCodeGenerationSegmentsResponse {
  items?: NetworkMigrationCodeGenerationSegment[] | undefined;
  nextToken?: string | undefined;
}
export type NetworkMigrationDefintionsIDsFilter = string[];
export interface ListNetworkMigrationDefinitionsRequestFilters {
  networkMigrationDefinitionIDs?: string[] | undefined;
}
export interface ListNetworkMigrationDefinitionsRequest {
  filters?: ListNetworkMigrationDefinitionsRequestFilters | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface NetworkMigrationDefinitionSummary {
  networkMigrationDefinitionID?: string | undefined;
  name?: string | undefined;
  sourceEnvironment?: string | undefined;
  arn?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  scopeTags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  definitionType?: string | undefined;
}
export type NetworkMigrationDefinitionSummariesList = NetworkMigrationDefinitionSummary[];
export interface ListNetworkMigrationDefinitionsResponse {
  items?: NetworkMigrationDefinitionSummary[] | undefined;
  nextToken?: string | undefined;
}
export interface ListNetworkMigrationDeployedStacksRequest {
  networkMigrationExecutionID: string;
  networkMigrationDefinitionID: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type NetworkMigrationDeployedStackStatus = string;
export type PhysicalID = string;
export type NetworkMigrationFailedResourceStatus = string;
export interface NetworkMigrationFailedResourceDetails {
  logicalID?: string | undefined;
  status?: string | undefined;
  statusReason?: string | undefined;
}
export type NetworkMigrationFailedResourcesList = NetworkMigrationFailedResourceDetails[];
export interface NetworkMigrationDeployedStackDetails {
  status?: string | undefined;
  stackPhysicalID?: string | undefined;
  stackLogicalID?: string | undefined;
  segmentID?: string | undefined;
  targetAccount?: string | undefined;
  failedResources?: NetworkMigrationFailedResourceDetails[] | undefined;
}
export type NetworkMigrationDeployedStacksList = NetworkMigrationDeployedStackDetails[];
export interface ListNetworkMigrationDeployedStacksResponse {
  items?: NetworkMigrationDeployedStackDetails[] | undefined;
  nextToken?: string | undefined;
}
export type ListNetworkMigrationDeployerJobIDsFilters = string[];
export interface ListNetworkMigrationDeployerJobFilters {
  jobIDs?: string[] | undefined;
}
export interface ListNetworkMigrationDeploymentsRequest {
  networkMigrationExecutionID: string;
  networkMigrationDefinitionID: string;
  filters?: ListNetworkMigrationDeployerJobFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface NetworkMigrationDeployerJobDetails {
  jobID?: string | undefined;
  networkMigrationExecutionID?: string | undefined;
  networkMigrationDefinitionID?: string | undefined;
  createdAt?: Date | undefined;
  endedAt?: Date | undefined;
  status?: string | undefined;
  statusDetails?: string | undefined;
}
export type NetworkMigrationDeployerJobList = NetworkMigrationDeployerJobDetails[];
export interface ListNetworkMigrationDeployerJobResponse {
  items?: NetworkMigrationDeployerJobDetails[] | undefined;
  nextToken?: string | undefined;
}
export type NetworkMigrationExecutionIDsFilter = string[];
export type ExecutionStatus = string;
export type NetworkMigrationExecutionStatusesFilter = string[];
export interface ListNetworkMigrationExecutionRequestFilters {
  networkMigrationExecutionIDs?: string[] | undefined;
  networkMigrationExecutionStatuses?: string[] | undefined;
}
export interface ListNetworkMigrationExecutionsRequest {
  networkMigrationDefinitionID: string;
  filters?: ListNetworkMigrationExecutionRequestFilters | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type ExecutionStage = string;
export type ExecutionStageActivity = string;
export interface NetworkMigrationExecution {
  networkMigrationDefinitionID?: string | undefined;
  networkMigrationExecutionID?: string | undefined;
  status?: string | undefined;
  stage?: string | undefined;
  activity?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export type NetworkMigrationExecutionsList = NetworkMigrationExecution[];
export interface ListNetworkMigrationExecutionsResponse {
  items?: NetworkMigrationExecution[] | undefined;
  nextToken?: string | undefined;
}
export type InsightProducerID = string;
export type InsightType = string;
export type ListNetworkMigrationInsightsTypesFilter = string[];
export interface ListNetworkMigrationInsightsFilters {
  insightTypes?: string[] | undefined;
}
export interface ListNetworkMigrationInsightsRequest {
  networkMigrationDefinitionID: string;
  networkMigrationExecutionID?: string | undefined;
  producerID?: string | undefined;
  segmentID?: string | undefined;
  constructID?: string | undefined;
  filters?: ListNetworkMigrationInsightsFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type InsightProducerType = string;
export type InsightProducerName = string;
export type InsightID = string;
export type InsightLevel = string;
export type InsightMessageText = string;
export interface InsightMessage {
  code?: string | undefined;
  message?: string | undefined;
  topic?: string | undefined;
}
export interface NetworkMigrationInsight {
  networkMigrationDefinitionID?: string | undefined;
  networkMigrationExecutionID?: string | undefined;
  producerID?: string | undefined;
  producerType?: string | undefined;
  producerName?: string | undefined;
  segmentID?: string | undefined;
  constructID?: string | undefined;
  insightID?: string | undefined;
  insightLevel?: string | undefined;
  insightType?: string | undefined;
  insightMessage?: InsightMessage | undefined;
  createdAt?: Date | undefined;
}
export type NetworkMigrationInsightsList = NetworkMigrationInsight[];
export interface ListNetworkMigrationInsightsResponse {
  items?: NetworkMigrationInsight[] | undefined;
  nextToken?: string | undefined;
}
export type ListNetworkMigrationMapperSegmentConstructsIDsFilter = string[];
export type ListNetworkMigrationMapperSegmentConstructTypesFilter = string[];
export interface ListNetworkMigrationMapperSegmentConstructsFilters {
  constructIDs?: string[] | undefined;
  constructTypes?: string[] | undefined;
}
export interface ListNetworkMigrationMapperSegmentConstructsRequest {
  networkMigrationExecutionID: string;
  networkMigrationDefinitionID: string;
  segmentID: string;
  filters?: ListNetworkMigrationMapperSegmentConstructsFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  includeEnrichedProperties?: boolean | undefined;
  includeConfiguration?: boolean | undefined;
}
export type NetworkMigrationMapperSegmentConstructs = NetworkMigrationMapperSegmentConstruct[];
export interface ListNetworkMigrationMapperSegmentConstructsResponse {
  items?: NetworkMigrationMapperSegmentConstruct[] | undefined;
  nextToken?: string | undefined;
}
export type ListNetworkMigrationMapperSegmentsIDsFilter = string[];
export interface ListNetworkMigrationMapperSegmentsFilters {
  segmentIDs?: string[] | undefined;
}
export interface ListNetworkMigrationMapperSegmentsRequest {
  networkMigrationExecutionID: string;
  networkMigrationDefinitionID: string;
  filters?: ListNetworkMigrationMapperSegmentsFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type NetworkMigrationMapperSegmentType = string;
export type SegmentName = string;
export type SegmentDescription = string;
export interface NetworkMigrationMapperSegment {
  jobID?: string | undefined;
  networkMigrationExecutionID?: string | undefined;
  networkMigrationDefinitionID?: string | undefined;
  segmentID?: string | undefined;
  segmentType?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  logicalID?: string | undefined;
  checksum?: Checksum | undefined;
  outputS3Configuration?: S3Configuration | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  scopeTags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  targetAccount?: string | undefined;
  referencedSegments?: string[] | undefined;
}
export type NetworkMigrationMapperSegmentsList = NetworkMigrationMapperSegment[];
export interface ListNetworkMigrationMapperSegmentsResponse {
  items?: NetworkMigrationMapperSegment[] | undefined;
  nextToken?: string | undefined;
}
export type ListNetworkMigrationMappingsIDsFilter = string[];
export interface ListNetworkMigrationMappingsFilters {
  jobIDs?: string[] | undefined;
}
export interface ListNetworkMigrationMappingsRequest {
  networkMigrationExecutionID: string;
  networkMigrationDefinitionID: string;
  filters?: ListNetworkMigrationMappingsFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface NetworkMigrationMappingJobDetails {
  jobID?: string | undefined;
  networkMigrationExecutionID?: string | undefined;
  networkMigrationDefinitionID?: string | undefined;
  createdAt?: Date | undefined;
  endedAt?: Date | undefined;
  status?: string | undefined;
  statusDetails?: string | undefined;
}
export type NetworkMigrationMappingsList = NetworkMigrationMappingJobDetails[];
export interface ListNetworkMigrationMappingsResponse {
  items?: NetworkMigrationMappingJobDetails[] | undefined;
  nextToken?: string | undefined;
}
export type ListNetworkMigrationMappingUpdatesIDsFilter = string[];
export interface ListNetworkMigrationMappingUpdatesFilters {
  jobIDs?: string[] | undefined;
}
export interface ListNetworkMigrationMappingUpdatesRequest {
  networkMigrationExecutionID: string;
  networkMigrationDefinitionID: string;
  filters?: ListNetworkMigrationMappingUpdatesFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface NetworkMigrationMappingUpdateJobDetails {
  jobID?: string | undefined;
  networkMigrationExecutionID?: string | undefined;
  networkMigrationDefinitionID?: string | undefined;
  createdAt?: Date | undefined;
  endedAt?: Date | undefined;
  status?: string | undefined;
  statusDetails?: string | undefined;
}
export type NetworkMigrationMappingUpdatesList = NetworkMigrationMappingUpdateJobDetails[];
export interface ListNetworkMigrationMappingUpdatesResponse {
  items?: NetworkMigrationMappingUpdateJobDetails[] | undefined;
  nextToken?: string | undefined;
}
export interface ListRemoteSourceActionInvocationResultsRequest {
  sourceServerID: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  accountID?: string | undefined;
}
export type RemoteSourceActionInvocationStatus = string;
export interface RemoteSourceActionInvocationResult {
  remoteSourceActionID?: string | undefined;
  connectorOwnerAccountID?: string | undefined;
  status?: string | undefined;
  startedAt?: Date | undefined;
  endedAt?: Date | undefined;
}
export type RemoteSourceActionInvocationResultsList = RemoteSourceActionInvocationResult[];
export interface ListRemoteSourceActionInvocationResultsResponse {
  items?: RemoteSourceActionInvocationResult[] | undefined;
  nextToken?: string | undefined;
}
export type RemoteSourceActionJobID = string;
export type SourceServerArn = string;
export type SourceServerArnsFilter = string[];
export type RemoteSourceActionArn = string;
export type RemoteSourceActionArnsFilter = string[];
export type RemoteSourceActionInvocationStatusesFilter = string[];
export interface ListRemoteSourceActionInvocationsRequestFilters {
  sourceServerArns?: string[] | undefined;
  remoteSourceActionArns?: string[] | undefined;
  statuses?: string[] | undefined;
}
export interface ListRemoteSourceActionInvocationsRequest {
  remoteSourceActionJobID: string;
  filters?: ListRemoteSourceActionInvocationsRequestFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  accountID?: string | undefined;
}
export type SsmCommandInvocationID = string;
export interface RemoteSourceActionInvocation {
  sourceServerArn?: string | undefined;
  remoteSourceActionArn?: string | undefined;
  ssmCommandInvocationID?: string | undefined;
  status?: string | undefined;
  startedAt?: Date | undefined;
  endedAt?: Date | undefined;
}
export type RemoteSourceActionInvocationsList = RemoteSourceActionInvocation[];
export interface ListRemoteSourceActionInvocationsResponse {
  items?: RemoteSourceActionInvocation[] | undefined;
  nextToken?: string | undefined;
}
export type RemoteSourceActionJobIDsFilter = string[];
export interface ListRemoteSourceActionJobsRequestFilters {
  remoteSourceActionJobIDs?: string[] | undefined;
}
export interface ListRemoteSourceActionJobsRequest {
  filters?: ListRemoteSourceActionJobsRequestFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  accountID?: string | undefined;
}
export type RemoteSourceActionJobStatus = string;
export type SourceServerArns = string[];
export type RemoteSourceActionArns = string[];
export interface RemoteSourceActionJob {
  remoteSourceActionJobID?: string | undefined;
  arn?: string | undefined;
  status?: string | undefined;
  sourceServerArns?: string[] | undefined;
  remoteSourceActionArns?: string[] | undefined;
  connectorArn?: string | undefined;
  startedAt?: Date | undefined;
  endedAt?: Date | undefined;
  statusReason?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export type RemoteSourceActionJobsList = RemoteSourceActionJob[];
export interface ListRemoteSourceActionJobsResponse {
  items?: RemoteSourceActionJob[] | undefined;
  nextToken?: string | undefined;
}
export type RemoteSourceActionIDsFilter = string[];
export interface ListRemoteSourceActionsRequestFilters {
  remoteSourceActionIDs?: string[] | undefined;
}
export interface ListRemoteSourceActionsRequest {
  filters?: ListRemoteSourceActionsRequestFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  accountID?: string | undefined;
}
export interface RemoteSourceAction {
  remoteSourceActionID?: string | undefined;
  arn?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  ssmParameterName?: string | undefined;
  timeoutSeconds?: number | undefined;
  operatingSystem?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export type RemoteSourceActionsList = RemoteSourceAction[];
export interface ListRemoteSourceActionsResponse {
  items?: RemoteSourceAction[] | undefined;
  nextToken?: string | undefined;
}
export type ActionID = string;
export type ActionIDs = string[];
export interface SourceServerActionsRequestFilters {
  actionIDs?: string[] | undefined;
}
export interface ListSourceServerActionsRequest {
  sourceServerID: string;
  filters?: SourceServerActionsRequestFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  accountID?: string | undefined;
}
export type ActionName = string;
export type OrderType = number;
export type DocumentVersion = string;
export type ActionDescription = string;
export type ActionCategory = string;
export interface SourceServerActionDocument {
  actionID?: string | undefined;
  actionName?: string | undefined;
  documentIdentifier?: string | undefined;
  order?: number | undefined;
  documentVersion?: string | undefined;
  active?: boolean | undefined;
  timeoutSeconds?: number | undefined;
  mustSucceedForCutover?: boolean | undefined;
  parameters?: { [key: string]: SsmParameterStoreParameter[] | undefined } | undefined;
  externalParameters?: { [key: string]: SsmExternalParameter | undefined } | undefined;
  description?: string | undefined;
  category?: string | undefined;
}
export type SourceServerActionDocuments = SourceServerActionDocument[];
export interface ListSourceServerActionsResponse {
  items?: SourceServerActionDocument[] | undefined;
  nextToken?: string | undefined;
}
export interface ListTagsForResourceRequest {
  resourceArn: string;
}
export interface ListTagsForResourceResponse {
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export interface TemplateActionsRequestFilters {
  actionIDs?: string[] | undefined;
}
export interface ListTemplateActionsRequest {
  launchConfigurationTemplateID: string;
  filters?: TemplateActionsRequestFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface TemplateActionDocument {
  actionID?: string | undefined;
  actionName?: string | undefined;
  documentIdentifier?: string | undefined;
  order?: number | undefined;
  documentVersion?: string | undefined;
  active?: boolean | undefined;
  timeoutSeconds?: number | undefined;
  mustSucceedForCutover?: boolean | undefined;
  parameters?: { [key: string]: SsmParameterStoreParameter[] | undefined } | undefined;
  operatingSystem?: string | undefined;
  externalParameters?: { [key: string]: SsmExternalParameter | undefined } | undefined;
  description?: string | undefined;
  category?: string | undefined;
}
export type TemplateActionDocuments = TemplateActionDocument[];
export interface ListTemplateActionsResponse {
  items?: TemplateActionDocument[] | undefined;
  nextToken?: string | undefined;
}
export interface ListWavesRequestFilters {
  waveIDs?: string[] | undefined;
  isArchived?: boolean | undefined;
}
export interface ListWavesRequest {
  filters?: ListWavesRequestFilters | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  accountID?: string | undefined;
}
export type WavesList = Wave[];
export interface ListWavesResponse {
  items?: Wave[] | undefined;
  nextToken?: string | undefined;
}
export interface MarkAsArchivedRequest {
  sourceServerID: string;
  accountID?: string | undefined;
}
export interface PauseReplicationRequest {
  sourceServerID: string;
  accountID?: string | undefined;
}
export interface PutSourceServerActionRequest {
  sourceServerID: string;
  actionName: string;
  documentIdentifier: string;
  order: number;
  actionID: string;
  documentVersion?: string | undefined;
  active?: boolean | undefined;
  timeoutSeconds?: number | undefined;
  mustSucceedForCutover?: boolean | undefined;
  parameters?: { [key: string]: SsmParameterStoreParameter[] | undefined } | undefined;
  externalParameters?: { [key: string]: SsmExternalParameter | undefined } | undefined;
  description?: string | undefined;
  category?: string | undefined;
  accountID?: string | undefined;
}
export interface PutTemplateActionRequest {
  launchConfigurationTemplateID: string;
  actionName: string;
  documentIdentifier: string;
  order: number;
  actionID: string;
  documentVersion?: string | undefined;
  active?: boolean | undefined;
  timeoutSeconds?: number | undefined;
  mustSucceedForCutover?: boolean | undefined;
  parameters?: { [key: string]: SsmParameterStoreParameter[] | undefined } | undefined;
  operatingSystem?: string | undefined;
  externalParameters?: { [key: string]: SsmExternalParameter | undefined } | undefined;
  description?: string | undefined;
  category?: string | undefined;
}
export interface RemoveSourceServerActionRequest {
  sourceServerID: string;
  actionID: string;
  accountID?: string | undefined;
}
export interface RemoveSourceServerActionResponse {}
export interface RemoveTemplateActionRequest {
  launchConfigurationTemplateID: string;
  actionID: string;
}
export interface RemoveTemplateActionResponse {}
export interface ResumeReplicationRequest {
  sourceServerID: string;
  accountID?: string | undefined;
}
export interface RetryDataReplicationRequest {
  sourceServerID: string;
  accountID?: string | undefined;
}
export type StartCutoverRequestSourceServerIDs = string[];
export interface StartCutoverRequest {
  sourceServerIDs: string[];
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  accountID?: string | undefined;
}
export interface StartCutoverResponse {
  job?: Job | undefined;
}
export interface StartExportRequest {
  s3Bucket: string;
  s3Key: string;
  s3BucketOwner?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export interface StartExportResponse {
  exportTask?: ExportTask | undefined;
}
export interface StartImportRequest {
  clientToken?: string | undefined;
  s3BucketSource: S3BucketSource;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export interface StartImportResponse {
  importTask?: ImportTask | undefined;
}
export interface EnrichmentSourceS3Configuration {
  s3Bucket: string;
  s3BucketOwner: string;
  s3Key: string;
}
export type IpAssignmentStrategy = string;
export interface StartImportFileEnrichmentRequest {
  clientToken?: string | undefined;
  s3BucketSource: EnrichmentSourceS3Configuration;
  s3BucketTarget: EnrichmentTargetS3Configuration;
  ipAssignmentStrategy?: string | undefined;
}
export interface StartImportFileEnrichmentResponse {
  jobID?: string | undefined;
}
export interface StartNetworkMigrationAnalysisRequest {
  networkMigrationExecutionID: string;
  networkMigrationDefinitionID: string;
}
export interface StartNetworkMigrationAnalysisResponse {
  jobID?: string | undefined;
}
export type CodeGenerationOutputFormatTypes = string[];
export interface StartNetworkMigrationCodeGenerationRequest {
  networkMigrationExecutionID: string;
  networkMigrationDefinitionID: string;
  codeGenerationOutputFormatTypes?: string[] | undefined;
}
export interface StartNetworkMigrationCodeGenerationResponse {
  jobID?: string | undefined;
}
export interface StartNetworkMigrationDeploymentRequest {
  networkMigrationExecutionID: string;
  networkMigrationDefinitionID: string;
}
export interface StartNetworkMigrationDeployerJobResponse {
  jobID?: string | undefined;
}
export type SecurityGroupMappingStrategy = string;
export interface StartNetworkMigrationMappingRequest {
  networkMigrationExecutionID: string;
  networkMigrationDefinitionID: string;
  securityGroupMappingStrategy?: string | undefined;
}
export interface StartNetworkMigrationMappingResponse {
  jobID?: string | undefined;
}
export type ConstructLogicalID = string;
export interface MergeConstruct {
  segmentID?: string | undefined;
  constructID?: string | undefined;
}
export type MergeConstructs = MergeConstruct[];
export interface MergeOperation {
  mergeConstructs?: MergeConstruct[] | undefined;
}
export interface SplitConstruct {
  cidrBlock?: string | undefined;
}
export type SplitConstructs = SplitConstruct[];
export interface SplitOperation {
  splitConstructs?: SplitConstruct[] | undefined;
}
export interface DeleteOperation {}
export interface UpdateOperation {
  name?: string | undefined;
  excluded?: boolean | undefined;
  properties?: { [key: string]: string | undefined } | undefined;
}
export type PropertiesToDelete = string[];
export interface UpdateOperationV2 {
  name?: string | undefined;
  excluded?: boolean | undefined;
  properties?: { [key: string]: any | undefined } | undefined;
  propertiesToDelete?: string[] | undefined;
  configuration?: OperationConfigurationUnion | undefined;
}
export interface CreateOperation {
  name?: string | undefined;
  excluded?: boolean | undefined;
  properties?: { [key: string]: any | undefined } | undefined;
  configuration?: OperationConfigurationUnion | undefined;
}
export type OperationUnion =
  | {
      merge: MergeOperation;
      split?: undefined;
      delete?: undefined;
      update?: undefined;
      updateV2?: undefined;
      create?: undefined;
    }
  | {
      merge?: undefined;
      split: SplitOperation;
      delete?: undefined;
      update?: undefined;
      updateV2?: undefined;
      create?: undefined;
    }
  | {
      merge?: undefined;
      split?: undefined;
      delete: DeleteOperation;
      update?: undefined;
      updateV2?: undefined;
      create?: undefined;
    }
  | {
      merge?: undefined;
      split?: undefined;
      delete?: undefined;
      update: UpdateOperation;
      updateV2?: undefined;
      create?: undefined;
    }
  | {
      merge?: undefined;
      split?: undefined;
      delete?: undefined;
      update?: undefined;
      updateV2: UpdateOperationV2;
      create?: undefined;
    }
  | {
      merge?: undefined;
      split?: undefined;
      delete?: undefined;
      update?: undefined;
      updateV2?: undefined;
      create: CreateOperation;
    };
export interface StartNetworkMigrationMappingUpdateConstruct {
  segmentID?: string | undefined;
  segmentLogicalID?: string | undefined;
  constructID?: string | undefined;
  constructType: string;
  constructLogicalID?: string | undefined;
  operation?: OperationUnion | undefined;
}
export type StartNetworkMigrationMappingUpdateConstructs =
  StartNetworkMigrationMappingUpdateConstruct[];
export type SegmentLogicalID = string;
export interface SegmentCreateOperation {
  name: string;
  description?: string | undefined;
  targetAccount?: string | undefined;
  scopeTags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export interface SegmentUpdateOperation {
  name?: string | undefined;
  description?: string | undefined;
  targetAccount?: string | undefined;
  scopeTags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export interface SegmentDeleteOperation {}
export type SegmentOperation =
  | { create: SegmentCreateOperation; update?: undefined; delete?: undefined }
  | { create?: undefined; update: SegmentUpdateOperation; delete?: undefined }
  | { create?: undefined; update?: undefined; delete: SegmentDeleteOperation };
export interface StartNetworkMigrationMappingUpdateSegment {
  segmentID?: string | undefined;
  segmentLogicalID?: string | undefined;
  operation?: SegmentOperation | undefined;
  targetAccount?: string | undefined;
  scopeTags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export type StartNetworkMigrationMappingUpdateSegments =
  StartNetworkMigrationMappingUpdateSegment[];
export interface StartNetworkMigrationMappingUpdateRequest {
  networkMigrationExecutionID: string;
  networkMigrationDefinitionID: string;
  constructs?: StartNetworkMigrationMappingUpdateConstruct[] | undefined;
  segments?: StartNetworkMigrationMappingUpdateSegment[] | undefined;
}
export interface StartNetworkMigrationMappingUpdateResponse {
  jobID?: string | undefined;
}
export interface StartRemoteSourceActionJobRequest {
  remoteSourceActionArns: string[];
  connectorArn: string;
  sourceServerArns: string[];
  clientToken?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  accountID?: string | undefined;
}
export interface StartRemoteSourceActionJobResponse {
  remoteSourceActionJob?: RemoteSourceActionJob | undefined;
}
export interface StartReplicationRequest {
  sourceServerID: string;
  accountID?: string | undefined;
}
export type StartTestRequestSourceServerIDs = string[];
export interface StartTestRequest {
  sourceServerIDs: string[];
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  accountID?: string | undefined;
}
export interface StartTestResponse {
  job?: Job | undefined;
}
export interface StopReplicationRequest {
  sourceServerID: string;
  accountID?: string | undefined;
}
export interface TagResourceRequest {
  resourceArn: string;
  tags: { [key: string]: redacted.Redacted<string> | undefined };
}
export interface TagResourceResponse {}
export type TerminateTargetInstancesRequestSourceServerIDs = string[];
export interface TerminateTargetInstancesRequest {
  sourceServerIDs: string[];
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  accountID?: string | undefined;
}
export interface TerminateTargetInstancesResponse {
  job?: Job | undefined;
}
export interface UnarchiveApplicationRequest {
  applicationID: string;
  accountID?: string | undefined;
}
export interface UnarchiveWaveRequest {
  waveID: string;
  accountID?: string | undefined;
}
export type TagKeys = redacted.Redacted<string>[];
export interface UntagResourceRequest {
  resourceArn: string;
  tagKeys: redacted.Redacted<string>[];
}
export interface UntagResourceResponse {}
export interface UpdateApplicationRequest {
  applicationID: string;
  name?: string | undefined;
  description?: string | undefined;
  accountID?: string | undefined;
}
export interface UpdateConnectorRequest {
  connectorID: string;
  name?: string | undefined;
  ssmCommandConfig?: ConnectorSsmCommandConfig | undefined;
}
export interface UpdateLaunchConfigurationRequest {
  sourceServerID: string;
  name?: string | undefined;
  launchDisposition?: string | undefined;
  targetInstanceTypeRightSizingMethod?: string | undefined;
  copyPrivateIp?: boolean | undefined;
  copyTags?: boolean | undefined;
  licensing?: Licensing | undefined;
  bootMode?: string | undefined;
  postLaunchActions?: PostLaunchActions | undefined;
  enableMapAutoTagging?: boolean | undefined;
  mapAutoTaggingMpeID?: string | undefined;
  mapAutoTaggingKey?: string | undefined;
  accountID?: string | undefined;
}
export interface UpdateLaunchConfigurationDefaultsRequest {
  sourceServerID: string;
  accountID?: string | undefined;
  smallVolumeMaxSize?: number | undefined;
  smallVolumeConfiguration?: SourceServerVolumeConfiguration | undefined;
  largeVolumeConfiguration?: SourceServerVolumeConfiguration | undefined;
}
export interface UpdateLaunchConfigurationDefaultsResponse {
  sourceServerID?: string | undefined;
  smallVolumeMaxSize?: number | undefined;
  smallVolumeConfiguration?: SourceServerVolumeConfiguration | undefined;
  largeVolumeConfiguration?: SourceServerVolumeConfiguration | undefined;
}
export interface UpdateLaunchConfigurationTemplateRequest {
  launchConfigurationTemplateID: string;
  postLaunchActions?: PostLaunchActions | undefined;
  enableMapAutoTagging?: boolean | undefined;
  mapAutoTaggingMpeID?: string | undefined;
  mapAutoTaggingKey?: string | undefined;
  launchDisposition?: string | undefined;
  targetInstanceTypeRightSizingMethod?: string | undefined;
  copyPrivateIp?: boolean | undefined;
  associatePublicIpAddress?: boolean | undefined;
  copyTags?: boolean | undefined;
  licensing?: Licensing | undefined;
  bootMode?: string | undefined;
  smallVolumeMaxSize?: number | undefined;
  smallVolumeConf?: LaunchTemplateDiskConf | undefined;
  largeVolumeConf?: LaunchTemplateDiskConf | undefined;
  enableParametersEncryption?: boolean | undefined;
  parametersEncryptionKey?: string | undefined;
}
export interface TargetS3ConfigurationUpdate {
  s3Bucket?: string | undefined;
  s3BucketOwner?: string | undefined;
}
export interface TargetNetworkUpdate {
  topology?: string | undefined;
  inboundCidr?: string | undefined;
  outboundCidr?: string | undefined;
  inspectionCidr?: string | undefined;
}
export interface UpdateNetworkMigrationDefinitionRequest {
  networkMigrationDefinitionID: string;
  name?: string | undefined;
  description?: string | undefined;
  sourceConfigurations?: SourceConfiguration[] | undefined;
  targetS3Configuration?: TargetS3ConfigurationUpdate | undefined;
  targetNetwork?: TargetNetworkUpdate | undefined;
  targetDeployment?: string | undefined;
  vpcProvisioningStrategy?: string | undefined;
  cidrMappings?: CidrMapping[] | undefined;
  scopeTags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  definitionType?: string | undefined;
}
export interface UpdateNetworkMigrationMapperSegmentRequest {
  networkMigrationDefinitionID: string;
  networkMigrationExecutionID: string;
  segmentID: string;
  scopeTags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export interface UpdateRemoteSourceActionRequest {
  remoteSourceActionID: string;
  name?: string | undefined;
  description?: string | undefined;
  ssmParameterName?: string | undefined;
  timeoutSeconds?: number | undefined;
  operatingSystem?: string | undefined;
  accountID?: string | undefined;
}
export interface UpdateRemoteSourceActionResponse {
  remoteSourceActionID?: string | undefined;
  arn?: string | undefined;
  name?: string | undefined;
  description?: string | undefined;
  ssmParameterName?: string | undefined;
  timeoutSeconds?: number | undefined;
  operatingSystem?: string | undefined;
  tags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
}
export interface UpdateReplicationConfigurationRequest {
  sourceServerID: string;
  name?: string | undefined;
  stagingAreaSubnetId?: string | undefined;
  associateDefaultSecurityGroup?: boolean | undefined;
  replicationServersSecurityGroupsIDs?: string[] | undefined;
  replicationServerInstanceType?: string | undefined;
  useDedicatedReplicationServer?: boolean | undefined;
  defaultLargeStagingDiskType?: string | undefined;
  replicatedDisks?: ReplicationConfigurationReplicatedDisk[] | undefined;
  ebsEncryption?: string | undefined;
  ebsEncryptionKeyArn?: string | undefined;
  bandwidthThrottling?: number | undefined;
  dataPlaneRouting?: string | undefined;
  createPublicIP?: boolean | undefined;
  stagingAreaTags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  useFipsEndpoint?: boolean | undefined;
  accountID?: string | undefined;
  internetProtocol?: string | undefined;
  storeSnapshotOnLocalZone?: boolean | undefined;
  outpostSnapshotLocation?: string | undefined;
  storageConfiguration?: StorageConfiguration | undefined;
}
export interface UpdateReplicationConfigurationTemplateRequest {
  replicationConfigurationTemplateID: string;
  arn?: string | undefined;
  stagingAreaSubnetId?: string | undefined;
  associateDefaultSecurityGroup?: boolean | undefined;
  replicationServersSecurityGroupsIDs?: string[] | undefined;
  replicationServerInstanceType?: string | undefined;
  useDedicatedReplicationServer?: boolean | undefined;
  defaultLargeStagingDiskType?: string | undefined;
  ebsEncryption?: string | undefined;
  ebsEncryptionKeyArn?: string | undefined;
  bandwidthThrottling?: number | undefined;
  dataPlaneRouting?: string | undefined;
  createPublicIP?: boolean | undefined;
  stagingAreaTags?: { [key: string]: redacted.Redacted<string> | undefined } | undefined;
  useFipsEndpoint?: boolean | undefined;
  internetProtocol?: string | undefined;
  storeSnapshotOnLocalZone?: boolean | undefined;
  outpostSnapshotLocation?: string | undefined;
  storageConfiguration?: StorageConfiguration | undefined;
}
export type FqdnForActionFramework = string;
export interface UpdateSourceServerRequest {
  accountID?: string | undefined;
  sourceServerID: string;
  connectorAction?: SourceServerConnectorAction | undefined;
  userProvidedID?: string | undefined;
  fqdnForActionFramework?: string | undefined;
  platform?: string | undefined;
}
export interface UpdateSourceServerReplicationTypeRequest {
  sourceServerID: string;
  replicationType: string;
  accountID?: string | undefined;
}
export interface UpdateWaveRequest {
  waveID: string;
  name?: string | undefined;
  description?: string | undefined;
  accountID?: string | undefined;
}
export interface ErrorDetails {
  message?: string | undefined;
  code?: string | undefined;
  resourceId?: string | undefined;
  resourceType?: string | undefined;
}
export type ConflictExceptionErrors = ErrorDetails[];
export type ValidationExceptionReason = string;
export interface ValidationExceptionField {
  name?: string | undefined;
  message?: string | undefined;
}
export type ValidationExceptionFieldList = ValidationExceptionField[];
export type ArchiveApplicationError =
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Archive application.
 */
export const archiveApplication: API.OperationMethod<
  ArchiveApplicationRequest & RegionInput,
  Application,
  ArchiveApplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3744, __c117, 0) as any as S.Schema<ArchiveApplicationRequest>,
  output: __S(3777, __c118, 1) as any as S.Schema<Application>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    UninitializedAccountException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ArchiveApplication",
  telemetry: TELEMETRY,
  span: "ArchiveApplication",
}));

export type ArchiveWaveError =
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Archive wave.
 */
export const archiveWave: API.OperationMethod<
  ArchiveWaveRequest & RegionInput,
  Wave,
  ArchiveWaveError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4224, __c132, 0) as any as S.Schema<ArchiveWaveRequest>,
  output: __S(4257, __c133, 1) as any as S.Schema<Wave>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    UninitializedAccountException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ArchiveWave",
  telemetry: TELEMETRY,
  span: "ArchiveWave",
}));

export type AssociateApplicationsError =
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Associate applications to wave.
 */
export const associateApplications: API.OperationMethod<
  AssociateApplicationsRequest & RegionInput,
  AssociateApplicationsResponse,
  AssociateApplicationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c1, 0) as any as S.Schema<AssociateApplicationsRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<AssociateApplicationsResponse>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    UninitializedAccountException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateApplications",
  telemetry: TELEMETRY,
  span: "AssociateApplications",
}));

export type AssociateSourceServersError =
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Associate source servers to application.
 */
export const associateSourceServers: API.OperationMethod<
  AssociateSourceServersRequest & RegionInput,
  AssociateSourceServersResponse,
  AssociateSourceServersError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c14, 0) as any as S.Schema<AssociateSourceServersRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<AssociateSourceServersResponse>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    UninitializedAccountException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateSourceServers",
  telemetry: TELEMETRY,
  span: "AssociateSourceServers",
}));

export type ChangeServerLifeCycleStateError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Allows the user to set the SourceServer.LifeCycle.state property for specific Source Server IDs to one of the following: READY_FOR_TEST or READY_FOR_CUTOVER. This command only works if the Source Server is already launchable (dataReplicationInfo.lagDuration is not null.)
 */
export const changeServerLifeCycleState: API.OperationMethod<
  ChangeServerLifeCycleStateRequest & RegionInput,
  SourceServer,
  ChangeServerLifeCycleStateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(609, __c19, 1) as any as S.Schema<ChangeServerLifeCycleStateRequest>,
  output: __S(664, __c20, 24) as any as S.Schema<SourceServer>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ChangeServerLifeCycleState",
  telemetry: TELEMETRY,
  span: "ChangeServerLifeCycleState",
}));

export type CreateApplicationError =
  | ConflictException
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Create application.
 */
export const createApplication: API.OperationMethod<
  CreateApplicationRequest & RegionInput,
  Application,
  CreateApplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(672, __c21, 0) as any as S.Schema<CreateApplicationRequest>,
  output: __S(3777, __c118, 1) as any as S.Schema<Application>,
  errors: [ConflictException, ServiceQuotaExceededException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateApplication",
  telemetry: TELEMETRY,
  span: "CreateApplication",
}));

export type CreateConnectorError =
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Create Connector.
 */
export const createConnector: API.OperationMethod<
  CreateConnectorRequest & RegionInput,
  Connector,
  CreateConnectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c22, 0) as any as S.Schema<CreateConnectorRequest>,
  output: __S(737, __c23, 1) as any as S.Schema<Connector>,
  errors: [UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateConnector",
  telemetry: TELEMETRY,
  span: "CreateConnector",
}));

export type CreateLaunchConfigurationTemplateError =
  | AccessDeniedException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new Launch Configuration Template.
 */
export const createLaunchConfigurationTemplate: API.OperationMethod<
  CreateLaunchConfigurationTemplateRequest & RegionInput,
  LaunchConfigurationTemplate,
  CreateLaunchConfigurationTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c24, 0) as any as S.Schema<CreateLaunchConfigurationTemplateRequest>,
  output: __S(865, __c27, 1) as any as S.Schema<LaunchConfigurationTemplate>,
  errors: [AccessDeniedException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateLaunchConfigurationTemplate",
  telemetry: TELEMETRY,
  span: "CreateLaunchConfigurationTemplate",
}));

export type CreateNetworkMigrationDefinitionError =
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new network migration definition that specifies the source and target network configuration for a migration.
 */
export const createNetworkMigrationDefinition: API.OperationMethod<
  CreateNetworkMigrationDefinitionRequest & RegionInput,
  NetworkMigrationDefinition,
  CreateNetworkMigrationDefinitionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(928, __c29, 0) as any as S.Schema<CreateNetworkMigrationDefinitionRequest>,
  output: __S(966, __c30, 6) as any as S.Schema<NetworkMigrationDefinition>,
  errors: [ServiceQuotaExceededException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateNetworkMigrationDefinition",
  telemetry: TELEMETRY,
  span: "CreateNetworkMigrationDefinition",
}));

export type CreateRemoteSourceActionError =
  | ConflictException
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Creates a source action, which references a script in AWS Systems Manager Parameter Store that Application Migration Service runs on source environment.
 */
export const createRemoteSourceAction: API.OperationMethod<
  CreateRemoteSourceActionRequest & RegionInput,
  CreateRemoteSourceActionResponse,
  CreateRemoteSourceActionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c32, 0) as any as S.Schema<CreateRemoteSourceActionRequest>,
  output: __S(1056, __c33, 0) as any as S.Schema<CreateRemoteSourceActionResponse>,
  errors: [
    ConflictException,
    ServiceQuotaExceededException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateRemoteSourceAction",
  telemetry: TELEMETRY,
  span: "CreateRemoteSourceAction",
}));

export type CreateReplicationConfigurationTemplateError =
  | AccessDeniedException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Creates a new ReplicationConfigurationTemplate.
 */
export const createReplicationConfigurationTemplate: API.OperationMethod<
  CreateReplicationConfigurationTemplateRequest & RegionInput,
  ReplicationConfigurationTemplate,
  CreateReplicationConfigurationTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c34, 0) as any as S.Schema<CreateReplicationConfigurationTemplateRequest>,
  output: __S(1120, __c35, 0) as any as S.Schema<ReplicationConfigurationTemplate>,
  errors: [AccessDeniedException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateReplicationConfigurationTemplate",
  telemetry: TELEMETRY,
  span: "CreateReplicationConfigurationTemplate",
}));

export type CreateWaveError =
  | ConflictException
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Create wave.
 */
export const createWave: API.OperationMethod<
  CreateWaveRequest & RegionInput,
  Wave,
  CreateWaveError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1184, __c37, 0) as any as S.Schema<CreateWaveRequest>,
  output: __S(4257, __c133, 1) as any as S.Schema<Wave>,
  errors: [ConflictException, ServiceQuotaExceededException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateWave",
  telemetry: TELEMETRY,
  span: "CreateWave",
}));

export type DeleteApplicationError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Delete application.
 */
export const deleteApplication: API.OperationMethod<
  DeleteApplicationRequest & RegionInput,
  DeleteApplicationResponse,
  DeleteApplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1216, __c38, 0) as any as S.Schema<DeleteApplicationRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteApplicationResponse>,
  errors: [ConflictException, ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteApplication",
  telemetry: TELEMETRY,
  span: "DeleteApplication",
}));

export type DeleteConnectorError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Delete Connector.
 */
export const deleteConnector: API.OperationMethod<
  DeleteConnectorRequest & RegionInput,
  DeleteConnectorResponse,
  DeleteConnectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1248, __c39, 0) as any as S.Schema<DeleteConnectorRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteConnectorResponse>,
  errors: [ResourceNotFoundException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteConnector",
  telemetry: TELEMETRY,
  span: "DeleteConnector",
}));

export type DeleteJobError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Deletes a single Job by ID.
 */
export const deleteJob: API.OperationMethod<
  DeleteJobRequest & RegionInput,
  DeleteJobResponse,
  DeleteJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1280, __c40, 0) as any as S.Schema<DeleteJobRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteJobResponse>,
  errors: [ConflictException, ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteJob",
  telemetry: TELEMETRY,
  span: "DeleteJob",
}));

export type DeleteLaunchConfigurationTemplateError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Deletes a single Launch Configuration Template by ID.
 */
export const deleteLaunchConfigurationTemplate: API.OperationMethod<
  DeleteLaunchConfigurationTemplateRequest & RegionInput,
  DeleteLaunchConfigurationTemplateResponse,
  DeleteLaunchConfigurationTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1312, __c41, 0) as any as S.Schema<DeleteLaunchConfigurationTemplateRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteLaunchConfigurationTemplateResponse>,
  errors: [ConflictException, ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteLaunchConfigurationTemplate",
  telemetry: TELEMETRY,
  span: "DeleteLaunchConfigurationTemplate",
}));

export type DeleteNetworkMigrationDefinitionError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Deletes a network migration definition. This operation removes the migration definition and all associated metadata.
 */
export const deleteNetworkMigrationDefinition: API.OperationMethod<
  DeleteNetworkMigrationDefinitionRequest & RegionInput,
  DeleteNetworkMigrationDefinitionResponse,
  DeleteNetworkMigrationDefinitionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1344, __c42, 0) as any as S.Schema<DeleteNetworkMigrationDefinitionRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteNetworkMigrationDefinitionResponse>,
  errors: [AccessDeniedException, ConflictException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteNetworkMigrationDefinition",
  telemetry: TELEMETRY,
  span: "DeleteNetworkMigrationDefinition",
}));

export type DeleteRemoteSourceActionError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a source action. This operation also deletes the invocation results of the source action.
 */
export const deleteRemoteSourceAction: API.OperationMethod<
  DeleteRemoteSourceActionRequest & RegionInput,
  DeleteRemoteSourceActionResponse,
  DeleteRemoteSourceActionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1376, __c43, 0) as any as S.Schema<DeleteRemoteSourceActionRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteRemoteSourceActionResponse>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRemoteSourceAction",
  telemetry: TELEMETRY,
  span: "DeleteRemoteSourceAction",
}));

export type DeleteReplicationConfigurationTemplateError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Deletes a single Replication Configuration Template by ID
 */
export const deleteReplicationConfigurationTemplate: API.OperationMethod<
  DeleteReplicationConfigurationTemplateRequest & RegionInput,
  DeleteReplicationConfigurationTemplateResponse,
  DeleteReplicationConfigurationTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1408, __c44, 0) as any as S.Schema<DeleteReplicationConfigurationTemplateRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteReplicationConfigurationTemplateResponse>,
  errors: [ConflictException, ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteReplicationConfigurationTemplate",
  telemetry: TELEMETRY,
  span: "DeleteReplicationConfigurationTemplate",
}));

export type DeleteSourceServerError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Deletes a single source server by ID.
 */
export const deleteSourceServer: API.OperationMethod<
  DeleteSourceServerRequest & RegionInput,
  DeleteSourceServerResponse,
  DeleteSourceServerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1440, __c45, 0) as any as S.Schema<DeleteSourceServerRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteSourceServerResponse>,
  errors: [ConflictException, ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSourceServer",
  telemetry: TELEMETRY,
  span: "DeleteSourceServer",
}));

export type DeleteVcenterClientError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a given vCenter client by ID.
 */
export const deleteVcenterClient: API.OperationMethod<
  DeleteVcenterClientRequest & RegionInput,
  DeleteVcenterClientResponse,
  DeleteVcenterClientError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1472, __c46, 0) as any as S.Schema<DeleteVcenterClientRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteVcenterClientResponse>,
  errors: [ResourceNotFoundException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteVcenterClient",
  telemetry: TELEMETRY,
  span: "DeleteVcenterClient",
}));

export type DeleteWaveError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Delete wave.
 */
export const deleteWave: API.OperationMethod<
  DeleteWaveRequest & RegionInput,
  DeleteWaveResponse,
  DeleteWaveError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1504, __c47, 0) as any as S.Schema<DeleteWaveRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DeleteWaveResponse>,
  errors: [ConflictException, ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteWave",
  telemetry: TELEMETRY,
  span: "DeleteWave",
}));

export type DescribeJobLogItemsError =
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves detailed job log items with paging.
 */
export const describeJobLogItems: API.PaginatedOperationMethod<
  DescribeJobLogItemsRequest & RegionInput,
  DescribeJobLogItemsResponse,
  DescribeJobLogItemsError,
  Credentials | HttpClient.HttpClient,
  JobLog
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1536, __c48, 0) as any as S.Schema<DescribeJobLogItemsRequest>,
  output: __S(1540, __c48, 4) as any as S.Schema<DescribeJobLogItemsResponse>,
  errors: [UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeJobLogItems",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeJobLogItems",
})) as any;

export type DescribeJobsError = UninitializedAccountException | ValidationException | CommonErrors;
/**
 * Returns a list of Jobs. Use the jobIDs and fromDate and toDate filters to limit which jobs are returned. The response is sorted by creationDateTime - latest date first. Jobs are normally created by the StartTest, StartCutover, and TerminateTargetInstances APIs. Jobs are also created by DiagnosticLaunch and TerminateDiagnosticInstances, which are APIs available only to *Support* and only used in response to relevant support tickets.
 */
export const describeJobs: API.PaginatedOperationMethod<
  DescribeJobsRequest & RegionInput,
  DescribeJobsResponse,
  DescribeJobsError,
  Credentials | HttpClient.HttpClient,
  Job
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1569, __c49, 1) as any as S.Schema<DescribeJobsRequest>,
  output: __S(1571, __c49, 3) as any as S.Schema<DescribeJobsResponse>,
  errors: [UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeJobs",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeJobs",
})) as any;

export type DescribeLaunchConfigurationTemplatesError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Lists all Launch Configuration Templates, filtered by Launch Configuration Template IDs
 */
export const describeLaunchConfigurationTemplates: API.PaginatedOperationMethod<
  DescribeLaunchConfigurationTemplatesRequest & RegionInput,
  DescribeLaunchConfigurationTemplatesResponse,
  DescribeLaunchConfigurationTemplatesError,
  Credentials | HttpClient.HttpClient,
  LaunchConfigurationTemplate
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1632, __c51, 0) as any as S.Schema<DescribeLaunchConfigurationTemplatesRequest>,
  output: __S(1634, __c51, 2) as any as S.Schema<DescribeLaunchConfigurationTemplatesResponse>,
  errors: [ResourceNotFoundException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeLaunchConfigurationTemplates",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeLaunchConfigurationTemplates",
})) as any;

export type DescribeReplicationConfigurationTemplatesError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Lists all ReplicationConfigurationTemplates, filtered by replication configuration template IDs.
 */
export const describeReplicationConfigurationTemplates: API.PaginatedOperationMethod<
  DescribeReplicationConfigurationTemplatesRequest & RegionInput,
  DescribeReplicationConfigurationTemplatesResponse,
  DescribeReplicationConfigurationTemplatesError,
  Credentials | HttpClient.HttpClient,
  ReplicationConfigurationTemplate
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1664, __c52, 0) as any as S.Schema<DescribeReplicationConfigurationTemplatesRequest>,
  output: __S(1666, __c52, 2) as any as S.Schema<DescribeReplicationConfigurationTemplatesResponse>,
  errors: [ResourceNotFoundException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeReplicationConfigurationTemplates",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeReplicationConfigurationTemplates",
})) as any;

export type DescribeSourceServersError =
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves all SourceServers or multiple SourceServers by ID.
 */
export const describeSourceServers: API.PaginatedOperationMethod<
  DescribeSourceServersRequest & RegionInput,
  DescribeSourceServersResponse,
  DescribeSourceServersError,
  Credentials | HttpClient.HttpClient,
  SourceServer
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1697, __c53, 1) as any as S.Schema<DescribeSourceServersRequest>,
  output: __S(1699, __c53, 3) as any as S.Schema<DescribeSourceServersResponse>,
  errors: [UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeSourceServers",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeSourceServers",
})) as any;

export type DescribeVcenterClientsError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of the installed vCenter clients.
 */
export const describeVcenterClients: API.PaginatedOperationMethod<
  DescribeVcenterClientsRequest & RegionInput,
  DescribeVcenterClientsResponse,
  DescribeVcenterClientsError,
  Credentials | HttpClient.HttpClient,
  VcenterClient
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1728, __c54, 0) as any as S.Schema<DescribeVcenterClientsRequest>,
  output: __S(1731, __c54, 3) as any as S.Schema<DescribeVcenterClientsResponse>,
  errors: [ResourceNotFoundException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeVcenterClients",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeVcenterClients",
})) as any;

export type DisassociateApplicationsError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Disassociate applications from wave.
 */
export const disassociateApplications: API.OperationMethod<
  DisassociateApplicationsRequest & RegionInput,
  DisassociateApplicationsResponse,
  DisassociateApplicationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1760, __c55, 0) as any as S.Schema<DisassociateApplicationsRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DisassociateApplicationsResponse>,
  errors: [ConflictException, ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateApplications",
  telemetry: TELEMETRY,
  span: "DisassociateApplications",
}));

export type DisassociateSourceServersError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Disassociate source servers from application.
 */
export const disassociateSourceServers: API.OperationMethod<
  DisassociateSourceServersRequest & RegionInput,
  DisassociateSourceServersResponse,
  DisassociateSourceServersError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1792, __c56, 0) as any as S.Schema<DisassociateSourceServersRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<DisassociateSourceServersResponse>,
  errors: [ConflictException, ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateSourceServers",
  telemetry: TELEMETRY,
  span: "DisassociateSourceServers",
}));

export type DisconnectFromServiceError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Disconnects specific Source Servers from Application Migration Service. Data replication is stopped immediately. All AWS resources created by Application Migration Service for enabling the replication of these source servers will be terminated / deleted within 90 minutes. Launched Test or Cutover instances will NOT be terminated. If the agent on the source server has not been prevented from communicating with Application Migration Service, then it will receive a command to uninstall itself (within approximately 10 minutes). The following properties of the SourceServer will be changed immediately: dataReplicationInfo.dataReplicationState will be set to DISCONNECTED; The totalStorageBytes property for each of dataReplicationInfo.replicatedDisks will be set to zero; dataReplicationInfo.lagDuration and dataReplicationInfo.etaDateTime will be nullified.
 */
export const disconnectFromService: API.OperationMethod<
  DisconnectFromServiceRequest & RegionInput,
  SourceServer,
  DisconnectFromServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1824, __c57, 0) as any as S.Schema<DisconnectFromServiceRequest>,
  output: __S(664, __c20, 24) as any as S.Schema<SourceServer>,
  errors: [ConflictException, ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisconnectFromService",
  telemetry: TELEMETRY,
  span: "DisconnectFromService",
}));

export type FinalizeCutoverError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Finalizes the cutover immediately for specific Source Servers. All AWS resources created by Application Migration Service for enabling the replication of these source servers will be terminated / deleted within 90 minutes. Launched Test or Cutover instances will NOT be terminated. The AWS Replication Agent will receive a command to uninstall itself (within 10 minutes). The following properties of the SourceServer will be changed immediately: dataReplicationInfo.dataReplicationState will be changed to DISCONNECTED; The SourceServer.lifeCycle.state will be changed to CUTOVER; The totalStorageBytes property for each of dataReplicationInfo.replicatedDisks will be set to zero; dataReplicationInfo.lagDuration and dataReplicationInfo.etaDateTime will be nullified.
 */
export const finalizeCutover: API.OperationMethod<
  FinalizeCutoverRequest & RegionInput,
  SourceServer,
  FinalizeCutoverError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1856, __c58, 0) as any as S.Schema<FinalizeCutoverRequest>,
  output: __S(664, __c20, 24) as any as S.Schema<SourceServer>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "FinalizeCutover",
  telemetry: TELEMETRY,
  span: "FinalizeCutover",
}));

export type GetLaunchConfigurationError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Lists all LaunchConfigurations available, filtered by Source Server IDs.
 */
export const getLaunchConfiguration: API.OperationMethod<
  GetLaunchConfigurationRequest & RegionInput,
  LaunchConfiguration,
  GetLaunchConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1888, __c59, 0) as any as S.Schema<GetLaunchConfigurationRequest>,
  output: __S(1920, __c60, 0) as any as S.Schema<LaunchConfiguration>,
  errors: [ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetLaunchConfiguration",
  telemetry: TELEMETRY,
  span: "GetLaunchConfiguration",
}));

export type GetLaunchConfigurationDefaultsError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Gets the launch configuration defaults of a source server: the Amazon Elastic Block Store (Amazon EBS) volume configuration used for the disk mappings created later in the source server's Amazon Elastic Compute Cloud (Amazon EC2) launch template.
 */
export const getLaunchConfigurationDefaults: API.OperationMethod<
  GetLaunchConfigurationDefaultsRequest & RegionInput,
  GetLaunchConfigurationDefaultsResponse,
  GetLaunchConfigurationDefaultsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1952, __c61, 0) as any as S.Schema<GetLaunchConfigurationDefaultsRequest>,
  output: __S(1985, __c62, 1) as any as S.Schema<GetLaunchConfigurationDefaultsResponse>,
  errors: [ResourceNotFoundException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetLaunchConfigurationDefaults",
  telemetry: TELEMETRY,
  span: "GetLaunchConfigurationDefaults",
}));

export type GetNetworkMigrationDefinitionError =
  | AccessDeniedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Retrieves the details of a network migration definition including source and target configurations.
 */
export const getNetworkMigrationDefinition: API.OperationMethod<
  GetNetworkMigrationDefinitionRequest & RegionInput,
  NetworkMigrationDefinition,
  GetNetworkMigrationDefinitionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2016, __c63, 0) as any as S.Schema<GetNetworkMigrationDefinitionRequest>,
  output: __S(966, __c30, 6) as any as S.Schema<NetworkMigrationDefinition>,
  errors: [AccessDeniedException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetNetworkMigrationDefinition",
  telemetry: TELEMETRY,
  span: "GetNetworkMigrationDefinition",
}));

export type GetNetworkMigrationMapperSegmentConstructError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves detailed information about a specific construct within a mapper segment, including its properties and configuration data.
 */
export const getNetworkMigrationMapperSegmentConstruct: API.OperationMethod<
  GetNetworkMigrationMapperSegmentConstructRequest & RegionInput,
  GetNetworkMigrationMapperSegmentConstructResponse,
  GetNetworkMigrationMapperSegmentConstructError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2048, __c64, 0) as any as S.Schema<GetNetworkMigrationMapperSegmentConstructRequest>,
  output: __S(2049, __c64, 1) as any as S.Schema<GetNetworkMigrationMapperSegmentConstructResponse>,
  errors: [AccessDeniedException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetNetworkMigrationMapperSegmentConstruct",
  telemetry: TELEMETRY,
  span: "GetNetworkMigrationMapperSegmentConstruct",
}));

export type GetReplicationConfigurationError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Lists all ReplicationConfigurations, filtered by Source Server ID.
 */
export const getReplicationConfiguration: API.OperationMethod<
  GetReplicationConfigurationRequest & RegionInput,
  ReplicationConfiguration,
  GetReplicationConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2144, __c67, 0) as any as S.Schema<GetReplicationConfigurationRequest>,
  output: __S(2178, __c68, 2) as any as S.Schema<ReplicationConfiguration>,
  errors: [ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetReplicationConfiguration",
  telemetry: TELEMETRY,
  span: "GetReplicationConfiguration",
}));

export type InitializeServiceError = AccessDeniedException | ValidationException | CommonErrors;
/**
 * Initialize Application Migration Service.
 */
export const initializeService: API.OperationMethod<
  InitializeServiceRequest & RegionInput,
  InitializeServiceResponse,
  InitializeServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2208, __c69, 0) as any as S.Schema<InitializeServiceRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<InitializeServiceResponse>,
  errors: [AccessDeniedException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "InitializeService",
  telemetry: TELEMETRY,
  span: "InitializeService",
}));

export type ListApplicationsError = UninitializedAccountException | CommonErrors;
/**
 * Retrieves all applications or multiple applications by ID.
 */
export const listApplications: API.PaginatedOperationMethod<
  ListApplicationsRequest & RegionInput,
  ListApplicationsResponse,
  ListApplicationsError,
  Credentials | HttpClient.HttpClient,
  Application
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2241, __c70, 1) as any as S.Schema<ListApplicationsRequest>,
  output: __S(2243, __c70, 3) as any as S.Schema<ListApplicationsResponse>,
  errors: [UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListApplications",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListApplications",
})) as any;

export type ListConnectorsError =
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * List Connectors.
 */
export const listConnectors: API.PaginatedOperationMethod<
  ListConnectorsRequest & RegionInput,
  ListConnectorsResponse,
  ListConnectorsError,
  Credentials | HttpClient.HttpClient,
  Connector
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2273, __c71, 1) as any as S.Schema<ListConnectorsRequest>,
  output: __S(2275, __c71, 3) as any as S.Schema<ListConnectorsResponse>,
  errors: [UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListConnectors",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListConnectors",
})) as any;

export type ListExportErrorsError =
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * List export errors.
 */
export const listExportErrors: API.PaginatedOperationMethod<
  ListExportErrorsRequest & RegionInput,
  ListExportErrorsResponse,
  ListExportErrorsError,
  Credentials | HttpClient.HttpClient,
  ExportTaskError
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2304, __c72, 0) as any as S.Schema<ListExportErrorsRequest>,
  output: __S(2308, __c72, 4) as any as S.Schema<ListExportErrorsResponse>,
  errors: [UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListExportErrors",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListExportErrors",
})) as any;

export type ListExportsError = UninitializedAccountException | CommonErrors;
/**
 * List exports.
 */
export const listExports: API.PaginatedOperationMethod<
  ListExportsRequest & RegionInput,
  ListExportsResponse,
  ListExportsError,
  Credentials | HttpClient.HttpClient,
  ExportTask
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2337, __c73, 1) as any as S.Schema<ListExportsRequest>,
  output: __S(2339, __c73, 3) as any as S.Schema<ListExportsResponse>,
  errors: [UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListExports",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListExports",
})) as any;

export type ListImportErrorsError =
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * List import errors.
 */
export const listImportErrors: API.PaginatedOperationMethod<
  ListImportErrorsRequest & RegionInput,
  ListImportErrorsResponse,
  ListImportErrorsError,
  Credentials | HttpClient.HttpClient,
  ImportTaskError
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2400, __c75, 0) as any as S.Schema<ListImportErrorsRequest>,
  output: __S(2404, __c75, 4) as any as S.Schema<ListImportErrorsResponse>,
  errors: [UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListImportErrors",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListImportErrors",
})) as any;

export type ListImportFileEnrichmentsError = ValidationException | CommonErrors;
/**
 * Lists import file enrichment jobs with optional filtering by job IDs.
 */
export const listImportFileEnrichments: API.PaginatedOperationMethod<
  ListImportFileEnrichmentsRequest & RegionInput,
  ListImportFileEnrichmentsResponse,
  ListImportFileEnrichmentsError,
  Credentials | HttpClient.HttpClient,
  ImportFileEnrichment
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2432, __c76, 0) as any as S.Schema<ListImportFileEnrichmentsRequest>,
  output: __S(2435, __c76, 3) as any as S.Schema<ListImportFileEnrichmentsResponse>,
  errors: [ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListImportFileEnrichments",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListImportFileEnrichments",
})) as any;

export type ListImportsError = UninitializedAccountException | ValidationException | CommonErrors;
/**
 * List imports.
 */
export const listImports: API.PaginatedOperationMethod<
  ListImportsRequest & RegionInput,
  ListImportsResponse,
  ListImportsError,
  Credentials | HttpClient.HttpClient,
  ImportTask
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2529, __c79, 1) as any as S.Schema<ListImportsRequest>,
  output: __S(2531, __c79, 3) as any as S.Schema<ListImportsResponse>,
  errors: [UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListImports",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListImports",
})) as any;

export type ListManagedAccountsError =
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * List Managed Accounts.
 */
export const listManagedAccounts: API.PaginatedOperationMethod<
  ListManagedAccountsRequest & RegionInput,
  ListManagedAccountsResponse,
  ListManagedAccountsError,
  Credentials | HttpClient.HttpClient,
  ManagedAccount
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2592, __c81, 0) as any as S.Schema<ListManagedAccountsRequest>,
  output: __S(2595, __c81, 3) as any as S.Schema<ListManagedAccountsResponse>,
  errors: [UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListManagedAccounts",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListManagedAccounts",
})) as any;

export type ListNetworkMigrationAnalysesError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists network migration analysis jobs for a specified execution. Returns information about analysis job status and results.
 */
export const listNetworkMigrationAnalyses: API.PaginatedOperationMethod<
  ListNetworkMigrationAnalysesRequest & RegionInput,
  ListNetworkMigrationAnalysesResponse,
  ListNetworkMigrationAnalysesError,
  Credentials | HttpClient.HttpClient,
  NetworkMigrationAnalysisJobDetails
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2624, __c82, 0) as any as S.Schema<ListNetworkMigrationAnalysesRequest>,
  output: __S(2658, __c83, 2) as any as S.Schema<ListNetworkMigrationAnalysesResponse>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworkMigrationAnalyses",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkMigrationAnalyses",
})) as any;

export type ListNetworkMigrationAnalysisResultsError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the results of network migration analyses, showing connectivity and compatibility findings for migrated resources.
 */
export const listNetworkMigrationAnalysisResults: API.PaginatedOperationMethod<
  ListNetworkMigrationAnalysisResultsRequest & RegionInput,
  ListNetworkMigrationAnalysisResultsResponse,
  ListNetworkMigrationAnalysisResultsError,
  Credentials | HttpClient.HttpClient,
  NetworkMigrationAnalysisResult
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2689, __c84, 1) as any as S.Schema<ListNetworkMigrationAnalysisResultsRequest>,
  output: __S(2693, __c84, 5) as any as S.Schema<ListNetworkMigrationAnalysisResultsResponse>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworkMigrationAnalysisResults",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkMigrationAnalysisResults",
})) as any;

export type ListNetworkMigrationCodeGenerationsError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists network migration code generation jobs, which convert network mappings into infrastructure-as-code templates.
 */
export const listNetworkMigrationCodeGenerations: API.PaginatedOperationMethod<
  ListNetworkMigrationCodeGenerationsRequest & RegionInput,
  ListNetworkMigrationCodeGenerationsResponse,
  ListNetworkMigrationCodeGenerationsError,
  Credentials | HttpClient.HttpClient,
  NetworkMigrationCodeGenerationJobDetails
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2720, __c85, 0) as any as S.Schema<ListNetworkMigrationCodeGenerationsRequest>,
  output: __S(2725, __c85, 5) as any as S.Schema<ListNetworkMigrationCodeGenerationsResponse>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworkMigrationCodeGenerations",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkMigrationCodeGenerations",
})) as any;

export type ListNetworkMigrationCodeGenerationSegmentsError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists code generation segments, which represent individual infrastructure components generated as code templates.
 */
export const listNetworkMigrationCodeGenerationSegments: API.PaginatedOperationMethod<
  ListNetworkMigrationCodeGenerationSegmentsRequest & RegionInput,
  ListNetworkMigrationCodeGenerationSegmentsResponse,
  ListNetworkMigrationCodeGenerationSegmentsError,
  Credentials | HttpClient.HttpClient,
  NetworkMigrationCodeGenerationSegment
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2752, __c86, 0) as any as S.Schema<ListNetworkMigrationCodeGenerationSegmentsRequest>,
  output: __S(
    2757,
    __c86,
    5,
  ) as any as S.Schema<ListNetworkMigrationCodeGenerationSegmentsResponse>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworkMigrationCodeGenerationSegments",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkMigrationCodeGenerationSegments",
})) as any;

export type ListNetworkMigrationDefinitionsError = AccessDeniedException | CommonErrors;
/**
 * Lists all network migration definitions in the account, with optional filtering.
 */
export const listNetworkMigrationDefinitions: API.PaginatedOperationMethod<
  ListNetworkMigrationDefinitionsRequest & RegionInput,
  ListNetworkMigrationDefinitionsResponse,
  ListNetworkMigrationDefinitionsError,
  Credentials | HttpClient.HttpClient,
  NetworkMigrationDefinitionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2849, __c89, 1) as any as S.Schema<ListNetworkMigrationDefinitionsRequest>,
  output: __S(2852, __c89, 4) as any as S.Schema<ListNetworkMigrationDefinitionsResponse>,
  errors: [AccessDeniedException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworkMigrationDefinitions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkMigrationDefinitions",
})) as any;

export type ListNetworkMigrationDeployedStacksError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists CloudFormation stacks that have been deployed as part of the network migration.
 */
export const listNetworkMigrationDeployedStacks: API.PaginatedOperationMethod<
  ListNetworkMigrationDeployedStacksRequest & RegionInput,
  ListNetworkMigrationDeployedStacksResponse,
  ListNetworkMigrationDeployedStacksError,
  Credentials | HttpClient.HttpClient,
  NetworkMigrationDeployedStackDetails
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2880, __c90, 0) as any as S.Schema<ListNetworkMigrationDeployedStacksRequest>,
  output: __S(2885, __c90, 5) as any as S.Schema<ListNetworkMigrationDeployedStacksResponse>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworkMigrationDeployedStacks",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkMigrationDeployedStacks",
})) as any;

export type ListNetworkMigrationDeploymentsError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists network migration deployment jobs and their current status.
 */
export const listNetworkMigrationDeployments: API.PaginatedOperationMethod<
  ListNetworkMigrationDeploymentsRequest & RegionInput,
  ListNetworkMigrationDeployerJobResponse,
  ListNetworkMigrationDeploymentsError,
  Credentials | HttpClient.HttpClient,
  NetworkMigrationDeployerJobDetails
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2912, __c91, 0) as any as S.Schema<ListNetworkMigrationDeploymentsRequest>,
  output: __S(2658, __c83, 2) as any as S.Schema<ListNetworkMigrationDeployerJobResponse>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworkMigrationDeployments",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkMigrationDeployments",
})) as any;

export type ListNetworkMigrationExecutionsError =
  | AccessDeniedException
  | ResourceNotFoundException
  | CommonErrors;
/**
 * Lists network migration execution instances for a given definition, showing the status and progress of each execution.
 */
export const listNetworkMigrationExecutions: API.PaginatedOperationMethod<
  ListNetworkMigrationExecutionsRequest & RegionInput,
  ListNetworkMigrationExecutionsResponse,
  ListNetworkMigrationExecutionsError,
  Credentials | HttpClient.HttpClient,
  NetworkMigrationExecution
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2945, __c92, 1) as any as S.Schema<ListNetworkMigrationExecutionsRequest>,
  output: __S(2948, __c92, 4) as any as S.Schema<ListNetworkMigrationExecutionsResponse>,
  errors: [AccessDeniedException, ResourceNotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworkMigrationExecutions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkMigrationExecutions",
})) as any;

export type ListNetworkMigrationInsightsError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists network migration insights for a network migration definition.
 */
export const listNetworkMigrationInsights: API.PaginatedOperationMethod<
  ListNetworkMigrationInsightsRequest & RegionInput,
  ListNetworkMigrationInsightsResponse,
  ListNetworkMigrationInsightsError,
  Credentials | HttpClient.HttpClient,
  NetworkMigrationInsight
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(2977, __c93, 1) as any as S.Schema<ListNetworkMigrationInsightsRequest>,
  output: __S(2981, __c93, 5) as any as S.Schema<ListNetworkMigrationInsightsResponse>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworkMigrationInsights",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkMigrationInsights",
})) as any;

export type ListNetworkMigrationMapperSegmentConstructsError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists constructs within a mapper segment, representing individual infrastructure components like VPCs, subnets, or security groups.
 */
export const listNetworkMigrationMapperSegmentConstructs: API.PaginatedOperationMethod<
  ListNetworkMigrationMapperSegmentConstructsRequest & RegionInput,
  ListNetworkMigrationMapperSegmentConstructsResponse,
  ListNetworkMigrationMapperSegmentConstructsError,
  Credentials | HttpClient.HttpClient,
  NetworkMigrationMapperSegmentConstruct
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3009, __c94, 1) as any as S.Schema<ListNetworkMigrationMapperSegmentConstructsRequest>,
  output: __S(
    3011,
    __c94,
    3,
  ) as any as S.Schema<ListNetworkMigrationMapperSegmentConstructsResponse>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworkMigrationMapperSegmentConstructs",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkMigrationMapperSegmentConstructs",
})) as any;

export type ListNetworkMigrationMapperSegmentsError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists mapper segments, which represent logical groupings of network resources to be migrated together.
 */
export const listNetworkMigrationMapperSegments: API.PaginatedOperationMethod<
  ListNetworkMigrationMapperSegmentsRequest & RegionInput,
  ListNetworkMigrationMapperSegmentsResponse,
  ListNetworkMigrationMapperSegmentsError,
  Credentials | HttpClient.HttpClient,
  NetworkMigrationMapperSegment
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3040, __c95, 0) as any as S.Schema<ListNetworkMigrationMapperSegmentsRequest>,
  output: __S(3042, __c95, 2) as any as S.Schema<ListNetworkMigrationMapperSegmentsResponse>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworkMigrationMapperSegments",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkMigrationMapperSegments",
})) as any;

export type ListNetworkMigrationMappingsError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists network migration mapping jobs, which analyze and create relationships between source and target network resources.
 */
export const listNetworkMigrationMappings: API.PaginatedOperationMethod<
  ListNetworkMigrationMappingsRequest & RegionInput,
  ListNetworkMigrationMappingsResponse,
  ListNetworkMigrationMappingsError,
  Credentials | HttpClient.HttpClient,
  NetworkMigrationMappingJobDetails
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3104, __c97, 0) as any as S.Schema<ListNetworkMigrationMappingsRequest>,
  output: __S(2658, __c83, 2) as any as S.Schema<ListNetworkMigrationMappingsResponse>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworkMigrationMappings",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkMigrationMappings",
})) as any;

export type ListNetworkMigrationMappingUpdatesError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists mapping update jobs, which apply customer modifications to the generated network mappings.
 */
export const listNetworkMigrationMappingUpdates: API.PaginatedOperationMethod<
  ListNetworkMigrationMappingUpdatesRequest & RegionInput,
  ListNetworkMigrationMappingUpdatesResponse,
  ListNetworkMigrationMappingUpdatesError,
  Credentials | HttpClient.HttpClient,
  NetworkMigrationMappingUpdateJobDetails
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3136, __c98, 0) as any as S.Schema<ListNetworkMigrationMappingUpdatesRequest>,
  output: __S(2658, __c83, 2) as any as S.Schema<ListNetworkMigrationMappingUpdatesResponse>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworkMigrationMappingUpdates",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworkMigrationMappingUpdates",
})) as any;

export type ListRemoteSourceActionInvocationResultsError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Lists the latest invocation result of each source action that ran on a source server.
 */
export const listRemoteSourceActionInvocationResults: API.PaginatedOperationMethod<
  ListRemoteSourceActionInvocationResultsRequest & RegionInput,
  ListRemoteSourceActionInvocationResultsResponse,
  ListRemoteSourceActionInvocationResultsError,
  Credentials | HttpClient.HttpClient,
  RemoteSourceActionInvocationResult
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3168, __c99, 0) as any as S.Schema<ListRemoteSourceActionInvocationResultsRequest>,
  output: __S(3171, __c99, 3) as any as S.Schema<ListRemoteSourceActionInvocationResultsResponse>,
  errors: [ResourceNotFoundException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRemoteSourceActionInvocationResults",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRemoteSourceActionInvocationResults",
})) as any;

export type ListRemoteSourceActionInvocationsError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Lists the invocations of a source action job, one for each source server and source action, with optional filtering.
 */
export const listRemoteSourceActionInvocations: API.PaginatedOperationMethod<
  ListRemoteSourceActionInvocationsRequest & RegionInput,
  ListRemoteSourceActionInvocationsResponse,
  ListRemoteSourceActionInvocationsError,
  Credentials | HttpClient.HttpClient,
  RemoteSourceActionInvocation
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3201, __c100, 1) as any as S.Schema<ListRemoteSourceActionInvocationsRequest>,
  output: __S(3204, __c100, 4) as any as S.Schema<ListRemoteSourceActionInvocationsResponse>,
  errors: [ResourceNotFoundException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRemoteSourceActionInvocations",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRemoteSourceActionInvocations",
})) as any;

export type ListRemoteSourceActionJobsError =
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Lists the source action jobs in the account, with optional filtering.
 */
export const listRemoteSourceActionJobs: API.PaginatedOperationMethod<
  ListRemoteSourceActionJobsRequest & RegionInput,
  ListRemoteSourceActionJobsResponse,
  ListRemoteSourceActionJobsError,
  Credentials | HttpClient.HttpClient,
  RemoteSourceActionJob
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3233, __c101, 1) as any as S.Schema<ListRemoteSourceActionJobsRequest>,
  output: __S(3235, __c101, 3) as any as S.Schema<ListRemoteSourceActionJobsResponse>,
  errors: [UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRemoteSourceActionJobs",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRemoteSourceActionJobs",
})) as any;

export type ListRemoteSourceActionsError =
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Lists the source actions in the account, with optional filtering.
 */
export const listRemoteSourceActions: API.PaginatedOperationMethod<
  ListRemoteSourceActionsRequest & RegionInput,
  ListRemoteSourceActionsResponse,
  ListRemoteSourceActionsError,
  Credentials | HttpClient.HttpClient,
  RemoteSourceAction
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3329, __c104, 1) as any as S.Schema<ListRemoteSourceActionsRequest>,
  output: __S(3331, __c104, 3) as any as S.Schema<ListRemoteSourceActionsResponse>,
  errors: [UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRemoteSourceActions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListRemoteSourceActions",
})) as any;

export type ListSourceServerActionsError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * List source server post migration custom actions.
 */
export const listSourceServerActions: API.PaginatedOperationMethod<
  ListSourceServerActionsRequest & RegionInput,
  ListSourceServerActionsResponse,
  ListSourceServerActionsError,
  Credentials | HttpClient.HttpClient,
  SourceServerActionDocument
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3360, __c105, 0) as any as S.Schema<ListSourceServerActionsRequest>,
  output: __S(3362, __c105, 2) as any as S.Schema<ListSourceServerActionsResponse>,
  errors: [ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSourceServerActions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSourceServerActions",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * List all tags for your Application Migration Service resources.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3456, __c108, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(3457, __c108, 1) as any as S.Schema<ListTagsForResourceResponse>,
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

export type ListTemplateActionsError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * List template post migration custom actions.
 */
export const listTemplateActions: API.PaginatedOperationMethod<
  ListTemplateActionsRequest & RegionInput,
  ListTemplateActionsResponse,
  ListTemplateActionsError,
  Credentials | HttpClient.HttpClient,
  TemplateActionDocument
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3488, __c109, 0) as any as S.Schema<ListTemplateActionsRequest>,
  output: __S(3490, __c109, 2) as any as S.Schema<ListTemplateActionsResponse>,
  errors: [ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTemplateActions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTemplateActions",
})) as any;

export type ListWavesError = UninitializedAccountException | CommonErrors;
/**
 * Retrieves all waves or multiple waves by ID.
 */
export const listWaves: API.PaginatedOperationMethod<
  ListWavesRequest & RegionInput,
  ListWavesResponse,
  ListWavesError,
  Credentials | HttpClient.HttpClient,
  Wave
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3553, __c111, 1) as any as S.Schema<ListWavesRequest>,
  output: __S(3555, __c111, 3) as any as S.Schema<ListWavesResponse>,
  errors: [UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListWaves",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListWaves",
})) as any;

export type MarkAsArchivedError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Archives specific Source Servers by setting the SourceServer.isArchived property to true for specified SourceServers by ID. This command only works for SourceServers with a lifecycle state that equals DISCONNECTED or CUTOVER.
 */
export const markAsArchived: API.OperationMethod<
  MarkAsArchivedRequest & RegionInput,
  SourceServer,
  MarkAsArchivedError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3584, __c112, 0) as any as S.Schema<MarkAsArchivedRequest>,
  output: __S(664, __c20, 24) as any as S.Schema<SourceServer>,
  errors: [ConflictException, ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "MarkAsArchived",
  telemetry: TELEMETRY,
  span: "MarkAsArchived",
}));

export type PauseReplicationError =
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Pause Replication.
 */
export const pauseReplication: API.OperationMethod<
  PauseReplicationRequest & RegionInput,
  SourceServer,
  PauseReplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3616, __c113, 0) as any as S.Schema<PauseReplicationRequest>,
  output: __S(664, __c20, 24) as any as S.Schema<SourceServer>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PauseReplication",
  telemetry: TELEMETRY,
  span: "PauseReplication",
}));

export type PutSourceServerActionError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Put source server post migration custom action.
 */
export const putSourceServerAction: API.OperationMethod<
  PutSourceServerActionRequest & RegionInput,
  SourceServerActionDocument,
  PutSourceServerActionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3648, __c114, 0) as any as S.Schema<PutSourceServerActionRequest>,
  output: __S(3424, __c107, 0) as any as S.Schema<SourceServerActionDocument>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutSourceServerAction",
  telemetry: TELEMETRY,
  span: "PutSourceServerAction",
}));

export type PutTemplateActionError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Put template post migration custom action.
 */
export const putTemplateAction: API.OperationMethod<
  PutTemplateActionRequest & RegionInput,
  TemplateActionDocument,
  PutTemplateActionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3680, __c115, 0) as any as S.Schema<PutTemplateActionRequest>,
  output: __S(3520, __c110, 0) as any as S.Schema<TemplateActionDocument>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutTemplateAction",
  telemetry: TELEMETRY,
  span: "PutTemplateAction",
}));

export type RemoveSourceServerActionError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Remove source server post migration custom action.
 */
export const removeSourceServerAction: API.OperationMethod<
  RemoveSourceServerActionRequest & RegionInput,
  RemoveSourceServerActionResponse,
  RemoveSourceServerActionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3712, __c116, 0) as any as S.Schema<RemoveSourceServerActionRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<RemoveSourceServerActionResponse>,
  errors: [ResourceNotFoundException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveSourceServerAction",
  telemetry: TELEMETRY,
  span: "RemoveSourceServerAction",
}));

export type RemoveTemplateActionError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Remove template post migration custom action.
 */
export const removeTemplateAction: API.OperationMethod<
  RemoveTemplateActionRequest & RegionInput,
  RemoveTemplateActionResponse,
  RemoveTemplateActionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3840, __c120, 0) as any as S.Schema<RemoveTemplateActionRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<RemoveTemplateActionResponse>,
  errors: [ResourceNotFoundException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RemoveTemplateAction",
  telemetry: TELEMETRY,
  span: "RemoveTemplateAction",
}));

export type ResumeReplicationError =
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Resume Replication.
 */
export const resumeReplication: API.OperationMethod<
  ResumeReplicationRequest & RegionInput,
  SourceServer,
  ResumeReplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3872, __c121, 0) as any as S.Schema<ResumeReplicationRequest>,
  output: __S(664, __c20, 24) as any as S.Schema<SourceServer>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ResumeReplication",
  telemetry: TELEMETRY,
  span: "ResumeReplication",
}));

export type RetryDataReplicationError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Causes the data replication initiation sequence to begin immediately upon next Handshake for specified SourceServer IDs, regardless of when the previous initiation started. This command will not work if the SourceServer is not stalled or is in a DISCONNECTED or STOPPED state.
 */
export const retryDataReplication: API.OperationMethod<
  RetryDataReplicationRequest & RegionInput,
  SourceServer,
  RetryDataReplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3904, __c122, 0) as any as S.Schema<RetryDataReplicationRequest>,
  output: __S(664, __c20, 24) as any as S.Schema<SourceServer>,
  errors: [ResourceNotFoundException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RetryDataReplication",
  telemetry: TELEMETRY,
  span: "RetryDataReplication",
}));

export type StartCutoverError =
  | ConflictException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Launches a Cutover Instance for specific Source Servers. This command starts a LAUNCH job whose initiatedBy property is StartCutover and changes the SourceServer.lifeCycle.state property to CUTTING_OVER.
 */
export const startCutover: API.OperationMethod<
  StartCutoverRequest & RegionInput,
  StartCutoverResponse,
  StartCutoverError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3936, __c123, 0) as any as S.Schema<StartCutoverRequest>,
  output: __S(3968, __c124, 0) as any as S.Schema<StartCutoverResponse>,
  errors: [ConflictException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartCutover",
  telemetry: TELEMETRY,
  span: "StartCutover",
}));

export type StartExportError =
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Start export.
 */
export const startExport: API.OperationMethod<
  StartExportRequest & RegionInput,
  StartExportResponse,
  StartExportError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4000, __c125, 0) as any as S.Schema<StartExportRequest>,
  output: __S(4001, __c125, 1) as any as S.Schema<StartExportResponse>,
  errors: [ServiceQuotaExceededException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartExport",
  telemetry: TELEMETRY,
  span: "StartExport",
}));

export type StartImportError =
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Start import.
 */
export const startImport: API.OperationMethod<
  StartImportRequest & RegionInput,
  StartImportResponse,
  StartImportError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4032, __c126, 0) as any as S.Schema<StartImportRequest>,
  output: __S(4033, __c126, 1) as any as S.Schema<StartImportResponse>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartImport",
  telemetry: TELEMETRY,
  span: "StartImport",
}));

export type StartImportFileEnrichmentError =
  | AccessDeniedException
  | ConflictException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts an import file enrichment job to process and enrich network migration import files with additional metadata and IP assignment strategies.
 */
export const startImportFileEnrichment: API.OperationMethod<
  StartImportFileEnrichmentRequest & RegionInput,
  StartImportFileEnrichmentResponse,
  StartImportFileEnrichmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4064, __c127, 0) as any as S.Schema<StartImportFileEnrichmentRequest>,
  output: __S(4096, __c128, 0) as any as S.Schema<StartImportFileEnrichmentResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartImportFileEnrichment",
  telemetry: TELEMETRY,
  span: "StartImportFileEnrichment",
}));

export type StartNetworkMigrationAnalysisError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a network migration analysis job to evaluate connectivity and compatibility of the migration mappings.
 */
export const startNetworkMigrationAnalysis: API.OperationMethod<
  StartNetworkMigrationAnalysisRequest & RegionInput,
  StartNetworkMigrationAnalysisResponse,
  StartNetworkMigrationAnalysisError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4128, __c129, 0) as any as S.Schema<StartNetworkMigrationAnalysisRequest>,
  output: __S(4096, __c128, 0) as any as S.Schema<StartNetworkMigrationAnalysisResponse>,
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
  operationName: "StartNetworkMigrationAnalysis",
  telemetry: TELEMETRY,
  span: "StartNetworkMigrationAnalysis",
}));

export type StartNetworkMigrationCodeGenerationError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a code generation job to convert network migration mappings into infrastructure-as-code templates.
 */
export const startNetworkMigrationCodeGeneration: API.OperationMethod<
  StartNetworkMigrationCodeGenerationRequest & RegionInput,
  StartNetworkMigrationCodeGenerationResponse,
  StartNetworkMigrationCodeGenerationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4160, __c130, 0) as any as S.Schema<StartNetworkMigrationCodeGenerationRequest>,
  output: __S(4096, __c128, 0) as any as S.Schema<StartNetworkMigrationCodeGenerationResponse>,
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
  operationName: "StartNetworkMigrationCodeGeneration",
  telemetry: TELEMETRY,
  span: "StartNetworkMigrationCodeGeneration",
}));

export type StartNetworkMigrationDeploymentError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a deployment job to create the target network infrastructure based on the generated code templates.
 */
export const startNetworkMigrationDeployment: API.OperationMethod<
  StartNetworkMigrationDeploymentRequest & RegionInput,
  StartNetworkMigrationDeployerJobResponse,
  StartNetworkMigrationDeploymentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4192, __c131, 0) as any as S.Schema<StartNetworkMigrationDeploymentRequest>,
  output: __S(4096, __c128, 0) as any as S.Schema<StartNetworkMigrationDeployerJobResponse>,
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
  operationName: "StartNetworkMigrationDeployment",
  telemetry: TELEMETRY,
  span: "StartNetworkMigrationDeployment",
}));

export type StartNetworkMigrationMappingError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts the network migration mapping process for a given network migration execution.
 */
export const startNetworkMigrationMapping: API.OperationMethod<
  StartNetworkMigrationMappingRequest & RegionInput,
  StartNetworkMigrationMappingResponse,
  StartNetworkMigrationMappingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4288, __c134, 0) as any as S.Schema<StartNetworkMigrationMappingRequest>,
  output: __S(4096, __c128, 0) as any as S.Schema<StartNetworkMigrationMappingResponse>,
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
  operationName: "StartNetworkMigrationMapping",
  telemetry: TELEMETRY,
  span: "StartNetworkMigrationMapping",
}));

export type StartNetworkMigrationMappingUpdateError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts a job to apply customer modifications to network migration mappings, such as changing properties.
 */
export const startNetworkMigrationMappingUpdate: API.OperationMethod<
  StartNetworkMigrationMappingUpdateRequest & RegionInput,
  StartNetworkMigrationMappingUpdateResponse,
  StartNetworkMigrationMappingUpdateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4337, __c135, 17) as any as S.Schema<StartNetworkMigrationMappingUpdateRequest>,
  output: __S(4096, __c128, 0) as any as S.Schema<StartNetworkMigrationMappingUpdateResponse>,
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
  operationName: "StartNetworkMigrationMappingUpdate",
  telemetry: TELEMETRY,
  span: "StartNetworkMigrationMappingUpdate",
}));

export type StartRemoteSourceActionJobError =
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Starts a job that runs a source action on source servers through a connector.
 */
export const startRemoteSourceActionJob: API.OperationMethod<
  StartRemoteSourceActionJobRequest & RegionInput,
  StartRemoteSourceActionJobResponse,
  StartRemoteSourceActionJobError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4352, __c136, 0) as any as S.Schema<StartRemoteSourceActionJobRequest>,
  output: __S(4353, __c136, 1) as any as S.Schema<StartRemoteSourceActionJobResponse>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartRemoteSourceActionJob",
  telemetry: TELEMETRY,
  span: "StartRemoteSourceActionJob",
}));

export type StartReplicationError =
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Start replication for source server irrespective of its replication type.
 */
export const startReplication: API.OperationMethod<
  StartReplicationRequest & RegionInput,
  SourceServer,
  StartReplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4384, __c137, 0) as any as S.Schema<StartReplicationRequest>,
  output: __S(664, __c20, 24) as any as S.Schema<SourceServer>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartReplication",
  telemetry: TELEMETRY,
  span: "StartReplication",
}));

export type StartTestError =
  | ConflictException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Launches a Test Instance for specific Source Servers. This command starts a LAUNCH job whose initiatedBy property is StartTest and changes the SourceServer.lifeCycle.state property to TESTING.
 */
export const startTest: API.OperationMethod<
  StartTestRequest & RegionInput,
  StartTestResponse,
  StartTestError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4416, __c138, 0) as any as S.Schema<StartTestRequest>,
  output: __S(3968, __c124, 0) as any as S.Schema<StartTestResponse>,
  errors: [ConflictException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartTest",
  telemetry: TELEMETRY,
  span: "StartTest",
}));

export type StopReplicationError =
  | ConflictException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Stop Replication.
 */
export const stopReplication: API.OperationMethod<
  StopReplicationRequest & RegionInput,
  SourceServer,
  StopReplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4448, __c139, 0) as any as S.Schema<StopReplicationRequest>,
  output: __S(664, __c20, 24) as any as S.Schema<SourceServer>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopReplication",
  telemetry: TELEMETRY,
  span: "StopReplication",
}));

export type TagResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Adds or overwrites only the specified tags for the specified Application Migration Service resource or resources. When you specify an existing tag key, the value is overwritten with the new value. Each resource can have a maximum of 50 tags. Each tag consists of a key and optional value.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4480, __c140, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<TagResourceResponse>,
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

export type TerminateTargetInstancesError =
  | ConflictException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Starts a job that terminates specific launched EC2 Test and Cutover instances. This command will not work for any Source Server with a lifecycle.state of TESTING, CUTTING_OVER, or CUTOVER.
 */
export const terminateTargetInstances: API.OperationMethod<
  TerminateTargetInstancesRequest & RegionInput,
  TerminateTargetInstancesResponse,
  TerminateTargetInstancesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4512, __c141, 0) as any as S.Schema<TerminateTargetInstancesRequest>,
  output: __S(3968, __c124, 0) as any as S.Schema<TerminateTargetInstancesResponse>,
  errors: [ConflictException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TerminateTargetInstances",
  telemetry: TELEMETRY,
  span: "TerminateTargetInstances",
}));

export type UnarchiveApplicationError =
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Unarchive application.
 */
export const unarchiveApplication: API.OperationMethod<
  UnarchiveApplicationRequest & RegionInput,
  Application,
  UnarchiveApplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4544, __c142, 0) as any as S.Schema<UnarchiveApplicationRequest>,
  output: __S(3777, __c118, 1) as any as S.Schema<Application>,
  errors: [ResourceNotFoundException, ServiceQuotaExceededException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UnarchiveApplication",
  telemetry: TELEMETRY,
  span: "UnarchiveApplication",
}));

export type UnarchiveWaveError =
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Unarchive wave.
 */
export const unarchiveWave: API.OperationMethod<
  UnarchiveWaveRequest & RegionInput,
  Wave,
  UnarchiveWaveError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4576, __c143, 0) as any as S.Schema<UnarchiveWaveRequest>,
  output: __S(4257, __c133, 1) as any as S.Schema<Wave>,
  errors: [ResourceNotFoundException, ServiceQuotaExceededException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UnarchiveWave",
  telemetry: TELEMETRY,
  span: "UnarchiveWave",
}));

export type UntagResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified set of tags from the specified set of Application Migration Service resources.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(129, __c4, 1) as any as S.Schema<UntagResourceRequest>,
  output: __S(96, __c3, 0) as any as S.Schema<UntagResourceResponse>,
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

export type UpdateApplicationError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Update application.
 */
export const updateApplication: API.OperationMethod<
  UpdateApplicationRequest & RegionInput,
  Application,
  UpdateApplicationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c5, 0) as any as S.Schema<UpdateApplicationRequest>,
  output: __S(3777, __c118, 1) as any as S.Schema<Application>,
  errors: [ConflictException, ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateApplication",
  telemetry: TELEMETRY,
  span: "UpdateApplication",
}));

export type UpdateConnectorError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Update Connector.
 */
export const updateConnector: API.OperationMethod<
  UpdateConnectorRequest & RegionInput,
  Connector,
  UpdateConnectorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c6, 0) as any as S.Schema<UpdateConnectorRequest>,
  output: __S(737, __c23, 1) as any as S.Schema<Connector>,
  errors: [ResourceNotFoundException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateConnector",
  telemetry: TELEMETRY,
  span: "UpdateConnector",
}));

export type UpdateLaunchConfigurationError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Updates multiple LaunchConfigurations by Source Server ID.
 *
 * bootMode valid values are `LEGACY_BIOS | UEFI | USE_SOURCE`
 */
export const updateLaunchConfiguration: API.OperationMethod<
  UpdateLaunchConfigurationRequest & RegionInput,
  LaunchConfiguration,
  UpdateLaunchConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c7, 0) as any as S.Schema<UpdateLaunchConfigurationRequest>,
  output: __S(1920, __c60, 0) as any as S.Schema<LaunchConfiguration>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateLaunchConfiguration",
  telemetry: TELEMETRY,
  span: "UpdateLaunchConfiguration",
}));

export type UpdateLaunchConfigurationDefaultsError =
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Updates the launch configuration defaults of a source server. They apply only to disk mappings created later in the source server's Amazon Elastic Compute Cloud (Amazon EC2) launch template, and members you omit keep their current values.
 */
export const updateLaunchConfigurationDefaults: API.OperationMethod<
  UpdateLaunchConfigurationDefaultsRequest & RegionInput,
  UpdateLaunchConfigurationDefaultsResponse,
  UpdateLaunchConfigurationDefaultsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c8, 0) as any as S.Schema<UpdateLaunchConfigurationDefaultsRequest>,
  output: __S(1985, __c62, 1) as any as S.Schema<UpdateLaunchConfigurationDefaultsResponse>,
  errors: [ResourceNotFoundException, UninitializedAccountException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateLaunchConfigurationDefaults",
  telemetry: TELEMETRY,
  span: "UpdateLaunchConfigurationDefaults",
}));

export type UpdateLaunchConfigurationTemplateError =
  | AccessDeniedException
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing Launch Configuration Template by ID.
 */
export const updateLaunchConfigurationTemplate: API.OperationMethod<
  UpdateLaunchConfigurationTemplateRequest & RegionInput,
  LaunchConfigurationTemplate,
  UpdateLaunchConfigurationTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c9, 0) as any as S.Schema<UpdateLaunchConfigurationTemplateRequest>,
  output: __S(865, __c27, 1) as any as S.Schema<LaunchConfigurationTemplate>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateLaunchConfigurationTemplate",
  telemetry: TELEMETRY,
  span: "UpdateLaunchConfigurationTemplate",
}));

export type UpdateNetworkMigrationDefinitionError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates an existing network migration definition with new source or target configurations.
 */
export const updateNetworkMigrationDefinition: API.OperationMethod<
  UpdateNetworkMigrationDefinitionRequest & RegionInput,
  NetworkMigrationDefinition,
  UpdateNetworkMigrationDefinitionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(322, __c10, 2) as any as S.Schema<UpdateNetworkMigrationDefinitionRequest>,
  output: __S(966, __c30, 6) as any as S.Schema<NetworkMigrationDefinition>,
  errors: [AccessDeniedException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateNetworkMigrationDefinition",
  telemetry: TELEMETRY,
  span: "UpdateNetworkMigrationDefinition",
}));

export type UpdateNetworkMigrationMapperSegmentError =
  | AccessDeniedException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates a mapper segment's configuration, such as changing its scope tags.
 */
export const updateNetworkMigrationMapperSegment: API.OperationMethod<
  UpdateNetworkMigrationMapperSegmentRequest & RegionInput,
  NetworkMigrationMapperSegment,
  UpdateNetworkMigrationMapperSegmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c11, 0) as any as S.Schema<UpdateNetworkMigrationMapperSegmentRequest>,
  output: __S(3072, __c96, 0) as any as S.Schema<NetworkMigrationMapperSegment>,
  errors: [AccessDeniedException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateNetworkMigrationMapperSegment",
  telemetry: TELEMETRY,
  span: "UpdateNetworkMigrationMapperSegment",
}));

export type UpdateRemoteSourceActionError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Updates a source action.
 */
export const updateRemoteSourceAction: API.OperationMethod<
  UpdateRemoteSourceActionRequest & RegionInput,
  UpdateRemoteSourceActionResponse,
  UpdateRemoteSourceActionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c12, 0) as any as S.Schema<UpdateRemoteSourceActionRequest>,
  output: __S(1056, __c33, 0) as any as S.Schema<UpdateRemoteSourceActionResponse>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateRemoteSourceAction",
  telemetry: TELEMETRY,
  span: "UpdateRemoteSourceAction",
}));

export type UpdateReplicationConfigurationError =
  | AccessDeniedException
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Allows you to update multiple ReplicationConfigurations by Source Server ID.
 */
export const updateReplicationConfiguration: API.OperationMethod<
  UpdateReplicationConfigurationRequest & RegionInput,
  ReplicationConfiguration,
  UpdateReplicationConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c13, 0) as any as S.Schema<UpdateReplicationConfigurationRequest>,
  output: __S(2178, __c68, 2) as any as S.Schema<ReplicationConfiguration>,
  errors: [
    AccessDeniedException,
    ConflictException,
    ResourceNotFoundException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateReplicationConfiguration",
  telemetry: TELEMETRY,
  span: "UpdateReplicationConfiguration",
}));

export type UpdateReplicationConfigurationTemplateError =
  | AccessDeniedException
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Updates a ReplicationConfigurationTemplate by ID.
 */
export const updateReplicationConfigurationTemplate: API.OperationMethod<
  UpdateReplicationConfigurationTemplateRequest & RegionInput,
  ReplicationConfigurationTemplate,
  UpdateReplicationConfigurationTemplateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c15, 0) as any as S.Schema<UpdateReplicationConfigurationTemplateRequest>,
  output: __S(1120, __c35, 0) as any as S.Schema<ReplicationConfigurationTemplate>,
  errors: [
    AccessDeniedException,
    ResourceNotFoundException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateReplicationConfigurationTemplate",
  telemetry: TELEMETRY,
  span: "UpdateReplicationConfigurationTemplate",
}));

export type UpdateSourceServerError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Update Source Server.
 */
export const updateSourceServer: API.OperationMethod<
  UpdateSourceServerRequest & RegionInput,
  SourceServer,
  UpdateSourceServerError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c16, 0) as any as S.Schema<UpdateSourceServerRequest>,
  output: __S(664, __c20, 24) as any as S.Schema<SourceServer>,
  errors: [ConflictException, ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSourceServer",
  telemetry: TELEMETRY,
  span: "UpdateSourceServer",
}));

export type UpdateSourceServerReplicationTypeError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | ValidationException
  | CommonErrors;
/**
 * Allows you to change between the AGENT_BASED replication type and the SNAPSHOT_SHIPPING replication type.
 *
 * SNAPSHOT_SHIPPING should be used for agentless replication.
 */
export const updateSourceServerReplicationType: API.OperationMethod<
  UpdateSourceServerReplicationTypeRequest & RegionInput,
  SourceServer,
  UpdateSourceServerReplicationTypeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c17, 0) as any as S.Schema<UpdateSourceServerReplicationTypeRequest>,
  output: __S(664, __c20, 24) as any as S.Schema<SourceServer>,
  errors: [
    ConflictException,
    ResourceNotFoundException,
    UninitializedAccountException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSourceServerReplicationType",
  telemetry: TELEMETRY,
  span: "UpdateSourceServerReplicationType",
}));

export type UpdateWaveError =
  | ConflictException
  | ResourceNotFoundException
  | UninitializedAccountException
  | CommonErrors;
/**
 * Update wave.
 */
export const updateWave: API.OperationMethod<
  UpdateWaveRequest & RegionInput,
  Wave,
  UpdateWaveError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(576, __c18, 0) as any as S.Schema<UpdateWaveRequest>,
  output: __S(4257, __c133, 1) as any as S.Schema<Wave>,
  errors: [ConflictException, ResourceNotFoundException, UninitializedAccountException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateWave",
  telemetry: TELEMETRY,
  span: "UpdateWave",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          message: S.optional(S.String),
          code: S.optional(S.String),
          resourceId: S.optional(S.String),
          resourceType: S.optional(S.String),
        }),
      ).annotate({ identifier: "ErrorDetails" });
    case 1:
      return S.Array(__S(0, __c0, 0));
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          waveID: S.String,
          applicationIDs: __S(64, __c2, 0),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/AssociateApplications" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AssociateApplicationsRequest" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({
        identifier: "AssociateApplicationsResponse",
      });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.Array(SensitiveString);
    case 1:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tagKeys: __S(128, __c4, 0).pipe(T.HttpQuery("tagKeys")),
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
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          applicationID: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateApplication" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateApplicationRequest" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          connectorID: S.String,
          name: S.optional(S.String),
          ssmCommandConfig: S.optional(__S(736, __c23, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/UpdateConnector" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateConnectorRequest" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.String,
          name: S.optional(S.String),
          launchDisposition: S.optional(S.String),
          targetInstanceTypeRightSizingMethod: S.optional(S.String),
          copyPrivateIp: S.optional(S.Boolean),
          copyTags: S.optional(S.Boolean),
          licensing: S.optional(__S(898, __c28, 2)),
          bootMode: S.optional(S.String),
          postLaunchActions: S.optional(__S(897, __c28, 1)),
          enableMapAutoTagging: S.optional(S.Boolean),
          mapAutoTaggingMpeID: S.optional(S.String),
          mapAutoTaggingKey: S.optional(S.String),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateLaunchConfiguration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateLaunchConfigurationRequest" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.String,
          accountID: S.optional(S.String),
          smallVolumeMaxSize: S.optional(S.Number),
          smallVolumeConfiguration: S.optional(__S(1984, __c62, 0)),
          largeVolumeConfiguration: S.optional(__S(1984, __c62, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateLaunchConfigurationDefaults" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateLaunchConfigurationDefaultsRequest" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          launchConfigurationTemplateID: S.String,
          postLaunchActions: S.optional(__S(897, __c28, 1)),
          enableMapAutoTagging: S.optional(S.Boolean),
          mapAutoTaggingMpeID: S.optional(S.String),
          mapAutoTaggingKey: S.optional(S.String),
          launchDisposition: S.optional(S.String),
          targetInstanceTypeRightSizingMethod: S.optional(S.String),
          copyPrivateIp: S.optional(S.Boolean),
          associatePublicIpAddress: S.optional(S.Boolean),
          copyTags: S.optional(S.Boolean),
          licensing: S.optional(__S(898, __c28, 2)),
          bootMode: S.optional(S.String),
          smallVolumeMaxSize: S.optional(S.Number),
          smallVolumeConf: S.optional(__S(864, __c27, 0)),
          largeVolumeConf: S.optional(__S(864, __c27, 0)),
          enableParametersEncryption: S.optional(S.Boolean),
          parametersEncryptionKey: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateLaunchConfigurationTemplate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateLaunchConfigurationTemplateRequest" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ s3Bucket: S.optional(S.String), s3BucketOwner: S.optional(S.String) }),
      ).annotate({ identifier: "TargetS3ConfigurationUpdate" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          topology: S.optional(S.String),
          inboundCidr: S.optional(S.String),
          outboundCidr: S.optional(S.String),
          inspectionCidr: S.optional(S.String),
        }),
      ).annotate({ identifier: "TargetNetworkUpdate" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          networkMigrationDefinitionID: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          sourceConfigurations: S.optional(__S(961, __c30, 1)),
          targetS3Configuration: S.optional(__S(320, __c10, 0)),
          targetNetwork: S.optional(__S(321, __c10, 1)),
          targetDeployment: S.optional(S.String),
          vpcProvisioningStrategy: S.optional(S.String),
          cidrMappings: S.optional(__S(965, __c30, 5)),
          scopeTags: S.optional(__S(3808, __c119, 0)),
          definitionType: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-migration/UpdateNetworkMigrationDefinition" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateNetworkMigrationDefinitionRequest" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkMigrationDefinitionID: S.String,
          networkMigrationExecutionID: S.String,
          segmentID: S.String,
          scopeTags: S.optional(__S(3808, __c119, 0)),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/network-migration/UpdateNetworkMigrationMapperSegment",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateNetworkMigrationMapperSegmentRequest" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          remoteSourceActionID: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          ssmParameterName: S.optional(S.String),
          timeoutSeconds: S.optional(S.Number),
          operatingSystem: S.optional(S.String),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateRemoteSourceAction" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateRemoteSourceActionRequest" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.String,
          name: S.optional(S.String),
          stagingAreaSubnetId: S.optional(S.String),
          associateDefaultSecurityGroup: S.optional(S.Boolean),
          replicationServersSecurityGroupsIDs: S.optional(__S(64, __c2, 0)),
          replicationServerInstanceType: S.optional(S.String),
          useDedicatedReplicationServer: S.optional(S.Boolean),
          defaultLargeStagingDiskType: S.optional(S.String),
          replicatedDisks: S.optional(__S(2177, __c68, 1)),
          ebsEncryption: S.optional(S.String),
          ebsEncryptionKeyArn: S.optional(S.String),
          bandwidthThrottling: S.optional(S.Number),
          dataPlaneRouting: S.optional(S.String),
          createPublicIP: S.optional(S.Boolean),
          stagingAreaTags: S.optional(__S(3808, __c119, 0)),
          useFipsEndpoint: S.optional(S.Boolean),
          accountID: S.optional(S.String),
          internetProtocol: S.optional(S.String),
          storeSnapshotOnLocalZone: S.optional(S.Boolean),
          outpostSnapshotLocation: S.optional(S.String),
          storageConfiguration: S.optional(__S(1153, __c36, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateReplicationConfiguration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateReplicationConfigurationRequest" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          applicationID: S.String,
          sourceServerIDs: __S(64, __c2, 0),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/AssociateSourceServers" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AssociateSourceServersRequest" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          replicationConfigurationTemplateID: S.String,
          arn: S.optional(S.String),
          stagingAreaSubnetId: S.optional(S.String),
          associateDefaultSecurityGroup: S.optional(S.Boolean),
          replicationServersSecurityGroupsIDs: S.optional(__S(64, __c2, 0)),
          replicationServerInstanceType: S.optional(S.String),
          useDedicatedReplicationServer: S.optional(S.Boolean),
          defaultLargeStagingDiskType: S.optional(S.String),
          ebsEncryption: S.optional(S.String),
          ebsEncryptionKeyArn: S.optional(S.String),
          bandwidthThrottling: S.optional(S.Number),
          dataPlaneRouting: S.optional(S.String),
          createPublicIP: S.optional(S.Boolean),
          stagingAreaTags: S.optional(__S(3808, __c119, 0)),
          useFipsEndpoint: S.optional(S.Boolean),
          internetProtocol: S.optional(S.String),
          storeSnapshotOnLocalZone: S.optional(S.Boolean),
          outpostSnapshotLocation: S.optional(S.String),
          storageConfiguration: S.optional(__S(1153, __c36, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateReplicationConfigurationTemplate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateReplicationConfigurationTemplateRequest" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          accountID: S.optional(S.String),
          sourceServerID: S.String,
          connectorAction: S.optional(__S(663, __c20, 23)),
          userProvidedID: S.optional(S.String),
          fqdnForActionFramework: S.optional(S.String),
          platform: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateSourceServer" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateSourceServerRequest" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.String,
          replicationType: S.String,
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateSourceServerReplicationType" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateSourceServerReplicationTypeRequest" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          waveID: S.String,
          name: S.optional(S.String),
          description: S.optional(S.String),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/UpdateWave" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateWaveRequest" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ state: S.String })).annotate({
        identifier: "ChangeServerLifeCycleStateSourceServerLifecycle",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.String,
          lifeCycle: __S(608, __c19, 0),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ChangeServerLifeCycleState" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ChangeServerLifeCycleStateRequest" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          type: S.optional(S.String),
          name: S.optional(S.String),
          status: S.optional(S.String),
          error: S.optional(S.String),
          checkedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "LastKnownCheck" });
    case 1:
      return S.Array(__S(640, __c20, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ec2InstanceID: S.optional(S.String),
          jobID: S.optional(S.String),
          firstBoot: S.optional(S.String),
          lastKnownChecks: S.optional(__S(641, __c20, 1)),
          lastKnownFsxChecksStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "LaunchedInstance" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          deviceName: S.optional(S.String),
          totalStorageBytes: S.optional(S.Number),
          replicatedStorageBytes: S.optional(S.Number),
          rescannedStorageBytes: S.optional(S.Number),
          backloggedStorageBytes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "DataReplicationInfoReplicatedDisk" });
    case 4:
      return S.Array(__S(643, __c20, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ name: S.optional(S.String), status: S.optional(S.String) }),
      ).annotate({ identifier: "DataReplicationInitiationStep" });
    case 6:
      return S.Array(__S(645, __c20, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          startDateTime: S.optional(S.String),
          nextAttemptDateTime: S.optional(S.String),
          steps: S.optional(__S(646, __c20, 6)),
        }),
      ).annotate({ identifier: "DataReplicationInitiation" });
    case 8:
      return S.suspend(() =>
        S.Struct({ error: S.optional(S.String), rawError: S.optional(S.String) }),
      ).annotate({ identifier: "DataReplicationError" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          lagDuration: S.optional(S.String),
          etaDateTime: S.optional(S.String),
          replicatedDisks: S.optional(__S(644, __c20, 4)),
          dataReplicationState: S.optional(S.String),
          dataReplicationInitiation: S.optional(__S(647, __c20, 7)),
          dataReplicationError: S.optional(__S(648, __c20, 8)),
          lastSnapshotDateTime: S.optional(S.String),
          replicatorId: S.optional(S.String),
          stagingOutpostArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "DataReplicationInfo" });
    case 10:
      return S.suspend(() =>
        S.Struct({ apiCallDateTime: S.optional(S.String), jobID: S.optional(S.String) }),
      ).annotate({ identifier: "LifeCycleLastTestInitiated" });
    case 11:
      return S.suspend(() => S.Struct({ apiCallDateTime: S.optional(S.String) })).annotate({
        identifier: "LifeCycleLastTestReverted",
      });
    case 12:
      return S.suspend(() =>
        S.Struct({
          initiated: S.optional(__S(650, __c20, 10)),
          reverted: S.optional(__S(651, __c20, 11)),
          finalized: S.optional(__S(651, __c20, 11)),
        }),
      ).annotate({ identifier: "LifeCycleLastTest" });
    case 13:
      return S.suspend(() =>
        S.Struct({
          addedToServiceDateTime: S.optional(S.String),
          firstByteDateTime: S.optional(S.String),
          elapsedReplicationDuration: S.optional(S.String),
          lastSeenByServiceDateTime: S.optional(S.String),
          lastTest: S.optional(__S(652, __c20, 12)),
          lastCutover: S.optional(__S(652, __c20, 12)),
          state: S.optional(S.String),
        }),
      ).annotate({ identifier: "LifeCycle" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          fqdn: S.optional(S.String),
          hostname: S.optional(S.String),
          vmWareUuid: S.optional(S.String),
          awsInstanceID: S.optional(S.String),
          vmPath: S.optional(S.String),
        }),
      ).annotate({ identifier: "IdentificationHints" });
    case 15:
      return S.suspend(() =>
        S.Struct({
          macAddress: S.optional(S.String),
          ips: S.optional(__S(64, __c2, 0)),
          isPrimary: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "NetworkInterface" });
    case 16:
      return S.Array(__S(655, __c20, 15));
    case 17:
      return S.suspend(() =>
        S.Struct({ deviceName: S.optional(S.String), bytes: S.optional(S.Number) }),
      ).annotate({ identifier: "Disk" });
    case 18:
      return S.Array(__S(657, __c20, 17));
    case 19:
      return S.suspend(() =>
        S.Struct({ cores: S.optional(S.Number), modelName: S.optional(S.String) }),
      ).annotate({ identifier: "CPU" });
    case 20:
      return S.Array(__S(659, __c20, 19));
    case 21:
      return S.suspend(() => S.Struct({ fullString: S.optional(S.String) })).annotate({
        identifier: "OS",
      });
    case 22:
      return S.suspend(() =>
        S.Struct({
          lastUpdatedDateTime: S.optional(S.String),
          recommendedInstanceType: S.optional(S.String),
          identificationHints: S.optional(__S(654, __c20, 14)),
          networkInterfaces: S.optional(__S(656, __c20, 16)),
          disks: S.optional(__S(658, __c20, 18)),
          cpus: S.optional(__S(660, __c20, 20)),
          ramBytes: S.optional(S.Number),
          os: S.optional(__S(661, __c20, 21)),
        }),
      ).annotate({ identifier: "SourceProperties" });
    case 23:
      return S.suspend(() =>
        S.Struct({
          credentialsSecretArn: S.optional(S.String),
          connectorArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "SourceServerConnectorAction" });
    case 24:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.optional(S.String),
          arn: S.optional(S.String),
          isArchived: S.optional(S.Boolean),
          tags: S.optional(__S(3808, __c119, 0)),
          launchedInstance: S.optional(__S(642, __c20, 2)),
          dataReplicationInfo: S.optional(__S(649, __c20, 9)),
          lifeCycle: S.optional(__S(653, __c20, 13)),
          sourceProperties: S.optional(__S(662, __c20, 22)),
          replicationType: S.optional(S.String),
          vcenterClientID: S.optional(S.String),
          applicationID: S.optional(S.String),
          userProvidedID: S.optional(S.String),
          fqdnForActionFramework: S.optional(S.String),
          connectorAction: S.optional(__S(663, __c20, 23)),
        }),
      ).annotate({ identifier: "SourceServer" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          tags: S.optional(__S(3808, __c119, 0)),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/CreateApplication" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateApplicationRequest" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          ssmInstanceID: S.String,
          tags: S.optional(__S(3808, __c119, 0)),
          ssmCommandConfig: S.optional(__S(736, __c23, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/CreateConnector" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateConnectorRequest" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          s3OutputEnabled: S.Boolean,
          outputS3BucketName: S.optional(S.String),
          cloudWatchOutputEnabled: S.Boolean,
          cloudWatchLogGroupName: S.optional(S.String),
        }),
      ).annotate({ identifier: "ConnectorSsmCommandConfig" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          connectorID: S.optional(S.String),
          name: S.optional(S.String),
          ssmInstanceID: S.optional(S.String),
          arn: S.optional(S.String),
          tags: S.optional(__S(3808, __c119, 0)),
          ssmCommandConfig: S.optional(__S(736, __c23, 0)),
        }),
      ).annotate({ identifier: "Connector" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          postLaunchActions: S.optional(__S(897, __c28, 1)),
          enableMapAutoTagging: S.optional(S.Boolean),
          mapAutoTaggingMpeID: S.optional(S.String),
          mapAutoTaggingKey: S.optional(S.String),
          tags: S.optional(__S(3808, __c119, 0)),
          launchDisposition: S.optional(S.String),
          targetInstanceTypeRightSizingMethod: S.optional(S.String),
          copyPrivateIp: S.optional(S.Boolean),
          associatePublicIpAddress: S.optional(S.Boolean),
          copyTags: S.optional(S.Boolean),
          licensing: S.optional(__S(898, __c28, 2)),
          bootMode: S.optional(S.String),
          smallVolumeMaxSize: S.optional(S.Number),
          smallVolumeConf: S.optional(__S(864, __c27, 0)),
          largeVolumeConf: S.optional(__S(864, __c27, 0)),
          enableParametersEncryption: S.optional(S.Boolean),
          parametersEncryptionKey: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/CreateLaunchConfigurationTemplate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateLaunchConfigurationTemplateRequest" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ parameterType: S.String, parameterName: S.String }),
      ).annotate({ identifier: "SsmParameterStoreParameter" });
    case 1:
      return S.Array(__S(800, __c25, 0));
    case 2:
      return S.Record(S.String, /*@__PURE__*/ __S(801, __c25, 1).pipe(S.optional));
    case 3:
      return S.Union([/*@__PURE__*/ S.Struct({ dynamicPath: S.String })]);
    case 4:
      return S.Record(S.String, /*@__PURE__*/ __S(803, __c25, 3).pipe(S.optional));
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          actionName: S.String,
          ssmDocumentName: S.String,
          timeoutSeconds: S.optional(S.Number),
          mustSucceedForCutover: S.optional(S.Boolean),
          parameters: S.optional(__S(802, __c25, 2)),
          externalParameters: S.optional(__S(804, __c25, 4)),
        }),
      ).annotate({ identifier: "SsmDocument" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          volumeType: S.optional(S.String),
          iops: S.optional(S.Number),
          throughput: S.optional(S.Number),
          volumeInitializationRate: S.optional(S.Number),
          deleteOnTermination: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "LaunchTemplateDiskConf" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          launchConfigurationTemplateID: S.String,
          arn: S.optional(S.String),
          postLaunchActions: S.optional(__S(897, __c28, 1)),
          enableMapAutoTagging: S.optional(S.Boolean),
          mapAutoTaggingMpeID: S.optional(S.String),
          mapAutoTaggingKey: S.optional(S.String),
          tags: S.optional(__S(3808, __c119, 0)),
          ec2LaunchTemplateID: S.optional(S.String),
          launchDisposition: S.optional(S.String),
          targetInstanceTypeRightSizingMethod: S.optional(S.String),
          copyPrivateIp: S.optional(S.Boolean),
          associatePublicIpAddress: S.optional(S.Boolean),
          copyTags: S.optional(S.Boolean),
          licensing: S.optional(__S(898, __c28, 2)),
          bootMode: S.optional(S.String),
          smallVolumeMaxSize: S.optional(S.Number),
          smallVolumeConf: S.optional(__S(864, __c27, 0)),
          largeVolumeConf: S.optional(__S(864, __c27, 0)),
          enableParametersEncryption: S.optional(S.Boolean),
          parametersEncryptionKey: S.optional(S.String),
        }),
      ).annotate({ identifier: "LaunchConfigurationTemplate" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(832, __c26, 0));
    case 1:
      return S.suspend(() =>
        S.Struct({
          deployment: S.optional(S.String),
          s3LogBucket: S.optional(S.String),
          s3OutputKeyPrefix: S.optional(S.String),
          cloudWatchLogGroupName: S.optional(S.String),
          ssmDocuments: S.optional(__S(896, __c28, 0)),
        }),
      ).annotate({ identifier: "PostLaunchActions" });
    case 2:
      return S.suspend(() => S.Struct({ osByol: S.optional(S.Boolean) })).annotate({
        identifier: "Licensing",
      });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          name: S.String,
          description: S.optional(S.String),
          sourceConfigurations: S.optional(__S(961, __c30, 1)),
          definitionType: S.optional(S.String),
          targetS3Configuration: __S(962, __c30, 2),
          targetNetwork: __S(963, __c30, 3),
          targetDeployment: S.optional(S.String),
          vpcProvisioningStrategy: S.optional(S.String),
          cidrMappings: S.optional(__S(965, __c30, 5)),
          tags: S.optional(__S(3808, __c119, 0)),
          scopeTags: S.optional(__S(3808, __c119, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-migration/CreateNetworkMigrationDefinition" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateNetworkMigrationDefinitionRequest" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sourceEnvironment: S.String, sourceS3Configuration: __S(992, __c31, 0) }),
      ).annotate({ identifier: "SourceConfiguration" });
    case 1:
      return S.Array(__S(960, __c30, 0));
    case 2:
      return S.suspend(() => S.Struct({ s3Bucket: S.String, s3BucketOwner: S.String })).annotate({
        identifier: "TargetS3Configuration",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({
          topology: S.String,
          inboundCidr: S.optional(S.String),
          outboundCidr: S.optional(S.String),
          inspectionCidr: S.optional(S.String),
        }),
      ).annotate({ identifier: "TargetNetwork" });
    case 4:
      return S.suspend(() => S.Struct({ originalCidr: S.String, updatedCidr: S.String })).annotate({
        identifier: "CidrMapping",
      });
    case 5:
      return S.Array(__S(964, __c30, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          networkMigrationDefinitionID: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          sourceConfigurations: S.optional(__S(961, __c30, 1)),
          definitionType: S.optional(S.String),
          targetS3Configuration: S.optional(__S(962, __c30, 2)),
          targetNetwork: S.optional(__S(963, __c30, 3)),
          targetDeployment: S.optional(S.String),
          vpcProvisioningStrategy: S.optional(S.String),
          cidrMappings: S.optional(__S(965, __c30, 5)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          tags: S.optional(__S(3808, __c119, 0)),
          scopeTags: S.optional(__S(3808, __c119, 0)),
        }),
      ).annotate({ identifier: "NetworkMigrationDefinition" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ s3Bucket: S.String, s3BucketOwner: S.String, s3Key: S.String }),
      ).annotate({ identifier: "SourceS3Configuration" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          ssmParameterName: S.String,
          timeoutSeconds: S.optional(S.Number),
          operatingSystem: S.optional(S.String),
          tags: S.optional(__S(3808, __c119, 0)),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/CreateRemoteSourceAction" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateRemoteSourceActionRequest" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          remoteSourceActionID: S.optional(S.String),
          arn: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          ssmParameterName: S.optional(S.String),
          timeoutSeconds: S.optional(S.Number),
          operatingSystem: S.optional(S.String),
          tags: S.optional(__S(3808, __c119, 0)),
        }),
      ).annotate({ identifier: "CreateRemoteSourceActionResponse" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          stagingAreaSubnetId: S.String,
          associateDefaultSecurityGroup: S.Boolean,
          replicationServersSecurityGroupsIDs: __S(64, __c2, 0),
          replicationServerInstanceType: S.String,
          useDedicatedReplicationServer: S.Boolean,
          defaultLargeStagingDiskType: S.String,
          ebsEncryption: S.String,
          ebsEncryptionKeyArn: S.optional(S.String),
          bandwidthThrottling: S.Number,
          dataPlaneRouting: S.String,
          createPublicIP: S.Boolean,
          stagingAreaTags: __S(3808, __c119, 0),
          useFipsEndpoint: S.optional(S.Boolean),
          tags: S.optional(__S(3808, __c119, 0)),
          internetProtocol: S.optional(S.String),
          storeSnapshotOnLocalZone: S.optional(S.Boolean),
          outpostSnapshotLocation: S.optional(S.String),
          storageConfiguration: S.optional(__S(1153, __c36, 1)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/CreateReplicationConfigurationTemplate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateReplicationConfigurationTemplateRequest" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          replicationConfigurationTemplateID: S.String,
          arn: S.optional(S.String),
          stagingAreaSubnetId: S.optional(S.String),
          associateDefaultSecurityGroup: S.optional(S.Boolean),
          replicationServersSecurityGroupsIDs: S.optional(__S(64, __c2, 0)),
          replicationServerInstanceType: S.optional(S.String),
          useDedicatedReplicationServer: S.optional(S.Boolean),
          defaultLargeStagingDiskType: S.optional(S.String),
          ebsEncryption: S.optional(S.String),
          ebsEncryptionKeyArn: S.optional(S.String),
          bandwidthThrottling: S.optional(S.Number),
          dataPlaneRouting: S.optional(S.String),
          createPublicIP: S.optional(S.Boolean),
          stagingAreaTags: S.optional(__S(3808, __c119, 0)),
          useFipsEndpoint: S.optional(S.Boolean),
          tags: S.optional(__S(3808, __c119, 0)),
          internetProtocol: S.optional(S.String),
          storeSnapshotOnLocalZone: S.optional(S.Boolean),
          outpostSnapshotLocation: S.optional(S.String),
          storageConfiguration: S.optional(__S(1153, __c36, 1)),
        }),
      ).annotate({ identifier: "ReplicationConfigurationTemplate" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ storageVirtualMachineId: S.String, credentialsSecretArn: S.String }),
      ).annotate({ identifier: "FsxOntapConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({ storageType: S.String, fsxOntapConfiguration: S.optional(__S(1152, __c36, 0)) }),
      ).annotate({ identifier: "StorageConfiguration" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          tags: S.optional(__S(3808, __c119, 0)),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/CreateWave" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateWaveRequest" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ applicationID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteApplication" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteApplicationRequest" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ connectorID: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/DeleteConnector" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteConnectorRequest" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ jobID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/DeleteJob" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteJobRequest" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ launchConfigurationTemplateID: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteLaunchConfigurationTemplate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteLaunchConfigurationTemplateRequest" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkMigrationDefinitionID: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-migration/DeleteNetworkMigrationDefinition" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteNetworkMigrationDefinitionRequest" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ remoteSourceActionID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteRemoteSourceAction" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteRemoteSourceActionRequest" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ replicationConfigurationTemplateID: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteReplicationConfigurationTemplate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteReplicationConfigurationTemplateRequest" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sourceServerID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteSourceServer" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteSourceServerRequest" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ vcenterClientID: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteVcenterClient" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteVcenterClientRequest" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ waveID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/DeleteWave" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteWaveRequest" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          jobID: S.String,
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DescribeJobLogItems" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeJobLogItemsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.optional(S.String),
          conversionServerID: S.optional(S.String),
          targetInstanceID: S.optional(S.String),
          rawError: S.optional(S.String),
          attemptCount: S.optional(S.Number),
          maxAttemptsCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "JobLogEventData" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          logDateTime: S.optional(S.String),
          event: S.optional(S.String),
          eventData: S.optional(__S(1537, __c48, 1)),
        }),
      ).annotate({ identifier: "JobLog" });
    case 3:
      return S.Array(__S(1538, __c48, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(1539, __c48, 3)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "DescribeJobLogItemsResponse" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          jobIDs: S.optional(__S(64, __c2, 0)),
          fromDate: S.optional(S.String),
          toDate: S.optional(S.String),
        }),
      ).annotate({ identifier: "DescribeJobsRequestFilters" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          filters: S.optional(__S(1568, __c49, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/DescribeJobs" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeJobsRequest" });
    case 2:
      return S.Array(__S(1605, __c50, 5));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(1570, __c49, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "DescribeJobsResponse" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ssmDocument: S.optional(__S(832, __c26, 0)),
          ssmDocumentType: S.optional(S.String),
          executionID: S.optional(S.String),
          executionStatus: S.optional(S.String),
          failureReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "JobPostLaunchActionsLaunchStatus" });
    case 1:
      return S.Array(__S(1600, __c50, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ssmAgentDiscoveryDatetime: S.optional(S.String),
          postLaunchActionsLaunchStatusList: S.optional(__S(1601, __c50, 1)),
        }),
      ).annotate({ identifier: "PostLaunchActionsStatus" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.String,
          launchStatus: S.optional(S.String),
          launchedEc2InstanceID: S.optional(S.String),
          postLaunchActionsStatus: S.optional(__S(1602, __c50, 2)),
        }),
      ).annotate({ identifier: "ParticipatingServer" });
    case 4:
      return S.Array(__S(1603, __c50, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          jobID: S.String,
          arn: S.optional(S.String),
          type: S.optional(S.String),
          initiatedBy: S.optional(S.String),
          creationDateTime: S.optional(S.String),
          endDateTime: S.optional(S.String),
          status: S.optional(S.String),
          participatingServers: S.optional(__S(1604, __c50, 4)),
          tags: S.optional(__S(3808, __c119, 0)),
        }),
      ).annotate({ identifier: "Job" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          launchConfigurationTemplateIDs: S.optional(__S(64, __c2, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DescribeLaunchConfigurationTemplates" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeLaunchConfigurationTemplatesRequest" });
    case 1:
      return S.Array(__S(865, __c27, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(1633, __c51, 1)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "DescribeLaunchConfigurationTemplatesResponse" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          replicationConfigurationTemplateIDs: S.optional(__S(64, __c2, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DescribeReplicationConfigurationTemplates" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeReplicationConfigurationTemplatesRequest" });
    case 1:
      return S.Array(__S(1120, __c35, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(1665, __c52, 1)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "DescribeReplicationConfigurationTemplatesResponse" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceServerIDs: S.optional(__S(64, __c2, 0)),
          isArchived: S.optional(S.Boolean),
          replicationTypes: S.optional(__S(64, __c2, 0)),
          lifeCycleStates: S.optional(__S(64, __c2, 0)),
          applicationIDs: S.optional(__S(64, __c2, 0)),
        }),
      ).annotate({ identifier: "DescribeSourceServersRequestFilters" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          filters: S.optional(__S(1696, __c53, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DescribeSourceServers" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeSourceServersRequest" });
    case 2:
      return S.Array(__S(664, __c20, 24));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(1698, __c53, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "DescribeSourceServersResponse" });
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
            T.Http({ method: "GET", uri: "/DescribeVcenterClients" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DescribeVcenterClientsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          vcenterClientID: S.optional(S.String),
          arn: S.optional(S.String),
          hostname: S.optional(S.String),
          vcenterUUID: S.optional(S.String),
          datacenterName: S.optional(S.String),
          lastSeenDatetime: S.optional(S.String),
          sourceServerTags: S.optional(__S(3808, __c119, 0)),
          tags: S.optional(__S(3808, __c119, 0)),
        }),
      ).annotate({ identifier: "VcenterClient" });
    case 2:
      return S.Array(__S(1729, __c54, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(1730, __c54, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "DescribeVcenterClientsResponse" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          waveID: S.String,
          applicationIDs: __S(64, __c2, 0),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DisassociateApplications" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DisassociateApplicationsRequest" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          applicationID: S.String,
          sourceServerIDs: __S(64, __c2, 0),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DisassociateSourceServers" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DisassociateSourceServersRequest" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sourceServerID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DisconnectFromService" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DisconnectFromServiceRequest" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sourceServerID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/FinalizeCutover" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "FinalizeCutoverRequest" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sourceServerID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetLaunchConfiguration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetLaunchConfigurationRequest" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.optional(S.String),
          name: S.optional(S.String),
          ec2LaunchTemplateID: S.optional(S.String),
          launchDisposition: S.optional(S.String),
          targetInstanceTypeRightSizingMethod: S.optional(S.String),
          copyPrivateIp: S.optional(S.Boolean),
          copyTags: S.optional(S.Boolean),
          licensing: S.optional(__S(898, __c28, 2)),
          bootMode: S.optional(S.String),
          postLaunchActions: S.optional(__S(897, __c28, 1)),
          enableMapAutoTagging: S.optional(S.Boolean),
          mapAutoTaggingMpeID: S.optional(S.String),
          mapAutoTaggingKey: S.optional(S.String),
        }),
      ).annotate({ identifier: "LaunchConfiguration" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sourceServerID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetLaunchConfigurationDefaults" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetLaunchConfigurationDefaultsRequest" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          volumeType: S.optional(S.String),
          iops: S.optional(S.Number),
          throughput: S.optional(S.Number),
          volumeInitializationRate: S.optional(S.Number),
          deleteOnTermination: S.optional(S.String),
        }),
      ).annotate({ identifier: "SourceServerVolumeConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.optional(S.String),
          smallVolumeMaxSize: S.optional(S.Number),
          smallVolumeConfiguration: S.optional(__S(1984, __c62, 0)),
          largeVolumeConfiguration: S.optional(__S(1984, __c62, 0)),
        }),
      ).annotate({ identifier: "GetLaunchConfigurationDefaultsResponse" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkMigrationDefinitionID: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-migration/GetNetworkMigrationDefinition" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetNetworkMigrationDefinitionRequest" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkMigrationDefinitionID: S.String,
          networkMigrationExecutionID: S.String,
          segmentID: S.String,
          constructID: S.String,
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/network-migration/GetNetworkMigrationMapperSegmentConstruct",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetNetworkMigrationMapperSegmentConstructRequest" });
    case 1:
      return S.suspend(() => S.Struct({ construct: S.optional(__S(2082, __c65, 2)) })).annotate({
        identifier: "GetNetworkMigrationMapperSegmentConstructResponse",
      });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ availabilityZoneID: S.optional(S.String) })).annotate({
        identifier: "SubnetConfiguration",
      });
    case 1:
      return S.suspend(() => S.Struct({ subnet: S.optional(__S(2080, __c65, 0)) })).annotate({
        identifier: "ResourceConfiguration",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          constructID: S.optional(S.String),
          constructType: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          logicalID: S.optional(S.String),
          excluded: S.optional(S.Boolean),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          properties: S.optional(__S(2112, __c66, 0)),
          enrichedProperties: S.optional(__S(2113, __c66, 1)),
          configuration: S.optional(__S(2117, __c66, 5)),
          resourceConfiguration: S.optional(__S(2081, __c65, 1)),
        }),
      ).annotate({ identifier: "NetworkMigrationMapperSegmentConstruct" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 1:
      return S.Record(S.String, /*@__PURE__*/ S.Any.pipe(S.optional));
    case 2:
      return S.suspend(() =>
        S.Struct({
          cidrs: S.optional(__S(64, __c2, 0)),
          vmUUIDs: S.optional(__S(64, __c2, 0)),
          userProvidedIDs: S.optional(__S(64, __c2, 0)),
        }),
      ).annotate({ identifier: "SecurityGroupAssociations" });
    case 3:
      return S.suspend(() => S.Struct({ associations: S.optional(__S(2114, __c66, 2)) })).annotate({
        identifier: "SecurityGroupConfiguration",
      });
    case 4:
      return S.suspend(() => S.Struct({ enableReferencing: S.optional(S.Boolean) })).annotate({
        identifier: "SecurityGroupRuleConfiguration",
      });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ securityGroup: __S(2115, __c66, 3) }),
        /*@__PURE__*/ S.Struct({ securityGroupRule: __S(2116, __c66, 4) }),
      ]);
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sourceServerID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetReplicationConfiguration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetReplicationConfigurationRequest" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          deviceName: S.optional(S.String),
          isBootDisk: S.optional(S.Boolean),
          stagingDiskType: S.optional(S.String),
          iops: S.optional(S.Number),
          throughput: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ReplicationConfigurationReplicatedDisk" });
    case 1:
      return S.Array(__S(2176, __c68, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.optional(S.String),
          name: S.optional(S.String),
          stagingAreaSubnetId: S.optional(S.String),
          associateDefaultSecurityGroup: S.optional(S.Boolean),
          replicationServersSecurityGroupsIDs: S.optional(__S(64, __c2, 0)),
          replicationServerInstanceType: S.optional(S.String),
          useDedicatedReplicationServer: S.optional(S.Boolean),
          defaultLargeStagingDiskType: S.optional(S.String),
          replicatedDisks: S.optional(__S(2177, __c68, 1)),
          ebsEncryption: S.optional(S.String),
          ebsEncryptionKeyArn: S.optional(S.String),
          bandwidthThrottling: S.optional(S.Number),
          dataPlaneRouting: S.optional(S.String),
          createPublicIP: S.optional(S.Boolean),
          stagingAreaTags: S.optional(__S(3808, __c119, 0)),
          useFipsEndpoint: S.optional(S.Boolean),
          internetProtocol: S.optional(S.String),
          storeSnapshotOnLocalZone: S.optional(S.Boolean),
          outpostSnapshotLocation: S.optional(S.String),
          storageConfiguration: S.optional(__S(1153, __c36, 1)),
        }),
      ).annotate({ identifier: "ReplicationConfiguration" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/InitializeService" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "InitializeServiceRequest" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          applicationIDs: S.optional(__S(64, __c2, 0)),
          isArchived: S.optional(S.Boolean),
          waveIDs: S.optional(__S(64, __c2, 0)),
        }),
      ).annotate({ identifier: "ListApplicationsRequestFilters" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          filters: S.optional(__S(2240, __c70, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListApplications" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListApplicationsRequest" });
    case 2:
      return S.Array(__S(3777, __c118, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(2242, __c70, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListApplicationsResponse" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ connectorIDs: S.optional(__S(64, __c2, 0)) })).annotate({
        identifier: "ListConnectorsRequestFilters",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          filters: S.optional(__S(2272, __c71, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListConnectors" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListConnectorsRequest" });
    case 2:
      return S.Array(__S(737, __c23, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(2274, __c71, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListConnectorsResponse" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          exportID: S.String,
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListExportErrors" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListExportErrorsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ rawError: S.optional(S.String) })).annotate({
        identifier: "ExportErrorData",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          errorDateTime: S.optional(S.String),
          errorData: S.optional(__S(2305, __c72, 1)),
        }),
      ).annotate({ identifier: "ExportTaskError" });
    case 3:
      return S.Array(__S(2306, __c72, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(2307, __c72, 3)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListExportErrorsResponse" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ exportIDs: S.optional(__S(64, __c2, 0)) })).annotate({
        identifier: "ListExportsRequestFilters",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          filters: S.optional(__S(2336, __c73, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListExports" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListExportsRequest" });
    case 2:
      return S.Array(__S(2369, __c74, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(2338, __c73, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListExportsResponse" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serversCount: S.optional(S.Number),
          applicationsCount: S.optional(S.Number),
          wavesCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ExportTaskSummary" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          exportID: S.optional(S.String),
          arn: S.optional(S.String),
          s3Bucket: S.optional(S.String),
          s3Key: S.optional(S.String),
          s3BucketOwner: S.optional(S.String),
          creationDateTime: S.optional(S.String),
          endDateTime: S.optional(S.String),
          status: S.optional(S.String),
          progressPercentage: S.optional(S.Number),
          summary: S.optional(__S(2368, __c74, 0)),
          tags: S.optional(__S(3808, __c119, 0)),
        }),
      ).annotate({ identifier: "ExportTask" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          importID: S.String,
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListImportErrors" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListImportErrorsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.optional(S.String),
          applicationID: S.optional(S.String),
          waveID: S.optional(S.String),
          ec2LaunchTemplateID: S.optional(S.String),
          rowNumber: S.optional(S.Number),
          rawError: S.optional(S.String),
          accountID: S.optional(S.String),
        }),
      ).annotate({ identifier: "ImportErrorData" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          errorDateTime: S.optional(S.String),
          errorType: S.optional(S.String),
          errorData: S.optional(__S(2401, __c75, 1)),
        }),
      ).annotate({ identifier: "ImportTaskError" });
    case 3:
      return S.Array(__S(2402, __c75, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(2403, __c75, 3)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListImportErrorsResponse" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          filters: S.optional(__S(2464, __c77, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-migration/ListImportFileEnrichments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListImportFileEnrichmentsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          jobID: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          endedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          status: S.optional(S.String),
          statusDetails: S.optional(S.String),
          checksum: S.optional(__S(2496, __c78, 0)),
          s3BucketTarget: S.optional(__S(992, __c31, 0)),
        }),
      ).annotate({ identifier: "ImportFileEnrichment" });
    case 2:
      return S.Array(__S(2433, __c76, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(2434, __c76, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListImportFileEnrichmentsResponse" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ jobIDs: S.optional(__S(64, __c2, 0)) })).annotate({
        identifier: "ListImportFileEnrichmentsFilters",
      });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ encryptionAlgorithm: S.optional(S.String), hash: S.optional(S.String) }),
      ).annotate({ identifier: "Checksum" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ importIDs: S.optional(__S(64, __c2, 0)) })).annotate({
        identifier: "ListImportsRequestFilters",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          filters: S.optional(__S(2528, __c79, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ListImports" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListImportsRequest" });
    case 2:
      return S.Array(__S(2563, __c80, 3));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(2530, __c79, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListImportsResponse" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ s3Bucket: S.String, s3Key: S.String, s3BucketOwner: S.optional(S.String) }),
      ).annotate({ identifier: "S3BucketSource" });
    case 1:
      return S.suspend(() =>
        S.Struct({ createdCount: S.optional(S.Number), modifiedCount: S.optional(S.Number) }),
      ).annotate({ identifier: "ImportTaskSummaryWaves" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          waves: S.optional(__S(2561, __c80, 1)),
          applications: S.optional(__S(2561, __c80, 1)),
          servers: S.optional(__S(2561, __c80, 1)),
        }),
      ).annotate({ identifier: "ImportTaskSummary" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          importID: S.optional(S.String),
          arn: S.optional(S.String),
          s3BucketSource: S.optional(__S(2560, __c80, 0)),
          creationDateTime: S.optional(S.String),
          endDateTime: S.optional(S.String),
          status: S.optional(S.String),
          progressPercentage: S.optional(S.Number),
          summary: S.optional(__S(2562, __c80, 2)),
          tags: S.optional(__S(3808, __c119, 0)),
        }),
      ).annotate({ identifier: "ImportTask" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ maxResults: S.optional(S.Number), nextToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListManagedAccounts" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListManagedAccountsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ accountId: S.optional(S.String) })).annotate({
        identifier: "ManagedAccount",
      });
    case 2:
      return S.Array(__S(2593, __c81, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(2594, __c81, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListManagedAccountsResponse" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionID: S.String,
          networkMigrationDefinitionID: S.String,
          filters: S.optional(__S(2464, __c77, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-migration/ListNetworkMigrationAnalyses" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNetworkMigrationAnalysesRequest" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          jobID: S.optional(S.String),
          networkMigrationExecutionID: S.optional(S.String),
          networkMigrationDefinitionID: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          endedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          status: S.optional(S.String),
          statusDetails: S.optional(S.String),
        }),
      ).annotate({ identifier: "NetworkMigrationAnalysisJobDetails" });
    case 1:
      return S.Array(__S(2656, __c83, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(2657, __c83, 1)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNetworkMigrationAnalysesResponse" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ vpcIDs: S.optional(__S(64, __c2, 0)) })).annotate({
        identifier: "ListNetworkMigrationAnalysisResultsFilters",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionID: S.String,
          networkMigrationDefinitionID: S.String,
          filters: S.optional(__S(2688, __c84, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/network-migration/ListNetworkMigrationAnalysisResults",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNetworkMigrationAnalysisResultsRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({ vpcID: S.optional(S.String), subnetID: S.optional(S.String) }),
      ).annotate({ identifier: "NetworkMigrationAnalysisResultSource" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          jobID: S.optional(S.String),
          networkMigrationExecutionID: S.optional(S.String),
          networkMigrationDefinitionID: S.optional(S.String),
          analyzerType: S.optional(S.String),
          source: S.optional(__S(2690, __c84, 2)),
          target: S.optional(__S(2690, __c84, 2)),
          status: S.optional(S.String),
          analysisResult: S.optional(S.String),
        }),
      ).annotate({ identifier: "NetworkMigrationAnalysisResult" });
    case 4:
      return S.Array(__S(2691, __c84, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(2692, __c84, 4)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNetworkMigrationAnalysisResultsResponse" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionID: S.String,
          networkMigrationDefinitionID: S.String,
          filters: S.optional(__S(2464, __c77, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/network-migration/ListNetworkMigrationCodeGenerations",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNetworkMigrationCodeGenerationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ status: S.optional(S.String), statusDetailList: S.optional(S.String) }),
      ).annotate({ identifier: "CodeGenerationOutputFormatStatusDetails" });
    case 2:
      return S.Record(S.String, /*@__PURE__*/ __S(2721, __c85, 1).pipe(S.optional));
    case 3:
      return S.suspend(() =>
        S.Struct({
          jobID: S.optional(S.String),
          networkMigrationExecutionID: S.optional(S.String),
          networkMigrationDefinitionID: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          endedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          status: S.optional(S.String),
          statusDetails: S.optional(S.String),
          codeGenerationOutputFormatStatusDetailsMap: S.optional(__S(2722, __c85, 2)),
        }),
      ).annotate({ identifier: "NetworkMigrationCodeGenerationJobDetails" });
    case 4:
      return S.Array(__S(2723, __c85, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(2724, __c85, 4)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNetworkMigrationCodeGenerationsResponse" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionID: S.String,
          networkMigrationDefinitionID: S.String,
          filters: S.optional(__S(2784, __c87, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/network-migration/ListNetworkMigrationCodeGenerationSegments",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNetworkMigrationCodeGenerationSegmentsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          artifactID: S.optional(S.String),
          artifactType: S.optional(S.String),
          artifactSubType: S.optional(S.String),
          logicalID: S.optional(S.String),
          outputS3Configuration: S.optional(__S(2816, __c88, 0)),
          checksum: S.optional(__S(2496, __c78, 0)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "NetworkMigrationCodeGenerationArtifact" });
    case 2:
      return S.Array(__S(2753, __c86, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          jobID: S.optional(S.String),
          networkMigrationExecutionID: S.optional(S.String),
          networkMigrationDefinitionID: S.optional(S.String),
          segmentID: S.optional(S.String),
          segmentType: S.optional(S.String),
          logicalID: S.optional(S.String),
          mapperSegmentID: S.optional(S.String),
          artifacts: S.optional(__S(2754, __c86, 2)),
          referencedSegments: S.optional(__S(64, __c2, 0)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "NetworkMigrationCodeGenerationSegment" });
    case 4:
      return S.Array(__S(2755, __c86, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(2756, __c86, 4)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNetworkMigrationCodeGenerationSegmentsResponse" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ segmentIDs: S.optional(__S(64, __c2, 0)) })).annotate({
        identifier: "ListNetworkMigrationCodeGenerationSegmentsFilters",
      });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          s3Bucket: S.optional(S.String),
          s3BucketOwner: S.optional(S.String),
          s3Key: S.optional(S.String),
        }),
      ).annotate({ identifier: "S3Configuration" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkMigrationDefinitionIDs: S.optional(__S(64, __c2, 0)) }),
      ).annotate({ identifier: "ListNetworkMigrationDefinitionsRequestFilters" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          filters: S.optional(__S(2848, __c89, 0)),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-migration/ListNetworkMigrationDefinitions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNetworkMigrationDefinitionsRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          networkMigrationDefinitionID: S.optional(S.String),
          name: S.optional(S.String),
          sourceEnvironment: S.optional(S.String),
          arn: S.optional(S.String),
          tags: S.optional(__S(3808, __c119, 0)),
          scopeTags: S.optional(__S(3808, __c119, 0)),
          definitionType: S.optional(S.String),
        }),
      ).annotate({ identifier: "NetworkMigrationDefinitionSummary" });
    case 3:
      return S.Array(__S(2850, __c89, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(2851, __c89, 3)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNetworkMigrationDefinitionsResponse" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionID: S.String,
          networkMigrationDefinitionID: S.String,
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/network-migration/ListNetworkMigrationDeployedStacks",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNetworkMigrationDeployedStacksRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          logicalID: S.optional(S.String),
          status: S.optional(S.String),
          statusReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "NetworkMigrationFailedResourceDetails" });
    case 2:
      return S.Array(__S(2881, __c90, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          status: S.optional(S.String),
          stackPhysicalID: S.optional(S.String),
          stackLogicalID: S.optional(S.String),
          segmentID: S.optional(S.String),
          targetAccount: S.optional(S.String),
          failedResources: S.optional(__S(2882, __c90, 2)),
        }),
      ).annotate({ identifier: "NetworkMigrationDeployedStackDetails" });
    case 4:
      return S.Array(__S(2883, __c90, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(2884, __c90, 4)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNetworkMigrationDeployedStacksResponse" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionID: S.String,
          networkMigrationDefinitionID: S.String,
          filters: S.optional(__S(2464, __c77, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-migration/ListNetworkMigrationDeployments" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNetworkMigrationDeploymentsRequest" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionIDs: S.optional(__S(64, __c2, 0)),
          networkMigrationExecutionStatuses: S.optional(__S(64, __c2, 0)),
        }),
      ).annotate({ identifier: "ListNetworkMigrationExecutionRequestFilters" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          networkMigrationDefinitionID: S.String,
          filters: S.optional(__S(2944, __c92, 0)),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-migration/ListNetworkMigrationExecutions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNetworkMigrationExecutionsRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          networkMigrationDefinitionID: S.optional(S.String),
          networkMigrationExecutionID: S.optional(S.String),
          status: S.optional(S.String),
          stage: S.optional(S.String),
          activity: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          tags: S.optional(__S(3808, __c119, 0)),
        }),
      ).annotate({ identifier: "NetworkMigrationExecution" });
    case 3:
      return S.Array(__S(2946, __c92, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(2947, __c92, 3)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNetworkMigrationExecutionsResponse" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ insightTypes: S.optional(__S(64, __c2, 0)) })).annotate({
        identifier: "ListNetworkMigrationInsightsFilters",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          networkMigrationDefinitionID: S.String,
          networkMigrationExecutionID: S.optional(S.String),
          producerID: S.optional(S.String),
          segmentID: S.optional(S.String),
          constructID: S.optional(S.String),
          filters: S.optional(__S(2976, __c93, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-migration/ListNetworkMigrationInsights" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNetworkMigrationInsightsRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          code: S.optional(S.String),
          message: S.optional(S.String),
          topic: S.optional(S.String),
        }),
      ).annotate({ identifier: "InsightMessage" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          networkMigrationDefinitionID: S.optional(S.String),
          networkMigrationExecutionID: S.optional(S.String),
          producerID: S.optional(S.String),
          producerType: S.optional(S.String),
          producerName: S.optional(S.String),
          segmentID: S.optional(S.String),
          constructID: S.optional(S.String),
          insightID: S.optional(S.String),
          insightLevel: S.optional(S.String),
          insightType: S.optional(S.String),
          insightMessage: S.optional(__S(2978, __c93, 2)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "NetworkMigrationInsight" });
    case 4:
      return S.Array(__S(2979, __c93, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(2980, __c93, 4)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNetworkMigrationInsightsResponse" });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          constructIDs: S.optional(__S(64, __c2, 0)),
          constructTypes: S.optional(__S(64, __c2, 0)),
        }),
      ).annotate({ identifier: "ListNetworkMigrationMapperSegmentConstructsFilters" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionID: S.String,
          networkMigrationDefinitionID: S.String,
          segmentID: S.String,
          filters: S.optional(__S(3008, __c94, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          includeEnrichedProperties: S.optional(S.Boolean),
          includeConfiguration: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/network-migration/ListNetworkMigrationMapperSegmentConstructs",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNetworkMigrationMapperSegmentConstructsRequest" });
    case 2:
      return S.Array(__S(2082, __c65, 2));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(3010, __c94, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNetworkMigrationMapperSegmentConstructsResponse" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionID: S.String,
          networkMigrationDefinitionID: S.String,
          filters: S.optional(__S(2784, __c87, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/network-migration/ListNetworkMigrationMapperSegments",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNetworkMigrationMapperSegmentsRequest" });
    case 1:
      return S.Array(__S(3072, __c96, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(3041, __c95, 1)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNetworkMigrationMapperSegmentsResponse" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          jobID: S.optional(S.String),
          networkMigrationExecutionID: S.optional(S.String),
          networkMigrationDefinitionID: S.optional(S.String),
          segmentID: S.optional(S.String),
          segmentType: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          logicalID: S.optional(S.String),
          checksum: S.optional(__S(2496, __c78, 0)),
          outputS3Configuration: S.optional(__S(2816, __c88, 0)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          scopeTags: S.optional(__S(3808, __c119, 0)),
          targetAccount: S.optional(S.String),
          referencedSegments: S.optional(__S(64, __c2, 0)),
        }),
      ).annotate({ identifier: "NetworkMigrationMapperSegment" });
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionID: S.String,
          networkMigrationDefinitionID: S.String,
          filters: S.optional(__S(2464, __c77, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-migration/ListNetworkMigrationMappings" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNetworkMigrationMappingsRequest" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionID: S.String,
          networkMigrationDefinitionID: S.String,
          filters: S.optional(__S(2464, __c77, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/network-migration/ListNetworkMigrationMappingUpdates",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNetworkMigrationMappingUpdatesRequest" });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.String,
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListRemoteSourceActionInvocationResults" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListRemoteSourceActionInvocationResultsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          remoteSourceActionID: S.optional(S.String),
          connectorOwnerAccountID: S.optional(S.String),
          status: S.optional(S.String),
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          endedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "RemoteSourceActionInvocationResult" });
    case 2:
      return S.Array(__S(3169, __c99, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(3170, __c99, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListRemoteSourceActionInvocationResultsResponse" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceServerArns: S.optional(__S(64, __c2, 0)),
          remoteSourceActionArns: S.optional(__S(64, __c2, 0)),
          statuses: S.optional(__S(64, __c2, 0)),
        }),
      ).annotate({ identifier: "ListRemoteSourceActionInvocationsRequestFilters" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          remoteSourceActionJobID: S.String,
          filters: S.optional(__S(3200, __c100, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListRemoteSourceActionInvocations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListRemoteSourceActionInvocationsRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          sourceServerArn: S.optional(S.String),
          remoteSourceActionArn: S.optional(S.String),
          ssmCommandInvocationID: S.optional(S.String),
          status: S.optional(S.String),
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          endedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "RemoteSourceActionInvocation" });
    case 3:
      return S.Array(__S(3202, __c100, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(3203, __c100, 3)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListRemoteSourceActionInvocationsResponse" });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ remoteSourceActionJobIDs: S.optional(__S(64, __c2, 0)) }),
      ).annotate({ identifier: "ListRemoteSourceActionJobsRequestFilters" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          filters: S.optional(__S(3232, __c101, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListRemoteSourceActionJobs" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListRemoteSourceActionJobsRequest" });
    case 2:
      return S.Array(__S(3264, __c102, 0));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(3234, __c101, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListRemoteSourceActionJobsResponse" });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          remoteSourceActionJobID: S.optional(S.String),
          arn: S.optional(S.String),
          status: S.optional(S.String),
          sourceServerArns: S.optional(__S(64, __c2, 0)),
          remoteSourceActionArns: S.optional(__S(64, __c2, 0)),
          connectorArn: S.optional(S.String),
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          endedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          statusReason: S.optional(S.String),
          tags: S.optional(__S(3808, __c119, 0)),
        }),
      ).annotate({ identifier: "RemoteSourceActionJob" });
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.optional(S.String), message: S.optional(S.String) }),
      ).annotate({ identifier: "ValidationExceptionField" });
    case 1:
      return S.Array(__S(3296, __c103, 0));
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ remoteSourceActionIDs: S.optional(__S(64, __c2, 0)) }),
      ).annotate({ identifier: "ListRemoteSourceActionsRequestFilters" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          filters: S.optional(__S(3328, __c104, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListRemoteSourceActions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListRemoteSourceActionsRequest" });
    case 2:
      return S.Array(__S(1056, __c33, 0));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(3330, __c104, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListRemoteSourceActionsResponse" });
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.String,
          filters: S.optional(__S(3392, __c106, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListSourceServerActions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListSourceServerActionsRequest" });
    case 1:
      return S.Array(__S(3424, __c107, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(3361, __c105, 1)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListSourceServerActionsResponse" });
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ actionIDs: S.optional(__S(64, __c2, 0)) })).annotate({
        identifier: "SourceServerActionsRequestFilters",
      });
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          actionID: S.optional(S.String),
          actionName: S.optional(S.String),
          documentIdentifier: S.optional(S.String),
          order: S.optional(S.Number),
          documentVersion: S.optional(S.String),
          active: S.optional(S.Boolean),
          timeoutSeconds: S.optional(S.Number),
          mustSucceedForCutover: S.optional(S.Boolean),
          parameters: S.optional(__S(802, __c25, 2)),
          externalParameters: S.optional(__S(804, __c25, 4)),
          description: S.optional(S.String),
          category: S.optional(S.String),
        }),
      ).annotate({ identifier: "SourceServerActionDocument" });
  }
}
function __c108(j: number): any {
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
      return S.suspend(() => S.Struct({ tags: S.optional(__S(3808, __c119, 0)) })).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          launchConfigurationTemplateID: S.String,
          filters: S.optional(__S(3392, __c106, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListTemplateActions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTemplateActionsRequest" });
    case 1:
      return S.Array(__S(3520, __c110, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(3489, __c109, 1)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTemplateActionsResponse" });
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          actionID: S.optional(S.String),
          actionName: S.optional(S.String),
          documentIdentifier: S.optional(S.String),
          order: S.optional(S.Number),
          documentVersion: S.optional(S.String),
          active: S.optional(S.Boolean),
          timeoutSeconds: S.optional(S.Number),
          mustSucceedForCutover: S.optional(S.Boolean),
          parameters: S.optional(__S(802, __c25, 2)),
          operatingSystem: S.optional(S.String),
          externalParameters: S.optional(__S(804, __c25, 4)),
          description: S.optional(S.String),
          category: S.optional(S.String),
        }),
      ).annotate({ identifier: "TemplateActionDocument" });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ waveIDs: S.optional(__S(64, __c2, 0)), isArchived: S.optional(S.Boolean) }),
      ).annotate({ identifier: "ListWavesRequestFilters" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          filters: S.optional(__S(3552, __c111, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          accountID: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/ListWaves" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListWavesRequest" });
    case 2:
      return S.Array(__S(4257, __c133, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: S.optional(__S(3554, __c111, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListWavesResponse" });
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sourceServerID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/MarkAsArchived" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "MarkAsArchivedRequest" });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sourceServerID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/PauseReplication" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PauseReplicationRequest" });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.String,
          actionName: S.String,
          documentIdentifier: S.String,
          order: S.Number,
          actionID: S.String,
          documentVersion: S.optional(S.String),
          active: S.optional(S.Boolean),
          timeoutSeconds: S.optional(S.Number),
          mustSucceedForCutover: S.optional(S.Boolean),
          parameters: S.optional(__S(802, __c25, 2)),
          externalParameters: S.optional(__S(804, __c25, 4)),
          description: S.optional(S.String),
          category: S.optional(S.String),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/PutSourceServerAction" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutSourceServerActionRequest" });
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          launchConfigurationTemplateID: S.String,
          actionName: S.String,
          documentIdentifier: S.String,
          order: S.Number,
          actionID: S.String,
          documentVersion: S.optional(S.String),
          active: S.optional(S.Boolean),
          timeoutSeconds: S.optional(S.Number),
          mustSucceedForCutover: S.optional(S.Boolean),
          parameters: S.optional(__S(802, __c25, 2)),
          operatingSystem: S.optional(S.String),
          externalParameters: S.optional(__S(804, __c25, 4)),
          description: S.optional(S.String),
          category: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/PutTemplateAction" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutTemplateActionRequest" });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceServerID: S.String,
          actionID: S.String,
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/RemoveSourceServerAction" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RemoveSourceServerActionRequest" });
  }
}
function __c117(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ applicationID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ArchiveApplication" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ArchiveApplicationRequest" });
  }
}
function __c118(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          lastUpdateDateTime: S.optional(S.String),
          healthStatus: S.optional(S.String),
          progressStatus: S.optional(S.String),
          totalSourceServers: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ApplicationAggregatedStatus" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          applicationID: S.optional(S.String),
          arn: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          isArchived: S.optional(S.Boolean),
          applicationAggregatedStatus: S.optional(__S(3776, __c118, 0)),
          creationDateTime: S.optional(S.String),
          lastModifiedDateTime: S.optional(S.String),
          tags: S.optional(__S(3808, __c119, 0)),
          waveID: S.optional(S.String),
        }),
      ).annotate({ identifier: "Application" });
  }
}
function __c119(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ SensitiveString.pipe(S.optional));
  }
}
function __c120(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ launchConfigurationTemplateID: S.String, actionID: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/RemoveTemplateAction" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RemoveTemplateActionRequest" });
  }
}
function __c121(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sourceServerID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ResumeReplication" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ResumeReplicationRequest" });
  }
}
function __c122(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sourceServerID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/RetryDataReplication" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RetryDataReplicationRequest" });
  }
}
function __c123(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceServerIDs: __S(64, __c2, 0),
          tags: S.optional(__S(3808, __c119, 0)),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/StartCutover" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartCutoverRequest" });
  }
}
function __c124(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ job: S.optional(__S(1605, __c50, 5)) })).annotate({
        identifier: "StartCutoverResponse",
      });
  }
}
function __c125(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          s3Bucket: S.String,
          s3Key: S.String,
          s3BucketOwner: S.optional(S.String),
          tags: S.optional(__S(3808, __c119, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/StartExport" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartExportRequest" });
    case 1:
      return S.suspend(() => S.Struct({ exportTask: S.optional(__S(2369, __c74, 1)) })).annotate({
        identifier: "StartExportResponse",
      });
  }
}
function __c126(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          s3BucketSource: __S(2560, __c80, 0),
          tags: S.optional(__S(3808, __c119, 0)),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/StartImport" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartImportRequest" });
    case 1:
      return S.suspend(() => S.Struct({ importTask: S.optional(__S(2563, __c80, 3)) })).annotate({
        identifier: "StartImportResponse",
      });
  }
}
function __c127(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          s3BucketSource: __S(992, __c31, 0),
          s3BucketTarget: __S(992, __c31, 0),
          ipAssignmentStrategy: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-migration/StartImportFileEnrichment" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartImportFileEnrichmentRequest" });
  }
}
function __c128(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ jobID: S.optional(S.String) })).annotate({
        identifier: "StartImportFileEnrichmentResponse",
      });
  }
}
function __c129(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionID: S.String,
          networkMigrationDefinitionID: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-migration/StartNetworkMigrationAnalysis" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartNetworkMigrationAnalysisRequest" });
  }
}
function __c130(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionID: S.String,
          networkMigrationDefinitionID: S.String,
          codeGenerationOutputFormatTypes: S.optional(__S(64, __c2, 0)),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/network-migration/StartNetworkMigrationCodeGeneration",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartNetworkMigrationCodeGenerationRequest" });
  }
}
function __c131(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionID: S.String,
          networkMigrationDefinitionID: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-migration/StartNetworkMigrationDeployment" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartNetworkMigrationDeploymentRequest" });
  }
}
function __c132(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ waveID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/ArchiveWave" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ArchiveWaveRequest" });
  }
}
function __c133(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          lastUpdateDateTime: S.optional(S.String),
          replicationStartedDateTime: S.optional(S.String),
          healthStatus: S.optional(S.String),
          progressStatus: S.optional(S.String),
          totalApplications: S.optional(S.Number),
        }),
      ).annotate({ identifier: "WaveAggregatedStatus" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          waveID: S.optional(S.String),
          arn: S.optional(S.String),
          name: S.optional(S.String),
          description: S.optional(S.String),
          isArchived: S.optional(S.Boolean),
          waveAggregatedStatus: S.optional(__S(4256, __c133, 0)),
          creationDateTime: S.optional(S.String),
          lastModifiedDateTime: S.optional(S.String),
          tags: S.optional(__S(3808, __c119, 0)),
        }),
      ).annotate({ identifier: "Wave" });
  }
}
function __c134(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionID: S.String,
          networkMigrationDefinitionID: S.String,
          securityGroupMappingStrategy: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/network-migration/StartNetworkMigrationMapping" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartNetworkMigrationMappingRequest" });
  }
}
function __c135(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ segmentID: S.optional(S.String), constructID: S.optional(S.String) }),
      ).annotate({ identifier: "MergeConstruct" });
    case 1:
      return S.Array(__S(4320, __c135, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ mergeConstructs: S.optional(__S(4321, __c135, 1)) }),
      ).annotate({ identifier: "MergeOperation" });
    case 3:
      return S.suspend(() => S.Struct({ cidrBlock: S.optional(S.String) })).annotate({
        identifier: "SplitConstruct",
      });
    case 4:
      return S.Array(__S(4323, __c135, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ splitConstructs: S.optional(__S(4324, __c135, 4)) }),
      ).annotate({ identifier: "SplitOperation" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          excluded: S.optional(S.Boolean),
          properties: S.optional(__S(2112, __c66, 0)),
        }),
      ).annotate({ identifier: "UpdateOperation" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          excluded: S.optional(S.Boolean),
          properties: S.optional(__S(2113, __c66, 1)),
          propertiesToDelete: S.optional(__S(64, __c2, 0)),
          configuration: S.optional(__S(2117, __c66, 5)),
        }),
      ).annotate({ identifier: "UpdateOperationV2" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          excluded: S.optional(S.Boolean),
          properties: S.optional(__S(2113, __c66, 1)),
          configuration: S.optional(__S(2117, __c66, 5)),
        }),
      ).annotate({ identifier: "CreateOperation" });
    case 9:
      return S.Union([
        /*@__PURE__*/ S.Struct({ merge: __S(4322, __c135, 2) }),
        /*@__PURE__*/ S.Struct({ split: __S(4325, __c135, 5) }),
        /*@__PURE__*/ S.Struct({ delete: __S(96, __c3, 0) }),
        /*@__PURE__*/ S.Struct({ update: __S(4326, __c135, 6) }),
        /*@__PURE__*/ S.Struct({ updateV2: __S(4327, __c135, 7) }),
        /*@__PURE__*/ S.Struct({ create: __S(4328, __c135, 8) }),
      ]);
    case 10:
      return S.suspend(() =>
        S.Struct({
          segmentID: S.optional(S.String),
          segmentLogicalID: S.optional(S.String),
          constructID: S.optional(S.String),
          constructType: S.String,
          constructLogicalID: S.optional(S.String),
          operation: S.optional(__S(4329, __c135, 9)),
        }),
      ).annotate({ identifier: "StartNetworkMigrationMappingUpdateConstruct" });
    case 11:
      return S.Array(__S(4330, __c135, 10));
    case 12:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          description: S.optional(S.String),
          targetAccount: S.optional(S.String),
          scopeTags: S.optional(__S(3808, __c119, 0)),
        }),
      ).annotate({ identifier: "SegmentCreateOperation" });
    case 13:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          description: S.optional(S.String),
          targetAccount: S.optional(S.String),
          scopeTags: S.optional(__S(3808, __c119, 0)),
        }),
      ).annotate({ identifier: "SegmentUpdateOperation" });
    case 14:
      return S.Union([
        /*@__PURE__*/ S.Struct({ create: __S(4332, __c135, 12) }),
        /*@__PURE__*/ S.Struct({ update: __S(4333, __c135, 13) }),
        /*@__PURE__*/ S.Struct({ delete: __S(96, __c3, 0) }),
      ]);
    case 15:
      return S.suspend(() =>
        S.Struct({
          segmentID: S.optional(S.String),
          segmentLogicalID: S.optional(S.String),
          operation: S.optional(__S(4334, __c135, 14)),
          targetAccount: S.optional(S.String),
          scopeTags: S.optional(__S(3808, __c119, 0)),
        }),
      ).annotate({ identifier: "StartNetworkMigrationMappingUpdateSegment" });
    case 16:
      return S.Array(__S(4335, __c135, 15));
    case 17:
      return S.suspend(() =>
        S.Struct({
          networkMigrationExecutionID: S.String,
          networkMigrationDefinitionID: S.String,
          constructs: S.optional(__S(4331, __c135, 11)),
          segments: S.optional(__S(4336, __c135, 16)),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/network-migration/StartNetworkMigrationMappingUpdate",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartNetworkMigrationMappingUpdateRequest" });
  }
}
function __c136(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          remoteSourceActionArns: __S(64, __c2, 0),
          connectorArn: S.String,
          sourceServerArns: __S(64, __c2, 0),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          tags: S.optional(__S(3808, __c119, 0)),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/StartRemoteSourceActionJob" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartRemoteSourceActionJobRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ remoteSourceActionJob: S.optional(__S(3264, __c102, 0)) }),
      ).annotate({ identifier: "StartRemoteSourceActionJobResponse" });
  }
}
function __c137(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sourceServerID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/StartReplication" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartReplicationRequest" });
  }
}
function __c138(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceServerIDs: __S(64, __c2, 0),
          tags: S.optional(__S(3808, __c119, 0)),
          accountID: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/StartTest" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartTestRequest" });
  }
}
function __c139(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ sourceServerID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/StopReplication" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StopReplicationRequest" });
  }
}
function __c140(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceArn: S.String.pipe(T.HttpLabel("resourceArn")),
          tags: __S(3808, __c119, 0),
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
function __c141(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          sourceServerIDs: __S(64, __c2, 0),
          tags: S.optional(__S(3808, __c119, 0)),
          accountID: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/TerminateTargetInstances" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "TerminateTargetInstancesRequest" });
  }
}
function __c142(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ applicationID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UnarchiveApplication" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UnarchiveApplicationRequest" });
  }
}
function __c143(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ waveID: S.String, accountID: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/UnarchiveWave" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UnarchiveWaveRequest" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
