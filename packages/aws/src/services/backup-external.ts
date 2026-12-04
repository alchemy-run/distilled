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
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "Backup External",
  serviceShapeName: "BackupExternal",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "backup-external" });
const ver = /*@__PURE__*/ T.ServiceVersion("2026-01-01");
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
          if (_.getAttr(PartitionResult, "name") === "aws" && UseFIPS === true) {
            return e(
              `https://backup-external.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          if (UseFIPS === true) {
            return e(
              `https://backup-external-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://backup-external.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://backup-external.{R}.api.aws","properties":{},"headers":{}}',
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
  prefix: "BackupExternal",
  service: "BackupExternal",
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
  ).pipe(C.withBadRequestError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      ResourceType: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => S.String).annotate({
          identifier: "ServiceQuotaResourceType",
        }),
      ),
      ResourceId: /*@__PURE__*/ S.optional(S.String),
      ServiceCode: /*@__PURE__*/ S.optional(S.String),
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
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type ApplianceArn = string;
export type NodeArn = string;
export type DiskType = "DATA" | "METADATA" | (string & {});
export interface AssociateDiskInput {
  ApplianceArn: string;
  NodeArn: string;
  DiskIdentifier: string;
  DiskType: DiskType;
}
export interface AssociateDiskOutput {}
export type ApplianceEnvironmentType = "EC2" | "VMWARE" | (string & {});
export type RoleArn = string;
export type StringList = string[];
export interface ApplianceNetworkConfigurationForCreate {
  SubnetGateway: string;
  SubnetMask: string;
  DnsServers: string[];
  NtpServers: string[];
  DomainName?: string | undefined;
  SearchDomains?: string[] | undefined;
}
export type ClientToken = string;
export type TagKey = string;
export type TagValue = string;
export type AwsTagMap = { [key: string]: string | undefined };
export interface CreateApplianceInput {
  ApplianceName: string;
  EnvironmentType: ApplianceEnvironmentType;
  ApplianceIamRoleArn: string;
  NodeFaultTolerance: number;
  NetworkConfiguration: ApplianceNetworkConfigurationForCreate;
  ClientToken?: string | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export type SensitiveString = string | redacted.Redacted<string>;
export interface CreateApplianceOutput {
  ApplianceArn: string;
  CreatedAt: Date;
  Image?: string | redacted.Redacted<string> | undefined;
  AwsOvaImageRootCertificateDownloadUrl?: string | redacted.Redacted<string> | undefined;
  ActivationToken: string | redacted.Redacted<string>;
  ActivationTokenExpiresAt: Date;
}
export type ResourceName = string;
export type Endpoint = string;
export interface ResourceProviderConfigurationForMssqlServer {
  Endpoint: string;
}
export type NasProtocol = "NFS_3" | "NFS_4_1" | "SMB" | (string & {});
export interface ResourceProviderConfigurationForNasShare {
  SharePath: string;
  Protocol: NasProtocol;
}
export interface ResourceProviderConfigurationForOracledbServer {
  Endpoint: string;
}
export interface ResourceProviderConfigurationForOracledbCluster {
  AlternativeEndpoint?: string | undefined;
  Endpoint: string;
}
export interface ResourceProviderConfigurationForServerHost {
  Endpoint: string;
}
export interface ResourceProviderConfigurationForVmwareEsxi {
  Endpoint: string;
  MaxConcurrentStreamsPerDatastore?: number | undefined;
  MinFreeDatastoreSpaceForBackupPercentage?: number | undefined;
  MinFreeDatastoreSpaceForBackupGB?: number | undefined;
}
export interface ResourceProviderConfigurationForVmwareVcenter {
  Endpoint: string;
  MaxConcurrentStreamsPerDatastore?: number | undefined;
  MinFreeDatastoreSpaceForBackupPercentage?: number | undefined;
  MinFreeDatastoreSpaceForBackupGB?: number | undefined;
  MaxConcurrentVmBackups?: number | undefined;
}
export type ResourceProviderConfiguration =
  | {
      MssqlServer: ResourceProviderConfigurationForMssqlServer;
      NasShare?: undefined;
      OracledbServer?: undefined;
      OracledbCluster?: undefined;
      ServerHost?: undefined;
      VmwareEsxi?: undefined;
      VmwareVcenter?: undefined;
    }
  | {
      MssqlServer?: undefined;
      NasShare: ResourceProviderConfigurationForNasShare;
      OracledbServer?: undefined;
      OracledbCluster?: undefined;
      ServerHost?: undefined;
      VmwareEsxi?: undefined;
      VmwareVcenter?: undefined;
    }
  | {
      MssqlServer?: undefined;
      NasShare?: undefined;
      OracledbServer: ResourceProviderConfigurationForOracledbServer;
      OracledbCluster?: undefined;
      ServerHost?: undefined;
      VmwareEsxi?: undefined;
      VmwareVcenter?: undefined;
    }
  | {
      MssqlServer?: undefined;
      NasShare?: undefined;
      OracledbServer?: undefined;
      OracledbCluster: ResourceProviderConfigurationForOracledbCluster;
      ServerHost?: undefined;
      VmwareEsxi?: undefined;
      VmwareVcenter?: undefined;
    }
  | {
      MssqlServer?: undefined;
      NasShare?: undefined;
      OracledbServer?: undefined;
      OracledbCluster?: undefined;
      ServerHost: ResourceProviderConfigurationForServerHost;
      VmwareEsxi?: undefined;
      VmwareVcenter?: undefined;
    }
  | {
      MssqlServer?: undefined;
      NasShare?: undefined;
      OracledbServer?: undefined;
      OracledbCluster?: undefined;
      ServerHost?: undefined;
      VmwareEsxi: ResourceProviderConfigurationForVmwareEsxi;
      VmwareVcenter?: undefined;
    }
  | {
      MssqlServer?: undefined;
      NasShare?: undefined;
      OracledbServer?: undefined;
      OracledbCluster?: undefined;
      ServerHost?: undefined;
      VmwareEsxi?: undefined;
      VmwareVcenter: ResourceProviderConfigurationForVmwareVcenter;
    };
export type ResourceProviderType =
  | "MSSQL_SERVER"
  | "NAS_SHARE"
  | "ORACLEDB_SERVER"
  | "ORACLEDB_CLUSTER"
  | "SERVER_HOST"
  | "VMWARE_ESXI"
  | "VMWARE_VCENTER"
  | (string & {});
export type SecretConfigurationArn = string;
export interface ResourceTargetConfigurationForMssqlDatabase {
  FullBackupAfterDays: number;
  FullBackupAfterScheduleExpression?: string | undefined;
  BackupStreamCount?: number | undefined;
  IsCopyOnlyFull: boolean;
  LogBackupFrequencyInMinutes?: number | undefined;
}
export interface ResourceTargetConfigurationForNasFilesystem {
  AllowUnencryptedDataTransfer: boolean;
}
export type HostName = string;
export interface ResourceTargetConfigurationForOracledbDatabase {
  FullBackupAfterDays: number;
  FullBackupAfterScheduleExpression?: string | undefined;
  BackupChannelCount?: number | undefined;
  BackupNodeHostName?: string | undefined;
  LogBackupFrequencyInMinutes?: number | undefined;
  LogRetentionOnHostInHours?: number | undefined;
}
export type ServerFilesystemBackupConsistency =
  | "NON_CONSISTENT"
  | "CRASH_CONSISTENT"
  | "CRASH_CONSISTENT_FALLBACK_TO_NON_CONSISTENT"
  | (string & {});
export type StringMax256 = string;
export type ServerFilesystemBackupScriptPath = string | redacted.Redacted<string>;
export interface ServerFilesystemPostBackupScript {
  ScriptParams?: string | undefined;
  ScriptPath: string | redacted.Redacted<string>;
  TimeoutInMinutes?: number | undefined;
}
export interface ServerFilesystemPreBackupScript {
  ContinueBackupOnScriptFailure: boolean;
  ScriptParams?: string | undefined;
  ScriptPath: string | redacted.Redacted<string>;
  TimeoutInMinutes?: number | undefined;
}
export interface ResourceTargetConfigurationForServerFilesystem {
  BackupConsistency?: ServerFilesystemBackupConsistency | undefined;
  PostBackupScript?: ServerFilesystemPostBackupScript | undefined;
  PreBackupScript?: ServerFilesystemPreBackupScript | undefined;
}
export type VmwareVmBackupConsistency =
  | "APP_CONSISTENT_FALLBACK_TO_CRASH_CONSISTENT"
  | "APP_CONSISTENT"
  | "CRASH_CONSISTENT"
  | (string & {});
export interface ResourceTargetConfigurationForVmwareVm {
  BackupConsistency?: VmwareVmBackupConsistency | undefined;
}
export interface ResourceTargetConfigurations {
  MssqlDatabase?: ResourceTargetConfigurationForMssqlDatabase | undefined;
  NasFilesystem?: ResourceTargetConfigurationForNasFilesystem | undefined;
  OracledbDatabase?: ResourceTargetConfigurationForOracledbDatabase | undefined;
  ServerFilesystem?: ResourceTargetConfigurationForServerFilesystem | undefined;
  VmwareVm?: ResourceTargetConfigurationForVmwareVm | undefined;
}
export type ResourceTargetTagsOnCreate = { [key: string]: string | undefined };
export type ResourceTargetTagKeyToSync = string;
export type ResourceTargetTagKeyToSyncList = string[];
export interface CreateResourceProviderInput {
  ApplianceArn: string;
  ClientToken?: string | undefined;
  Name?: string | undefined;
  ProviderConfiguration: ResourceProviderConfiguration;
  ProviderType: ResourceProviderType;
  SecretConfigurationArn?: string | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
  TargetConfiguration: ResourceTargetConfigurations;
  TargetTagsOnCreate?: { [key: string]: string | undefined } | undefined;
  TargetTagKeysToSync?: string[] | undefined;
  AutoDeleteNotFoundTargetsAfterDays?: number | undefined;
}
export type ResourceProviderArn = string;
export interface CreateResourceProviderOutput {
  Arn: string;
}
export interface DeleteApplianceInput {
  ApplianceArn: string;
  Force?: boolean | undefined;
}
export type ApplianceManagementStatus =
  | "PENDING"
  | "AVAILABLE"
  | "DELETING"
  | "DELETED"
  | "UPDATING"
  | "DELETE_FAILED"
  | "DISCONNECTED"
  | "SUSPENDED"
  | (string & {});
export interface DeleteApplianceOutput {
  ApplianceArn: string;
  ApplianceManagementStatus: ApplianceManagementStatus;
}
export interface DeleteNodeInput {
  ApplianceArn: string;
  NodeArn: string;
}
export type NodeManagementStatus =
  | "PENDING_VERIFICATION"
  | "PENDING_NODE_ADDITION"
  | "AVAILABLE"
  | "FAILED"
  | "UPDATING"
  | "DELETING"
  | "DELETED"
  | (string & {});
export interface DeleteNodeOutput {
  ApplianceArn: string;
  NodeArn: string;
  NodeManagementStatus: NodeManagementStatus;
}
export interface DeleteResourceProviderInput {
  Arn: string;
}
export interface DeleteResourceProviderOutput {}
export type ResourceTargetArn = string;
export interface DeleteResourceTargetInput {
  Arn: string;
}
export interface DeleteResourceTargetOutput {}
export interface GetActivationCredentialsInput {
  ApplianceArn: string;
}
export interface GetActivationCredentialsOutput {
  Image?: string | redacted.Redacted<string> | undefined;
  AwsOvaImageRootCertificateDownloadUrl?: string | redacted.Redacted<string> | undefined;
  ActivationTokenExpiresAt: Date;
  ActivationToken: string | redacted.Redacted<string>;
}
export type AgentPlatform =
  | "WINDOWS"
  | "LINUX_RPM"
  | "LINUX_SUSE_RPM"
  | "LINUX_DEB"
  | "LINUX_SCRIPT"
  | (string & {});
export interface GetAgentDownloadInput {
  ApplianceArn: string;
  Platform: AgentPlatform;
}
export interface GetAgentDownloadOutput {
  AgentDownloadUrl: string | redacted.Redacted<string>;
  AgentVersion: string;
  SigningCertificateDownloadUrl?: string | redacted.Redacted<string> | undefined;
  AgentCertificateBundleDownloadUrl?: string | redacted.Redacted<string> | undefined;
}
export interface GetAgentUpgradeSettingsInput {
  ApplianceArn: string;
}
export type HourOfDayUtc = number;
export interface GetAgentUpgradeSettingsOutput {
  EnableAutoUpgrade: boolean;
  StartHourUtc?: number | undefined;
  EndHourUtc?: number | undefined;
}
export interface GetApplianceInput {
  ApplianceArn: string;
}
export interface ApplianceNetworkConfigurationForGetAppliance {
  DomainName?: string | undefined;
  SearchDomains?: string[] | undefined;
  DnsServers?: string[] | undefined;
  NtpServers?: string[] | undefined;
  SubnetGateway: string;
  SubnetMask: string;
}
export type ApplianceOperationMode = "PENDING" | "RUNNING" | "PAUSED" | (string & {});
export type ApplianceHealthStatus = "UNKNOWN" | "HEALTHY" | "WARNING" | "CRITICAL" | (string & {});
export interface Notification {
  Message: string;
}
export type NotificationList = Notification[];
export interface GetApplianceOutput {
  ApplianceArn: string;
  ApplianceName: string;
  EnvironmentType: ApplianceEnvironmentType;
  ApplianceIamRoleArn: string;
  NodeFaultTolerance: number;
  NetworkConfiguration: ApplianceNetworkConfigurationForGetAppliance;
  ApplianceManagementStatus: ApplianceManagementStatus;
  ApplianceOperationMode: ApplianceOperationMode;
  HealthStatus?: ApplianceHealthStatus | undefined;
  Notifications?: Notification[] | undefined;
  CreatedAt: Date;
  DeletedAt?: Date | undefined;
  PatchedAt?: Date | undefined;
  SoftwareVersion?: string | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export type SizingIntervalUnit = "HOURS" | "DAYS" | "WEEKS" | "MONTHS" | "YEARS" | (string & {});
export interface SizingBackupRule {
  Frequency?: number | undefined;
  FrequencyUnit?: SizingIntervalUnit | undefined;
  DeleteAfterDays?: number | undefined;
  EnableContinuousBackup?: boolean | undefined;
  LogBackupFrequencyInMinutes?: number | undefined;
}
export type SizingBackupRuleList = SizingBackupRule[];
export interface SizingStandardBackupConfiguration {
  BackupRules: SizingBackupRule[];
}
export interface SizingDatabaseBackupConfiguration {
  BackupRules: SizingBackupRule[];
  FullBackupAfterDays: number;
  LogChangeRatePercent?: number | undefined;
}
export type SizingNasDataProfile = "STANDARD" | "STRUCTURED" | "NON_DEDUPABLE" | (string & {});
export interface SizingNasBackupConfiguration {
  DataProfile: SizingNasDataProfile;
  InitialFileCountInMillions: number;
  BackupRules: SizingBackupRule[];
}
export type SizingBackupConfiguration =
  | {
      VmwareVm: SizingStandardBackupConfiguration;
      MssqlDatabase?: undefined;
      OracleDatabase?: undefined;
      Nas?: undefined;
      PhysicalServer?: undefined;
    }
  | {
      VmwareVm?: undefined;
      MssqlDatabase: SizingDatabaseBackupConfiguration;
      OracleDatabase?: undefined;
      Nas?: undefined;
      PhysicalServer?: undefined;
    }
  | {
      VmwareVm?: undefined;
      MssqlDatabase?: undefined;
      OracleDatabase: SizingDatabaseBackupConfiguration;
      Nas?: undefined;
      PhysicalServer?: undefined;
    }
  | {
      VmwareVm?: undefined;
      MssqlDatabase?: undefined;
      OracleDatabase?: undefined;
      Nas: SizingNasBackupConfiguration;
      PhysicalServer?: undefined;
    }
  | {
      VmwareVm?: undefined;
      MssqlDatabase?: undefined;
      OracleDatabase?: undefined;
      Nas?: undefined;
      PhysicalServer: SizingStandardBackupConfiguration;
    };
export interface SizingWorkload {
  InitialSizeTiB: number;
  ChangeRatePercent: number;
  AnnualGrowthRatePercent: number;
  CompletionWindowMinutes?: number | undefined;
  EnableCopyToCloud?: boolean | undefined;
  BackupConfiguration: SizingBackupConfiguration;
}
export type SizingWorkloadList = SizingWorkload[];
export type SizingNodeType = "EC2" | "VMWARE" | (string & {});
export interface GetApplianceSizingRecommendationInput {
  Workloads: SizingWorkload[];
  ProjectionYears: number;
  NodeFaultTolerance?: number | undefined;
  NodeType: SizingNodeType;
}
export interface SizingProjection {
  Year: number;
  RequiredNodeCount: number;
  DataStorageSizeTiBPerNode: number;
  MetadataStorageSizeTiBPerNode: number;
}
export type SizingProjectionList = SizingProjection[];
export interface GetApplianceSizingRecommendationOutput {
  Projections: SizingProjection[];
}
export interface GetNodeInput {
  ApplianceArn: string;
  NodeArn: string;
}
export type NodeHealthStatus = "UNKNOWN" | "HEALTHY" | "WARNING" | "CRITICAL" | (string & {});
export interface GetNodeOutput {
  ApplianceArn: string;
  NodeArn: string;
  IpAddress: string;
  EnvironmentType: ApplianceEnvironmentType;
  NodeManagementStatus: NodeManagementStatus;
  HealthStatus?: NodeHealthStatus | undefined;
  Notifications?: Notification[] | undefined;
  CreatedAt: Date;
  DeletedAt?: Date | undefined;
  SoftwareVersion?: string | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
}
export interface GetResourceProviderInput {
  Arn: string;
}
export type ResourceProviderAgentComplianceStatus =
  | "NON_COMPLIANT"
  | "UP_TO_DATE"
  | "UPGRADE_AVAILABLE"
  | (string & {});
export type ResourceProviderAgentUpgradeStatus =
  | "PENDING"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | (string & {});
export interface ResourceProviderMetadataForMssqlServer {
  DatabaseCount?: number | undefined;
  InstanceCount?: number | undefined;
  OsName?: string | undefined;
  OsType?: string | undefined;
}
export interface ResourceProviderMetadataForNasShare {}
export interface ResourceProviderMetadataForOracledbServer {
  DatabaseCount?: number | undefined;
  OsName?: string | undefined;
  SoftwareVersion?: string | undefined;
}
export interface ResourceProviderMetadataForOracledbCluster {
  ClusterNodeCount?: number | undefined;
  DatabaseCount?: number | undefined;
}
export interface ResourceProviderMetadataForServerHost {
  LogicalSizeInBytes?: number | undefined;
  OsName?: string | undefined;
  OsType?: string | undefined;
}
export interface ResourceProviderMetadataForVmwareEsxi {}
export interface ResourceProviderMetadataForVmwareVcenter {}
export type ResourceProviderMetadata =
  | {
      MssqlServer: ResourceProviderMetadataForMssqlServer;
      NasShare?: undefined;
      OracledbServer?: undefined;
      OracledbCluster?: undefined;
      ServerHost?: undefined;
      VmwareEsxi?: undefined;
      VmwareVcenter?: undefined;
    }
  | {
      MssqlServer?: undefined;
      NasShare: ResourceProviderMetadataForNasShare;
      OracledbServer?: undefined;
      OracledbCluster?: undefined;
      ServerHost?: undefined;
      VmwareEsxi?: undefined;
      VmwareVcenter?: undefined;
    }
  | {
      MssqlServer?: undefined;
      NasShare?: undefined;
      OracledbServer: ResourceProviderMetadataForOracledbServer;
      OracledbCluster?: undefined;
      ServerHost?: undefined;
      VmwareEsxi?: undefined;
      VmwareVcenter?: undefined;
    }
  | {
      MssqlServer?: undefined;
      NasShare?: undefined;
      OracledbServer?: undefined;
      OracledbCluster: ResourceProviderMetadataForOracledbCluster;
      ServerHost?: undefined;
      VmwareEsxi?: undefined;
      VmwareVcenter?: undefined;
    }
  | {
      MssqlServer?: undefined;
      NasShare?: undefined;
      OracledbServer?: undefined;
      OracledbCluster?: undefined;
      ServerHost: ResourceProviderMetadataForServerHost;
      VmwareEsxi?: undefined;
      VmwareVcenter?: undefined;
    }
  | {
      MssqlServer?: undefined;
      NasShare?: undefined;
      OracledbServer?: undefined;
      OracledbCluster?: undefined;
      ServerHost?: undefined;
      VmwareEsxi: ResourceProviderMetadataForVmwareEsxi;
      VmwareVcenter?: undefined;
    }
  | {
      MssqlServer?: undefined;
      NasShare?: undefined;
      OracledbServer?: undefined;
      OracledbCluster?: undefined;
      ServerHost?: undefined;
      VmwareEsxi?: undefined;
      VmwareVcenter: ResourceProviderMetadataForVmwareVcenter;
    };
export type ResourceProviderStatus =
  | "DELETING"
  | "DELETION_FAILED"
  | "MIGRATING"
  | "MIGRATION_FAILED"
  | "SYNCING"
  | "SYNC_COMPLETED"
  | "SYNC_FAILED"
  | (string & {});
export interface GetResourceProviderOutput {
  AgentComplianceStatus?: ResourceProviderAgentComplianceStatus | undefined;
  AgentUpgradeStatus?: ResourceProviderAgentUpgradeStatus | undefined;
  AgentUpgradeStatusMessage?: string | undefined;
  AgentVersionCurrent?: string | undefined;
  AgentVersionLatest?: string | undefined;
  ApplianceArn: string;
  Arn: string;
  CreatedAt: Date;
  LastSyncStartedAt?: Date | undefined;
  LastSyncCompletedAt?: Date | undefined;
  Name?: string | undefined;
  ProviderConfiguration: ResourceProviderConfiguration;
  ProviderMetadata?: ResourceProviderMetadata | undefined;
  ProviderType: ResourceProviderType;
  SecretConfigurationArn?: string | undefined;
  Status: ResourceProviderStatus;
  StatusMessage?: string | undefined;
  TargetConfiguration: ResourceTargetConfigurations;
  TargetTagsOnCreate?: { [key: string]: string | undefined } | undefined;
  TargetTagKeysToSync?: string[] | undefined;
  AutoDeleteNotFoundTargetsAfterDays?: number | undefined;
  UpdatedAt?: Date | undefined;
}
export interface GetResourceTargetInput {
  Arn: string;
}
export type ResourceTargetStatus =
  | "AVAILABLE"
  | "UNAVAILABLE"
  | "NOT_FOUND"
  | "DELETING"
  | "MIGRATING"
  | (string & {});
export type ResourceTargetConfiguration =
  | {
      MssqlDatabase: ResourceTargetConfigurationForMssqlDatabase;
      NasFilesystem?: undefined;
      OracledbDatabase?: undefined;
      ServerFilesystem?: undefined;
      VmwareVm?: undefined;
    }
  | {
      MssqlDatabase?: undefined;
      NasFilesystem: ResourceTargetConfigurationForNasFilesystem;
      OracledbDatabase?: undefined;
      ServerFilesystem?: undefined;
      VmwareVm?: undefined;
    }
  | {
      MssqlDatabase?: undefined;
      NasFilesystem?: undefined;
      OracledbDatabase: ResourceTargetConfigurationForOracledbDatabase;
      ServerFilesystem?: undefined;
      VmwareVm?: undefined;
    }
  | {
      MssqlDatabase?: undefined;
      NasFilesystem?: undefined;
      OracledbDatabase?: undefined;
      ServerFilesystem: ResourceTargetConfigurationForServerFilesystem;
      VmwareVm?: undefined;
    }
  | {
      MssqlDatabase?: undefined;
      NasFilesystem?: undefined;
      OracledbDatabase?: undefined;
      ServerFilesystem?: undefined;
      VmwareVm: ResourceTargetConfigurationForVmwareVm;
    };
export type ResourceTargetConfigurationSource = "PROVIDER" | "TARGET" | (string & {});
export type MssqlDatabaseRecoveryModel = "SIMPLE" | "FULL" | "BULK_LOGGED" | (string & {});
export interface ResourceTargetMetadataForMssqlDatabase {
  CompatibilityLevel?: string | undefined;
  DatabaseName?: string | undefined;
  DatabaseIdentifier?: string | undefined;
  FilestreamStatus?: string | undefined;
  InstanceName?: string | undefined;
  IsSystemDb?: boolean | undefined;
  LogicalSizeInBytes?: number | undefined;
  RecoveryModel?: MssqlDatabaseRecoveryModel | undefined;
  SoftwareVersion?: string | undefined;
  TransparentDataEncryptionEnabled?: boolean | undefined;
}
export interface ResourceTargetMetadataForNasFilesystem {}
export interface ResourceTargetMetadataForOracledbDatabase {
  DatabaseName?: string | undefined;
  DatabaseIdentifier?: string | undefined;
  LogicalSizeInBytes?: number | undefined;
  SoftwareVersion?: string | undefined;
  TransparentDataEncryptionEnabled?: boolean | undefined;
}
export interface ResourceTargetMetadataForServerFilesystem {}
export type MoId = string;
export interface ResourceTargetMetadataForVmwareVm {
  GuestOsType?: string | undefined;
  IpAddress?: string | undefined;
  LogicalSizeInBytes?: number | undefined;
  ResourcePoolPath?: string | undefined;
  VirtualHardwareVersion?: string | undefined;
  VmFolderPath?: string | undefined;
  VmName?: string | undefined;
  VmMoId?: string | undefined;
  VmwareToolsStatus?: string | undefined;
}
export type ResourceTargetMetadata =
  | {
      MssqlDatabase: ResourceTargetMetadataForMssqlDatabase;
      NasFilesystem?: undefined;
      OracledbDatabase?: undefined;
      ServerFilesystem?: undefined;
      VmwareVm?: undefined;
    }
  | {
      MssqlDatabase?: undefined;
      NasFilesystem: ResourceTargetMetadataForNasFilesystem;
      OracledbDatabase?: undefined;
      ServerFilesystem?: undefined;
      VmwareVm?: undefined;
    }
  | {
      MssqlDatabase?: undefined;
      NasFilesystem?: undefined;
      OracledbDatabase: ResourceTargetMetadataForOracledbDatabase;
      ServerFilesystem?: undefined;
      VmwareVm?: undefined;
    }
  | {
      MssqlDatabase?: undefined;
      NasFilesystem?: undefined;
      OracledbDatabase?: undefined;
      ServerFilesystem: ResourceTargetMetadataForServerFilesystem;
      VmwareVm?: undefined;
    }
  | {
      MssqlDatabase?: undefined;
      NasFilesystem?: undefined;
      OracledbDatabase?: undefined;
      ServerFilesystem?: undefined;
      VmwareVm: ResourceTargetMetadataForVmwareVm;
    };
export type ResourceTargetType =
  | "MSSQL_DATABASE"
  | "NAS_FILESYSTEM"
  | "ORACLEDB_DATABASE"
  | "SERVER_FILESYSTEM"
  | "VMWARE_VM"
  | (string & {});
export interface GetResourceTargetOutput {
  Arn: string;
  CreatedAt: Date;
  ExternalIdentifier?: string | undefined;
  ExternalName?: string | undefined;
  LastSyncedAt?: Date | undefined;
  Name?: string | undefined;
  ProviderArn: string;
  ProviderType: ResourceProviderType;
  Status: ResourceTargetStatus;
  StatusMessage?: string | undefined;
  TargetConfiguration?: ResourceTargetConfiguration | undefined;
  TargetConfigurationSource: ResourceTargetConfigurationSource;
  TargetMetadata?: ResourceTargetMetadata | undefined;
  TargetType: ResourceTargetType;
  UpdatedAt?: Date | undefined;
}
export type NextToken = string;
export interface ListAppliancesInput {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ApplianceListMember {
  ApplianceArn: string;
  ApplianceName: string;
  EnvironmentType: ApplianceEnvironmentType;
  ApplianceManagementStatus: ApplianceManagementStatus;
  ApplianceOperationMode: ApplianceOperationMode;
  HealthStatus?: ApplianceHealthStatus | undefined;
  Notifications?: Notification[] | undefined;
  CreatedAt: Date;
  DeletedAt?: Date | undefined;
  PatchedAt?: Date | undefined;
}
export type ApplianceListMemberList = ApplianceListMember[];
export interface ListAppliancesOutput {
  Appliances: ApplianceListMember[];
  NextToken?: string | undefined;
}
export interface ListDisksInput {
  ApplianceArn: string;
  NodeArn: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type DiskStatus = "AVAILABLE" | "ASSOCIATED" | (string & {});
export interface ListDisksDiskSummary {
  DiskIdentifier: string;
  DevicePath: string;
  SizeInBytes: number;
  Status: DiskStatus;
  AssociatedAt?: Date | undefined;
  DiskType?: DiskType | undefined;
}
export type DiskSummaryList = ListDisksDiskSummary[];
export interface ListDisksOutput {
  Disks: ListDisksDiskSummary[];
  NextToken?: string | undefined;
}
export interface ListNodesInput {
  ApplianceArn: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface ApplianceNodeListMember {
  ApplianceArn: string;
  NodeArn: string;
  IpAddress: string;
  EnvironmentType: ApplianceEnvironmentType;
  NodeManagementStatus: NodeManagementStatus;
  HealthStatus?: NodeHealthStatus | undefined;
  Notifications?: Notification[] | undefined;
  CreatedAt: Date;
  DeletedAt?: Date | undefined;
  SoftwareVersion?: string | undefined;
}
export type ApplianceNodeListMemberList = ApplianceNodeListMember[];
export interface ListNodesOutput {
  Nodes: ApplianceNodeListMember[];
  NextToken?: string | undefined;
}
export interface ListResourceProvidersInput {
  ApplianceArn?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  ResourceProviderType?: ResourceProviderType | undefined;
}
export interface ResourceProviderListItem {
  AgentComplianceStatus?: ResourceProviderAgentComplianceStatus | undefined;
  AgentUpgradeStatus?: ResourceProviderAgentUpgradeStatus | undefined;
  AgentUpgradeStatusMessage?: string | undefined;
  AgentVersionCurrent?: string | undefined;
  AgentVersionLatest?: string | undefined;
  ApplianceArn: string;
  Arn: string;
  CreatedAt: Date;
  LastSyncStartedAt?: Date | undefined;
  LastSyncCompletedAt?: Date | undefined;
  Name?: string | undefined;
  ProviderType: ResourceProviderType;
  SecretConfigurationArn?: string | undefined;
  Status: ResourceProviderStatus;
  StatusMessage?: string | undefined;
  UpdatedAt?: Date | undefined;
}
export type ResourceProviderList = ResourceProviderListItem[];
export interface ListResourceProvidersOutput {
  NextToken?: string | undefined;
  Items: ResourceProviderListItem[];
}
export interface ListResourceTargetsInput {
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  ResourceProviderArn?: string | undefined;
  ResourceTargetType?: ResourceTargetType | undefined;
}
export interface ResourceTargetListItem {
  Arn: string;
  CreatedAt: Date;
  ExternalIdentifier?: string | undefined;
  ExternalName?: string | undefined;
  LastSyncedAt?: Date | undefined;
  Name?: string | undefined;
  ProviderArn: string;
  ProviderType: ResourceProviderType;
  Status: ResourceTargetStatus;
  StatusMessage?: string | undefined;
  TargetType: ResourceTargetType;
  UpdatedAt?: Date | undefined;
}
export type ResourceTargetList = ResourceTargetListItem[];
export interface ListResourceTargetsOutput {
  Items: ResourceTargetListItem[];
  NextToken?: string | undefined;
}
export type TaggableResourceArn = string;
export interface ListTagsInput {
  ResourceArn: string;
}
export interface ListTagsOutput {
  Tags: { [key: string]: string | undefined };
}
export interface PutAgentUpgradeSettingsInput {
  ApplianceArn: string;
  EnableAutoUpgrade: boolean;
  StartHourUtc?: number | undefined;
  EndHourUtc?: number | undefined;
}
export interface PutAgentUpgradeSettingsOutput {}
export interface StartResourceProviderAgentUpgradeInput {
  Arn: string;
}
export interface StartResourceProviderAgentUpgradeOutput {
  UpgradeStartedAt?: Date | undefined;
}
export interface StartResourceProviderMigrationInput {
  Arn: string;
  DestinationApplianceArn: string;
}
export interface StartResourceProviderMigrationOutput {
  MigrationStartedAt?: Date | undefined;
}
export interface StartResourceProviderSyncInput {
  Arn: string;
}
export interface StartResourceProviderSyncOutput {
  SyncStartedAt?: Date | undefined;
}
export interface TagResourceInput {
  ResourceArn: string;
  Tags: { [key: string]: string | undefined };
}
export interface TagResourceOutput {}
export type TagKeyList = string[];
export interface UntagResourceInput {
  ResourceArn: string;
  TagKeys: string[];
}
export interface UntagResourceOutput {}
export interface ApplianceNetworkConfigurationForUpdate {
  DomainName?: string | undefined;
  SearchDomains?: string[] | undefined;
  DnsServers?: string[] | undefined;
  NtpServers?: string[] | undefined;
}
export type ApplianceOperationModeForUpdate = "RUNNING" | "PAUSED" | (string & {});
export interface UpdateApplianceInput {
  ApplianceArn: string;
  ApplianceName?: string | undefined;
  ApplianceIamRoleArn?: string | undefined;
  NodeFaultTolerance?: number | undefined;
  NetworkConfiguration?: ApplianceNetworkConfigurationForUpdate | undefined;
  ApplianceOperationMode?: ApplianceOperationModeForUpdate | undefined;
}
export interface UpdateApplianceOutput {
  ApplianceArn: string;
  ApplianceName?: string | undefined;
  ApplianceOperationMode?: ApplianceOperationMode | undefined;
}
export interface UpdateResourceProviderInput {
  Arn: string;
  Name?: string | undefined;
  ProviderConfiguration?: ResourceProviderConfiguration | undefined;
  SecretConfigurationArn?: string | undefined;
  TargetConfiguration?: ResourceTargetConfigurations | undefined;
  TargetTagsOnCreate?: { [key: string]: string | undefined } | undefined;
  TargetTagKeysToSync?: string[] | undefined;
  AutoDeleteNotFoundTargetsAfterDays?: number | undefined;
}
export interface UpdateResourceProviderOutput {}
export interface UpdateResourceTargetInput {
  Arn: string;
  Name?: string | undefined;
  TargetConfiguration?: ResourceTargetConfiguration | undefined;
  TargetConfigurationSource?: ResourceTargetConfigurationSource | undefined;
}
export interface UpdateResourceTargetOutput {}
export type NodeArnList = string[];
export interface VerifyNodesInput {
  ApplianceArn: string;
  NodeArns: string[];
}
export interface VerifiedApplianceNodeListMember {
  NodeArn: string;
  NodeManagementStatus: NodeManagementStatus;
}
export type VerifiedApplianceNodeList = VerifiedApplianceNodeListMember[];
export interface VerifyNodesOutput {
  VerifiedNodes: VerifiedApplianceNodeListMember[];
}
export type ServiceQuotaResourceType = "ACCOUNT" | (string & {});
export type AssociateDiskError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Associates a disk with the specified appliance node for data or metadata storage.
 */
export const associateDisk: API.OperationMethod<
  AssociateDiskInput & RegionInput,
  AssociateDiskOutput,
  AssociateDiskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c30, 0) as any as S.Schema<AssociateDiskInput>,
  output: __S(496, __c31, 0) as any as S.Schema<AssociateDiskOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateDisk",
  telemetry: TELEMETRY,
  span: "AssociateDisk",
}));

export type CreateApplianceError =
  | ServiceQuotaExceededException
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates an appliance with the specified network configuration and returns its activation information.
 */
export const createAppliance: API.OperationMethod<
  CreateApplianceInput & RegionInput,
  CreateApplianceOutput,
  CreateApplianceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(513, __c32, 1) as any as S.Schema<CreateApplianceInput>,
  output: __S(514, __c32, 2) as any as S.Schema<CreateApplianceOutput>,
  errors: [ServiceQuotaExceededException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAppliance",
  telemetry: TELEMETRY,
  span: "CreateAppliance",
}));

export type CreateResourceProviderError =
  | ServiceQuotaExceededException
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a resource provider on the specified appliance with configuration for the provider and its resource
 * targets.
 */
export const createResourceProvider: API.OperationMethod<
  CreateResourceProviderInput & RegionInput,
  CreateResourceProviderOutput,
  CreateResourceProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(560, __c35, 0) as any as S.Schema<CreateResourceProviderInput>,
  output: __S(561, __c35, 1) as any as S.Schema<CreateResourceProviderOutput>,
  errors: [ServiceQuotaExceededException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateResourceProvider",
  telemetry: TELEMETRY,
  span: "CreateResourceProvider",
}));

export type DeleteApplianceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified appliance.
 */
export const deleteAppliance: API.OperationMethod<
  DeleteApplianceInput & RegionInput,
  DeleteApplianceOutput,
  DeleteApplianceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<DeleteApplianceInput>,
  output: __S(1, __c0, 1) as any as S.Schema<DeleteApplianceOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAppliance",
  telemetry: TELEMETRY,
  span: "DeleteAppliance",
}));

export type DeleteNodeError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified node from an appliance.
 */
export const deleteNode: API.OperationMethod<
  DeleteNodeInput & RegionInput,
  DeleteNodeOutput,
  DeleteNodeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c1, 0) as any as S.Schema<DeleteNodeInput>,
  output: __S(17, __c1, 1) as any as S.Schema<DeleteNodeOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteNode",
  telemetry: TELEMETRY,
  span: "DeleteNode",
}));

export type DeleteResourceProviderError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified resource provider.
 */
export const deleteResourceProvider: API.OperationMethod<
  DeleteResourceProviderInput & RegionInput,
  DeleteResourceProviderOutput,
  DeleteResourceProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c2, 0) as any as S.Schema<DeleteResourceProviderInput>,
  output: __S(496, __c31, 0) as any as S.Schema<DeleteResourceProviderOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteResourceProvider",
  telemetry: TELEMETRY,
  span: "DeleteResourceProvider",
}));

export type DeleteResourceTargetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified resource target.
 */
export const deleteResourceTarget: API.OperationMethod<
  DeleteResourceTargetInput & RegionInput,
  DeleteResourceTargetOutput,
  DeleteResourceTargetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(48, __c3, 0) as any as S.Schema<DeleteResourceTargetInput>,
  output: __S(496, __c31, 0) as any as S.Schema<DeleteResourceTargetOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteResourceTarget",
  telemetry: TELEMETRY,
  span: "DeleteResourceTarget",
}));

export type GetActivationCredentialsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns activation credentials and image information for the specified appliance.
 */
export const getActivationCredentials: API.OperationMethod<
  GetActivationCredentialsInput & RegionInput,
  GetActivationCredentialsOutput,
  GetActivationCredentialsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c4, 0) as any as S.Schema<GetActivationCredentialsInput>,
  output: __S(65, __c4, 1) as any as S.Schema<GetActivationCredentialsOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetActivationCredentials",
  telemetry: TELEMETRY,
  span: "GetActivationCredentials",
}));

export type GetAgentDownloadError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the agent installer download URL and version for the specified appliance and platform.
 */
export const getAgentDownload: API.OperationMethod<
  GetAgentDownloadInput & RegionInput,
  GetAgentDownloadOutput,
  GetAgentDownloadError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(80, __c5, 0) as any as S.Schema<GetAgentDownloadInput>,
  output: __S(81, __c5, 1) as any as S.Schema<GetAgentDownloadOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAgentDownload",
  telemetry: TELEMETRY,
  span: "GetAgentDownload",
}));

export type GetAgentUpgradeSettingsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the current auto-upgrade settings for an appliance.
 */
export const getAgentUpgradeSettings: API.OperationMethod<
  GetAgentUpgradeSettingsInput & RegionInput,
  GetAgentUpgradeSettingsOutput,
  GetAgentUpgradeSettingsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c6, 0) as any as S.Schema<GetAgentUpgradeSettingsInput>,
  output: __S(97, __c6, 1) as any as S.Schema<GetAgentUpgradeSettingsOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAgentUpgradeSettings",
  telemetry: TELEMETRY,
  span: "GetAgentUpgradeSettings",
}));

export type GetApplianceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the configuration and status of the specified appliance. To retrieve the nodes belonging to the
 * appliance, use ListNodes.
 */
export const getAppliance: API.OperationMethod<
  GetApplianceInput & RegionInput,
  GetApplianceOutput,
  GetApplianceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(112, __c7, 0) as any as S.Schema<GetApplianceInput>,
  output: __S(114, __c7, 2) as any as S.Schema<GetApplianceOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAppliance",
  telemetry: TELEMETRY,
  span: "GetAppliance",
}));

export type GetApplianceSizingRecommendationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns appliance sizing recommendations for the specified workloads and projection period.
 */
export const getApplianceSizingRecommendation: API.OperationMethod<
  GetApplianceSizingRecommendationInput & RegionInput,
  GetApplianceSizingRecommendationOutput,
  GetApplianceSizingRecommendationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(152, __c9, 8) as any as S.Schema<GetApplianceSizingRecommendationInput>,
  output: __S(155, __c9, 11) as any as S.Schema<GetApplianceSizingRecommendationOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetApplianceSizingRecommendation",
  telemetry: TELEMETRY,
  span: "GetApplianceSizingRecommendation",
}));

export type GetNodeError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns information about the specified appliance node.
 */
export const getNode: API.OperationMethod<
  GetNodeInput & RegionInput,
  GetNodeOutput,
  GetNodeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c10, 0) as any as S.Schema<GetNodeInput>,
  output: __S(161, __c10, 1) as any as S.Schema<GetNodeOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetNode",
  telemetry: TELEMETRY,
  span: "GetNode",
}));

export type GetResourceProviderError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns configuration, metadata, and status information for the specified resource provider.
 */
export const getResourceProvider: API.OperationMethod<
  GetResourceProviderInput & RegionInput,
  GetResourceProviderOutput,
  GetResourceProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(176, __c11, 0) as any as S.Schema<GetResourceProviderInput>,
  output: __S(182, __c11, 6) as any as S.Schema<GetResourceProviderOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResourceProvider",
  telemetry: TELEMETRY,
  span: "GetResourceProvider",
}));

export type GetResourceTargetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns configuration, metadata, and status information for the specified resource target.
 */
export const getResourceTarget: API.OperationMethod<
  GetResourceTargetInput & RegionInput,
  GetResourceTargetOutput,
  GetResourceTargetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c12, 0) as any as S.Schema<GetResourceTargetInput>,
  output: __S(197, __c12, 5) as any as S.Schema<GetResourceTargetOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetResourceTarget",
  telemetry: TELEMETRY,
  span: "GetResourceTarget",
}));

export type ListAppliancesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of appliances. Use the pagination token to retrieve additional results.
 */
export const listAppliances: API.PaginatedOperationMethod<
  ListAppliancesInput & RegionInput,
  ListAppliancesOutput,
  ListAppliancesError,
  Credentials | HttpClient.HttpClient,
  ApplianceListMember
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(224, __c14, 0) as any as S.Schema<ListAppliancesInput>,
  output: __S(227, __c14, 3) as any as S.Schema<ListAppliancesOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAppliances",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Appliances",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAppliances",
})) as any;

export type ListDisksError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of disks attached to the specified appliance node. Use the pagination token to retrieve
 * additional results.
 */
export const listDisks: API.PaginatedOperationMethod<
  ListDisksInput & RegionInput,
  ListDisksOutput,
  ListDisksError,
  Credentials | HttpClient.HttpClient,
  ListDisksDiskSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(240, __c15, 0) as any as S.Schema<ListDisksInput>,
  output: __S(243, __c15, 3) as any as S.Schema<ListDisksOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDisks",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Disks",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDisks",
})) as any;

export type ListNodesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of nodes belonging to the specified appliance. Use the pagination token to retrieve
 * additional results.
 */
export const listNodes: API.PaginatedOperationMethod<
  ListNodesInput & RegionInput,
  ListNodesOutput,
  ListNodesError,
  Credentials | HttpClient.HttpClient,
  ApplianceNodeListMember
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(256, __c16, 0) as any as S.Schema<ListNodesInput>,
  output: __S(259, __c16, 3) as any as S.Schema<ListNodesOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNodes",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Nodes",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNodes",
})) as any;

export type ListResourceProvidersError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of resource providers, optionally filtered by appliance or provider type. Use the pagination
 * token to retrieve additional results.
 */
export const listResourceProviders: API.PaginatedOperationMethod<
  ListResourceProvidersInput & RegionInput,
  ListResourceProvidersOutput,
  ListResourceProvidersError,
  Credentials | HttpClient.HttpClient,
  ResourceProviderListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(272, __c17, 0) as any as S.Schema<ListResourceProvidersInput>,
  output: __S(275, __c17, 3) as any as S.Schema<ListResourceProvidersOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResourceProviders",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Items",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResourceProviders",
})) as any;

export type ListResourceTargetsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns a list of resource targets, optionally filtered by resource provider or target type. Use the pagination
 * token to retrieve additional results.
 */
export const listResourceTargets: API.PaginatedOperationMethod<
  ListResourceTargetsInput & RegionInput,
  ListResourceTargetsOutput,
  ListResourceTargetsError,
  Credentials | HttpClient.HttpClient,
  ResourceTargetListItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(288, __c18, 0) as any as S.Schema<ListResourceTargetsInput>,
  output: __S(291, __c18, 3) as any as S.Schema<ListResourceTargetsOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResourceTargets",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Items",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListResourceTargets",
})) as any;

export type ListTagsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Returns the tags associated with the specified resource.
 */
export const listTags: API.OperationMethod<
  ListTagsInput & RegionInput,
  ListTagsOutput,
  ListTagsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(304, __c19, 0) as any as S.Schema<ListTagsInput>,
  output: __S(305, __c19, 1) as any as S.Schema<ListTagsOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTags",
  telemetry: TELEMETRY,
  span: "ListTags",
}));

export type PutAgentUpgradeSettingsError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Configures per-appliance daily auto-upgrade settings.
 *
 * When `EnableAutoUpgrade` is true, `StartHourUtc` and `EndHourUtc` are required and define
 * the daily UTC window during which the appliance may be upgraded automatically.
 * The upgrade fires once daily at a random time within the configured window.
 *
 * Validation rules:
 * - If EnableAutoUpgrade=true, StartHourUtc and EndHourUtc MUST both be provided.
 * - If EnableAutoUpgrade=false, StartHourUtc and EndHourUtc are ignored.
 * - Wrap-around is supported (e.g., StartHourUtc=22, EndHourUtc=4 means 10pm-4am UTC).
 * - Window must be >=1 hour (StartHourUtc != EndHourUtc).
 */
export const putAgentUpgradeSettings: API.OperationMethod<
  PutAgentUpgradeSettingsInput & RegionInput,
  PutAgentUpgradeSettingsOutput,
  PutAgentUpgradeSettingsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(320, __c20, 0) as any as S.Schema<PutAgentUpgradeSettingsInput>,
  output: __S(496, __c31, 0) as any as S.Schema<PutAgentUpgradeSettingsOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutAgentUpgradeSettings",
  telemetry: TELEMETRY,
  span: "PutAgentUpgradeSettings",
}));

export type StartResourceProviderAgentUpgradeError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts an agent upgrade for the specified resource provider. Returns the date and time that the upgrade
 * started.
 */
export const startResourceProviderAgentUpgrade: API.OperationMethod<
  StartResourceProviderAgentUpgradeInput & RegionInput,
  StartResourceProviderAgentUpgradeOutput,
  StartResourceProviderAgentUpgradeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(336, __c21, 0) as any as S.Schema<StartResourceProviderAgentUpgradeInput>,
  output: __S(337, __c21, 1) as any as S.Schema<StartResourceProviderAgentUpgradeOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartResourceProviderAgentUpgrade",
  telemetry: TELEMETRY,
  span: "StartResourceProviderAgentUpgrade",
}));

export type StartResourceProviderMigrationError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts migration of the specified resource provider to another appliance. Returns the date and time that
 * migration started.
 */
export const startResourceProviderMigration: API.OperationMethod<
  StartResourceProviderMigrationInput & RegionInput,
  StartResourceProviderMigrationOutput,
  StartResourceProviderMigrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c22, 0) as any as S.Schema<StartResourceProviderMigrationInput>,
  output: __S(353, __c22, 1) as any as S.Schema<StartResourceProviderMigrationOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartResourceProviderMigration",
  telemetry: TELEMETRY,
  span: "StartResourceProviderMigration",
}));

export type StartResourceProviderSyncError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Starts synchronization of the resource targets for the specified resource provider. Returns the date and time
 * that synchronization started.
 */
export const startResourceProviderSync: API.OperationMethod<
  StartResourceProviderSyncInput & RegionInput,
  StartResourceProviderSyncOutput,
  StartResourceProviderSyncError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(368, __c23, 0) as any as S.Schema<StartResourceProviderSyncInput>,
  output: __S(369, __c23, 1) as any as S.Schema<StartResourceProviderSyncOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartResourceProviderSync",
  telemetry: TELEMETRY,
  span: "StartResourceProviderSync",
}));

export type TagResourceError =
  | ServiceQuotaExceededException
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Adds or updates tags on the specified resource.
 */
export const tagResource: API.OperationMethod<
  TagResourceInput & RegionInput,
  TagResourceOutput,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c24, 0) as any as S.Schema<TagResourceInput>,
  output: __S(496, __c31, 0) as any as S.Schema<TagResourceOutput>,
  errors: [ServiceQuotaExceededException],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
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
 * Removes the specified tags from a resource.
 */
export const untagResource: API.OperationMethod<
  UntagResourceInput & RegionInput,
  UntagResourceOutput,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(400, __c25, 0) as any as S.Schema<UntagResourceInput>,
  output: __S(496, __c31, 0) as any as S.Schema<UntagResourceOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateApplianceError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the name, configuration, or operation mode of the specified appliance.
 */
export const updateAppliance: API.OperationMethod<
  UpdateApplianceInput & RegionInput,
  UpdateApplianceOutput,
  UpdateApplianceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(417, __c26, 1) as any as S.Schema<UpdateApplianceInput>,
  output: __S(418, __c26, 2) as any as S.Schema<UpdateApplianceOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateAppliance",
  telemetry: TELEMETRY,
  span: "UpdateAppliance",
}));

export type UpdateResourceProviderError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the configuration of the specified resource provider.
 */
export const updateResourceProvider: API.OperationMethod<
  UpdateResourceProviderInput & RegionInput,
  UpdateResourceProviderOutput,
  UpdateResourceProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(432, __c27, 0) as any as S.Schema<UpdateResourceProviderInput>,
  output: __S(496, __c31, 0) as any as S.Schema<UpdateResourceProviderOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateResourceProvider",
  telemetry: TELEMETRY,
  span: "UpdateResourceProvider",
}));

export type UpdateResourceTargetError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates the name or backup configuration of the specified resource target.
 */
export const updateResourceTarget: API.OperationMethod<
  UpdateResourceTargetInput & RegionInput,
  UpdateResourceTargetOutput,
  UpdateResourceTargetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c28, 0) as any as S.Schema<UpdateResourceTargetInput>,
  output: __S(496, __c31, 0) as any as S.Schema<UpdateResourceTargetOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateResourceTarget",
  telemetry: TELEMETRY,
  span: "UpdateResourceTarget",
}));

export type VerifyNodesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Verifies the specified nodes, which must have a status of `PENDING_VERIFICATION`, so that they can be
 * added to the appliance. Returns the updated management status of each node.
 */
export const verifyNodes: API.OperationMethod<
  VerifyNodesInput & RegionInput,
  VerifyNodesOutput,
  VerifyNodesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(464, __c29, 0) as any as S.Schema<VerifyNodesInput>,
  output: __S(467, __c29, 3) as any as S.Schema<VerifyNodesOutput>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "VerifyNodes",
  telemetry: TELEMETRY,
  span: "VerifyNodes",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String.pipe(T.HttpLabel("ApplianceArn")),
          Force: S.optional(S.Boolean).pipe(T.HttpQuery("force")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/appliances/appliance/{ApplianceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteApplianceInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ApplianceArn: S.String, ApplianceManagementStatus: S.String }),
      ).annotate({ identifier: "DeleteApplianceOutput" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String.pipe(T.HttpLabel("ApplianceArn")),
          NodeArn: S.String.pipe(T.HttpLabel("NodeArn")),
        }).pipe(
          T.all(
            T.Http({
              method: "DELETE",
              uri: "/appliances/appliance/{ApplianceArn}/node/{NodeArn}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteNodeInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ApplianceArn: S.String, NodeArn: S.String, NodeManagementStatus: S.String }),
      ).annotate({ identifier: "DeleteNodeOutput" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.String.pipe(T.HttpLabel("Arn")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/resources/providers/{Arn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteResourceProviderInput" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.String.pipe(T.HttpLabel("Arn")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/resources/targets/{Arn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteResourceTargetInput" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ApplianceArn: S.String.pipe(T.HttpLabel("ApplianceArn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/appliances/activation-credentials/{ApplianceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetActivationCredentialsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Image: S.optional(SensitiveString),
          AwsOvaImageRootCertificateDownloadUrl: S.optional(SensitiveString),
          ActivationTokenExpiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          ActivationToken: SensitiveString,
        }),
      ).annotate({ identifier: "GetActivationCredentialsOutput" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String.pipe(T.HttpLabel("ApplianceArn")),
          Platform: S.String.pipe(T.HttpQuery("platform")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/appliances/appliance/{ApplianceArn}/agent" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAgentDownloadInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AgentDownloadUrl: SensitiveString,
          AgentVersion: S.String,
          SigningCertificateDownloadUrl: S.optional(SensitiveString),
          AgentCertificateBundleDownloadUrl: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "GetAgentDownloadOutput" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ApplianceArn: S.String.pipe(T.HttpLabel("ApplianceArn")) }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/appliances/appliance/{ApplianceArn}/agent-upgrade-settings",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetAgentUpgradeSettingsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          EnableAutoUpgrade: S.Boolean,
          StartHourUtc: S.optional(S.Number),
          EndHourUtc: S.optional(S.Number),
        }),
      ).annotate({ identifier: "GetAgentUpgradeSettingsOutput" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ApplianceArn: S.String.pipe(T.HttpLabel("ApplianceArn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/appliances/appliance/{ApplianceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetApplianceInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.optional(S.String),
          SearchDomains: S.optional(__S(544, __c34, 0)),
          DnsServers: S.optional(__S(544, __c34, 0)),
          NtpServers: S.optional(__S(544, __c34, 0)),
          SubnetGateway: S.String,
          SubnetMask: S.String,
        }),
      ).annotate({ identifier: "ApplianceNetworkConfigurationForGetAppliance" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String,
          ApplianceName: S.String,
          EnvironmentType: S.String,
          ApplianceIamRoleArn: S.String,
          NodeFaultTolerance: S.Number,
          NetworkConfiguration: __S(113, __c7, 1),
          ApplianceManagementStatus: S.String,
          ApplianceOperationMode: S.String,
          HealthStatus: S.optional(S.String),
          Notifications: S.optional(__S(129, __c8, 1)),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          DeletedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          PatchedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          SoftwareVersion: S.optional(S.String),
          Tags: S.optional(__S(528, __c33, 0)),
        }),
      ).annotate({ identifier: "GetApplianceOutput" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Message: S.String })).annotate({
        identifier: "Notification",
      });
    case 1:
      return S.Array(__S(128, __c8, 0));
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Frequency: S.optional(S.Number),
          FrequencyUnit: S.optional(S.String),
          DeleteAfterDays: S.optional(S.Number),
          EnableContinuousBackup: S.optional(S.Boolean),
          LogBackupFrequencyInMinutes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "SizingBackupRule" });
    case 1:
      return S.Array(__S(144, __c9, 0));
    case 2:
      return S.suspend(() => S.Struct({ BackupRules: __S(145, __c9, 1) })).annotate({
        identifier: "SizingStandardBackupConfiguration",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({
          BackupRules: __S(145, __c9, 1),
          FullBackupAfterDays: S.Number,
          LogChangeRatePercent: S.optional(S.Number),
        }),
      ).annotate({ identifier: "SizingDatabaseBackupConfiguration" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          DataProfile: S.String,
          InitialFileCountInMillions: S.Number,
          BackupRules: __S(145, __c9, 1),
        }),
      ).annotate({ identifier: "SizingNasBackupConfiguration" });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ VmwareVm: __S(146, __c9, 2) }),
        /*@__PURE__*/ S.Struct({ MssqlDatabase: __S(147, __c9, 3) }),
        /*@__PURE__*/ S.Struct({ OracleDatabase: __S(147, __c9, 3) }),
        /*@__PURE__*/ S.Struct({ Nas: __S(148, __c9, 4) }),
        /*@__PURE__*/ S.Struct({ PhysicalServer: __S(146, __c9, 2) }),
      ]);
    case 6:
      return S.suspend(() =>
        S.Struct({
          InitialSizeTiB: S.Number,
          ChangeRatePercent: S.Number,
          AnnualGrowthRatePercent: S.Number,
          CompletionWindowMinutes: S.optional(S.Number),
          EnableCopyToCloud: S.optional(S.Boolean),
          BackupConfiguration: __S(149, __c9, 5),
        }),
      ).annotate({ identifier: "SizingWorkload" });
    case 7:
      return S.Array(__S(150, __c9, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          Workloads: __S(151, __c9, 7),
          ProjectionYears: S.Number,
          NodeFaultTolerance: S.optional(S.Number),
          NodeType: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/appliances/sizing-recommendation" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetApplianceSizingRecommendationInput" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          Year: S.Number,
          RequiredNodeCount: S.Number,
          DataStorageSizeTiBPerNode: S.Number,
          MetadataStorageSizeTiBPerNode: S.Number,
        }),
      ).annotate({ identifier: "SizingProjection" });
    case 10:
      return S.Array(__S(153, __c9, 9));
    case 11:
      return S.suspend(() => S.Struct({ Projections: __S(154, __c9, 10) })).annotate({
        identifier: "GetApplianceSizingRecommendationOutput",
      });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String.pipe(T.HttpLabel("ApplianceArn")),
          NodeArn: S.String.pipe(T.HttpLabel("NodeArn")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/appliances/appliance/{ApplianceArn}/node/{NodeArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetNodeInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String,
          NodeArn: S.String,
          IpAddress: S.String,
          EnvironmentType: S.String,
          NodeManagementStatus: S.String,
          HealthStatus: S.optional(S.String),
          Notifications: S.optional(__S(129, __c8, 1)),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          DeletedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          SoftwareVersion: S.optional(S.String),
          Tags: S.optional(__S(528, __c33, 0)),
        }),
      ).annotate({ identifier: "GetNodeOutput" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.String.pipe(T.HttpLabel("Arn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/resources/providers/{Arn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetResourceProviderInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DatabaseCount: S.optional(S.Number),
          InstanceCount: S.optional(S.Number),
          OsName: S.optional(S.String),
          OsType: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResourceProviderMetadataForMssqlServer" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          DatabaseCount: S.optional(S.Number),
          OsName: S.optional(S.String),
          SoftwareVersion: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResourceProviderMetadataForOracledbServer" });
    case 3:
      return S.suspend(() =>
        S.Struct({ ClusterNodeCount: S.optional(S.Number), DatabaseCount: S.optional(S.Number) }),
      ).annotate({ identifier: "ResourceProviderMetadataForOracledbCluster" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          LogicalSizeInBytes: S.optional(S.Number),
          OsName: S.optional(S.String),
          OsType: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResourceProviderMetadataForServerHost" });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ MssqlServer: __S(177, __c11, 1) }),
        /*@__PURE__*/ S.Struct({ NasShare: __S(496, __c31, 0) }),
        /*@__PURE__*/ S.Struct({ OracledbServer: __S(178, __c11, 2) }),
        /*@__PURE__*/ S.Struct({ OracledbCluster: __S(179, __c11, 3) }),
        /*@__PURE__*/ S.Struct({ ServerHost: __S(180, __c11, 4) }),
        /*@__PURE__*/ S.Struct({ VmwareEsxi: __S(496, __c31, 0) }),
        /*@__PURE__*/ S.Struct({ VmwareVcenter: __S(496, __c31, 0) }),
      ]);
    case 6:
      return S.suspend(() =>
        S.Struct({
          AgentComplianceStatus: S.optional(S.String),
          AgentUpgradeStatus: S.optional(S.String),
          AgentUpgradeStatusMessage: S.optional(S.String),
          AgentVersionCurrent: S.optional(S.String),
          AgentVersionLatest: S.optional(S.String),
          ApplianceArn: S.String,
          Arn: S.String,
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          LastSyncStartedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastSyncCompletedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Name: S.optional(S.String),
          ProviderConfiguration: __S(597, __c37, 5),
          ProviderMetadata: S.optional(__S(181, __c11, 5)),
          ProviderType: S.String,
          SecretConfigurationArn: S.optional(S.String),
          Status: S.String,
          StatusMessage: S.optional(S.String),
          TargetConfiguration: __S(598, __c37, 6),
          TargetTagsOnCreate: S.optional(__S(528, __c33, 0)),
          TargetTagKeysToSync: S.optional(__S(544, __c34, 0)),
          AutoDeleteNotFoundTargetsAfterDays: S.optional(S.Number),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetResourceProviderOutput" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.String.pipe(T.HttpLabel("Arn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/resources/targets/{Arn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetResourceTargetInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CompatibilityLevel: S.optional(S.String),
          DatabaseName: S.optional(S.String),
          DatabaseIdentifier: S.optional(S.String),
          FilestreamStatus: S.optional(S.String),
          InstanceName: S.optional(S.String),
          IsSystemDb: S.optional(S.Boolean),
          LogicalSizeInBytes: S.optional(S.Number),
          RecoveryModel: S.optional(S.String),
          SoftwareVersion: S.optional(S.String),
          TransparentDataEncryptionEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ResourceTargetMetadataForMssqlDatabase" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          DatabaseName: S.optional(S.String),
          DatabaseIdentifier: S.optional(S.String),
          LogicalSizeInBytes: S.optional(S.Number),
          SoftwareVersion: S.optional(S.String),
          TransparentDataEncryptionEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ResourceTargetMetadataForOracledbDatabase" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          GuestOsType: S.optional(S.String),
          IpAddress: S.optional(S.String),
          LogicalSizeInBytes: S.optional(S.Number),
          ResourcePoolPath: S.optional(S.String),
          VirtualHardwareVersion: S.optional(S.String),
          VmFolderPath: S.optional(S.String),
          VmName: S.optional(S.String),
          VmMoId: S.optional(S.String),
          VmwareToolsStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "ResourceTargetMetadataForVmwareVm" });
    case 4:
      return S.Union([
        /*@__PURE__*/ S.Struct({ MssqlDatabase: __S(193, __c12, 1) }),
        /*@__PURE__*/ S.Struct({ NasFilesystem: __S(496, __c31, 0) }),
        /*@__PURE__*/ S.Struct({ OracledbDatabase: __S(194, __c12, 2) }),
        /*@__PURE__*/ S.Struct({ ServerFilesystem: __S(496, __c31, 0) }),
        /*@__PURE__*/ S.Struct({ VmwareVm: __S(195, __c12, 3) }),
      ]);
    case 5:
      return S.suspend(() =>
        S.Struct({
          Arn: S.String,
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          ExternalIdentifier: S.optional(S.String),
          ExternalName: S.optional(S.String),
          LastSyncedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Name: S.optional(S.String),
          ProviderArn: S.String,
          ProviderType: S.String,
          Status: S.String,
          StatusMessage: S.optional(S.String),
          TargetConfiguration: S.optional(__S(208, __c13, 0)),
          TargetConfigurationSource: S.String,
          TargetMetadata: S.optional(__S(196, __c12, 4)),
          TargetType: S.String,
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetResourceTargetOutput" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ MssqlDatabase: __S(576, __c36, 0) }),
        /*@__PURE__*/ S.Struct({ NasFilesystem: __S(577, __c36, 1) }),
        /*@__PURE__*/ S.Struct({ OracledbDatabase: __S(578, __c36, 2) }),
        /*@__PURE__*/ S.Struct({ ServerFilesystem: __S(581, __c36, 5) }),
        /*@__PURE__*/ S.Struct({ VmwareVm: __S(582, __c36, 6) }),
      ]);
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/appliances/appliance" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAppliancesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String,
          ApplianceName: S.String,
          EnvironmentType: S.String,
          ApplianceManagementStatus: S.String,
          ApplianceOperationMode: S.String,
          HealthStatus: S.optional(S.String),
          Notifications: S.optional(__S(129, __c8, 1)),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          DeletedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          PatchedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ApplianceListMember" });
    case 2:
      return S.Array(__S(225, __c14, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Appliances: __S(226, __c14, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAppliancesOutput" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String.pipe(T.HttpLabel("ApplianceArn")),
          NodeArn: S.String.pipe(T.HttpLabel("NodeArn")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/appliances/appliance/{ApplianceArn}/node/{NodeArn}/disks",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDisksInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          DiskIdentifier: S.String,
          DevicePath: S.String,
          SizeInBytes: S.Number,
          Status: S.String,
          AssociatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          DiskType: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListDisksDiskSummary" });
    case 2:
      return S.Array(__S(241, __c15, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Disks: __S(242, __c15, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListDisksOutput" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String.pipe(T.HttpLabel("ApplianceArn")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/appliances/appliance/{ApplianceArn}/nodes" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListNodesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String,
          NodeArn: S.String,
          IpAddress: S.String,
          EnvironmentType: S.String,
          NodeManagementStatus: S.String,
          HealthStatus: S.optional(S.String),
          Notifications: S.optional(__S(129, __c8, 1)),
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          DeletedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          SoftwareVersion: S.optional(S.String),
        }),
      ).annotate({ identifier: "ApplianceNodeListMember" });
    case 2:
      return S.Array(__S(257, __c16, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Nodes: __S(258, __c16, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNodesOutput" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.optional(S.String).pipe(T.HttpQuery("applianceArn")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          ResourceProviderType: S.optional(S.String).pipe(T.HttpQuery("resourceProviderType")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/resources/providers" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListResourceProvidersInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AgentComplianceStatus: S.optional(S.String),
          AgentUpgradeStatus: S.optional(S.String),
          AgentUpgradeStatusMessage: S.optional(S.String),
          AgentVersionCurrent: S.optional(S.String),
          AgentVersionLatest: S.optional(S.String),
          ApplianceArn: S.String,
          Arn: S.String,
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          LastSyncStartedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastSyncCompletedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Name: S.optional(S.String),
          ProviderType: S.String,
          SecretConfigurationArn: S.optional(S.String),
          Status: S.String,
          StatusMessage: S.optional(S.String),
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ResourceProviderListItem" });
    case 2:
      return S.Array(__S(273, __c17, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ NextToken: S.optional(S.String), Items: __S(274, __c17, 2) }),
      ).annotate({ identifier: "ListResourceProvidersOutput" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          ResourceProviderArn: S.optional(S.String).pipe(T.HttpQuery("resourceProviderArn")),
          ResourceTargetType: S.optional(S.String).pipe(T.HttpQuery("resourceTargetType")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/resources/targets" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListResourceTargetsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Arn: S.String,
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          ExternalIdentifier: S.optional(S.String),
          ExternalName: S.optional(S.String),
          LastSyncedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Name: S.optional(S.String),
          ProviderArn: S.String,
          ProviderType: S.String,
          Status: S.String,
          StatusMessage: S.optional(S.String),
          TargetType: S.String,
          UpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ResourceTargetListItem" });
    case 2:
      return S.Array(__S(289, __c18, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Items: __S(290, __c18, 2), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListResourceTargetsOutput" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/tags/{ResourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTagsInput" });
    case 1:
      return S.suspend(() => S.Struct({ Tags: __S(528, __c33, 0) })).annotate({
        identifier: "ListTagsOutput",
      });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String.pipe(T.HttpLabel("ApplianceArn")),
          EnableAutoUpgrade: S.Boolean,
          StartHourUtc: S.optional(S.Number),
          EndHourUtc: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({
              method: "PUT",
              uri: "/appliances/appliance/{ApplianceArn}/agent-upgrade-settings",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutAgentUpgradeSettingsInput" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.String.pipe(T.HttpLabel("Arn")) }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/resources/providers/{Arn}/agent-upgrade" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartResourceProviderAgentUpgradeInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ UpgradeStartedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))) }),
      ).annotate({ identifier: "StartResourceProviderAgentUpgradeOutput" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Arn: S.String.pipe(T.HttpLabel("Arn")),
          DestinationApplianceArn: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/resources/providers/{Arn}/migrate" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartResourceProviderMigrationInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          MigrationStartedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "StartResourceProviderMigrationOutput" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Arn: S.String.pipe(T.HttpLabel("Arn")) }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/resources/providers/{Arn}/sync" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartResourceProviderSyncInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ SyncStartedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))) }),
      ).annotate({ identifier: "StartResourceProviderSyncOutput" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn")),
          Tags: __S(528, __c33, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/tags/{ResourceArn}/add" }),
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
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn")),
          TagKeys: __S(544, __c34, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/tags/{ResourceArn}/remove" }),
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
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DomainName: S.optional(S.String),
          SearchDomains: S.optional(__S(544, __c34, 0)),
          DnsServers: S.optional(__S(544, __c34, 0)),
          NtpServers: S.optional(__S(544, __c34, 0)),
        }),
      ).annotate({ identifier: "ApplianceNetworkConfigurationForUpdate" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String.pipe(T.HttpLabel("ApplianceArn")),
          ApplianceName: S.optional(S.String),
          ApplianceIamRoleArn: S.optional(S.String),
          NodeFaultTolerance: S.optional(S.Number),
          NetworkConfiguration: S.optional(__S(416, __c26, 0)),
          ApplianceOperationMode: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/appliances/appliance/{ApplianceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateApplianceInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String,
          ApplianceName: S.optional(S.String),
          ApplianceOperationMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "UpdateApplianceOutput" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Arn: S.String.pipe(T.HttpLabel("Arn")),
          Name: S.optional(S.String),
          ProviderConfiguration: S.optional(__S(597, __c37, 5)),
          SecretConfigurationArn: S.optional(S.String),
          TargetConfiguration: S.optional(__S(598, __c37, 6)),
          TargetTagsOnCreate: S.optional(__S(528, __c33, 0)),
          TargetTagKeysToSync: S.optional(__S(544, __c34, 0)),
          AutoDeleteNotFoundTargetsAfterDays: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/resources/providers/{Arn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateResourceProviderInput" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Arn: S.String.pipe(T.HttpLabel("Arn")),
          Name: S.optional(S.String),
          TargetConfiguration: S.optional(__S(208, __c13, 0)),
          TargetConfigurationSource: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/resources/targets/{Arn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateResourceTargetInput" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ApplianceArn: S.String, NodeArns: __S(544, __c34, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/appliances/node/verify-nodes" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "VerifyNodesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ NodeArn: S.String, NodeManagementStatus: S.String }),
      ).annotate({ identifier: "VerifiedApplianceNodeListMember" });
    case 2:
      return S.Array(__S(465, __c29, 1));
    case 3:
      return S.suspend(() => S.Struct({ VerifiedNodes: __S(466, __c29, 2) })).annotate({
        identifier: "VerifyNodesOutput",
      });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String.pipe(T.HttpLabel("ApplianceArn")),
          NodeArn: S.String.pipe(T.HttpLabel("NodeArn")),
          DiskIdentifier: S.String,
          DiskType: S.String,
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/appliances/appliance/{ApplianceArn}/node/{NodeArn}/associate-disk",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "AssociateDiskInput" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "AssociateDiskOutput" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SubnetGateway: S.String,
          SubnetMask: S.String,
          DnsServers: __S(544, __c34, 0),
          NtpServers: __S(544, __c34, 0),
          DomainName: S.optional(S.String),
          SearchDomains: S.optional(__S(544, __c34, 0)),
        }),
      ).annotate({ identifier: "ApplianceNetworkConfigurationForCreate" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ApplianceName: S.String,
          EnvironmentType: S.String,
          ApplianceIamRoleArn: S.String,
          NodeFaultTolerance: S.Number,
          NetworkConfiguration: __S(512, __c32, 0),
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          Tags: S.optional(__S(528, __c33, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/appliances/appliance" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateApplianceInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String,
          CreatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          Image: S.optional(SensitiveString),
          AwsOvaImageRootCertificateDownloadUrl: S.optional(SensitiveString),
          ActivationToken: SensitiveString,
          ActivationTokenExpiresAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "CreateApplianceOutput" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ApplianceArn: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          Name: S.optional(S.String),
          ProviderConfiguration: __S(597, __c37, 5),
          ProviderType: S.String,
          SecretConfigurationArn: S.optional(S.String),
          Tags: S.optional(__S(528, __c33, 0)),
          TargetConfiguration: __S(598, __c37, 6),
          TargetTagsOnCreate: S.optional(__S(528, __c33, 0)),
          TargetTagKeysToSync: S.optional(__S(544, __c34, 0)),
          AutoDeleteNotFoundTargetsAfterDays: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/resources/providers" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateResourceProviderInput" });
    case 1:
      return S.suspend(() => S.Struct({ Arn: S.String })).annotate({
        identifier: "CreateResourceProviderOutput",
      });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          FullBackupAfterDays: S.Number,
          FullBackupAfterScheduleExpression: S.optional(S.String),
          BackupStreamCount: S.optional(S.Number),
          IsCopyOnlyFull: S.Boolean,
          LogBackupFrequencyInMinutes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ResourceTargetConfigurationForMssqlDatabase" });
    case 1:
      return S.suspend(() => S.Struct({ AllowUnencryptedDataTransfer: S.Boolean })).annotate({
        identifier: "ResourceTargetConfigurationForNasFilesystem",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          FullBackupAfterDays: S.Number,
          FullBackupAfterScheduleExpression: S.optional(S.String),
          BackupChannelCount: S.optional(S.Number),
          BackupNodeHostName: S.optional(S.String),
          LogBackupFrequencyInMinutes: S.optional(S.Number),
          LogRetentionOnHostInHours: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ResourceTargetConfigurationForOracledbDatabase" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          ScriptParams: S.optional(S.String),
          ScriptPath: SensitiveString,
          TimeoutInMinutes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ServerFilesystemPostBackupScript" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          ContinueBackupOnScriptFailure: S.Boolean,
          ScriptParams: S.optional(S.String),
          ScriptPath: SensitiveString,
          TimeoutInMinutes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ServerFilesystemPreBackupScript" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          BackupConsistency: S.optional(S.String),
          PostBackupScript: S.optional(__S(579, __c36, 3)),
          PreBackupScript: S.optional(__S(580, __c36, 4)),
        }),
      ).annotate({ identifier: "ResourceTargetConfigurationForServerFilesystem" });
    case 6:
      return S.suspend(() => S.Struct({ BackupConsistency: S.optional(S.String) })).annotate({
        identifier: "ResourceTargetConfigurationForVmwareVm",
      });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Endpoint: S.String })).annotate({
        identifier: "ResourceProviderConfigurationForMssqlServer",
      });
    case 1:
      return S.suspend(() => S.Struct({ SharePath: S.String, Protocol: S.String })).annotate({
        identifier: "ResourceProviderConfigurationForNasShare",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({ AlternativeEndpoint: S.optional(S.String), Endpoint: S.String }),
      ).annotate({ identifier: "ResourceProviderConfigurationForOracledbCluster" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          Endpoint: S.String,
          MaxConcurrentStreamsPerDatastore: S.optional(S.Number),
          MinFreeDatastoreSpaceForBackupPercentage: S.optional(S.Number),
          MinFreeDatastoreSpaceForBackupGB: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ResourceProviderConfigurationForVmwareEsxi" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          Endpoint: S.String,
          MaxConcurrentStreamsPerDatastore: S.optional(S.Number),
          MinFreeDatastoreSpaceForBackupPercentage: S.optional(S.Number),
          MinFreeDatastoreSpaceForBackupGB: S.optional(S.Number),
          MaxConcurrentVmBackups: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ResourceProviderConfigurationForVmwareVcenter" });
    case 5:
      return S.Union([
        /*@__PURE__*/ S.Struct({ MssqlServer: __S(592, __c37, 0) }),
        /*@__PURE__*/ S.Struct({ NasShare: __S(593, __c37, 1) }),
        /*@__PURE__*/ S.Struct({ OracledbServer: __S(592, __c37, 0) }),
        /*@__PURE__*/ S.Struct({ OracledbCluster: __S(594, __c37, 2) }),
        /*@__PURE__*/ S.Struct({ ServerHost: __S(592, __c37, 0) }),
        /*@__PURE__*/ S.Struct({ VmwareEsxi: __S(595, __c37, 3) }),
        /*@__PURE__*/ S.Struct({ VmwareVcenter: __S(596, __c37, 4) }),
      ]);
    case 6:
      return S.suspend(() =>
        S.Struct({
          MssqlDatabase: S.optional(__S(576, __c36, 0)),
          NasFilesystem: S.optional(__S(577, __c36, 1)),
          OracledbDatabase: S.optional(__S(578, __c36, 2)),
          ServerFilesystem: S.optional(__S(581, __c36, 5)),
          VmwareVm: S.optional(__S(582, __c36, 6)),
        }),
      ).annotate({ identifier: "ResourceTargetConfigurations" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
