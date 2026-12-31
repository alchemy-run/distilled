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
const ns = /*@__PURE__*/ T.XmlNamespace("http://ecs.amazonaws.com/doc/2014-11-13/");
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "ECS",
  serviceShapeName: "AmazonEC2ContainerServiceV20141113",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "ecs" });
const ver = /*@__PURE__*/ T.ServiceVersion("2014-11-13");
const proto = /*@__PURE__*/ T.AwsProtocolsAwsJson1_1();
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
              `https://ecs-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(`https://ecs-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(`https://ecs.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`);
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://ecs.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://ecs.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "ECS",
  service: "ECS",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class AttributeLimitExceededException
  extends /*@__PURE__*/ S.TaggedError<AttributeLimitExceededException>()(
    "AttributeLimitExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withQuotaError) {}
export class BlockedException
  extends /*@__PURE__*/ S.TaggedError<BlockedException>()("BlockedException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withBadRequestError) {}
export class ClientException
  extends /*@__PURE__*/ S.TaggedError<ClientException>()("ClientException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withBadRequestError) {}
export class ClusterContainsCapacityProviderException
  extends /*@__PURE__*/ S.TaggedError<ClusterContainsCapacityProviderException>()(
    "ClusterContainsCapacityProviderException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withDependencyViolationError) {}
export class ClusterContainsContainerInstancesException
  extends /*@__PURE__*/ S.TaggedError<ClusterContainsContainerInstancesException>()(
    "ClusterContainsContainerInstancesException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withDependencyViolationError) {}
export class ClusterContainsServicesException
  extends /*@__PURE__*/ S.TaggedError<ClusterContainsServicesException>()(
    "ClusterContainsServicesException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withDependencyViolationError) {}
export class ClusterContainsTasksException
  extends /*@__PURE__*/ S.TaggedError<ClusterContainsTasksException>()(
    "ClusterContainsTasksException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withDependencyViolationError) {}
export class ClusterNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ClusterNotFoundException>()("ClusterNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withNotFoundError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()("ConflictException", {
    resourceIds: /*@__PURE__*/ S.optional(
      /*@__PURE__*/ S.suspend(() => __S(4448, __c139, 0)).annotate({ identifier: "ResourceIds" }),
    ),
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withConflictError) {}
export class DaemonNotActiveException
  extends /*@__PURE__*/ S.TaggedError<DaemonNotActiveException>()("DaemonNotActiveException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withConflictError) {}
export class DaemonNotFoundException
  extends /*@__PURE__*/ S.TaggedError<DaemonNotFoundException>()("DaemonNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withNotFoundError) {}
export class GatewayNotFoundException
  extends /*@__PURE__*/ S.TaggedError<GatewayNotFoundException>()("GatewayNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InfrastructureRoleAccessDenied
  extends /*@__PURE__*/ S.TaggedError<InfrastructureRoleAccessDenied>()(
    "InfrastructureRoleAccessDenied",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.SyntheticError({
      from: "ClientException",
      message: { includes: "ServiceAccessDeniedException for ECSInfrastructureRole" },
    }),
  ).pipe(C.withBadRequestError, C.withRetryableError, C.withAuthError) {}
export class InvalidParameterException
  extends /*@__PURE__*/ S.TaggedError<InvalidParameterException>()("InvalidParameterException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withBadRequestError) {}
export class LimitExceededException
  extends /*@__PURE__*/ S.TaggedError<LimitExceededException>()("LimitExceededException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withQuotaError, C.withThrottlingError, C.withRetryableError) {}
export class MissingVersionException
  extends /*@__PURE__*/ S.TaggedError<MissingVersionException>()("MissingVersionException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withBadRequestError) {}
export class NamespaceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<NamespaceNotFoundException>()("NamespaceNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withNotFoundError) {}
export class NoUpdateAvailableException
  extends /*@__PURE__*/ S.TaggedError<NoUpdateAvailableException>()("NoUpdateAvailableException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class PlatformTaskDefinitionIncompatibilityException
  extends /*@__PURE__*/ S.TaggedError<PlatformTaskDefinitionIncompatibilityException>()(
    "PlatformTaskDefinitionIncompatibilityException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withBadRequestError) {}
export class PlatformUnknownException
  extends /*@__PURE__*/ S.TaggedError<PlatformUnknownException>()("PlatformUnknownException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withBadRequestError) {}
export class ResourceInUseException
  extends /*@__PURE__*/ S.TaggedError<ResourceInUseException>()("ResourceInUseException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withConflictError, C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()("ResourceNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withNotFoundError) {}
export class ServerException
  extends /*@__PURE__*/ S.TaggedError<ServerException>()("ServerException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withServerError, C.withRetryableError) {}
export class ServiceDeploymentNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ServiceDeploymentNotFoundException>()(
    "ServiceDeploymentNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withNotFoundError) {}
export class ServiceLinkedRoleNotAssumable
  extends /*@__PURE__*/ S.TaggedError<ServiceLinkedRoleNotAssumable>()(
    "ServiceLinkedRoleNotAssumable",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.SyntheticError({
      from: "InvalidParameterException",
      message: { includes: "Unable to assume the service linked role" },
    }),
  ).pipe(C.withBadRequestError, C.withRetryableError) {}
export class ServiceNotActiveException
  extends /*@__PURE__*/ S.TaggedError<ServiceNotActiveException>()("ServiceNotActiveException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withConflictError) {}
export class ServiceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ServiceNotFoundException>()("ServiceNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withNotFoundError) {}
export class ServiceRoleNotAssumable
  extends /*@__PURE__*/ S.TaggedError<ServiceRoleNotAssumable>()(
    "ServiceRoleNotAssumable",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.SyntheticError({
      from: "InvalidParameterException",
      message: { includes: "Unable to assume role" },
    }),
  ).pipe(C.withBadRequestError, C.withRetryableError) {}
export class TargetNotConnectedException
  extends /*@__PURE__*/ S.TaggedError<TargetNotConnectedException>()(
    "TargetNotConnectedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withConflictError) {}
export class TargetNotFoundException
  extends /*@__PURE__*/ S.TaggedError<TargetNotFoundException>()("TargetNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withNotFoundError) {}
export class TaskSetNotFoundException
  extends /*@__PURE__*/ S.TaggedError<TaskSetNotFoundException>()("TaskSetNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withNotFoundError) {}
export class UnsupportedFeatureException
  extends /*@__PURE__*/ S.TaggedError<UnsupportedFeatureException>()(
    "UnsupportedFeatureException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withBadRequestError) {}
export class UpdateInProgressException
  extends /*@__PURE__*/ S.TaggedError<UpdateInProgressException>()("UpdateInProgressException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withConflictError, C.withRetryableError) {}
export interface AssociateGatewayWithClusterRequest {
  gateway: string;
  cluster: string;
}
export type GatewayClusterAssociationStatus =
  | "ACTIVE"
  | "DISASSOCIATING"
  | "INACTIVE"
  | (string & {});
export interface AssociateGatewayWithClusterResponse {
  gatewayArn?: string | undefined;
  clusterArn?: string | undefined;
  status?: GatewayClusterAssociationStatus | undefined;
}
export type DeploymentLifecycleHookAction = "ROLLBACK" | "CONTINUE" | (string & {});
export interface ContinueServiceDeploymentRequest {
  serviceDeploymentArn: string;
  hookId: string;
  action?: DeploymentLifecycleHookAction | undefined;
}
export interface ContinueServiceDeploymentResponse {
  serviceDeploymentArn?: string | undefined;
}
export type ManagedScalingStatus = "ENABLED" | "DISABLED" | (string & {});
export type ManagedScalingTargetCapacity = number;
export type ManagedScalingStepSize = number;
export type ManagedScalingInstanceWarmupPeriod = number;
export interface ManagedScaling {
  status?: ManagedScalingStatus | undefined;
  targetCapacity?: number | undefined;
  minimumScalingStepSize?: number | undefined;
  maximumScalingStepSize?: number | undefined;
  instanceWarmupPeriod?: number | undefined;
}
export type ManagedTerminationProtection = "ENABLED" | "DISABLED" | (string & {});
export type ManagedDraining = "ENABLED" | "DISABLED" | (string & {});
export interface AutoScalingGroupProvider {
  autoScalingGroupArn: string;
  managedScaling?: ManagedScaling | undefined;
  managedTerminationProtection?: ManagedTerminationProtection | undefined;
  managedDraining?: ManagedDraining | undefined;
}
export type StringList = string[];
export interface ManagedInstancesNetworkConfiguration {
  subnets?: string[] | undefined;
  securityGroups?: string[] | undefined;
}
export type TaskVolumeStorageGiB = number;
export type BoxedInteger = number;
export interface ManagedInstancesStorageConfiguration {
  storageSizeGiB?: number | undefined;
  volumeType?: string | undefined;
  iops?: number | undefined;
  throughputMiBps?: number | undefined;
}
export interface ManagedInstancesLocalStorageConfiguration {
  useLocalStorage?: boolean | undefined;
}
export type ManagedInstancesMonitoringOptions = "BASIC" | "DETAILED" | (string & {});
export type CapacityOptionType = "ON_DEMAND" | "SPOT" | "RESERVED" | (string & {});
export type BoxedBoolean = boolean;
export interface VCpuCountRangeRequest {
  min: number;
  max?: number | undefined;
}
export interface MemoryMiBRequest {
  min: number;
  max?: number | undefined;
}
export type CpuManufacturer = "intel" | "amd" | "amazon-web-services" | (string & {});
export type CpuManufacturerSet = CpuManufacturer[];
export type BoxedDouble = number;
export interface MemoryGiBPerVCpuRequest {
  min?: number | undefined;
  max?: number | undefined;
}
export type ExcludedInstanceType = string;
export type ExcludedInstanceTypeSet = string[];
export type InstanceGeneration = "current" | "previous" | (string & {});
export type InstanceGenerationSet = InstanceGeneration[];
export type BareMetal = "included" | "required" | "excluded" | (string & {});
export type BurstablePerformance = "included" | "required" | "excluded" | (string & {});
export interface NetworkInterfaceCountRequest {
  min?: number | undefined;
  max?: number | undefined;
}
export type LocalStorage = "included" | "required" | "excluded" | (string & {});
export type LocalStorageType = "hdd" | "ssd" | (string & {});
export type LocalStorageTypeSet = LocalStorageType[];
export interface TotalLocalStorageGBRequest {
  min?: number | undefined;
  max?: number | undefined;
}
export interface BaselineEbsBandwidthMbpsRequest {
  min?: number | undefined;
  max?: number | undefined;
}
export type AcceleratorType = "gpu" | "fpga" | "inference" | (string & {});
export type AcceleratorTypeSet = AcceleratorType[];
export interface AcceleratorCountRequest {
  min?: number | undefined;
  max?: number | undefined;
}
export type AcceleratorManufacturer =
  | "amazon-web-services"
  | "amd"
  | "nvidia"
  | "xilinx"
  | "habana"
  | (string & {});
export type AcceleratorManufacturerSet = AcceleratorManufacturer[];
export type AcceleratorName =
  | "a100"
  | "inferentia"
  | "k520"
  | "k80"
  | "m60"
  | "radeon-pro-v520"
  | "t4"
  | "vu9p"
  | "v100"
  | "a10g"
  | "h100"
  | "t4g"
  | "l40s"
  | "l4"
  | (string & {});
export type AcceleratorNameSet = AcceleratorName[];
export interface AcceleratorTotalMemoryMiBRequest {
  min?: number | undefined;
  max?: number | undefined;
}
export interface NetworkBandwidthGbpsRequest {
  min?: number | undefined;
  max?: number | undefined;
}
export type AllowedInstanceType = string;
export type AllowedInstanceTypeSet = string[];
export interface InstanceRequirementsRequest {
  vCpuCount: VCpuCountRangeRequest;
  memoryMiB: MemoryMiBRequest;
  cpuManufacturers?: CpuManufacturer[] | undefined;
  memoryGiBPerVCpu?: MemoryGiBPerVCpuRequest | undefined;
  excludedInstanceTypes?: string[] | undefined;
  instanceGenerations?: InstanceGeneration[] | undefined;
  spotMaxPricePercentageOverLowestPrice?: number | undefined;
  onDemandMaxPricePercentageOverLowestPrice?: number | undefined;
  bareMetal?: BareMetal | undefined;
  burstablePerformance?: BurstablePerformance | undefined;
  requireHibernateSupport?: boolean | undefined;
  networkInterfaceCount?: NetworkInterfaceCountRequest | undefined;
  localStorage?: LocalStorage | undefined;
  localStorageTypes?: LocalStorageType[] | undefined;
  totalLocalStorageGB?: TotalLocalStorageGBRequest | undefined;
  baselineEbsBandwidthMbps?: BaselineEbsBandwidthMbpsRequest | undefined;
  acceleratorTypes?: AcceleratorType[] | undefined;
  acceleratorCount?: AcceleratorCountRequest | undefined;
  acceleratorManufacturers?: AcceleratorManufacturer[] | undefined;
  acceleratorNames?: AcceleratorName[] | undefined;
  acceleratorTotalMemoryMiB?: AcceleratorTotalMemoryMiBRequest | undefined;
  networkBandwidthGbps?: NetworkBandwidthGbpsRequest | undefined;
  allowedInstanceTypes?: string[] | undefined;
  maxSpotPriceAsPercentageOfOptimalOnDemandPrice?: number | undefined;
}
export type CapacityReservationPreference =
  | "RESERVATIONS_ONLY"
  | "RESERVATIONS_FIRST"
  | "RESERVATIONS_EXCLUDED"
  | (string & {});
export interface CapacityReservationRequest {
  reservationGroupArn?: string | undefined;
  reservationPreference?: CapacityReservationPreference | undefined;
}
export interface InstanceLaunchTemplate {
  ec2InstanceProfileArn: string;
  networkConfiguration: ManagedInstancesNetworkConfiguration;
  storageConfiguration?: ManagedInstancesStorageConfiguration | undefined;
  localStorageConfiguration?: ManagedInstancesLocalStorageConfiguration | undefined;
  monitoring?: ManagedInstancesMonitoringOptions | undefined;
  capacityOptionType?: CapacityOptionType | undefined;
  instanceMetadataTagsPropagation?: boolean | undefined;
  instanceRequirements?: InstanceRequirementsRequest | undefined;
  fipsEnabled?: boolean | undefined;
  capacityReservations?: CapacityReservationRequest | undefined;
  nitroEnclavesEnabled?: boolean | undefined;
}
export type PropagateMITags = "CAPACITY_PROVIDER" | "NONE" | (string & {});
export interface InfrastructureOptimization {
  scaleInAfter?: number | undefined;
}
export type AutoRepairActionsStatus = "ENABLED" | "DISABLED" | (string & {});
export interface AutoRepairConfiguration {
  actionsStatus?: AutoRepairActionsStatus | undefined;
}
export interface CreateManagedInstancesProviderConfiguration {
  infrastructureRoleArn: string;
  instanceLaunchTemplate: InstanceLaunchTemplate;
  propagateTags?: PropagateMITags | undefined;
  infrastructureOptimization?: InfrastructureOptimization | undefined;
  autoRepairConfiguration?: AutoRepairConfiguration | undefined;
}
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  key?: string | undefined;
  value?: string | undefined;
}
export type Tags = Tag[];
export interface CreateCapacityProviderRequest {
  name: string;
  cluster?: string | undefined;
  autoScalingGroupProvider?: AutoScalingGroupProvider | undefined;
  managedInstancesProvider?: CreateManagedInstancesProviderConfiguration | undefined;
  tags?: Tag[] | undefined;
}
export type CapacityProviderStatus =
  | "PROVISIONING"
  | "ACTIVE"
  | "DEPROVISIONING"
  | "INACTIVE"
  | (string & {});
export interface ManagedInstancesProvider {
  infrastructureRoleArn?: string | undefined;
  instanceLaunchTemplate?: InstanceLaunchTemplate | undefined;
  propagateTags?: PropagateMITags | undefined;
  infrastructureOptimization?: InfrastructureOptimization | undefined;
  autoRepairConfiguration?: AutoRepairConfiguration | undefined;
}
export type CapacityProviderUpdateStatus =
  | "CREATE_IN_PROGRESS"
  | "CREATE_COMPLETE"
  | "CREATE_FAILED"
  | "DELETE_IN_PROGRESS"
  | "DELETE_COMPLETE"
  | "DELETE_FAILED"
  | "UPDATE_IN_PROGRESS"
  | "UPDATE_COMPLETE"
  | "UPDATE_FAILED"
  | (string & {});
export type CapacityProviderType =
  | "EC2_AUTOSCALING"
  | "MANAGED_INSTANCES"
  | "FARGATE"
  | "FARGATE_SPOT"
  | (string & {});
export interface CapacityProvider {
  capacityProviderArn?: string | undefined;
  name?: string | undefined;
  cluster?: string | undefined;
  status?: CapacityProviderStatus | undefined;
  autoScalingGroupProvider?: AutoScalingGroupProvider | undefined;
  managedInstancesProvider?: ManagedInstancesProvider | undefined;
  updateStatus?: CapacityProviderUpdateStatus | undefined;
  updateStatusReason?: string | undefined;
  tags?: Tag[] | undefined;
  type?: CapacityProviderType | undefined;
}
export interface CreateCapacityProviderResponse {
  capacityProvider?: CapacityProvider | undefined;
}
export type ClusterSettingName = "containerInsights" | (string & {});
export interface ClusterSetting {
  name?: ClusterSettingName | undefined;
  value?: string | undefined;
}
export type ClusterSettings = ClusterSetting[];
export type ExecuteCommandLogging = "NONE" | "DEFAULT" | "OVERRIDE" | (string & {});
export interface ExecuteCommandLogConfiguration {
  cloudWatchLogGroupName?: string | undefined;
  cloudWatchEncryptionEnabled?: boolean | undefined;
  s3BucketName?: string | undefined;
  s3EncryptionEnabled?: boolean | undefined;
  s3KeyPrefix?: string | undefined;
}
export interface ExecuteCommandConfiguration {
  kmsKeyId?: string | undefined;
  logging?: ExecuteCommandLogging | undefined;
  logConfiguration?: ExecuteCommandLogConfiguration | undefined;
}
export interface ManagedStorageConfiguration {
  kmsKeyId?: string | undefined;
  fargateEphemeralStorageKmsKeyId?: string | undefined;
}
export interface ClusterConfiguration {
  executeCommandConfiguration?: ExecuteCommandConfiguration | undefined;
  managedStorageConfiguration?: ManagedStorageConfiguration | undefined;
}
export type CapacityProviderStrategyItemWeight = number;
export type CapacityProviderStrategyItemBase = number;
export interface CapacityProviderStrategyItem {
  capacityProvider: string;
  weight?: number | undefined;
  base?: number | undefined;
}
export type CapacityProviderStrategy = CapacityProviderStrategyItem[];
export interface ClusterServiceConnectDefaultsRequest {
  namespace: string;
}
export interface CreateClusterRequest {
  clusterName?: string | undefined;
  tags?: Tag[] | undefined;
  settings?: ClusterSetting[] | undefined;
  configuration?: ClusterConfiguration | undefined;
  capacityProviders?: string[] | undefined;
  defaultCapacityProviderStrategy?: CapacityProviderStrategyItem[] | undefined;
  serviceConnectDefaults?: ClusterServiceConnectDefaultsRequest | undefined;
}
export interface KeyValuePair {
  name?: string | undefined;
  value?: string | undefined;
}
export type Statistics = KeyValuePair[];
export type AttachmentDetails = KeyValuePair[];
export interface Attachment {
  id?: string | undefined;
  type?: string | undefined;
  status?: string | undefined;
  details?: KeyValuePair[] | undefined;
}
export type Attachments = Attachment[];
export interface ClusterServiceConnectDefaults {
  namespace?: string | undefined;
}
export interface Cluster {
  clusterArn?: string | undefined;
  clusterName?: string | undefined;
  configuration?: ClusterConfiguration | undefined;
  status?: string | undefined;
  registeredContainerInstancesCount?: number | undefined;
  runningTasksCount?: number | undefined;
  pendingTasksCount?: number | undefined;
  activeServicesCount?: number | undefined;
  statistics?: KeyValuePair[] | undefined;
  tags?: Tag[] | undefined;
  settings?: ClusterSetting[] | undefined;
  capacityProviders?: string[] | undefined;
  defaultCapacityProviderStrategy?: CapacityProviderStrategyItem[] | undefined;
  attachments?: Attachment[] | undefined;
  attachmentsStatus?: string | undefined;
  serviceConnectDefaults?: ClusterServiceConnectDefaults | undefined;
}
export interface CreateClusterResponse {
  cluster?: Cluster | undefined;
}
export type DaemonDrainPercent = number;
export interface DaemonAlarmConfiguration {
  alarmNames?: string[] | undefined;
  enable?: boolean | undefined;
}
export interface DaemonDeploymentConfiguration {
  drainPercent?: number | undefined;
  alarms?: DaemonAlarmConfiguration | undefined;
  bakeTimeInMinutes?: number | undefined;
}
export type DaemonPropagateTags = "DAEMON" | "NONE" | (string & {});
export interface CreateDaemonRequest {
  daemonName: string;
  clusterArn?: string | undefined;
  daemonTaskDefinitionArn: string;
  capacityProviderArns: string[];
  deploymentConfiguration?: DaemonDeploymentConfiguration | undefined;
  tags?: Tag[] | undefined;
  propagateTags?: DaemonPropagateTags | undefined;
  enableECSManagedTags?: boolean | undefined;
  enableExecuteCommand?: boolean | undefined;
  clientToken?: string | undefined;
  critical?: boolean | undefined;
}
export type DaemonStatus = "ACTIVE" | "DELETE_IN_PROGRESS" | (string & {});
export interface CreateDaemonResponse {
  daemonArn?: string | undefined;
  status?: DaemonStatus | undefined;
  createdAt?: Date | undefined;
  deploymentArn?: string | undefined;
}
export interface ExpressGatewayServiceAwsLogsConfiguration {
  logGroup: string;
  logStreamPrefix: string;
}
export interface ExpressGatewayRepositoryCredentials {
  credentialsParameter?: string | undefined;
}
export type EnvironmentVariables = KeyValuePair[];
export interface Secret {
  name: string;
  valueFrom: string;
}
export type SecretList = Secret[];
export interface ExpressGatewayContainer {
  image: string;
  containerPort?: number | undefined;
  awsLogsConfiguration?: ExpressGatewayServiceAwsLogsConfiguration | undefined;
  repositoryCredentials?: ExpressGatewayRepositoryCredentials | undefined;
  command?: string[] | undefined;
  environment?: KeyValuePair[] | undefined;
  secrets?: Secret[] | undefined;
}
export interface ExpressGatewayServiceNetworkConfiguration {
  securityGroups?: string[] | undefined;
  subnets?: string[] | undefined;
}
export type ExpressCpuArchitecture = "X86_64" | "ARM64" | (string & {});
export type ExpressGatewayServiceScalingMetric =
  | "AVERAGE_CPU"
  | "AVERAGE_MEMORY"
  | "REQUEST_COUNT_PER_TARGET"
  | (string & {});
export interface ExpressGatewayScalingTarget {
  minTaskCount?: number | undefined;
  maxTaskCount?: number | undefined;
  autoScalingMetric?: ExpressGatewayServiceScalingMetric | undefined;
  autoScalingTargetValue?: number | undefined;
}
export interface CreateExpressGatewayServiceRequest {
  executionRoleArn?: string | undefined;
  infrastructureRoleArn: string;
  serviceName?: string | undefined;
  cluster?: string | undefined;
  healthCheckPath?: string | undefined;
  primaryContainer?: ExpressGatewayContainer | undefined;
  taskRoleArn?: string | undefined;
  networkConfiguration?: ExpressGatewayServiceNetworkConfiguration | undefined;
  cpu?: string | undefined;
  memory?: string | undefined;
  cpuArchitecture?: ExpressCpuArchitecture | undefined;
  scalingTarget?: ExpressGatewayScalingTarget | undefined;
  tags?: Tag[] | undefined;
  taskDefinitionArn?: string | undefined;
}
export type ExpressGatewayServiceStatusCode = "ACTIVE" | "DRAINING" | "INACTIVE" | (string & {});
export interface ExpressGatewayServiceStatus {
  statusCode?: ExpressGatewayServiceStatusCode | undefined;
  statusReason?: string | undefined;
}
export type AccessType = "PUBLIC" | "PRIVATE" | (string & {});
export interface IngressPathSummary {
  accessType: AccessType;
  endpoint: string;
}
export type IngressPathSummaries = IngressPathSummary[];
export interface ExpressGatewayServiceConfiguration {
  serviceRevisionArn?: string | undefined;
  executionRoleArn?: string | undefined;
  taskRoleArn?: string | undefined;
  taskDefinitionArn?: string | undefined;
  cpu?: string | undefined;
  memory?: string | undefined;
  cpuArchitecture?: ExpressCpuArchitecture | undefined;
  networkConfiguration?: ExpressGatewayServiceNetworkConfiguration | undefined;
  healthCheckPath?: string | undefined;
  primaryContainer?: ExpressGatewayContainer | undefined;
  scalingTarget?: ExpressGatewayScalingTarget | undefined;
  ingressPaths?: IngressPathSummary[] | undefined;
  createdAt?: Date | undefined;
}
export type ExpressGatewayServiceConfigurations = ExpressGatewayServiceConfiguration[];
export interface ECSExpressGatewayService {
  cluster?: string | undefined;
  serviceName?: string | undefined;
  serviceArn?: string | undefined;
  infrastructureRoleArn?: string | undefined;
  status?: ExpressGatewayServiceStatus | undefined;
  currentDeployment?: string | undefined;
  activeConfigurations?: ExpressGatewayServiceConfiguration[] | undefined;
  tags?: Tag[] | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export interface CreateExpressGatewayServiceResponse {
  service?: ECSExpressGatewayService | undefined;
}
export type GatewayElbIpAddressType =
  | "ipv4"
  | "dualstack"
  | "dualstack-without-public-ipv4"
  | (string & {});
export interface GatewayElbNetworkConfiguration {
  inboundSecurityGroup?: string | undefined;
  subnets?: string[] | undefined;
  ipAddressType?: GatewayElbIpAddressType | undefined;
}
export type GatewayElbScheme = "internet-facing" | "internal" | (string & {});
export interface GatewayElbAccessLogS3Destination {
  bucket: string;
  prefix?: string | undefined;
}
export type GatewayElbAccessLogDestination = { s3: GatewayElbAccessLogS3Destination };
export interface GatewayElbAccessLogConfiguration {
  destination?: GatewayElbAccessLogDestination | undefined;
}
export type GatewayAlbProtocol = "HTTP" | "HTTPS" | (string & {});
export type GatewayAlbDesyncMitigationMode = "monitor" | "defensive" | "strictest" | (string & {});
export interface GatewayTestTrafficHeader {
  name: string;
  values: string[];
}
export interface GatewayAlbTestTrafficRules {
  header?: GatewayTestTrafficHeader | undefined;
}
export interface HostSharedAlbConfiguration {
  networkConfiguration?: GatewayElbNetworkConfiguration | undefined;
  scheme?: GatewayElbScheme | undefined;
  webACLArn?: string | undefined;
  accessLogs?: GatewayElbAccessLogConfiguration | undefined;
  port?: number | undefined;
  protocol?: GatewayAlbProtocol | undefined;
  maxAlbCount?: number | undefined;
  httpDesync?: GatewayAlbDesyncMitigationMode | undefined;
  testTrafficRules?: GatewayAlbTestTrafficRules | undefined;
}
export type GatewayConfiguration = { hostSharedAlb: HostSharedAlbConfiguration };
export type PropagateGatewayTags = "NONE" | "GATEWAY" | (string & {});
export interface CreateGatewayRequest {
  name: string;
  infrastructureRoleArn: string;
  clientToken?: string | undefined;
  deletionProtection?: boolean | undefined;
  configuration: GatewayConfiguration;
  tags?: Tag[] | undefined;
  propagateTags?: PropagateGatewayTags | undefined;
}
export type GatewayStatus =
  | "ACTIVE"
  | "UPDATE_IN_PROGRESS"
  | "UPDATE_COMPLETE"
  | "UPDATE_FAILED"
  | "DELETED"
  | (string & {});
export interface CreateGatewayResponse {
  gatewayArn?: string | undefined;
  name?: string | undefined;
  status?: GatewayStatus | undefined;
}
export type AvailabilityZoneRebalancing = "ENABLED" | "DISABLED" | (string & {});
export interface AdvancedConfiguration {
  alternateTargetGroupArn?: string | undefined;
  productionListenerRule?: string | undefined;
  testListenerRule?: string | undefined;
  roleArn?: string | undefined;
}
export interface LoadBalancer {
  targetGroupArn?: string | undefined;
  loadBalancerName?: string | undefined;
  containerName?: string | undefined;
  containerPort?: number | undefined;
  advancedConfiguration?: AdvancedConfiguration | undefined;
}
export type LoadBalancers = LoadBalancer[];
export interface ServiceRegistry {
  registryArn?: string | undefined;
  port?: number | undefined;
  containerName?: string | undefined;
  containerPort?: number | undefined;
}
export type ServiceRegistries = ServiceRegistry[];
export type LaunchType = "EC2" | "FARGATE" | "EXTERNAL" | "MANAGED_INSTANCES" | (string & {});
export type ThresholdType = "COUNT" | "BOUNDED_PERCENT" | "UNBOUNDED_PERCENT" | (string & {});
export interface ThresholdConfiguration {
  type: ThresholdType;
  value: number;
}
export interface DeploymentCircuitBreaker {
  enable: boolean;
  rollback: boolean;
  resetOnHealthyTask?: boolean | undefined;
  thresholdConfiguration?: ThresholdConfiguration | undefined;
}
export interface DeploymentAlarms {
  alarmNames: string[];
  rollback: boolean;
  enable: boolean;
}
export type DeploymentStrategy = "ROLLING" | "BLUE_GREEN" | "LINEAR" | "CANARY" | (string & {});
export type DeploymentLifecycleHookTargetType = "AWS_LAMBDA" | "PAUSE" | (string & {});
export type IAMRoleArn = string;
export type DeploymentLifecycleHookStage =
  | "RECONCILE_SERVICE"
  | "PRE_SCALE_UP"
  | "POST_SCALE_UP"
  | "TEST_TRAFFIC_SHIFT"
  | "POST_TEST_TRAFFIC_SHIFT"
  | "PRE_PRODUCTION_TRAFFIC_SHIFT"
  | "PRODUCTION_TRAFFIC_SHIFT"
  | "POST_PRODUCTION_TRAFFIC_SHIFT"
  | (string & {});
export type DeploymentLifecycleHookStageList = DeploymentLifecycleHookStage[];
export type HookDetails = unknown;
export type DeploymentLifecycleHookDuration = number;
export interface DeploymentLifecycleHookTimeoutConfiguration {
  timeoutInMinutes?: number | undefined;
  action?: DeploymentLifecycleHookAction | undefined;
}
export interface DeploymentLifecycleHook {
  targetType?: DeploymentLifecycleHookTargetType | undefined;
  hookTargetArn?: string | undefined;
  roleArn?: string | undefined;
  lifecycleStages?: DeploymentLifecycleHookStage[] | undefined;
  hookDetails?: any | undefined;
  timeoutConfiguration?: DeploymentLifecycleHookTimeoutConfiguration | undefined;
}
export type DeploymentLifecycleHookList = DeploymentLifecycleHook[];
export interface LinearConfiguration {
  stepPercent?: number | undefined;
  stepBakeTimeInMinutes?: number | undefined;
}
export interface CanaryConfiguration {
  canaryPercent?: number | undefined;
  canaryBakeTimeInMinutes?: number | undefined;
}
export type HealthyPercentInteger = number;
export type ServiceRevisionCleanup = "BLOCKING" | "DEFERRED" | (string & {});
export interface DeploymentEarlySuccessCriteria {
  enable: boolean;
  healthyPercent?: number | undefined;
  sourceServiceRevisionCleanup?: ServiceRevisionCleanup | undefined;
}
export interface DeploymentConfiguration {
  deploymentCircuitBreaker?: DeploymentCircuitBreaker | undefined;
  maximumPercent?: number | undefined;
  minimumHealthyPercent?: number | undefined;
  alarms?: DeploymentAlarms | undefined;
  strategy?: DeploymentStrategy | undefined;
  bakeTimeInMinutes?: number | undefined;
  lifecycleHooks?: DeploymentLifecycleHook[] | undefined;
  linearConfiguration?: LinearConfiguration | undefined;
  canaryConfiguration?: CanaryConfiguration | undefined;
  earlySuccessCriteria?: DeploymentEarlySuccessCriteria | undefined;
}
export type PlacementConstraintType = "distinctInstance" | "memberOf" | (string & {});
export interface PlacementConstraint {
  type?: PlacementConstraintType | undefined;
  expression?: string | undefined;
}
export type PlacementConstraints = PlacementConstraint[];
export type PlacementStrategyType = "random" | "spread" | "binpack" | (string & {});
export interface PlacementStrategy {
  type?: PlacementStrategyType | undefined;
  field?: string | undefined;
}
export type PlacementStrategies = PlacementStrategy[];
export type AssignPublicIp = "ENABLED" | "DISABLED" | (string & {});
export interface AwsVpcConfiguration {
  subnets: string[];
  securityGroups?: string[] | undefined;
  assignPublicIp?: AssignPublicIp | undefined;
}
export interface NetworkConfiguration {
  awsvpcConfiguration?: AwsVpcConfiguration | undefined;
}
export type SchedulingStrategy = "REPLICA" | "DAEMON" | (string & {});
export type DeploymentControllerType = "ECS" | "CODE_DEPLOY" | "EXTERNAL" | (string & {});
export interface DeploymentController {
  type: DeploymentControllerType;
}
export type PropagateTags = "TASK_DEFINITION" | "SERVICE" | "NONE" | (string & {});
export type PortNumber = number;
export interface ServiceConnectTestTrafficHeaderMatchRules {
  exact: string;
}
export interface ServiceConnectTestTrafficHeaderRules {
  name: string;
  value?: ServiceConnectTestTrafficHeaderMatchRules | undefined;
}
export interface ServiceConnectTestTrafficRules {
  header: ServiceConnectTestTrafficHeaderRules;
}
export interface ServiceConnectClientAlias {
  port: number;
  dnsName?: string | undefined;
  testTrafficRules?: ServiceConnectTestTrafficRules | undefined;
}
export type ServiceConnectClientAliasList = ServiceConnectClientAlias[];
export type Duration = number;
export interface TimeoutConfiguration {
  idleTimeoutSeconds?: number | undefined;
  perRequestTimeoutSeconds?: number | undefined;
}
export interface ServiceConnectTlsCertificateAuthority {
  awsPcaAuthorityArn?: string | undefined;
}
export interface ServiceConnectTlsConfiguration {
  issuerCertificateAuthority: ServiceConnectTlsCertificateAuthority;
  kmsKey?: string | undefined;
  roleArn?: string | undefined;
}
export interface ServiceConnectService {
  portName: string;
  discoveryName?: string | undefined;
  clientAliases?: ServiceConnectClientAlias[] | undefined;
  ingressPortOverride?: number | undefined;
  timeout?: TimeoutConfiguration | undefined;
  tls?: ServiceConnectTlsConfiguration | undefined;
}
export type ServiceConnectServiceList = ServiceConnectService[];
export type LogDriver =
  | "json-file"
  | "syslog"
  | "journald"
  | "gelf"
  | "fluentd"
  | "awslogs"
  | "splunk"
  | "awsfirelens"
  | (string & {});
export type LogConfigurationOptionsMap = { [key: string]: string | undefined };
export interface LogConfiguration {
  logDriver: LogDriver;
  options?: { [key: string]: string | undefined } | undefined;
  secretOptions?: Secret[] | undefined;
}
export type ServiceConnectAccessLoggingFormat = "TEXT" | "JSON" | (string & {});
export type ServiceConnectIncludeQueryParameters = "DISABLED" | "ENABLED" | (string & {});
export interface ServiceConnectAccessLogConfiguration {
  format: ServiceConnectAccessLoggingFormat;
  includeQueryParameters?: ServiceConnectIncludeQueryParameters | undefined;
}
export type ServiceConnectContainerLogLevel = "debug" | "info" | (string & {});
export type ServiceConnectContainerConfiguration = { logLevel: ServiceConnectContainerLogLevel };
export type ServiceConnectContainerConfigurations = ServiceConnectContainerConfiguration[];
export interface ServiceConnectConfiguration {
  enabled: boolean;
  namespace?: string | undefined;
  services?: ServiceConnectService[] | undefined;
  logConfiguration?: LogConfiguration | undefined;
  accessLogConfiguration?: ServiceConnectAccessLogConfiguration | undefined;
  containerConfigurations?: ServiceConnectContainerConfiguration[] | undefined;
}
export type ECSVolumeName = string;
export type EBSKMSKeyId = string;
export type EBSVolumeType = string;
export type EBSSnapshotId = string;
export type EBSResourceType = "volume" | (string & {});
export interface EBSTagSpecification {
  resourceType: EBSResourceType;
  tags?: Tag[] | undefined;
  propagateTags?: PropagateTags | undefined;
}
export type EBSTagSpecifications = EBSTagSpecification[];
export type TaskFilesystemType = "ext3" | "ext4" | "xfs" | "ntfs" | (string & {});
export interface ServiceManagedEBSVolumeConfiguration {
  encrypted?: boolean | undefined;
  kmsKeyId?: string | undefined;
  volumeType?: string | undefined;
  sizeInGiB?: number | undefined;
  snapshotId?: string | undefined;
  volumeInitializationRate?: number | undefined;
  iops?: number | undefined;
  throughput?: number | undefined;
  tagSpecifications?: EBSTagSpecification[] | undefined;
  roleArn: string;
  filesystemType?: TaskFilesystemType | undefined;
}
export interface ServiceVolumeConfiguration {
  name: string;
  managedEBSVolume?: ServiceManagedEBSVolumeConfiguration | undefined;
}
export type ServiceVolumeConfigurations = ServiceVolumeConfiguration[];
export interface VpcLatticeAdvancedConfiguration {
  alternateTargetGroupArn?: string | undefined;
  productionListenerRule?: string | undefined;
  testListenerRule?: string | undefined;
}
export interface VpcLatticeConfiguration {
  roleArn: string;
  targetGroupArn: string;
  portName: string;
  advancedConfiguration?: VpcLatticeAdvancedConfiguration | undefined;
}
export type VpcLatticeConfigurations = VpcLatticeConfiguration[];
export type GatewayConnectorHealthCheckProtocol = "HTTP" | "HTTPS" | (string & {});
export interface GatewayConnectorHealthCheckMatcher {
  httpCode?: string | undefined;
  grpcCode?: string | undefined;
}
export interface GatewayConnectorHealthCheck {
  healthCheckProtocol?: GatewayConnectorHealthCheckProtocol | undefined;
  healthCheckPort?: number | undefined;
  healthCheckPath?: string | undefined;
  healthCheckTimeoutSeconds?: number | undefined;
  healthCheckIntervalSeconds?: number | undefined;
  healthyThresholdCount?: number | undefined;
  unhealthyThresholdCount?: number | undefined;
  matcher?: GatewayConnectorHealthCheckMatcher | undefined;
}
export type AccessTypeList = AccessType[];
export interface GatewayConnectorFilters {
  accessTypes?: AccessType[] | undefined;
}
export interface GatewayConnectorDeregistrationDelay {
  timeoutSeconds?: number | undefined;
}
export interface GatewayConnector {
  portName: string;
  healthCheck?: GatewayConnectorHealthCheck | undefined;
  filters?: GatewayConnectorFilters | undefined;
  deregistrationDelay?: GatewayConnectorDeregistrationDelay | undefined;
}
export type GatewayConnectorList = GatewayConnector[];
export type MetricName = string;
export type MetricNamesList = string[];
export type MetricResolutionSeconds = number;
export interface MetricConfiguration {
  metricNames: string[];
  resolutionSeconds: number;
}
export type MetricConfigurationList = MetricConfiguration[];
export interface MonitoringConfiguration {
  metricConfigurations?: MetricConfiguration[] | undefined;
}
export interface CreateServiceRequest {
  cluster?: string | undefined;
  serviceName: string;
  taskDefinition?: string | undefined;
  availabilityZoneRebalancing?: AvailabilityZoneRebalancing | undefined;
  loadBalancers?: LoadBalancer[] | undefined;
  serviceRegistries?: ServiceRegistry[] | undefined;
  desiredCount?: number | undefined;
  clientToken?: string | undefined;
  launchType?: LaunchType | undefined;
  capacityProviderStrategy?: CapacityProviderStrategyItem[] | undefined;
  platformVersion?: string | undefined;
  role?: string | undefined;
  deploymentConfiguration?: DeploymentConfiguration | undefined;
  placementConstraints?: PlacementConstraint[] | undefined;
  placementStrategy?: PlacementStrategy[] | undefined;
  networkConfiguration?: NetworkConfiguration | undefined;
  healthCheckGracePeriodSeconds?: number | undefined;
  schedulingStrategy?: SchedulingStrategy | undefined;
  deploymentController?: DeploymentController | undefined;
  tags?: Tag[] | undefined;
  enableECSManagedTags?: boolean | undefined;
  propagateTags?: PropagateTags | undefined;
  enableExecuteCommand?: boolean | undefined;
  serviceConnectConfiguration?: ServiceConnectConfiguration | undefined;
  volumeConfigurations?: ServiceVolumeConfiguration[] | undefined;
  vpcLatticeConfigurations?: VpcLatticeConfiguration[] | undefined;
  gatewayConnectors?: GatewayConnector[] | undefined;
  monitoring?: MonitoringConfiguration | undefined;
}
export type ScaleUnit = "PERCENT" | (string & {});
export interface Scale {
  value?: number | undefined;
  unit?: ScaleUnit | undefined;
}
export type StabilityStatus = "STEADY_STATE" | "STABILIZING" | (string & {});
export interface DeploymentEphemeralStorage {
  kmsKeyId?: string | undefined;
}
export interface TaskSet {
  id?: string | undefined;
  taskSetArn?: string | undefined;
  serviceArn?: string | undefined;
  clusterArn?: string | undefined;
  startedBy?: string | undefined;
  externalId?: string | undefined;
  status?: string | undefined;
  taskDefinition?: string | undefined;
  computedDesiredCount?: number | undefined;
  pendingCount?: number | undefined;
  runningCount?: number | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  launchType?: LaunchType | undefined;
  capacityProviderStrategy?: CapacityProviderStrategyItem[] | undefined;
  platformVersion?: string | undefined;
  platformFamily?: string | undefined;
  networkConfiguration?: NetworkConfiguration | undefined;
  loadBalancers?: LoadBalancer[] | undefined;
  serviceRegistries?: ServiceRegistry[] | undefined;
  scale?: Scale | undefined;
  stabilityStatus?: StabilityStatus | undefined;
  stabilityStatusAt?: Date | undefined;
  tags?: Tag[] | undefined;
  fargateEphemeralStorage?: DeploymentEphemeralStorage | undefined;
}
export type TaskSets = TaskSet[];
export type DeploymentRolloutState = "COMPLETED" | "FAILED" | "IN_PROGRESS" | (string & {});
export interface ServiceConnectServiceResource {
  discoveryName?: string | undefined;
  discoveryArn?: string | undefined;
}
export type ServiceConnectServiceResourceList = ServiceConnectServiceResource[];
export interface Deployment {
  id?: string | undefined;
  status?: string | undefined;
  taskDefinition?: string | undefined;
  desiredCount?: number | undefined;
  pendingCount?: number | undefined;
  runningCount?: number | undefined;
  failedTasks?: number | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  capacityProviderStrategy?: CapacityProviderStrategyItem[] | undefined;
  launchType?: LaunchType | undefined;
  platformVersion?: string | undefined;
  platformFamily?: string | undefined;
  networkConfiguration?: NetworkConfiguration | undefined;
  rolloutState?: DeploymentRolloutState | undefined;
  rolloutStateReason?: string | undefined;
  serviceConnectConfiguration?: ServiceConnectConfiguration | undefined;
  serviceConnectResources?: ServiceConnectServiceResource[] | undefined;
  volumeConfigurations?: ServiceVolumeConfiguration[] | undefined;
  fargateEphemeralStorage?: DeploymentEphemeralStorage | undefined;
  vpcLatticeConfigurations?: VpcLatticeConfiguration[] | undefined;
}
export type Deployments = Deployment[];
export interface ServiceEvent {
  id?: string | undefined;
  createdAt?: Date | undefined;
  message?: string | undefined;
}
export type ServiceEvents = ServiceEvent[];
export interface ServiceCurrentRevisionSummary {
  arn?: string | undefined;
  requestedTaskCount?: number | undefined;
  runningTaskCount?: number | undefined;
  pendingTaskCount?: number | undefined;
}
export type ServiceCurrentRevisionSummaryList = ServiceCurrentRevisionSummary[];
export type ResourceManagementType = "CUSTOMER" | "ECS" | (string & {});
export interface Service {
  serviceArn?: string | undefined;
  serviceName?: string | undefined;
  clusterArn?: string | undefined;
  loadBalancers?: LoadBalancer[] | undefined;
  serviceRegistries?: ServiceRegistry[] | undefined;
  status?: string | undefined;
  desiredCount?: number | undefined;
  runningCount?: number | undefined;
  pendingCount?: number | undefined;
  launchType?: LaunchType | undefined;
  capacityProviderStrategy?: CapacityProviderStrategyItem[] | undefined;
  platformVersion?: string | undefined;
  platformFamily?: string | undefined;
  taskDefinition?: string | undefined;
  deploymentConfiguration?: DeploymentConfiguration | undefined;
  taskSets?: TaskSet[] | undefined;
  deployments?: Deployment[] | undefined;
  roleArn?: string | undefined;
  events?: ServiceEvent[] | undefined;
  createdAt?: Date | undefined;
  currentServiceDeployment?: string | undefined;
  currentServiceRevisions?: ServiceCurrentRevisionSummary[] | undefined;
  placementConstraints?: PlacementConstraint[] | undefined;
  placementStrategy?: PlacementStrategy[] | undefined;
  networkConfiguration?: NetworkConfiguration | undefined;
  healthCheckGracePeriodSeconds?: number | undefined;
  schedulingStrategy?: SchedulingStrategy | undefined;
  deploymentController?: DeploymentController | undefined;
  tags?: Tag[] | undefined;
  createdBy?: string | undefined;
  enableECSManagedTags?: boolean | undefined;
  propagateTags?: PropagateTags | undefined;
  enableExecuteCommand?: boolean | undefined;
  availabilityZoneRebalancing?: AvailabilityZoneRebalancing | undefined;
  resourceManagementType?: ResourceManagementType | undefined;
}
export interface CreateServiceResponse {
  service?: Service | undefined;
}
export interface CreateTaskSetRequest {
  service: string;
  cluster: string;
  externalId?: string | undefined;
  taskDefinition: string;
  networkConfiguration?: NetworkConfiguration | undefined;
  loadBalancers?: LoadBalancer[] | undefined;
  serviceRegistries?: ServiceRegistry[] | undefined;
  launchType?: LaunchType | undefined;
  capacityProviderStrategy?: CapacityProviderStrategyItem[] | undefined;
  platformVersion?: string | undefined;
  scale?: Scale | undefined;
  clientToken?: string | undefined;
  tags?: Tag[] | undefined;
}
export interface CreateTaskSetResponse {
  taskSet?: TaskSet | undefined;
}
export type SettingName =
  | "serviceLongArnFormat"
  | "taskLongArnFormat"
  | "containerInstanceLongArnFormat"
  | "awsvpcTrunking"
  | "containerInsights"
  | "fargateFIPSMode"
  | "tagResourceAuthorization"
  | "fargateTaskRetirementWaitPeriod"
  | "guardDutyActivate"
  | "defaultLogDriverMode"
  | "fargateEventWindows"
  | (string & {});
export interface DeleteAccountSettingRequest {
  name: SettingName;
  principalArn?: string | undefined;
}
export type SettingType = "user" | "aws_managed" | (string & {});
export interface Setting {
  name?: SettingName | undefined;
  value?: string | undefined;
  principalArn?: string | undefined;
  type?: SettingType | undefined;
}
export interface DeleteAccountSettingResponse {
  setting?: Setting | undefined;
}
export type TargetType = "container-instance" | (string & {});
export interface Attribute {
  name: string;
  value?: string | undefined;
  targetType?: TargetType | undefined;
  targetId?: string | undefined;
}
export type Attributes = Attribute[];
export interface DeleteAttributesRequest {
  cluster?: string | undefined;
  attributes: Attribute[];
}
export interface DeleteAttributesResponse {
  attributes?: Attribute[] | undefined;
}
export interface DeleteCapacityProviderRequest {
  capacityProvider: string;
  cluster?: string | undefined;
}
export interface DeleteCapacityProviderResponse {
  capacityProvider?: CapacityProvider | undefined;
}
export interface DeleteClusterRequest {
  cluster: string;
}
export interface DeleteClusterResponse {
  cluster?: Cluster | undefined;
}
export interface DeleteDaemonRequest {
  daemonArn: string;
}
export interface DeleteDaemonResponse {
  daemonArn?: string | undefined;
  status?: DaemonStatus | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  deploymentArn?: string | undefined;
}
export interface DeleteDaemonTaskDefinitionRequest {
  daemonTaskDefinition: string;
}
export interface DeleteDaemonTaskDefinitionResponse {
  daemonTaskDefinitionArn?: string | undefined;
}
export interface DeleteExpressGatewayServiceRequest {
  serviceArn: string;
}
export interface DeleteExpressGatewayServiceResponse {
  service?: ECSExpressGatewayService | undefined;
}
export interface DeleteGatewayRequest {
  gateway: string;
}
export interface DeleteGatewayResponse {
  gatewayArn?: string | undefined;
  name?: string | undefined;
  status?: GatewayStatus | undefined;
}
export interface DeleteServiceRequest {
  cluster?: string | undefined;
  service: string;
  force?: boolean | undefined;
}
export interface DeleteServiceResponse {
  service?: Service | undefined;
}
export interface DeleteTaskDefinitionsRequest {
  taskDefinitions: string[];
}
export interface RepositoryCredentials {
  credentialsParameter: redacted.Redacted<string>;
}
export type TransportProtocol = "tcp" | "udp" | (string & {});
export type ApplicationProtocol = "http" | "http2" | "grpc" | (string & {});
export interface PortMapping {
  containerPort?: number | undefined;
  hostPort?: number | undefined;
  protocol?: TransportProtocol | undefined;
  name?: string | undefined;
  appProtocol?: ApplicationProtocol | undefined;
  containerPortRange?: string | undefined;
}
export type PortMappingList = PortMapping[];
export type IntegerList = number[];
export interface ContainerRestartPolicy {
  enabled: boolean;
  ignoredExitCodes?: number[] | undefined;
  restartAttemptPeriod?: number | undefined;
}
export type EnvironmentFileType = "s3" | (string & {});
export interface EnvironmentFile {
  value: string;
  type: EnvironmentFileType;
}
export type EnvironmentFiles = EnvironmentFile[];
export interface MountPoint {
  sourceVolume?: string | undefined;
  containerPath?: string | undefined;
  readOnly?: boolean | undefined;
}
export type MountPointList = MountPoint[];
export interface VolumeFrom {
  sourceContainer?: string | undefined;
  readOnly?: boolean | undefined;
}
export type VolumeFromList = VolumeFrom[];
export interface KernelCapabilities {
  add?: string[] | undefined;
  drop?: string[] | undefined;
}
export type DeviceCgroupPermission = "read" | "write" | "mknod" | (string & {});
export type DeviceCgroupPermissions = DeviceCgroupPermission[];
export interface Device {
  hostPath: string;
  containerPath?: string | undefined;
  permissions?: DeviceCgroupPermission[] | undefined;
}
export type DevicesList = Device[];
export interface Tmpfs {
  containerPath: string;
  size: number;
  mountOptions?: string[] | undefined;
}
export type TmpfsList = Tmpfs[];
export interface LinuxParameters {
  capabilities?: KernelCapabilities | undefined;
  devices?: Device[] | undefined;
  initProcessEnabled?: boolean | undefined;
  sharedMemorySize?: number | undefined;
  tmpfs?: Tmpfs[] | undefined;
  maxSwap?: number | undefined;
  swappiness?: number | undefined;
}
export type ContainerCondition = "START" | "COMPLETE" | "SUCCESS" | "HEALTHY" | (string & {});
export interface ContainerDependency {
  containerName: string;
  condition: ContainerCondition;
}
export type ContainerDependencies = ContainerDependency[];
export type VersionConsistency = "enabled" | "disabled" | (string & {});
export interface HostEntry {
  hostname: string;
  ipAddress: string;
}
export type HostEntryList = HostEntry[];
export type DockerLabelsMap = { [key: string]: string | undefined };
export type UlimitName =
  | "core"
  | "cpu"
  | "data"
  | "fsize"
  | "locks"
  | "memlock"
  | "msgqueue"
  | "nice"
  | "nofile"
  | "nproc"
  | "rss"
  | "rtprio"
  | "rttime"
  | "sigpending"
  | "stack"
  | (string & {});
export interface Ulimit {
  name: UlimitName;
  softLimit: number;
  hardLimit: number;
}
export type UlimitList = Ulimit[];
export interface HealthCheck {
  command: string[];
  interval?: number | undefined;
  timeout?: number | undefined;
  retries?: number | undefined;
  startPeriod?: number | undefined;
}
export interface SystemControl {
  namespace?: string | undefined;
  value?: string | undefined;
}
export type SystemControls = SystemControl[];
export type ResourceType = "GPU" | "InferenceAccelerator" | "NeuronDevice" | (string & {});
export interface NvidiaMpsAllocation {
  memory: number;
  maxComputePercent?: number | undefined;
}
export type SharingStrategy = { nvidiaMps: NvidiaMpsAllocation };
export interface ResourceRequirement {
  value?: string | undefined;
  type: ResourceType;
  sharingStrategy?: SharingStrategy | undefined;
}
export type ResourceRequirements = ResourceRequirement[];
export type FirelensConfigurationType = "fluentd" | "fluentbit" | (string & {});
export type FirelensConfigurationOptionsMap = { [key: string]: string | undefined };
export interface FirelensConfiguration {
  type: FirelensConfigurationType;
  options?: { [key: string]: string | undefined } | undefined;
}
export interface ContainerDefinition {
  name?: string | undefined;
  image?: string | undefined;
  repositoryCredentials?: RepositoryCredentials | undefined;
  cpu?: number | undefined;
  memory?: number | undefined;
  memoryReservation?: number | undefined;
  links?: string[] | undefined;
  portMappings?: PortMapping[] | undefined;
  essential?: boolean | undefined;
  restartPolicy?: ContainerRestartPolicy | undefined;
  entryPoint?: string[] | undefined;
  command?: string[] | undefined;
  environment?: KeyValuePair[] | undefined;
  environmentFiles?: EnvironmentFile[] | undefined;
  mountPoints?: MountPoint[] | undefined;
  volumesFrom?: VolumeFrom[] | undefined;
  linuxParameters?: LinuxParameters | undefined;
  secrets?: Secret[] | undefined;
  dependsOn?: ContainerDependency[] | undefined;
  startTimeout?: number | undefined;
  stopTimeout?: number | undefined;
  versionConsistency?: VersionConsistency | undefined;
  hostname?: string | undefined;
  user?: string | undefined;
  workingDirectory?: string | undefined;
  disableNetworking?: boolean | undefined;
  privileged?: boolean | undefined;
  readonlyRootFilesystem?: boolean | undefined;
  dnsServers?: string[] | undefined;
  dnsSearchDomains?: string[] | undefined;
  extraHosts?: HostEntry[] | undefined;
  dockerSecurityOptions?: string[] | undefined;
  interactive?: boolean | undefined;
  pseudoTerminal?: boolean | undefined;
  dockerLabels?: { [key: string]: string | undefined } | undefined;
  ulimits?: Ulimit[] | undefined;
  logConfiguration?: LogConfiguration | undefined;
  healthCheck?: HealthCheck | undefined;
  systemControls?: SystemControl[] | undefined;
  resourceRequirements?: ResourceRequirement[] | undefined;
  firelensConfiguration?: FirelensConfiguration | undefined;
  credentialSpecs?: string[] | undefined;
}
export type ContainerDefinitions = ContainerDefinition[];
export type NetworkMode = "bridge" | "host" | "awsvpc" | "none" | (string & {});
export interface HostVolumeProperties {
  sourcePath?: string | undefined;
}
export type Scope = "task" | "shared" | (string & {});
export type StringMap = { [key: string]: string | undefined };
export interface DockerVolumeConfiguration {
  scope?: Scope | undefined;
  autoprovision?: boolean | undefined;
  driver?: string | undefined;
  driverOpts?: { [key: string]: string | undefined } | undefined;
  labels?: { [key: string]: string | undefined } | undefined;
}
export type EFSTransitEncryption = "ENABLED" | "DISABLED" | (string & {});
export type EFSAuthorizationConfigIAM = "ENABLED" | "DISABLED" | (string & {});
export interface EFSAuthorizationConfig {
  accessPointId?: string | undefined;
  iam?: EFSAuthorizationConfigIAM | undefined;
}
export interface EFSVolumeConfiguration {
  fileSystemId: string;
  rootDirectory?: string | undefined;
  transitEncryption?: EFSTransitEncryption | undefined;
  transitEncryptionPort?: number | undefined;
  authorizationConfig?: EFSAuthorizationConfig | undefined;
}
export interface S3FilesVolumeConfiguration {
  fileSystemArn: string;
  rootDirectory?: string | undefined;
  transitEncryptionPort?: number | undefined;
  accessPointArn?: string | undefined;
}
export interface FSxWindowsFileServerAuthorizationConfig {
  credentialsParameter: string;
  domain: string;
}
export interface FSxWindowsFileServerVolumeConfiguration {
  fileSystemId: string;
  rootDirectory: string;
  authorizationConfig: FSxWindowsFileServerAuthorizationConfig;
}
export interface Volume {
  name?: string | undefined;
  host?: HostVolumeProperties | undefined;
  dockerVolumeConfiguration?: DockerVolumeConfiguration | undefined;
  efsVolumeConfiguration?: EFSVolumeConfiguration | undefined;
  s3filesVolumeConfiguration?: S3FilesVolumeConfiguration | undefined;
  fsxWindowsFileServerVolumeConfiguration?: FSxWindowsFileServerVolumeConfiguration | undefined;
  configuredAtLaunch?: boolean | undefined;
}
export type VolumeList = Volume[];
export type TaskDefinitionStatus = "ACTIVE" | "INACTIVE" | "DELETE_IN_PROGRESS" | (string & {});
export type RequiresAttributes = Attribute[];
export type TaskDefinitionPlacementConstraintType = "memberOf" | (string & {});
export interface TaskDefinitionPlacementConstraint {
  type?: TaskDefinitionPlacementConstraintType | undefined;
  expression?: string | undefined;
}
export type TaskDefinitionPlacementConstraints = TaskDefinitionPlacementConstraint[];
export type Compatibility = "EC2" | "FARGATE" | "EXTERNAL" | "MANAGED_INSTANCES" | (string & {});
export type CompatibilityList = Compatibility[];
export type CPUArchitecture = "X86_64" | "ARM64" | (string & {});
export type OSFamily =
  | "WINDOWS_SERVER_2019_FULL"
  | "WINDOWS_SERVER_2019_CORE"
  | "WINDOWS_SERVER_2016_FULL"
  | "WINDOWS_SERVER_2004_CORE"
  | "WINDOWS_SERVER_2022_CORE"
  | "WINDOWS_SERVER_2022_FULL"
  | "WINDOWS_SERVER_2025_CORE"
  | "WINDOWS_SERVER_2025_FULL"
  | "WINDOWS_SERVER_20H2_CORE"
  | "LINUX"
  | (string & {});
export interface RuntimePlatform {
  cpuArchitecture?: CPUArchitecture | undefined;
  operatingSystemFamily?: OSFamily | undefined;
}
export interface InferenceAccelerator {
  deviceName: string;
  deviceType: string;
}
export type InferenceAccelerators = InferenceAccelerator[];
export type PidMode = "host" | "task" | (string & {});
export type IpcMode = "host" | "task" | "none" | (string & {});
export type ProxyConfigurationType = "APPMESH" | (string & {});
export type ProxyConfigurationProperties = KeyValuePair[];
export interface ProxyConfiguration {
  type?: ProxyConfigurationType | undefined;
  containerName: string;
  properties?: KeyValuePair[] | undefined;
}
export interface EphemeralStorage {
  sizeInGiB: number;
}
export type IsolationMode = "SHARED" | "ISOLATED_SANDBOX" | "CONFIDENTIAL_SANDBOX" | (string & {});
export interface TrustedExecutionConfiguration {
  isolationMode: IsolationMode;
  attestationPolicy?: string | undefined;
}
export interface TaskDefinition {
  taskDefinitionArn?: string | undefined;
  containerDefinitions?: ContainerDefinition[] | undefined;
  family?: string | undefined;
  taskRoleArn?: string | undefined;
  executionRoleArn?: string | undefined;
  networkMode?: NetworkMode | undefined;
  revision?: number | undefined;
  volumes?: Volume[] | undefined;
  status?: TaskDefinitionStatus | undefined;
  requiresAttributes?: Attribute[] | undefined;
  placementConstraints?: TaskDefinitionPlacementConstraint[] | undefined;
  compatibilities?: Compatibility[] | undefined;
  runtimePlatform?: RuntimePlatform | undefined;
  requiresCompatibilities?: Compatibility[] | undefined;
  cpu?: string | undefined;
  memory?: string | undefined;
  inferenceAccelerators?: InferenceAccelerator[] | undefined;
  pidMode?: PidMode | undefined;
  ipcMode?: IpcMode | undefined;
  proxyConfiguration?: ProxyConfiguration | undefined;
  registeredAt?: Date | undefined;
  deregisteredAt?: Date | undefined;
  deleteRequestedAt?: Date | undefined;
  registeredBy?: string | undefined;
  ephemeralStorage?: EphemeralStorage | undefined;
  enableFaultInjection?: boolean | undefined;
  trustedExecutionConfiguration?: TrustedExecutionConfiguration | undefined;
}
export type TaskDefinitionList = TaskDefinition[];
export interface Failure {
  arn?: string | undefined;
  reason?: string | undefined;
  detail?: string | undefined;
}
export type Failures = Failure[];
export interface DeleteTaskDefinitionsResponse {
  taskDefinitions?: TaskDefinition[] | undefined;
  failures?: Failure[] | undefined;
}
export interface DeleteTaskSetRequest {
  cluster: string;
  service: string;
  taskSet: string;
  force?: boolean | undefined;
}
export interface DeleteTaskSetResponse {
  taskSet?: TaskSet | undefined;
}
export interface DeregisterContainerInstanceRequest {
  cluster?: string | undefined;
  containerInstance: string;
  force?: boolean | undefined;
}
export interface VersionInfo {
  agentVersion?: string | undefined;
  agentHash?: string | undefined;
  dockerVersion?: string | undefined;
}
export interface Resource {
  name?: string | undefined;
  type?: string | undefined;
  doubleValue?: number | undefined;
  longValue?: number | undefined;
  integerValue?: number | undefined;
  stringSetValue?: string[] | undefined;
}
export type Resources = Resource[];
export type AgentUpdateStatus =
  | "PENDING"
  | "STAGING"
  | "STAGED"
  | "UPDATING"
  | "UPDATED"
  | "FAILED"
  | (string & {});
export type InstanceHealthCheckState =
  | "OK"
  | "IMPAIRED"
  | "INSUFFICIENT_DATA"
  | "INITIALIZING"
  | (string & {});
export type InstanceHealthCheckType =
  | "CONTAINER_RUNTIME"
  | "ACCELERATED_COMPUTE"
  | "DAEMON"
  | "AGENT_CONNECTIVITY"
  | (string & {});
export interface InstanceHealthCheckResult {
  type?: InstanceHealthCheckType | undefined;
  status?: InstanceHealthCheckState | undefined;
  statusReason?: string | undefined;
  lastUpdated?: Date | undefined;
  lastStatusChange?: Date | undefined;
}
export type InstanceHealthCheckResultList = InstanceHealthCheckResult[];
export interface ContainerInstanceHealthStatus {
  overallStatus?: InstanceHealthCheckState | undefined;
  details?: InstanceHealthCheckResult[] | undefined;
}
export type GpuSharingMode = "IDLE" | "NVIDIA_MPS" | "DEDICATED" | (string & {});
export interface GpuDevice {
  gpuId?: string | undefined;
  sharingMode?: GpuSharingMode | undefined;
  totalMemoryInMiB?: number | undefined;
  remainingMemoryInMiB?: number | undefined;
  containerCount?: number | undefined;
}
export type GpuDevices = GpuDevice[];
export interface ContainerInstance {
  containerInstanceArn?: string | undefined;
  ec2InstanceId?: string | undefined;
  capacityProviderName?: string | undefined;
  version?: number | undefined;
  versionInfo?: VersionInfo | undefined;
  remainingResources?: Resource[] | undefined;
  registeredResources?: Resource[] | undefined;
  status?: string | undefined;
  statusReason?: string | undefined;
  agentConnected?: boolean | undefined;
  runningTasksCount?: number | undefined;
  pendingTasksCount?: number | undefined;
  agentUpdateStatus?: AgentUpdateStatus | undefined;
  attributes?: Attribute[] | undefined;
  registeredAt?: Date | undefined;
  attachments?: Attachment[] | undefined;
  tags?: Tag[] | undefined;
  healthStatus?: ContainerInstanceHealthStatus | undefined;
  gpuDevices?: GpuDevice[] | undefined;
}
export interface DeregisterContainerInstanceResponse {
  containerInstance?: ContainerInstance | undefined;
}
export interface DeregisterTaskDefinitionRequest {
  taskDefinition: string;
}
export interface DeregisterTaskDefinitionResponse {
  taskDefinition?: TaskDefinition | undefined;
}
export type CapacityProviderField = "TAGS" | (string & {});
export type CapacityProviderFieldList = CapacityProviderField[];
export interface DescribeCapacityProvidersRequest {
  capacityProviders?: string[] | undefined;
  cluster?: string | undefined;
  include?: CapacityProviderField[] | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type CapacityProviders = CapacityProvider[];
export interface DescribeCapacityProvidersResponse {
  capacityProviders?: CapacityProvider[] | undefined;
  failures?: Failure[] | undefined;
  nextToken?: string | undefined;
}
export type ClusterField =
  | "ATTACHMENTS"
  | "CONFIGURATIONS"
  | "SETTINGS"
  | "STATISTICS"
  | "TAGS"
  | (string & {});
export type ClusterFieldList = ClusterField[];
export interface DescribeClustersRequest {
  clusters?: string[] | undefined;
  include?: ClusterField[] | undefined;
}
export type Clusters = Cluster[];
export interface DescribeClustersResponse {
  clusters?: Cluster[] | undefined;
  failures?: Failure[] | undefined;
}
export type ContainerInstanceField = "TAGS" | "CONTAINER_INSTANCE_HEALTH" | (string & {});
export type ContainerInstanceFieldList = ContainerInstanceField[];
export interface DescribeContainerInstancesRequest {
  cluster?: string | undefined;
  containerInstances: string[];
  include?: ContainerInstanceField[] | undefined;
}
export type ContainerInstances = ContainerInstance[];
export interface DescribeContainerInstancesResponse {
  containerInstances?: ContainerInstance[] | undefined;
  failures?: Failure[] | undefined;
}
export interface DescribeDaemonRequest {
  daemonArn: string;
}
export interface DaemonCapacityProvider {
  arn?: string | undefined;
  runningCount?: number | undefined;
  withoutDaemonCount?: number | undefined;
}
export type DaemonCapacityProviderList = DaemonCapacityProvider[];
export interface DaemonRevisionDetail {
  arn?: string | undefined;
  capacityProviders?: DaemonCapacityProvider[] | undefined;
  totalRunningCount?: number | undefined;
  totalWithoutDaemonCount?: number | undefined;
}
export type DaemonRevisionDetailList = DaemonRevisionDetail[];
export interface DaemonDetail {
  daemonArn?: string | undefined;
  clusterArn?: string | undefined;
  status?: DaemonStatus | undefined;
  currentRevisions?: DaemonRevisionDetail[] | undefined;
  deploymentArn?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export interface DescribeDaemonResponse {
  daemon?: DaemonDetail | undefined;
}
export interface DescribeDaemonDeploymentsRequest {
  daemonDeploymentArns: string[];
}
export type DaemonDeploymentStatus =
  | "PENDING"
  | "SUCCESSFUL"
  | "STOPPED"
  | "STOP_REQUESTED"
  | "IN_PROGRESS"
  | "ROLLBACK_IN_PROGRESS"
  | "ROLLBACK_SUCCESSFUL"
  | "ROLLBACK_FAILED"
  | (string & {});
export interface DaemonDeploymentCapacityProvider {
  arn?: string | undefined;
  runningInstanceCount?: number | undefined;
  withoutDaemonInstanceCount?: number | undefined;
  drainingInstanceCount?: number | undefined;
}
export type DaemonDeploymentCapacityProviderList = DaemonDeploymentCapacityProvider[];
export interface DaemonDeploymentRevisionDetail {
  arn?: string | undefined;
  capacityProviders?: DaemonDeploymentCapacityProvider[] | undefined;
  totalRunningInstanceCount?: number | undefined;
  totalWithoutDaemonInstanceCount?: number | undefined;
  totalDrainingInstanceCount?: number | undefined;
}
export type DaemonDeploymentRevisionDetailList = DaemonDeploymentRevisionDetail[];
export type DaemonDeploymentRollbackMonitorsStatus =
  | "TRIGGERED"
  | "MONITORING"
  | "MONITORING_COMPLETE"
  | "DISABLED"
  | (string & {});
export interface DaemonCircuitBreaker {
  failureCount?: number | undefined;
  status?: DaemonDeploymentRollbackMonitorsStatus | undefined;
  threshold?: number | undefined;
}
export interface DaemonDeploymentAlarms {
  status?: DaemonDeploymentRollbackMonitorsStatus | undefined;
  alarmNames?: string[] | undefined;
  triggeredAlarmNames?: string[] | undefined;
}
export interface DaemonRollback {
  reason?: string | undefined;
  startedAt?: Date | undefined;
  rollbackTargetDaemonRevisionArn?: string | undefined;
  rollbackCapacityProviders?: string[] | undefined;
}
export interface DaemonDeployment {
  daemonDeploymentArn?: string | undefined;
  clusterArn?: string | undefined;
  status?: DaemonDeploymentStatus | undefined;
  statusReason?: string | undefined;
  targetDaemonRevision?: DaemonDeploymentRevisionDetail | undefined;
  sourceDaemonRevisions?: DaemonDeploymentRevisionDetail[] | undefined;
  circuitBreaker?: DaemonCircuitBreaker | undefined;
  alarms?: DaemonDeploymentAlarms | undefined;
  rollback?: DaemonRollback | undefined;
  deploymentConfiguration?: DaemonDeploymentConfiguration | undefined;
  createdAt?: Date | undefined;
  startedAt?: Date | undefined;
  stoppedAt?: Date | undefined;
  finishedAt?: Date | undefined;
}
export type DaemonDeploymentList = DaemonDeployment[];
export interface DescribeDaemonDeploymentsResponse {
  failures?: Failure[] | undefined;
  daemonDeployments?: DaemonDeployment[] | undefined;
}
export interface DescribeDaemonRevisionsRequest {
  daemonRevisionArns: string[];
}
export interface DaemonContainerImage {
  containerName?: string | undefined;
  imageDigest?: string | undefined;
  image?: string | undefined;
}
export type DaemonContainerImages = DaemonContainerImage[];
export interface DaemonRevision {
  daemonRevisionArn?: string | undefined;
  clusterArn?: string | undefined;
  daemonArn?: string | undefined;
  daemonTaskDefinitionArn?: string | undefined;
  createdAt?: Date | undefined;
  containerImages?: DaemonContainerImage[] | undefined;
  propagateTags?: DaemonPropagateTags | undefined;
  enableECSManagedTags?: boolean | undefined;
  enableExecuteCommand?: boolean | undefined;
  critical?: boolean | undefined;
}
export type DaemonRevisions = DaemonRevision[];
export interface DescribeDaemonRevisionsResponse {
  daemonRevisions?: DaemonRevision[] | undefined;
  failures?: Failure[] | undefined;
}
export interface DescribeDaemonTaskDefinitionRequest {
  daemonTaskDefinition: string;
}
export interface DaemonLinuxParameters {
  capabilities?: KernelCapabilities | undefined;
  devices?: Device[] | undefined;
  initProcessEnabled?: boolean | undefined;
  tmpfs?: Tmpfs[] | undefined;
}
export interface DaemonContainerDefinition {
  name?: string | undefined;
  image: string;
  memory?: number | undefined;
  memoryReservation?: number | undefined;
  repositoryCredentials?: RepositoryCredentials | undefined;
  healthCheck?: HealthCheck | undefined;
  cpu?: number | undefined;
  essential?: boolean | undefined;
  entryPoint?: string[] | undefined;
  command?: string[] | undefined;
  workingDirectory?: string | undefined;
  environmentFiles?: EnvironmentFile[] | undefined;
  environment?: KeyValuePair[] | undefined;
  secrets?: Secret[] | undefined;
  readonlyRootFilesystem?: boolean | undefined;
  mountPoints?: MountPoint[] | undefined;
  logConfiguration?: LogConfiguration | undefined;
  firelensConfiguration?: FirelensConfiguration | undefined;
  privileged?: boolean | undefined;
  user?: string | undefined;
  ulimits?: Ulimit[] | undefined;
  linuxParameters?: DaemonLinuxParameters | undefined;
  dependsOn?: ContainerDependency[] | undefined;
  startTimeout?: number | undefined;
  stopTimeout?: number | undefined;
  systemControls?: SystemControl[] | undefined;
  interactive?: boolean | undefined;
  pseudoTerminal?: boolean | undefined;
  restartPolicy?: ContainerRestartPolicy | undefined;
}
export type DaemonContainerDefinitionList = DaemonContainerDefinition[];
export interface LogDriverVolumeConfiguration {
  driver: LogDriver;
}
export interface DaemonVolume {
  name?: string | undefined;
  host?: HostVolumeProperties | undefined;
  logDriverVolumeConfiguration?: LogDriverVolumeConfiguration | undefined;
}
export type DaemonVolumeList = DaemonVolume[];
export type DaemonTaskDefinitionStatus =
  | "ACTIVE"
  | "DELETE_IN_PROGRESS"
  | "DELETED"
  | (string & {});
export type DaemonPidMode = "none" | "shared" | (string & {});
export type DaemonIpcMode = "none" | "shared" | (string & {});
export interface DaemonTaskDefinition {
  daemonTaskDefinitionArn?: string | undefined;
  family?: string | undefined;
  revision?: number | undefined;
  taskRoleArn?: string | undefined;
  executionRoleArn?: string | undefined;
  containerDefinitions?: DaemonContainerDefinition[] | undefined;
  volumes?: DaemonVolume[] | undefined;
  cpu?: string | undefined;
  memory?: string | undefined;
  status?: DaemonTaskDefinitionStatus | undefined;
  registeredAt?: Date | undefined;
  deleteRequestedAt?: Date | undefined;
  registeredBy?: string | undefined;
  pidMode?: DaemonPidMode | undefined;
  ipcMode?: DaemonIpcMode | undefined;
}
export interface DescribeDaemonTaskDefinitionResponse {
  daemonTaskDefinition?: DaemonTaskDefinition | undefined;
}
export type ExpressGatewayServiceInclude = "TAGS" | (string & {});
export type ExpressGatewayServiceIncludeList = ExpressGatewayServiceInclude[];
export interface DescribeExpressGatewayServiceRequest {
  serviceArn: string;
  include?: ExpressGatewayServiceInclude[] | undefined;
}
export interface DescribeExpressGatewayServiceResponse {
  service?: ECSExpressGatewayService | undefined;
}
export interface DescribeGatewayRequest {
  gateway: string;
}
export interface GatewayOperationError {
  operation?: string | undefined;
  code?: string | undefined;
  message?: string | undefined;
}
export type GatewayOperationErrorList = GatewayOperationError[];
export interface GatewayResourceFailure {
  arn?: string | undefined;
  errors?: GatewayOperationError[] | undefined;
}
export type GatewayResourceFailureList = GatewayResourceFailure[];
export interface DescribeGatewayAlbConfiguration {
  networkConfiguration?: GatewayElbNetworkConfiguration | undefined;
  scheme?: GatewayElbScheme | undefined;
  accessLogs?: GatewayElbAccessLogConfiguration | undefined;
  webACLArn?: string | undefined;
  port?: number | undefined;
  protocol?: GatewayAlbProtocol | undefined;
  maxAlbCount?: number | undefined;
  currentAlbCount?: number | undefined;
  httpDesync?: GatewayAlbDesyncMitigationMode | undefined;
  testTrafficRules?: GatewayAlbTestTrafficRules | undefined;
}
export type DescribeGatewayConfiguration = { hostSharedAlb: DescribeGatewayAlbConfiguration };
export interface Gateway {
  gatewayArn?: string | undefined;
  name?: string | undefined;
  status?: GatewayStatus | undefined;
  statusReason?: string | undefined;
  failures?: GatewayResourceFailure[] | undefined;
  infrastructureRoleArn?: string | undefined;
  deletionProtection?: boolean | undefined;
  configuration?: DescribeGatewayConfiguration | undefined;
  accessType?: AccessType | undefined;
  propagateTags?: PropagateGatewayTags | undefined;
  tags?: Tag[] | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export interface DescribeGatewayResponse {
  gateway?: Gateway | undefined;
}
export interface DescribeGatewayResourcesRequest {
  gateway: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ElbGatewayResources {
  loadBalancerArn?: string | undefined;
  listenerArn?: string | undefined;
  securityGroup?: string | undefined;
  gatewayRouteArns?: string[] | undefined;
}
export type ElbGatewayResourcesList = ElbGatewayResources[];
export type GatewayInfrastructureResources = { hostSharedAlb: ElbGatewayResources[] };
export interface GatewayResources {
  gatewayArn?: string | undefined;
  resources?: GatewayInfrastructureResources | undefined;
}
export interface DescribeGatewayResourcesResponse {
  gatewayResources?: GatewayResources | undefined;
  nextToken?: string | undefined;
}
export interface DescribeGatewayRouteRequest {
  gatewayRouteArn: string;
}
export type GatewayRouteStatus =
  | "ACTIVE"
  | "CREATE_IN_PROGRESS"
  | "CREATE_FAILED"
  | "UPDATE_IN_PROGRESS"
  | "UPDATE_FAILED"
  | "DELETE_IN_PROGRESS"
  | "DELETE_FAILED"
  | (string & {});
export interface GatewayRouteLoadBalancerSecurityGroup {
  arn?: string | undefined;
  ruleArns?: string[] | undefined;
}
export type GatewayRouteLoadBalancerSecurityGroupList = GatewayRouteLoadBalancerSecurityGroup[];
export interface GatewayRouteAlbResources {
  acmCertificateArn?: string | undefined;
  loadBalancerArn?: string | undefined;
  listenerArn?: string | undefined;
  listenerRuleArn?: string | undefined;
  testListenerRuleArns?: string[] | undefined;
  loadBalancerSecurityGroups?: GatewayRouteLoadBalancerSecurityGroup[] | undefined;
  serviceSecurityGroupArn?: string | undefined;
}
export type GatewayRouteAlbResourcesList = GatewayRouteAlbResources[];
export type GatewayRouteResources = { hostSharedAlb: GatewayRouteAlbResources[] };
export interface GatewayRoute {
  gatewayRouteArn?: string | undefined;
  serviceArn?: string | undefined;
  serviceContainerPortName?: string | undefined;
  status?: GatewayRouteStatus | undefined;
  serviceUrl?: string | undefined;
  resources?: GatewayRouteResources | undefined;
}
export interface DescribeGatewayRouteResponse {
  gatewayRoute?: GatewayRoute | undefined;
}
export interface DescribeServiceDeploymentsRequest {
  serviceDeploymentArns: string[];
}
export interface ServiceRevisionSummary {
  arn?: string | undefined;
  requestedTaskCount?: number | undefined;
  runningTaskCount?: number | undefined;
  pendingTaskCount?: number | undefined;
  requestedTestTrafficWeight?: number | undefined;
  requestedProductionTrafficWeight?: number | undefined;
}
export type ServiceRevisionsSummaryList = ServiceRevisionSummary[];
export type ServiceDeploymentStatus =
  | "PENDING"
  | "SUCCESSFUL"
  | "STOPPED"
  | "STOP_REQUESTED"
  | "IN_PROGRESS"
  | "ROLLBACK_REQUESTED"
  | "ROLLBACK_IN_PROGRESS"
  | "ROLLBACK_SUCCESSFUL"
  | "ROLLBACK_FAILED"
  | (string & {});
export type ServiceDeploymentLifecycleStage =
  | "RECONCILE_SERVICE"
  | "PRE_SCALE_UP"
  | "SCALE_UP"
  | "POST_SCALE_UP"
  | "TEST_TRAFFIC_SHIFT"
  | "POST_TEST_TRAFFIC_SHIFT"
  | "PRODUCTION_TRAFFIC_SHIFT"
  | "POST_PRODUCTION_TRAFFIC_SHIFT"
  | "BAKE_TIME"
  | "CLEAN_UP"
  | (string & {});
export type DeploymentLifecycleHookStatus =
  | "AWAITING_ACTION"
  | "IN_PROGRESS"
  | "SUCCEEDED"
  | "FAILED"
  | "TIMED_OUT"
  | (string & {});
export interface DeploymentLifecycleHookDetail {
  hookId?: string | undefined;
  targetType?: DeploymentLifecycleHookTargetType | undefined;
  targetArn?: string | undefined;
  status?: DeploymentLifecycleHookStatus | undefined;
  expiresAt?: Date | undefined;
  timeoutAction?: DeploymentLifecycleHookAction | undefined;
}
export type DeploymentLifecycleHookDetailList = DeploymentLifecycleHookDetail[];
export interface Rollback {
  reason?: string | undefined;
  startedAt?: Date | undefined;
  serviceRevisionArn?: string | undefined;
}
export type ServiceDeploymentRollbackMonitorsStatus =
  | "TRIGGERED"
  | "MONITORING"
  | "MONITORING_COMPLETE"
  | "DISABLED"
  | (string & {});
export interface ServiceDeploymentCircuitBreaker {
  status?: ServiceDeploymentRollbackMonitorsStatus | undefined;
  failureCount?: number | undefined;
  threshold?: number | undefined;
}
export interface ServiceDeploymentAlarms {
  status?: ServiceDeploymentRollbackMonitorsStatus | undefined;
  alarmNames?: string[] | undefined;
  triggeredAlarmNames?: string[] | undefined;
}
export interface ServiceDeployment {
  serviceDeploymentArn?: string | undefined;
  serviceArn?: string | undefined;
  clusterArn?: string | undefined;
  createdAt?: Date | undefined;
  startedAt?: Date | undefined;
  finishedAt?: Date | undefined;
  stoppedAt?: Date | undefined;
  updatedAt?: Date | undefined;
  sourceServiceRevisions?: ServiceRevisionSummary[] | undefined;
  targetServiceRevision?: ServiceRevisionSummary | undefined;
  status?: ServiceDeploymentStatus | undefined;
  statusReason?: string | undefined;
  lifecycleStage?: ServiceDeploymentLifecycleStage | undefined;
  lifecycleHookDetails?: DeploymentLifecycleHookDetail[] | undefined;
  deploymentConfiguration?: DeploymentConfiguration | undefined;
  rollback?: Rollback | undefined;
  deploymentCircuitBreaker?: ServiceDeploymentCircuitBreaker | undefined;
  alarms?: ServiceDeploymentAlarms | undefined;
}
export type ServiceDeployments = ServiceDeployment[];
export interface DescribeServiceDeploymentsResponse {
  serviceDeployments?: ServiceDeployment[] | undefined;
  failures?: Failure[] | undefined;
}
export interface DescribeServiceRevisionsRequest {
  serviceRevisionArns: string[];
}
export interface ContainerImage {
  containerName?: string | undefined;
  imageDigest?: string | undefined;
  image?: string | undefined;
}
export type ContainerImages = ContainerImage[];
export interface ServiceRevisionLoadBalancer {
  targetGroupArn?: string | undefined;
  productionListenerRule?: string | undefined;
}
export type ServiceRevisionLoadBalancers = ServiceRevisionLoadBalancer[];
export interface ServiceRevisionVpcLatticeConfiguration {
  targetGroupArn?: string | undefined;
  productionListenerRule?: string | undefined;
}
export type ServiceRevisionVpcLatticeConfigurations = ServiceRevisionVpcLatticeConfiguration[];
export interface ResolvedConfiguration {
  loadBalancers?: ServiceRevisionLoadBalancer[] | undefined;
  vpcLatticeConfigurations?: ServiceRevisionVpcLatticeConfiguration[] | undefined;
}
export type ManagedResourceStatus =
  | "PROVISIONING"
  | "ACTIVE"
  | "DEPROVISIONING"
  | "DELETED"
  | "FAILED"
  | (string & {});
export interface ManagedLoadBalancer {
  arn?: string | undefined;
  status: ManagedResourceStatus;
  statusReason?: string | undefined;
  updatedAt: Date;
  scheme: string;
  subnetIds?: string[] | undefined;
  securityGroupIds?: string[] | undefined;
}
export interface ManagedSecurityGroup {
  arn?: string | undefined;
  status: ManagedResourceStatus;
  statusReason?: string | undefined;
  updatedAt: Date;
}
export type ManagedSecurityGroups = ManagedSecurityGroup[];
export interface ManagedCertificate {
  arn?: string | undefined;
  status: ManagedResourceStatus;
  statusReason?: string | undefined;
  updatedAt: Date;
  domainName: string;
}
export interface ManagedListener {
  arn?: string | undefined;
  status: ManagedResourceStatus;
  statusReason?: string | undefined;
  updatedAt: Date;
}
export interface ManagedListenerRule {
  arn?: string | undefined;
  status: ManagedResourceStatus;
  statusReason?: string | undefined;
  updatedAt: Date;
}
export interface ManagedTargetGroup {
  arn?: string | undefined;
  status: ManagedResourceStatus;
  statusReason?: string | undefined;
  updatedAt: Date;
  healthCheckPath: string;
  healthCheckPort: number;
  port: number;
}
export type ManagedTargetGroups = ManagedTargetGroup[];
export interface ManagedIngressPath {
  accessType: AccessType;
  endpoint: string;
  loadBalancer?: ManagedLoadBalancer | undefined;
  loadBalancerSecurityGroups?: ManagedSecurityGroup[] | undefined;
  certificate?: ManagedCertificate | undefined;
  listener?: ManagedListener | undefined;
  rule?: ManagedListenerRule | undefined;
  targetGroups?: ManagedTargetGroup[] | undefined;
}
export type ManagedIngressPaths = ManagedIngressPath[];
export interface ManagedScalableTarget {
  arn?: string | undefined;
  status: ManagedResourceStatus;
  statusReason?: string | undefined;
  updatedAt: Date;
  minCapacity: number;
  maxCapacity: number;
}
export interface ManagedApplicationAutoScalingPolicy {
  arn?: string | undefined;
  status: ManagedResourceStatus;
  statusReason?: string | undefined;
  updatedAt: Date;
  policyType: string;
  targetValue: number;
  metric: string;
}
export type ManagedApplicationAutoScalingPolicies = ManagedApplicationAutoScalingPolicy[];
export interface ManagedAutoScaling {
  scalableTarget?: ManagedScalableTarget | undefined;
  applicationAutoScalingPolicies?: ManagedApplicationAutoScalingPolicy[] | undefined;
}
export interface ManagedMetricAlarm {
  arn?: string | undefined;
  status: ManagedResourceStatus;
  statusReason?: string | undefined;
  updatedAt: Date;
}
export type ManagedMetricAlarms = ManagedMetricAlarm[];
export interface ManagedLogGroup {
  arn?: string | undefined;
  status: ManagedResourceStatus;
  statusReason?: string | undefined;
  updatedAt: Date;
  logGroupName: string;
}
export type ManagedLogGroups = ManagedLogGroup[];
export interface GatewayConnectionAlbResources {
  acmCertificateArn?: string | undefined;
  loadBalancerArn?: string | undefined;
  loadBalancerSecurityGroupArns?: string[] | undefined;
  listenerArn?: string | undefined;
  listenerRuleArn?: string | undefined;
  testListenerRuleArn?: string | undefined;
  targetGroupArn?: string | undefined;
  alternateTargetGroupArn?: string | undefined;
}
export type GatewayConnectionAlbResourcesList = GatewayConnectionAlbResources[];
export type GatewayConnectionResources = { hostSharedAlb: GatewayConnectionAlbResources[] };
export interface GatewayConnection {
  gatewayArn?: string | undefined;
  gatewayRouteArn?: string | undefined;
  portName?: string | undefined;
  serviceUrl?: string | undefined;
  accessType?: AccessType | undefined;
  status?: GatewayRouteStatus | undefined;
  resources?: GatewayConnectionResources | undefined;
}
export type GatewayConnectionList = GatewayConnection[];
export interface ECSManagedResources {
  ingressPaths?: ManagedIngressPath[] | undefined;
  autoScaling?: ManagedAutoScaling | undefined;
  metricAlarms?: ManagedMetricAlarm[] | undefined;
  serviceSecurityGroups?: ManagedSecurityGroup[] | undefined;
  logGroups?: ManagedLogGroup[] | undefined;
  gatewayConnections?: GatewayConnection[] | undefined;
}
export interface RuntimePlatformOverride {
  cpuArchitecture?: string | undefined;
}
export interface ServiceRevisionOverrides {
  runtimePlatform?: RuntimePlatformOverride | undefined;
}
export interface ServiceRevision {
  serviceRevisionArn?: string | undefined;
  serviceArn?: string | undefined;
  clusterArn?: string | undefined;
  taskDefinition?: string | undefined;
  capacityProviderStrategy?: CapacityProviderStrategyItem[] | undefined;
  launchType?: LaunchType | undefined;
  platformVersion?: string | undefined;
  platformFamily?: string | undefined;
  loadBalancers?: LoadBalancer[] | undefined;
  serviceRegistries?: ServiceRegistry[] | undefined;
  networkConfiguration?: NetworkConfiguration | undefined;
  containerImages?: ContainerImage[] | undefined;
  guardDutyEnabled?: boolean | undefined;
  serviceConnectConfiguration?: ServiceConnectConfiguration | undefined;
  volumeConfigurations?: ServiceVolumeConfiguration[] | undefined;
  fargateEphemeralStorage?: DeploymentEphemeralStorage | undefined;
  createdAt?: Date | undefined;
  vpcLatticeConfigurations?: VpcLatticeConfiguration[] | undefined;
  resolvedConfiguration?: ResolvedConfiguration | undefined;
  ecsManagedResources?: ECSManagedResources | undefined;
  overrides?: ServiceRevisionOverrides | undefined;
  gatewayConnectors?: GatewayConnector[] | undefined;
  monitoring?: MonitoringConfiguration | undefined;
}
export type ServiceRevisions = ServiceRevision[];
export interface DescribeServiceRevisionsResponse {
  serviceRevisions?: ServiceRevision[] | undefined;
  failures?: Failure[] | undefined;
}
export type ServiceField = "TAGS" | (string & {});
export type ServiceFieldList = ServiceField[];
export interface DescribeServicesRequest {
  cluster?: string | undefined;
  services: string[];
  include?: ServiceField[] | undefined;
}
export type Services = Service[];
export interface DescribeServicesResponse {
  services?: Service[] | undefined;
  failures?: Failure[] | undefined;
}
export type TaskDefinitionField = "TAGS" | (string & {});
export type TaskDefinitionFieldList = TaskDefinitionField[];
export interface DescribeTaskDefinitionRequest {
  taskDefinition: string;
  include?: TaskDefinitionField[] | undefined;
}
export interface DescribeTaskDefinitionResponse {
  taskDefinition?: TaskDefinition | undefined;
  tags?: Tag[] | undefined;
}
export type TaskField = "TAGS" | (string & {});
export type TaskFieldList = TaskField[];
export interface DescribeTasksRequest {
  cluster?: string | undefined;
  tasks: string[];
  include?: TaskField[] | undefined;
}
export type Connectivity = "CONNECTED" | "DISCONNECTED" | (string & {});
export interface NetworkBinding {
  bindIP?: string | undefined;
  containerPort?: number | undefined;
  hostPort?: number | undefined;
  protocol?: TransportProtocol | undefined;
  containerPortRange?: string | undefined;
  hostPortRange?: string | undefined;
}
export type NetworkBindings = NetworkBinding[];
export interface NetworkInterface {
  attachmentId?: string | undefined;
  privateIpv4Address?: string | undefined;
  ipv6Address?: string | undefined;
}
export type NetworkInterfaces = NetworkInterface[];
export type HealthStatus = "HEALTHY" | "UNHEALTHY" | "UNKNOWN" | (string & {});
export type ManagedAgentName = "ExecuteCommandAgent" | (string & {});
export interface ManagedAgent {
  lastStartedAt?: Date | undefined;
  name?: ManagedAgentName | undefined;
  reason?: string | undefined;
  lastStatus?: string | undefined;
}
export type ManagedAgents = ManagedAgent[];
export type GpuIds = string[];
export type NeuronDeviceIds = string[];
export interface Container {
  containerArn?: string | undefined;
  taskArn?: string | undefined;
  name?: string | undefined;
  image?: string | undefined;
  imageDigest?: string | undefined;
  runtimeId?: string | undefined;
  lastStatus?: string | undefined;
  exitCode?: number | undefined;
  reason?: string | undefined;
  networkBindings?: NetworkBinding[] | undefined;
  networkInterfaces?: NetworkInterface[] | undefined;
  healthStatus?: HealthStatus | undefined;
  managedAgents?: ManagedAgent[] | undefined;
  cpu?: string | undefined;
  memory?: string | undefined;
  memoryReservation?: string | undefined;
  gpuIds?: string[] | undefined;
  neuronDeviceIds?: string[] | undefined;
  gpuSharingStrategy?: SharingStrategy | undefined;
}
export type Containers = Container[];
export interface ContainerOverride {
  name?: string | undefined;
  command?: string[] | undefined;
  environment?: KeyValuePair[] | undefined;
  environmentFiles?: EnvironmentFile[] | undefined;
  cpu?: number | undefined;
  memory?: number | undefined;
  memoryReservation?: number | undefined;
  resourceRequirements?: ResourceRequirement[] | undefined;
}
export type ContainerOverrides = ContainerOverride[];
export interface InferenceAcceleratorOverride {
  deviceName?: string | undefined;
  deviceType?: string | undefined;
}
export type InferenceAcceleratorOverrides = InferenceAcceleratorOverride[];
export interface TaskOverride {
  containerOverrides?: ContainerOverride[] | undefined;
  cpu?: string | undefined;
  inferenceAcceleratorOverrides?: InferenceAcceleratorOverride[] | undefined;
  executionRoleArn?: string | undefined;
  memory?: string | undefined;
  taskRoleArn?: string | undefined;
  ephemeralStorage?: EphemeralStorage | undefined;
}
export type TaskStopCode =
  | "TaskFailedToStart"
  | "EssentialContainerExited"
  | "UserInitiated"
  | "ServiceSchedulerInitiated"
  | "SpotInterruption"
  | "TerminationNotice"
  | "InfrastructureHealth"
  | (string & {});
export interface TaskEphemeralStorage {
  sizeInGiB?: number | undefined;
  kmsKeyId?: string | undefined;
}
export type AttestationPolicyStatus = "CONFIGURED" | (string & {});
export interface TrustedExecutionSummary {
  isolationMode: IsolationMode;
  attestationPolicyStatus?: AttestationPolicyStatus | undefined;
}
export interface Task {
  attachments?: Attachment[] | undefined;
  attributes?: Attribute[] | undefined;
  availabilityZone?: string | undefined;
  capacityProviderName?: string | undefined;
  clusterArn?: string | undefined;
  connectivity?: Connectivity | undefined;
  connectivityAt?: Date | undefined;
  containerInstanceArn?: string | undefined;
  containers?: Container[] | undefined;
  cpu?: string | undefined;
  createdAt?: Date | undefined;
  desiredStatus?: string | undefined;
  enableExecuteCommand?: boolean | undefined;
  executionStoppedAt?: Date | undefined;
  group?: string | undefined;
  healthStatus?: HealthStatus | undefined;
  inferenceAccelerators?: InferenceAccelerator[] | undefined;
  lastStatus?: string | undefined;
  launchType?: LaunchType | undefined;
  memory?: string | undefined;
  overrides?: TaskOverride | undefined;
  platformVersion?: string | undefined;
  platformFamily?: string | undefined;
  pullStartedAt?: Date | undefined;
  pullStoppedAt?: Date | undefined;
  startedAt?: Date | undefined;
  startedBy?: string | undefined;
  stopCode?: TaskStopCode | undefined;
  stoppedAt?: Date | undefined;
  stoppedReason?: string | undefined;
  stoppingAt?: Date | undefined;
  tags?: Tag[] | undefined;
  taskArn?: string | undefined;
  taskDefinitionArn?: string | undefined;
  version?: number | undefined;
  ephemeralStorage?: EphemeralStorage | undefined;
  fargateEphemeralStorage?: TaskEphemeralStorage | undefined;
  trustedExecutionSummary?: TrustedExecutionSummary | undefined;
}
export type Tasks = Task[];
export interface DescribeTasksResponse {
  tasks?: Task[] | undefined;
  failures?: Failure[] | undefined;
}
export type TaskSetField = "TAGS" | (string & {});
export type TaskSetFieldList = TaskSetField[];
export interface DescribeTaskSetsRequest {
  cluster: string;
  service: string;
  taskSets?: string[] | undefined;
  include?: TaskSetField[] | undefined;
}
export interface DescribeTaskSetsResponse {
  taskSets?: TaskSet[] | undefined;
  failures?: Failure[] | undefined;
}
export interface DisassociateGatewayFromClusterRequest {
  gateway: string;
  cluster: string;
}
export interface DisassociateGatewayFromClusterResponse {
  gatewayArn?: string | undefined;
  clusterArn?: string | undefined;
  status?: GatewayClusterAssociationStatus | undefined;
}
export interface DiscoverPollEndpointRequest {
  containerInstance?: string | undefined;
  cluster?: string | undefined;
}
export interface DiscoverPollEndpointResponse {
  endpoint?: string | undefined;
  telemetryEndpoint?: string | undefined;
  serviceConnectEndpoint?: string | undefined;
}
export interface ExecuteCommandRequest {
  cluster?: string | undefined;
  container?: string | undefined;
  command: string;
  interactive: boolean;
  task: string;
}
export type SensitiveString = redacted.Redacted<string>;
export interface Session {
  sessionId?: string | undefined;
  streamUrl?: string | undefined;
  tokenValue?: redacted.Redacted<string> | undefined;
}
export interface ExecuteCommandResponse {
  clusterArn?: string | undefined;
  containerArn?: string | undefined;
  containerName?: string | undefined;
  interactive?: boolean | undefined;
  session?: Session | undefined;
  taskArn?: string | undefined;
}
export interface GetTaskProtectionRequest {
  cluster: string;
  tasks?: string[] | undefined;
}
export interface ProtectedTask {
  taskArn?: string | undefined;
  protectionEnabled?: boolean | undefined;
  expirationDate?: Date | undefined;
}
export type ProtectedTasks = ProtectedTask[];
export interface GetTaskProtectionResponse {
  protectedTasks?: ProtectedTask[] | undefined;
  failures?: Failure[] | undefined;
}
export interface ListAccountSettingsRequest {
  name?: SettingName | undefined;
  value?: string | undefined;
  principalArn?: string | undefined;
  effectiveSettings?: boolean | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type Settings = Setting[];
export interface ListAccountSettingsResponse {
  settings?: Setting[] | undefined;
  nextToken?: string | undefined;
}
export interface ListAttributesRequest {
  cluster?: string | undefined;
  targetType: TargetType;
  attributeName?: string | undefined;
  attributeValue?: string | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface ListAttributesResponse {
  attributes?: Attribute[] | undefined;
  nextToken?: string | undefined;
}
export interface ListClustersRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface ListClustersResponse {
  clusterArns?: string[] | undefined;
  nextToken?: string | undefined;
}
export type ContainerInstanceStatus =
  | "ACTIVE"
  | "DRAINING"
  | "REGISTERING"
  | "DEREGISTERING"
  | "REGISTRATION_FAILED"
  | (string & {});
export interface ListContainerInstancesRequest {
  cluster?: string | undefined;
  filter?: string | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  status?: ContainerInstanceStatus | undefined;
}
export interface ListContainerInstancesResponse {
  containerInstanceArns?: string[] | undefined;
  nextToken?: string | undefined;
}
export type DaemonDeploymentStatusList = DaemonDeploymentStatus[];
export interface CreatedAt {
  before?: Date | undefined;
  after?: Date | undefined;
}
export interface ListDaemonDeploymentsRequest {
  daemonArn: string;
  status?: DaemonDeploymentStatus[] | undefined;
  createdAt?: CreatedAt | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface DaemonDeploymentSummary {
  daemonDeploymentArn?: string | undefined;
  daemonArn?: string | undefined;
  clusterArn?: string | undefined;
  status?: DaemonDeploymentStatus | undefined;
  statusReason?: string | undefined;
  targetDaemonRevisionArn?: string | undefined;
  createdAt?: Date | undefined;
  startedAt?: Date | undefined;
  stoppedAt?: Date | undefined;
  finishedAt?: Date | undefined;
}
export type DaemonDeploymentSummaryList = DaemonDeploymentSummary[];
export interface ListDaemonDeploymentsResponse {
  nextToken?: string | undefined;
  daemonDeployments?: DaemonDeploymentSummary[] | undefined;
}
export interface ListDaemonsRequest {
  clusterArn?: string | undefined;
  capacityProviderArns?: string[] | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface DaemonSummary {
  daemonArn?: string | undefined;
  status?: DaemonStatus | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type DaemonSummariesList = DaemonSummary[];
export interface ListDaemonsResponse {
  daemonSummariesList?: DaemonSummary[] | undefined;
  nextToken?: string | undefined;
}
export type DaemonTaskDefinitionRevisionFilter = "LAST_REGISTERED" | (string & {});
export type DaemonTaskDefinitionStatusFilter =
  | "ACTIVE"
  | "DELETE_IN_PROGRESS"
  | "ALL"
  | (string & {});
export type SortOrder = "ASC" | "DESC" | (string & {});
export interface ListDaemonTaskDefinitionsRequest {
  familyPrefix?: string | undefined;
  family?: string | undefined;
  revision?: DaemonTaskDefinitionRevisionFilter | undefined;
  status?: DaemonTaskDefinitionStatusFilter | undefined;
  sort?: SortOrder | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface DaemonTaskDefinitionSummary {
  arn?: string | undefined;
  registeredAt?: Date | undefined;
  registeredBy?: string | undefined;
  deleteRequestedAt?: Date | undefined;
  status?: DaemonTaskDefinitionStatus | undefined;
}
export type DaemonTaskDefinitionSummaries = DaemonTaskDefinitionSummary[];
export interface ListDaemonTaskDefinitionsResponse {
  daemonTaskDefinitions?: DaemonTaskDefinitionSummary[] | undefined;
  nextToken?: string | undefined;
}
export type GatewayClusterAssociationStatusList = GatewayClusterAssociationStatus[];
export interface ListGatewayClusterAssociationsRequest {
  gateway?: string | undefined;
  cluster?: string | undefined;
  status?: GatewayClusterAssociationStatus[] | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface GatewayClusterAssociationSummary {
  gatewayArn?: string | undefined;
  clusterArn?: string | undefined;
  status?: GatewayClusterAssociationStatus | undefined;
}
export type GatewayClusterAssociationSummaryList = GatewayClusterAssociationSummary[];
export interface ListGatewayClusterAssociationsResponse {
  gatewayClusterAssociations?: GatewayClusterAssociationSummary[] | undefined;
  nextToken?: string | undefined;
}
export type GatewayRouteStatusList = GatewayRouteStatus[];
export interface ListGatewayRoutesRequest {
  gateway?: string | undefined;
  cluster?: string | undefined;
  service?: string | undefined;
  serviceContainerPortName?: string | undefined;
  status?: GatewayRouteStatus[] | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface GatewayRouteSummary {
  gatewayRouteArn?: string | undefined;
  gatewayArn?: string | undefined;
  clusterArn?: string | undefined;
  serviceArn?: string | undefined;
  serviceContainerPortName?: string | undefined;
  status?: GatewayRouteStatus | undefined;
}
export type GatewayRouteSummaryList = GatewayRouteSummary[];
export interface ListGatewayRoutesResponse {
  gatewayRoutes?: GatewayRouteSummary[] | undefined;
  nextToken?: string | undefined;
}
export type GatewayStatusList = GatewayStatus[];
export interface ListGatewaysRequest {
  names?: string[] | undefined;
  status?: GatewayStatus[] | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface GatewaySummary {
  gatewayArn?: string | undefined;
  name?: string | undefined;
  status?: GatewayStatus | undefined;
  createdAt?: Date | undefined;
}
export type GatewaySummaryList = GatewaySummary[];
export interface ListGatewaysResponse {
  gateways?: GatewaySummary[] | undefined;
  nextToken?: string | undefined;
}
export type ServiceDeploymentStatusList = ServiceDeploymentStatus[];
export interface ListServiceDeploymentsRequest {
  service: string;
  cluster?: string | undefined;
  status?: ServiceDeploymentStatus[] | undefined;
  createdAt?: CreatedAt | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface ServiceDeploymentBrief {
  serviceDeploymentArn?: string | undefined;
  serviceArn?: string | undefined;
  clusterArn?: string | undefined;
  startedAt?: Date | undefined;
  createdAt?: Date | undefined;
  finishedAt?: Date | undefined;
  targetServiceRevisionArn?: string | undefined;
  status?: ServiceDeploymentStatus | undefined;
  statusReason?: string | undefined;
}
export type ServiceDeploymentsBrief = ServiceDeploymentBrief[];
export interface ListServiceDeploymentsResponse {
  serviceDeployments?: ServiceDeploymentBrief[] | undefined;
  nextToken?: string | undefined;
}
export interface ListServicesRequest {
  cluster?: string | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  launchType?: LaunchType | undefined;
  schedulingStrategy?: SchedulingStrategy | undefined;
  resourceManagementType?: ResourceManagementType | undefined;
}
export interface ListServicesResponse {
  serviceArns?: string[] | undefined;
  nextToken?: string | undefined;
}
export interface ListServicesByNamespaceRequest {
  namespace: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface ListServicesByNamespaceResponse {
  serviceArns?: string[] | undefined;
  nextToken?: string | undefined;
}
export interface ListTagsForResourceRequest {
  resourceArn: string;
}
export interface ListTagsForResourceResponse {
  tags?: Tag[] | undefined;
}
export type TaskDefinitionFamilyStatus = "ACTIVE" | "INACTIVE" | "ALL" | (string & {});
export interface ListTaskDefinitionFamiliesRequest {
  familyPrefix?: string | undefined;
  status?: TaskDefinitionFamilyStatus | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface ListTaskDefinitionFamiliesResponse {
  families?: string[] | undefined;
  nextToken?: string | undefined;
}
export interface ListTaskDefinitionsRequest {
  familyPrefix?: string | undefined;
  status?: TaskDefinitionStatus | undefined;
  sort?: SortOrder | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface ListTaskDefinitionsResponse {
  taskDefinitionArns?: string[] | undefined;
  nextToken?: string | undefined;
}
export type DesiredStatus = "RUNNING" | "PENDING" | "STOPPED" | (string & {});
export interface ListTasksRequest {
  cluster?: string | undefined;
  containerInstance?: string | undefined;
  family?: string | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  startedBy?: string | undefined;
  serviceName?: string | undefined;
  desiredStatus?: DesiredStatus | undefined;
  launchType?: LaunchType | undefined;
  daemonName?: string | undefined;
}
export interface ListTasksResponse {
  taskArns?: string[] | undefined;
  nextToken?: string | undefined;
}
export interface PutAccountSettingRequest {
  name: SettingName;
  value: string;
  principalArn?: string | undefined;
}
export interface PutAccountSettingResponse {
  setting?: Setting | undefined;
}
export interface PutAccountSettingDefaultRequest {
  name: SettingName;
  value: string;
}
export interface PutAccountSettingDefaultResponse {
  setting?: Setting | undefined;
}
export interface PutAttributesRequest {
  cluster?: string | undefined;
  attributes: Attribute[];
}
export interface PutAttributesResponse {
  attributes?: Attribute[] | undefined;
}
export interface PutClusterCapacityProvidersRequest {
  cluster: string;
  capacityProviders: string[];
  defaultCapacityProviderStrategy: CapacityProviderStrategyItem[];
}
export interface PutClusterCapacityProvidersResponse {
  cluster?: Cluster | undefined;
}
export type PlatformDeviceType = "GPU" | "NEURON_DEVICE" | (string & {});
export interface PlatformDevice {
  id: string;
  type: PlatformDeviceType;
}
export type PlatformDevices = PlatformDevice[];
export interface RegisterContainerInstanceRequest {
  cluster?: string | undefined;
  instanceIdentityDocument?: string | undefined;
  instanceIdentityDocumentSignature?: string | undefined;
  totalResources?: Resource[] | undefined;
  versionInfo?: VersionInfo | undefined;
  containerInstanceArn?: string | undefined;
  attributes?: Attribute[] | undefined;
  platformDevices?: PlatformDevice[] | undefined;
  tags?: Tag[] | undefined;
}
export interface RegisterContainerInstanceResponse {
  containerInstance?: ContainerInstance | undefined;
}
export interface RegisterDaemonTaskDefinitionRequest {
  family: string;
  taskRoleArn?: string | undefined;
  executionRoleArn?: string | undefined;
  containerDefinitions: DaemonContainerDefinition[];
  cpu?: string | undefined;
  memory?: string | undefined;
  volumes?: DaemonVolume[] | undefined;
  tags?: Tag[] | undefined;
  pidMode?: DaemonPidMode | undefined;
  ipcMode?: DaemonIpcMode | undefined;
}
export interface RegisterDaemonTaskDefinitionResponse {
  daemonTaskDefinitionArn?: string | undefined;
}
export interface RegisterTaskDefinitionRequest {
  family: string;
  taskRoleArn?: string | undefined;
  executionRoleArn?: string | undefined;
  networkMode?: NetworkMode | undefined;
  containerDefinitions: ContainerDefinition[];
  volumes?: Volume[] | undefined;
  placementConstraints?: TaskDefinitionPlacementConstraint[] | undefined;
  requiresCompatibilities?: Compatibility[] | undefined;
  cpu?: string | undefined;
  memory?: string | undefined;
  tags?: Tag[] | undefined;
  pidMode?: PidMode | undefined;
  ipcMode?: IpcMode | undefined;
  proxyConfiguration?: ProxyConfiguration | undefined;
  inferenceAccelerators?: InferenceAccelerator[] | undefined;
  ephemeralStorage?: EphemeralStorage | undefined;
  runtimePlatform?: RuntimePlatform | undefined;
  enableFaultInjection?: boolean | undefined;
  trustedExecutionConfiguration?: TrustedExecutionConfiguration | undefined;
}
export interface RegisterTaskDefinitionResponse {
  taskDefinition?: TaskDefinition | undefined;
  tags?: Tag[] | undefined;
}
export interface TaskManagedEBSVolumeTerminationPolicy {
  deleteOnTermination: boolean;
}
export interface TaskManagedEBSVolumeConfiguration {
  encrypted?: boolean | undefined;
  kmsKeyId?: string | undefined;
  volumeType?: string | undefined;
  sizeInGiB?: number | undefined;
  snapshotId?: string | undefined;
  volumeInitializationRate?: number | undefined;
  iops?: number | undefined;
  throughput?: number | undefined;
  tagSpecifications?: EBSTagSpecification[] | undefined;
  roleArn: string;
  terminationPolicy?: TaskManagedEBSVolumeTerminationPolicy | undefined;
  filesystemType?: TaskFilesystemType | undefined;
}
export interface TaskVolumeConfiguration {
  name: string;
  managedEBSVolume?: TaskManagedEBSVolumeConfiguration | undefined;
}
export type TaskVolumeConfigurations = TaskVolumeConfiguration[];
export interface RunTaskRequest {
  capacityProviderStrategy?: CapacityProviderStrategyItem[] | undefined;
  cluster?: string | undefined;
  count?: number | undefined;
  enableECSManagedTags?: boolean | undefined;
  enableExecuteCommand?: boolean | undefined;
  group?: string | undefined;
  launchType?: LaunchType | undefined;
  networkConfiguration?: NetworkConfiguration | undefined;
  overrides?: TaskOverride | undefined;
  placementConstraints?: PlacementConstraint[] | undefined;
  placementStrategy?: PlacementStrategy[] | undefined;
  platformVersion?: string | undefined;
  propagateTags?: PropagateTags | undefined;
  referenceId?: string | undefined;
  startedBy?: string | undefined;
  tags?: Tag[] | undefined;
  taskDefinition: string;
  clientToken?: string | undefined;
  volumeConfigurations?: TaskVolumeConfiguration[] | undefined;
}
export interface RunTaskResponse {
  tasks?: Task[] | undefined;
  failures?: Failure[] | undefined;
}
export interface StartTaskRequest {
  cluster?: string | undefined;
  containerInstances: string[];
  enableECSManagedTags?: boolean | undefined;
  enableExecuteCommand?: boolean | undefined;
  group?: string | undefined;
  networkConfiguration?: NetworkConfiguration | undefined;
  overrides?: TaskOverride | undefined;
  propagateTags?: PropagateTags | undefined;
  referenceId?: string | undefined;
  startedBy?: string | undefined;
  tags?: Tag[] | undefined;
  taskDefinition: string;
  volumeConfigurations?: TaskVolumeConfiguration[] | undefined;
}
export interface StartTaskResponse {
  tasks?: Task[] | undefined;
  failures?: Failure[] | undefined;
}
export type StopServiceDeploymentStopType = "ABORT" | "ROLLBACK" | (string & {});
export interface StopServiceDeploymentRequest {
  serviceDeploymentArn: string;
  stopType?: StopServiceDeploymentStopType | undefined;
}
export interface StopServiceDeploymentResponse {
  serviceDeploymentArn?: string | undefined;
}
export interface StopTaskRequest {
  cluster?: string | undefined;
  task: string;
  reason?: string | undefined;
}
export interface StopTaskResponse {
  task?: Task | undefined;
}
export interface AttachmentStateChange {
  attachmentArn: string;
  status: string;
}
export type AttachmentStateChanges = AttachmentStateChange[];
export interface SubmitAttachmentStateChangesRequest {
  cluster?: string | undefined;
  attachments: AttachmentStateChange[];
}
export interface SubmitAttachmentStateChangesResponse {
  acknowledgment?: string | undefined;
}
export interface SubmitContainerStateChangeRequest {
  cluster?: string | undefined;
  task?: string | undefined;
  containerName?: string | undefined;
  runtimeId?: string | undefined;
  status?: string | undefined;
  exitCode?: number | undefined;
  reason?: string | undefined;
  networkBindings?: NetworkBinding[] | undefined;
}
export interface SubmitContainerStateChangeResponse {
  acknowledgment?: string | undefined;
}
export interface ContainerStateChange {
  containerName?: string | undefined;
  imageDigest?: string | undefined;
  runtimeId?: string | undefined;
  exitCode?: number | undefined;
  networkBindings?: NetworkBinding[] | undefined;
  reason?: string | undefined;
  status?: string | undefined;
}
export type ContainerStateChanges = ContainerStateChange[];
export interface ManagedAgentStateChange {
  containerName: string;
  managedAgentName: ManagedAgentName;
  status: string;
  reason?: string | undefined;
}
export type ManagedAgentStateChanges = ManagedAgentStateChange[];
export interface SubmitTaskStateChangeRequest {
  cluster?: string | undefined;
  task?: string | undefined;
  status?: string | undefined;
  reason?: string | undefined;
  containers?: ContainerStateChange[] | undefined;
  attachments?: AttachmentStateChange[] | undefined;
  managedAgents?: ManagedAgentStateChange[] | undefined;
  pullStartedAt?: Date | undefined;
  pullStoppedAt?: Date | undefined;
  executionStoppedAt?: Date | undefined;
}
export interface SubmitTaskStateChangeResponse {
  acknowledgment?: string | undefined;
}
export interface TagResourceRequest {
  resourceArn: string;
  tags: Tag[];
}
export interface TagResourceResponse {}
export type TagKeys = string[];
export interface UntagResourceRequest {
  resourceArn: string;
  tagKeys: string[];
}
export interface UntagResourceResponse {}
export interface AutoScalingGroupProviderUpdate {
  managedScaling?: ManagedScaling | undefined;
  managedTerminationProtection?: ManagedTerminationProtection | undefined;
  managedDraining?: ManagedDraining | undefined;
}
export interface InstanceLaunchTemplateUpdate {
  ec2InstanceProfileArn?: string | undefined;
  networkConfiguration?: ManagedInstancesNetworkConfiguration | undefined;
  storageConfiguration?: ManagedInstancesStorageConfiguration | undefined;
  instanceMetadataTagsPropagation?: boolean | undefined;
  localStorageConfiguration?: ManagedInstancesLocalStorageConfiguration | undefined;
  monitoring?: ManagedInstancesMonitoringOptions | undefined;
  instanceRequirements?: InstanceRequirementsRequest | undefined;
  capacityReservations?: CapacityReservationRequest | undefined;
}
export interface UpdateManagedInstancesProviderConfiguration {
  infrastructureRoleArn: string;
  instanceLaunchTemplate: InstanceLaunchTemplateUpdate;
  propagateTags?: PropagateMITags | undefined;
  infrastructureOptimization?: InfrastructureOptimization | undefined;
  autoRepairConfiguration?: AutoRepairConfiguration | undefined;
}
export interface UpdateCapacityProviderRequest {
  name: string;
  cluster?: string | undefined;
  autoScalingGroupProvider?: AutoScalingGroupProviderUpdate | undefined;
  managedInstancesProvider?: UpdateManagedInstancesProviderConfiguration | undefined;
}
export interface UpdateCapacityProviderResponse {
  capacityProvider?: CapacityProvider | undefined;
}
export interface UpdateClusterRequest {
  cluster: string;
  settings?: ClusterSetting[] | undefined;
  configuration?: ClusterConfiguration | undefined;
  serviceConnectDefaults?: ClusterServiceConnectDefaultsRequest | undefined;
}
export interface UpdateClusterResponse {
  cluster?: Cluster | undefined;
}
export interface UpdateClusterSettingsRequest {
  cluster: string;
  settings: ClusterSetting[];
}
export interface UpdateClusterSettingsResponse {
  cluster?: Cluster | undefined;
}
export interface UpdateContainerAgentRequest {
  cluster?: string | undefined;
  containerInstance: string;
}
export interface UpdateContainerAgentResponse {
  containerInstance?: ContainerInstance | undefined;
}
export interface UpdateContainerInstancesStateRequest {
  cluster?: string | undefined;
  containerInstances: string[];
  status: ContainerInstanceStatus;
}
export interface UpdateContainerInstancesStateResponse {
  containerInstances?: ContainerInstance[] | undefined;
  failures?: Failure[] | undefined;
}
export interface UpdateDaemonRequest {
  daemonArn: string;
  daemonTaskDefinitionArn: string;
  capacityProviderArns: string[];
  deploymentConfiguration?: DaemonDeploymentConfiguration | undefined;
  propagateTags?: DaemonPropagateTags | undefined;
  enableECSManagedTags?: boolean | undefined;
  enableExecuteCommand?: boolean | undefined;
  critical?: boolean | undefined;
}
export interface UpdateDaemonResponse {
  daemonArn?: string | undefined;
  status?: DaemonStatus | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  deploymentArn?: string | undefined;
}
export interface UpdateExpressGatewayServiceRequest {
  serviceArn: string;
  executionRoleArn?: string | undefined;
  healthCheckPath?: string | undefined;
  primaryContainer?: ExpressGatewayContainer | undefined;
  taskRoleArn?: string | undefined;
  networkConfiguration?: ExpressGatewayServiceNetworkConfiguration | undefined;
  cpu?: string | undefined;
  memory?: string | undefined;
  cpuArchitecture?: ExpressCpuArchitecture | undefined;
  scalingTarget?: ExpressGatewayScalingTarget | undefined;
  taskDefinitionArn?: string | undefined;
}
export interface UpdatedExpressGatewayService {
  serviceArn?: string | undefined;
  cluster?: string | undefined;
  serviceName?: string | undefined;
  status?: ExpressGatewayServiceStatus | undefined;
  targetConfiguration?: ExpressGatewayServiceConfiguration | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export interface UpdateExpressGatewayServiceResponse {
  service?: UpdatedExpressGatewayService | undefined;
}
export interface UpdateGatewayNetworkConfiguration {
  inboundSecurityGroup?: string | undefined;
}
export interface UpdateGatewayAlbConfiguration {
  networkConfiguration?: UpdateGatewayNetworkConfiguration | undefined;
  maxAlbCount?: number | undefined;
  webACLArn?: string | undefined;
  accessLogs?: GatewayElbAccessLogConfiguration | undefined;
  httpDesync?: GatewayAlbDesyncMitigationMode | undefined;
  testTrafficRules?: GatewayAlbTestTrafficRules | undefined;
}
export type UpdateGatewayConfiguration = { hostSharedAlb: UpdateGatewayAlbConfiguration };
export interface UpdateGatewayRequest {
  gateway: string;
  infrastructureRoleArn?: string | undefined;
  deletionProtection?: boolean | undefined;
  configuration?: UpdateGatewayConfiguration | undefined;
  propagateTags?: PropagateGatewayTags | undefined;
}
export interface UpdateGatewayResponse {
  gatewayArn?: string | undefined;
  name?: string | undefined;
  status?: GatewayStatus | undefined;
}
export interface UpdateServiceRequest {
  cluster?: string | undefined;
  service: string;
  desiredCount?: number | undefined;
  taskDefinition?: string | undefined;
  capacityProviderStrategy?: CapacityProviderStrategyItem[] | undefined;
  deploymentConfiguration?: DeploymentConfiguration | undefined;
  availabilityZoneRebalancing?: AvailabilityZoneRebalancing | undefined;
  networkConfiguration?: NetworkConfiguration | undefined;
  placementConstraints?: PlacementConstraint[] | undefined;
  placementStrategy?: PlacementStrategy[] | undefined;
  platformVersion?: string | undefined;
  forceNewDeployment?: boolean | undefined;
  healthCheckGracePeriodSeconds?: number | undefined;
  deploymentController?: DeploymentController | undefined;
  enableExecuteCommand?: boolean | undefined;
  enableECSManagedTags?: boolean | undefined;
  loadBalancers?: LoadBalancer[] | undefined;
  propagateTags?: PropagateTags | undefined;
  serviceRegistries?: ServiceRegistry[] | undefined;
  serviceConnectConfiguration?: ServiceConnectConfiguration | undefined;
  volumeConfigurations?: ServiceVolumeConfiguration[] | undefined;
  vpcLatticeConfigurations?: VpcLatticeConfiguration[] | undefined;
  gatewayConnectors?: GatewayConnector[] | undefined;
  monitoring?: MonitoringConfiguration | undefined;
}
export interface UpdateServiceResponse {
  service?: Service | undefined;
}
export interface UpdateServicePrimaryTaskSetRequest {
  cluster: string;
  service: string;
  primaryTaskSet: string;
}
export interface UpdateServicePrimaryTaskSetResponse {
  taskSet?: TaskSet | undefined;
}
export interface UpdateTaskProtectionRequest {
  cluster: string;
  tasks: string[];
  protectionEnabled: boolean;
  expiresInMinutes?: number | undefined;
}
export interface UpdateTaskProtectionResponse {
  protectedTasks?: ProtectedTask[] | undefined;
  failures?: Failure[] | undefined;
}
export interface UpdateTaskSetRequest {
  cluster: string;
  service: string;
  taskSet: string;
  scale: Scale;
}
export interface UpdateTaskSetResponse {
  taskSet?: TaskSet | undefined;
}
export type ResourceIds = string[];
export type AssociateGatewayWithClusterError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | GatewayNotFoundException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Associates a gateway with an Amazon ECS cluster. After a cluster is associated with a gateway, services in that cluster can use the gateway for ingress. No changes take effect until you update a service in the cluster to use the gateway. A single cluster can be associated with up to 5 gateways.
 */
export const associateGatewayWithCluster: API.OperationMethod<
  AssociateGatewayWithClusterRequest & RegionInput,
  AssociateGatewayWithClusterResponse,
  AssociateGatewayWithClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(832, __c26, 0) as any as S.Schema<AssociateGatewayWithClusterRequest>,
  output: __S(864, __c27, 0) as any as S.Schema<AssociateGatewayWithClusterResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    GatewayNotFoundException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateGatewayWithCluster",
  telemetry: TELEMETRY,
  span: "AssociateGatewayWithCluster",
}));

export type ContinueServiceDeploymentError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | ServiceDeploymentNotFoundException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Continues or rolls back an Amazon ECS service deployment that is paused at a lifecycle hook.
 *
 * When a service deployment reaches a lifecycle stage that has a `PAUSE` hook configured, the deployment pauses and waits for an explicit action. Use this API to either continue the deployment to the next stage or roll back to the previous service revision.
 *
 * To find the `hookId` of the paused hook, call DescribeServiceDeployments and inspect the `lifecycleHookDetails` field.
 *
 * For more information, see Continuing Amazon ECS service deployments in the *Amazon Elastic Container Service Developer Guide*.
 */
export const continueServiceDeployment: API.OperationMethod<
  ContinueServiceDeploymentRequest & RegionInput,
  ContinueServiceDeploymentResponse,
  ContinueServiceDeploymentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c28, 0) as any as S.Schema<ContinueServiceDeploymentRequest>,
  output: __S(928, __c29, 0) as any as S.Schema<ContinueServiceDeploymentResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    InvalidParameterException,
    ServerException,
    ServiceDeploymentNotFoundException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ContinueServiceDeployment",
  telemetry: TELEMETRY,
  span: "ContinueServiceDeployment",
}));

export type CreateCapacityProviderError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | LimitExceededException
  | ServerException
  | UnsupportedFeatureException
  | UpdateInProgressException
  | InfrastructureRoleAccessDenied
  | CommonErrors;
/**
 * Creates a capacity provider. Capacity providers are associated with a cluster and are used in capacity provider strategies to facilitate cluster auto scaling. You can create capacity providers for Amazon ECS Managed Instances and EC2 instances. Fargate has the predefined `FARGATE` and `FARGATE_SPOT` capacity providers.
 */
export const createCapacityProvider: API.OperationMethod<
  CreateCapacityProviderRequest & RegionInput,
  CreateCapacityProviderResponse,
  CreateCapacityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(961, __c30, 1) as any as S.Schema<CreateCapacityProviderRequest>,
  output: __S(1024, __c32, 0) as any as S.Schema<CreateCapacityProviderResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    LimitExceededException,
    ServerException,
    UnsupportedFeatureException,
    UpdateInProgressException,
    InfrastructureRoleAccessDenied,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCapacityProvider",
  telemetry: TELEMETRY,
  span: "CreateCapacityProvider",
}));

export type CreateClusterError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | NamespaceNotFoundException
  | ServerException
  | CommonErrors;
/**
 * Creates a new Amazon ECS cluster. By default, your account receives a `default` cluster when you launch your first container instance. However, you can create your own cluster with a unique name.
 *
 * When you call the CreateCluster API operation, Amazon ECS attempts to create the Amazon ECS service-linked role for your account. This is so that it can manage required resources in other Amazon Web Services services on your behalf. However, if the user that makes the call doesn't have permissions to create the service-linked role, it isn't created. For more information, see Using service-linked roles for Amazon ECS in the *Amazon Elastic Container Service Developer Guide*.
 */
export const createCluster: API.OperationMethod<
  CreateClusterRequest & RegionInput,
  CreateClusterResponse,
  CreateClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c34, 0) as any as S.Schema<CreateClusterRequest>,
  output: __S(1280, __c40, 0) as any as S.Schema<CreateClusterResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    InvalidParameterException,
    NamespaceNotFoundException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCluster",
  telemetry: TELEMETRY,
  span: "CreateCluster",
}));

export type CreateDaemonError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | PlatformUnknownException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Creates a new daemon in the specified cluster and capacity providers. A daemon deploys cross-cutting software agents such as security monitoring, telemetry, and logging independently across your Amazon ECS infrastructure.
 *
 * Amazon ECS deploys exactly one daemon task on each container instance of the specified capacity providers. When a container instance registers with the cluster, Amazon ECS automatically starts daemon tasks. Amazon ECS starts a daemon task before scheduling other tasks.
 *
 * Daemons are essential for instance health - if a daemon task stops, Amazon ECS automatically drains and replaces that container instance.
 *
 * ECS Managed Daemons is only supported for Amazon ECS Managed Instances Capacity Providers.
 */
export const createDaemon: API.OperationMethod<
  CreateDaemonRequest & RegionInput,
  CreateDaemonResponse,
  CreateDaemonError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1312, __c41, 0) as any as S.Schema<CreateDaemonRequest>,
  output: __S(1313, __c41, 1) as any as S.Schema<CreateDaemonResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    PlatformUnknownException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDaemon",
  telemetry: TELEMETRY,
  span: "CreateDaemon",
}));

export type CreateExpressGatewayServiceError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | PlatformTaskDefinitionIncompatibilityException
  | PlatformUnknownException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Creates an Express service that simplifies deploying containerized web applications on Amazon ECS with managed Amazon Web Services infrastructure. This operation provisions and configures Application Load Balancers, target groups, security groups, and auto-scaling policies automatically.
 *
 * Specify a primary container configuration with your application image and basic settings. Amazon ECS creates the necessary Amazon Web Services resources for traffic distribution, health monitoring, network access control, and capacity management.
 *
 * Provide an execution role for task operations and an infrastructure role for managing Amazon Web Services resources on your behalf.
 */
export const createExpressGatewayService: API.OperationMethod<
  CreateExpressGatewayServiceRequest & RegionInput,
  CreateExpressGatewayServiceResponse,
  CreateExpressGatewayServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1376, __c43, 0) as any as S.Schema<CreateExpressGatewayServiceRequest>,
  output: __S(1442, __c45, 2) as any as S.Schema<CreateExpressGatewayServiceResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    PlatformTaskDefinitionIncompatibilityException,
    PlatformUnknownException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateExpressGatewayService",
  telemetry: TELEMETRY,
  span: "CreateExpressGatewayService",
}));

export type CreateGatewayError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Creates a gateway. A gateway defines and dynamically manages ingress paths for your Amazon ECS services, handling traffic routing and infrastructure across multiple services while optimizing infrastructure usage. `CreateGateway` is a synchronous operation and the gateway is returned with a status of `ACTIVE`. The load balancers and other infrastructure that a gateway manages aren't created until a service in an associated cluster begins using the gateway.
 *
 * To use this operation, you must have the `iam:PassRole` permission for the infrastructure role that you specify in `infrastructureRoleArn`.
 */
export const createGateway: API.OperationMethod<
  CreateGatewayRequest & RegionInput,
  CreateGatewayResponse,
  CreateGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1506, __c47, 2) as any as S.Schema<CreateGatewayRequest>,
  output: __S(1536, __c48, 0) as any as S.Schema<CreateGatewayResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateGateway",
  telemetry: TELEMETRY,
  span: "CreateGateway",
}));

export type CreateServiceError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | NamespaceNotFoundException
  | PlatformTaskDefinitionIncompatibilityException
  | PlatformUnknownException
  | ServerException
  | UnsupportedFeatureException
  | ServiceRoleNotAssumable
  | CommonErrors;
/**
 * Runs and maintains your desired number of tasks from a specified task definition. If the number of tasks running in a service drops below the `desiredCount`, Amazon ECS runs another copy of the task in the specified cluster. To update an existing service, use UpdateService.
 *
 * On March 21, 2024, a change was made to resolve the task definition revision before authorization. When a task definition revision is not specified, authorization will occur using the latest revision of a task definition.
 *
 * Amazon Elastic Inference (EI) is no longer available to customers.
 *
 * In addition to maintaining the desired count of tasks in your service, you can optionally run your service behind one or more load balancers. The load balancers distribute traffic across the tasks that are associated with the service. For more information, see Service load balancing in the *Amazon Elastic Container Service Developer Guide*.
 *
 * You can attach Amazon EBS volumes to Amazon ECS tasks by configuring the volume when creating or updating a service. `volumeConfigurations` is only supported for REPLICA service and not DAEMON service. For more information, see Amazon EBS volumes in the *Amazon Elastic Container Service Developer Guide*.
 *
 * Tasks for services that don't use a load balancer are considered healthy if they're in the `RUNNING` state. Tasks for services that use a load balancer are considered healthy if they're in the `RUNNING` state and are reported as healthy by the load balancer.
 *
 * There are two service scheduler strategies available:
 *
 * - `REPLICA` - The replica scheduling strategy places and maintains your desired number of tasks across your cluster. By default, the service scheduler spreads tasks across Availability Zones. You can use task placement strategies and constraints to customize task placement decisions. For more information, see Service scheduler concepts in the *Amazon Elastic Container Service Developer Guide*.
 *
 * - `DAEMON` - The daemon scheduling strategy deploys exactly one task on each active container instance that meets all of the task placement constraints that you specify in your cluster. The service scheduler also evaluates the task placement constraints for running tasks. It also stops tasks that don't meet the placement constraints. When using this strategy, you don't need to specify a desired number of tasks, a task placement strategy, or use Service Auto Scaling policies. For more information, see Amazon ECS services in the *Amazon Elastic Container Service Developer Guide*.
 *
 * The deployment controller is the mechanism that determines how tasks are deployed for your service. The valid options are:
 *
 * - ECS
 *
 * When you create a service which uses the `ECS` deployment controller, you can choose between the following deployment strategies (which you can set in the "`strategy`" field in "`deploymentConfiguration`"): :
 *
 * - `ROLLING`: When you create a service which uses the *rolling update* (`ROLLING`) deployment strategy, the Amazon ECS service scheduler replaces the currently running tasks with new tasks. The number of tasks that Amazon ECS adds or removes from the service during a rolling update is controlled by the service deployment configuration. For more information, see Deploy Amazon ECS services by replacing tasks in the *Amazon Elastic Container Service Developer Guide*.
 *
 * Rolling update deployments are best suited for the following scenarios:
 *
 * - Gradual service updates: You need to update your service incrementally without taking the entire service offline at once.
 *
 * - Limited resource requirements: You want to avoid the additional resource costs of running two complete environments simultaneously (as required by blue/green deployments).
 *
 * - Acceptable deployment time: Your application can tolerate a longer deployment process, as rolling updates replace tasks one by one.
 *
 * - No need for instant roll back: Your service can tolerate a rollback process that takes minutes rather than seconds.
 *
 * - Simple deployment process: You prefer a straightforward deployment approach without the complexity of managing multiple environments, target groups, and listeners.
 *
 * - No load balancer requirement: Your service doesn't use or require a load balancer, Application Load Balancer, Network Load Balancer, or Service Connect (which are required for blue/green deployments).
 *
 * - Stateful applications: Your application maintains state that makes it difficult to run two parallel environments.
 *
 * - Cost sensitivity: You want to minimize deployment costs by not running duplicate environments during deployment.
 *
 * Rolling updates are the default deployment strategy for services and provide a balance between deployment safety and resource efficiency for many common application scenarios.
 *
 * - `BLUE_GREEN`: A *blue/green* deployment strategy (`BLUE_GREEN`) is a release methodology that reduces downtime and risk by running two identical production environments called blue and green. With Amazon ECS blue/green deployments, you can validate new service revisions before directing production traffic to them. This approach provides a safer way to deploy changes with the ability to quickly roll back if needed. For more information, see Amazon ECS blue/green deployments in the *Amazon Elastic Container Service Developer Guide*.
 *
 * Amazon ECS blue/green deployments are best suited for the following scenarios:
 *
 * - Service validation: When you need to validate new service revisions before directing production traffic to them
 *
 * - Zero downtime: When your service requires zero-downtime deployments
 *
 * - Instant roll back: When you need the ability to quickly roll back if issues are detected
 *
 * - Load balancer requirement: When your service uses Application Load Balancer, Network Load Balancer, or Service Connect
 *
 * - `LINEAR`: A *linear* deployment strategy (`LINEAR`) gradually shifts traffic from the current production environment to a new environment in equal percentage increments. With Amazon ECS linear deployments, you can control the pace of traffic shifting and validate new service revisions with increasing amounts of production traffic.
 *
 * Linear deployments are best suited for the following scenarios:
 *
 * - Gradual validation: When you want to gradually validate your new service version with increasing traffic
 *
 * - Performance monitoring: When you need time to monitor metrics and performance during the deployment
 *
 * - Risk minimization: When you want to minimize risk by exposing the new version to production traffic incrementally
 *
 * - Load balancer requirement: When your service uses Application Load Balancer or Service Connect
 *
 * - `CANARY`: A *canary* deployment strategy (`CANARY`) shifts a small percentage of traffic to the new service revision first, then shifts the remaining traffic all at once after a specified time period. This allows you to test the new version with a subset of users before full deployment.
 *
 * Canary deployments are best suited for the following scenarios:
 *
 * - Feature testing: When you want to test new features with a small subset of users before full rollout
 *
 * - Production validation: When you need to validate performance and functionality with real production traffic
 *
 * - Blast radius control: When you want to minimize blast radius if issues are discovered in the new version
 *
 * - Load balancer requirement: When your service uses Application Load Balancer or Service Connect
 *
 * - External
 *
 * Use a third-party deployment controller.
 *
 * - Blue/green deployment (powered by CodeDeploy)
 *
 * CodeDeploy installs an updated version of the application as a new replacement task set and reroutes production traffic from the original application task set to the replacement task set. The original task set is terminated after a successful deployment. Use this deployment controller to verify a new deployment of a service before sending production traffic to it.
 *
 * When creating a service that uses the `EXTERNAL` deployment controller, you can specify only parameters that aren't controlled at the task set level. The only required parameter is the service name. You control your services using the CreateTaskSet. For more information, see Amazon ECS deployment types in the *Amazon Elastic Container Service Developer Guide*.
 *
 * When the service scheduler launches new tasks, it determines task placement. For information about task placement and task placement strategies, see Amazon ECS task placement in the *Amazon Elastic Container Service Developer Guide*
 */
export const createService: API.OperationMethod<
  CreateServiceRequest & RegionInput,
  CreateServiceResponse,
  CreateServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1632, __c51, 0) as any as S.Schema<CreateServiceRequest>,
  output: __S(1760, __c55, 0) as any as S.Schema<CreateServiceResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    NamespaceNotFoundException,
    PlatformTaskDefinitionIncompatibilityException,
    PlatformUnknownException,
    ServerException,
    UnsupportedFeatureException,
    ServiceRoleNotAssumable,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateService",
  telemetry: TELEMETRY,
  span: "CreateService",
}));

export type CreateTaskSetError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | LimitExceededException
  | NamespaceNotFoundException
  | PlatformTaskDefinitionIncompatibilityException
  | PlatformUnknownException
  | ServerException
  | ServiceNotActiveException
  | ServiceNotFoundException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Create a task set in the specified cluster and service. This is used when a service uses the `EXTERNAL` deployment controller type. For more information, see Amazon ECS deployment types in the *Amazon Elastic Container Service Developer Guide*.
 *
 * On March 21, 2024, a change was made to resolve the task definition revision before authorization. When a task definition revision is not specified, authorization will occur using the latest revision of a task definition.
 *
 * For information about the maximum number of task sets and other quotas, see Amazon ECS service quotas in the *Amazon Elastic Container Service Developer Guide*.
 */
export const createTaskSet: API.OperationMethod<
  CreateTaskSetRequest & RegionInput,
  CreateTaskSetResponse,
  CreateTaskSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2112, __c66, 0) as any as S.Schema<CreateTaskSetRequest>,
  output: __S(2144, __c67, 0) as any as S.Schema<CreateTaskSetResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    LimitExceededException,
    NamespaceNotFoundException,
    PlatformTaskDefinitionIncompatibilityException,
    PlatformUnknownException,
    ServerException,
    ServiceNotActiveException,
    ServiceNotFoundException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateTaskSet",
  telemetry: TELEMETRY,
  span: "CreateTaskSet",
}));

export type DeleteAccountSettingError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Disables an account setting for a specified user, role, or the root user for an account.
 */
export const deleteAccountSetting: API.OperationMethod<
  DeleteAccountSettingRequest & RegionInput,
  DeleteAccountSettingResponse,
  DeleteAccountSettingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2176, __c68, 0) as any as S.Schema<DeleteAccountSettingRequest>,
  output: __S(2240, __c70, 0) as any as S.Schema<DeleteAccountSettingResponse>,
  errors: [AccessDeniedException, ClientException, InvalidParameterException, ServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAccountSetting",
  telemetry: TELEMETRY,
  span: "DeleteAccountSetting",
}));

export type DeleteAttributesError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | TargetNotFoundException
  | CommonErrors;
/**
 * Deletes one or more custom attributes from an Amazon ECS resource.
 */
export const deleteAttributes: API.OperationMethod<
  DeleteAttributesRequest & RegionInput,
  DeleteAttributesResponse,
  DeleteAttributesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2272, __c71, 0) as any as S.Schema<DeleteAttributesRequest>,
  output: __S(2336, __c73, 0) as any as S.Schema<DeleteAttributesResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    TargetNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAttributes",
  telemetry: TELEMETRY,
  span: "DeleteAttributes",
}));

export type DeleteCapacityProviderError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | UpdateInProgressException
  | CommonErrors;
/**
 * Deletes the specified capacity provider.
 *
 * The `FARGATE` and `FARGATE_SPOT` capacity providers are reserved and can't be deleted. You can disassociate them from a cluster using either PutClusterCapacityProviders or by deleting the cluster.
 *
 * Prior to a capacity provider being deleted, the capacity provider must be removed from the capacity provider strategy from all services. The UpdateService API can be used to remove a capacity provider from a service's capacity provider strategy. When updating a service, the `forceNewDeployment` option can be used to ensure that any tasks using the Amazon EC2 instance capacity provided by the capacity provider are transitioned to use the capacity from the remaining capacity providers. Only capacity providers that aren't associated with a cluster can be deleted. To remove a capacity provider from a cluster, you can either use PutClusterCapacityProviders or delete the cluster.
 */
export const deleteCapacityProvider: API.OperationMethod<
  DeleteCapacityProviderRequest & RegionInput,
  DeleteCapacityProviderResponse,
  DeleteCapacityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2368, __c74, 0) as any as S.Schema<DeleteCapacityProviderRequest>,
  output: __S(1024, __c32, 0) as any as S.Schema<DeleteCapacityProviderResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
    UpdateInProgressException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteCapacityProvider",
  telemetry: TELEMETRY,
  span: "DeleteCapacityProvider",
}));

export type DeleteClusterError =
  | AccessDeniedException
  | ClientException
  | ClusterContainsCapacityProviderException
  | ClusterContainsContainerInstancesException
  | ClusterContainsServicesException
  | ClusterContainsTasksException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | UpdateInProgressException
  | CommonErrors;
/**
 * Deletes the specified cluster. The cluster transitions to the `INACTIVE` state. Clusters with an `INACTIVE` status might remain discoverable in your account for a period of time. However, this behavior is subject to change in the future. We don't recommend that you rely on `INACTIVE` clusters persisting.
 *
 * You must deregister all container instances from this cluster before you may delete it. You can list the container instances in a cluster with ListContainerInstances and deregister them with DeregisterContainerInstance.
 */
export const deleteCluster: API.OperationMethod<
  DeleteClusterRequest & RegionInput,
  DeleteClusterResponse,
  DeleteClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2400, __c75, 0) as any as S.Schema<DeleteClusterRequest>,
  output: __S(1280, __c40, 0) as any as S.Schema<DeleteClusterResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterContainsCapacityProviderException,
    ClusterContainsContainerInstancesException,
    ClusterContainsServicesException,
    ClusterContainsTasksException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    UpdateInProgressException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteCluster",
  telemetry: TELEMETRY,
  span: "DeleteCluster",
}));

export type DeleteDaemonError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | DaemonNotActiveException
  | DaemonNotFoundException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Deletes the specified daemon. The daemon must be in an `ACTIVE` state to be deleted. Deleting a daemon stops all running daemon tasks on the associated container instances. Amazon ECS drains existing container instances and provisions new instances without the deleted daemon. Amazon ECS automatically launches replacement tasks for your Amazon ECS services.
 *
 * ECS Managed Daemons is only supported for Amazon ECS Managed Instances Capacity Providers.
 */
export const deleteDaemon: API.OperationMethod<
  DeleteDaemonRequest & RegionInput,
  DeleteDaemonResponse,
  DeleteDaemonError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2432, __c76, 0) as any as S.Schema<DeleteDaemonRequest>,
  output: __S(2464, __c77, 0) as any as S.Schema<DeleteDaemonResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    DaemonNotActiveException,
    DaemonNotFoundException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDaemon",
  telemetry: TELEMETRY,
  span: "DeleteDaemon",
}));

export type DeleteDaemonTaskDefinitionError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Deletes the specified daemon task definition. After a daemon task definition is deleted, no new daemons can be created using this definition. Existing daemons that reference the deleted daemon task definition continue to run.
 *
 * A daemon task definition must be in an `ACTIVE` state to be deleted.
 */
export const deleteDaemonTaskDefinition: API.OperationMethod<
  DeleteDaemonTaskDefinitionRequest & RegionInput,
  DeleteDaemonTaskDefinitionResponse,
  DeleteDaemonTaskDefinitionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2496, __c78, 0) as any as S.Schema<DeleteDaemonTaskDefinitionRequest>,
  output: __S(2528, __c79, 0) as any as S.Schema<DeleteDaemonTaskDefinitionResponse>,
  errors: [AccessDeniedException, ClientException, InvalidParameterException, ServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDaemonTaskDefinition",
  telemetry: TELEMETRY,
  span: "DeleteDaemonTaskDefinition",
}));

export type DeleteExpressGatewayServiceError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | ServiceNotActiveException
  | ServiceNotFoundException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Deletes an Express service and removes all associated Amazon Web Services resources. This operation stops service tasks, removes the Application Load Balancer, target groups, security groups, auto-scaling policies, and other managed infrastructure components.
 *
 * The service enters a `DRAINING` state where existing tasks complete current requests without starting new tasks. After all tasks stop, the service and infrastructure are permanently removed.
 *
 * This operation cannot be reversed. Back up important data and verify the service is no longer needed before deletion.
 */
export const deleteExpressGatewayService: API.OperationMethod<
  DeleteExpressGatewayServiceRequest & RegionInput,
  DeleteExpressGatewayServiceResponse,
  DeleteExpressGatewayServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2560, __c80, 0) as any as S.Schema<DeleteExpressGatewayServiceRequest>,
  output: __S(1442, __c45, 2) as any as S.Schema<DeleteExpressGatewayServiceResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    ServiceNotActiveException,
    ServiceNotFoundException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteExpressGatewayService",
  telemetry: TELEMETRY,
  span: "DeleteExpressGatewayService",
}));

export type DeleteGatewayError =
  | AccessDeniedException
  | ClientException
  | GatewayNotFoundException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Deletes a gateway. Before you can delete a gateway, deletion protection must be disabled and the gateway must not have any cluster associations that are in the `ACTIVE` or `DISASSOCIATING` state. If associations exist, the operation fails; disassociate all clusters first. `DeleteGateway` is a synchronous operation. After you delete a gateway, subsequent requests for it return a `GatewayNotFoundException`.
 */
export const deleteGateway: API.OperationMethod<
  DeleteGatewayRequest & RegionInput,
  DeleteGatewayResponse,
  DeleteGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2592, __c81, 0) as any as S.Schema<DeleteGatewayRequest>,
  output: __S(1536, __c48, 0) as any as S.Schema<DeleteGatewayResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    GatewayNotFoundException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteGateway",
  telemetry: TELEMETRY,
  span: "DeleteGateway",
}));

export type DeleteServiceError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | ServiceNotFoundException
  | CommonErrors;
/**
 * Deletes a specified service within a cluster. You can delete a service if you have no running tasks in it and the desired task count is zero. If the service is actively maintaining tasks, you can't delete it, and you must update the service to a desired task count of zero. For more information, see UpdateService.
 *
 * When you delete a service, if there are still running tasks that require cleanup, the service status moves from `ACTIVE` to `DRAINING`, and the service is no longer visible in the console or in the ListServices API operation. After all tasks have transitioned to either `STOPPING` or `STOPPED` status, the service status moves from `DRAINING` to `INACTIVE`. Services in the `DRAINING` or `INACTIVE` status can still be viewed with the DescribeServices API operation. However, in the future, `INACTIVE` services may be cleaned up and purged from Amazon ECS record keeping, and DescribeServices calls on those services return a `ServiceNotFoundException` error.
 *
 * If you attempt to create a new service with the same name as an existing service in either `ACTIVE` or `DRAINING` status, you receive an error.
 */
export const deleteService: API.OperationMethod<
  DeleteServiceRequest & RegionInput,
  DeleteServiceResponse,
  DeleteServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2624, __c82, 0) as any as S.Schema<DeleteServiceRequest>,
  output: __S(1760, __c55, 0) as any as S.Schema<DeleteServiceResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    ServiceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteService",
  telemetry: TELEMETRY,
  span: "DeleteService",
}));

export type DeleteTaskDefinitionsError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Deletes one or more task definitions.
 *
 * You must deregister a task definition revision before you delete it. For more information, see DeregisterTaskDefinition.
 *
 * When you delete a task definition revision, it is immediately transitions from the `INACTIVE` to `DELETE_IN_PROGRESS`. Existing tasks and services that reference a `DELETE_IN_PROGRESS` task definition revision continue to run without disruption. Existing services that reference a `DELETE_IN_PROGRESS` task definition revision can still scale up or down by modifying the service's desired count.
 *
 * You can't use a `DELETE_IN_PROGRESS` task definition revision to run new tasks or create new services. You also can't update an existing service to reference a `DELETE_IN_PROGRESS` task definition revision.
 *
 * A task definition revision will stay in `DELETE_IN_PROGRESS` status until all the associated tasks and services have been terminated.
 *
 * When you delete all `INACTIVE` task definition revisions, the task definition name is not displayed in the console and not returned in the API. If a task definition revisions are in the `DELETE_IN_PROGRESS` state, the task definition name is displayed in the console and returned in the API. The task definition name is retained by Amazon ECS and the revision is incremented the next time you create a task definition with that name.
 */
export const deleteTaskDefinitions: API.OperationMethod<
  DeleteTaskDefinitionsRequest & RegionInput,
  DeleteTaskDefinitionsResponse,
  DeleteTaskDefinitionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2656, __c83, 0) as any as S.Schema<DeleteTaskDefinitionsRequest>,
  output: __S(2658, __c83, 2) as any as S.Schema<DeleteTaskDefinitionsResponse>,
  errors: [AccessDeniedException, ClientException, InvalidParameterException, ServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteTaskDefinitions",
  telemetry: TELEMETRY,
  span: "DeleteTaskDefinitions",
}));

export type DeleteTaskSetError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | LimitExceededException
  | ServerException
  | ServiceNotActiveException
  | ServiceNotFoundException
  | TaskSetNotFoundException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Deletes a specified task set within a service. This is used when a service uses the `EXTERNAL` deployment controller type. For more information, see Amazon ECS deployment types in the *Amazon Elastic Container Service Developer Guide*.
 */
export const deleteTaskSet: API.OperationMethod<
  DeleteTaskSetRequest & RegionInput,
  DeleteTaskSetResponse,
  DeleteTaskSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2848, __c89, 0) as any as S.Schema<DeleteTaskSetRequest>,
  output: __S(2144, __c67, 0) as any as S.Schema<DeleteTaskSetResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    LimitExceededException,
    ServerException,
    ServiceNotActiveException,
    ServiceNotFoundException,
    TaskSetNotFoundException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteTaskSet",
  telemetry: TELEMETRY,
  span: "DeleteTaskSet",
}));

export type DeregisterContainerInstanceError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Deregisters an Amazon ECS container instance from the specified cluster. This instance is no longer available to run tasks.
 *
 * If you intend to use the container instance for some other purpose after deregistration, we recommend that you stop all of the tasks running on the container instance before deregistration. That prevents any orphaned tasks from consuming resources.
 *
 * Deregistering a container instance removes the instance from a cluster, but it doesn't terminate the EC2 instance. If you are finished using the instance, be sure to terminate it in the Amazon EC2 console to stop billing.
 *
 * If you terminate a running container instance, Amazon ECS automatically deregisters the instance from your cluster (stopped container instances or instances with disconnected agents aren't automatically deregistered when terminated).
 */
export const deregisterContainerInstance: API.OperationMethod<
  DeregisterContainerInstanceRequest & RegionInput,
  DeregisterContainerInstanceResponse,
  DeregisterContainerInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2880, __c90, 0) as any as S.Schema<DeregisterContainerInstanceRequest>,
  output: __S(2944, __c92, 0) as any as S.Schema<DeregisterContainerInstanceResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeregisterContainerInstance",
  telemetry: TELEMETRY,
  span: "DeregisterContainerInstance",
}));

export type DeregisterTaskDefinitionError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Deregisters the specified task definition by family and revision. Upon deregistration, the task definition is marked as `INACTIVE`. Existing tasks and services that reference an `INACTIVE` task definition continue to run without disruption. Existing services that reference an `INACTIVE` task definition can still scale up or down by modifying the service's desired count. If you want to delete a task definition revision, you must first deregister the task definition revision.
 *
 * You can't use an `INACTIVE` task definition to run new tasks or create new services, and you can't update an existing service to reference an `INACTIVE` task definition. However, there may be up to a 10-minute window following deregistration where these restrictions have not yet taken effect.
 *
 * At this time, `INACTIVE` task definitions remain discoverable in your account indefinitely. However, this behavior is subject to change in the future. We don't recommend that you rely on `INACTIVE` task definitions persisting beyond the lifecycle of any associated tasks and services.
 *
 * You must deregister a task definition revision before you delete it. For more information, see DeleteTaskDefinitions.
 */
export const deregisterTaskDefinition: API.OperationMethod<
  DeregisterTaskDefinitionRequest & RegionInput,
  DeregisterTaskDefinitionResponse,
  DeregisterTaskDefinitionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2976, __c93, 0) as any as S.Schema<DeregisterTaskDefinitionRequest>,
  output: __S(2977, __c93, 1) as any as S.Schema<DeregisterTaskDefinitionResponse>,
  errors: [AccessDeniedException, ClientException, InvalidParameterException, ServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeregisterTaskDefinition",
  telemetry: TELEMETRY,
  span: "DeregisterTaskDefinition",
}));

export type DescribeCapacityProvidersError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Describes one or more of your capacity providers.
 */
export const describeCapacityProviders: API.OperationMethod<
  DescribeCapacityProvidersRequest & RegionInput,
  DescribeCapacityProvidersResponse,
  DescribeCapacityProvidersError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3008, __c94, 0) as any as S.Schema<DescribeCapacityProvidersRequest>,
  output: __S(3010, __c94, 2) as any as S.Schema<DescribeCapacityProvidersResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeCapacityProviders",
  telemetry: TELEMETRY,
  span: "DescribeCapacityProviders",
}));

export type DescribeClustersError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Describes one or more of your clusters.
 *
 * For CLI examples, see describe-clusters.rst on GitHub.
 */
export const describeClusters: API.OperationMethod<
  DescribeClustersRequest & RegionInput,
  DescribeClustersResponse,
  DescribeClustersError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3040, __c95, 0) as any as S.Schema<DescribeClustersRequest>,
  output: __S(3042, __c95, 2) as any as S.Schema<DescribeClustersResponse>,
  errors: [AccessDeniedException, ClientException, InvalidParameterException, ServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeClusters",
  telemetry: TELEMETRY,
  span: "DescribeClusters",
}));

export type DescribeContainerInstancesError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Describes one or more container instances. Returns metadata about each container instance requested.
 */
export const describeContainerInstances: API.OperationMethod<
  DescribeContainerInstancesRequest & RegionInput,
  DescribeContainerInstancesResponse,
  DescribeContainerInstancesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3072, __c96, 0) as any as S.Schema<DescribeContainerInstancesRequest>,
  output: __S(3105, __c97, 1) as any as S.Schema<DescribeContainerInstancesResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeContainerInstances",
  telemetry: TELEMETRY,
  span: "DescribeContainerInstances",
}));

export type DescribeDaemonError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | DaemonNotFoundException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Describes the specified daemon.
 */
export const describeDaemon: API.OperationMethod<
  DescribeDaemonRequest & RegionInput,
  DescribeDaemonResponse,
  DescribeDaemonError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3136, __c98, 0) as any as S.Schema<DescribeDaemonRequest>,
  output: __S(3142, __c98, 6) as any as S.Schema<DescribeDaemonResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    DaemonNotFoundException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDaemon",
  telemetry: TELEMETRY,
  span: "DescribeDaemon",
}));

export type DescribeDaemonDeploymentsError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Describes one or more of your daemon deployments.
 *
 * A daemon deployment orchestrates the progressive rollout of daemon task updates across container instances managed by the daemon's capacity providers. Each deployment includes circuit breaker and alarm-based rollback capabilities.
 */
export const describeDaemonDeployments: API.OperationMethod<
  DescribeDaemonDeploymentsRequest & RegionInput,
  DescribeDaemonDeploymentsResponse,
  DescribeDaemonDeploymentsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3168, __c99, 0) as any as S.Schema<DescribeDaemonDeploymentsRequest>,
  output: __S(3177, __c99, 9) as any as S.Schema<DescribeDaemonDeploymentsResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDaemonDeployments",
  telemetry: TELEMETRY,
  span: "DescribeDaemonDeployments",
}));

export type DescribeDaemonRevisionsError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Describes one or more of your daemon revisions.
 *
 * A daemon revision is a snapshot of a daemon's configuration at the time a deployment was initiated. It captures the daemon task definition, container images, tag propagation, and execute command settings. Daemon revisions are immutable.
 */
export const describeDaemonRevisions: API.OperationMethod<
  DescribeDaemonRevisionsRequest & RegionInput,
  DescribeDaemonRevisionsResponse,
  DescribeDaemonRevisionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3232, __c101, 0) as any as S.Schema<DescribeDaemonRevisionsRequest>,
  output: __S(3235, __c101, 3) as any as S.Schema<DescribeDaemonRevisionsResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDaemonRevisions",
  telemetry: TELEMETRY,
  span: "DescribeDaemonRevisions",
}));

export type DescribeDaemonTaskDefinitionError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Describes a daemon task definition. You can specify a `family` and `revision` to find information about a specific daemon task definition, or you can simply specify the family to find the latest `ACTIVE` revision in that family.
 */
export const describeDaemonTaskDefinition: API.OperationMethod<
  DescribeDaemonTaskDefinitionRequest & RegionInput,
  DescribeDaemonTaskDefinitionResponse,
  DescribeDaemonTaskDefinitionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3296, __c103, 0) as any as S.Schema<DescribeDaemonTaskDefinitionRequest>,
  output: __S(3298, __c103, 2) as any as S.Schema<DescribeDaemonTaskDefinitionResponse>,
  errors: [AccessDeniedException, ClientException, InvalidParameterException, ServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeDaemonTaskDefinition",
  telemetry: TELEMETRY,
  span: "DescribeDaemonTaskDefinition",
}));

export type DescribeExpressGatewayServiceError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Retrieves detailed information about an Express service, including current status, configuration, managed infrastructure, and service revisions.
 *
 * Returns comprehensive service details, active service revisions, ingress paths with endpoints, and managed Amazon Web Services resource status including load balancers and auto-scaling policies.
 *
 * Use the `include` parameter to retrieve additional information such as resource tags.
 */
export const describeExpressGatewayService: API.OperationMethod<
  DescribeExpressGatewayServiceRequest & RegionInput,
  DescribeExpressGatewayServiceResponse,
  DescribeExpressGatewayServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3360, __c105, 0) as any as S.Schema<DescribeExpressGatewayServiceRequest>,
  output: __S(1442, __c45, 2) as any as S.Schema<DescribeExpressGatewayServiceResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeExpressGatewayService",
  telemetry: TELEMETRY,
  span: "DescribeExpressGatewayService",
}));

export type DescribeGatewayError =
  | AccessDeniedException
  | ClientException
  | GatewayNotFoundException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Describes a gateway, including its configuration, status, and the type-specific infrastructure settings that it uses.
 */
export const describeGateway: API.OperationMethod<
  DescribeGatewayRequest & RegionInput,
  DescribeGatewayResponse,
  DescribeGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3392, __c106, 0) as any as S.Schema<DescribeGatewayRequest>,
  output: __S(3400, __c106, 8) as any as S.Schema<DescribeGatewayResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    GatewayNotFoundException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeGateway",
  telemetry: TELEMETRY,
  span: "DescribeGateway",
}));

export type DescribeGatewayResourcesError =
  | AccessDeniedException
  | ClientException
  | GatewayNotFoundException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Returns the infrastructure that a gateway has created and manages, so that you can follow the traffic path from top-level shared resources, such as load balancers, to the service-specific resources represented as gateway routes. Responses include only the Amazon Resource Names (ARNs) of gateway-managed infrastructure. For the current state of a resource, describe it with the corresponding Amazon Web Services service (Elastic Load Balancing, Amazon EC2, or Amazon Web Services Certificate Manager). The results are paginated.
 */
export const describeGatewayResources: API.OperationMethod<
  DescribeGatewayResourcesRequest & RegionInput,
  DescribeGatewayResourcesResponse,
  DescribeGatewayResourcesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3424, __c107, 0) as any as S.Schema<DescribeGatewayResourcesRequest>,
  output: __S(3429, __c107, 5) as any as S.Schema<DescribeGatewayResourcesResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    GatewayNotFoundException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeGatewayResources",
  telemetry: TELEMETRY,
  span: "DescribeGatewayResources",
}));

export type DescribeGatewayRouteError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Describes a gateway route, including its status, the service it routes traffic to, and the service-specific infrastructure, such as target groups and listener rules, that the gateway manages for it.
 */
export const describeGatewayRoute: API.OperationMethod<
  DescribeGatewayRouteRequest & RegionInput,
  DescribeGatewayRouteResponse,
  DescribeGatewayRouteError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3456, __c108, 0) as any as S.Schema<DescribeGatewayRouteRequest>,
  output: __S(3463, __c108, 7) as any as S.Schema<DescribeGatewayRouteResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeGatewayRoute",
  telemetry: TELEMETRY,
  span: "DescribeGatewayRoute",
}));

export type DescribeServiceDeploymentsError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | ServiceNotFoundException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Describes one or more of your service deployments.
 *
 * A service deployment happens when you release a software update for the service. For more information, see View service history using Amazon ECS service deployments.
 */
export const describeServiceDeployments: API.OperationMethod<
  DescribeServiceDeploymentsRequest & RegionInput,
  DescribeServiceDeploymentsResponse,
  DescribeServiceDeploymentsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3488, __c109, 0) as any as S.Schema<DescribeServiceDeploymentsRequest>,
  output: __S(3497, __c109, 9) as any as S.Schema<DescribeServiceDeploymentsResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    ServiceNotFoundException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeServiceDeployments",
  telemetry: TELEMETRY,
  span: "DescribeServiceDeployments",
}));

export type DescribeServiceRevisionsError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | ServiceNotFoundException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Describes one or more service revisions.
 *
 * A service revision is a version of the service that includes the values for the Amazon ECS resources (for example, task definition) and the environment resources (for example, load balancers, subnets, and security groups). For more information, see Amazon ECS service revisions.
 *
 * You can't describe a service revision that was created before October 25, 2024.
 */
export const describeServiceRevisions: API.OperationMethod<
  DescribeServiceRevisionsRequest & RegionInput,
  DescribeServiceRevisionsResponse,
  DescribeServiceRevisionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3520, __c110, 0) as any as S.Schema<DescribeServiceRevisionsRequest>,
  output: __S(3548, __c110, 28) as any as S.Schema<DescribeServiceRevisionsResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    ServiceNotFoundException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeServiceRevisions",
  telemetry: TELEMETRY,
  span: "DescribeServiceRevisions",
}));

export type DescribeServicesError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Describes the specified services running in your cluster.
 */
export const describeServices: API.OperationMethod<
  DescribeServicesRequest & RegionInput,
  DescribeServicesResponse,
  DescribeServicesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3552, __c111, 0) as any as S.Schema<DescribeServicesRequest>,
  output: __S(3554, __c111, 2) as any as S.Schema<DescribeServicesResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeServices",
  telemetry: TELEMETRY,
  span: "DescribeServices",
}));

export type DescribeTaskDefinitionError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Describes a task definition. You can specify a `family` and `revision` to find information about a specific task definition, or you can simply specify the family to find the latest `ACTIVE` revision in that family.
 *
 * You can only describe `INACTIVE` task definitions while an active task or service references them.
 */
export const describeTaskDefinition: API.OperationMethod<
  DescribeTaskDefinitionRequest & RegionInput,
  DescribeTaskDefinitionResponse,
  DescribeTaskDefinitionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3584, __c112, 0) as any as S.Schema<DescribeTaskDefinitionRequest>,
  output: __S(3616, __c113, 0) as any as S.Schema<DescribeTaskDefinitionResponse>,
  errors: [AccessDeniedException, ClientException, InvalidParameterException, ServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTaskDefinition",
  telemetry: TELEMETRY,
  span: "DescribeTaskDefinition",
}));

export type DescribeTasksError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Describes a specified task or tasks.
 *
 * Currently, stopped tasks appear in the returned results for at least one hour.
 *
 * If you have tasks with tags, and then delete the cluster, the tagged tasks are returned in the response. If you create a new cluster with the same name as the deleted cluster, the tagged tasks are not included in the response.
 */
export const describeTasks: API.OperationMethod<
  DescribeTasksRequest & RegionInput,
  DescribeTasksResponse,
  DescribeTasksError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3648, __c114, 0) as any as S.Schema<DescribeTasksRequest>,
  output: __S(3681, __c115, 1) as any as S.Schema<DescribeTasksResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTasks",
  telemetry: TELEMETRY,
  span: "DescribeTasks",
}));

export type DescribeTaskSetsError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | ServiceNotActiveException
  | ServiceNotFoundException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Describes the task sets in the specified cluster and service. This is used when a service uses the `EXTERNAL` deployment controller type. For more information, see Amazon ECS Deployment Types in the *Amazon Elastic Container Service Developer Guide*.
 */
export const describeTaskSets: API.OperationMethod<
  DescribeTaskSetsRequest & RegionInput,
  DescribeTaskSetsResponse,
  DescribeTaskSetsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3776, __c118, 0) as any as S.Schema<DescribeTaskSetsRequest>,
  output: __S(3777, __c118, 1) as any as S.Schema<DescribeTaskSetsResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    ServiceNotActiveException,
    ServiceNotFoundException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeTaskSets",
  telemetry: TELEMETRY,
  span: "DescribeTaskSets",
}));

export type DisassociateGatewayFromClusterError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | GatewayNotFoundException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Removes the association between a gateway and an Amazon ECS cluster. The association remains in the `DISASSOCIATING` state until you remove all of the gateway routes for the cluster by updating the associated services. You can use `ListGatewayRoutes` with a cluster filter to determine which routes are preventing disassociation. No infrastructure changes are made until the affected services are updated.
 */
export const disassociateGatewayFromCluster: API.OperationMethod<
  DisassociateGatewayFromClusterRequest & RegionInput,
  DisassociateGatewayFromClusterResponse,
  DisassociateGatewayFromClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3808, __c119, 0) as any as S.Schema<DisassociateGatewayFromClusterRequest>,
  output: __S(864, __c27, 0) as any as S.Schema<DisassociateGatewayFromClusterResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    GatewayNotFoundException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateGatewayFromCluster",
  telemetry: TELEMETRY,
  span: "DisassociateGatewayFromCluster",
}));

export type DiscoverPollEndpointError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * This action is only used by the Amazon ECS agent, and it is not intended for use outside of the agent.
 *
 * Returns an endpoint for the Amazon ECS agent to poll for updates.
 */
export const discoverPollEndpoint: API.OperationMethod<
  DiscoverPollEndpointRequest & RegionInput,
  DiscoverPollEndpointResponse,
  DiscoverPollEndpointError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3840, __c120, 0) as any as S.Schema<DiscoverPollEndpointRequest>,
  output: __S(3841, __c120, 1) as any as S.Schema<DiscoverPollEndpointResponse>,
  errors: [AccessDeniedException, ClientException, InvalidParameterException, ServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DiscoverPollEndpoint",
  telemetry: TELEMETRY,
  span: "DiscoverPollEndpoint",
}));

export type ExecuteCommandError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | TargetNotConnectedException
  | CommonErrors;
/**
 * Runs a command remotely on a container within a task.
 *
 * If you use a condition key in your IAM policy to refine the conditions for the policy statement, for example limit the actions to a specific cluster, you receive an `AccessDeniedException` when there is a mismatch between the condition key value and the corresponding parameter value.
 *
 * For information about required permissions and considerations, see Using Amazon ECS Exec for debugging in the *Amazon ECS Developer Guide*.
 */
export const executeCommand: API.OperationMethod<
  ExecuteCommandRequest & RegionInput,
  ExecuteCommandResponse,
  ExecuteCommandError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3872, __c121, 0) as any as S.Schema<ExecuteCommandRequest>,
  output: __S(3874, __c121, 2) as any as S.Schema<ExecuteCommandResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    TargetNotConnectedException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ExecuteCommand",
  telemetry: TELEMETRY,
  span: "ExecuteCommand",
}));

export type GetTaskProtectionError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Retrieves the protection status of tasks in an Amazon ECS service.
 */
export const getTaskProtection: API.OperationMethod<
  GetTaskProtectionRequest & RegionInput,
  GetTaskProtectionResponse,
  GetTaskProtectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(3904, __c122, 0) as any as S.Schema<GetTaskProtectionRequest>,
  output: __S(3938, __c123, 2) as any as S.Schema<GetTaskProtectionResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTaskProtection",
  telemetry: TELEMETRY,
  span: "GetTaskProtection",
}));

export type ListAccountSettingsError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Lists the account settings for a specified principal.
 */
export const listAccountSettings: API.PaginatedOperationMethod<
  ListAccountSettingsRequest & RegionInput,
  ListAccountSettingsResponse,
  ListAccountSettingsError,
  Credentials | HttpClient.HttpClient,
  Setting
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(3968, __c124, 0) as any as S.Schema<ListAccountSettingsRequest>,
  output: __S(3970, __c124, 2) as any as S.Schema<ListAccountSettingsResponse>,
  errors: [AccessDeniedException, ClientException, InvalidParameterException, ServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAccountSettings",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "settings",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAccountSettings",
})) as any;

export type ListAttributesError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Lists the attributes for Amazon ECS resources within a specified target type and cluster. When you specify a target type and cluster, `ListAttributes` returns a list of attribute objects, one for each attribute on each resource. You can filter the list of results to a single attribute name to only return results that have that name. You can also filter the results by attribute name and value. You can do this, for example, to see which container instances in a cluster are running a Linux AMI (`ecs.os-type=linux`).
 */
export const listAttributes: API.PaginatedOperationMethod<
  ListAttributesRequest & RegionInput,
  ListAttributesResponse,
  ListAttributesError,
  Credentials | HttpClient.HttpClient,
  Attribute
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4000, __c125, 0) as any as S.Schema<ListAttributesRequest>,
  output: __S(4001, __c125, 1) as any as S.Schema<ListAttributesResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAttributes",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "attributes",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAttributes",
})) as any;

export type ListClustersError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Returns a list of existing clusters.
 */
export const listClusters: API.PaginatedOperationMethod<
  ListClustersRequest & RegionInput,
  ListClustersResponse,
  ListClustersError,
  Credentials | HttpClient.HttpClient,
  string
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4032, __c126, 0) as any as S.Schema<ListClustersRequest>,
  output: __S(4033, __c126, 1) as any as S.Schema<ListClustersResponse>,
  errors: [AccessDeniedException, ClientException, InvalidParameterException, ServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListClusters",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "clusterArns",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListClusters",
})) as any;

export type ListContainerInstancesError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Returns a list of container instances in a specified cluster. You can filter the results of a `ListContainerInstances` operation with cluster query language statements inside the `filter` parameter. For more information, see Cluster Query Language in the *Amazon Elastic Container Service Developer Guide*.
 */
export const listContainerInstances: API.PaginatedOperationMethod<
  ListContainerInstancesRequest & RegionInput,
  ListContainerInstancesResponse,
  ListContainerInstancesError,
  Credentials | HttpClient.HttpClient,
  string
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4064, __c127, 0) as any as S.Schema<ListContainerInstancesRequest>,
  output: __S(4065, __c127, 1) as any as S.Schema<ListContainerInstancesResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListContainerInstances",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "containerInstanceArns",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListContainerInstances",
})) as any;

export type ListDaemonDeploymentsError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Returns a list of daemon deployments for a specified daemon. You can filter the results by status or creation time.
 */
export const listDaemonDeployments: API.OperationMethod<
  ListDaemonDeploymentsRequest & RegionInput,
  ListDaemonDeploymentsResponse,
  ListDaemonDeploymentsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4096, __c128, 0) as any as S.Schema<ListDaemonDeploymentsRequest>,
  output: __S(4099, __c128, 3) as any as S.Schema<ListDaemonDeploymentsResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDaemonDeployments",
  telemetry: TELEMETRY,
  span: "ListDaemonDeployments",
}));

export type ListDaemonsError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Returns a list of daemons. You can filter the results by cluster or capacity provider.
 */
export const listDaemons: API.OperationMethod<
  ListDaemonsRequest & RegionInput,
  ListDaemonsResponse,
  ListDaemonsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4160, __c130, 0) as any as S.Schema<ListDaemonsRequest>,
  output: __S(4163, __c130, 3) as any as S.Schema<ListDaemonsResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDaemons",
  telemetry: TELEMETRY,
  span: "ListDaemons",
}));

export type ListDaemonTaskDefinitionsError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Returns a list of daemon task definitions that are registered to your account. You can filter the results by family name, status, or both to find daemon task definitions that match your criteria.
 */
export const listDaemonTaskDefinitions: API.OperationMethod<
  ListDaemonTaskDefinitionsRequest & RegionInput,
  ListDaemonTaskDefinitionsResponse,
  ListDaemonTaskDefinitionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4192, __c131, 0) as any as S.Schema<ListDaemonTaskDefinitionsRequest>,
  output: __S(4195, __c131, 3) as any as S.Schema<ListDaemonTaskDefinitionsResponse>,
  errors: [AccessDeniedException, ClientException, InvalidParameterException, ServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDaemonTaskDefinitions",
  telemetry: TELEMETRY,
  span: "ListDaemonTaskDefinitions",
}));

export type ListGatewayClusterAssociationsError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Returns a list of the associations between gateways and clusters. You can filter the results by gateway, cluster, and status. The results are paginated. We recommend that you use pagination to ensure that the operation returns quickly and successfully.
 */
export const listGatewayClusterAssociations: API.PaginatedOperationMethod<
  ListGatewayClusterAssociationsRequest & RegionInput,
  ListGatewayClusterAssociationsResponse,
  ListGatewayClusterAssociationsError,
  Credentials | HttpClient.HttpClient,
  GatewayClusterAssociationSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4224, __c132, 0) as any as S.Schema<ListGatewayClusterAssociationsRequest>,
  output: __S(4227, __c132, 3) as any as S.Schema<ListGatewayClusterAssociationsResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGatewayClusterAssociations",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "gatewayClusterAssociations",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGatewayClusterAssociations",
})) as any;

export type ListGatewayRoutesError =
  | AccessDeniedException
  | ClientException
  | GatewayNotFoundException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Returns a list of gateway routes. A gateway route represents the association between a service and a gateway and the service-specific infrastructure the gateway manages for it. You can filter the results by gateway, cluster, service, container port name, and status. The results are paginated. We recommend that you use pagination to ensure that the operation returns quickly and successfully.
 */
export const listGatewayRoutes: API.PaginatedOperationMethod<
  ListGatewayRoutesRequest & RegionInput,
  ListGatewayRoutesResponse,
  ListGatewayRoutesError,
  Credentials | HttpClient.HttpClient,
  GatewayRouteSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4256, __c133, 0) as any as S.Schema<ListGatewayRoutesRequest>,
  output: __S(4259, __c133, 3) as any as S.Schema<ListGatewayRoutesResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    GatewayNotFoundException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGatewayRoutes",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "gatewayRoutes",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGatewayRoutes",
})) as any;

export type ListGatewaysError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Returns a list of gateways in your account. You can filter the results by gateway name and status. The results are paginated. We recommend that you use pagination to ensure that the operation returns quickly and successfully.
 */
export const listGateways: API.PaginatedOperationMethod<
  ListGatewaysRequest & RegionInput,
  ListGatewaysResponse,
  ListGatewaysError,
  Credentials | HttpClient.HttpClient,
  GatewaySummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4288, __c134, 0) as any as S.Schema<ListGatewaysRequest>,
  output: __S(4291, __c134, 3) as any as S.Schema<ListGatewaysResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGateways",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "gateways",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGateways",
})) as any;

export type ListServiceDeploymentsError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | ServiceNotFoundException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * This operation lists all the service deployments that meet the specified filter criteria.
 *
 * A service deployment happens when you release a software update for the service. You route traffic from the running service revisions to the new service revison and control the number of running tasks.
 *
 * This API returns the values that you use for the request parameters in DescribeServiceRevisions.
 */
export const listServiceDeployments: API.OperationMethod<
  ListServiceDeploymentsRequest & RegionInput,
  ListServiceDeploymentsResponse,
  ListServiceDeploymentsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4320, __c135, 0) as any as S.Schema<ListServiceDeploymentsRequest>,
  output: __S(4323, __c135, 3) as any as S.Schema<ListServiceDeploymentsResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    ServiceNotFoundException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListServiceDeployments",
  telemetry: TELEMETRY,
  span: "ListServiceDeployments",
}));

export type ListServicesError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Returns a list of services. You can filter the results by cluster, launch type, and scheduling strategy.
 */
export const listServices: API.PaginatedOperationMethod<
  ListServicesRequest & RegionInput,
  ListServicesResponse,
  ListServicesError,
  Credentials | HttpClient.HttpClient,
  string
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4352, __c136, 0) as any as S.Schema<ListServicesRequest>,
  output: __S(4384, __c137, 0) as any as S.Schema<ListServicesResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListServices",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "serviceArns",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListServices",
})) as any;

export type ListServicesByNamespaceError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | NamespaceNotFoundException
  | ServerException
  | CommonErrors;
/**
 * This operation lists all of the services that are associated with a Cloud Map namespace. This list might include services in different clusters. In contrast, `ListServices` can only list services in one cluster at a time. If you need to filter the list of services in a single cluster by various parameters, use `ListServices`. For more information, see Service Connect in the *Amazon Elastic Container Service Developer Guide*.
 */
export const listServicesByNamespace: API.PaginatedOperationMethod<
  ListServicesByNamespaceRequest & RegionInput,
  ListServicesByNamespaceResponse,
  ListServicesByNamespaceError,
  Credentials | HttpClient.HttpClient,
  string
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4416, __c138, 0) as any as S.Schema<ListServicesByNamespaceRequest>,
  output: __S(4384, __c137, 0) as any as S.Schema<ListServicesByNamespaceResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    InvalidParameterException,
    NamespaceNotFoundException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListServicesByNamespace",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "serviceArns",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListServicesByNamespace",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * List the tags for an Amazon ECS resource.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4480, __c140, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(4481, __c140, 1) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type ListTaskDefinitionFamiliesError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Returns a list of task definition families that are registered to your account. This list includes task definition families that no longer have any `ACTIVE` task definition revisions.
 *
 * You can filter out task definition families that don't contain any `ACTIVE` task definition revisions by setting the `status` parameter to `ACTIVE`. You can also filter the results with the `familyPrefix` parameter.
 */
export const listTaskDefinitionFamilies: API.PaginatedOperationMethod<
  ListTaskDefinitionFamiliesRequest & RegionInput,
  ListTaskDefinitionFamiliesResponse,
  ListTaskDefinitionFamiliesError,
  Credentials | HttpClient.HttpClient,
  string
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4512, __c141, 0) as any as S.Schema<ListTaskDefinitionFamiliesRequest>,
  output: __S(4513, __c141, 1) as any as S.Schema<ListTaskDefinitionFamiliesResponse>,
  errors: [AccessDeniedException, ClientException, InvalidParameterException, ServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTaskDefinitionFamilies",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "families",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTaskDefinitionFamilies",
})) as any;

export type ListTaskDefinitionsError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Returns a list of task definitions that are registered to your account. You can filter the results by family name with the `familyPrefix` parameter or by status with the `status` parameter.
 */
export const listTaskDefinitions: API.PaginatedOperationMethod<
  ListTaskDefinitionsRequest & RegionInput,
  ListTaskDefinitionsResponse,
  ListTaskDefinitionsError,
  Credentials | HttpClient.HttpClient,
  string
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4544, __c142, 0) as any as S.Schema<ListTaskDefinitionsRequest>,
  output: __S(4545, __c142, 1) as any as S.Schema<ListTaskDefinitionsResponse>,
  errors: [AccessDeniedException, ClientException, InvalidParameterException, ServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTaskDefinitions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "taskDefinitionArns",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTaskDefinitions",
})) as any;

export type ListTasksError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | ServiceNotFoundException
  | CommonErrors;
/**
 * Returns a list of tasks. You can filter the results by cluster, task definition family, container instance, launch type, what IAM principal started the task, or by the desired status of the task.
 *
 * Recently stopped tasks might appear in the returned results.
 */
export const listTasks: API.PaginatedOperationMethod<
  ListTasksRequest & RegionInput,
  ListTasksResponse,
  ListTasksError,
  Credentials | HttpClient.HttpClient,
  string
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(4576, __c143, 0) as any as S.Schema<ListTasksRequest>,
  output: __S(4577, __c143, 1) as any as S.Schema<ListTasksResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    ServiceNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTasks",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "taskArns",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTasks",
})) as any;

export type PutAccountSettingError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Modifies an account setting. Account settings are set on a per-Region basis.
 *
 * If you change the root user account setting, the default settings are reset for users and roles that do not have specified individual account settings. For more information, see Account Settings in the *Amazon Elastic Container Service Developer Guide*.
 */
export const putAccountSetting: API.OperationMethod<
  PutAccountSettingRequest & RegionInput,
  PutAccountSettingResponse,
  PutAccountSettingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4608, __c144, 0) as any as S.Schema<PutAccountSettingRequest>,
  output: __S(2240, __c70, 0) as any as S.Schema<PutAccountSettingResponse>,
  errors: [AccessDeniedException, ClientException, InvalidParameterException, ServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutAccountSetting",
  telemetry: TELEMETRY,
  span: "PutAccountSetting",
}));

export type PutAccountSettingDefaultError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Modifies an account setting for all users on an account for whom no individual account setting has been specified. Account settings are set on a per-Region basis.
 */
export const putAccountSettingDefault: API.OperationMethod<
  PutAccountSettingDefaultRequest & RegionInput,
  PutAccountSettingDefaultResponse,
  PutAccountSettingDefaultError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4640, __c145, 0) as any as S.Schema<PutAccountSettingDefaultRequest>,
  output: __S(2240, __c70, 0) as any as S.Schema<PutAccountSettingDefaultResponse>,
  errors: [AccessDeniedException, ClientException, InvalidParameterException, ServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutAccountSettingDefault",
  telemetry: TELEMETRY,
  span: "PutAccountSettingDefault",
}));

export type PutAttributesError =
  | AccessDeniedException
  | AttributeLimitExceededException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | TargetNotFoundException
  | CommonErrors;
/**
 * Create or update an attribute on an Amazon ECS resource. If the attribute doesn't exist, it's created. If the attribute exists, its value is replaced with the specified value. To delete an attribute, use DeleteAttributes. For more information, see Attributes in the *Amazon Elastic Container Service Developer Guide*.
 */
export const putAttributes: API.OperationMethod<
  PutAttributesRequest & RegionInput,
  PutAttributesResponse,
  PutAttributesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4672, __c146, 0) as any as S.Schema<PutAttributesRequest>,
  output: __S(2336, __c73, 0) as any as S.Schema<PutAttributesResponse>,
  errors: [
    AccessDeniedException,
    AttributeLimitExceededException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    TargetNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutAttributes",
  telemetry: TELEMETRY,
  span: "PutAttributes",
}));

export type PutClusterCapacityProvidersError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ResourceInUseException
  | ServerException
  | UpdateInProgressException
  | ServiceLinkedRoleNotAssumable
  | CommonErrors;
/**
 * Modifies the available capacity providers and the default capacity provider strategy for a cluster.
 *
 * You must specify both the available capacity providers and a default capacity provider strategy for the cluster. If the specified cluster has existing capacity providers associated with it, you must specify all existing capacity providers in addition to any new ones you want to add. Any existing capacity providers that are associated with a cluster that are omitted from a PutClusterCapacityProviders API call will be disassociated with the cluster. You can only disassociate an existing capacity provider from a cluster if it's not being used by any existing tasks.
 *
 * When creating a service or running a task on a cluster, if no capacity provider or launch type is specified, then the cluster's default capacity provider strategy is used. We recommend that you define a default capacity provider strategy for your cluster. However, you must specify an empty array (`[]`) to bypass defining a default strategy.
 *
 * Amazon ECS Managed Instances doesn't support this, because when you create a capacity provider with Amazon ECS Managed Instances, it becomes available only within the specified cluster.
 */
export const putClusterCapacityProviders: API.OperationMethod<
  PutClusterCapacityProvidersRequest & RegionInput,
  PutClusterCapacityProvidersResponse,
  PutClusterCapacityProvidersError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4704, __c147, 0) as any as S.Schema<PutClusterCapacityProvidersRequest>,
  output: __S(1280, __c40, 0) as any as S.Schema<PutClusterCapacityProvidersResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ResourceInUseException,
    ServerException,
    UpdateInProgressException,
    ServiceLinkedRoleNotAssumable,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutClusterCapacityProviders",
  telemetry: TELEMETRY,
  span: "PutClusterCapacityProviders",
}));

export type RegisterContainerInstanceError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * This action is only used by the Amazon ECS agent, and it is not intended for use outside of the agent.
 *
 * Registers an EC2 instance into the specified cluster. This instance becomes available to place containers on.
 */
export const registerContainerInstance: API.OperationMethod<
  RegisterContainerInstanceRequest & RegionInput,
  RegisterContainerInstanceResponse,
  RegisterContainerInstanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4738, __c148, 2) as any as S.Schema<RegisterContainerInstanceRequest>,
  output: __S(2944, __c92, 0) as any as S.Schema<RegisterContainerInstanceResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterContainerInstance",
  telemetry: TELEMETRY,
  span: "RegisterContainerInstance",
}));

export type RegisterDaemonTaskDefinitionError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | LimitExceededException
  | ServerException
  | CommonErrors;
/**
 * Registers a new daemon task definition from the supplied `family` and `containerDefinitions`. Optionally, you can add data volumes to your containers with the `volumes` parameter. For more information, see Daemon task definitions in the *Amazon Elastic Container Service Developer Guide*.
 *
 * A daemon task definition is a template that describes the containers that form a daemon. Daemons deploy cross-cutting software agents such as security monitoring, telemetry, and logging across your Amazon ECS infrastructure.
 *
 * Each time you call `RegisterDaemonTaskDefinition`, a new revision of the daemon task definition is created. You can't modify a revision after you register it.
 */
export const registerDaemonTaskDefinition: API.OperationMethod<
  RegisterDaemonTaskDefinitionRequest & RegionInput,
  RegisterDaemonTaskDefinitionResponse,
  RegisterDaemonTaskDefinitionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(4768, __c149, 0) as any as S.Schema<RegisterDaemonTaskDefinitionRequest>,
  output: __S(2528, __c79, 0) as any as S.Schema<RegisterDaemonTaskDefinitionResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    InvalidParameterException,
    LimitExceededException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterDaemonTaskDefinition",
  telemetry: TELEMETRY,
  span: "RegisterDaemonTaskDefinition",
}));

export type RegisterTaskDefinitionError =
  | AccessDeniedException
  | ClientException
  | InvalidParameterException
  | LimitExceededException
  | ServerException
  | CommonErrors;
/**
 * Registers a new task definition from the supplied `family` and `containerDefinitions`. Optionally, you can add data volumes to your containers with the `volumes` parameter. For more information about task definition parameters and defaults, see Amazon ECS Task Definitions in the *Amazon Elastic Container Service Developer Guide*.
 *
 * You can specify a role for your task with the `taskRoleArn` parameter. When you specify a role for a task, its containers can then use the latest versions of the CLI or SDKs to make API requests to the Amazon Web Services services that are specified in the policy that's associated with the role. For more information, see IAM Roles for Tasks in the *Amazon Elastic Container Service Developer Guide*.
 *
 * You can specify a Docker networking mode for the containers in your task definition with the `networkMode` parameter. If you specify the `awsvpc` network mode, the task is allocated an elastic network interface, and you must specify a NetworkConfiguration when you create a service or run a task with the task definition. For more information, see Task Networking in the *Amazon Elastic Container Service Developer Guide*.
 */
export const registerTaskDefinition: API.OperationMethod<
  RegisterTaskDefinitionRequest & RegionInput,
  RegisterTaskDefinitionResponse,
  RegisterTaskDefinitionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<RegisterTaskDefinitionRequest>,
  output: __S(3616, __c113, 0) as any as S.Schema<RegisterTaskDefinitionResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    InvalidParameterException,
    LimitExceededException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterTaskDefinition",
  telemetry: TELEMETRY,
  span: "RegisterTaskDefinition",
}));

export type RunTaskError =
  | AccessDeniedException
  | BlockedException
  | ClientException
  | ClusterNotFoundException
  | ConflictException
  | InvalidParameterException
  | PlatformTaskDefinitionIncompatibilityException
  | PlatformUnknownException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Starts a new task using the specified task definition.
 *
 * On March 21, 2024, a change was made to resolve the task definition revision before authorization. When a task definition revision is not specified, authorization will occur using the latest revision of a task definition.
 *
 * Amazon Elastic Inference (EI) is no longer available to customers.
 *
 * You can allow Amazon ECS to place tasks for you, or you can customize how Amazon ECS places tasks using placement constraints and placement strategies. For more information, see Scheduling Tasks in the *Amazon Elastic Container Service Developer Guide*.
 *
 * Alternatively, you can use `StartTask` to use your own scheduler or place tasks manually on specific container instances.
 *
 * You can attach Amazon EBS volumes to Amazon ECS tasks by configuring the volume when creating or updating a service. For more information, see Amazon EBS volumes in the *Amazon Elastic Container Service Developer Guide*.
 *
 * The Amazon ECS API follows an eventual consistency model. This is because of the distributed nature of the system supporting the API. This means that the result of an API command you run that affects your Amazon ECS resources might not be immediately visible to all subsequent commands you run. Keep this in mind when you carry out an API command that immediately follows a previous API command.
 *
 * To manage eventual consistency, you can do the following:
 *
 * - Confirm the state of the resource before you run a command to modify it. Run the DescribeTasks command using an exponential backoff algorithm to ensure that you allow enough time for the previous command to propagate through the system. To do this, run the DescribeTasks command repeatedly, starting with a couple of seconds of wait time and increasing gradually up to five minutes of wait time.
 *
 * - Add wait time between subsequent commands, even if the DescribeTasks command returns an accurate response. Apply an exponential backoff algorithm starting with a couple of seconds of wait time, and increase gradually up to about five minutes of wait time.
 *
 * If you get a `ConflictException` error, the `RunTask` request could not be processed due to conflicts. The provided `clientToken` is already in use with a different `RunTask` request. The `resourceIds` are the existing task ARNs which are already associated with the `clientToken`.
 *
 * To fix this issue:
 *
 * - Run `RunTask` with a unique `clientToken`.
 *
 * - Run `RunTask` with the `clientToken` and the original set of parameters
 *
 * If you get a `ClientException`error, the `RunTask` could not be processed because you use managed scaling and there is a capacity error because the quota of tasks in the `PROVISIONING` per cluster has been reached. For information about the service quotas, see Amazon ECS service quotas.
 */
export const runTask: API.OperationMethod<
  RunTaskRequest & RegionInput,
  RunTaskResponse,
  RunTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c1, 0) as any as S.Schema<RunTaskRequest>,
  output: __S(3681, __c115, 1) as any as S.Schema<RunTaskResponse>,
  errors: [
    AccessDeniedException,
    BlockedException,
    ClientException,
    ClusterNotFoundException,
    ConflictException,
    InvalidParameterException,
    PlatformTaskDefinitionIncompatibilityException,
    PlatformUnknownException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RunTask",
  telemetry: TELEMETRY,
  span: "RunTask",
}));

export type StartTaskError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | NamespaceNotFoundException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Starts a new task from the specified task definition on the specified container instance or instances.
 *
 * On March 21, 2024, a change was made to resolve the task definition revision before authorization. When a task definition revision is not specified, authorization will occur using the latest revision of a task definition.
 *
 * Amazon Elastic Inference (EI) is no longer available to customers.
 *
 * Alternatively, you can use`RunTask` to place tasks for you. For more information, see Scheduling Tasks in the *Amazon Elastic Container Service Developer Guide*.
 *
 * You can attach Amazon EBS volumes to Amazon ECS tasks by configuring the volume when creating or updating a service. For more information, see Amazon EBS volumes in the *Amazon Elastic Container Service Developer Guide*.
 */
export const startTask: API.OperationMethod<
  StartTaskRequest & RegionInput,
  StartTaskResponse,
  StartTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c3, 0) as any as S.Schema<StartTaskRequest>,
  output: __S(3681, __c115, 1) as any as S.Schema<StartTaskResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    NamespaceNotFoundException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartTask",
  telemetry: TELEMETRY,
  span: "StartTask",
}));

export type StopServiceDeploymentError =
  | AccessDeniedException
  | ClientException
  | ConflictException
  | InvalidParameterException
  | ServerException
  | ServiceDeploymentNotFoundException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Stops an ongoing service deployment.
 *
 * The following stop types are avaiable:
 *
 * - ROLLBACK - This option rolls back the service deployment to the previous service revision.
 *
 * You can use this option even if you didn't configure the service deployment for the rollback option.
 *
 * For more information, see Stopping Amazon ECS service deployments in the *Amazon Elastic Container Service Developer Guide*.
 */
export const stopServiceDeployment: API.OperationMethod<
  StopServiceDeploymentRequest & RegionInput,
  StopServiceDeploymentResponse,
  StopServiceDeploymentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c4, 0) as any as S.Schema<StopServiceDeploymentRequest>,
  output: __S(928, __c29, 0) as any as S.Schema<StopServiceDeploymentResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ConflictException,
    InvalidParameterException,
    ServerException,
    ServiceDeploymentNotFoundException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopServiceDeployment",
  telemetry: TELEMETRY,
  span: "StopServiceDeployment",
}));

export type StopTaskError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Stops a running task. Any tags associated with the task will be deleted.
 *
 * When you call `StopTask` on a task, the equivalent of `docker stop` is issued to the containers running in the task. This results in a stop signal value and a default 30-second timeout, after which the `SIGKILL` value is sent and the containers are forcibly stopped. This signal can be defined in your container image with the `STOPSIGNAL` instruction and will default to `SIGTERM`. If the container handles the `SIGTERM` value gracefully and exits within 30 seconds from receiving it, no `SIGKILL` value is sent.
 *
 * For Windows containers, POSIX signals do not work and runtime stops the container by sending a `CTRL_SHUTDOWN_EVENT`. For more information, see Unable to react to graceful shutdown of (Windows) container #25982 on GitHub.
 *
 * The default 30-second timeout can be configured on the Amazon ECS container agent with the `ECS_CONTAINER_STOP_TIMEOUT` variable. For more information, see Amazon ECS Container Agent Configuration in the *Amazon Elastic Container Service Developer Guide*.
 */
export const stopTask: API.OperationMethod<
  StopTaskRequest & RegionInput,
  StopTaskResponse,
  StopTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c5, 0) as any as S.Schema<StopTaskRequest>,
  output: __S(161, __c5, 1) as any as S.Schema<StopTaskResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopTask",
  telemetry: TELEMETRY,
  span: "StopTask",
}));

export type SubmitAttachmentStateChangesError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * This action is only used by the Amazon ECS agent, and it is not intended for use outside of the agent.
 *
 * Sent to acknowledge that an attachment changed states.
 */
export const submitAttachmentStateChanges: API.OperationMethod<
  SubmitAttachmentStateChangesRequest & RegionInput,
  SubmitAttachmentStateChangesResponse,
  SubmitAttachmentStateChangesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c6, 0) as any as S.Schema<SubmitAttachmentStateChangesRequest>,
  output: __S(224, __c7, 0) as any as S.Schema<SubmitAttachmentStateChangesResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SubmitAttachmentStateChanges",
  telemetry: TELEMETRY,
  span: "SubmitAttachmentStateChanges",
}));

export type SubmitContainerStateChangeError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * This action is only used by the Amazon ECS agent, and it is not intended for use outside of the agent.
 *
 * Sent to acknowledge that a container changed states.
 */
export const submitContainerStateChange: API.OperationMethod<
  SubmitContainerStateChangeRequest & RegionInput,
  SubmitContainerStateChangeResponse,
  SubmitContainerStateChangeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c9, 0) as any as S.Schema<SubmitContainerStateChangeRequest>,
  output: __S(224, __c7, 0) as any as S.Schema<SubmitContainerStateChangeResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SubmitContainerStateChange",
  telemetry: TELEMETRY,
  span: "SubmitContainerStateChange",
}));

export type SubmitTaskStateChangeError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * This action is only used by the Amazon ECS agent, and it is not intended for use outside of the agent.
 *
 * Sent to acknowledge that a task changed states.
 */
export const submitTaskStateChange: API.OperationMethod<
  SubmitTaskStateChangeRequest & RegionInput,
  SubmitTaskStateChangeResponse,
  SubmitTaskStateChangeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(324, __c10, 4) as any as S.Schema<SubmitTaskStateChangeRequest>,
  output: __S(224, __c7, 0) as any as S.Schema<SubmitTaskStateChangeResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SubmitTaskStateChange",
  telemetry: TELEMETRY,
  span: "SubmitTaskStateChange",
}));

export type TagResourceError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | LimitExceededException
  | ResourceNotFoundException
  | ServerException
  | CommonErrors;
/**
 * Associates the specified tags to a resource with the specified `resourceArn`. If existing tags on a resource aren't specified in the request parameters, they aren't changed. When a resource is deleted, the tags that are associated with that resource are deleted as well.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c11, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(384, __c12, 0) as any as S.Schema<TagResourceResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    LimitExceededException,
    ResourceNotFoundException,
    ServerException,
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
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServerException
  | CommonErrors;
/**
 * Deletes specified tags from a resource.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c13, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(384, __c12, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateCapacityProviderError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | InfrastructureRoleAccessDenied
  | CommonErrors;
/**
 * Modifies the parameters for a capacity provider.
 *
 * These changes only apply to new Amazon ECS Managed Instances, or EC2 instances, not existing ones.
 */
export const updateCapacityProvider: API.OperationMethod<
  UpdateCapacityProviderRequest & RegionInput,
  UpdateCapacityProviderResponse,
  UpdateCapacityProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(451, __c14, 3) as any as S.Schema<UpdateCapacityProviderRequest>,
  output: __S(1024, __c32, 0) as any as S.Schema<UpdateCapacityProviderResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
    InfrastructureRoleAccessDenied,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateCapacityProvider",
  telemetry: TELEMETRY,
  span: "UpdateCapacityProvider",
}));

export type UpdateClusterError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | NamespaceNotFoundException
  | ServerException
  | CommonErrors;
/**
 * Updates the cluster.
 */
export const updateCluster: API.OperationMethod<
  UpdateClusterRequest & RegionInput,
  UpdateClusterResponse,
  UpdateClusterError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c15, 0) as any as S.Schema<UpdateClusterRequest>,
  output: __S(1280, __c40, 0) as any as S.Schema<UpdateClusterResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    NamespaceNotFoundException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateCluster",
  telemetry: TELEMETRY,
  span: "UpdateCluster",
}));

export type UpdateClusterSettingsError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | UpdateInProgressException
  | CommonErrors;
/**
 * Modifies the settings to use for a cluster.
 */
export const updateClusterSettings: API.OperationMethod<
  UpdateClusterSettingsRequest & RegionInput,
  UpdateClusterSettingsResponse,
  UpdateClusterSettingsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c16, 0) as any as S.Schema<UpdateClusterSettingsRequest>,
  output: __S(1280, __c40, 0) as any as S.Schema<UpdateClusterSettingsResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    UpdateInProgressException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateClusterSettings",
  telemetry: TELEMETRY,
  span: "UpdateClusterSettings",
}));

export type UpdateContainerAgentError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | MissingVersionException
  | NoUpdateAvailableException
  | ServerException
  | UpdateInProgressException
  | CommonErrors;
/**
 * Updates the Amazon ECS container agent on a specified container instance. Updating the Amazon ECS container agent doesn't interrupt running tasks or services on the container instance. The process for updating the agent differs depending on whether your container instance was launched with the Amazon ECS-optimized AMI or another operating system.
 *
 * The `UpdateContainerAgent` API isn't supported for container instances using the Amazon ECS-optimized Amazon Linux 2 (arm64) AMI. To update the container agent, you can update the `ecs-init` package. This updates the agent. For more information, see Updating the Amazon ECS container agent in the *Amazon Elastic Container Service Developer Guide*.
 *
 * Agent updates with the `UpdateContainerAgent` API operation do not apply to Windows container instances. We recommend that you launch new container instances to update the agent version in your Windows clusters.
 *
 * The `UpdateContainerAgent` API requires an Amazon ECS-optimized AMI or Amazon Linux AMI with the `ecs-init` service installed and running. For help updating the Amazon ECS container agent on other operating systems, see Manually updating the Amazon ECS container agent in the *Amazon Elastic Container Service Developer Guide*.
 */
export const updateContainerAgent: API.OperationMethod<
  UpdateContainerAgentRequest & RegionInput,
  UpdateContainerAgentResponse,
  UpdateContainerAgentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c17, 0) as any as S.Schema<UpdateContainerAgentRequest>,
  output: __S(2944, __c92, 0) as any as S.Schema<UpdateContainerAgentResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    MissingVersionException,
    NoUpdateAvailableException,
    ServerException,
    UpdateInProgressException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateContainerAgent",
  telemetry: TELEMETRY,
  span: "UpdateContainerAgent",
}));

export type UpdateContainerInstancesStateError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | CommonErrors;
/**
 * Modifies the status of an Amazon ECS container instance.
 *
 * Once a container instance has reached an `ACTIVE` state, you can change the status of a container instance to `DRAINING` to manually remove an instance from a cluster, for example to perform system updates, update the Docker daemon, or scale down the cluster size.
 *
 * A container instance can't be changed to `DRAINING` until it has reached an `ACTIVE` status. If the instance is in any other status, an error will be received.
 *
 * When you set a container instance to `DRAINING`, Amazon ECS prevents new tasks from being scheduled for placement on the container instance and replacement service tasks are started on other container instances in the cluster if the resources are available. Service tasks on the container instance that are in the `PENDING` state are stopped immediately.
 *
 * Service tasks on the container instance that are in the `RUNNING` state are stopped and replaced according to the service's deployment configuration parameters, `minimumHealthyPercent` and `maximumPercent`. You can change the deployment configuration of your service using UpdateService.
 *
 * - If `minimumHealthyPercent` is below 100%, the scheduler can ignore `desiredCount` temporarily during task replacement. For example, `desiredCount` is four tasks, a minimum of 50% allows the scheduler to stop two existing tasks before starting two new tasks. If the minimum is 100%, the service scheduler can't remove existing tasks until the replacement tasks are considered healthy. Tasks for services that do not use a load balancer are considered healthy if they're in the `RUNNING` state. Tasks for services that use a load balancer are considered healthy if they're in the `RUNNING` state and are reported as healthy by the load balancer.
 *
 * - The `maximumPercent` parameter represents an upper limit on the number of running tasks during task replacement. You can use this to define the replacement batch size. For example, if `desiredCount` is four tasks, a maximum of 200% starts four new tasks before stopping the four tasks to be drained, provided that the cluster resources required to do this are available. If the maximum is 100%, then replacement tasks can't start until the draining tasks have stopped.
 *
 * Any `PENDING` or `RUNNING` tasks that do not belong to a service aren't affected. You must wait for them to finish or stop them manually.
 *
 * A container instance has completed draining when it has no more `RUNNING` tasks. You can verify this using ListTasks.
 *
 * When a container instance has been drained, you can set a container instance to `ACTIVE` status and once it has reached that status the Amazon ECS scheduler can begin scheduling tasks on the instance again.
 */
export const updateContainerInstancesState: API.OperationMethod<
  UpdateContainerInstancesStateRequest & RegionInput,
  UpdateContainerInstancesStateResponse,
  UpdateContainerInstancesStateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(576, __c18, 0) as any as S.Schema<UpdateContainerInstancesStateRequest>,
  output: __S(3105, __c97, 1) as any as S.Schema<UpdateContainerInstancesStateResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateContainerInstancesState",
  telemetry: TELEMETRY,
  span: "UpdateContainerInstancesState",
}));

export type UpdateDaemonError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | DaemonNotActiveException
  | DaemonNotFoundException
  | InvalidParameterException
  | PlatformUnknownException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Updates the specified daemon. When you update a daemon, a new deployment is triggered that progressively rolls out the changes to the container instances associated with the daemon's capacity providers. For more information, see Daemon deployments in the *Amazon Elastic Container Service Developer Guide*.
 *
 * Amazon ECS drains existing container instances and provisions new instances with the updated daemon. Amazon ECS automatically launches replacement tasks for your services.
 *
 * Updating a daemon triggers a rolling deployment that drains and replaces container instances. Plan updates during maintenance windows to minimize impact on running services.
 *
 * ECS Managed Daemons is only supported for Amazon ECS Managed Instances Capacity Providers.
 */
export const updateDaemon: API.OperationMethod<
  UpdateDaemonRequest & RegionInput,
  UpdateDaemonResponse,
  UpdateDaemonError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c19, 0) as any as S.Schema<UpdateDaemonRequest>,
  output: __S(2464, __c77, 0) as any as S.Schema<UpdateDaemonResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    DaemonNotActiveException,
    DaemonNotFoundException,
    InvalidParameterException,
    PlatformUnknownException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDaemon",
  telemetry: TELEMETRY,
  span: "UpdateDaemon",
}));

export type UpdateExpressGatewayServiceError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | ServiceNotActiveException
  | ServiceNotFoundException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Updates an existing Express service configuration. Modifies container settings, resource allocation, auto-scaling configuration, and other service parameters without recreating the service.
 *
 * Amazon ECS creates a new service revision with updated configuration and performs a rolling deployment to replace existing tasks. The service remains available during updates, ensuring zero-downtime deployments.
 *
 * Some parameters like the infrastructure role cannot be modified after service creation and require creating a new service.
 */
export const updateExpressGatewayService: API.OperationMethod<
  UpdateExpressGatewayServiceRequest & RegionInput,
  UpdateExpressGatewayServiceResponse,
  UpdateExpressGatewayServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(640, __c20, 0) as any as S.Schema<UpdateExpressGatewayServiceRequest>,
  output: __S(642, __c20, 2) as any as S.Schema<UpdateExpressGatewayServiceResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    ServiceNotActiveException,
    ServiceNotFoundException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateExpressGatewayService",
  telemetry: TELEMETRY,
  span: "UpdateExpressGatewayService",
}));

export type UpdateGatewayError =
  | AccessDeniedException
  | ClientException
  | GatewayNotFoundException
  | InvalidParameterException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Modifies the configuration of a gateway. You can change only the properties that can be applied without interrupting traffic, and the configuration variant that you provide must match the gateway's type. `UpdateGateway` is an asynchronous operation: the changes are applied to each load balancer the gateway manages, and the gateway reports a status of `UPDATE_IN_PROGRESS` until the update completes. If Amazon ECS can't update one or more resources, it makes a best effort to update the rest and the gateway status changes to `UPDATE_FAILED`. Use `DescribeGateway` to inspect the gateway's `statusReason` and failures list, which gives the ARN of each load balancer that was not updated and the operation, error code, and message for each failure.
 *
 * If you specify `infrastructureRoleArn`, you must have the `iam:PassRole` permission for that role.
 */
export const updateGateway: API.OperationMethod<
  UpdateGatewayRequest & RegionInput,
  UpdateGatewayResponse,
  UpdateGatewayError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(675, __c21, 3) as any as S.Schema<UpdateGatewayRequest>,
  output: __S(1536, __c48, 0) as any as S.Schema<UpdateGatewayResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    GatewayNotFoundException,
    InvalidParameterException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateGateway",
  telemetry: TELEMETRY,
  span: "UpdateGateway",
}));

export type UpdateServiceError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | NamespaceNotFoundException
  | PlatformTaskDefinitionIncompatibilityException
  | PlatformUnknownException
  | ServerException
  | ServiceNotActiveException
  | ServiceNotFoundException
  | UnsupportedFeatureException
  | ServiceRoleNotAssumable
  | CommonErrors;
/**
 * Modifies the parameters of a service.
 *
 * On March 21, 2024, a change was made to resolve the task definition revision before authorization. When a task definition revision is not specified, authorization will occur using the latest revision of a task definition.
 *
 * For services using the rolling update (`ECS`) you can update the desired count, deployment configuration, network configuration, load balancers, service registries, enable ECS managed tags option, propagate tags option, task placement constraints and strategies, and task definition. When you update any of these parameters, Amazon ECS starts new tasks with the new configuration.
 *
 * You can attach Amazon EBS volumes to Amazon ECS tasks by configuring the volume when starting or running a task, or when creating or updating a service. For more information, see Amazon EBS volumes in the *Amazon Elastic Container Service Developer Guide*. You can update your volume configurations and trigger a new deployment. `volumeConfigurations` is only supported for REPLICA service and not DAEMON service. If you leave `volumeConfigurations` `null`, it doesn't trigger a new deployment. For more information on volumes, see Amazon EBS volumes in the *Amazon Elastic Container Service Developer Guide*.
 *
 * For services using the blue/green (`CODE_DEPLOY`) deployment controller, only the desired count, deployment configuration, health check grace period, task placement constraints and strategies, enable ECS managed tags option, and propagate tags can be updated using this API. If the network configuration, platform version, task definition, or load balancer need to be updated, create a new CodeDeploy deployment. For more information, see CreateDeployment in the *CodeDeploy API Reference*.
 *
 * For services using an external deployment controller, you can update only the desired count, task placement constraints and strategies, health check grace period, enable ECS managed tags option, and propagate tags option, using this API. If the launch type, load balancer, network configuration, platform version, or task definition need to be updated, create a new task set For more information, see CreateTaskSet.
 *
 * You can add to or subtract from the number of instantiations of a task definition in a service by specifying the cluster that the service is running in and a new `desiredCount` parameter.
 *
 * You can attach Amazon EBS volumes to Amazon ECS tasks by configuring the volume when starting or running a task, or when creating or updating a service. For more information, see Amazon EBS volumes in the *Amazon Elastic Container Service Developer Guide*.
 *
 * If you have updated the container image of your application, you can create a new task definition with that image and deploy it to your service. The service scheduler uses the minimum healthy percent and maximum percent parameters (in the service's deployment configuration) to determine the deployment strategy.
 *
 * If your updated Docker image uses the same tag as what is in the existing task definition for your service (for example, `my_image:latest`), you don't need to create a new revision of your task definition. You can update the service using the `forceNewDeployment` option. The new tasks launched by the deployment pull the current image/tag combination from your repository when they start.
 *
 * You can also update the deployment configuration of a service. When a deployment is triggered by updating the task definition of a service, the service scheduler uses the deployment configuration parameters, `minimumHealthyPercent` and `maximumPercent`, to determine the deployment strategy.
 *
 * - If `minimumHealthyPercent` is below 100%, the scheduler can ignore `desiredCount` temporarily during a deployment. For example, if `desiredCount` is four tasks, a minimum of 50% allows the scheduler to stop two existing tasks before starting two new tasks. Tasks for services that don't use a load balancer are considered healthy if they're in the `RUNNING` state. Tasks for services that use a load balancer are considered healthy if they're in the `RUNNING` state and are reported as healthy by the load balancer.
 *
 * - The `maximumPercent` parameter represents an upper limit on the number of running tasks during a deployment. You can use it to define the deployment batch size. For example, if `desiredCount` is four tasks, a maximum of 200% starts four new tasks before stopping the four older tasks (provided that the cluster resources required to do this are available).
 *
 * When UpdateService stops a task during a deployment, the equivalent of `docker stop` is issued to the containers running in the task. This results in a `SIGTERM` and a 30-second timeout. After this, `SIGKILL` is sent and the containers are forcibly stopped. If the container handles the `SIGTERM` gracefully and exits within 30 seconds from receiving it, no `SIGKILL` is sent.
 *
 * When the service scheduler launches new tasks, it determines task placement in your cluster with the following logic.
 *
 * - Determine which of the container instances in your cluster can support your service's task definition. For example, they have the required CPU, memory, ports, and container instance attributes.
 *
 * - By default, the service scheduler attempts to balance tasks across Availability Zones in this manner even though you can choose a different placement strategy.
 *
 * - Sort the valid container instances by the fewest number of running tasks for this service in the same Availability Zone as the instance. For example, if zone A has one running service task and zones B and C each have zero, valid container instances in either zone B or C are considered optimal for placement.
 *
 * - Place the new service task on a valid container instance in an optimal Availability Zone (based on the previous steps), favoring container instances with the fewest number of running tasks for this service.
 *
 * When the service scheduler stops running tasks, it attempts to maintain balance across the Availability Zones in your cluster using the following logic:
 *
 * - Sort the container instances by the largest number of running tasks for this service in the same Availability Zone as the instance. For example, if zone A has one running service task and zones B and C each have two, container instances in either zone B or C are considered optimal for termination.
 *
 * - Stop the task on a container instance in an optimal Availability Zone (based on the previous steps), favoring container instances with the largest number of running tasks for this service.
 */
export const updateService: API.OperationMethod<
  UpdateServiceRequest & RegionInput,
  UpdateServiceResponse,
  UpdateServiceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c22, 0) as any as S.Schema<UpdateServiceRequest>,
  output: __S(1760, __c55, 0) as any as S.Schema<UpdateServiceResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    NamespaceNotFoundException,
    PlatformTaskDefinitionIncompatibilityException,
    PlatformUnknownException,
    ServerException,
    ServiceNotActiveException,
    ServiceNotFoundException,
    UnsupportedFeatureException,
    ServiceRoleNotAssumable,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateService",
  telemetry: TELEMETRY,
  span: "UpdateService",
}));

export type UpdateServicePrimaryTaskSetError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ServerException
  | ServiceNotActiveException
  | ServiceNotFoundException
  | TaskSetNotFoundException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Modifies which task set in a service is the primary task set. Any parameters that are updated on the primary task set in a service will transition to the service. This is used when a service uses the `EXTERNAL` deployment controller type. For more information, see Amazon ECS Deployment Types in the *Amazon Elastic Container Service Developer Guide*.
 */
export const updateServicePrimaryTaskSet: API.OperationMethod<
  UpdateServicePrimaryTaskSetRequest & RegionInput,
  UpdateServicePrimaryTaskSetResponse,
  UpdateServicePrimaryTaskSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(736, __c23, 0) as any as S.Schema<UpdateServicePrimaryTaskSetRequest>,
  output: __S(2144, __c67, 0) as any as S.Schema<UpdateServicePrimaryTaskSetResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ServerException,
    ServiceNotActiveException,
    ServiceNotFoundException,
    TaskSetNotFoundException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateServicePrimaryTaskSet",
  telemetry: TELEMETRY,
  span: "UpdateServicePrimaryTaskSet",
}));

export type UpdateTaskProtectionError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | ResourceNotFoundException
  | ServerException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Updates the protection status of a task. You can set `protectionEnabled` to `true` to protect your task from termination during scale-in events from Service Autoscaling or deployments.
 *
 * Task-protection, by default, expires after 2 hours at which point Amazon ECS clears the `protectionEnabled` property making the task eligible for termination by a subsequent scale-in event.
 *
 * You can specify a custom expiration period for task protection from 1 minute to up to 2,880 minutes (48 hours). To specify the custom expiration period, set the `expiresInMinutes` property. The `expiresInMinutes` property is always reset when you invoke this operation for a task that already has `protectionEnabled` set to `true`. You can keep extending the protection expiration period of a task by invoking this operation repeatedly.
 *
 * To learn more about Amazon ECS task protection, see Task scale-in protection in the * Amazon Elastic Container Service Developer Guide* .
 *
 * This operation is only supported for tasks belonging to an Amazon ECS service. Invoking this operation for a standalone task will result in an `TASK_NOT_VALID` failure. For more information, see API failure reasons.
 *
 * If you prefer to set task protection from within the container, we recommend using the Task scale-in protection endpoint.
 */
export const updateTaskProtection: API.OperationMethod<
  UpdateTaskProtectionRequest & RegionInput,
  UpdateTaskProtectionResponse,
  UpdateTaskProtectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c24, 0) as any as S.Schema<UpdateTaskProtectionRequest>,
  output: __S(3938, __c123, 2) as any as S.Schema<UpdateTaskProtectionResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    ResourceNotFoundException,
    ServerException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateTaskProtection",
  telemetry: TELEMETRY,
  span: "UpdateTaskProtection",
}));

export type UpdateTaskSetError =
  | AccessDeniedException
  | ClientException
  | ClusterNotFoundException
  | InvalidParameterException
  | LimitExceededException
  | ServerException
  | ServiceNotActiveException
  | ServiceNotFoundException
  | TaskSetNotFoundException
  | UnsupportedFeatureException
  | CommonErrors;
/**
 * Modifies a task set. This is used when a service uses the `EXTERNAL` deployment controller type. For more information, see Amazon ECS Deployment Types in the *Amazon Elastic Container Service Developer Guide*.
 */
export const updateTaskSet: API.OperationMethod<
  UpdateTaskSetRequest & RegionInput,
  UpdateTaskSetResponse,
  UpdateTaskSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c25, 0) as any as S.Schema<UpdateTaskSetRequest>,
  output: __S(2144, __c67, 0) as any as S.Schema<UpdateTaskSetResponse>,
  errors: [
    AccessDeniedException,
    ClientException,
    ClusterNotFoundException,
    InvalidParameterException,
    LimitExceededException,
    ServerException,
    ServiceNotActiveException,
    ServiceNotFoundException,
    TaskSetNotFoundException,
    UnsupportedFeatureException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateTaskSet",
  telemetry: TELEMETRY,
  span: "UpdateTaskSet",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          family: S.String,
          taskRoleArn: S.optional(S.String),
          executionRoleArn: S.optional(S.String),
          networkMode: S.optional(S.String),
          containerDefinitions: __S(2760, __c86, 8),
          volumes: S.optional(__S(2768, __c86, 16)),
          placementConstraints: S.optional(__S(1857, __c58, 1)),
          requiresCompatibilities: S.optional(__S(1792, __c56, 0)),
          cpu: S.optional(S.String),
          memory: S.optional(S.String),
          tags: S.optional(__S(993, __c31, 1)),
          pidMode: S.optional(S.String),
          ipcMode: S.optional(S.String),
          proxyConfiguration: S.optional(__S(2770, __c86, 18)),
          inferenceAccelerators: S.optional(__S(2789, __c87, 5)),
          ephemeralStorage: S.optional(__S(2790, __c87, 6)),
          runtimePlatform: S.optional(__S(2769, __c86, 17)),
          enableFaultInjection: S.optional(S.Boolean),
          trustedExecutionConfiguration: S.optional(__S(2771, __c86, 19)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RegisterTaskDefinitionRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          capacityProviderStrategy: S.optional(__S(1185, __c37, 1)),
          cluster: S.optional(S.String),
          count: S.optional(S.Number),
          enableECSManagedTags: S.optional(S.Boolean),
          enableExecuteCommand: S.optional(S.Boolean),
          group: S.optional(S.String),
          launchType: S.optional(S.String),
          networkConfiguration: S.optional(__S(1665, __c52, 1)),
          overrides: S.optional(__S(3722, __c116, 10)),
          placementConstraints: S.optional(__S(1857, __c58, 1)),
          placementStrategy: S.optional(__S(1985, __c62, 1)),
          platformVersion: S.optional(S.String),
          propagateTags: S.optional(S.String),
          referenceId: S.optional(S.String),
          startedBy: S.optional(S.String),
          tags: S.optional(__S(993, __c31, 1)),
          taskDefinition: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          volumeConfigurations: S.optional(__S(67, __c2, 3)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RunTaskRequest" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ deleteOnTermination: S.Boolean })).annotate({
        identifier: "TaskManagedEBSVolumeTerminationPolicy",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          encrypted: S.optional(S.Boolean),
          kmsKeyId: S.optional(S.String),
          volumeType: S.optional(S.String),
          sizeInGiB: S.optional(S.Number),
          snapshotId: S.optional(S.String),
          volumeInitializationRate: S.optional(S.Number),
          iops: S.optional(S.Number),
          throughput: S.optional(S.Number),
          tagSpecifications: S.optional(__S(1921, __c60, 1)),
          roleArn: S.String,
          terminationPolicy: S.optional(__S(64, __c2, 0)),
          filesystemType: S.optional(S.String),
        }),
      ).annotate({ identifier: "TaskManagedEBSVolumeConfiguration" });
    case 2:
      return S.suspend(() =>
        S.Struct({ name: S.String, managedEBSVolume: S.optional(__S(65, __c2, 1)) }),
      ).annotate({ identifier: "TaskVolumeConfiguration" });
    case 3:
      return S.Array(__S(66, __c2, 2));
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          containerInstances: __S(4448, __c139, 0),
          enableECSManagedTags: S.optional(S.Boolean),
          enableExecuteCommand: S.optional(S.Boolean),
          group: S.optional(S.String),
          networkConfiguration: S.optional(__S(1665, __c52, 1)),
          overrides: S.optional(__S(3722, __c116, 10)),
          propagateTags: S.optional(S.String),
          referenceId: S.optional(S.String),
          startedBy: S.optional(S.String),
          tags: S.optional(__S(993, __c31, 1)),
          taskDefinition: S.String,
          volumeConfigurations: S.optional(__S(67, __c2, 3)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartTaskRequest" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceDeploymentArn: S.String, stopType: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StopServiceDeploymentRequest" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          task: S.String,
          reason: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StopTaskRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ task: S.optional(__S(3725, __c116, 13)) }).pipe(ns),
      ).annotate({ identifier: "StopTaskResponse" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ cluster: S.optional(S.String), attachments: __S(257, __c8, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "SubmitAttachmentStateChangesRequest" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ acknowledgment: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "SubmitAttachmentStateChangesResponse",
      });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ attachmentArn: S.String, status: S.String })).annotate({
        identifier: "AttachmentStateChange",
      });
    case 1:
      return S.Array(__S(256, __c8, 0));
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          task: S.optional(S.String),
          containerName: S.optional(S.String),
          runtimeId: S.optional(S.String),
          status: S.optional(S.String),
          exitCode: S.optional(S.Number),
          reason: S.optional(S.String),
          networkBindings: S.optional(__S(3745, __c117, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SubmitContainerStateChangeRequest" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          containerName: S.optional(S.String),
          imageDigest: S.optional(S.String),
          runtimeId: S.optional(S.String),
          exitCode: S.optional(S.Number),
          networkBindings: S.optional(__S(3745, __c117, 1)),
          reason: S.optional(S.String),
          status: S.optional(S.String),
        }),
      ).annotate({ identifier: "ContainerStateChange" });
    case 1:
      return S.Array(__S(320, __c10, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          containerName: S.String,
          managedAgentName: S.String,
          status: S.String,
          reason: S.optional(S.String),
        }),
      ).annotate({ identifier: "ManagedAgentStateChange" });
    case 3:
      return S.Array(__S(322, __c10, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          task: S.optional(S.String),
          status: S.optional(S.String),
          reason: S.optional(S.String),
          containers: S.optional(__S(321, __c10, 1)),
          attachments: S.optional(__S(257, __c8, 1)),
          managedAgents: S.optional(__S(323, __c10, 3)),
          pullStartedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          pullStoppedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          executionStoppedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SubmitTaskStateChangeRequest" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String, tags: __S(993, __c31, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "TagResourceResponse" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String, tagKeys: __S(4448, __c139, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          managedScaling: S.optional(__S(1056, __c33, 0)),
          managedTerminationProtection: S.optional(S.String),
          managedDraining: S.optional(S.String),
        }),
      ).annotate({ identifier: "AutoScalingGroupProviderUpdate" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ec2InstanceProfileArn: S.optional(S.String),
          networkConfiguration: S.optional(__S(1058, __c33, 2)),
          storageConfiguration: S.optional(__S(1059, __c33, 3)),
          instanceMetadataTagsPropagation: S.optional(S.Boolean),
          localStorageConfiguration: S.optional(__S(1060, __c33, 4)),
          monitoring: S.optional(S.String),
          instanceRequirements: S.optional(__S(1065, __c33, 9)),
          capacityReservations: S.optional(__S(1066, __c33, 10)),
        }),
      ).annotate({ identifier: "InstanceLaunchTemplateUpdate" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          infrastructureRoleArn: S.String,
          instanceLaunchTemplate: __S(449, __c14, 1),
          propagateTags: S.optional(S.String),
          infrastructureOptimization: S.optional(__S(1068, __c33, 12)),
          autoRepairConfiguration: S.optional(__S(1069, __c33, 13)),
        }),
      ).annotate({ identifier: "UpdateManagedInstancesProviderConfiguration" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          cluster: S.optional(S.String),
          autoScalingGroupProvider: S.optional(__S(448, __c14, 0)),
          managedInstancesProvider: S.optional(__S(450, __c14, 2)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateCapacityProviderRequest" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.String,
          settings: S.optional(__S(1249, __c39, 1)),
          configuration: S.optional(__S(1253, __c39, 5)),
          serviceConnectDefaults: S.optional(__S(1120, __c35, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateClusterRequest" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ cluster: S.String, settings: __S(1249, __c39, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateClusterSettingsRequest" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ cluster: S.optional(S.String), containerInstance: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateContainerAgentRequest" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          containerInstances: __S(4448, __c139, 0),
          status: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateContainerInstancesStateRequest" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          daemonArn: S.String,
          daemonTaskDefinitionArn: S.String,
          capacityProviderArns: __S(4448, __c139, 0),
          deploymentConfiguration: S.optional(__S(1345, __c42, 1)),
          propagateTags: S.optional(S.String),
          enableECSManagedTags: S.optional(S.Boolean),
          enableExecuteCommand: S.optional(S.Boolean),
          critical: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateDaemonRequest" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.String,
          executionRoleArn: S.optional(S.String),
          healthCheckPath: S.optional(S.String),
          primaryContainer: S.optional(__S(1474, __c46, 2)),
          taskRoleArn: S.optional(S.String),
          networkConfiguration: S.optional(__S(1475, __c46, 3)),
          cpu: S.optional(S.String),
          memory: S.optional(S.String),
          cpuArchitecture: S.optional(S.String),
          scalingTarget: S.optional(__S(1476, __c46, 4)),
          taskDefinitionArn: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateExpressGatewayServiceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.optional(S.String),
          cluster: S.optional(S.String),
          serviceName: S.optional(S.String),
          status: S.optional(__S(1477, __c46, 5)),
          targetConfiguration: S.optional(__S(1480, __c46, 8)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "UpdatedExpressGatewayService" });
    case 2:
      return S.suspend(() =>
        S.Struct({ service: S.optional(__S(641, __c20, 1)) }).pipe(ns),
      ).annotate({ identifier: "UpdateExpressGatewayServiceResponse" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ inboundSecurityGroup: S.optional(S.String) })).annotate({
        identifier: "UpdateGatewayNetworkConfiguration",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          networkConfiguration: S.optional(__S(672, __c21, 0)),
          maxAlbCount: S.optional(S.Number),
          webACLArn: S.optional(S.String),
          accessLogs: S.optional(__S(1602, __c50, 2)),
          httpDesync: S.optional(S.String),
          testTrafficRules: S.optional(__S(1604, __c50, 4)),
        }),
      ).annotate({ identifier: "UpdateGatewayAlbConfiguration" });
    case 2:
      return S.Union([/*@__PURE__*/ S.Struct({ hostSharedAlb: __S(673, __c21, 1) })]);
    case 3:
      return S.suspend(() =>
        S.Struct({
          gateway: S.String,
          infrastructureRoleArn: S.optional(S.String),
          deletionProtection: S.optional(S.Boolean),
          configuration: S.optional(__S(674, __c21, 2)),
          propagateTags: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateGatewayRequest" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          service: S.String,
          desiredCount: S.optional(S.Number),
          taskDefinition: S.optional(S.String),
          capacityProviderStrategy: S.optional(__S(1185, __c37, 1)),
          deploymentConfiguration: S.optional(__S(1897, __c59, 9)),
          availabilityZoneRebalancing: S.optional(S.String),
          networkConfiguration: S.optional(__S(1665, __c52, 1)),
          placementConstraints: S.optional(__S(1857, __c58, 1)),
          placementStrategy: S.optional(__S(1985, __c62, 1)),
          platformVersion: S.optional(S.String),
          forceNewDeployment: S.optional(S.Boolean),
          healthCheckGracePeriodSeconds: S.optional(S.Number),
          deploymentController: S.optional(__S(2016, __c63, 0)),
          enableExecuteCommand: S.optional(S.Boolean),
          enableECSManagedTags: S.optional(S.Boolean),
          loadBalancers: S.optional(__S(1698, __c53, 2)),
          propagateTags: S.optional(S.String),
          serviceRegistries: S.optional(__S(1700, __c53, 4)),
          serviceConnectConfiguration: S.optional(__S(1965, __c61, 13)),
          volumeConfigurations: S.optional(__S(1968, __c61, 16)),
          vpcLatticeConfigurations: S.optional(__S(1971, __c61, 19)),
          gatewayConnectors: S.optional(__S(2085, __c65, 5)),
          monitoring: S.optional(__S(2088, __c65, 8)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateServiceRequest" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ cluster: S.String, service: S.String, primaryTaskSet: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateServicePrimaryTaskSetRequest" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.String,
          tasks: __S(4448, __c139, 0),
          protectionEnabled: S.Boolean,
          expiresInMinutes: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateTaskProtectionRequest" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.String,
          service: S.String,
          taskSet: S.String,
          scale: __S(1728, __c54, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateTaskSetRequest" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ gateway: S.String, cluster: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateGatewayWithClusterRequest" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayArn: S.optional(S.String),
          clusterArn: S.optional(S.String),
          status: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "AssociateGatewayWithClusterResponse" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceDeploymentArn: S.String,
          hookId: S.String,
          action: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ContinueServiceDeploymentRequest" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceDeploymentArn: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "ContinueServiceDeploymentResponse" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          infrastructureRoleArn: S.String,
          instanceLaunchTemplate: __S(1067, __c33, 11),
          propagateTags: S.optional(S.String),
          infrastructureOptimization: S.optional(__S(1068, __c33, 12)),
          autoRepairConfiguration: S.optional(__S(1069, __c33, 13)),
        }),
      ).annotate({ identifier: "CreateManagedInstancesProviderConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          cluster: S.optional(S.String),
          autoScalingGroupProvider: S.optional(__S(1057, __c33, 1)),
          managedInstancesProvider: S.optional(__S(960, __c30, 0)),
          tags: S.optional(__S(993, __c31, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateCapacityProviderRequest" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ key: S.optional(S.String), value: S.optional(S.String) }),
      ).annotate({ identifier: "Tag" });
    case 1:
      return S.Array(__S(992, __c31, 0));
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ capacityProvider: S.optional(__S(1071, __c33, 15)) }).pipe(ns),
      ).annotate({ identifier: "CreateCapacityProviderResponse" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          status: S.optional(S.String),
          targetCapacity: S.optional(S.Number),
          minimumScalingStepSize: S.optional(S.Number),
          maximumScalingStepSize: S.optional(S.Number),
          instanceWarmupPeriod: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ManagedScaling" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          autoScalingGroupArn: S.String,
          managedScaling: S.optional(__S(1056, __c33, 0)),
          managedTerminationProtection: S.optional(S.String),
          managedDraining: S.optional(S.String),
        }),
      ).annotate({ identifier: "AutoScalingGroupProvider" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          subnets: S.optional(__S(4448, __c139, 0)),
          securityGroups: S.optional(__S(4448, __c139, 0)),
        }),
      ).annotate({ identifier: "ManagedInstancesNetworkConfiguration" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          storageSizeGiB: S.optional(S.Number),
          volumeType: S.optional(S.String),
          iops: S.optional(S.Number),
          throughputMiBps: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ManagedInstancesStorageConfiguration" });
    case 4:
      return S.suspend(() => S.Struct({ useLocalStorage: S.optional(S.Boolean) })).annotate({
        identifier: "ManagedInstancesLocalStorageConfiguration",
      });
    case 5:
      return S.suspend(() => S.Struct({ min: S.Number, max: S.optional(S.Number) })).annotate({
        identifier: "VCpuCountRangeRequest",
      });
    case 6:
      return S.Array(/*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("item")));
    case 7:
      return S.suspend(() =>
        S.Struct({ min: S.optional(S.Number), max: S.optional(S.Number) }),
      ).annotate({ identifier: "MemoryGiBPerVCpuRequest" });
    case 8:
      return S.Array(/*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.XmlName("item")));
    case 9:
      return S.suspend(() =>
        S.Struct({
          vCpuCount: __S(1061, __c33, 5),
          memoryMiB: __S(1061, __c33, 5),
          cpuManufacturers: S.optional(__S(1062, __c33, 6)).pipe(T.XmlName("CpuManufacturer")),
          memoryGiBPerVCpu: S.optional(__S(1063, __c33, 7)),
          excludedInstanceTypes: S.optional(__S(1064, __c33, 8)).pipe(
            T.XmlName("ExcludedInstanceType"),
          ),
          instanceGenerations: S.optional(__S(1062, __c33, 6)).pipe(
            T.XmlName("InstanceGeneration"),
          ),
          spotMaxPricePercentageOverLowestPrice: S.optional(S.Number),
          onDemandMaxPricePercentageOverLowestPrice: S.optional(S.Number),
          bareMetal: S.optional(S.String),
          burstablePerformance: S.optional(S.String),
          requireHibernateSupport: S.optional(S.Boolean),
          networkInterfaceCount: S.optional(__S(1063, __c33, 7)),
          localStorage: S.optional(S.String),
          localStorageTypes: S.optional(__S(1062, __c33, 6)).pipe(T.XmlName("LocalStorageType")),
          totalLocalStorageGB: S.optional(__S(1063, __c33, 7)),
          baselineEbsBandwidthMbps: S.optional(__S(1063, __c33, 7)),
          acceleratorTypes: S.optional(__S(1062, __c33, 6)).pipe(T.XmlName("AcceleratorType")),
          acceleratorCount: S.optional(__S(1063, __c33, 7)),
          acceleratorManufacturers: S.optional(__S(1062, __c33, 6)).pipe(
            T.XmlName("AcceleratorManufacturer"),
          ),
          acceleratorNames: S.optional(__S(1062, __c33, 6)).pipe(T.XmlName("AcceleratorName")),
          acceleratorTotalMemoryMiB: S.optional(__S(1063, __c33, 7)),
          networkBandwidthGbps: S.optional(__S(1063, __c33, 7)),
          allowedInstanceTypes: S.optional(__S(1064, __c33, 8)).pipe(
            T.XmlName("AllowedInstanceType"),
          ),
          maxSpotPriceAsPercentageOfOptimalOnDemandPrice: S.optional(S.Number),
        }),
      ).annotate({ identifier: "InstanceRequirementsRequest" });
    case 10:
      return S.suspend(() =>
        S.Struct({
          reservationGroupArn: S.optional(S.String),
          reservationPreference: S.optional(S.String),
        }),
      ).annotate({ identifier: "CapacityReservationRequest" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          ec2InstanceProfileArn: S.String,
          networkConfiguration: __S(1058, __c33, 2),
          storageConfiguration: S.optional(__S(1059, __c33, 3)),
          localStorageConfiguration: S.optional(__S(1060, __c33, 4)),
          monitoring: S.optional(S.String),
          capacityOptionType: S.optional(S.String),
          instanceMetadataTagsPropagation: S.optional(S.Boolean),
          instanceRequirements: S.optional(__S(1065, __c33, 9)),
          fipsEnabled: S.optional(S.Boolean),
          capacityReservations: S.optional(__S(1066, __c33, 10)),
          nitroEnclavesEnabled: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "InstanceLaunchTemplate" });
    case 12:
      return S.suspend(() => S.Struct({ scaleInAfter: S.optional(S.Number) })).annotate({
        identifier: "InfrastructureOptimization",
      });
    case 13:
      return S.suspend(() => S.Struct({ actionsStatus: S.optional(S.String) })).annotate({
        identifier: "AutoRepairConfiguration",
      });
    case 14:
      return S.suspend(() =>
        S.Struct({
          infrastructureRoleArn: S.optional(S.String),
          instanceLaunchTemplate: S.optional(__S(1067, __c33, 11)),
          propagateTags: S.optional(S.String),
          infrastructureOptimization: S.optional(__S(1068, __c33, 12)),
          autoRepairConfiguration: S.optional(__S(1069, __c33, 13)),
        }),
      ).annotate({ identifier: "ManagedInstancesProvider" });
    case 15:
      return S.suspend(() =>
        S.Struct({
          capacityProviderArn: S.optional(S.String),
          name: S.optional(S.String),
          cluster: S.optional(S.String),
          status: S.optional(S.String),
          autoScalingGroupProvider: S.optional(__S(1057, __c33, 1)),
          managedInstancesProvider: S.optional(__S(1070, __c33, 14)),
          updateStatus: S.optional(S.String),
          updateStatusReason: S.optional(S.String),
          tags: S.optional(__S(993, __c31, 1)),
          type: S.optional(S.String),
        }),
      ).annotate({ identifier: "CapacityProvider" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clusterName: S.optional(S.String),
          tags: S.optional(__S(993, __c31, 1)),
          settings: S.optional(__S(1249, __c39, 1)),
          configuration: S.optional(__S(1253, __c39, 5)),
          capacityProviders: S.optional(__S(4448, __c139, 0)),
          defaultCapacityProviderStrategy: S.optional(__S(1185, __c37, 1)),
          serviceConnectDefaults: S.optional(__S(1120, __c35, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateClusterRequest" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ namespace: S.String })).annotate({
        identifier: "ClusterServiceConnectDefaultsRequest",
      });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.optional(S.String), value: S.optional(S.String) }),
      ).annotate({ identifier: "KeyValuePair" });
    case 1:
      return S.Array(__S(1152, __c36, 0));
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          capacityProvider: S.String,
          weight: S.optional(S.Number),
          base: S.optional(S.Number),
        }),
      ).annotate({ identifier: "CapacityProviderStrategyItem" });
    case 1:
      return S.Array(__S(1184, __c37, 0));
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          type: S.optional(S.String),
          status: S.optional(S.String),
          details: S.optional(__S(1153, __c36, 1)),
        }),
      ).annotate({ identifier: "Attachment" });
    case 1:
      return S.Array(__S(1216, __c38, 0));
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.optional(S.String), value: S.optional(S.String) }),
      ).annotate({ identifier: "ClusterSetting" });
    case 1:
      return S.Array(__S(1248, __c39, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          cloudWatchLogGroupName: S.optional(S.String),
          cloudWatchEncryptionEnabled: S.optional(S.Boolean),
          s3BucketName: S.optional(S.String),
          s3EncryptionEnabled: S.optional(S.Boolean),
          s3KeyPrefix: S.optional(S.String),
        }),
      ).annotate({ identifier: "ExecuteCommandLogConfiguration" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          kmsKeyId: S.optional(S.String),
          logging: S.optional(S.String),
          logConfiguration: S.optional(__S(1250, __c39, 2)),
        }),
      ).annotate({ identifier: "ExecuteCommandConfiguration" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          kmsKeyId: S.optional(S.String),
          fargateEphemeralStorageKmsKeyId: S.optional(S.String),
        }),
      ).annotate({ identifier: "ManagedStorageConfiguration" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          executeCommandConfiguration: S.optional(__S(1251, __c39, 3)),
          managedStorageConfiguration: S.optional(__S(1252, __c39, 4)),
        }),
      ).annotate({ identifier: "ClusterConfiguration" });
    case 6:
      return S.suspend(() => S.Struct({ namespace: S.optional(S.String) })).annotate({
        identifier: "ClusterServiceConnectDefaults",
      });
    case 7:
      return S.suspend(() =>
        S.Struct({
          clusterArn: S.optional(S.String),
          clusterName: S.optional(S.String),
          configuration: S.optional(__S(1253, __c39, 5)),
          status: S.optional(S.String),
          registeredContainerInstancesCount: S.optional(S.Number),
          runningTasksCount: S.optional(S.Number),
          pendingTasksCount: S.optional(S.Number),
          activeServicesCount: S.optional(S.Number),
          statistics: S.optional(__S(1153, __c36, 1)),
          tags: S.optional(__S(993, __c31, 1)),
          settings: S.optional(__S(1249, __c39, 1)),
          capacityProviders: S.optional(__S(4448, __c139, 0)),
          defaultCapacityProviderStrategy: S.optional(__S(1185, __c37, 1)),
          attachments: S.optional(__S(1217, __c38, 1)),
          attachmentsStatus: S.optional(S.String),
          serviceConnectDefaults: S.optional(__S(1254, __c39, 6)),
        }),
      ).annotate({ identifier: "Cluster" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ cluster: S.optional(__S(1255, __c39, 7)) }).pipe(ns),
      ).annotate({ identifier: "CreateClusterResponse" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          daemonName: S.String,
          clusterArn: S.optional(S.String),
          daemonTaskDefinitionArn: S.String,
          capacityProviderArns: __S(4448, __c139, 0),
          deploymentConfiguration: S.optional(__S(1345, __c42, 1)),
          tags: S.optional(__S(993, __c31, 1)),
          propagateTags: S.optional(S.String),
          enableECSManagedTags: S.optional(S.Boolean),
          enableExecuteCommand: S.optional(S.Boolean),
          clientToken: S.optional(S.String),
          critical: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateDaemonRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          daemonArn: S.optional(S.String),
          status: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          deploymentArn: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "CreateDaemonResponse" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ alarmNames: S.optional(__S(4448, __c139, 0)), enable: S.optional(S.Boolean) }),
      ).annotate({ identifier: "DaemonAlarmConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          drainPercent: S.optional(S.Number),
          alarms: S.optional(__S(1344, __c42, 0)),
          bakeTimeInMinutes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "DaemonDeploymentConfiguration" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          executionRoleArn: S.optional(S.String),
          infrastructureRoleArn: S.String,
          serviceName: S.optional(S.String),
          cluster: S.optional(S.String),
          healthCheckPath: S.optional(S.String),
          primaryContainer: S.optional(__S(1474, __c46, 2)),
          taskRoleArn: S.optional(S.String),
          networkConfiguration: S.optional(__S(1475, __c46, 3)),
          cpu: S.optional(S.String),
          memory: S.optional(S.String),
          cpuArchitecture: S.optional(S.String),
          scalingTarget: S.optional(__S(1476, __c46, 4)),
          tags: S.optional(__S(993, __c31, 1)),
          taskDefinitionArn: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateExpressGatewayServiceRequest" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ name: S.String, valueFrom: S.String })).annotate({
        identifier: "Secret",
      });
    case 1:
      return S.Array(__S(1408, __c44, 0));
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(1480, __c46, 8));
    case 1:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          serviceName: S.optional(S.String),
          serviceArn: S.optional(S.String),
          infrastructureRoleArn: S.optional(S.String),
          status: S.optional(__S(1477, __c46, 5)),
          currentDeployment: S.optional(S.String),
          activeConfigurations: S.optional(__S(1440, __c45, 0)),
          tags: S.optional(__S(993, __c31, 1)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ECSExpressGatewayService" });
    case 2:
      return S.suspend(() =>
        S.Struct({ service: S.optional(__S(1441, __c45, 1)) }).pipe(ns),
      ).annotate({ identifier: "CreateExpressGatewayServiceResponse" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ logGroup: S.String, logStreamPrefix: S.String })).annotate({
        identifier: "ExpressGatewayServiceAwsLogsConfiguration",
      });
    case 1:
      return S.suspend(() => S.Struct({ credentialsParameter: S.optional(S.String) })).annotate({
        identifier: "ExpressGatewayRepositoryCredentials",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          image: S.String,
          containerPort: S.optional(S.Number),
          awsLogsConfiguration: S.optional(__S(1472, __c46, 0)),
          repositoryCredentials: S.optional(__S(1473, __c46, 1)),
          command: S.optional(__S(4448, __c139, 0)),
          environment: S.optional(__S(1153, __c36, 1)),
          secrets: S.optional(__S(1409, __c44, 1)),
        }),
      ).annotate({ identifier: "ExpressGatewayContainer" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          securityGroups: S.optional(__S(4448, __c139, 0)),
          subnets: S.optional(__S(4448, __c139, 0)),
        }),
      ).annotate({ identifier: "ExpressGatewayServiceNetworkConfiguration" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          minTaskCount: S.optional(S.Number),
          maxTaskCount: S.optional(S.Number),
          autoScalingMetric: S.optional(S.String),
          autoScalingTargetValue: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ExpressGatewayScalingTarget" });
    case 5:
      return S.suspend(() =>
        S.Struct({ statusCode: S.optional(S.String), statusReason: S.optional(S.String) }),
      ).annotate({ identifier: "ExpressGatewayServiceStatus" });
    case 6:
      return S.suspend(() => S.Struct({ accessType: S.String, endpoint: S.String })).annotate({
        identifier: "IngressPathSummary",
      });
    case 7:
      return S.Array(__S(1478, __c46, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          serviceRevisionArn: S.optional(S.String),
          executionRoleArn: S.optional(S.String),
          taskRoleArn: S.optional(S.String),
          taskDefinitionArn: S.optional(S.String),
          cpu: S.optional(S.String),
          memory: S.optional(S.String),
          cpuArchitecture: S.optional(S.String),
          networkConfiguration: S.optional(__S(1475, __c46, 3)),
          healthCheckPath: S.optional(S.String),
          primaryContainer: S.optional(__S(1474, __c46, 2)),
          scalingTarget: S.optional(__S(1476, __c46, 4)),
          ingressPaths: S.optional(__S(1479, __c46, 7)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ExpressGatewayServiceConfiguration" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkConfiguration: S.optional(__S(1568, __c49, 0)),
          scheme: S.optional(S.String),
          webACLArn: S.optional(S.String),
          accessLogs: S.optional(__S(1602, __c50, 2)),
          port: S.optional(S.Number),
          protocol: S.optional(S.String),
          maxAlbCount: S.optional(S.Number),
          httpDesync: S.optional(S.String),
          testTrafficRules: S.optional(__S(1604, __c50, 4)),
        }),
      ).annotate({ identifier: "HostSharedAlbConfiguration" });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ hostSharedAlb: __S(1504, __c47, 0) })]);
    case 2:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          infrastructureRoleArn: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          deletionProtection: S.optional(S.Boolean),
          configuration: __S(1505, __c47, 1),
          tags: S.optional(__S(993, __c31, 1)),
          propagateTags: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateGatewayRequest" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gatewayArn: S.optional(S.String),
          name: S.optional(S.String),
          status: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "CreateGatewayResponse" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          inboundSecurityGroup: S.optional(S.String),
          subnets: S.optional(__S(4448, __c139, 0)),
          ipAddressType: S.optional(S.String),
        }),
      ).annotate({ identifier: "GatewayElbNetworkConfiguration" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ bucket: S.String, prefix: S.optional(S.String) })).annotate(
        { identifier: "GatewayElbAccessLogS3Destination" },
      );
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ s3: __S(1600, __c50, 0) })]);
    case 2:
      return S.suspend(() => S.Struct({ destination: S.optional(__S(1601, __c50, 1)) })).annotate({
        identifier: "GatewayElbAccessLogConfiguration",
      });
    case 3:
      return S.suspend(() => S.Struct({ name: S.String, values: __S(4448, __c139, 0) })).annotate({
        identifier: "GatewayTestTrafficHeader",
      });
    case 4:
      return S.suspend(() => S.Struct({ header: S.optional(__S(1603, __c50, 3)) })).annotate({
        identifier: "GatewayAlbTestTrafficRules",
      });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          serviceName: S.String,
          taskDefinition: S.optional(S.String),
          availabilityZoneRebalancing: S.optional(S.String),
          loadBalancers: S.optional(__S(1698, __c53, 2)),
          serviceRegistries: S.optional(__S(1700, __c53, 4)),
          desiredCount: S.optional(S.Number),
          clientToken: S.optional(S.String),
          launchType: S.optional(S.String),
          capacityProviderStrategy: S.optional(__S(1185, __c37, 1)),
          platformVersion: S.optional(S.String),
          role: S.optional(S.String),
          deploymentConfiguration: S.optional(__S(1897, __c59, 9)),
          placementConstraints: S.optional(__S(1857, __c58, 1)),
          placementStrategy: S.optional(__S(1985, __c62, 1)),
          networkConfiguration: S.optional(__S(1665, __c52, 1)),
          healthCheckGracePeriodSeconds: S.optional(S.Number),
          schedulingStrategy: S.optional(S.String),
          deploymentController: S.optional(__S(2016, __c63, 0)),
          tags: S.optional(__S(993, __c31, 1)),
          enableECSManagedTags: S.optional(S.Boolean),
          propagateTags: S.optional(S.String),
          enableExecuteCommand: S.optional(S.Boolean),
          serviceConnectConfiguration: S.optional(__S(1965, __c61, 13)),
          volumeConfigurations: S.optional(__S(1968, __c61, 16)),
          vpcLatticeConfigurations: S.optional(__S(1971, __c61, 19)),
          gatewayConnectors: S.optional(__S(2085, __c65, 5)),
          monitoring: S.optional(__S(2088, __c65, 8)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateServiceRequest" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          subnets: __S(4448, __c139, 0),
          securityGroups: S.optional(__S(4448, __c139, 0)),
          assignPublicIp: S.optional(S.String),
        }),
      ).annotate({ identifier: "AwsVpcConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({ awsvpcConfiguration: S.optional(__S(1664, __c52, 0)) }),
      ).annotate({ identifier: "NetworkConfiguration" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          alternateTargetGroupArn: S.optional(S.String),
          productionListenerRule: S.optional(S.String),
          testListenerRule: S.optional(S.String),
          roleArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "AdvancedConfiguration" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          targetGroupArn: S.optional(S.String),
          loadBalancerName: S.optional(S.String),
          containerName: S.optional(S.String),
          containerPort: S.optional(S.Number),
          advancedConfiguration: S.optional(__S(1696, __c53, 0)),
        }),
      ).annotate({ identifier: "LoadBalancer" });
    case 2:
      return S.Array(__S(1697, __c53, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          registryArn: S.optional(S.String),
          port: S.optional(S.Number),
          containerName: S.optional(S.String),
          containerPort: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ServiceRegistry" });
    case 4:
      return S.Array(__S(1699, __c53, 3));
    case 5:
      return S.suspend(() => S.Struct({ kmsKeyId: S.optional(S.String) })).annotate({
        identifier: "DeploymentEphemeralStorage",
      });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ value: S.optional(S.Number), unit: S.optional(S.String) }),
      ).annotate({ identifier: "Scale" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          taskSetArn: S.optional(S.String),
          serviceArn: S.optional(S.String),
          clusterArn: S.optional(S.String),
          startedBy: S.optional(S.String),
          externalId: S.optional(S.String),
          status: S.optional(S.String),
          taskDefinition: S.optional(S.String),
          computedDesiredCount: S.optional(S.Number),
          pendingCount: S.optional(S.Number),
          runningCount: S.optional(S.Number),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          launchType: S.optional(S.String),
          capacityProviderStrategy: S.optional(__S(1185, __c37, 1)),
          platformVersion: S.optional(S.String),
          platformFamily: S.optional(S.String),
          networkConfiguration: S.optional(__S(1665, __c52, 1)),
          loadBalancers: S.optional(__S(1698, __c53, 2)),
          serviceRegistries: S.optional(__S(1700, __c53, 4)),
          scale: S.optional(__S(1728, __c54, 0)),
          stabilityStatus: S.optional(S.String),
          stabilityStatusAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          tags: S.optional(__S(993, __c31, 1)),
          fargateEphemeralStorage: S.optional(__S(1701, __c53, 5)),
        }),
      ).annotate({ identifier: "TaskSet" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ service: S.optional(__S(2025, __c63, 9)) }).pipe(ns),
      ).annotate({ identifier: "CreateServiceResponse" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
    case 1:
      return S.suspend(() =>
        S.Struct({
          logDriver: S.String,
          options: S.optional(__S(1824, __c57, 0)),
          secretOptions: S.optional(__S(1409, __c44, 1)),
        }),
      ).annotate({ identifier: "LogConfiguration" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ type: S.optional(S.String), expression: S.optional(S.String) }),
      ).annotate({ identifier: "PlacementConstraint" });
    case 1:
      return S.Array(__S(1856, __c58, 0));
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ type: S.String, value: S.Number })).annotate({
        identifier: "ThresholdConfiguration",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          enable: S.Boolean,
          rollback: S.Boolean,
          resetOnHealthyTask: S.optional(S.Boolean),
          thresholdConfiguration: S.optional(__S(1888, __c59, 0)),
        }),
      ).annotate({ identifier: "DeploymentCircuitBreaker" });
    case 2:
      return S.suspend(() =>
        S.Struct({ alarmNames: __S(4448, __c139, 0), rollback: S.Boolean, enable: S.Boolean }),
      ).annotate({ identifier: "DeploymentAlarms" });
    case 3:
      return S.suspend(() =>
        S.Struct({ timeoutInMinutes: S.optional(S.Number), action: S.optional(S.String) }),
      ).annotate({ identifier: "DeploymentLifecycleHookTimeoutConfiguration" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          targetType: S.optional(S.String),
          hookTargetArn: S.optional(S.String),
          roleArn: S.optional(S.String),
          lifecycleStages: S.optional(__S(1792, __c56, 0)),
          hookDetails: S.optional(S.Any),
          timeoutConfiguration: S.optional(__S(1891, __c59, 3)),
        }),
      ).annotate({ identifier: "DeploymentLifecycleHook" });
    case 5:
      return S.Array(__S(1892, __c59, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          stepPercent: S.optional(S.Number),
          stepBakeTimeInMinutes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "LinearConfiguration" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          canaryPercent: S.optional(S.Number),
          canaryBakeTimeInMinutes: S.optional(S.Number),
        }),
      ).annotate({ identifier: "CanaryConfiguration" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          enable: S.Boolean,
          healthyPercent: S.optional(S.Number),
          sourceServiceRevisionCleanup: S.optional(S.String),
        }),
      ).annotate({ identifier: "DeploymentEarlySuccessCriteria" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          deploymentCircuitBreaker: S.optional(__S(1889, __c59, 1)),
          maximumPercent: S.optional(S.Number),
          minimumHealthyPercent: S.optional(S.Number),
          alarms: S.optional(__S(1890, __c59, 2)),
          strategy: S.optional(S.String),
          bakeTimeInMinutes: S.optional(S.Number),
          lifecycleHooks: S.optional(__S(1893, __c59, 5)),
          linearConfiguration: S.optional(__S(1894, __c59, 6)),
          canaryConfiguration: S.optional(__S(1895, __c59, 7)),
          earlySuccessCriteria: S.optional(__S(1896, __c59, 8)),
        }),
      ).annotate({ identifier: "DeploymentConfiguration" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          resourceType: S.String,
          tags: S.optional(__S(993, __c31, 1)),
          propagateTags: S.optional(S.String),
        }),
      ).annotate({ identifier: "EBSTagSpecification" });
    case 1:
      return S.Array(__S(1920, __c60, 0));
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ exact: S.String })).annotate({
        identifier: "ServiceConnectTestTrafficHeaderMatchRules",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ name: S.String, value: S.optional(__S(1952, __c61, 0)) }),
      ).annotate({ identifier: "ServiceConnectTestTrafficHeaderRules" });
    case 2:
      return S.suspend(() => S.Struct({ header: __S(1953, __c61, 1) })).annotate({
        identifier: "ServiceConnectTestTrafficRules",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({
          port: S.Number,
          dnsName: S.optional(S.String),
          testTrafficRules: S.optional(__S(1954, __c61, 2)),
        }),
      ).annotate({ identifier: "ServiceConnectClientAlias" });
    case 4:
      return S.Array(__S(1955, __c61, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          idleTimeoutSeconds: S.optional(S.Number),
          perRequestTimeoutSeconds: S.optional(S.Number),
        }),
      ).annotate({ identifier: "TimeoutConfiguration" });
    case 6:
      return S.suspend(() => S.Struct({ awsPcaAuthorityArn: S.optional(S.String) })).annotate({
        identifier: "ServiceConnectTlsCertificateAuthority",
      });
    case 7:
      return S.suspend(() =>
        S.Struct({
          issuerCertificateAuthority: __S(1958, __c61, 6),
          kmsKey: S.optional(S.String),
          roleArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "ServiceConnectTlsConfiguration" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          portName: S.String,
          discoveryName: S.optional(S.String),
          clientAliases: S.optional(__S(1956, __c61, 4)),
          ingressPortOverride: S.optional(S.Number),
          timeout: S.optional(__S(1957, __c61, 5)),
          tls: S.optional(__S(1959, __c61, 7)),
        }),
      ).annotate({ identifier: "ServiceConnectService" });
    case 9:
      return S.Array(__S(1960, __c61, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({ format: S.String, includeQueryParameters: S.optional(S.String) }),
      ).annotate({ identifier: "ServiceConnectAccessLogConfiguration" });
    case 11:
      return S.Union([/*@__PURE__*/ S.Struct({ logLevel: S.String })]);
    case 12:
      return S.Array(__S(1963, __c61, 11));
    case 13:
      return S.suspend(() =>
        S.Struct({
          enabled: S.Boolean,
          namespace: S.optional(S.String),
          services: S.optional(__S(1961, __c61, 9)),
          logConfiguration: S.optional(__S(1825, __c57, 1)),
          accessLogConfiguration: S.optional(__S(1962, __c61, 10)),
          containerConfigurations: S.optional(__S(1964, __c61, 12)),
        }),
      ).annotate({ identifier: "ServiceConnectConfiguration" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          encrypted: S.optional(S.Boolean),
          kmsKeyId: S.optional(S.String),
          volumeType: S.optional(S.String),
          sizeInGiB: S.optional(S.Number),
          snapshotId: S.optional(S.String),
          volumeInitializationRate: S.optional(S.Number),
          iops: S.optional(S.Number),
          throughput: S.optional(S.Number),
          tagSpecifications: S.optional(__S(1921, __c60, 1)),
          roleArn: S.String,
          filesystemType: S.optional(S.String),
        }),
      ).annotate({ identifier: "ServiceManagedEBSVolumeConfiguration" });
    case 15:
      return S.suspend(() =>
        S.Struct({ name: S.String, managedEBSVolume: S.optional(__S(1966, __c61, 14)) }),
      ).annotate({ identifier: "ServiceVolumeConfiguration" });
    case 16:
      return S.Array(__S(1967, __c61, 15));
    case 17:
      return S.suspend(() =>
        S.Struct({
          alternateTargetGroupArn: S.optional(S.String),
          productionListenerRule: S.optional(S.String),
          testListenerRule: S.optional(S.String),
        }),
      ).annotate({ identifier: "VpcLatticeAdvancedConfiguration" });
    case 18:
      return S.suspend(() =>
        S.Struct({
          roleArn: S.String,
          targetGroupArn: S.String,
          portName: S.String,
          advancedConfiguration: S.optional(__S(1969, __c61, 17)),
        }),
      ).annotate({ identifier: "VpcLatticeConfiguration" });
    case 19:
      return S.Array(__S(1970, __c61, 18));
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ type: S.optional(S.String), field: S.optional(S.String) }),
      ).annotate({ identifier: "PlacementStrategy" });
    case 1:
      return S.Array(__S(1984, __c62, 0));
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ type: S.String })).annotate({
        identifier: "DeploymentController",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({ discoveryName: S.optional(S.String), discoveryArn: S.optional(S.String) }),
      ).annotate({ identifier: "ServiceConnectServiceResource" });
    case 2:
      return S.Array(__S(2017, __c63, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          status: S.optional(S.String),
          taskDefinition: S.optional(S.String),
          desiredCount: S.optional(S.Number),
          pendingCount: S.optional(S.Number),
          runningCount: S.optional(S.Number),
          failedTasks: S.optional(S.Number),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          capacityProviderStrategy: S.optional(__S(1185, __c37, 1)),
          launchType: S.optional(S.String),
          platformVersion: S.optional(S.String),
          platformFamily: S.optional(S.String),
          networkConfiguration: S.optional(__S(1665, __c52, 1)),
          rolloutState: S.optional(S.String),
          rolloutStateReason: S.optional(S.String),
          serviceConnectConfiguration: S.optional(__S(1965, __c61, 13)),
          serviceConnectResources: S.optional(__S(2018, __c63, 2)),
          volumeConfigurations: S.optional(__S(1968, __c61, 16)),
          fargateEphemeralStorage: S.optional(__S(1701, __c53, 5)),
          vpcLatticeConfigurations: S.optional(__S(1971, __c61, 19)),
        }),
      ).annotate({ identifier: "Deployment" });
    case 4:
      return S.Array(__S(2019, __c63, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          id: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          message: S.optional(S.String),
        }),
      ).annotate({ identifier: "ServiceEvent" });
    case 6:
      return S.Array(__S(2021, __c63, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          requestedTaskCount: S.optional(S.Number),
          runningTaskCount: S.optional(S.Number),
          pendingTaskCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ServiceCurrentRevisionSummary" });
    case 8:
      return S.Array(__S(2023, __c63, 7));
    case 9:
      return S.suspend(() =>
        S.Struct({
          serviceArn: S.optional(S.String),
          serviceName: S.optional(S.String),
          clusterArn: S.optional(S.String),
          loadBalancers: S.optional(__S(1698, __c53, 2)),
          serviceRegistries: S.optional(__S(1700, __c53, 4)),
          status: S.optional(S.String),
          desiredCount: S.optional(S.Number),
          runningCount: S.optional(S.Number),
          pendingCount: S.optional(S.Number),
          launchType: S.optional(S.String),
          capacityProviderStrategy: S.optional(__S(1185, __c37, 1)),
          platformVersion: S.optional(S.String),
          platformFamily: S.optional(S.String),
          taskDefinition: S.optional(S.String),
          deploymentConfiguration: S.optional(__S(1897, __c59, 9)),
          taskSets: S.optional(__S(2048, __c64, 0)),
          deployments: S.optional(__S(2020, __c63, 4)),
          roleArn: S.optional(S.String),
          events: S.optional(__S(2022, __c63, 6)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          currentServiceDeployment: S.optional(S.String),
          currentServiceRevisions: S.optional(__S(2024, __c63, 8)),
          placementConstraints: S.optional(__S(1857, __c58, 1)),
          placementStrategy: S.optional(__S(1985, __c62, 1)),
          networkConfiguration: S.optional(__S(1665, __c52, 1)),
          healthCheckGracePeriodSeconds: S.optional(S.Number),
          schedulingStrategy: S.optional(S.String),
          deploymentController: S.optional(__S(2016, __c63, 0)),
          tags: S.optional(__S(993, __c31, 1)),
          createdBy: S.optional(S.String),
          enableECSManagedTags: S.optional(S.Boolean),
          propagateTags: S.optional(S.String),
          enableExecuteCommand: S.optional(S.Boolean),
          availabilityZoneRebalancing: S.optional(S.String),
          resourceManagementType: S.optional(S.String),
        }),
      ).annotate({ identifier: "Service" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(1729, __c54, 1));
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ httpCode: S.optional(S.String), grpcCode: S.optional(S.String) }),
      ).annotate({ identifier: "GatewayConnectorHealthCheckMatcher" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          healthCheckProtocol: S.optional(S.String),
          healthCheckPort: S.optional(S.Number),
          healthCheckPath: S.optional(S.String),
          healthCheckTimeoutSeconds: S.optional(S.Number),
          healthCheckIntervalSeconds: S.optional(S.Number),
          healthyThresholdCount: S.optional(S.Number),
          unhealthyThresholdCount: S.optional(S.Number),
          matcher: S.optional(__S(2080, __c65, 0)),
        }),
      ).annotate({ identifier: "GatewayConnectorHealthCheck" });
    case 2:
      return S.suspend(() => S.Struct({ accessTypes: S.optional(__S(1792, __c56, 0)) })).annotate({
        identifier: "GatewayConnectorFilters",
      });
    case 3:
      return S.suspend(() => S.Struct({ timeoutSeconds: S.optional(S.Number) })).annotate({
        identifier: "GatewayConnectorDeregistrationDelay",
      });
    case 4:
      return S.suspend(() =>
        S.Struct({
          portName: S.String,
          healthCheck: S.optional(__S(2081, __c65, 1)),
          filters: S.optional(__S(2082, __c65, 2)),
          deregistrationDelay: S.optional(__S(2083, __c65, 3)),
        }),
      ).annotate({ identifier: "GatewayConnector" });
    case 5:
      return S.Array(__S(2084, __c65, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({ metricNames: __S(4448, __c139, 0), resolutionSeconds: S.Number }),
      ).annotate({ identifier: "MetricConfiguration" });
    case 7:
      return S.Array(__S(2086, __c65, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ metricConfigurations: S.optional(__S(2087, __c65, 7)) }),
      ).annotate({ identifier: "MonitoringConfiguration" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          service: S.String,
          cluster: S.String,
          externalId: S.optional(S.String),
          taskDefinition: S.String,
          networkConfiguration: S.optional(__S(1665, __c52, 1)),
          loadBalancers: S.optional(__S(1698, __c53, 2)),
          serviceRegistries: S.optional(__S(1700, __c53, 4)),
          launchType: S.optional(S.String),
          capacityProviderStrategy: S.optional(__S(1185, __c37, 1)),
          platformVersion: S.optional(S.String),
          scale: S.optional(__S(1728, __c54, 0)),
          clientToken: S.optional(S.String),
          tags: S.optional(__S(993, __c31, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateTaskSetRequest" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ taskSet: S.optional(__S(1729, __c54, 1)) }).pipe(ns),
      ).annotate({ identifier: "CreateTaskSetResponse" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String, principalArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAccountSettingRequest" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          value: S.optional(S.String),
          principalArn: S.optional(S.String),
          type: S.optional(S.String),
        }),
      ).annotate({ identifier: "Setting" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ setting: S.optional(__S(2208, __c69, 0)) }).pipe(ns),
      ).annotate({ identifier: "DeleteAccountSettingResponse" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ cluster: S.optional(S.String), attributes: __S(2305, __c72, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAttributesRequest" });
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          value: S.optional(S.String),
          targetType: S.optional(S.String),
          targetId: S.optional(S.String),
        }),
      ).annotate({ identifier: "Attribute" });
    case 1:
      return S.Array(__S(2304, __c72, 0));
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ attributes: S.optional(__S(2305, __c72, 1)) }).pipe(ns),
      ).annotate({ identifier: "DeleteAttributesResponse" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ capacityProvider: S.String, cluster: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteCapacityProviderRequest" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ cluster: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteClusterRequest" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ daemonArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDaemonRequest" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          daemonArn: S.optional(S.String),
          status: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          deploymentArn: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DeleteDaemonResponse" });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ daemonTaskDefinition: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteDaemonTaskDefinitionRequest" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ daemonTaskDefinitionArn: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "DeleteDaemonTaskDefinitionResponse" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteExpressGatewayServiceRequest" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ gateway: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteGatewayRequest" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          service: S.String,
          force: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteServiceRequest" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ taskDefinitions: __S(4448, __c139, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteTaskDefinitionsRequest" });
    case 1:
      return S.Array(__S(2772, __c86, 20));
    case 2:
      return S.suspend(() =>
        S.Struct({
          taskDefinitions: S.optional(__S(2657, __c83, 1)),
          failures: S.optional(__S(2817, __c88, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DeleteTaskDefinitionsResponse" });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ value: S.String, type: S.String })).annotate({
        identifier: "EnvironmentFile",
      });
    case 1:
      return S.Array(__S(2688, __c84, 0));
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ credentialsParameter: SensitiveString })).annotate({
        identifier: "RepositoryCredentials",
      });
    case 1:
      return S.Array(S.Number);
    case 2:
      return S.suspend(() =>
        S.Struct({
          enabled: S.Boolean,
          ignoredExitCodes: S.optional(__S(2721, __c85, 1)),
          restartAttemptPeriod: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ContainerRestartPolicy" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          sourceVolume: S.optional(S.String),
          containerPath: S.optional(S.String),
          readOnly: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "MountPoint" });
    case 4:
      return S.Array(__S(2723, __c85, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ add: S.optional(__S(4448, __c139, 0)), drop: S.optional(__S(4448, __c139, 0)) }),
      ).annotate({ identifier: "KernelCapabilities" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          hostPath: S.String,
          containerPath: S.optional(S.String),
          permissions: S.optional(__S(1792, __c56, 0)),
        }),
      ).annotate({ identifier: "Device" });
    case 7:
      return S.Array(__S(2726, __c85, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          containerPath: S.String,
          size: S.Number,
          mountOptions: S.optional(__S(4448, __c139, 0)),
        }),
      ).annotate({ identifier: "Tmpfs" });
    case 9:
      return S.Array(__S(2728, __c85, 8));
    case 10:
      return S.suspend(() => S.Struct({ containerName: S.String, condition: S.String })).annotate({
        identifier: "ContainerDependency",
      });
    case 11:
      return S.Array(__S(2730, __c85, 10));
    case 12:
      return S.suspend(() =>
        S.Struct({ name: S.String, softLimit: S.Number, hardLimit: S.Number }),
      ).annotate({ identifier: "Ulimit" });
    case 13:
      return S.Array(__S(2732, __c85, 12));
    case 14:
      return S.suspend(() =>
        S.Struct({
          command: __S(4448, __c139, 0),
          interval: S.optional(S.Number),
          timeout: S.optional(S.Number),
          retries: S.optional(S.Number),
          startPeriod: S.optional(S.Number),
        }),
      ).annotate({ identifier: "HealthCheck" });
    case 15:
      return S.suspend(() =>
        S.Struct({ namespace: S.optional(S.String), value: S.optional(S.String) }),
      ).annotate({ identifier: "SystemControl" });
    case 16:
      return S.Array(__S(2735, __c85, 15));
    case 17:
      return S.suspend(() =>
        S.Struct({ type: S.String, options: S.optional(__S(1824, __c57, 0)) }),
      ).annotate({ identifier: "FirelensConfiguration" });
    case 18:
      return S.suspend(() => S.Struct({ sourcePath: S.optional(S.String) })).annotate({
        identifier: "HostVolumeProperties",
      });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          containerPort: S.optional(S.Number),
          hostPort: S.optional(S.Number),
          protocol: S.optional(S.String),
          name: S.optional(S.String),
          appProtocol: S.optional(S.String),
          containerPortRange: S.optional(S.String),
        }),
      ).annotate({ identifier: "PortMapping" });
    case 1:
      return S.Array(__S(2752, __c86, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ sourceContainer: S.optional(S.String), readOnly: S.optional(S.Boolean) }),
      ).annotate({ identifier: "VolumeFrom" });
    case 3:
      return S.Array(__S(2754, __c86, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          capabilities: S.optional(__S(2725, __c85, 5)),
          devices: S.optional(__S(2727, __c85, 7)),
          initProcessEnabled: S.optional(S.Boolean),
          sharedMemorySize: S.optional(S.Number),
          tmpfs: S.optional(__S(2729, __c85, 9)),
          maxSwap: S.optional(S.Number),
          swappiness: S.optional(S.Number),
        }),
      ).annotate({ identifier: "LinuxParameters" });
    case 5:
      return S.suspend(() => S.Struct({ hostname: S.String, ipAddress: S.String })).annotate({
        identifier: "HostEntry",
      });
    case 6:
      return S.Array(__S(2757, __c86, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          image: S.optional(S.String),
          repositoryCredentials: S.optional(__S(2720, __c85, 0)),
          cpu: S.optional(S.Number),
          memory: S.optional(S.Number),
          memoryReservation: S.optional(S.Number),
          links: S.optional(__S(4448, __c139, 0)),
          portMappings: S.optional(__S(2753, __c86, 1)),
          essential: S.optional(S.Boolean),
          restartPolicy: S.optional(__S(2722, __c85, 2)),
          entryPoint: S.optional(__S(4448, __c139, 0)),
          command: S.optional(__S(4448, __c139, 0)),
          environment: S.optional(__S(1153, __c36, 1)),
          environmentFiles: S.optional(__S(2689, __c84, 1)),
          mountPoints: S.optional(__S(2724, __c85, 4)),
          volumesFrom: S.optional(__S(2755, __c86, 3)),
          linuxParameters: S.optional(__S(2756, __c86, 4)),
          secrets: S.optional(__S(1409, __c44, 1)),
          dependsOn: S.optional(__S(2731, __c85, 11)),
          startTimeout: S.optional(S.Number),
          stopTimeout: S.optional(S.Number),
          versionConsistency: S.optional(S.String),
          hostname: S.optional(S.String),
          user: S.optional(S.String),
          workingDirectory: S.optional(S.String),
          disableNetworking: S.optional(S.Boolean),
          privileged: S.optional(S.Boolean),
          readonlyRootFilesystem: S.optional(S.Boolean),
          dnsServers: S.optional(__S(4448, __c139, 0)),
          dnsSearchDomains: S.optional(__S(4448, __c139, 0)),
          extraHosts: S.optional(__S(2758, __c86, 6)),
          dockerSecurityOptions: S.optional(__S(4448, __c139, 0)),
          interactive: S.optional(S.Boolean),
          pseudoTerminal: S.optional(S.Boolean),
          dockerLabels: S.optional(__S(1824, __c57, 0)),
          ulimits: S.optional(__S(2733, __c85, 13)),
          logConfiguration: S.optional(__S(1825, __c57, 1)),
          healthCheck: S.optional(__S(2734, __c85, 14)),
          systemControls: S.optional(__S(2736, __c85, 16)),
          resourceRequirements: S.optional(__S(2787, __c87, 3)),
          firelensConfiguration: S.optional(__S(2737, __c85, 17)),
          credentialSpecs: S.optional(__S(4448, __c139, 0)),
        }),
      ).annotate({ identifier: "ContainerDefinition" });
    case 8:
      return S.Array(__S(2759, __c86, 7));
    case 9:
      return S.suspend(() =>
        S.Struct({
          scope: S.optional(S.String),
          autoprovision: S.optional(S.Boolean),
          driver: S.optional(S.String),
          driverOpts: S.optional(__S(1824, __c57, 0)),
          labels: S.optional(__S(1824, __c57, 0)),
        }),
      ).annotate({ identifier: "DockerVolumeConfiguration" });
    case 10:
      return S.suspend(() =>
        S.Struct({ accessPointId: S.optional(S.String), iam: S.optional(S.String) }),
      ).annotate({ identifier: "EFSAuthorizationConfig" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          fileSystemId: S.String,
          rootDirectory: S.optional(S.String),
          transitEncryption: S.optional(S.String),
          transitEncryptionPort: S.optional(S.Number),
          authorizationConfig: S.optional(__S(2762, __c86, 10)),
        }),
      ).annotate({ identifier: "EFSVolumeConfiguration" });
    case 12:
      return S.suspend(() =>
        S.Struct({
          fileSystemArn: S.String,
          rootDirectory: S.optional(S.String),
          transitEncryptionPort: S.optional(S.Number),
          accessPointArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "S3FilesVolumeConfiguration" });
    case 13:
      return S.suspend(() =>
        S.Struct({ credentialsParameter: S.String, domain: S.String }),
      ).annotate({ identifier: "FSxWindowsFileServerAuthorizationConfig" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          fileSystemId: S.String,
          rootDirectory: S.String,
          authorizationConfig: __S(2765, __c86, 13),
        }),
      ).annotate({ identifier: "FSxWindowsFileServerVolumeConfiguration" });
    case 15:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          host: S.optional(__S(2738, __c85, 18)),
          dockerVolumeConfiguration: S.optional(__S(2761, __c86, 9)),
          efsVolumeConfiguration: S.optional(__S(2763, __c86, 11)),
          s3filesVolumeConfiguration: S.optional(__S(2764, __c86, 12)),
          fsxWindowsFileServerVolumeConfiguration: S.optional(__S(2766, __c86, 14)),
          configuredAtLaunch: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "Volume" });
    case 16:
      return S.Array(__S(2767, __c86, 15));
    case 17:
      return S.suspend(() =>
        S.Struct({
          cpuArchitecture: S.optional(S.String),
          operatingSystemFamily: S.optional(S.String),
        }),
      ).annotate({ identifier: "RuntimePlatform" });
    case 18:
      return S.suspend(() =>
        S.Struct({
          type: S.optional(S.String),
          containerName: S.String,
          properties: S.optional(__S(1153, __c36, 1)),
        }),
      ).annotate({ identifier: "ProxyConfiguration" });
    case 19:
      return S.suspend(() =>
        S.Struct({ isolationMode: S.String, attestationPolicy: S.optional(S.String) }),
      ).annotate({ identifier: "TrustedExecutionConfiguration" });
    case 20:
      return S.suspend(() =>
        S.Struct({
          taskDefinitionArn: S.optional(S.String),
          containerDefinitions: S.optional(__S(2760, __c86, 8)),
          family: S.optional(S.String),
          taskRoleArn: S.optional(S.String),
          executionRoleArn: S.optional(S.String),
          networkMode: S.optional(S.String),
          revision: S.optional(S.Number),
          volumes: S.optional(__S(2768, __c86, 16)),
          status: S.optional(S.String),
          requiresAttributes: S.optional(__S(2305, __c72, 1)),
          placementConstraints: S.optional(__S(1857, __c58, 1)),
          compatibilities: S.optional(__S(1792, __c56, 0)),
          runtimePlatform: S.optional(__S(2769, __c86, 17)),
          requiresCompatibilities: S.optional(__S(1792, __c56, 0)),
          cpu: S.optional(S.String),
          memory: S.optional(S.String),
          inferenceAccelerators: S.optional(__S(2789, __c87, 5)),
          pidMode: S.optional(S.String),
          ipcMode: S.optional(S.String),
          proxyConfiguration: S.optional(__S(2770, __c86, 18)),
          registeredAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          deregisteredAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          deleteRequestedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          registeredBy: S.optional(S.String),
          ephemeralStorage: S.optional(__S(2790, __c87, 6)),
          enableFaultInjection: S.optional(S.Boolean),
          trustedExecutionConfiguration: S.optional(__S(2771, __c86, 19)),
        }),
      ).annotate({ identifier: "TaskDefinition" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ memory: S.Number, maxComputePercent: S.optional(S.Number) }),
      ).annotate({ identifier: "NvidiaMpsAllocation" });
    case 1:
      return S.Union([/*@__PURE__*/ S.Struct({ nvidiaMps: __S(2784, __c87, 0) })]);
    case 2:
      return S.suspend(() =>
        S.Struct({
          value: S.optional(S.String),
          type: S.String,
          sharingStrategy: S.optional(__S(2785, __c87, 1)),
        }),
      ).annotate({ identifier: "ResourceRequirement" });
    case 3:
      return S.Array(__S(2786, __c87, 2));
    case 4:
      return S.suspend(() => S.Struct({ deviceName: S.String, deviceType: S.String })).annotate({
        identifier: "InferenceAccelerator",
      });
    case 5:
      return S.Array(__S(2788, __c87, 4));
    case 6:
      return S.suspend(() => S.Struct({ sizeInGiB: S.Number })).annotate({
        identifier: "EphemeralStorage",
      });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          reason: S.optional(S.String),
          detail: S.optional(S.String),
        }),
      ).annotate({ identifier: "Failure" });
    case 1:
      return S.Array(__S(2816, __c88, 0));
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.String,
          service: S.String,
          taskSet: S.String,
          force: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteTaskSetRequest" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          containerInstance: S.String,
          force: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeregisterContainerInstanceRequest" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          agentVersion: S.optional(S.String),
          agentHash: S.optional(S.String),
          dockerVersion: S.optional(S.String),
        }),
      ).annotate({ identifier: "VersionInfo" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          type: S.optional(S.String),
          doubleValue: S.optional(S.Number),
          longValue: S.optional(S.Number),
          integerValue: S.optional(S.Number),
          stringSetValue: S.optional(__S(4448, __c139, 0)),
        }),
      ).annotate({ identifier: "Resource" });
    case 2:
      return S.Array(__S(2913, __c91, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          type: S.optional(S.String),
          status: S.optional(S.String),
          statusReason: S.optional(S.String),
          lastUpdated: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          lastStatusChange: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "InstanceHealthCheckResult" });
    case 4:
      return S.Array(__S(2915, __c91, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ overallStatus: S.optional(S.String), details: S.optional(__S(2916, __c91, 4)) }),
      ).annotate({ identifier: "ContainerInstanceHealthStatus" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          gpuId: S.optional(S.String),
          sharingMode: S.optional(S.String),
          totalMemoryInMiB: S.optional(S.Number),
          remainingMemoryInMiB: S.optional(S.Number),
          containerCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "GpuDevice" });
    case 7:
      return S.Array(__S(2918, __c91, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({
          containerInstanceArn: S.optional(S.String),
          ec2InstanceId: S.optional(S.String),
          capacityProviderName: S.optional(S.String),
          version: S.optional(S.Number),
          versionInfo: S.optional(__S(2912, __c91, 0)),
          remainingResources: S.optional(__S(2914, __c91, 2)),
          registeredResources: S.optional(__S(2914, __c91, 2)),
          status: S.optional(S.String),
          statusReason: S.optional(S.String),
          agentConnected: S.optional(S.Boolean),
          runningTasksCount: S.optional(S.Number),
          pendingTasksCount: S.optional(S.Number),
          agentUpdateStatus: S.optional(S.String),
          attributes: S.optional(__S(2305, __c72, 1)),
          registeredAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          attachments: S.optional(__S(1217, __c38, 1)),
          tags: S.optional(__S(993, __c31, 1)),
          healthStatus: S.optional(__S(2917, __c91, 5)),
          gpuDevices: S.optional(__S(2919, __c91, 7)),
        }),
      ).annotate({ identifier: "ContainerInstance" });
  }
}
function __c92(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ containerInstance: S.optional(__S(2920, __c91, 8)) }).pipe(ns),
      ).annotate({ identifier: "DeregisterContainerInstanceResponse" });
  }
}
function __c93(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ taskDefinition: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeregisterTaskDefinitionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ taskDefinition: S.optional(__S(2772, __c86, 20)) }).pipe(ns),
      ).annotate({ identifier: "DeregisterTaskDefinitionResponse" });
  }
}
function __c94(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          capacityProviders: S.optional(__S(4448, __c139, 0)),
          cluster: S.optional(S.String),
          include: S.optional(__S(1792, __c56, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeCapacityProvidersRequest" });
    case 1:
      return S.Array(__S(1071, __c33, 15));
    case 2:
      return S.suspend(() =>
        S.Struct({
          capacityProviders: S.optional(__S(3009, __c94, 1)),
          failures: S.optional(__S(2817, __c88, 1)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeCapacityProvidersResponse" });
  }
}
function __c95(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clusters: S.optional(__S(4448, __c139, 0)),
          include: S.optional(__S(1792, __c56, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeClustersRequest" });
    case 1:
      return S.Array(__S(1255, __c39, 7));
    case 2:
      return S.suspend(() =>
        S.Struct({
          clusters: S.optional(__S(3041, __c95, 1)),
          failures: S.optional(__S(2817, __c88, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeClustersResponse" });
  }
}
function __c96(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          containerInstances: __S(4448, __c139, 0),
          include: S.optional(__S(1792, __c56, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeContainerInstancesRequest" });
  }
}
function __c97(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(2920, __c91, 8));
    case 1:
      return S.suspend(() =>
        S.Struct({
          containerInstances: S.optional(__S(3104, __c97, 0)),
          failures: S.optional(__S(2817, __c88, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeContainerInstancesResponse" });
  }
}
function __c98(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ daemonArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeDaemonRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          runningCount: S.optional(S.Number),
          withoutDaemonCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "DaemonCapacityProvider" });
    case 2:
      return S.Array(__S(3137, __c98, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          capacityProviders: S.optional(__S(3138, __c98, 2)),
          totalRunningCount: S.optional(S.Number),
          totalWithoutDaemonCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "DaemonRevisionDetail" });
    case 4:
      return S.Array(__S(3139, __c98, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          daemonArn: S.optional(S.String),
          clusterArn: S.optional(S.String),
          status: S.optional(S.String),
          currentRevisions: S.optional(__S(3140, __c98, 4)),
          deploymentArn: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "DaemonDetail" });
    case 6:
      return S.suspend(() =>
        S.Struct({ daemon: S.optional(__S(3141, __c98, 5)) }).pipe(ns),
      ).annotate({ identifier: "DescribeDaemonResponse" });
  }
}
function __c99(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ daemonDeploymentArns: __S(4448, __c139, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeDaemonDeploymentsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          runningInstanceCount: S.optional(S.Number),
          withoutDaemonInstanceCount: S.optional(S.Number),
          drainingInstanceCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "DaemonDeploymentCapacityProvider" });
    case 2:
      return S.Array(__S(3169, __c99, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          capacityProviders: S.optional(__S(3170, __c99, 2)),
          totalRunningInstanceCount: S.optional(S.Number),
          totalWithoutDaemonInstanceCount: S.optional(S.Number),
          totalDrainingInstanceCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "DaemonDeploymentRevisionDetail" });
    case 4:
      return S.Array(__S(3171, __c99, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          failureCount: S.optional(S.Number),
          status: S.optional(S.String),
          threshold: S.optional(S.Number),
        }),
      ).annotate({ identifier: "DaemonCircuitBreaker" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          reason: S.optional(S.String),
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          rollbackTargetDaemonRevisionArn: S.optional(S.String),
          rollbackCapacityProviders: S.optional(__S(4448, __c139, 0)),
        }),
      ).annotate({ identifier: "DaemonRollback" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          daemonDeploymentArn: S.optional(S.String),
          clusterArn: S.optional(S.String),
          status: S.optional(S.String),
          statusReason: S.optional(S.String),
          targetDaemonRevision: S.optional(__S(3171, __c99, 3)),
          sourceDaemonRevisions: S.optional(__S(3172, __c99, 4)),
          circuitBreaker: S.optional(__S(3173, __c99, 5)),
          alarms: S.optional(__S(3200, __c100, 0)),
          rollback: S.optional(__S(3174, __c99, 6)),
          deploymentConfiguration: S.optional(__S(1345, __c42, 1)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          stoppedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          finishedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "DaemonDeployment" });
    case 8:
      return S.Array(__S(3175, __c99, 7));
    case 9:
      return S.suspend(() =>
        S.Struct({
          failures: S.optional(__S(2817, __c88, 1)),
          daemonDeployments: S.optional(__S(3176, __c99, 8)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDaemonDeploymentsResponse" });
  }
}
function __c100(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          status: S.optional(S.String),
          alarmNames: S.optional(__S(4448, __c139, 0)),
          triggeredAlarmNames: S.optional(__S(4448, __c139, 0)),
        }),
      ).annotate({ identifier: "DaemonDeploymentAlarms" });
  }
}
function __c101(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ daemonRevisionArns: __S(4448, __c139, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeDaemonRevisionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          daemonRevisionArn: S.optional(S.String),
          clusterArn: S.optional(S.String),
          daemonArn: S.optional(S.String),
          daemonTaskDefinitionArn: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          containerImages: S.optional(__S(3265, __c102, 1)),
          propagateTags: S.optional(S.String),
          enableECSManagedTags: S.optional(S.Boolean),
          enableExecuteCommand: S.optional(S.Boolean),
          critical: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "DaemonRevision" });
    case 2:
      return S.Array(__S(3233, __c101, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          daemonRevisions: S.optional(__S(3234, __c101, 2)),
          failures: S.optional(__S(2817, __c88, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeDaemonRevisionsResponse" });
  }
}
function __c102(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          containerName: S.optional(S.String),
          imageDigest: S.optional(S.String),
          image: S.optional(S.String),
        }),
      ).annotate({ identifier: "DaemonContainerImage" });
    case 1:
      return S.Array(__S(3264, __c102, 0));
  }
}
function __c103(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ daemonTaskDefinition: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeDaemonTaskDefinitionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          daemonTaskDefinitionArn: S.optional(S.String),
          family: S.optional(S.String),
          revision: S.optional(S.Number),
          taskRoleArn: S.optional(S.String),
          executionRoleArn: S.optional(S.String),
          containerDefinitions: S.optional(__S(3330, __c104, 2)),
          volumes: S.optional(__S(3333, __c104, 5)),
          cpu: S.optional(S.String),
          memory: S.optional(S.String),
          status: S.optional(S.String),
          registeredAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          deleteRequestedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          registeredBy: S.optional(S.String),
          pidMode: S.optional(S.String),
          ipcMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "DaemonTaskDefinition" });
    case 2:
      return S.suspend(() =>
        S.Struct({ daemonTaskDefinition: S.optional(__S(3297, __c103, 1)) }).pipe(ns),
      ).annotate({ identifier: "DescribeDaemonTaskDefinitionResponse" });
  }
}
function __c104(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          capabilities: S.optional(__S(2725, __c85, 5)),
          devices: S.optional(__S(2727, __c85, 7)),
          initProcessEnabled: S.optional(S.Boolean),
          tmpfs: S.optional(__S(2729, __c85, 9)),
        }),
      ).annotate({ identifier: "DaemonLinuxParameters" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          image: S.String,
          memory: S.optional(S.Number),
          memoryReservation: S.optional(S.Number),
          repositoryCredentials: S.optional(__S(2720, __c85, 0)),
          healthCheck: S.optional(__S(2734, __c85, 14)),
          cpu: S.optional(S.Number),
          essential: S.optional(S.Boolean),
          entryPoint: S.optional(__S(4448, __c139, 0)),
          command: S.optional(__S(4448, __c139, 0)),
          workingDirectory: S.optional(S.String),
          environmentFiles: S.optional(__S(2689, __c84, 1)),
          environment: S.optional(__S(1153, __c36, 1)),
          secrets: S.optional(__S(1409, __c44, 1)),
          readonlyRootFilesystem: S.optional(S.Boolean),
          mountPoints: S.optional(__S(2724, __c85, 4)),
          logConfiguration: S.optional(__S(1825, __c57, 1)),
          firelensConfiguration: S.optional(__S(2737, __c85, 17)),
          privileged: S.optional(S.Boolean),
          user: S.optional(S.String),
          ulimits: S.optional(__S(2733, __c85, 13)),
          linuxParameters: S.optional(__S(3328, __c104, 0)),
          dependsOn: S.optional(__S(2731, __c85, 11)),
          startTimeout: S.optional(S.Number),
          stopTimeout: S.optional(S.Number),
          systemControls: S.optional(__S(2736, __c85, 16)),
          interactive: S.optional(S.Boolean),
          pseudoTerminal: S.optional(S.Boolean),
          restartPolicy: S.optional(__S(2722, __c85, 2)),
        }),
      ).annotate({ identifier: "DaemonContainerDefinition" });
    case 2:
      return S.Array(__S(3329, __c104, 1));
    case 3:
      return S.suspend(() => S.Struct({ driver: S.String })).annotate({
        identifier: "LogDriverVolumeConfiguration",
      });
    case 4:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          host: S.optional(__S(2738, __c85, 18)),
          logDriverVolumeConfiguration: S.optional(__S(3331, __c104, 3)),
        }),
      ).annotate({ identifier: "DaemonVolume" });
    case 5:
      return S.Array(__S(3332, __c104, 4));
  }
}
function __c105(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceArn: S.String, include: S.optional(__S(1792, __c56, 0)) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeExpressGatewayServiceRequest" });
  }
}
function __c106(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ gateway: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeGatewayRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          operation: S.optional(S.String),
          code: S.optional(S.String),
          message: S.optional(S.String),
        }),
      ).annotate({ identifier: "GatewayOperationError" });
    case 2:
      return S.Array(__S(3393, __c106, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ arn: S.optional(S.String), errors: S.optional(__S(3394, __c106, 2)) }),
      ).annotate({ identifier: "GatewayResourceFailure" });
    case 4:
      return S.Array(__S(3395, __c106, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          networkConfiguration: S.optional(__S(1568, __c49, 0)),
          scheme: S.optional(S.String),
          accessLogs: S.optional(__S(1602, __c50, 2)),
          webACLArn: S.optional(S.String),
          port: S.optional(S.Number),
          protocol: S.optional(S.String),
          maxAlbCount: S.optional(S.Number),
          currentAlbCount: S.optional(S.Number),
          httpDesync: S.optional(S.String),
          testTrafficRules: S.optional(__S(1604, __c50, 4)),
        }),
      ).annotate({ identifier: "DescribeGatewayAlbConfiguration" });
    case 6:
      return S.Union([/*@__PURE__*/ S.Struct({ hostSharedAlb: __S(3397, __c106, 5) })]);
    case 7:
      return S.suspend(() =>
        S.Struct({
          gatewayArn: S.optional(S.String),
          name: S.optional(S.String),
          status: S.optional(S.String),
          statusReason: S.optional(S.String),
          failures: S.optional(__S(3396, __c106, 4)),
          infrastructureRoleArn: S.optional(S.String),
          deletionProtection: S.optional(S.Boolean),
          configuration: S.optional(__S(3398, __c106, 6)),
          accessType: S.optional(S.String),
          propagateTags: S.optional(S.String),
          tags: S.optional(__S(993, __c31, 1)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "Gateway" });
    case 8:
      return S.suspend(() =>
        S.Struct({ gateway: S.optional(__S(3399, __c106, 7)) }).pipe(ns),
      ).annotate({ identifier: "DescribeGatewayResponse" });
  }
}
function __c107(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gateway: S.String,
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeGatewayResourcesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          loadBalancerArn: S.optional(S.String),
          listenerArn: S.optional(S.String),
          securityGroup: S.optional(S.String),
          gatewayRouteArns: S.optional(__S(4448, __c139, 0)),
        }),
      ).annotate({ identifier: "ElbGatewayResources" });
    case 2:
      return S.Array(__S(3425, __c107, 1));
    case 3:
      return S.Union([/*@__PURE__*/ S.Struct({ hostSharedAlb: __S(3426, __c107, 2) })]);
    case 4:
      return S.suspend(() =>
        S.Struct({ gatewayArn: S.optional(S.String), resources: S.optional(__S(3427, __c107, 3)) }),
      ).annotate({ identifier: "GatewayResources" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          gatewayResources: S.optional(__S(3428, __c107, 4)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeGatewayResourcesResponse" });
  }
}
function __c108(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ gatewayRouteArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeGatewayRouteRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ arn: S.optional(S.String), ruleArns: S.optional(__S(4448, __c139, 0)) }),
      ).annotate({ identifier: "GatewayRouteLoadBalancerSecurityGroup" });
    case 2:
      return S.Array(__S(3457, __c108, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          acmCertificateArn: S.optional(S.String),
          loadBalancerArn: S.optional(S.String),
          listenerArn: S.optional(S.String),
          listenerRuleArn: S.optional(S.String),
          testListenerRuleArns: S.optional(__S(4448, __c139, 0)),
          loadBalancerSecurityGroups: S.optional(__S(3458, __c108, 2)),
          serviceSecurityGroupArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "GatewayRouteAlbResources" });
    case 4:
      return S.Array(__S(3459, __c108, 3));
    case 5:
      return S.Union([/*@__PURE__*/ S.Struct({ hostSharedAlb: __S(3460, __c108, 4) })]);
    case 6:
      return S.suspend(() =>
        S.Struct({
          gatewayRouteArn: S.optional(S.String),
          serviceArn: S.optional(S.String),
          serviceContainerPortName: S.optional(S.String),
          status: S.optional(S.String),
          serviceUrl: S.optional(S.String),
          resources: S.optional(__S(3461, __c108, 5)),
        }),
      ).annotate({ identifier: "GatewayRoute" });
    case 7:
      return S.suspend(() =>
        S.Struct({ gatewayRoute: S.optional(__S(3462, __c108, 6)) }).pipe(ns),
      ).annotate({ identifier: "DescribeGatewayRouteResponse" });
  }
}
function __c109(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceDeploymentArns: __S(4448, __c139, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeServiceDeploymentsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          requestedTaskCount: S.optional(S.Number),
          runningTaskCount: S.optional(S.Number),
          pendingTaskCount: S.optional(S.Number),
          requestedTestTrafficWeight: S.optional(S.Number),
          requestedProductionTrafficWeight: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ServiceRevisionSummary" });
    case 2:
      return S.Array(__S(3489, __c109, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          hookId: S.optional(S.String),
          targetType: S.optional(S.String),
          targetArn: S.optional(S.String),
          status: S.optional(S.String),
          expiresAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          timeoutAction: S.optional(S.String),
        }),
      ).annotate({ identifier: "DeploymentLifecycleHookDetail" });
    case 4:
      return S.Array(__S(3491, __c109, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          reason: S.optional(S.String),
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          serviceRevisionArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "Rollback" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          status: S.optional(S.String),
          failureCount: S.optional(S.Number),
          threshold: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ServiceDeploymentCircuitBreaker" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          serviceDeploymentArn: S.optional(S.String),
          serviceArn: S.optional(S.String),
          clusterArn: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          finishedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          stoppedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          sourceServiceRevisions: S.optional(__S(3490, __c109, 2)),
          targetServiceRevision: S.optional(__S(3489, __c109, 1)),
          status: S.optional(S.String),
          statusReason: S.optional(S.String),
          lifecycleStage: S.optional(S.String),
          lifecycleHookDetails: S.optional(__S(3492, __c109, 4)),
          deploymentConfiguration: S.optional(__S(1897, __c59, 9)),
          rollback: S.optional(__S(3493, __c109, 5)),
          deploymentCircuitBreaker: S.optional(__S(3494, __c109, 6)),
          alarms: S.optional(__S(3200, __c100, 0)),
        }),
      ).annotate({ identifier: "ServiceDeployment" });
    case 8:
      return S.Array(__S(3495, __c109, 7));
    case 9:
      return S.suspend(() =>
        S.Struct({
          serviceDeployments: S.optional(__S(3496, __c109, 8)),
          failures: S.optional(__S(2817, __c88, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeServiceDeploymentsResponse" });
  }
}
function __c110(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ serviceRevisionArns: __S(4448, __c139, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeServiceRevisionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          targetGroupArn: S.optional(S.String),
          productionListenerRule: S.optional(S.String),
        }),
      ).annotate({ identifier: "ServiceRevisionLoadBalancer" });
    case 2:
      return S.Array(__S(3521, __c110, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          loadBalancers: S.optional(__S(3522, __c110, 2)),
          vpcLatticeConfigurations: S.optional(__S(3522, __c110, 2)),
        }),
      ).annotate({ identifier: "ResolvedConfiguration" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          status: S.String,
          statusReason: S.optional(S.String),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          scheme: S.String,
          subnetIds: S.optional(__S(4448, __c139, 0)),
          securityGroupIds: S.optional(__S(4448, __c139, 0)),
        }),
      ).annotate({ identifier: "ManagedLoadBalancer" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          status: S.String,
          statusReason: S.optional(S.String),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "ManagedSecurityGroup" });
    case 6:
      return S.Array(__S(3525, __c110, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          status: S.String,
          statusReason: S.optional(S.String),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          domainName: S.String,
        }),
      ).annotate({ identifier: "ManagedCertificate" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          status: S.String,
          statusReason: S.optional(S.String),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          healthCheckPath: S.String,
          healthCheckPort: S.Number,
          port: S.Number,
        }),
      ).annotate({ identifier: "ManagedTargetGroup" });
    case 9:
      return S.Array(__S(3528, __c110, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({
          accessType: S.String,
          endpoint: S.String,
          loadBalancer: S.optional(__S(3524, __c110, 4)),
          loadBalancerSecurityGroups: S.optional(__S(3526, __c110, 6)),
          certificate: S.optional(__S(3527, __c110, 7)),
          listener: S.optional(__S(3525, __c110, 5)),
          rule: S.optional(__S(3525, __c110, 5)),
          targetGroups: S.optional(__S(3529, __c110, 9)),
        }),
      ).annotate({ identifier: "ManagedIngressPath" });
    case 11:
      return S.Array(__S(3530, __c110, 10));
    case 12:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          status: S.String,
          statusReason: S.optional(S.String),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          minCapacity: S.Number,
          maxCapacity: S.Number,
        }),
      ).annotate({ identifier: "ManagedScalableTarget" });
    case 13:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          status: S.String,
          statusReason: S.optional(S.String),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          policyType: S.String,
          targetValue: S.Number,
          metric: S.String,
        }),
      ).annotate({ identifier: "ManagedApplicationAutoScalingPolicy" });
    case 14:
      return S.Array(__S(3533, __c110, 13));
    case 15:
      return S.suspend(() =>
        S.Struct({
          scalableTarget: S.optional(__S(3532, __c110, 12)),
          applicationAutoScalingPolicies: S.optional(__S(3534, __c110, 14)),
        }),
      ).annotate({ identifier: "ManagedAutoScaling" });
    case 16:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          status: S.String,
          statusReason: S.optional(S.String),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          logGroupName: S.String,
        }),
      ).annotate({ identifier: "ManagedLogGroup" });
    case 17:
      return S.Array(__S(3536, __c110, 16));
    case 18:
      return S.suspend(() =>
        S.Struct({
          acmCertificateArn: S.optional(S.String),
          loadBalancerArn: S.optional(S.String),
          loadBalancerSecurityGroupArns: S.optional(__S(4448, __c139, 0)),
          listenerArn: S.optional(S.String),
          listenerRuleArn: S.optional(S.String),
          testListenerRuleArn: S.optional(S.String),
          targetGroupArn: S.optional(S.String),
          alternateTargetGroupArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "GatewayConnectionAlbResources" });
    case 19:
      return S.Array(__S(3538, __c110, 18));
    case 20:
      return S.Union([/*@__PURE__*/ S.Struct({ hostSharedAlb: __S(3539, __c110, 19) })]);
    case 21:
      return S.suspend(() =>
        S.Struct({
          gatewayArn: S.optional(S.String),
          gatewayRouteArn: S.optional(S.String),
          portName: S.optional(S.String),
          serviceUrl: S.optional(S.String),
          accessType: S.optional(S.String),
          status: S.optional(S.String),
          resources: S.optional(__S(3540, __c110, 20)),
        }),
      ).annotate({ identifier: "GatewayConnection" });
    case 22:
      return S.Array(__S(3541, __c110, 21));
    case 23:
      return S.suspend(() =>
        S.Struct({
          ingressPaths: S.optional(__S(3531, __c110, 11)),
          autoScaling: S.optional(__S(3535, __c110, 15)),
          metricAlarms: S.optional(__S(3526, __c110, 6)),
          serviceSecurityGroups: S.optional(__S(3526, __c110, 6)),
          logGroups: S.optional(__S(3537, __c110, 17)),
          gatewayConnections: S.optional(__S(3542, __c110, 22)),
        }),
      ).annotate({ identifier: "ECSManagedResources" });
    case 24:
      return S.suspend(() => S.Struct({ cpuArchitecture: S.optional(S.String) })).annotate({
        identifier: "RuntimePlatformOverride",
      });
    case 25:
      return S.suspend(() =>
        S.Struct({ runtimePlatform: S.optional(__S(3544, __c110, 24)) }),
      ).annotate({ identifier: "ServiceRevisionOverrides" });
    case 26:
      return S.suspend(() =>
        S.Struct({
          serviceRevisionArn: S.optional(S.String),
          serviceArn: S.optional(S.String),
          clusterArn: S.optional(S.String),
          taskDefinition: S.optional(S.String),
          capacityProviderStrategy: S.optional(__S(1185, __c37, 1)),
          launchType: S.optional(S.String),
          platformVersion: S.optional(S.String),
          platformFamily: S.optional(S.String),
          loadBalancers: S.optional(__S(1698, __c53, 2)),
          serviceRegistries: S.optional(__S(1700, __c53, 4)),
          networkConfiguration: S.optional(__S(1665, __c52, 1)),
          containerImages: S.optional(__S(3265, __c102, 1)),
          guardDutyEnabled: S.optional(S.Boolean),
          serviceConnectConfiguration: S.optional(__S(1965, __c61, 13)),
          volumeConfigurations: S.optional(__S(1968, __c61, 16)),
          fargateEphemeralStorage: S.optional(__S(1701, __c53, 5)),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          vpcLatticeConfigurations: S.optional(__S(1971, __c61, 19)),
          resolvedConfiguration: S.optional(__S(3523, __c110, 3)),
          ecsManagedResources: S.optional(__S(3543, __c110, 23)),
          overrides: S.optional(__S(3545, __c110, 25)),
          gatewayConnectors: S.optional(__S(2085, __c65, 5)),
          monitoring: S.optional(__S(2088, __c65, 8)),
        }),
      ).annotate({ identifier: "ServiceRevision" });
    case 27:
      return S.Array(__S(3546, __c110, 26));
    case 28:
      return S.suspend(() =>
        S.Struct({
          serviceRevisions: S.optional(__S(3547, __c110, 27)),
          failures: S.optional(__S(2817, __c88, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeServiceRevisionsResponse" });
  }
}
function __c111(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          services: __S(4448, __c139, 0),
          include: S.optional(__S(1792, __c56, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeServicesRequest" });
    case 1:
      return S.Array(__S(2025, __c63, 9));
    case 2:
      return S.suspend(() =>
        S.Struct({
          services: S.optional(__S(3553, __c111, 1)),
          failures: S.optional(__S(2817, __c88, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeServicesResponse" });
  }
}
function __c112(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ taskDefinition: S.String, include: S.optional(__S(1792, __c56, 0)) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeTaskDefinitionRequest" });
  }
}
function __c113(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          taskDefinition: S.optional(__S(2772, __c86, 20)),
          tags: S.optional(__S(993, __c31, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeTaskDefinitionResponse" });
  }
}
function __c114(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          tasks: __S(4448, __c139, 0),
          include: S.optional(__S(1792, __c56, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeTasksRequest" });
  }
}
function __c115(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(3725, __c116, 13));
    case 1:
      return S.suspend(() =>
        S.Struct({
          tasks: S.optional(__S(3680, __c115, 0)),
          failures: S.optional(__S(2817, __c88, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeTasksResponse" });
  }
}
function __c116(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          attachmentId: S.optional(S.String),
          privateIpv4Address: S.optional(S.String),
          ipv6Address: S.optional(S.String),
        }),
      ).annotate({ identifier: "NetworkInterface" });
    case 1:
      return S.Array(__S(3712, __c116, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          lastStartedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          name: S.optional(S.String),
          reason: S.optional(S.String),
          lastStatus: S.optional(S.String),
        }),
      ).annotate({ identifier: "ManagedAgent" });
    case 3:
      return S.Array(__S(3714, __c116, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          containerArn: S.optional(S.String),
          taskArn: S.optional(S.String),
          name: S.optional(S.String),
          image: S.optional(S.String),
          imageDigest: S.optional(S.String),
          runtimeId: S.optional(S.String),
          lastStatus: S.optional(S.String),
          exitCode: S.optional(S.Number),
          reason: S.optional(S.String),
          networkBindings: S.optional(__S(3745, __c117, 1)),
          networkInterfaces: S.optional(__S(3713, __c116, 1)),
          healthStatus: S.optional(S.String),
          managedAgents: S.optional(__S(3715, __c116, 3)),
          cpu: S.optional(S.String),
          memory: S.optional(S.String),
          memoryReservation: S.optional(S.String),
          gpuIds: S.optional(__S(4448, __c139, 0)),
          neuronDeviceIds: S.optional(__S(4448, __c139, 0)),
          gpuSharingStrategy: S.optional(__S(2785, __c87, 1)),
        }),
      ).annotate({ identifier: "Container" });
    case 5:
      return S.Array(__S(3716, __c116, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          command: S.optional(__S(4448, __c139, 0)),
          environment: S.optional(__S(1153, __c36, 1)),
          environmentFiles: S.optional(__S(2689, __c84, 1)),
          cpu: S.optional(S.Number),
          memory: S.optional(S.Number),
          memoryReservation: S.optional(S.Number),
          resourceRequirements: S.optional(__S(2787, __c87, 3)),
        }),
      ).annotate({ identifier: "ContainerOverride" });
    case 7:
      return S.Array(__S(3718, __c116, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ deviceName: S.optional(S.String), deviceType: S.optional(S.String) }),
      ).annotate({ identifier: "InferenceAcceleratorOverride" });
    case 9:
      return S.Array(__S(3720, __c116, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({
          containerOverrides: S.optional(__S(3719, __c116, 7)),
          cpu: S.optional(S.String),
          inferenceAcceleratorOverrides: S.optional(__S(3721, __c116, 9)),
          executionRoleArn: S.optional(S.String),
          memory: S.optional(S.String),
          taskRoleArn: S.optional(S.String),
          ephemeralStorage: S.optional(__S(2790, __c87, 6)),
        }),
      ).annotate({ identifier: "TaskOverride" });
    case 11:
      return S.suspend(() =>
        S.Struct({ sizeInGiB: S.optional(S.Number), kmsKeyId: S.optional(S.String) }),
      ).annotate({ identifier: "TaskEphemeralStorage" });
    case 12:
      return S.suspend(() =>
        S.Struct({ isolationMode: S.String, attestationPolicyStatus: S.optional(S.String) }),
      ).annotate({ identifier: "TrustedExecutionSummary" });
    case 13:
      return S.suspend(() =>
        S.Struct({
          attachments: S.optional(__S(1217, __c38, 1)),
          attributes: S.optional(__S(2305, __c72, 1)),
          availabilityZone: S.optional(S.String),
          capacityProviderName: S.optional(S.String),
          clusterArn: S.optional(S.String),
          connectivity: S.optional(S.String),
          connectivityAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          containerInstanceArn: S.optional(S.String),
          containers: S.optional(__S(3717, __c116, 5)),
          cpu: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          desiredStatus: S.optional(S.String),
          enableExecuteCommand: S.optional(S.Boolean),
          executionStoppedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          group: S.optional(S.String),
          healthStatus: S.optional(S.String),
          inferenceAccelerators: S.optional(__S(2789, __c87, 5)),
          lastStatus: S.optional(S.String),
          launchType: S.optional(S.String),
          memory: S.optional(S.String),
          overrides: S.optional(__S(3722, __c116, 10)),
          platformVersion: S.optional(S.String),
          platformFamily: S.optional(S.String),
          pullStartedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          pullStoppedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          startedBy: S.optional(S.String),
          stopCode: S.optional(S.String),
          stoppedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          stoppedReason: S.optional(S.String),
          stoppingAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          tags: S.optional(__S(993, __c31, 1)),
          taskArn: S.optional(S.String),
          taskDefinitionArn: S.optional(S.String),
          version: S.optional(S.Number),
          ephemeralStorage: S.optional(__S(2790, __c87, 6)),
          fargateEphemeralStorage: S.optional(__S(3723, __c116, 11)),
          trustedExecutionSummary: S.optional(__S(3724, __c116, 12)),
        }),
      ).annotate({ identifier: "Task" });
  }
}
function __c117(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          bindIP: S.optional(S.String),
          containerPort: S.optional(S.Number),
          hostPort: S.optional(S.Number),
          protocol: S.optional(S.String),
          containerPortRange: S.optional(S.String),
          hostPortRange: S.optional(S.String),
        }),
      ).annotate({ identifier: "NetworkBinding" });
    case 1:
      return S.Array(__S(3744, __c117, 0));
  }
}
function __c118(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.String,
          service: S.String,
          taskSets: S.optional(__S(4448, __c139, 0)),
          include: S.optional(__S(1792, __c56, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeTaskSetsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          taskSets: S.optional(__S(2048, __c64, 0)),
          failures: S.optional(__S(2817, __c88, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeTaskSetsResponse" });
  }
}
function __c119(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ gateway: S.String, cluster: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisassociateGatewayFromClusterRequest" });
  }
}
function __c120(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ containerInstance: S.optional(S.String), cluster: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DiscoverPollEndpointRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          endpoint: S.optional(S.String),
          telemetryEndpoint: S.optional(S.String),
          serviceConnectEndpoint: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DiscoverPollEndpointResponse" });
  }
}
function __c121(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          container: S.optional(S.String),
          command: S.String,
          interactive: S.Boolean,
          task: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ExecuteCommandRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          sessionId: S.optional(S.String),
          streamUrl: S.optional(S.String),
          tokenValue: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "Session" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          clusterArn: S.optional(S.String),
          containerArn: S.optional(S.String),
          containerName: S.optional(S.String),
          interactive: S.optional(S.Boolean),
          session: S.optional(__S(3873, __c121, 1)),
          taskArn: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ExecuteCommandResponse" });
  }
}
function __c122(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ cluster: S.String, tasks: S.optional(__S(4448, __c139, 0)) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetTaskProtectionRequest" });
  }
}
function __c123(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          taskArn: S.optional(S.String),
          protectionEnabled: S.optional(S.Boolean),
          expirationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ProtectedTask" });
    case 1:
      return S.Array(__S(3936, __c123, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          protectedTasks: S.optional(__S(3937, __c123, 1)),
          failures: S.optional(__S(2817, __c88, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "GetTaskProtectionResponse" });
  }
}
function __c124(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.optional(S.String),
          value: S.optional(S.String),
          principalArn: S.optional(S.String),
          effectiveSettings: S.optional(S.Boolean),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAccountSettingsRequest" });
    case 1:
      return S.Array(__S(2208, __c69, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          settings: S.optional(__S(3969, __c124, 1)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListAccountSettingsResponse" });
  }
}
function __c125(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          targetType: S.String,
          attributeName: S.optional(S.String),
          attributeValue: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAttributesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          attributes: S.optional(__S(2305, __c72, 1)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListAttributesResponse" });
  }
}
function __c126(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), maxResults: S.optional(S.Number) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListClustersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          clusterArns: S.optional(__S(4448, __c139, 0)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListClustersResponse" });
  }
}
function __c127(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          filter: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
          status: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListContainerInstancesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          containerInstanceArns: S.optional(__S(4448, __c139, 0)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListContainerInstancesResponse" });
  }
}
function __c128(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          daemonArn: S.String,
          status: S.optional(__S(1792, __c56, 0)),
          createdAt: S.optional(__S(4128, __c129, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListDaemonDeploymentsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          daemonDeploymentArn: S.optional(S.String),
          daemonArn: S.optional(S.String),
          clusterArn: S.optional(S.String),
          status: S.optional(S.String),
          statusReason: S.optional(S.String),
          targetDaemonRevisionArn: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          stoppedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          finishedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "DaemonDeploymentSummary" });
    case 2:
      return S.Array(__S(4097, __c128, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String),
          daemonDeployments: S.optional(__S(4098, __c128, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "ListDaemonDeploymentsResponse" });
  }
}
function __c129(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          before: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          after: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "CreatedAt" });
  }
}
function __c130(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clusterArn: S.optional(S.String),
          capacityProviderArns: S.optional(__S(4448, __c139, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListDaemonsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          daemonArn: S.optional(S.String),
          status: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "DaemonSummary" });
    case 2:
      return S.Array(__S(4161, __c130, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          daemonSummariesList: S.optional(__S(4162, __c130, 2)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListDaemonsResponse" });
  }
}
function __c131(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          familyPrefix: S.optional(S.String),
          family: S.optional(S.String),
          revision: S.optional(S.String),
          status: S.optional(S.String),
          sort: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListDaemonTaskDefinitionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          arn: S.optional(S.String),
          registeredAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          registeredBy: S.optional(S.String),
          deleteRequestedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          status: S.optional(S.String),
        }),
      ).annotate({ identifier: "DaemonTaskDefinitionSummary" });
    case 2:
      return S.Array(__S(4193, __c131, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          daemonTaskDefinitions: S.optional(__S(4194, __c131, 2)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListDaemonTaskDefinitionsResponse" });
  }
}
function __c132(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gateway: S.optional(S.String),
          cluster: S.optional(S.String),
          status: S.optional(__S(1792, __c56, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListGatewayClusterAssociationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          gatewayArn: S.optional(S.String),
          clusterArn: S.optional(S.String),
          status: S.optional(S.String),
        }),
      ).annotate({ identifier: "GatewayClusterAssociationSummary" });
    case 2:
      return S.Array(__S(4225, __c132, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          gatewayClusterAssociations: S.optional(__S(4226, __c132, 2)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListGatewayClusterAssociationsResponse" });
  }
}
function __c133(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          gateway: S.optional(S.String),
          cluster: S.optional(S.String),
          service: S.optional(S.String),
          serviceContainerPortName: S.optional(S.String),
          status: S.optional(__S(1792, __c56, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListGatewayRoutesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          gatewayRouteArn: S.optional(S.String),
          gatewayArn: S.optional(S.String),
          clusterArn: S.optional(S.String),
          serviceArn: S.optional(S.String),
          serviceContainerPortName: S.optional(S.String),
          status: S.optional(S.String),
        }),
      ).annotate({ identifier: "GatewayRouteSummary" });
    case 2:
      return S.Array(__S(4257, __c133, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          gatewayRoutes: S.optional(__S(4258, __c133, 2)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListGatewayRoutesResponse" });
  }
}
function __c134(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          names: S.optional(__S(4448, __c139, 0)),
          status: S.optional(__S(1792, __c56, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListGatewaysRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          gatewayArn: S.optional(S.String),
          name: S.optional(S.String),
          status: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GatewaySummary" });
    case 2:
      return S.Array(__S(4289, __c134, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          gateways: S.optional(__S(4290, __c134, 2)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListGatewaysResponse" });
  }
}
function __c135(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          service: S.String,
          cluster: S.optional(S.String),
          status: S.optional(__S(1792, __c56, 0)),
          createdAt: S.optional(__S(4128, __c129, 0)),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListServiceDeploymentsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          serviceDeploymentArn: S.optional(S.String),
          serviceArn: S.optional(S.String),
          clusterArn: S.optional(S.String),
          startedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          finishedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          targetServiceRevisionArn: S.optional(S.String),
          status: S.optional(S.String),
          statusReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "ServiceDeploymentBrief" });
    case 2:
      return S.Array(__S(4321, __c135, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          serviceDeployments: S.optional(__S(4322, __c135, 2)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListServiceDeploymentsResponse" });
  }
}
function __c136(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
          launchType: S.optional(S.String),
          schedulingStrategy: S.optional(S.String),
          resourceManagementType: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListServicesRequest" });
  }
}
function __c137(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          serviceArns: S.optional(__S(4448, __c139, 0)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListServicesResponse" });
  }
}
function __c138(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          namespace: S.String,
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListServicesByNamespaceRequest" });
  }
}
function __c139(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c140(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ tags: S.optional(__S(993, __c31, 1)) }).pipe(ns)).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c141(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          familyPrefix: S.optional(S.String),
          status: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListTaskDefinitionFamiliesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          families: S.optional(__S(4448, __c139, 0)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListTaskDefinitionFamiliesResponse" });
  }
}
function __c142(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          familyPrefix: S.optional(S.String),
          status: S.optional(S.String),
          sort: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListTaskDefinitionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          taskDefinitionArns: S.optional(__S(4448, __c139, 0)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListTaskDefinitionsResponse" });
  }
}
function __c143(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          containerInstance: S.optional(S.String),
          family: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
          startedBy: S.optional(S.String),
          serviceName: S.optional(S.String),
          desiredStatus: S.optional(S.String),
          launchType: S.optional(S.String),
          daemonName: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListTasksRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          taskArns: S.optional(__S(4448, __c139, 0)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListTasksResponse" });
  }
}
function __c144(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String, value: S.String, principalArn: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutAccountSettingRequest" });
  }
}
function __c145(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ name: S.String, value: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutAccountSettingDefaultRequest" });
  }
}
function __c146(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ cluster: S.optional(S.String), attributes: __S(2305, __c72, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutAttributesRequest" });
  }
}
function __c147(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          cluster: S.String,
          capacityProviders: __S(4448, __c139, 0),
          defaultCapacityProviderStrategy: __S(1185, __c37, 1),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PutClusterCapacityProvidersRequest" });
  }
}
function __c148(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ id: S.String, type: S.String })).annotate({
        identifier: "PlatformDevice",
      });
    case 1:
      return S.Array(__S(4736, __c148, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          cluster: S.optional(S.String),
          instanceIdentityDocument: S.optional(S.String),
          instanceIdentityDocumentSignature: S.optional(S.String),
          totalResources: S.optional(__S(2914, __c91, 2)),
          versionInfo: S.optional(__S(2912, __c91, 0)),
          containerInstanceArn: S.optional(S.String),
          attributes: S.optional(__S(2305, __c72, 1)),
          platformDevices: S.optional(__S(4737, __c148, 1)),
          tags: S.optional(__S(993, __c31, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RegisterContainerInstanceRequest" });
  }
}
function __c149(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          family: S.String,
          taskRoleArn: S.optional(S.String),
          executionRoleArn: S.optional(S.String),
          containerDefinitions: __S(3330, __c104, 2),
          cpu: S.optional(S.String),
          memory: S.optional(S.String),
          volumes: S.optional(__S(3333, __c104, 5)),
          tags: S.optional(__S(993, __c31, 1)),
          pidMode: S.optional(S.String),
          ipcMode: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "RegisterDaemonTaskDefinitionRequest" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
